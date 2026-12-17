use serde::{Deserialize, Serialize};
use std::path::Path;

use crate::engine::backup::record_change;
use crate::engine::ps::{ps_quote, run_powershell};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DefenderPerformanceStatus {
    pub available: bool,
    pub scan_avg_cpu_load_factor: u32,
    pub scan_only_if_idle_enabled: bool,
    pub exclusion_paths: Vec<String>,
}

pub fn get_defender_status() -> DefenderPerformanceStatus {
    let script = r#"
try {
  $p = Get-MpPreference -ErrorAction Stop
  $paths = @()
  if ($p.ExclusionPath) { $paths = @($p.ExclusionPath) }
  [PSCustomObject]@{
    available = $true
    scan_avg_cpu_load_factor = [int]$p.ScanAvgCPULoadFactor
    scan_only_if_idle_enabled = [bool]$p.ScanOnlyIfIdleEnabled
    exclusion_paths = $paths
  } | ConvertTo-Json -Compress
} catch {
  '{"available":false,"scan_avg_cpu_load_factor":50,"scan_only_if_idle_enabled":true,"exclusion_paths":[]}'
}
"#;
    match run_powershell(script) {
        Ok(json) => serde_json::from_str(&json).unwrap_or(DefenderPerformanceStatus {
            available: false,
            scan_avg_cpu_load_factor: 50,
            scan_only_if_idle_enabled: true,
            exclusion_paths: Vec::new(),
        }),
        Err(_) => DefenderPerformanceStatus {
            available: false,
            scan_avg_cpu_load_factor: 50,
            scan_only_if_idle_enabled: true,
            exclusion_paths: Vec::new(),
        },
    }
}

pub fn set_defender_performance(
    cpu_load_factor: u32,
    scan_only_if_idle: bool,
    record_backup: bool,
) -> Result<String, String> {
    let clamped = cpu_load_factor.clamp(5, 100);
    let prev = get_defender_status();

    let script = format!(
        "Set-MpPreference -ScanAvgCPULoadFactor {0} -ScanOnlyIfIdleEnabled {1} -ErrorAction Stop; Write-Output 'OK'",
        clamped,
        if scan_only_if_idle { "$true" } else { "$false" }
    );
    run_powershell(&script)?;

    if record_backup {
        let _ = record_change(
            "defender",
            "defender_perf",
            &format!("Defender Tarama CPU Limiti: %{} (Boştayken: {})", clamped, if scan_only_if_idle { "Açık" } else { "Kapalı" }),
            serde_json::json!({
                "cpu_load_factor": prev.scan_avg_cpu_load_factor,
                "scan_only_if_idle": prev.scan_only_if_idle_enabled
            }),
            serde_json::json!({
                "cpu_load_factor": clamped,
                "scan_only_if_idle": scan_only_if_idle
            }),
        );
    }

    Ok(format!(
        "Windows Defender tarama CPU tavanı %{} olarak güncellendi.",
        clamped
    ))
}

pub fn add_defender_exclusion(folder_path: &str) -> Result<String, String> {
    let trimmed = folder_path.trim();
    if trimmed.is_empty() || !Path::new(trimmed).exists() {
        return Err("Geçerli ve mevcut bir klasör yolu seçin.".to_string());
    }
    let script = format!(
        "Add-MpPreference -ExclusionPath {} -ErrorAction Stop; Write-Output 'OK'",
        ps_quote(trimmed)
    );
    run_powershell(&script)?;
    Ok(format!("Dışlama eklendi: {trimmed}"))
}

pub fn remove_defender_exclusion(folder_path: &str) -> Result<String, String> {
    let trimmed = folder_path.trim();
    if trimmed.is_empty() {
        return Err("Klasör yolu boş olamaz.".to_string());
    }
    let script = format!(
        "Remove-MpPreference -ExclusionPath {} -ErrorAction Stop; Write-Output 'OK'",
        ps_quote(trimmed)
    );
    run_powershell(&script)?;
    Ok(format!("Dışlama kaldırıldı: {trimmed}"))
}

pub fn open_windows_security() -> Result<String, String> {
    run_powershell("Start-Process 'windowsdefender://'")?;
    Ok("Windows Güvenliği açıldı.".to_string())
}
