use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

use crate::engine::ps::{ps_quote, run_powershell};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupRecord {
    pub id: String,
    pub timestamp: String,
    pub kind: String, // "service" | "tweak" | "task" | "defender" | "edge" | "indexing"
    pub target_id: String,
    pub label: String,
    pub previous_state: serde_json::Value,
    pub applied_state: serde_json::Value,
    pub reverted: bool,
}

fn backup_file_path() -> Result<PathBuf, String> {
    let base = std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::temp_dir());
    let dir = base.join("Win10Pulse").join("backups");
    fs::create_dir_all(&dir).map_err(|e| format!("Yedek klasörü oluşturulamadı: {e}"))?;
    Ok(dir.join("history.json"))
}

pub fn load_history() -> Result<Vec<BackupRecord>, String> {
    let path = backup_file_path()?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let content =
        fs::read_to_string(&path).map_err(|e| format!("Yedek geçmişi okunamadı: {e}"))?;
    serde_json::from_str(&content).map_err(|e| format!("Yedek JSON bozuk: {e}"))
}

pub fn save_history(records: &[BackupRecord]) -> Result<(), String> {
    let path = backup_file_path()?;
    let json = serde_json::to_string_pretty(records)
        .map_err(|e| format!("Yedek JSON serileştirilemedi: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Yedek dosyası yazılamadı: {e}"))
}

pub fn record_change(
    kind: &str,
    target_id: &str,
    label: &str,
    previous_state: serde_json::Value,
    applied_state: serde_json::Value,
) -> Result<BackupRecord, String> {
    let mut history = load_history().unwrap_or_default();
    let now = Utc::now();
    let record = BackupRecord {
        id: format!("{}_{}", now.timestamp_millis(), history.len()),
        timestamp: now.to_rfc3339(),
        kind: kind.to_string(),
        target_id: target_id.to_string(),
        label: label.to_string(),
        previous_state,
        applied_state,
        reverted: false,
    };
    history.insert(0, record.clone());
    save_history(&history)?;
    Ok(record)
}

pub fn mark_reverted(record_id: &str) -> Result<(), String> {
    let mut history = load_history()?;
    for item in &mut history {
        if item.id == record_id {
            item.reverted = true;
        }
    }
    save_history(&history)
}

pub fn create_restore_point(description: &str) -> Result<String, String> {
    let desc = if description.trim().is_empty() {
        "Win10Pulse Backup"
    } else {
        description
    };
    let script = format!(
        "Enable-ComputerRestore -Drive 'C:\\' -ErrorAction SilentlyContinue; \
         Checkpoint-Computer -Description {} -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop; \
         Write-Output 'OK'",
        ps_quote(desc)
    );
    run_powershell(&script)?;
    Ok(format!("Sistem Geri Yükleme Noktası oluşturuldu: {desc}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn backup_record_round_trip_json() {
        let rec = BackupRecord {
            id: "1".into(),
            timestamp: "2026-12-17T12:00:00Z".into(),
            kind: "service".into(),
            target_id: "DiagTrack".into(),
            label: "Telemetry".into(),
            previous_state: serde_json::json!({"mode": "auto"}),
            applied_state: serde_json::json!({"mode": "disabled"}),
            reverted: false,
        };
        let serialized = serde_json::to_string(&rec).unwrap();
        let parsed: BackupRecord = serde_json::from_str(&serialized).unwrap();
        assert_eq!(parsed.target_id, "DiagTrack");
        assert!(!parsed.reverted);
    }
}
