use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[cfg(windows)]
use winreg::enums::*;
#[cfg(windows)]
use winreg::RegKey;

use crate::engine::backup::record_change;
use crate::engine::catalog::{is_service_protected, load_services_catalog, ServiceCatalogItem};
use crate::engine::ps::{ps_quote, run_powershell};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceStatusView {
    #[serde(flatten)]
    pub item: ServiceCatalogItem,
    pub exists: bool,
    pub current_state: String,      // "Running" | "Stopped" | "NotFound"
    pub current_start_mode: String, // "auto" | "manual" | "disabled" | "unknown"
    pub active_instance_name: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawServiceInfo {
    #[serde(rename = "Name")]
    name: String,
    #[serde(rename = "State")]
    state: String,
    #[serde(rename = "StartMode")]
    start_mode: String,
}

fn normalize_start_mode(mode: &str) -> String {
    match mode.to_lowercase().as_str() {
        "auto" | "automatic" => "auto".to_string(),
        "manual" | "demand" => "manual".to_string(),
        "disabled" => "disabled".to_string(),
        _ => "unknown".to_string(),
    }
}

fn mode_to_registry_dword(mode: &str) -> Result<u32, String> {
    match mode.to_lowercase().as_str() {
        "auto" => Ok(2),
        "manual" => Ok(3),
        "disabled" => Ok(4),
        _ => Err(format!("Geçersiz hizmet başlangıç modu: {mode}")),
    }
}

#[cfg(windows)]
fn read_service_start_mode_native(service_name: &str) -> &'static str {
    let path = format!(r"SYSTEM\CurrentControlSet\Services\{service_name}");
    match RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey(&path)
        .and_then(|k| k.get_value::<u32, _>("Start"))
    {
        Ok(2) => "auto",
        Ok(3) => "manual",
        Ok(4) => "disabled",
        _ => "manual",
    }
}

#[cfg(not(windows))]
fn read_service_start_mode_native(_service_name: &str) -> &'static str {
    "manual"
}

pub fn list_services_status() -> Result<Vec<ServiceStatusView>, String> {
    let catalog = load_services_catalog()?;
    let script = "Get-CimInstance Win32_Service | Select-Object Name, State, StartMode | ConvertTo-Json -Compress";
    let raw_json = run_powershell(script).unwrap_or_else(|_| "[]".to_string());

    let live_list: Vec<RawServiceInfo> = if raw_json.starts_with('[') {
        serde_json::from_str(&raw_json).unwrap_or_default()
    } else if raw_json.starts_with('{') {
        serde_json::from_str::<RawServiceInfo>(&raw_json)
            .map(|x| vec![x])
            .unwrap_or_default()
    } else {
        Vec::new()
    };

    let mut by_lower: HashMap<String, &RawServiceInfo> = HashMap::new();
    for s in &live_list {
        by_lower.insert(s.name.to_lowercase(), s);
    }

    let mut out = Vec::with_capacity(catalog.len());
    for item in catalog {
        let key = item.service_name.to_lowercase();
        let matched = if item.is_per_user {
            // Prefer active per-user instance (e.g. CDPUserSvc_352d75) if present, else template
            let prefix = format!("{key}_");
            live_list
                .iter()
                .find(|s| s.name.to_lowercase().starts_with(&prefix))
                .or_else(|| by_lower.get(&key).copied())
        } else {
            by_lower.get(&key).copied()
        };

        if let Some(svc) = matched {
            out.push(ServiceStatusView {
                exists: true,
                current_state: svc.state.clone(),
                current_start_mode: normalize_start_mode(&svc.start_mode),
                active_instance_name: Some(svc.name.clone()),
                item,
            });
        } else {
            out.push(ServiceStatusView {
                exists: false,
                current_state: "NotFound".to_string(),
                current_start_mode: "unknown".to_string(),
                active_instance_name: None,
                item,
            });
        }
    }

    Ok(out)
}

pub fn set_service_mode_internal(
    service_name: &str,
    target_mode: &str,
    is_per_user: bool,
    record_backup: bool,
) -> Result<String, String> {
    if is_service_protected(service_name) {
        return Err(format!(
            "Güvenlik Koruması: '{service_name}' kritik sistem hizmetidir ve değiştirilemez."
        ));
    }

    let start_dword = mode_to_registry_dword(target_mode)?;

    // Read previous Start value natively via winreg (<0.1 ms, zero extra PowerShell process)
    let prev_mode = read_service_start_mode_native(service_name);

    let stop_block = if target_mode == "disabled" {
        if is_per_user {
            format!(
                "Get-Service -Name ({0} + '*') -ErrorAction SilentlyContinue | Where-Object {{ $_.Status -eq 'Running' }} | Stop-Service -Force -ErrorAction SilentlyContinue;",
                ps_quote(service_name)
            )
        } else {
            format!(
                "Stop-Service -Name {0} -Force -ErrorAction SilentlyContinue;",
                ps_quote(service_name)
            )
        }
    } else {
        String::new()
    };

    // Update template registry Start value + any per-user instance registry keys
    let apply_script = format!(
        "$base = {0}; \
         $regBase = 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\' + $base; \
         if (Test-Path $regBase) {{ Set-ItemProperty -Path $regBase -Name Start -Type DWord -Value {1} -ErrorAction Stop }}; \
         if ({2}) {{ \
           Get-ChildItem 'HKLM:\\SYSTEM\\CurrentControlSet\\Services' | Where-Object {{ $_.PSChildName -like ($base + '_*') }} | ForEach-Object {{ \
             Set-ItemProperty -Path $_.PSPath -Name Start -Type DWord -Value {1} -ErrorAction SilentlyContinue \
           }} \
         }}; \
         {3} \
         Write-Output 'OK'",
        ps_quote(service_name),
        start_dword,
        if is_per_user { "$true" } else { "$false" },
        stop_block
    );

    run_powershell(&apply_script)?;

    if record_backup {
        let _ = record_change(
            "service",
            service_name,
            &format!("Hizmet: {service_name} ({prev_mode} → {target_mode})"),
            serde_json::json!({ "mode": prev_mode, "is_per_user": is_per_user }),
            serde_json::json!({ "mode": target_mode, "is_per_user": is_per_user }),
        );
    }

    Ok(format!("{service_name} → {target_mode}"))
}

pub fn set_service_by_catalog_id(id: &str, target_mode: &str) -> Result<String, String> {
    let catalog = load_services_catalog()?;
    let item = catalog
        .into_iter()
        .find(|s| s.id == id)
        .ok_or_else(|| format!("Katalogda hizmet bulunamadı: {id}"))?;
    set_service_mode_internal(&item.service_name, target_mode, item.is_per_user, true)
}
