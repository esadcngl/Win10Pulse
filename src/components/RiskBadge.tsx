import type { Lang, RiskLevel } from "../types";

interface Props {
  risk: RiskLevel;
  lang: Lang;
}

export function RiskBadge({ risk, lang }: Props) {
  const styles: Record<RiskLevel, string> = {
    safe: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    moderate: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    advanced: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };

  const labels: Record<RiskLevel, Record<Lang, string>> = {
    safe: { tr: "Güvenli", en: "Safe" },
    moderate: { tr: "Koşullu", en: "Moderate" },
    advanced: { tr: "İleri Düzey", en: "Advanced" },
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[risk]}`}
    >
      {labels[risk][lang]}
    </span>
  );
}
