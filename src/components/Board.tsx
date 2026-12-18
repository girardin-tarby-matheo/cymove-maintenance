import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Eye, EyeOff, RotateCcw, Trash2, Zap, AlertTriangle } from "lucide-react";
import type { Circuit, Part, PartKind, WireColor } from "../lib/types";
import { PART_DEFS, WIRE_COLORS } from "../lib/parts";
import { simulate, termKey } from "../lib/solver";
import { useBoards } from "../store/boardStore";
import PartGlyph from "./PartGlyph";

export const BOARD_W = 1000;
export const BOARD_H = 640;

type Pt = { x: number; y: number };
type Drag =
  | { type: "part"; id: string; ox: number; oy: number; sx: number; sy: number; moved: boolean }
  | { type: "wire"; from: string; x: number; y: number };
type Selection = { type: "part" | "wire"; id: string } | null;

function termPos(circuit: Circuit, key: string): Pt | null {
  const [pid, tid] = key.split(":");
  const p = circuit.parts.find((x) => x.id === pid);
  if (!p) return null;
  const t = PART_DEFS[p.kind].terminals.find((x) => x.id === tid);
  return t ? { x: p.x + t.x, y: p.y + t.y } : null;
}

function wireGeometry(a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sag = Math.min(70, 18 + Math.hypot(dx, dy) * 0.12);
  return {
    d: `M ${a.x} ${a.y} C ${a.x + dx / 3} ${a.y + dy / 3 + sag}, ${b.x - dx / 3} ${b.y - dy / 3 + sag}, ${b.x} ${b.y}`,
    mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag * 0.75 },
  };
}

const flowDuration = (i: number) => `${Math.max(0.25, Math.min(2.2, 1.6 / Math.sqrt(Math.abs(i))))}s`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type Props = {
  boardId: string;
  preset: Circuit;
  /** Ajout / suppression d'éléments et câblage autorisés. */
  editable?: boolean;
  /** Repères du schéma à mettre en évidence. */
  highlight?: string[];
  onPick?: (refs: string[]) => void;
  wireColor?: WireColor;
  onWireColorChange?: (c: WireColor) => void;
};

