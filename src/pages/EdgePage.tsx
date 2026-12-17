import { AlertTriangle, CheckCircle2, Globe, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import type { EdgeStatus, Lang } from "../types";

interface Props {
  lang: Lang;
  status: EdgeStatus | null;
  busy: boolean;
  onToggleBackground: (disable: boolean) => void;
  onUninstall: (allowWithoutAlt: boolean) => void;
}

export function EdgePage({ lang, status, busy, onToggleBackground, onUninstall }: Props) {
  const tr = lang === "tr";
  const [confirmUninstall, setConfirmUninstall] = useState(false);

  const bgDisabled = !!(status?.startup_boost_disabled && status?.background_mode_disabled);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {tr ? "Microsoft Edge Yöneticisi (WebView2 Korumalı)" : "Microsoft Edge Manager (WebView2 Safe)"}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {tr
            ? "Edge'in arka plan süreçlerini sıfırlayabilir veya WebView2 Runtime'a dokunmadan tarayıcıyı resmi kaldırıcısıyla temizleyebilirsiniz."
            : "Stop Edge background processes or cleanly uninstall the Edge browser while preserving WebView2 Runtime."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-xs uppercase text-slate-400">
            <span>Microsoft Edge</span>
            <Globe className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-lg font-bold text-white">
            {status
              ? status.edge_installed
                ? tr
                  ? "Kurulu"
                  : "Installed"
                : tr
                ? "Kaldırılmış"
                : "Not Installed"
              : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {status?.edge_version || (tr ? "Sürüm yok" : "No version")}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-xs uppercase text-slate-400">
            <span>WebView2 Runtime</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-lg font-bold text-emerald-300">
            {status?.webview2_installed
              ? tr
                ? "Sağlam & Korumalı"
                : "Healthy & Protected"
              : tr
              ? "Bulunamadı"
              : "Missing"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {status?.webview2_version || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center justify-between text-xs uppercase text-slate-400">
            <span>{tr ? "Alternatif Tarayıcılar" : "Alternative Browsers"}</span>
            <CheckCircle2 className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-sm font-semibold text-white">
            {status && status.alternative_browsers.length > 0
              ? status.alternative_browsers.join(", ")
              : tr
              ? "Algılanmadı"
              : "None detected"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {tr ? "Edge kaldırma öncesi güvenlik kontrolü" : "Pre-uninstall safety check"}
          </p>
        </div>
      </div>

      {/* Mode 1 */}
      <div className="rounded-xl border border-slate-800 bg-surface-900 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              {tr ? "Mod 1 — Önerilen & En Güvenli" : "Mode 1 — Recommended & Safest"}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">
              {tr
                ? "Hafif Pasifleştirme (Startup Boost & Arka Planı Kapat)"
                : "Lightweight Disable (Stop Startup Boost & Background Processes)"}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {tr
                ? "Edge'i kaldırmadan arka planda açılmasını (StartupBoostEnabled=0, BackgroundModeEnabled=0) ve güncelleme servislerini durdurur."
                : "Stops Edge from pre-launching or running in the background via official Group Policy keys without removing binaries."}
            </p>
          </div>
          <button
            disabled={busy}
            onClick={() => onToggleBackground(!bgDisabled)}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition disabled:opacity-50 ${
              bgDisabled
                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                : "bg-sky-600 text-white hover:bg-sky-500"
            }`}
          >
            {bgDisabled
              ? tr
                ? "Arka Plan Kapalı (Geri Al)"
                : "Background Disabled (Revert)"
              : tr
              ? "Edge Arka Planını Kapat"
              : "Disable Edge Background"}
          </button>
        </div>
      </div>

      {/* Mode 2 */}
      <div className="rounded-xl border border-amber-500/30 bg-surface-900 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="flex-1">
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
              {tr ? "Mod 2 — İleri Düzey (WebView2 Korumalı)" : "Mode 2 — Advanced (WebView2 Preserved)"}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">
              {tr
                ? "Microsoft Edge Tarayıcısını Kaldır"
                : "Uninstall Microsoft Edge Browser"}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {tr
                ? "Edge'in kendi resmi kaldırıcısını (--uninstall --system-level --force-uninstall) WebView2 bayrağı OLMADAN çalıştırır, DoNotUpdateToEdgeWithChromium=1 yazar ve WebView2'nin sağlam kaldığını doğrular."
                : "Invokes Edge's official setup.exe uninstaller WITHOUT --msedgewebview, blocks silent re-installation via DoNotUpdateToEdgeWithChromium=1, and verifies WebView2 remains intact."}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-surface-950 p-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={confirmUninstall}
                  onChange={(e) => setConfirmUninstall(e.target.checked)}
                  className="h-4 w-4 rounded accent-rose-500"
                />
                {tr
                  ? "Sistemimde alternatif tarayıcı olduğunu ve Edge tarayıcısını kaldırmak istediğimi onaylıyorum."
                  : "I confirm I have an alternative browser and want to uninstall Microsoft Edge."}
              </label>

              <button
                disabled={busy || !confirmUninstall || !status?.edge_installed}
                onClick={() => onUninstall(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-rose-500 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {tr ? "Edge'i Kaldır (WebView2 Koru)" : "Uninstall Edge (Keep WebView2)"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
