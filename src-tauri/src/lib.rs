pub mod engine;
pub mod modules;

use engine::backup::{create_restore_point, load_history, mark_reverted, BackupRecord};
use modules::bloatware::{list_bloatware_status, remove_bloatware_package, InstalledBloatwareView};
use modules::defender::{
    add_defender_exclusion, get_defender_status, open_windows_security, remove_defender_exclusion,
    set_defender_performance, DefenderPerformanceStatus,
};
use modules::edge::{
    get_edge_status, set_edge_background_disabled, uninstall_edge_keep_webview2, EdgeStatus,
};
use modules::indexing::{
    get_storage_indexing_status, set_drive_indexing, set_ntfs_disable_last_access,
    set_wsearch_mode, StorageIndexingStatus,
};
use modules::services::{
    list_services_status, set_service_by_catalog_id, set_service_mode_internal, ServiceStatusView,
};
use modules::sysinfo::{get_system_overview, SystemOverview};
use modules::tasks::{
    list_tasks_status, set_task_by_id, set_task_enabled_internal, TaskStatusView,
};
use modules::tweaks::{
    list_power_plans, list_tweaks_status, restart_explorer, restore_registry_snapshot,
    set_power_plan, set_tweak_state, PowerPlanInfo, TweakStatusView,
};

#[tauri::command]
fn cmd_get_system_overview() -> SystemOverview {
    get_system_overview()
}

#[tauri::command]
fn cmd_list_services() -> Result<Vec<ServiceStatusView>, String> {
    list_services_status()
}

#[tauri::command]
fn cmd_set_service_mode(id: String, target_mode: String) -> Result<String, String> {
    set_service_by_catalog_id(&id, &target_mode)
}

#[tauri::command]
fn cmd_list_bloatware() -> Result<Vec<InstalledBloatwareView>, String> {
    list_bloatware_status()
}

#[tauri::command]
fn cmd_remove_bloatware(package_name: String, remove_provisioned: bool) -> Result<String, String> {
    remove_bloatware_package(&package_name, remove_provisioned)
}

#[tauri::command]
fn cmd_list_tasks() -> Result<Vec<TaskStatusView>, String> {
    list_tasks_status()
}

#[tauri::command]
fn cmd_set_task_enabled(id: String, enabled: bool) -> Result<String, String> {
    set_task_by_id(&id, enabled)
}

#[tauri::command]
fn cmd_list_tweaks() -> Result<Vec<TweakStatusView>, String> {
    list_tweaks_status()
}

#[tauri::command]
fn cmd_set_tweak(id: String, apply: bool) -> Result<String, String> {
    set_tweak_state(&id, apply, true)
}

#[tauri::command]
fn cmd_restart_explorer() -> Result<String, String> {
    restart_explorer()
}

#[tauri::command]
fn cmd_list_power_plans() -> Result<Vec<PowerPlanInfo>, String> {
    list_power_plans()
}

#[tauri::command]
fn cmd_set_power_plan(guid: String) -> Result<String, String> {
    set_power_plan(&guid)
}

#[tauri::command]
fn cmd_get_edge_status() -> EdgeStatus {
    get_edge_status()
}

#[tauri::command]
fn cmd_set_edge_background(disable: bool) -> Result<String, String> {
    set_edge_background_disabled(disable, true)
}

#[tauri::command]
fn cmd_uninstall_edge(allow_without_alt_browser: bool) -> Result<String, String> {
    uninstall_edge_keep_webview2(allow_without_alt_browser)
}

#[tauri::command]
fn cmd_get_defender_status() -> DefenderPerformanceStatus {
    get_defender_status()
}

#[tauri::command]
fn cmd_set_defender_performance(
    cpu_load_factor: u32,
    scan_only_if_idle: bool,
) -> Result<String, String> {
    set_defender_performance(cpu_load_factor, scan_only_if_idle, true)
}

#[tauri::command]
fn cmd_add_defender_exclusion(folder_path: String) -> Result<String, String> {
    add_defender_exclusion(&folder_path)
}

#[tauri::command]
fn cmd_remove_defender_exclusion(folder_path: String) -> Result<String, String> {
    remove_defender_exclusion(&folder_path)
}

#[tauri::command]
fn cmd_open_windows_security() -> Result<String, String> {
    open_windows_security()
}

