import type { PartKind } from "../lib/types";
import { PALETTE, PART_DEFS, ROLE_LABELS } from "../lib/parts";
import { useBoards } from "../store/boardStore";
import PartGlyph from "./PartGlyph";

export default function Palette({ boardId }: { boardId: string }) {
  const add = (kind: PartKind) => {
    const def = PART_DEFS[kind];
    // Place chaque nouvel élément dans une case libre d'une grille 4 × 3.
    const parts = useBoards.getState().boards[boardId]?.parts ?? [];
    for (let n = 0; n < 12; n++) {
      const cx = 130 + (n % 4) * 245;
      const cy = 110 + Math.floor(n / 4) * 200;
      const taken = parts.some((p) => Math.abs(p.x + PART_DEFS[p.kind].width / 2 - cx) < 100 && Math.abs(p.y + PART_DEFS[p.kind].height / 2 - cy) < 80);
      if (!taken || n === 11) {
        useBoards.getState().addPart(boardId, kind, cx - def.width / 2, cy - def.height / 2);
        return;
      }
    }
  };
  return (
    <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-3">
      {PALETTE.map((kind) => {
        const def = PART_DEFS[kind];
        return (
          <button
            key={kind}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("application/x-part", kind)}
            onClick={() => add(kind)}
            title={def.description}
            className="flex min-w-32 cursor-grab flex-col items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 hover:border-sky-400 hover:bg-sky-50"
          >
            <svg viewBox={`-6 -6 ${def.width + 12} ${def.height + 12}`} className="h-12 w-20">
              <PartGlyph part={{ id: "p", kind, x: 0, y: 0, closed: false }} brightness={0} short={false} />
            </svg>
            <span className="text-sm font-semibold text-slate-800">{def.name}</span>
            <span className="text-xs uppercase tracking-wide text-slate-500">{ROLE_LABELS[def.role]}</span>
          </button>
        );
      })}
    </div>
  );
}
