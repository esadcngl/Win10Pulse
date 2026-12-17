use serde::{Deserialize, Serialize};

pub const PROTECTED_SERVICES: &[&str] = &[
    "nsi",
    "appxsvc",
    "coremessagingregistrar",
    "cryptsvc",
    "dcomlaunch",
    "rpcss",
    "rpceptmapper",
    "usosvc",
    "wuauserv",
    "wdiservicehost",
    "wdisystemhost",
    "dhcp",
    "dnscache",
    "plugplay",
    "audiosrv",
    "audioendpointbuilder",
    "eventlog",
    "windefend",
    "wdnissvc",
    "securityhealthservice",
    "bfe",
    "mpssvc",
    "wscsvc",
    "power",
    "profsvc",
    "samss",
    "schedule",
    "winmgmt",
    "wlansvc",
    "lsm",
    "sgrmbroker",
    "staterepository",
    "usermanager",
    "nvdisplay.containerlocalsystem",
];

pub const PROTECTED_PACKAGES: &[&str] = &[
    "microsoft.windows.shellexperiencehost",
    "microsoft.windows.startmenuexperiencehost",
    "microsoft.windows.sechealthui",
    "microsoft.windows.cortana",
    "microsoft.accountscontrol",
    "microsoft.lockapp",
    "microsoft.creddialoghost",
    "microsoft.bioenrollment",
    "microsoft.win32webviewhost",
    "microsoft.windowsstore",
    "microsoft.desktopappinstaller",
    "microsoft.storepurchaseapp",
    "microsoft.ui.xaml",
    "microsoft.vclibs",
    "microsoft.net.native",
    "microsoft.windowscalculator",
    "microsoft.screensketch",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceCatalogItem {
    pub id: String,
    pub service_name: String,
    pub is_per_user: bool,
    pub category: String,
    pub risk: String,
    pub recommended_mode: String,
    pub default_mode: String,
    pub hardware_hint: Option<String>,
    pub title_tr: String,
    pub title_en: String,
    pub description_tr: String,
    pub description_en: String,
    pub impact_tr: String,
    pub impact_en: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RegistryEntry {
    pub hive: String,
    pub path: String,
    pub name: String,
    pub value_type: String,
    pub apply_value: serde_json::Value,
    pub default_value: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TweakCatalogItem {
    pub id: String,
    pub category: String,
    pub risk: String,
    pub requires_explorer_restart: bool,
    pub title_tr: String,
    pub title_en: String,
    pub description_tr: String,
    pub description_en: String,
    pub impact_tr: String,
    pub impact_en: String,
    pub entries: Vec<RegistryEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BloatwareCatalogItem {
    pub package_name: String,
    pub category: String,
    pub risk: String,
    pub title_tr: String,
    pub title_en: String,
    pub description_tr: String,
    pub description_en: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskCatalogItem {
    pub id: String,
    pub task_path: String,
    pub task_name: String,
    pub risk: String,
    pub title_tr: String,
    pub title_en: String,
    pub description_tr: String,
    pub description_en: String,
}

pub fn is_service_protected(name: &str) -> bool {
    let lower = name.to_lowercase();
    let base = lower.split('_').next().unwrap_or(&lower);
    PROTECTED_SERVICES.iter().any(|&p| p == lower || p == base)
}

pub fn is_package_protected(package_name: &str) -> bool {
    let lower = package_name.to_lowercase();
    PROTECTED_PACKAGES
        .iter()
        .any(|&p| lower == p || lower.starts_with(p))
}

pub fn load_services_catalog() -> Result<Vec<ServiceCatalogItem>, String> {
    let raw = include_str!("../../../catalog/services.json");
    serde_json::from_str(raw).map_err(|e| format!("Failed to parse services catalog: {e}"))
}

pub fn load_tweaks_catalog() -> Result<Vec<TweakCatalogItem>, String> {
    let raw = include_str!("../../../catalog/tweaks.json");
    serde_json::from_str(raw).map_err(|e| format!("Failed to parse tweaks catalog: {e}"))
}

pub fn load_bloatware_catalog() -> Result<Vec<BloatwareCatalogItem>, String> {
    let raw = include_str!("../../../catalog/bloatware.json");
    serde_json::from_str(raw).map_err(|e| format!("Failed to parse bloatware catalog: {e}"))
}

pub fn load_tasks_catalog() -> Result<Vec<TaskCatalogItem>, String> {
    let raw = include_str!("../../../catalog/tasks.json");
    serde_json::from_str(raw).map_err(|e| format!("Failed to parse tasks catalog: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn catalogs_parse_and_respect_blacklists() {
        let services = load_services_catalog().expect("services catalog should parse");
        assert!(!services.is_empty());
        for s in &services {
            assert!(
                !is_service_protected(&s.service_name),
                "Catalog service {} must not be in protected list",
                s.service_name
            );
        }

        let bloat = load_bloatware_catalog().expect("bloatware catalog should parse");
        assert!(!bloat.is_empty());
        for b in &bloat {
            assert!(
                !is_package_protected(&b.package_name),
                "Catalog package {} must not be in protected list",
                b.package_name
            );
        }

        let tweaks = load_tweaks_catalog().expect("tweaks catalog should parse");
        assert!(!tweaks.is_empty());

        let tasks = load_tasks_catalog().expect("tasks catalog should parse");
        assert!(!tasks.is_empty());
    }

    #[test]
    fn protected_checks_block_critical_items() {
        assert!(is_service_protected("nsi"));
        assert!(is_service_protected("NSI"));
        assert!(is_service_protected("WinDefend"));
        assert!(is_service_protected("UsoSvc"));
        assert!(!is_service_protected("DiagTrack"));

        assert!(is_package_protected("Microsoft.WindowsStore"));
        assert!(is_package_protected("Microsoft.UI.Xaml.2.8"));
        assert!(!is_package_protected("Microsoft.Copilot"));
    }
}