#[tauri::command]
fn cmd_get_storage_indexing() -> StorageIndexingStatus {
    get_storage_indexing_status()
}

#[tauri::command]
fn cmd_set_drive_indexing(drive_letter: String, enabled: bool) -> Result<String, String> {
    set_drive_indexing(&drive_letter, enabled, true)
}

#[tauri::command]
fn cmd_set_wsearch_mode(target_mode: String) -> Result<String, String> {
    set_wsearch_mode(&target_mode)
}

#[tauri::command]
fn cmd_set_ntfs_last_access(disable: bool) -> Result<String, String> {
    set_ntfs_disable_last_access(disable)
}

#[tauri::command]
fn cmd_create_restore_point(description: String) -> Result<String, String> {
    create_restore_point(&description)
}

#[tauri::command]
fn cmd_list_history() -> Result<Vec<BackupRecord>, String> {
    load_history()
}

#[tauri::command]
fn cmd_undo_record(record_id: String) -> Result<String, String> {
    let history = load_history()?;
    let record = history
        .into_iter()
        .find(|r| r.id == record_id)
        .ok_or_else(|| format!("Geri alınacak kayıt bulunamadı: {record_id}"))?;

    if record.reverted {
        return Ok("Bu değişiklik zaten geri alınmış.".to_string());
    }

    match record.kind.as_str() {
        "service" => {
            let mode = record
                .previous_state
                .get("mode")
                .and_then(|v| v.as_str())
                .unwrap_or("manual");
            let is_per_user = record
                .previous_state
                .get("is_per_user")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            set_service_mode_internal(&record.target_id, mode, is_per_user, false)?;
        }
        "tweak" => {
            restore_registry_snapshot(&record.previous_state)?;
        }
        "task" => {
            let task_path = record
                .previous_state
                .get("task_path")
                .and_then(|v| v.as_str())
                .ok_or("Yedekte task_path eksik")?;
            let task_name = record
                .previous_state
                .get("task_name")
                .and_then(|v| v.as_str())
                .ok_or("Yedekte task_name eksik")?;
            let enabled = record
                .previous_state
                .get("enabled")
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            set_task_enabled_internal(task_path, task_name, enabled, false)?;
        }
        "defender" => {
            let cpu = record
                .previous_state
                .get("cpu_load_factor")
                .and_then(|v| v.as_u64())
                .unwrap_or(50) as u32;
            let idle = record
                .previous_state
                .get("scan_only_if_idle")
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            set_defender_performance(cpu, idle, false)?;
        }
        "edge" if record.target_id == "edge_background" => {
            let disable = record
                .previous_state
                .get("disable")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            set_edge_background_disabled(disable, false)?;
        }
        "indexing" => {
            let drive = record
                .previous_state
                .get("drive")
                .and_then(|v| v.as_str())
                .ok_or("Yedekte drive eksik")?;
            let enabled = record
                .previous_state
                .get("enabled")
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            set_drive_indexing(drive, enabled, false)?;
        }
        other => {
            return Err(format!(
                "'{other}' türündeki işlem otomatik geri alma desteklemiyor — Sistem Geri Yükleme Noktasını kullanabilirsiniz."
            ));
        }
    }

    mark_reverted(&record_id)?;
    Ok(format!("Geri alındı: {}", record.label))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            cmd_get_system_overview,
            cmd_list_services,
            cmd_set_service_mode,
            cmd_list_bloatware,
            cmd_remove_bloatware,
            cmd_list_tasks,
            cmd_set_task_enabled,
            cmd_list_tweaks,
            cmd_set_tweak,
            cmd_restart_explorer,
            cmd_list_power_plans,
            cmd_set_power_plan,
            cmd_get_edge_status,
            cmd_set_edge_background,
            cmd_uninstall_edge,
            cmd_get_defender_status,
            cmd_set_defender_performance,
            cmd_add_defender_exclusion,
            cmd_remove_defender_exclusion,
            cmd_open_windows_security,
            cmd_get_storage_indexing,
            cmd_set_drive_indexing,
            cmd_set_wsearch_mode,
            cmd_set_ntfs_last_access,
            cmd_create_restore_point,
            cmd_list_history,
            cmd_undo_record,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Win10Pulse");
}
