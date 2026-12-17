use serde::{Deserialize, Serialize};

use crate::engine::backup::record_change;
use crate::engine::ps::{ps_quote, run_powershell, run_program};
use crate::modules::sysinfo::{list_disk_summaries, DiskSummary};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StorageIndexingStatus {
    pub disks: Vec<DiskSummary>,
    pub wsearch_start_mode: String,
    pub wsearch_state: String,
    pub ntfs_last_access_disabled: bool,
    pub ssd_trim_enabled: bool,
}

pub fn get_storage_indexing_status() -> StorageIndexingStatus {
    let disks = list_disk_summaries();

    let ws_script = r#"
$s = Get-CimInstance Win32_Service -Filter "Name='WSearch'" -ErrorAction SilentlyContinue
if ($s) { [PSCustomObject]@{ mode = $s.StartMode; state = $s.State } | ConvertTo-Json -Compress }
else { '{"mode":"Unknown","state":"NotFound"}' }
"#;
    let ws: serde_json::Value = run_powershell(ws_script)
        .ok()
        .and_then(|j| serde_json::from_str(&j).ok())
        .unwrap_or_default();

    let last_access_out = run_program("fsutil.exe", &["behavior", "query", "DisableLastAccess"])
        .unwrap_or_default();
    let ntfs_last_access_disabled = last_access_out.contains("= 1") || last_access_out.contains("= 3");

    let trim_out = run_program("fsutil.exe", &["behavior", "query", "DisableDeleteNotify"])
        .unwrap_or_default();
    let ssd_trim_enabled = trim_out.contains("= 0");

    StorageIndexingStatus {
        disks,
        wsearch_start_mode: ws
            .get("mode")
            .and_then(|v| v.as_str())
            .unwrap_or("Unknown")
            .to_lowercase(),
        wsearch_state: ws
            .get("state")
            .and_then(|v| v.as_str())
            .unwrap_or("Unknown")
            .to_string(),
        ntfs_last_access_disabled,
        ssd_trim_enabled,
    }
}

pub fn set_drive_indexing(drive_letter: &str, enabled: bool, record_backup: bool) -> Result<String, String> {
    let clean = drive_letter.trim().trim_end_matches(':');
    if clean.len() != 1 || !clean.chars().all(|c| c.is_ascii_alphabetic()) {
        return Err(format!("Geçersiz sürücü harfi: {drive_letter}"));
    }
    let dl = format!("{}:", clean.to_uppercase());
    let val = if enabled { "$true" } else { "$false" };
    let script = format!(
        "$vol = Get-CimInstance Win32_Volume -Filter \"DriveLetter='{0}'\" -ErrorAction Stop; \
         Set-CimInstance -InputObject $vol -Property @{{ IndexingEnabled = {1} }} -ErrorAction Stop; \
         Write-Output 'OK'",
        dl, val
    );
    run_powershell(&script)?;

    if record_backup {
        let _ = record_change(
            "indexing",
            &dl,
            &format!(
                "Sürücü İndeksleme: {} ({})",
                dl,
                if enabled { "Açık" } else { "Kapalı" }
            ),
            serde_json::json!({ "drive": dl, "enabled": !enabled }),
            serde_json::json!({ "drive": dl, "enabled": enabled }),
        );
    }

    Ok(format!(
        "{dl} sürücüsü içerik indeksleme {}",
        if enabled { "açıldı" } else { "kapatıldı" }
    ))
}

pub fn set_wsearch_mode(target_mode: &str) -> Result<String, String> {
    let start_dword = match target_mode.to_lowercase().as_str() {
        "auto" => 2,
        "manual" => 3,
        "disabled" => 4,
        _ => return Err(format!("Geçersiz WSearch modu: {target_mode}")),
    };
    let stop_block = if target_mode == "disabled" {
        "Stop-Service -Name 'WSearch' -Force -ErrorAction SilentlyContinue;"
    } else {
        ""
    };
    let script = format!(
        "Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Services\\WSearch' -Name Start -Type DWord -Value {0} -ErrorAction Stop; \
         {1} \
         Write-Output 'OK'",
        start_dword, stop_block
    );
    run_powershell(&script)?;
    let _ = ps_quote(target_mode);
    Ok(format!("Windows Search (WSearch) → {target_mode}"))
}

pub fn set_ntfs_disable_last_access(disable: bool) -> Result<String, String> {
    let flag = if disable { "1" } else { "0" };
    run_program("fsutil.exe", &["behavior", "set", "DisableLastAccess", flag])?;
    Ok(format!(
        "NTFS Son Erişim Zaman Damgası {}",
        if disable { "kapatıldı (performans)" } else { "açıldı" }
    ))
}
