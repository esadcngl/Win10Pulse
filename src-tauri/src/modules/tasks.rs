use serde::{Deserialize, Serialize};
use std::collections::HashMap;

use crate::engine::backup::record_change;
use crate::engine::catalog::{load_tasks_catalog, TaskCatalogItem};
use crate::engine::ps::{ps_quote, run_powershell};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskStatusView {
    #[serde(flatten)]
    pub item: TaskCatalogItem,
    pub exists: bool,
    pub current_state: String, // "Ready" | "Disabled" | "Running" | "NotFound"
}

#[derive(Debug, Deserialize)]
struct RawTask {
    #[serde(rename = "TaskPath")]
    task_path: String,
    #[serde(rename = "TaskName")]
    task_name: String,
    #[serde(rename = "State")]
    state: serde_json::Value,
}

fn state_to_string(v: &serde_json::Value) -> String {
    if let Some(s) = v.as_str() {
        return s.to_string();
    }
    match v.as_u64() {
        Some(1) => "Disabled".to_string(),
        Some(2) => "Queued".to_string(),
        Some(3) => "Ready".to_string(),
        Some(4) => "Running".to_string(),
        _ => "Unknown".to_string(),
    }
}

pub fn list_tasks_status() -> Result<Vec<TaskStatusView>, String> {
    let catalog = load_tasks_catalog()?;
    let script = "Get-ScheduledTask | Select-Object TaskPath, TaskName, State | ConvertTo-Json -Compress";
    let raw_json = run_powershell(script).unwrap_or_else(|_| "[]".to_string());

    let live: Vec<RawTask> = if raw_json.starts_with('[') {
        serde_json::from_str(&raw_json).unwrap_or_default()
    } else if raw_json.starts_with('{') {
        serde_json::from_str::<RawTask>(&raw_json)
            .map(|x| vec![x])
            .unwrap_or_default()
    } else {
        Vec::new()
    };

    let mut map: HashMap<String, String> = HashMap::new();
    for t in live {
        let key = format!("{}{}", t.task_path.to_lowercase(), t.task_name.to_lowercase());
        map.insert(key, state_to_string(&t.state));
    }

    let mut out = Vec::with_capacity(catalog.len());
    for item in catalog {
        let key = format!(
            "{}{}",
            item.task_path.to_lowercase(),
            item.task_name.to_lowercase()
        );
        if let Some(state) = map.get(&key) {
            out.push(TaskStatusView {
                exists: true,
                current_state: state.clone(),
                item,
            });
        } else {
            out.push(TaskStatusView {
                exists: false,
                current_state: "NotFound".to_string(),
                item,
            });
        }
    }

    Ok(out)
}

pub fn set_task_enabled_internal(
    task_path: &str,
    task_name: &str,
    enabled: bool,
    record_backup: bool,
) -> Result<String, String> {
    let cmd = if enabled {
        "Enable-ScheduledTask"
    } else {
        "Disable-ScheduledTask"
    };

    let script = format!(
        "{0} -TaskPath {1} -TaskName {2} -ErrorAction Stop | Out-Null; Write-Output 'OK'",
        cmd,
        ps_quote(task_path),
        ps_quote(task_name)
    );

    run_powershell(&script)?;

    if record_backup {
        let _ = record_change(
            "task",
            &format!("{task_path}{task_name}"),
            &format!(
                "Zamanlanmış Görev: {task_name} ({})",
                if enabled { "Etkin" } else { "Devre Dışı" }
            ),
            serde_json::json!({ "task_path": task_path, "task_name": task_name, "enabled": !enabled }),
            serde_json::json!({ "task_path": task_path, "task_name": task_name, "enabled": enabled }),
        );
    }

    Ok(format!(
        "{task_name} → {}",
        if enabled { "Etkin" } else { "Devre Dışı" }
    ))
}

pub fn set_task_by_id(id: &str, enabled: bool) -> Result<String, String> {
    let catalog = load_tasks_catalog()?;
    let item = catalog
        .into_iter()
        .find(|t| t.id == id)
        .ok_or_else(|| format!("Katalogda görev bulunamadı: {id}"))?;
    set_task_enabled_internal(&item.task_path, &item.task_name, enabled, true)
}
