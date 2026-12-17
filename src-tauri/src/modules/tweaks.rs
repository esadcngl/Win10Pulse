use serde::{Deserialize, Serialize};

#[cfg(windows)]
use winreg::enums::*;
#[cfg(windows)]
use winreg::RegKey;

use crate::engine::backup::record_change;
use crate::engine::catalog::{load_tweaks_catalog, RegistryEntry, TweakCatalogItem};
use crate::engine::ps::{run_powershell, run_program};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TweakStatusView {
    #[serde(flatten)]
    pub item: TweakCatalogItem,
    pub applied: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PowerPlanInfo {
    pub guid: String,
    pub name: String,
    pub active: bool,
}

#[cfg(windows)]
fn open_hive(hive: &str) -> Result<RegKey, String> {
    match hive.to_uppercase().as_str() {
        "HKCU" => Ok(RegKey::predef(HKEY_CURRENT_USER)),
        "HKLM" => Ok(RegKey::predef(HKEY_LOCAL_MACHINE)),
        _ => Err(format!("Desteklenmeyen kayıt defteri kovanı: {hive}")),
    }
}

#[cfg(windows)]
pub fn read_reg_value(entry: &RegistryEntry) -> Option<serde_json::Value> {
    let root = open_hive(&entry.hive).ok()?;
    let key = root.open_subkey(&entry.path).ok()?;
    match entry.value_type.to_uppercase().as_str() {
        "DWORD" => key
            .get_value::<u32, _>(&entry.name)
            .ok()
            .map(|v| serde_json::json!(v)),
        "SZ" => key
            .get_value::<String, _>(&entry.name)
            .ok()
            .map(|v| serde_json::json!(v)),
        _ => None,
    }
}

#[cfg(not(windows))]
pub fn read_reg_value(_entry: &RegistryEntry) -> Option<serde_json::Value> {
    None
}

#[cfg(windows)]
pub fn write_reg_value(entry: &RegistryEntry, value: &serde_json::Value) -> Result<(), String> {
    let root = open_hive(&entry.hive)?;
    let (key, _) = root
        .create_subkey(&entry.path)
        .map_err(|e| format!("Kayıt defteri anahtarı açılamadı ({}\\{}): {e}", entry.hive, entry.path))?;

    if value.is_null() {
        let _ = key.delete_value(&entry.name);
        return Ok(());
    }

    match entry.value_type.to_uppercase().as_str() {
        "DWORD" => {
            let num = value
                .as_u64()
                .ok_or_else(|| format!("DWORD bekleniyordu: {}", entry.name))?
                as u32;
            key.set_value(&entry.name, &num)
                .map_err(|e| format!("DWORD yazılamadı ({}): {e}", entry.name))?;
        }
        "SZ" => {
            let s = value
                .as_str()
                .ok_or_else(|| format!("String bekleniyordu: {}", entry.name))?;
            key.set_value(&entry.name, &s)
                .map_err(|e| format!("String yazılamadı ({}): {e}", entry.name))?;
        }
        other => return Err(format!("Desteklenmeyen değer tipi: {other}")),
    }
    Ok(())
}

#[cfg(not(windows))]
pub fn write_reg_value(_entry: &RegistryEntry, _value: &serde_json::Value) -> Result<(), String> {
    Err("Yalnızca Windows üzerinde desteklenir".to_string())
}

fn values_equal(a: &serde_json::Value, b: &serde_json::Value) -> bool {
    match (a, b) {
        (serde_json::Value::Number(na), serde_json::Value::Number(nb)) => {
            na.as_u64() == nb.as_u64()
        }
        (serde_json::Value::String(sa), serde_json::Value::String(sb)) => sa == sb,
        _ => a == b,
    }
}

pub fn list_tweaks_status() -> Result<Vec<TweakStatusView>, String> {
    let catalog = load_tweaks_catalog()?;
    let mut out = Vec::with_capacity(catalog.len());

    for item in catalog {
        let applied = !item.entries.is_empty()
            && item.entries.iter().all(|e| {
                read_reg_value(e)
                    .map(|cur| values_equal(&cur, &e.apply_value))
                    .unwrap_or(false)
            });
        out.push(TweakStatusView { item, applied });
    }
    Ok(out)
}

pub fn set_tweak_state(id: &str, apply: bool, record_backup: bool) -> Result<String, String> {
    let catalog = load_tweaks_catalog()?;
    let item = catalog
        .into_iter()
        .find(|t| t.id == id)
        .ok_or_else(|| format!("Katalogda ayar bulunamadı: {id}"))?;

    let mut previous_values = Vec::new();
    for entry in &item.entries {
        let prev = read_reg_value(entry).unwrap_or(serde_json::Value::Null);
        previous_values.push(serde_json::json!({
            "entry": entry,
            "value": prev
        }));
    }

    for entry in &item.entries {
        let target = if apply {
            &entry.apply_value
        } else {
            &entry.default_value
        };
        write_reg_value(entry, target)?;
    }

    if record_backup {
        let _ = record_change(
            "tweak",
            &item.id,
            &format!(
                "{} ({})",
                item.title_tr,
                if apply { "Uygulandı" } else { "Varsayılana Döndürüldü" }
            ),
            serde_json::json!({ "entries": previous_values }),
            serde_json::json!({ "applied": apply }),
        );
    }

    Ok(format!(
        "{} → {}",
        item.title_tr,
        if apply { "Etkin" } else { "Varsayılan" }
    ))
}

pub fn restore_registry_snapshot(previous_state: &serde_json::Value) -> Result<(), String> {
    let entries = previous_state
        .get("entries")
        .and_then(|v| v.as_array())
        .ok_or_else(|| "Geçersiz kayıt defteri yedek biçimi".to_string())?;

    for item in entries {
        let entry: RegistryEntry = serde_json::from_value(
            item.get("entry")
                .cloned()
                .ok_or_else(|| "Yedekte entry alanı eksik".to_string())?,
        )
        .map_err(|e| format!("Yedek çözülemedi: {e}"))?;
        let val = item.get("value").cloned().unwrap_or(serde_json::Value::Null);
        write_reg_value(&entry, &val)?;
    }
    Ok(())
}

pub fn restart_explorer() -> Result<String, String> {
    run_powershell("Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 400; if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }; Write-Output 'OK'")?;
    Ok("Windows Gezgini (explorer.exe) yeniden başlatıldı.".to_string())
}

pub fn list_power_plans() -> Result<Vec<PowerPlanInfo>, String> {
    let stdout = run_program("powercfg.exe", &["/list"])?;
    let mut plans = Vec::new();
    for line in stdout.lines() {
        if let Some(guid_start) = line.find(':') {
            let rest = line[guid_start + 1..].trim();
            let mut parts = rest.splitn(2, ' ');
            let guid = parts.next().unwrap_or("").trim();
            if guid.len() == 36 && guid.chars().filter(|&c| c == '-').count() == 4 {
                let tail = parts.next().unwrap_or("");
                let active = tail.contains('*');
                let name = tail
                    .split('(')
                    .nth(1)
                    .and_then(|s| s.split(')').next())
                    .unwrap_or("Power Plan")
                    .trim()
                    .to_string();
                plans.push(PowerPlanInfo {
                    guid: guid.to_string(),
                    name,
                    active,
                });
            }
        }
    }
    Ok(plans)
}

pub fn set_power_plan(guid: &str) -> Result<String, String> {
    if guid.len() != 36 || !guid.chars().all(|c| c.is_ascii_hexdigit() || c == '-') {
        return Err("Geçersiz Güç Planı GUID değeri".to_string());
    }
    run_program("powercfg.exe", &["/setactive", guid])?;
    Ok(format!("Güç planı etkinleştirildi: {guid}"))
}
