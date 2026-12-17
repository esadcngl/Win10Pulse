import { CheckCircle2, History, RotateCcw, ShieldCheck } from "lucide-react";
import type { BackupRecord, Lang } from "../types";

interface Props {
  lang: Lang;
  records: BackupRecord[];
  busyId: string | null;
  onUndo: (recordId: string) => void;
  onCreateRestorePoint: () => void;
}

export function HistoryPage({
  lang,
  records,
  busyId,
  onUndo,
  onCreateRestorePoint,
}: Props) {
  const tr = lang === "tr";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {tr ? "Değişiklik Geçmişi & Tek Tıkla Geri Al (Undo)" : "Change History & One-Click Undo"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {tr
              ? "Win10Pulse ile yapılan tüm değişiklikler %AppData%\\Win10Pulse\\backups\\history.json dosyasında saklanır."
              : "All changes are snapshotted to %AppData%\\Win10Pulse\\backups\\history.json before applying."}
          </p>
        </div>

        <button
          onClick={onCreateRestorePoint}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
        >
          <ShieldCheck className="h-4 w-4" />
          {tr ? "Yeni Sistem Geri Yükleme Noktası" : "New System Restore Point"}
        </button>
      </div>

      {records.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-surface-900 p-10 text-center">
          <History className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-2 text-sm text-slate-400">
            {tr
              ? "Henüz kaydedilmiş bir değişiklik yok. Uyguladığınız her ayar burada listelenir."
              : "No changes recorded yet. Every applied tweak will appear here with an Undo button."}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {records.map((rec) => {
            const isBusy = busyId === rec.id;
            const dateStr = new Date(rec.timestamp).toLocaleString(tr ? "tr-TR" : "en-US");
            return (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-surface-900 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] uppercase text-sky-300">
                      {rec.kind}
                    </span>
                    <span className="font-medium text-white">{rec.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{dateStr}</p>
                </div>

                {rec.reverted ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    {tr ? "Geri Alındı" : "Reverted"}
                  </span>
                ) : (
                  <button
                    disabled={isBusy}
                    onClick={() => onUndo(rec.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {isBusy ? "..." : tr ? "Geri Al (Undo)" : "Undo"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
