import {
  Activity,
  AlertTriangle,
  Cpu,
  HardDrive,
  MemoryStick,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { Lang, SystemOverview } from "../types";

interface Props {
  lang: Lang;
  overview: SystemOverview | null;
  loading: boolean;
  onRefresh: () => void;
  onCreateRestorePoint: () => void;
  onRestartExplorer: () => void;
  onNavigate: (tab: string) => void;
}

export function DashboardPage({
  lang,
  overview,
  loading,
  onRefresh,
  onCreateRestorePoint,
  onRestartExplorer,
  onNavigate,
}: Props) {
  const tr = lang === "tr";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {tr ? "Sistem Özeti & Donanım Analizi" : "System Overview & Hardware Analysis"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {overview
              ? overview.os_name
              : tr
              ? "Sistem bilgileri yükleniyor..."
              : "Loading system metrics..."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onCreateRestorePoint}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
          >
            <ShieldCheck className="h-4 w-4" />
            {tr ? "Geri Yükleme Noktası Oluştur" : "Create Restore Point"}
          </button>
          <button
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-surface-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-surface-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {tr ? "Yenile" : "Refresh"}
          </button>
        </div>
      </div>

      {overview && !overview.is_admin && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">
              {tr ? "Yönetici Yetkisi Algılanmadı" : "Administrator Privileges Not Detected"}
            </p>
            <p className="mt-0.5 text-amber-200/80">
              {tr
                ? "Hizmet, kayıt defteri ve Edge değişiklikleri için uygulamayı Yönetici olarak çalıştırın."
                : "Run Win10Pulse as Administrator to apply service, registry, and Edge changes."}
            </p>
          </div>
        </div>
      )}

      {overview?.explorer_leak_warning && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-200">
                {tr
                  ? `explorer.exe Yüksek Bellek Kullanımı (${overview.explorer_memory_mb} MB)`
                  : `High explorer.exe Memory Usage (${overview.explorer_memory_mb} MB)`}
              </p>
              <p className="mt-0.5 text-sm text-rose-200/80">
                {tr
                  ? "Windows 10'da Haberler/İlgi Alanları ve Arama Vurguları bu şişmeye yol açar. Masaüstü sekmesinden kapatıp Explorer'ı yenileyebilirsiniz."
                  : "News & Interests and Search Highlights often cause this leak on Windows 10. Disable them under Desktop & Tweaks and restart Explorer."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate("desktop")}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500"
            >
              {tr ? "Masaüstü Ayarlarına Git" : "Open Desktop Tweaks"}
            </button>
            <button
              onClick={onRestartExplorer}
              className="rounded-lg border border-rose-400/40 bg-rose-950/50 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-900/60"
            >
              {tr ? "Explorer'ı Yeniden Başlat" : "Restart Explorer"}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">CPU</span>
            <Cpu className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {overview ? `${overview.cpu_usage_percent}%` : "—"}
          </p>
          <p className="mt-1 truncate text-xs text-slate-400">
            {overview
              ? `${overview.cpu_brand} (${overview.physical_cores}C / ${overview.logical_cores}T)`
              : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              {tr ? "Bellek (RAM)" : "Memory (RAM)"}
            </span>
            <MemoryStick className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {overview ? `${overview.used_memory_gb} / ${overview.total_memory_gb} GB` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {overview ? `%${overview.memory_usage_percent} ${tr ? "kullanımda" : "in use"}` : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              {tr ? "Aktif Süreçler" : "Active Processes"}
            </span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {overview ? overview.process_count : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {overview
              ? `explorer.exe: ${overview.explorer_memory_mb} MB`
              : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              {tr ? "Depolama Profili" : "Storage Profile"}
            </span>
            <HardDrive className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {overview
              ? overview.has_ssd && overview.has_hdd
                ? "SSD + HDD (Hibrit)"
                : overview.has_ssd
                ? "SSD"
                : overview.has_hdd
                ? "HDD"
                : tr
                ? "Algılanıyor"
                : "Detecting"
              : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {overview && overview.has_hdd
              ? tr
                ? "HDD sürücü indekslemesini kapatmanız önerilir."
                : "Disabling indexing on HDD drives is recommended."
              : tr
              ? "Donanım tabanlı öneriler aktif."
              : "Hardware-aware recommendations active."}
          </p>
        </div>
      </div>

      {overview && overview.disks.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-surface-900 p-5">
          <h2 className="text-base font-semibold text-white">
            {tr ? "Algılanan Sürücüler" : "Detected Volumes"}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {overview.disks.map((d) => (
              <div
                key={d.drive_letter}
                className="rounded-lg border border-slate-800 bg-surface-800/70 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    {d.drive_letter} {d.label}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      d.media_type === "SSD"
                        ? "bg-sky-500/15 text-sky-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {d.media_type}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">
                  {d.free_gb} GB {tr ? "boş" : "free"} / {d.size_gb} GB
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {tr ? "İndeksleme:" : "Indexing:"}{" "}
                  <span className={d.indexing_enabled ? "text-amber-300" : "text-emerald-300"}>
                    {d.indexing_enabled
                      ? tr
                        ? "Açık"
                        : "Enabled"
                      : tr
                      ? "Kapalı"
                      : "Disabled"}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
