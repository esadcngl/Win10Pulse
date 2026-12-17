import { ExternalLink, FolderPlus, HardDrive, Shield, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { DefenderPerformanceStatus, Lang, StorageIndexingStatus } from "../types";

interface Props {
  lang: Lang;
  defender: DefenderPerformanceStatus | null;
  storage: StorageIndexingStatus | null;
  busy: boolean;
  onSaveDefender: (cpu: number, idleOnly: boolean) => void;
  onAddExclusion: (path: string) => void;
  onRemoveExclusion: (path: string) => void;
  onOpenSecurity: () => void;
  onToggleDriveIndexing: (drive: string, enabled: boolean) => void;
  onSetWSearch: (mode: string) => void;
  onToggleNtfsLastAccess: (disable: boolean) => void;
}

export function DefenderStoragePage({
  lang,
  defender,
  storage,
  busy,
  onSaveDefender,
  onAddExclusion,
  onRemoveExclusion,
  onOpenSecurity,
  onToggleDriveIndexing,
  onSetWSearch,
  onToggleNtfsLastAccess,
}: Props) {
  const tr = lang === "tr";
  const [cpuCap, setCpuCap] = useState(defender?.scan_avg_cpu_load_factor ?? 20);
  const [idleOnly, setIdleOnly] = useState(defender?.scan_only_if_idle_enabled ?? true);
  const [manualPath, setManualPath] = useState("");

  useEffect(() => {
    if (defender) {
      setCpuCap(defender.scan_avg_cpu_load_factor);
      setIdleOnly(defender.scan_only_if_idle_enabled);
    }
  }, [defender]);

  const handleBrowse = async () => {
    const picked = await api.pickFolder();
    if (picked) {
      onAddExclusion(picked);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {tr ? "Defender Performans Modu & Disk İndeksleme" : "Defender Performance & Storage Indexing"}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {tr
            ? "Resmi Windows Defender performans API'leri (Set-MpPreference / Add-MpPreference) ve SSD/HDD farkındalıklı disk indeksleme yönetimi."
            : "Official Windows Defender performance controls (Set-MpPreference / Add-MpPreference) and SSD/HDD-aware indexing management."}
        </p>
      </div>

      {/* Defender Card */}
      <div className="rounded-xl border border-slate-800 bg-surface-900 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">
                {tr ? "Windows Defender Performans Modu (Resmi)" : "Windows Defender Performance Mode (Official)"}
              </h2>
              <p className="text-xs text-slate-400">
                {tr
                  ? "Korumayı kapatmadan MsMpEng.exe kaynaklı CPU/disk sıçramalarını sınırlar."
                  : "Limits MsMpEng.exe CPU/disk spikes without weakening core protection."}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenSecurity}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-surface-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-surface-700"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {tr ? "Windows Güvenliğini Aç" : "Open Windows Security"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-surface-950 p-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-200">
                {tr ? "Tarama Maksimum CPU Tavanı" : "Max Scan CPU Load Factor"}
              </label>
              <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-bold text-sky-300">
                %{cpuCap}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={50}
              step={5}
              value={cpuCap}
              onChange={(e) => setCpuCap(Number(e.target.value))}
              className="mt-3 w-full accent-sky-500"
            />
            <p className="mt-1.5 text-xs text-slate-400">
              {tr
                ? "2 çekirdekli işlemciler için önerilen değer: %15–%20 (Windows varsayılanı: %50)."
                : "Recommended for dual-core CPUs: 15–20% (Windows default: 50%)."}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-slate-800 bg-surface-950 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={idleOnly}
                onChange={(e) => setIdleOnly(e.target.checked)}
                className="mt-1 h-4 w-4 rounded accent-emerald-500"
              />
              <div>
                <p className="text-sm font-medium text-slate-200">
                  {tr ? "Yalnızca Bilgisayar Boştayken Tara" : "Scan Only When Computer Is Idle"}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Set-MpPreference -ScanOnlyIfIdleEnabled
                </p>
              </div>
            </label>

            <button
              disabled={busy || !defender?.available}
              onClick={() => onSaveDefender(cpuCap, idleOnly)}
              className="mt-3 self-end rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              {tr ? "Defender Ayarlarını Kaydet" : "Save Defender Settings"}
            </button>
          </div>
        </div>

        {/* Folder Exclusions */}
        <div className="rounded-lg border border-slate-800 bg-surface-950 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {tr ? "Klasör Dışlamaları (Geliştirici / Oyun Klasörleri)" : "Folder Exclusions (Dev / Game Directories)"}
              </h3>
              <p className="text-xs text-slate-400">
                {tr
                  ? "Proje klasörleri, node_modules, .cargo veya Steam kütüphanesini dışlamak ciddi akıcılık kazandırır."
                  : "Excluding project folders, node_modules, .cargo, or game libraries dramatically lowers MsMpEng overhead."}
              </p>
            </div>
            <button
              disabled={busy}
              onClick={handleBrowse}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-40"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              {tr ? "Klasör Seç & Ekle" : "Browse & Add Folder"}
            </button>
          </div>

          <div className="mt-3 flex gap-2">
            <input
              value={manualPath}
              onChange={(e) => setManualPath(e.target.value)}
              placeholder={tr ? "Örn: C:\\Dev veya D:\\Games" : "e.g. C:\\Dev or D:\\Games"}
              className="flex-1 rounded-lg border border-slate-700 bg-surface-900 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              disabled={busy || !manualPath.trim()}
              onClick={() => {
                onAddExclusion(manualPath.trim());
                setManualPath("");
              }}
              className="rounded-lg border border-slate-700 bg-surface-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-surface-700 disabled:opacity-40"
            >
              {tr ? "Ekle" : "Add"}
            </button>
          </div>

          <div className="mt-3 space-y-1.5">
            {defender && defender.exclusion_paths.length > 0 ? (
              defender.exclusion_paths.map((p) => (
                <div
                  key={p}
                  className="flex items-center justify-between rounded-md border border-slate-800 bg-surface-900 px-3 py-1.5 font-mono text-xs text-slate-300"
                >
                  <span className="truncate">{p}</span>
                  <button
                    disabled={busy}
                    onClick={() => onRemoveExclusion(p)}
                    className="ml-2 text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">
                {tr ? "Henüz tanımlı klasör dışlaması yok." : "No folder exclusions configured yet."}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Storage & Indexing Card */}
      <div className="rounded-xl border border-slate-800 bg-surface-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">
                {tr ? "Diskler, Arama İndeksleme & NTFS" : "Volumes, Search Indexing & NTFS"}
              </h2>
              <p className="text-xs text-slate-400">
                {tr
                  ? "Windows Search'ü tamamen kapatmak yerine yalnızca HDD sürücülerin indekslemesini kapatmak Başlat aramasını bozmadan disk yükünü düşürür."
                  : "Disabling indexing only on HDD volumes relieves disk load while keeping Start Menu search instant."}
              </p>
            </div>
          </div>

          {storage && (
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`rounded-full px-2.5 py-1 font-medium ${
                  storage.ssd_trim_enabled
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                SSD TRIM: {storage.ssd_trim_enabled ? (tr ? "Aktif" : "Active") : "Off"}
              </span>
            </div>
          )}
        </div>

        {storage && (
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {storage.disks.map((d) => (
                <div
                  key={d.drive_letter}
                  className="flex flex-col justify-between rounded-lg border border-slate-800 bg-surface-950 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">
                        {d.drive_letter} {d.label}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold ${
                          d.media_type === "SSD"
                            ? "bg-sky-500/15 text-sky-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {d.media_type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {d.free_gb} GB / {d.size_gb} GB
                    </p>
                  </div>

                  <button
                    disabled={busy}
                    onClick={() => onToggleDriveIndexing(d.drive_letter, !d.indexing_enabled)}
                    className={`mt-3 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      d.indexing_enabled
                        ? "border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                        : "bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30"
                    }`}
                  >
                    {d.indexing_enabled
                      ? tr
                        ? "İndeksleme Açık (Kapat)"
                        : "Indexing On (Disable)"
                      : tr
                      ? "İndeksleme Kapalı (Aç)"
                      : "Indexing Off (Enable)"}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-surface-950 p-3.5">
              <div>
                <p className="text-sm font-medium text-white">
                  Windows Search (WSearch) —{" "}
                  <span className="text-sky-300">{storage.wsearch_state}</span>
                </p>
                <p className="text-xs text-slate-400">
                  {tr
                    ? "Başlat aramasını kullanıyorsanız Otomatik veya Manuel bırakın."
                    : "Keep Auto or Manual if you rely on Start Menu file search."}
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-700 bg-surface-900 p-1">
                {(["auto", "manual", "disabled"] as const).map((m) => (
                  <button
                    key={m}
                    disabled={busy}
                    onClick={() => onSetWSearch(m)}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${
                      storage.wsearch_start_mode === m
                        ? "bg-sky-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-surface-950 p-3.5">
              <div>
                <p className="text-sm font-medium text-white">
                  {tr ? "NTFS Son Erişim Zaman Damgası (DisableLastAccess)" : "NTFS Last Access Timestamp"}
                </p>
                <p className="text-xs text-slate-400">
                  {tr
                    ? "Kapalı olduğunda dosya okuma sırasında gereksiz disk yazmalarını önler."
                    : "Disabling avoids extra disk writes whenever files are read."}
                </p>
              </div>
              <button
                disabled={busy}
                onClick={() => onToggleNtfsLastAccess(!storage.ntfs_last_access_disabled)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                  storage.ntfs_last_access_disabled
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-700 bg-surface-800 text-slate-200"
                }`}
              >
                {storage.ntfs_last_access_disabled
                  ? tr
                    ? "Optimize (Kapalı)"
                    : "Optimized (Disabled)"
                  : tr
                  ? "Optimize Et"
                  : "Disable for Speed"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
