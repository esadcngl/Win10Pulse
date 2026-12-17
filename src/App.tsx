import {
  Clock,
  Globe,
  HardDrive,
  History,
  LayoutDashboard,
  PackageX,
  ServerCog,
  Sliders,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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
    setTimeout(() => setToast(null), 4500);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!isTauriRuntime()) return;
    setLoading(true);
    try {
      const [ov, sv, bl, tk, tw, pp, ed, df, st, hi] = await Promise.all([
        api.getSystemOverview(),
        api.listServices(),
        api.listBloatware(),
        api.listTasks(),
        api.listTweaks(),
        api.listPowerPlans(),
        api.getEdgeStatus(),
        api.getDefenderStatus(),
        api.getStorageIndexing(),
        api.listHistory(),
      ]);
      setOverview(ov);
      setServices(sv);
      setBloatware(bl);
      setTasks(tk);
      setTweaks(tw);
      setPowerPlans(pp);
      setEdgeStatus(ed);
      setDefender(df);
      setStorage(st);
      setHistory(hi);
    } catch (e) {
      showToast("err", String(e));
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const runAction = async (id: string, fn: () => Promise<string>) => {
    setBusyId(id);
    try {
      const msg = await fn();
      showToast("ok", msg);
      await refreshAll();
    } catch (e) {
      showToast("err", String(e));
    } finally {
      setBusyId(null);
    }
  };

  const tr = lang === "tr";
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
            <div className="text-[11px] text-slate-400">v0.1.0 • MIT Open Source</div>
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
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? "bg-sky-600/20 text-sky-300 border border-sky-500/30"
                    : "text-slate-300 hover:bg-surface-800 hover:text-white border border-transparent"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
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
            loading={loading}
            onRefresh={refreshAll}
            onCreateRestorePoint={() =>
              runAction("restore", () => api.createRestorePoint("Win10Pulse Manual Backup"))
            }
            onRestartExplorer={() => runAction("explorer", api.restartExplorer)}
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
              runAction(id, () => api.setServiceMode(id, mode))
            }
          />
        )}

        {tab === "bloatware" && (
          <BloatwarePage
            lang={lang}
            items={bloatware}
            busyId={busyId}
            onRemove={(pkg, prov) =>
              runAction(pkg, () => api.removeBloatware(pkg, prov))
            }
          />
        )}

        {tab === "tasks" && (
          <TasksPage
            lang={lang}
            tasks={tasks}
            busyId={busyId}
            onToggle={(id, enabled) =>
              runAction(id, () => api.setTaskEnabled(id, enabled))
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
              runAction(id, () => api.setTweak(id, apply))
            }
            onSetPowerPlan={(guid) =>
              runAction(guid, () => api.setPowerPlan(guid))
            }
            onRestartExplorer={() => runAction("explorer", api.restartExplorer)}
          />
        )}

        {tab === "edge" && (
          <EdgePage
            lang={lang}
            status={edgeStatus}
            busy={busyId !== null}
            onToggleBackground={(disable) =>
              runAction("edge_bg", () => api.setEdgeBackground(disable))
            }
            onUninstall={(allow) =>
              runAction("edge_rm", () => api.uninstallEdge(allow))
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
              runAction("def_perf", () => api.setDefenderPerformance(cpu, idle))
            }
            onAddExclusion={(p) =>
              runAction("def_add", () => api.addDefenderExclusion(p))
            }
            onRemoveExclusion={(p) =>
              runAction("def_rm", () => api.removeDefenderExclusion(p))
            }
            onOpenSecurity={() => runAction("def_open", api.openWindowsSecurity)}
            onToggleDriveIndexing={(drive, enabled) =>
              runAction(drive, () => api.setDriveIndexing(drive, enabled))
            }
            onSetWSearch={(mode) =>
              runAction("wsearch", () => api.setWSearchMode(mode))
            }
            onToggleNtfsLastAccess={(disable) =>
              runAction("ntfs", () => api.setNtfsLastAccess(disable))
            }
          />
        )}

        {tab === "history" && (
          <HistoryPage
            lang={lang}
            records={history}
            busyId={busyId}
            onUndo={(id) => runAction(id, () => api.undoRecord(id))}
            onCreateRestorePoint={() =>
              runAction("restore", () => api.createRestorePoint("Win10Pulse Backup"))
            }
          />
        )}
      </main>
    </div>
  );
}
