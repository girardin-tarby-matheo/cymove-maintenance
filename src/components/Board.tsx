import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from "react";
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
  | {
      type: "part";
      id: string;
      ox: number;
      oy: number;
      sx: number;
      sy: number;
      moved: boolean;
    }
  | { type: "wire"; from: string; x: number; y: number };
type Selection = { type: "part" | "wire"; id: string } | null;
/** Position d'une pointe de multimètre : borne "partId:termId" ou "GND" (masse caisse). */
type Probes = { red?: string; black?: string };
export type Measure = { red: string; black: string; value: number };

const TERM_NAMES: Record<string, string> = {
  a: "borne 1",
  b: "borne 2",
  c: "borne 3",
  g: "",
};

/** Nom lisible d'un point de mesure (ex. « Lampe A · borne 1 »). */
export function pointName(circuit: Circuit, key?: string) {
  if (!key) return "—";
  if (key === "GND") return "Masse caisse";
  const [pid, tid] = key.split(":");
  const p = circuit.parts.find((x) => x.id === pid);
  if (!p) return "—";
  const def = PART_DEFS[p.kind];
  const t = def.terminals.find((x) => x.id === tid);
  const tname = t?.label
    ? p.kind === "foglamps"
      ? `voie ${t.label}`
      : t.label
    : (TERM_NAMES[tid] ?? tid);
  return [p.label ?? def.name, tname].filter(Boolean).join(" · ");
}

export const formatVolts = (v: number) =>
  `${Math.abs(v) < 0.005 ? "0,00" : v.toFixed(2).replace(".", ",")} V`;

function termPos(circuit: Circuit, key: string): Pt | null {
  const [pid, tid] = key.split(":");
  const p = circuit.parts.find((x) => x.id === pid);
  if (!p) return null;
  const t = PART_DEFS[p.kind].terminals.find((x) => x.id === tid);
  return t ? { x: p.x + t.x, y: p.y + t.y } : null;
}

type Dir = { x: number; y: number };
type Route = { d: string; mid: Pt; poly: Pt[]; a: Pt; b: Pt };

/** Direction dans laquelle un fil quitte une borne : perpendiculaire au côté de l'élément. */
function termDir(circuit: Circuit, key: string): Dir {
  const [pid, tid] = key.split(":");
  const p = circuit.parts.find((x) => x.id === pid);
  if (!p) return { x: 0, y: 1 };
  const def = PART_DEFS[p.kind];
  const t = def.terminals.find((x) => x.id === tid);
  if (!t) return { x: 0, y: 1 };
  if (t.x <= 0) return { x: -1, y: 0 };
  if (t.x >= def.width) return { x: 1, y: 0 };
  if (t.y <= 0) return { x: 0, y: -1 };
  return { x: 0, y: 1 };
}

const bez = (a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): Pt => {
  const u = 1 - t;
  return {
    x:
      u * u * u * a.x +
      3 * u * u * t * c1.x +
      3 * u * t * t * c2.x +
      t * t * t * b.x,
    y:
      u * u * u * a.y +
      3 * u * u * t * c1.y +
      3 * u * t * t * c2.y +
      t * t * t * b.y,
  };
};

function makeRoute(
  a: Pt,
  da: Dir,
  b: Pt,
  db: Dir,
  bend: number,
  reach = 1,
): Route {
  const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const L = clamp(dist * 0.45, 40, 170) * reach;
  // Décalage perpendiculaire au trajet, pour contourner les autres fils.
  const n = { x: -(b.y - a.y) / dist, y: (b.x - a.x) / dist };
  const c1 = { x: a.x + da.x * L + n.x * bend, y: a.y + da.y * L + n.y * bend };
  const c2 = { x: b.x + db.x * L + n.x * bend, y: b.y + db.y * L + n.y * bend };
  const poly = Array.from({ length: 25 }, (_, i) => bez(a, c1, c2, b, i / 24));
  return {
    d: `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`,
    mid: bez(a, c1, c2, b, 0.5),
    poly,
    a,
    b,
  };
}

function segCross(p1: Pt, p2: Pt, p3: Pt, p4: Pt) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (d === 0) return false;
  const t = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const u = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}

const near = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y) < 24;

/** Nombre de croisements entre deux fils (hors bornes partagées). */
function crossings(r: Route, o: Route) {
  let n = 0;
  for (let i = 0; i < r.poly.length - 1; i++) {
    const p1 = r.poly[i];
    const p2 = r.poly[i + 1];
    for (let j = 0; j < o.poly.length - 1; j++) {
      if (segCross(p1, p2, o.poly[j], o.poly[j + 1])) {
        const shared = [r.a, r.b].some(
          (e) => near(p1, e) && (near(e, o.a) || near(e, o.b)),
        );
        if (!shared) n++;
      }
    }
  }
  return n;
}

