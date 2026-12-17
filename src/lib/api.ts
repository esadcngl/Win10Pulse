import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  BackupRecord,
  DefenderPerformanceStatus,
  EdgeStatus,
  InstalledBloatwareView,
  PowerPlanInfo,
  ServiceStatusView,
  StorageIndexingStatus,
  SystemOverview,
  TaskStatusView,
  TweakStatusView,
} from "../types";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauriRuntime()) {
    throw new Error("Tauri masaüstü çalışma zamanı aktif değil (yalnızca önizleme modu).");
  }
  return invoke<T>(cmd, args);
}

export const api = {
  getSystemOverview: () => call<SystemOverview>("cmd_get_system_overview"),
  listServices: () => call<ServiceStatusView[]>("cmd_list_services"),
  setServiceMode: (id: string, targetMode: string) =>
    call<string>("cmd_set_service_mode", { id, targetMode }),

  listBloatware: () => call<InstalledBloatwareView[]>("cmd_list_bloatware"),
  removeBloatware: (packageName: string, removeProvisioned: boolean) =>
    call<string>("cmd_remove_bloatware", { packageName, removeProvisioned }),

  listTasks: () => call<TaskStatusView[]>("cmd_list_tasks"),
  setTaskEnabled: (id: string, enabled: boolean) =>
    call<string>("cmd_set_task_enabled", { id, enabled }),

  listTweaks: () => call<TweakStatusView[]>("cmd_list_tweaks"),
  setTweak: (id: string, apply: boolean) =>
    call<string>("cmd_set_tweak", { id, apply }),
  restartExplorer: () => call<string>("cmd_restart_explorer"),
  listPowerPlans: () => call<PowerPlanInfo[]>("cmd_list_power_plans"),
  setPowerPlan: (guid: string) => call<string>("cmd_set_power_plan", { guid }),

  getEdgeStatus: () => call<EdgeStatus>("cmd_get_edge_status"),
  setEdgeBackground: (disable: boolean) =>
    call<string>("cmd_set_edge_background", { disable }),
  uninstallEdge: (allowWithoutAltBrowser: boolean) =>
    call<string>("cmd_uninstall_edge", { allowWithoutAltBrowser }),

  getDefenderStatus: () => call<DefenderPerformanceStatus>("cmd_get_defender_status"),
  setDefenderPerformance: (cpuLoadFactor: number, scanOnlyIfIdle: boolean) =>
    call<string>("cmd_set_defender_performance", { cpuLoadFactor, scanOnlyIfIdle }),
  addDefenderExclusion: (folderPath: string) =>
    call<string>("cmd_add_defender_exclusion", { folderPath }),
  removeDefenderExclusion: (folderPath: string) =>
    call<string>("cmd_remove_defender_exclusion", { folderPath }),
  openWindowsSecurity: () => call<string>("cmd_open_windows_security"),

  getStorageIndexing: () => call<StorageIndexingStatus>("cmd_get_storage_indexing"),
  setDriveIndexing: (driveLetter: string, enabled: boolean) =>
    call<string>("cmd_set_drive_indexing", { driveLetter, enabled }),
  setWSearchMode: (targetMode: string) =>
    call<string>("cmd_set_wsearch_mode", { targetMode }),
  setNtfsLastAccess: (disable: boolean) =>
    call<string>("cmd_set_ntfs_last_access", { disable }),

  createRestorePoint: (description: string) =>
    call<string>("cmd_create_restore_point", { description }),
  listHistory: () => call<BackupRecord[]>("cmd_list_history"),
  undoRecord: (recordId: string) => call<string>("cmd_undo_record", { recordId }),

  pickFolder: async (): Promise<string | null> => {
    if (!isTauriRuntime()) return null;
    const selected = await open({ directory: true, multiple: false });
    return typeof selected === "string" ? selected : null;
  },
};
