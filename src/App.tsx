import {
  Clock,
  Globe,
  HardDrive,
  History,
  LayoutDashboard,
  Loader2,
  PackageX,
  RefreshCw,
  ServerCog,
  Sliders,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, isTauriRuntime } from "./lib/api";
import { BloatwarePage } from "./pages/BloatwarePage";
import { DashboardPage } from "./pages/DashboardPage";
import { DefenderStoragePage } from "./pages/DefenderStoragePage";
import { DesktopPage } from "./pages/DesktopPage";
import { EdgePage } from "./pages/EdgePage";
import { HistoryPage } from "./pages/HistoryPage";
import { ServicesPage } from "./pages/ServicesPage";
import { TasksPage } from "./pages/TasksPage";
import type {
  BackupRecord,
  DefenderPerformanceStatus,
  EdgeStatus,
  InstalledBloatwareView,
  Lang,
  PowerPlanInfo,
  ServiceStatusView,
  StorageIndexingStatus,
  SystemOverview,
  TaskStatusView,
  TweakStatusView,
} from "./types";

type TabId =
  | "dashboard"
  | "services"
  | "bloatware"
  | "tasks"
  | "desktop"
  | "edge"
  | "defender_storage"
  | "history";

export default function App() {
  const [tab, setTab] = useState<TabId>("dashboard");
  const [lang, setLang] = useState<Lang>("tr");
  const [loadingTabs, setLoadingTabs] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const loadedTabsRef = useRef<Set<TabId>>(new Set());

  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [services, setServices] = useState<ServiceStatusView[]>([]);
  const [bloatware, setBloatware] = useState<InstalledBloatwareView[]>([]);
  const [tasks, setTasks] = useState<TaskStatusView[]>([]);
  const [tweaks, setTweaks] = useState<TweakStatusView[]>([]);
  const [powerPlans, setPowerPlans] = useState<PowerPlanInfo[]>([]);
  const [edgeStatus, setEdgeStatus] = useState<EdgeStatus | null>(null);
  const [defender, setDefender] = useState<DefenderPerformanceStatus | null>(null);
  const [storage, setStorage] = useState<StorageIndexingStatus | null>(null);
  const [history, setHistory] = useState<BackupRecord[]>([]);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const loadTab = useCallback(
    async (target: TabId, force = false) => {
      if (!isTauriRuntime()) return;
      if (!force && loadedTabsRef.current.has(target)) return;

      setLoadingTabs((prev) => ({ ...prev, [target]: true }));
      try {
        switch (target) {
          case "dashboard": {
            const ov = await api.getSystemOverview();
            setOverview(ov);
            break;
          }
          case "services": {
            const sv = await api.listServices();
            setServices(sv);
            break;
          }
          case "bloatware": {
            const bl = await api.listBloatware();
            setBloatware(bl);
            break;
          }
          case "tasks": {
            const tk = await api.listTasks();
            setTasks(tk);
            break;
          }
          case "desktop": {
            const [tw, pp] = await Promise.all([api.listTweaks(), api.listPowerPlans()]);
            setTweaks(tw);
            setPowerPlans(pp);
            break;
          }
          case "edge": {
            const ed = await api.getEdgeStatus();
            setEdgeStatus(ed);
            break;
          }
          case "defender_storage": {
            const [df, st] = await Promise.all([
              api.getDefenderStatus(),
              api.getStorageIndexing(),
            ]);
            setDefender(df);
            setStorage(st);
            break;
          }
          case "history": {
            const hi = await api.listHistory();
            setHistory(hi);
            break;
          }
        }
        loadedTabsRef.current.add(target);
      } catch (e) {
        showToast("err", String(e));
      } finally {
        setLoadingTabs((prev) => ({ ...prev, [target]: false }));
      }
    },
    [showToast]
  );

  // Lazy-load ONLY the currently active tab on mount or tab change
  useEffect(() => {
    loadTab(tab, false);
  }, [tab, loadTab]);

  const invalidateTabs = (targets: TabId[]) => {
    for (const t of targets) {
      loadedTabsRef.current.delete(t);
    }
  };

  const runAction = async (
    id: string,
    fn: () => Promise<string>,
    refreshNow: TabId[],
    markStale: TabId[] = []
  ) => {
    setBusyId(id);
    try {
      const msg = await fn();
      showToast("ok", msg);
      invalidateTabs(markStale);
      await Promise.all(refreshNow.map((t) => loadTab(t, true)));
    } catch (e) {
      showToast("err", String(e));
    } finally {
      setBusyId(null);
    }
  };

  const tr = lang === "tr";
  const isCurrentTabLoading = !!loadingTabs[tab];

  const navItems: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: tr ? "Sistem Özeti" : "Overview", icon: LayoutDashboard },
    { id: "services", label: tr ? "Hizmetler" : "Services", icon: ServerCog },
    { id: "bloatware", label: tr ? "UWP Uygulamalar" : "Bloatware Apps", icon: PackageX },
    { id: "tasks", label: tr ? "Zamanlanmış Görevler" : "Scheduled Tasks", icon: Clock },
    { id: "desktop", label: tr ? "Masaüstü & Akıcılık" : "Desktop & Tweaks", icon: Sliders },
    { id: "edge", label: "Microsoft Edge", icon: Globe },
    {
      id: "defender_storage",
      label: tr ? "Defender & Diskler" : "Defender & Storage",
      icon: HardDrive,
    },
    { id: "history", label: tr ? "Geçmiş & Geri Al" : "History & Undo", icon: History },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-surface-950 text-slate-100">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-surface-900">
        <div className="flex items-center gap-2.5 border-b border-slate-800 px-5 py-4">
          <img
            src="/winikon.png"
            alt="Win10Pulse"
            className="h-9 w-9 shrink-0 rounded-xl object-contain"
          />
          <div>
            <div className="text-base font-bold tracking-tight text-white">Win10Pulse</div>
            <div className="text-[11px] text-slate-400">v0.1.1 • MIT Open Source</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? "bg-sky-600/20 text-sky-300 border border-sky-500/30"
                    : "text-slate-300 hover:bg-surface-800 hover:text-white border border-transparent"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {loadingTabs[item.id] && (
                  <Loader2 className="ml-auto h-3.5 w-3.5 shrink-0 animate-spin text-sky-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 space-y-2">
          {isTauriRuntime() && tab !== "dashboard" && (
            <button
              onClick={() => loadTab(tab, true)}
              disabled={isCurrentTabLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-surface-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-surface-800 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isCurrentTabLoading ? "animate-spin" : ""}`}
              />
              {tr ? "Sekmeyi Yenile" : "Refresh Tab"}
            </button>
          )}

          <div className="flex items-center justify-between rounded-lg bg-surface-950 px-3 py-2 text-xs">
            <span className="text-slate-400">{tr ? "Dil / Language" : "Language"}</span>
            <div className="inline-flex gap-1">
              {(["tr", "en"] as const).map((code) => (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className={`rounded px-2 py-0.5 font-semibold uppercase ${
                    lang === code ? "bg-sky-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative flex-1 overflow-y-auto p-6 lg:p-8">
        {!isTauriRuntime() && (
          <div className="mb-5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
            {tr
              ? "Web Önizleme Modu: Gerçek Windows hizmet/kayıt defteri işlemleri için uygulamayı Tauri masaüstü uygulaması olarak çalıştırın (npm run tauri dev)."
              : "Web Preview Mode: Run via Tauri desktop runtime (npm run tauri dev) to execute live Windows operations."}
          </div>
        )}

        {isCurrentTabLoading && !loadedTabsRef.current.has(tab) && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-800 bg-surface-900 px-4 py-2.5 text-xs text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            <span>
              {tr ? "Sistem verileri arka planda okunuyor..." : "Reading live Windows state..."}
            </span>
          </div>
        )}

        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 max-w-md rounded-xl border px-4 py-3 text-sm font-medium shadow-xl ${
              toast.type === "ok"
                ? "border-emerald-500/40 bg-emerald-950/95 text-emerald-200"
                : "border-rose-500/40 bg-rose-950/95 text-rose-200"
            }`}
          >
            {toast.text}
          </div>
        )}

        {tab === "dashboard" && (
          <DashboardPage
            lang={lang}
            overview={overview}
            loading={!!loadingTabs.dashboard}
            onRefresh={() => loadTab("dashboard", true)}
            onCreateRestorePoint={() =>
              runAction(
                "restore",
                () => api.createRestorePoint("Win10Pulse Manual Backup"),
                []
              )
            }
            onRestartExplorer={() =>
              runAction("explorer", api.restartExplorer, ["dashboard"])
            }
            onNavigate={(t) => setTab(t as TabId)}
          />
        )}

        {tab === "services" && (
          <ServicesPage
            lang={lang}
            services={services}
            overview={overview}
            busyId={busyId}
            onChangeMode={(id, mode) =>
              runAction(
                id,
                () => api.setServiceMode(id, mode),
                ["services"],
                ["history", "dashboard"]
              )
            }
          />
        )}

        {tab === "bloatware" && (
          <BloatwarePage
            lang={lang}
            items={bloatware}
            busyId={busyId}
            onRemove={(pkg, prov) =>
              runAction(
                pkg,
                () => api.removeBloatware(pkg, prov),
                ["bloatware"],
                ["dashboard"]
              )
            }
          />
        )}

        {tab === "tasks" && (
          <TasksPage
            lang={lang}
            tasks={tasks}
            busyId={busyId}
            onToggle={(id, enabled) =>
              runAction(
                id,
                () => api.setTaskEnabled(id, enabled),
                ["tasks"],
                ["history"]
              )
            }
          />
        )}

        {tab === "desktop" && (
          <DesktopPage
            lang={lang}
            tweaks={tweaks}
            powerPlans={powerPlans}
            busyId={busyId}
            onToggleTweak={(id, apply) =>
              runAction(
                id,
                () => api.setTweak(id, apply),
                ["desktop"],
                ["history"]
              )
            }
            onSetPowerPlan={(guid) =>
              runAction(guid, () => api.setPowerPlan(guid), ["desktop"])
            }
            onRestartExplorer={() =>
              runAction("explorer", api.restartExplorer, [], ["dashboard"])
            }
          />
        )}

        {tab === "edge" && (
          <EdgePage
            lang={lang}
            status={edgeStatus}
            busy={busyId !== null}
            onToggleBackground={(disable) =>
              runAction(
                "edge_bg",
                () => api.setEdgeBackground(disable),
                ["edge"],
                ["history"]
              )
            }
            onUninstall={(allow) =>
              runAction(
                "edge_rm",
                () => api.uninstallEdge(allow),
                ["edge"],
                ["history", "bloatware"]
              )
            }
          />
        )}

        {tab === "defender_storage" && (
          <DefenderStoragePage
            lang={lang}
            defender={defender}
            storage={storage}
            busy={busyId !== null}
            onSaveDefender={(cpu, idle) =>
              runAction(
                "def_perf",
                () => api.setDefenderPerformance(cpu, idle),
                ["defender_storage"],
                ["history"]
              )
            }
            onAddExclusion={(p) =>
              runAction(
                "def_add",
                () => api.addDefenderExclusion(p),
                ["defender_storage"]
              )
            }
            onRemoveExclusion={(p) =>
              runAction(
                "def_rm",
                () => api.removeDefenderExclusion(p),
                ["defender_storage"]
              )
            }
            onOpenSecurity={() => runAction("def_open", api.openWindowsSecurity, [])}
            onToggleDriveIndexing={(drive, enabled) =>
              runAction(
                drive,
                () => api.setDriveIndexing(drive, enabled),
                ["defender_storage"],
                ["history", "dashboard"]
              )
            }
            onSetWSearch={(mode) =>
              runAction(
                "wsearch",
                () => api.setWSearchMode(mode),
                ["defender_storage"]
              )
            }
            onToggleNtfsLastAccess={(disable) =>
              runAction(
                "ntfs",
                () => api.setNtfsLastAccess(disable),
                ["defender_storage"]
              )
            }
          />
        )}

        {tab === "history" && (
          <HistoryPage
            lang={lang}
            records={history}
            busyId={busyId}
            onUndo={(id) =>
              runAction(
                id,
                () => api.undoRecord(id),
                ["history"],
                ["services", "tasks", "desktop", "edge", "defender_storage", "dashboard"]
              )
            }
            onCreateRestorePoint={() =>
              runAction("restore", () => api.createRestorePoint("Win10Pulse Backup"), [])
            }
          />
        )}
      </main>
    </div>
  );
}
