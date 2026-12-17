export type Lang = "tr" | "en";
export type RiskLevel = "safe" | "moderate" | "advanced";

export interface DiskSummary {
  drive_letter: string;
  label: string;
  media_type: string;
  size_gb: number;
  free_gb: number;
  indexing_enabled: boolean;
}

export interface SystemOverview {
  os_name: string;
  cpu_brand: string;
  physical_cores: number;
  logical_cores: number;
  cpu_usage_percent: number;
  total_memory_gb: number;
  used_memory_gb: number;
  memory_usage_percent: number;
  process_count: number;
  explorer_memory_mb: number;
  explorer_leak_warning: boolean;
  is_admin: boolean;
  has_ssd: boolean;
  has_hdd: boolean;
  disks: DiskSummary[];
}

export interface ServiceStatusView {
  id: string;
  service_name: string;
  is_per_user: boolean;
  category: string;
  risk: RiskLevel;
  recommended_mode: string;
  default_mode: string;
  hardware_hint?: string | null;
  title_tr: string;
  title_en: string;
  description_tr: string;
  description_en: string;
  impact_tr: string;
  impact_en: string;
  exists: boolean;
  current_state: string;
  current_start_mode: string;
  active_instance_name?: string | null;
}

export interface RegistryEntry {
  hive: string;
  path: string;
  name: string;
  value_type: string;
  apply_value: number | string;
  default_value: number | string;
}

export interface TweakStatusView {
  id: string;
  category: string;
  risk: RiskLevel;
  requires_explorer_restart: boolean;
  title_tr: string;
  title_en: string;
  description_tr: string;
  description_en: string;
  impact_tr: string;
  impact_en: string;
  entries: RegistryEntry[];
  applied: boolean;
}

export interface InstalledBloatwareView {
  package_name: string;
  category: string;
  risk: RiskLevel;
  title_tr: string;
  title_en: string;
  description_tr: string;
  description_en: string;
  installed: boolean;
}

export interface TaskStatusView {
  id: string;
  task_path: string;
  task_name: string;
  risk: RiskLevel;
  title_tr: string;
  title_en: string;
  description_tr: string;
  description_en: string;
  exists: boolean;
  current_state: string;
}

export interface PowerPlanInfo {
  guid: string;
  name: string;
  active: boolean;
}

export interface EdgeStatus {
  edge_installed: boolean;
  edge_version?: string | null;
  webview2_installed: boolean;
  webview2_version?: string | null;
  startup_boost_disabled: boolean;
  background_mode_disabled: boolean;
  update_blocked: boolean;
  alternative_browsers: string[];
}

export interface DefenderPerformanceStatus {
  available: boolean;
  scan_avg_cpu_load_factor: number;
  scan_only_if_idle_enabled: boolean;
  exclusion_paths: string[];
}

export interface StorageIndexingStatus {
  disks: DiskSummary[];
  wsearch_start_mode: string;
  wsearch_state: string;
  ntfs_last_access_disabled: boolean;
  ssd_trim_enabled: boolean;
}

export interface BackupRecord {
  id: string;
  timestamp: string;
  kind: string;
  target_id: string;
  label: string;
  previous_state: Record<string, unknown>;
  applied_state: Record<string, unknown>;
  reverted: boolean;
}