export default function Board({ boardId, preset, editable = false, highlight = [], onPick, wireColor = "rouge", onWireColorChange }: Props) {
  const stored = useBoards((s) => s.boards[boardId]);
  const store = useBoards.getState;
  const circuit = stored ?? preset;
  const sim = useMemo(() => simulate(circuit), [circuit]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [selected, setSelected] = useState<Selection>(null);
  const [showVoltages, setShowVoltages] = useState(false);
  const [showCurrent, setShowCurrent] = useState(true);

  useEffect(() => store().ensureBoard(boardId, preset), [boardId]);

  useEffect(() => {
    const fresh = sim.blown.filter((id) => !circuit.parts.find((p) => p.id === id)?.blown);
    if (fresh.length) store().blowFuses(boardId, fresh);
  }, [sim]);

  useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      if (!selected || (e.key !== "Delete" && e.key !== "Backspace")) return;
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      deleteSelection();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const deleteSelection = () => {
    if (!selected) return;
    if (selected.type === "part") store().removePart(boardId, selected.id);
    else store().removeWire(boardId, selected.id);
    setSelected(null);
  };

  const toSvg = (e: { clientX: number; clientY: number }): Pt => {
    const svg = svgRef.current!;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };

  const hl = (refs?: string[]) => !!refs?.some((r) => highlight.includes(r));

  const onPartDown = (e: RPointerEvent, part: Part) => {
    e.stopPropagation();
    const p = toSvg(e);
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({ type: "part", id: part.id, ox: p.x - part.x, oy: p.y - part.y, sx: p.x, sy: p.y, moved: false });
  };

  const onTermDown = (e: RPointerEvent, key: string) => {
    if (!editable) return;
    e.stopPropagation();
    const p = toSvg(e);
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({ type: "wire", from: key, x: p.x, y: p.y });
  };

  const onMove = (e: RPointerEvent) => {
    if (!drag) return;
    const p = toSvg(e);
    if (drag.type === "wire") return setDrag({ ...drag, x: p.x, y: p.y });
    const moved = drag.moved || Math.hypot(p.x - drag.sx, p.y - drag.sy) > 5;
    if (moved) {
      const def = PART_DEFS[circuit.parts.find((x) => x.id === drag.id)!.kind];
      store().movePart(boardId, drag.id, clamp(p.x - drag.ox, 0, BOARD_W - def.width), clamp(p.y - drag.oy, 10, BOARD_H - def.height));
    }
    if (moved !== drag.moved) setDrag({ ...drag, moved });
  };

  const onUp = (e: RPointerEvent) => {
    if (!drag) return;
    svgRef.current?.releasePointerCapture(e.pointerId);
    if (drag.type === "wire") {
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-term]");
      const key = target?.getAttribute("data-term");
      if (key && key !== drag.from) store().addWire(boardId, drag.from, key, wireColor);
    } else if (!drag.moved) {
      const part = circuit.parts.find((x) => x.id === drag.id);
      if (part) {
        if (part.kind === "switch") store().toggleSwitch(boardId, part.id);
        if ((part.kind === "fuse" || part.kind === "fusebox") && part.blown) store().replaceFuse(boardId, part.id);
        setSelected({ type: "part", id: part.id });
        onPick?.(part.refs ?? []);
      }
    }
    setDrag(null);
  };

  const onDrop = (e: React.DragEvent) => {
    const kind = e.dataTransfer.getData("application/x-part") as PartKind;
    if (!kind || !PART_DEFS[kind]) return;
    e.preventDefault();
    const p = toSvg(e);
    const def = PART_DEFS[kind];
    store().addPart(boardId, kind, clamp(p.x - def.width / 2, 0, BOARD_W - def.width), clamp(p.y - def.height / 2, 10, BOARD_H - def.height));
  };

  const dragFromPos = drag?.type === "wire" ? termPos(circuit, drag.from) : null;
  const blownFuse = circuit.parts.some((p) => p.blown);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2">
        <button
          className={`btn ${showCurrent ? "btn-on" : ""}`}
          onClick={() => setShowCurrent((v) => !v)}
          title="Afficher le déplacement du courant"
        >
          <Zap className="h-5 w-5" /> Courant
        </button>
        <button className={`btn ${showVoltages ? "btn-on" : ""}`} onClick={() => setShowVoltages((v) => !v)} title="Afficher la tension de chaque borne">
          {showVoltages ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />} Tensions
        </button>
        {editable && (
          <>
            <label className="ml-2 flex items-center gap-2 text-base text-slate-600">
              Fil :
              <select
                className="rounded-lg border border-slate-300 px-2 py-1"
                value={wireColor}
                onChange={(e) => onWireColorChange?.(e.target.value as WireColor)}
              >
                {Object.entries(WIRE_COLORS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.name} ({v.code})
                  </option>
                ))}
              </select>
            </label>
            <button className="btn" onClick={deleteSelection} disabled={!selected}>
              <Trash2 className="h-5 w-5" /> Supprimer
            </button>
          </>
        )}
        <button
          className="btn ml-auto"
          onClick={() => {
            store().resetBoard(boardId, preset);
            setSelected(null);
          }}
        >
          <RotateCcw className="h-5 w-5" /> Réinitialiser
        </button>
      </div>

      {(sim.short || blownFuse) && (
        <div className="flex items-center gap-2 bg-red-50 px-4 py-2 text-base font-semibold text-red-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          {sim.short
            ? `Court-circuit ! La batterie débite ${Math.round(sim.batteryCurrent)} A : il manque une protection ou un consommateur.`
            : "Un fusible a fondu (court-circuit). Corrige le câblage puis clique sur le fusible pour le remplacer."}
        </div>
      )}

      <div className="relative min-h-0 flex-1 bg-slate-50">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className="h-full w-full touch-none select-none"
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerDown={() => setSelected(null)}
          onDragOver={(e) => editable && e.preventDefault()}
          onDrop={onDrop}
        >
          <defs>
            <pattern id="peg" width={40} height={40} patternUnits="userSpaceOnUse">
              <circle cx={20} cy={20} r={2} fill="#cbd5e1" />
            </pattern>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={8} />
            </filter>
          </defs>
          <rect width={BOARD_W} height={BOARD_H} fill="url(#peg)" />

          {circuit.annotations?.map((a) => (
            <text key={a.text} x={a.x} y={a.y} textAnchor="middle" fontSize={22} fontWeight={700} fill="#475569">
              {a.text}
            </text>
          ))}

          {/* Fils */}
          {circuit.wires.map((w) => {
            const a = termPos(circuit, w.from);
            const b = termPos(circuit, w.to);
            if (!a || !b) return null;
            const { d, mid } = wireGeometry(a, b);
            const color = WIRE_COLORS[w.color];
            const i = sim.currents[w.id] ?? 0;
            const isSel = selected?.type === "wire" && selected.id === w.id;
            return (
              <g key={w.id}>
                {hl(w.refs) && <path d={d} stroke="#facc15" strokeWidth={22} fill="none" opacity={0.7} className="halo" />}
                {isSel && <path d={d} stroke="#38bdf8" strokeWidth={18} fill="none" opacity={0.5} />}
                <path d={d} stroke="#0f172a" strokeWidth={10} fill="none" strokeLinecap="round" />
                <path d={d} stroke={color.hex} strokeWidth={7} fill="none" strokeLinecap="round" />
                {showCurrent && i !== 0 && (
                  <path
                    d={d}
                    stroke={w.color === "jaune" || w.color === "blanc" ? "#f97316" : "#fde047"}
                    strokeWidth={4}
                    fill="none"
                    strokeLinecap="round"
                    className={`current-flow ${i < 0 ? "reverse" : ""}`}
                    style={{ animationDuration: flowDuration(i) }}
                  />
                )}
                <path
                  d={d}
                  stroke="transparent"
                  strokeWidth={22}
                  fill="none"
                  className="cursor-pointer"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelected({ type: "wire", id: w.id });
                    onPick?.(w.refs ?? []);
                  }}
                />
                {w.code && (
                  <g pointerEvents="none">
                    <rect x={mid.x - 34} y={mid.y - 13} width={68} height={24} rx={6} fill="white" stroke="#94a3b8" />
                    <text x={mid.x} y={mid.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0f172a">
                      {w.code} {color.code}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Éléments */}
          {circuit.parts.map((part) => {
            const def = PART_DEFS[part.kind];
            const isSel = selected?.type === "part" && selected.id === part.id;
            return (
              <g key={part.id} transform={`translate(${part.x} ${part.y})`}>
                {hl(part.refs) && (
                  <rect x={-12} y={-12} width={def.width + 24} height={def.height + 24} rx={14} fill="#facc15" opacity={0.55} className="halo" />
                )}
                {isSel && <rect x={-8} y={-8} width={def.width + 16} height={def.height + 16} rx={12} fill="none" stroke="#38bdf8" strokeWidth={3} strokeDasharray="8 6" />}
                <g
                  className={part.kind === "switch" || part.blown ? "cursor-pointer" : "cursor-grab"}
                  onPointerDown={(e) => onPartDown(e, part)}
                >
                  <PartGlyph part={part} brightness={sim.brightness[part.id] ?? 0} short={sim.short} />
                </g>
                {part.label && (
                  <text x={def.width / 2} y={def.height + 22} textAnchor="middle" fontSize={15} fontWeight={600} fill="#334155" pointerEvents="none">
                    {part.label}
                  </text>
                )}
                {def.terminals.map((t) => {
                  const key = termKey(part.id, t.id);
                  const v = sim.voltages[key];
                  return (
                    <g key={t.id}>
                      <circle
                        data-term={key}
                        cx={t.x}
                        cy={t.y}
                        r={editable ? 10 : 7}
                        fill="#fbbf24"
                        stroke="#78350f"
                        strokeWidth={2}
                        className={editable ? "terminal cursor-crosshair" : ""}
                        onPointerDown={(e) => onTermDown(e, key)}
                      />
                      {t.label && part.kind !== "battery" && (
                        <text x={t.x + (t.x === 0 ? -14 : 14)} y={t.y - 12} textAnchor={t.x === 0 ? "end" : "start"} fontSize={14} fontWeight={700} fill="#0f172a" pointerEvents="none">
                          {part.kind === "foglamps" ? `voie ${t.label}` : t.label}
                        </text>
                      )}
                      {showVoltages && v !== undefined && (
                        <g pointerEvents="none">
                          <rect x={t.x - 26} y={t.y + 12} width={52} height={24} rx={12} fill={v > 6 ? "#dc2626" : v > 0.5 ? "#f59e0b" : "#2563eb"} />
                          <text x={t.x} y={t.y + 29} textAnchor="middle" fontSize={14} fontWeight={700} fill="white">
                            {Number(v.toFixed(1))} V
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {dragFromPos && drag?.type === "wire" && (
            <line
              x1={dragFromPos.x}
              y1={dragFromPos.y}
              x2={drag.x}
              y2={drag.y}
              stroke={WIRE_COLORS[wireColor].hex}
              strokeWidth={6}
              strokeDasharray="10 8"
              pointerEvents="none"
            />
          )}
        </svg>
        <div className="pointer-events-none absolute bottom-2 left-3 rounded-lg bg-white/90 px-3 py-1 text-sm text-slate-600 shadow">
          Courant débité par la batterie : <strong>{sim.batteryCurrent.toFixed(1)} A</strong>
        </div>
      </div>
    </div>
  );
}
