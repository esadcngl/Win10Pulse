import { ChevronDown, ChevronUp, Info, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { RiskBadge } from "../components/RiskBadge";
import type { Lang, ServiceStatusView, SystemOverview } from "../types";

interface Props {
  lang: Lang;
  services: ServiceStatusView[];
  overview: SystemOverview | null;
  busyId: string | null;
  onChangeMode: (id: string, mode: string) => void;
}

export function ServicesPage({ lang, services, overview, busyId, onChangeMode }: Props) {
  const tr = lang === "tr";
  const [riskFilter, setRiskFilter] = useState<"all" | "safe" | "moderate">("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (riskFilter !== "all" && s.risk !== riskFilter) return false;
      if (!q) return true;
      return (
        s.service_name.toLowerCase().includes(q) ||
        s.title_tr.toLowerCase().includes(q) ||
        s.title_en.toLowerCase().includes(q)
      );
    });
  }, [services, riskFilter, query]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {tr ? "Hizmetler (Services) Optimizasyonu" : "Windows Services Optimization"}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {tr
            ? "Çekirdek güvenlik, ağ, ses ve Windows Update hizmetleri kod seviyesinde kara listede korunur. Her değişiklik otomatik yedeklenir."
            : "Core security, networking, audio, and Windows Update services are protected by a hardcoded blacklist. Every change is backed up."}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(["all", "safe", "moderate"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setRiskFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                riskFilter === f
                  ? "bg-sky-600 text-white"
                  : "border border-slate-700 bg-surface-800 text-slate-300 hover:bg-surface-700"
              }`}
            >
              {f === "all"
                ? tr
                  ? `Tümü (${services.length})`
                  : `All (${services.length})`
                : f === "safe"
                ? tr
                  ? "Güvenli"
                  : "Safe"
                : tr
                ? "Koşullu"
                : "Moderate"}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr ? "Hizmet ara (ör. DiagTrack)..." : "Search service..."}
            className="w-full rounded-lg border border-slate-700 bg-surface-900 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((svc) => {
          const isOpen = !!expanded[svc.id];
          const isBusy = busyId === svc.id;
          return (
            <div
              key={svc.id}
              className="rounded-xl border border-slate-800 bg-surface-900 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-white">
                      {tr ? svc.title_tr : svc.title_en}
                    </h3>
                    <RiskBadge risk={svc.risk} lang={lang} />
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        svc.current_state === "Running"
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-slate-700/60 text-slate-300"
                      }`}
                    >
                      {svc.current_state}
                    </span>
                    {svc.is_per_user && (
                      <span className="rounded bg-violet-500/15 px-2 py-0.5 text-[11px] text-violet-300">
                        Per-User
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {tr ? svc.description_tr : svc.description_en}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    <span className="font-medium text-slate-300">
                      {tr ? "Etki:" : "Impact:"}
                    </span>{" "}
                    {tr ? svc.impact_tr : svc.impact_en}
                  </p>

                  {svc.hardware_hint === "ssd_hdd_check" && overview && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-200">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      {overview.has_ssd && overview.has_hdd
                        ? tr
                          ? "Donanım İpucu: Cihazında hem SSD hem HDD algılandı. HDD'den sık uygulama açıyorsan Otomatik kalabilir, SSD takılmaları varsa kapatabilirsin."
                          : "Hardware Hint: Hybrid SSD+HDD detected. Keep Auto if launching heavy apps from HDD, or disable if seeing SSD spikes."
                        : tr
                        ? "Donanım İpucu: SSD sistemlerde SysMain genellikle kapatılabilir."
                        : "Hardware Hint: Usually safe to disable on SSD-only systems."}
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="inline-flex rounded-lg border border-slate-700 bg-surface-950 p-1">
                    {(["auto", "manual", "disabled"] as const).map((mode) => {
                      const active = svc.current_start_mode === mode;
                      return (
                        <button
                          key={mode}
                          disabled={isBusy || !svc.exists}
                          onClick={() => onChangeMode(svc.id, mode)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                            active
                              ? mode === "disabled"
                                ? "bg-emerald-600 text-white"
                                : mode === "manual"
                                ? "bg-sky-600 text-white"
                                : "bg-amber-600 text-white"
                              : "text-slate-400 hover:text-slate-100"
                          } disabled:opacity-40`}
                        >
                          {mode === "auto"
                            ? tr
                              ? "Otomatik"
                              : "Auto"
                            : mode === "manual"
                            ? tr
                              ? "Manuel"
                              : "Manual"
                            : tr
                            ? "Devre Dışı"
                            : "Disabled"}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [svc.id]: !prev[svc.id] }))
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
                <div className="mt-3 rounded-lg border border-slate-800 bg-surface-950 p-3 font-mono text-xs text-slate-300">
                  <div>Service Name: {svc.active_instance_name || svc.service_name}</div>
                  <div>
                    Registry: HKLM\SYSTEM\CurrentControlSet\Services\{svc.service_name}\Start
                  </div>
                  <div>
                    Windows Default: {svc.default_mode} | Recommended: {svc.recommended_mode}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