const BENDS = [0, 45, -45, 100, -100, 170, -170, 260, -260, 360, -360];
/** Longueur de sortie perpendiculaire : longue (courbe ample) ou courte (fil plus direct). */
const REACHES = [1, 0.45, 1.8];

/**
 * Trace tous les fils en limitant les croisements : chaque fil sort perpendiculairement
 * à sa borne, puis on choisit la courbure qui croise le moins de fils et d'éléments.
 */
function routeWires(circuit: Circuit) {
  const ends = circuit.wires.map((w) => {
    const a = termPos(circuit, w.from);
    const b = termPos(circuit, w.to);
    return a && b
      ? { w, a, b, da: termDir(circuit, w.from), db: termDir(circuit, w.to) }
      : null;
  });
  const boxes = circuit.parts.map((p) => {
    const def = PART_DEFS[p.kind];
    return {
      x0: p.x + 6,
      y0: p.y + 6,
      x1: p.x + def.width - 6,
      y1: p.y + def.height - 6,
    };
  });
  const routes: (Route | null)[] = ends.map((e) =>
    e ? makeRoute(e.a, e.da, e.b, e.db, 0) : null,
  );
  const cost = (i: number, r: Route, bend: number) => {
    let c = Math.abs(bend) * 0.02;
    routes.forEach((o, j) => {
      if (o && j !== i) c += crossings(r, o) * 100;
    });
    // Un fil ne doit pas sortir du plateau.
    for (const pt of r.poly)
      if (pt.x < 10 || pt.x > BOARD_W - 10 || pt.y < 10 || pt.y > BOARD_H - 10) c += 60;
    for (const pt of r.poly.slice(2, -2))
      for (const bx of boxes)
        if (pt.x > bx.x0 && pt.x < bx.x1 && pt.y > bx.y0 && pt.y < bx.y1)
          c += 40;
    return c;
  };
  for (let pass = 0; pass < 3; pass++) {
    ends.forEach((e, i) => {
      if (!e) return;
      let best = routes[i]!;
      let bestCost = Infinity;
      for (const reach of REACHES)
        for (const bend of BENDS) {
          const r = makeRoute(e.a, e.da, e.b, e.db, bend, reach);
          const c = cost(i, r, bend) + (reach === 1 ? 0 : 3);
          if (c < bestCost) {
            bestCost = c;
            best = r;
          }
        }
      routes[i] = best;
    });
  }
  return Object.fromEntries(circuit.wires.map((w, i) => [w.id, routes[i]]));
}

const flowDuration = (i: number) =>
  `${Math.max(0.25, Math.min(2.2, 1.6 / Math.sqrt(Math.abs(i))))}s`;
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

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

