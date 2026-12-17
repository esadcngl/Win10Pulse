import { ChevronDown, ChevronUp, RefreshCw, Zap } from "lucide-react";
import { useState } from "react";
import { RiskBadge } from "../components/RiskBadge";
import type { Lang, PowerPlanInfo, TweakStatusView } from "../types";

interface Props {
  lang: Lang;
  tweaks: TweakStatusView[];
  powerPlans: PowerPlanInfo[];
  busyId: string | null;
  onToggleTweak: (id: string, apply: boolean) => void;
  onSetPowerPlan: (guid: string) => void;
  onRestartExplorer: () => void;
}

export function DesktopPage({
  lang,
  tweaks,
  powerPlans,
  busyId,
  onToggleTweak,
  onSetPowerPlan,
  onRestartExplorer,
}: Props) {
  const tr = lang === "tr";
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {tr ? "Masaüstü, Görev Çubuğu & Akıcılık" : "Desktop, Taskbar & Responsiveness"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {tr
              ? "Gerçek etki yaratan Kayıt Defteri optimizasyonları. Her ayar öncesi önceki değer otomatik yedeklenir."
              : "High-impact Registry optimizations with automatic pre-change snapshots and full Technical Details."}
          </p>
        </div>

        <button
          onClick={onRestartExplorer}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/25"
        >
          <RefreshCw className="h-4 w-4" />
          {tr ? "Explorer'ı Yeniden Başlat" : "Restart Explorer"}
        </button>
      </div>

      {powerPlans.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-surface-900 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Zap className="h-4 w-4 text-amber-400" />
            {tr ? "Windows Güç Planı" : "Windows Power Plan"}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {powerPlans.map((plan) => (
              <button
                key={plan.guid}
                onClick={() => onSetPowerPlan(plan.guid)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  plan.active
                    ? "bg-amber-500 text-slate-950"
                    : "border border-slate-700 bg-surface-800 text-slate-300 hover:bg-surface-700"
                }`}
              >
                {plan.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {tweaks.map((tw) => {
          const isOpen = !!expanded[tw.id];
          const isBusy = busyId === tw.id;
          return (
            <div
              key={tw.id}
              className="rounded-xl border border-slate-800 bg-surface-900 p-4 transition hover:border-slate-700"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-white">
                      {tr ? tw.title_tr : tw.title_en}
                    </h3>
                    <RiskBadge risk={tw.risk} lang={lang} />
                    {tw.requires_explorer_restart && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                        {tr ? "Explorer yenileme önerilir" : "Explorer restart recommended"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {tr ? tw.description_tr : tw.description_en}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    <span className="font-medium text-slate-300">
                      {tr ? "Etki:" : "Impact:"}
                    </span>{" "}
                    {tr ? tw.impact_tr : tw.impact_en}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <button
                    disabled={isBusy}
                    onClick={() => onToggleTweak(tw.id, !tw.applied)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition disabled:opacity-50 ${
                      tw.applied
                        ? "bg-emerald-600 text-white hover:bg-emerald-500"
                        : "border border-slate-700 bg-surface-800 text-slate-200 hover:bg-surface-700"
                    }`}
                  >
                    {isBusy
                      ? "..."
                      : tw.applied
                      ? tr
                        ? "Uygulandı (Geri Al)"
                        : "Applied (Revert)"
                      : tr
                      ? "Uygula"
                      : "Apply"}
                  </button>

                  <button
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [tw.id]: !prev[tw.id] }))
                    }
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-sky-300"
                  >
                    {tr ? "Teknik Detaylar" : "Technical Details"}
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 space-y-1 rounded-lg border border-slate-800 bg-surface-950 p-3 font-mono text-xs text-slate-300">
                  {tw.entries.map((entry, idx) => (
                    <div key={idx}>
                      {entry.hive}\{entry.path} → <strong>{entry.name}</strong> ({entry.value_type})
                      : {String(entry.apply_value)} (default: {String(entry.default_value)})
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
