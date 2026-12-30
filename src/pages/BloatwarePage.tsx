import { CheckCircle2, Lock, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { RiskBadge } from "../components/RiskBadge";
import type { InstalledBloatwareView, Lang } from "../types";

interface Props {
  lang: Lang;
  items: InstalledBloatwareView[];
  busyId: string | null;
  onRemove: (packageName: string, removeProvisioned: boolean) => void;
}

export function BloatwarePage({ lang, items, busyId, onRemove }: Props) {
  const tr = lang === "tr";
  const [removeProvisioned, setRemoveProvisioned] = useState(true);
  const [showRemoved, setShowRemoved] = useState(false);

  const installedCount = useMemo(
    () => items.filter((i) => i.installed).length,
    [items]
  );
  const visible = useMemo(
    () => (showRemoved ? items : items.filter((i) => i.installed)),
    [items, showRemoved]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {tr ? "UWP / Bloatware Uygulama Temizleyici" : "UWP / Bloatware Cleaner"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {tr
              ? `Sisteminde kurulu ${installedCount} adet kaldırılabilir Mağaza uygulaması tespit edildi.`
              : `Detected ${installedCount} installed removable Microsoft Store packages.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={removeProvisioned}
              onChange={(e) => setRemoveProvisioned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-surface-900 accent-sky-500"
            />
            {tr
              ? "Yeni kullanıcılar için de kaldır (Provisioned)"
              : "Also remove provisioned package"}
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={showRemoved}
              onChange={(e) => setShowRemoved(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-surface-900 accent-sky-500"
            />
            {tr ? "Kaldırılmışları da göster" : "Show already removed"}
          </label>
        </div>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-surface-900/80 px-4 py-3 text-xs text-slate-300">
        <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          {tr
            ? "Korumalı Paketler: Microsoft Store, WinGet, Hesap Makinesi, Alıntı ve Taslak, Windows Güvenliği ve temel UI/Codec paketleri kilitlidir ve asla kaldırılmaz."
            : "Protected Packages: Microsoft Store, WinGet, Calculator, Snip & Sketch, Windows Security UI, and core runtimes/codecs are locked."}
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-surface-900 p-8 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <p className="mt-2 font-medium text-white">
            {tr ? "Sistemde kurulu gereksiz katalog uygulaması bulunmadı!" : "No catalog bloatware apps installed!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visible.map((app) => {
            const isBusy = busyId === app.package_name;
            return (
              <div
                key={app.package_name}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-surface-900 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-white">
                      {tr ? app.title_tr : app.title_en}
                    </h3>
                    <RiskBadge risk={app.risk} lang={lang} />
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {tr ? app.description_tr : app.description_en}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-slate-500">
                    {app.package_name}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-end">
                  {app.installed ? (
                    <button
                      disabled={isBusy}
                      onClick={() => onRemove(app.package_name, removeProvisioned)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600/90 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-rose-500 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {isBusy
                        ? tr
                          ? "Kaldırılıyor..."
                          : "Removing..."
                        : tr
                        ? "Kaldır"
                        : "Uninstall"}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {tr ? "Kurulu değil" : "Not installed"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
