import { RiskBadge } from "../components/RiskBadge";
import type { Lang, TaskStatusView } from "../types";

interface Props {
  lang: Lang;
  tasks: TaskStatusView[];
  busyId: string | null;
  onToggle: (id: string, enabled: boolean) => void;
}

export function TasksPage({ lang, tasks, busyId, onToggle }: Props) {
  const tr = lang === "tr";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {tr ? "Zamanlanmış Görevler (Telemetri & Bakım)" : "Scheduled Tasks (Telemetry & Diagnostics)"}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {tr
            ? "CompatTelRunner.exe gibi arka planda ani CPU ve disk sıçraması oluşturan telemetri görevlerini güvenle devre dışı bırakabilirsiniz."
            : "Safely disable background telemetry tasks like CompatTelRunner.exe that cause sudden CPU and disk spikes."}
        </p>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => {
          const isDisabled = task.current_state.toLowerCase() === "disabled";
          const isBusy = busyId === task.id;
          return (
            <div
              key={task.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-surface-900 p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-white">
                    {tr ? task.title_tr : task.title_en}
                  </h3>
                  <RiskBadge risk={task.risk} lang={lang} />
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      isDisabled
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {task.current_state}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-300">
                  {tr ? task.description_tr : task.description_en}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                  {task.task_path}
                  {task.task_name}
                </p>
              </div>

              <button
                disabled={isBusy || !task.exists}
                onClick={() => onToggle(task.id, isDisabled)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition disabled:opacity-40 ${
                  isDisabled
                    ? "border border-slate-700 bg-surface-800 text-slate-200 hover:bg-surface-700"
                    : "bg-emerald-600 text-white hover:bg-emerald-500"
                }`}
              >
                {isBusy
                  ? "..."
                  : isDisabled
                  ? tr
                    ? "Tekrar Etkinleştir"
                    : "Re-enable"
                  : tr
                  ? "Devre Dışı Bırak"
                  : "Disable Task"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
