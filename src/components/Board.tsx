import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { RotateCcw, Trash2, AlertTriangle, X } from "lucide-react";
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
/** Position d'une pointe de multimètre : borne "partId:termId" ou "GND" (masse caisse). */
type Probes = { red?: string; black?: string };
export type Measure = { red: string; black: string; value: number };

const TERM_NAMES: Record<string, string> = { a: "borne 1", b: "borne 2", c: "borne 3", g: "" };

/** Nom lisible d'un point de mesure (ex. « Lampe A · borne 1 »). */
export function pointName(circuit: Circuit, key?: string) {
  if (!key) return "—";
  if (key === "GND") return "Masse caisse";
  const [pid, tid] = key.split(":");
  const p = circuit.parts.find((x) => x.id === pid);
  if (!p) return "—";
  const def = PART_DEFS[p.kind];
  const t = def.terminals.find((x) => x.id === tid);
  const tname = t?.label ? (p.kind === "foglamps" ? `voie ${t.label}` : t.label) : TERM_NAMES[tid] ?? tid;
  return [p.label ?? def.name, tname].filter(Boolean).join(" · ");
}

export const formatVolts = (v: number) => `${Math.abs(v) < 0.005 ? "0,00" : v.toFixed(2).replace(".", ",")} V`;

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
  /** Affiche le multimètre (mesure de tension avec pointes rouge et noire). */
  multimeter?: boolean;
  /** Appelé quand on sélectionne un élément ou un fil. */
  onSelect?: (sel: { type: "part" | "wire"; id: string }) => void;
  /** Appelé à chaque mesure complète (deux pointes posées). */
  onMeasure?: (m: Measure) => void;
};

