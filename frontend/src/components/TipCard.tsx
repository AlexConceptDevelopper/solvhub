import type { Tip } from "../types/tip";

interface TipCardProps {
  tip: Tip;
  onSelect?: (tip: Tip) => void;
  onMarkHelpful?: (idTip: number) => void;
}

function formatEquipmentLabel(tip: Tip): string | null {
  const eq = tip.equipment as
    | (Tip["equipment"] & {
        brand?: string;
        model?: string;
        year?: number | null;
        name?: string;
      })
    | null
    | undefined;

  if (!eq) return null;

  const parts = [eq.brand, eq.model].filter(Boolean).join(" ");
  if (parts) {
    return eq.year ? `${parts} (${eq.year})` : parts;
  }
  return eq.name ?? null;
}

export default function TipCard({ tip, onSelect, onMarkHelpful }: TipCardProps) {
  const equipmentLabel = formatEquipmentLabel(tip);
  const previewText = tip.summary?.trim() || tip.content;

  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
            <span>💡</span>
            <span>{tip.categoryName || "Truc & Astuce"}</span>
          </span>

          {equipmentLabel && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              {equipmentLabel}
            </span>
          )}
        </div>

        <h2
          onClick={() => onSelect?.(tip)}
          className={`text-lg font-bold text-slate-900 leading-snug ${
            onSelect ? "cursor-pointer hover:text-blue-600 transition-colors" : ""
          }`}
        >
          {tip.title}
        </h2>

        <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
          {previewText}
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
          <span className="font-semibold text-slate-700 truncate">
            {tip.authorUsername || tip.author?.username || "Membre"}
          </span>
          {(tip.authorBadge || tip.author?.badge) && (
            <span className="truncate text-slate-400">
              • {tip.authorBadge || tip.author?.badge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onMarkHelpful?.(tip.idTip)}
          className={
            tip.helpfulByCurrentUser
              ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors shrink-0 cursor-pointer"
              : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors shrink-0 cursor-pointer"
          }
        >
          <span>👍 Utile</span>
          <span>({tip.helpfulCount ?? 0})</span>
        </button>
      </div>
    </article>
  );
}