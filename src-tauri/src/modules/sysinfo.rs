use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
use sysinfo::{CpuRefreshKind, MemoryRefreshKind, ProcessRefreshKind, ProcessesToUpdate, RefreshKind, System};

#[cfg(windows)]
use winreg::enums::*;
#[cfg(windows)]
use winreg::RegKey;

use crate::engine::ps::run_powershell;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskSummary {
    pub drive_letter: String,
    pub label: String,
    pub media_type: String, // "SSD" | "HDD" | "Unknown"
    pub size_gb: f64,
    pub free_gb: f64,
    pub indexing_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemOverview {
    pub os_name: String,
    pub cpu_brand: String,
    pub physical_cores: usize,
    pub logical_cores: usize,
    pub cpu_usage_percent: f32,
    pub total_memory_gb: f64,
    pub used_memory_gb: f64,
    pub memory_usage_percent: f32,
    pub process_count: usize,
    pub explorer_memory_mb: f64,
    pub explorer_leak_warning: bool,
    pub is_admin: bool,
    pub has_ssd: bool,
    pub has_hdd: bool,
    pub disks: Vec<DiskSummary>,
}

static IS_ADMIN_CACHE: OnceLock<bool> = OnceLock::new();

#[cfg(windows)]
fn check_is_admin() -> bool {
    *IS_ADMIN_CACHE.get_or_init(|| {
        // Native <0.1 ms admin check without spawning PowerShell:
        // Opening HKLM\SYSTEM\CurrentControlSet\Services with KEY_SET_VALUE requires Administrator rights.
        RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey_with_flags(r"SYSTEM\CurrentControlSet\Services", KEY_SET_VALUE)
            .is_ok()
    })
}

#[cfg(not(windows))]
fn check_is_admin() -> bool {
    false
}

pub fn list_disk_summaries() -> Vec<DiskSummary> {
    let script = r#"
$result = @()
$volumes = Get-CimInstance Win32_Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 3 }
foreach ($v in $volumes) {
    $letter = $v.DriveLetter.TrimEnd(':')
    $media = 'Unknown'
    try {
        $part = Get-Partition -DriveLetter $letter -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($part) {
            $pd = Get-PhysicalDisk | Where-Object { $_.DeviceId -eq $part.DiskNumber } | Select-Object -First 1
            if ($pd -and $pd.MediaType) { $media = [string]$pd.MediaType }
        }
    } catch {}
    $result += [PSCustomObject]@{
        drive_letter = "$letter`:"
        label = if ($v.Label) { [string]$v.Label } else { 'Local Disk' }
        media_type = $media
        size_gb = [math]::Round($v.Capacity / 1GB, 1)
        free_gb = [math]::Round($v.FreeSpace / 1GB, 1)
        indexing_enabled = [bool]$v.IndexingEnabled
    }
}
if ($result.Count -eq 0) { '[]' } else { @($result) | ConvertTo-Json -Compress }
"#;
    match run_powershell(script) {
        Ok(json) if !json.is_empty() => {
            if json.starts_with('[') {
                serde_json::from_str(&json).unwrap_or_default()
            } else {
                serde_json::from_str::<DiskSummary>(&json)
                    .map(|d| vec![d])
                    .unwrap_or_default()
            }
        }
        _ => Vec::new(),
    }
}

pub fn get_system_overview() -> SystemOverview {
    let mut sys = System::new_with_specifics(
        RefreshKind::nothing()
            .with_cpu(CpuRefreshKind::everything())
            .with_memory(MemoryRefreshKind::everything()),
    );
    std::thread::sleep(std::time::Duration::from_millis(120));
    sys.refresh_cpu_usage();
    sys.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing().with_memory(),
    );

    let cpu_brand = sys
        .cpus()
        .first()
        .map(|c| c.brand().trim().to_string())
        .unwrap_or_else(|| "Unknown CPU".to_string());
    let logical_cores = sys.cpus().len();
    let physical_cores = sys.physical_core_count().unwrap_or(logical_cores);
    let cpu_usage_percent = sys.global_cpu_usage();

    let total_mem = sys.total_memory() as f64;
    let used_mem = sys.used_memory() as f64;
    let total_memory_gb = (total_mem / 1_073_741_824.0 * 10.0).round() / 10.0;
    let used_memory_gb = (used_mem / 1_073_741_824.0 * 10.0).round() / 10.0;
    let memory_usage_percent = if total_mem > 0.0 {
        ((used_mem / total_mem) * 100.0) as f32
    } else {
        0.0
    };

    let mut explorer_bytes: u64 = 0;
    for proc in sys.processes().values() {
        if proc.name().to_string_lossy().eq_ignore_ascii_case("explorer.exe") {
            explorer_bytes += proc.memory();
        }
    }
    let explorer_memory_mb = (explorer_bytes as f64 / 1_048_576.0 * 10.0).round() / 10.0;
    let explorer_leak_warning = explorer_memory_mb >= 350.0;

    let disks = list_disk_summaries();
    let has_ssd = disks.iter().any(|d| d.media_type.eq_ignore_ascii_case("SSD"));
    let has_hdd = disks.iter().any(|d| d.media_type.eq_ignore_ascii_case("HDD"));

    SystemOverview {
        os_name: System::long_os_version().unwrap_or_else(|| "Windows 10".to_string()),
        cpu_brand,
        physical_cores,
        logical_cores,
        cpu_usage_percent: (cpu_usage_percent * 10.0).round() / 10.0,
        total_memory_gb,
        used_memory_gb,
        memory_usage_percent: (memory_usage_percent * 10.0).round() / 10.0,
        process_count: sys.processes().len(),
        explorer_memory_mb,
        explorer_leak_warning,
        is_admin: check_is_admin(),
        has_ssd,
        has_hdd,
        disks,
    }
}