export default function Board({ boardId, preset, editable = false, highlight = [], onPick, multimeter = false, onSelect, onMeasure }: Props) {
  const wireColor: WireColor = "rouge";
  const stored = useBoards((s) => s.boards[boardId]);
  const store = useBoards.getState;
  const circuit = stored ?? preset;
  const sim = useMemo(() => simulate(circuit), [circuit]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [selected, setSelected] = useState<Selection>(null);
  const [probes, setProbes] = useState<Probes>({});
  const [activeProbe, setActiveProbe] = useState<"red" | "black">("red");
  const showCurrent = true;

  const potential = (key?: string) => (key === "GND" ? 0 : key ? sim.voltages[key] : undefined);
  const vRed = potential(probes.red);
  const vBlack = potential(probes.black);
  const reading = vRed !== undefined && vBlack !== undefined ? vRed - vBlack : undefined;

  useEffect(() => {
    if (reading !== undefined && probes.red && probes.black) onMeasure?.({ red: probes.red, black: probes.black, value: reading });
  }, [probes.red, probes.black, reading]);

  const placeProbe = (key: string, which = activeProbe) => {
    setProbes((p) => ({ ...p, [which]: key }));
    const other = which === "red" ? "black" : "red";
    if (!probes[other]) setActiveProbe(other);
  };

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
    if (multimeter) {
      e.stopPropagation();
      placeProbe(key);
      return;
    }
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
        onSelect?.({ type: "part", id: part.id });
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
        <h2 className="mr-auto text-lg font-bold text-slate-800">Plateau</h2>
        {editable && selected && (
          <button className="btn" onClick={deleteSelection}>
            <Trash2 className="h-5 w-5" /> Supprimer
          </button>
        )}
        <button
          className="btn"
          onClick={() => {
            store().resetBoard(boardId, preset);
            setSelected(null);
          }}
        >
          <RotateCcw className="h-5 w-5" /> Recommencer
        </button>
      </div>

      {multimeter && (
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2">
          <div
            className="min-w-[8.5rem] rounded-lg border-4 border-slate-700 bg-[#c9d8b6] px-3 py-1 text-right font-mono text-2xl font-bold tabular-nums text-slate-900 shadow-inner"
            aria-live="polite"
            aria-label="Affichage du multimètre"
          >
            {reading === undefined ? "– – –" : formatVolts(reading)}
          </div>
          <div className="flex flex-col gap-1 text-sm">
            {(["red", "black"] as const).map((w) => (
              <button
                key={w}
                onClick={() => setActiveProbe(w)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1 text-left ${activeProbe === w ? "border-sky-500 bg-white ring-2 ring-sky-200" : "border-slate-200 bg-white/60"}`}
              >
                <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${w === "red" ? "bg-red-600" : "bg-slate-900"}`} />
                <span className="font-semibold">{w === "red" ? "Rouge (V)" : "Noire (COM)"}</span>
                <span className="text-slate-600">{pointName(circuit, probes[w])}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => placeProbe("GND", "black")}>
              Noire à la masse
            </button>
            {(probes.red || probes.black) && (
              <button
                className="btn"
                onClick={() => {
                  setProbes({});
                  setActiveProbe("red");
                }}
              >
                <X className="h-5 w-5" /> Retirer
              </button>
            )}
          </div>
          <p className="basis-full text-sm text-slate-600">
            Choisis une pointe, puis clique sur une borne jaune du plateau. Le multimètre affiche la tension entre la pointe rouge et la pointe noire.
          </p>
        </div>
      )}

      {(sim.short || blownFuse) && (
        <div className="flex items-center gap-2 bg-red-50 px-4 py-2 text-base font-semibold text-red-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          {sim.short
            ? "Court-circuit ! Le + est relié au − sans passer par une lampe."
            : "Le fusible a fondu. Corrige les fils, puis clique sur le fusible pour le changer."}
        </div>
      )}

      <div className="relative min-h-0 flex-1 bg-[#f6fbfe]">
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
              <circle cx={20} cy={20} r={2} fill="#a6def6" />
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
                    onSelect?.({ type: "wire", id: w.id });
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
                  return (
                    <g key={t.id}>
                      <circle
                        data-term={key}
                        cx={t.x}
                        cy={t.y}
                        r={editable || multimeter ? 10 : 7}
                        fill="#fbbf24"
                        stroke="#78350f"
                        strokeWidth={2}
                        className={multimeter ? "terminal cursor-pointer" : editable ? "terminal cursor-crosshair" : ""}
                        onPointerDown={(e) => onTermDown(e, key)}
                      />
                      {t.label && part.kind === "fusebox" && (
                        <text x={t.x === 0 ? 14 : t.x - 26} y={t.y + 34} textAnchor={t.x === 0 ? "start" : "end"} fontSize={13} fontWeight={700} fill="#0f172a" pointerEvents="none">
                          {t.label}
                        </text>
                      )}
                      {t.label && part.kind !== "battery" && part.kind !== "fusebox" && (
                        <text x={t.x + (t.x === 0 ? -14 : 14)} y={t.y - 12} textAnchor={t.x === 0 ? "end" : "start"} fontSize={14} fontWeight={700} fill="#0f172a" pointerEvents="none">
                          {part.kind === "foglamps" ? `voie ${t.label}` : t.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Pointes du multimètre */}
          {multimeter &&
            (["black", "red"] as const).map((w) => {
              const key = probes[w];
              const pos = key && key !== "GND" ? termPos(circuit, key) : null;
              if (!pos) return null;
              const fill = w === "red" ? "#dc2626" : "#0f172a";
              const dx = w === "red" ? 22 : -22;
              return (
                <g key={w} pointerEvents="none">
                  <line x1={pos.x} y1={pos.y} x2={pos.x + dx} y2={pos.y - 40} stroke={fill} strokeWidth={6} strokeLinecap="round" />
                  <circle cx={pos.x} cy={pos.y} r={13} fill="none" stroke={fill} strokeWidth={4} />
                  <rect x={pos.x + dx - 24} y={pos.y - 64} width={48} height={24} rx={12} fill={fill} />
                  <text x={pos.x + dx} y={pos.y - 47} textAnchor="middle" fontSize={13} fontWeight={700} fill="white">
                    {w === "red" ? "V" : "COM"}
                  </text>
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
      </div>
    </div>
  );
}