export default function Board({
  boardId,
  preset,
  editable = false,
  highlight = [],
  onPick,
  multimeter = false,
  onSelect,
  onMeasure,
}: Props) {
  const wireColor: WireColor = "rouge";
  const stored = useBoards((s) => s.boards[boardId]);
  const store = useBoards.getState;
  const circuit = stored ?? preset;
  const sim = useMemo(() => simulate(circuit), [circuit]);
  const routes = useMemo(() => routeWires(circuit), [circuit]);
  /** Fil survolé, ou borne survolée : on met en avant le(s) fil(s) concerné(s) et leurs deux bouts. */
  const [hover, setHover] = useState<{ wire?: string; term?: string } | null>(
    null,
  );
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [selected, setSelected] = useState<Selection>(null);
  const [probes, setProbes] = useState<Probes>({});
  const [activeProbe, setActiveProbe] = useState<"red" | "black">("red");
  const showCurrent = true;

  const potential = (key?: string) =>
    key === "GND" ? 0 : key ? sim.voltages[key] : undefined;
  const vRed = potential(probes.red);
  const vBlack = potential(probes.black);
  const reading =
    vRed !== undefined && vBlack !== undefined ? vRed - vBlack : undefined;

  useEffect(() => {
    if (reading !== undefined && probes.red && probes.black)
      onMeasure?.({ red: probes.red, black: probes.black, value: reading });
  }, [probes.red, probes.black, reading]);

  const placeProbe = (key: string, which = activeProbe) => {
    setProbes((p) => ({ ...p, [which]: key }));
    const other = which === "red" ? "black" : "red";
    if (!probes[other]) setActiveProbe(other);
  };

  useEffect(() => store().ensureBoard(boardId, preset), [boardId]);

  useEffect(() => {
    const fresh = sim.blown.filter(
      (id) => !circuit.parts.find((p) => p.id === id)?.blown,
    );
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
  const focusWires = new Set<string>(
    circuit.wires
      .filter(
        (w) =>
          w.id === hover?.wire ||
          (hover?.term && (w.from === hover.term || w.to === hover.term)) ||
          (selected?.type === "wire" && selected.id === w.id),
      )
      .map((w) => w.id),
  );
  const focusTerms = new Set(
    circuit.wires
      .filter((w) => focusWires.has(w.id))
      .flatMap((w) => [w.from, w.to]),
  );
  /** Bornes reliées à au moins un fil, avec la couleur du fil (cosse colorée). */
  const termColor = new Map<string, string>();
  for (const w of circuit.wires) {
    termColor.set(w.from, WIRE_COLORS[w.color].hex);
    termColor.set(w.to, WIRE_COLORS[w.color].hex);
  }

  const onPartDown = (e: RPointerEvent, part: Part) => {
    e.stopPropagation();
    const p = toSvg(e);
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({
      type: "part",
      id: part.id,
      ox: p.x - part.x,
      oy: p.y - part.y,
      sx: p.x,
      sy: p.y,
      moved: false,
    });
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
      store().movePart(
        boardId,
        drag.id,
        clamp(p.x - drag.ox, 0, BOARD_W - def.width),
        clamp(p.y - drag.oy, 10, BOARD_H - def.height),
      );
    }
    if (moved !== drag.moved) setDrag({ ...drag, moved });
  };

  const onUp = (e: RPointerEvent) => {
    if (!drag) return;
    svgRef.current?.releasePointerCapture(e.pointerId);
    if (drag.type === "wire") {
      const target = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-term]");
      const key = target?.getAttribute("data-term");
      if (key && key !== drag.from)
        store().addWire(boardId, drag.from, key, wireColor);
    } else if (!drag.moved) {
      const part = circuit.parts.find((x) => x.id === drag.id);
      if (part) {
        if (part.kind === "switch") store().toggleSwitch(boardId, part.id);
        if ((part.kind === "fuse" || part.kind === "fusebox") && part.blown)
          store().replaceFuse(boardId, part.id);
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
    store().addPart(
      boardId,
      kind,
      clamp(p.x - def.width / 2, 0, BOARD_W - def.width),
      clamp(p.y - def.height / 2, 10, BOARD_H - def.height),
    );
  };

  const dragFromPos =
    drag?.type === "wire" ? termPos(circuit, drag.from) : null;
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
                <span
                  className={`h-3.5 w-3.5 shrink-0 rounded-full ${w === "red" ? "bg-red-600" : "bg-slate-900"}`}
                />
                <span className="font-semibold">
                  {w === "red" ? "Rouge (V)" : "Noire (COM)"}
                </span>
                <span className="text-slate-600">
                  {pointName(circuit, probes[w])}
                </span>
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
            Choisis une pointe, puis clique sur une borne jaune du plateau. Le
            multimètre affiche la tension entre la pointe rouge et la pointe
            noire.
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
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={8} />
            </filter>
          </defs>
          <rect width={BOARD_W} height={BOARD_H} fill="transparent" />

          {circuit.annotations?.map((a) => (
            <text
              key={a.text}
              x={a.x}
              y={a.y}
              textAnchor="middle"
              fontSize={22}
              fontWeight={700}
              fill="#475569"
            >
              {a.text}
            </text>
          ))}

          {/* Fils : gaine claire dessous, pour bien voir quel fil passe au-dessus d'un autre */}
          {circuit.wires.map((w) => {
            const r = routes[w.id];
            if (!r) return null;
            return (
              <path
                key={w.id}
                d={r.d}
                stroke="#f4fafd"
                strokeWidth={17}
                fill="none"
                strokeLinecap="round"
                pointerEvents="none"
              />
            );
          })}
          {circuit.wires.map((w) => {
            const r = routes[w.id];
            if (!r) return null;
            const { d, mid } = r;
            const color = WIRE_COLORS[w.color];
            const i = sim.currents[w.id] ?? 0;
            const isSel = selected?.type === "wire" && selected.id === w.id;
            const focused = focusWires.has(w.id);
            const dimmed = focusWires.size > 0 && !focused;
            return (
              <g
                key={w.id}
                opacity={dimmed ? 0.3 : 1}
                style={{ transition: "opacity 150ms" }}
              >
                {hl(w.refs) && (
                  <path
                    d={d}
                    stroke="#facc15"
                    strokeWidth={22}
                    fill="none"
                    opacity={0.7}
                    className="halo"
                  />
                )}
                {(isSel || focused) && (
                  <path
                    d={d}
                    stroke="#38bdf8"
                    strokeWidth={18}
                    fill="none"
                    opacity={0.5}
                  />
                )}
                <path
                  d={d}
                  stroke="#f4fafd"
                  strokeWidth={15}
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  stroke="#0f172a"
                  strokeWidth={10}
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  stroke={color.hex}
                  strokeWidth={7}
                  fill="none"
                  strokeLinecap="round"
                />
                {showCurrent && i !== 0 && (
                  <path
                    d={d}
                    stroke={
                      w.color === "jaune" || w.color === "blanc"
                        ? "#f97316"
                        : "#fde047"
                    }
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
                  onPointerEnter={() => setHover({ wire: w.id })}
                  onPointerLeave={() => setHover(null)}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelected({ type: "wire", id: w.id });
                    onSelect?.({ type: "wire", id: w.id });
                    onPick?.(w.refs ?? []);
                  }}
                />
                {w.code && (
                  <g pointerEvents="none">
                    <rect
                      x={mid.x - 34}
                      y={mid.y - 13}
                      width={68}
                      height={24}
                      rx={6}
                      fill="white"
                      stroke="#94a3b8"
                    />
                    <text
                      x={mid.x}
                      y={mid.y + 5}
                      textAnchor="middle"
                      fontSize={14}
                      fontWeight={700}
                      fill="#0f172a"
                    >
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
                  <rect
                    x={-12}
                    y={-12}
                    width={def.width + 24}
                    height={def.height + 24}
                    rx={14}
                    fill="#facc15"
                    opacity={0.55}
                    className="halo"
                  />
                )}
                {isSel && (
                  <rect
                    x={-8}
                    y={-8}
                    width={def.width + 16}
                    height={def.height + 16}
                    rx={12}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={3}
                    strokeDasharray="8 6"
                  />
                )}
                <g
                  className={
                    part.kind === "switch" || part.blown
                      ? "cursor-pointer"
                      : "cursor-grab"
                  }
                  onPointerDown={(e) => onPartDown(e, part)}
                >
                  <PartGlyph
                    part={part}
                    brightness={sim.brightness[part.id] ?? 0}
                    short={sim.short}
                  />
                </g>
                {part.label && (
                  <text
                    x={def.width / 2}
                    y={def.height + 22}
                    textAnchor="middle"
                    fontSize={15}
                    fontWeight={600}
                    fill="#334155"
                    pointerEvents="none"
                  >
                    {part.label}
                  </text>
                )}
                {def.terminals.map((t) => {
                  const key = termKey(part.id, t.id);
                  return (
                    <g key={t.id}>
                      {focusTerms.has(key) && (
                        <circle
                          cx={t.x}
                          cy={t.y}
                          r={24}
                          fill="none"
                          stroke="#0ea5e9"
                          strokeWidth={5}
                          className="halo"
                          pointerEvents="none"
                        />
                      )}
                      {termColor.has(key) && (
                        <circle
                          cx={t.x}
                          cy={t.y}
                          r={14}
                          fill={termColor.get(key)}
                          stroke="#0f172a"
                          strokeWidth={2}
                          pointerEvents="none"
                        />
                      )}
                      <circle
                        onPointerEnter={() => setHover({ term: key })}
                        onPointerLeave={() => setHover(null)}
                        data-term={key}
                        cx={t.x}
                        cy={t.y}
                        r={editable || multimeter ? 10 : 7}
                        fill="#fbbf24"
                        stroke="#78350f"
                        strokeWidth={2}
                        className={
                          multimeter
                            ? "terminal cursor-pointer"
                            : editable
                              ? "terminal cursor-crosshair"
                              : ""
                        }
                        onPointerDown={(e) => onTermDown(e, key)}
                      />
                      {t.label && part.kind === "fusebox" && (
                        <text
                          x={t.x === 0 ? 14 : t.x - 26}
                          y={t.y + 34}
                          textAnchor={t.x === 0 ? "start" : "end"}
                          fontSize={13}
                          fontWeight={700}
                          fill="#0f172a"
                          pointerEvents="none"
                        >
                          {t.label}
                        </text>
                      )}
                      {t.label &&
                        part.kind !== "battery" &&
                        part.kind !== "fusebox" && (
                          <text
                            x={t.x + (t.x === 0 ? -14 : 14)}
                            y={t.y - 12}
                            textAnchor={t.x === 0 ? "end" : "start"}
                            fontSize={14}
                            fontWeight={700}
                            fill="#0f172a"
                            pointerEvents="none"
                          >
                            {part.kind === "foglamps"
                              ? `voie ${t.label}`
                              : t.label}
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
                  <line
                    x1={pos.x}
                    y1={pos.y}
                    x2={pos.x + dx}
                    y2={pos.y - 40}
                    stroke={fill}
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={13}
                    fill="none"
                    stroke={fill}
                    strokeWidth={4}
                  />
                  <rect
                    x={pos.x + dx - 24}
                    y={pos.y - 64}
                    width={48}
                    height={24}
                    rx={12}
                    fill={fill}
                  />
                  <text
                    x={pos.x + dx}
                    y={pos.y - 47}
                    textAnchor="middle"
                    fontSize={13}
                    fontWeight={700}
                    fill="white"
                  >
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
