import { Check, X as Cross } from "lucide-react";
import { NODES, WIRES, type NodeId, type Terminal, type Wire } from "../../lib/can";
import NodeGlyph from "./NodeGlyph";
import type { OhmProbes } from "./Ohmmeter";

type Props = {
  /** État affiché à côté du nom d'un calculateur. */
  states?: Partial<Record<NodeId, { text: string; bad?: boolean }>>;
  /** Calculateurs cochés par l'élève. */
  picked?: NodeId[];
  onNode?: (id: NodeId) => void;
  /** Choix d'un tronçon, désigné par le calculateur situé juste après. */
  onSection?: (id: NodeId) => void;
  /** Tronçon à mesurer : ses quatre bornes deviennent cliquables. */
  measured?: NodeId;
  probes?: OhmProbes;
  onTerminal?: (t: Terminal) => void;
  /** Tronçon dont le fil a été réparé. */
  repaired?: NodeId;
  /** L'analyseur est relié à la prise diagnostic par son câble. */
  plugged?: boolean;
  /** Les trames circulent sur tout le réseau. */
  live?: boolean;
};

/** Dimensions du dessin, en px : les fils sont tracés d'un seul tenant derrière les calculateurs. */
const ROW = 68;
const GAP = 16;
const WIDE_GAP = 52;
const CARD = 82;
const PLUG = 14;
const X: Record<Wire, number> = { h: 14, l: 34 };
const Y: Record<Wire, number> = { h: 17, l: 51 };
const BOTH = ["l", "h"] as const;

/** Le réseau : la prise diagnostic en haut, puis les calculateurs branchés sur les deux fils. */
export default function Network({ states = {}, picked = [], onNode, onSection, measured, probes = {}, onTerminal, repaired, plugged, live }: Props) {
  const at = NODES.findIndex((n) => n.id === measured);
  const gaps = NODES.map((n, i) => (i && (onSection || repaired === n.id) ? WIDE_GAP : GAP));
  const tops = NODES.map((_, i) => gaps.slice(0, i + 1).reduce((a, b) => a + b, 0) + i * ROW);
  const last = tops.length - 1;
  const height = tops[last] + ROW;
  const trunk = (w: Wire) => {
    const end = tops[last] + Y[w];
    return `M${X[w]} 0 V${end - 9} Q${X[w]} ${end} ${X[w] + 9} ${end} H${CARD - PLUG}`;
  };
  const branches = (w: Wire) => tops.slice(0, last).map((t) => `M${X[w]} ${t + Y[w]} H${CARD - PLUG}`).join(" ");
  const splice = NODES.findIndex((n) => n.id === repaired);

  return (
    <div>
      <div className="flex items-center">
        <span className="flex h-11 shrink-0 items-center gap-3 rounded-lg bg-sky-900 px-3 text-base font-semibold text-white">
          {/* Prise à seize broches. */}
          <svg viewBox="0 0 58 24" className="h-6 w-[58px]" aria-hidden>
            <path d="M3 1 H55 Q57 1 56.5 3 L52 21 Q51.5 23 49.5 23 H8.5 Q6.5 23 6 21 L1.5 3 Q1 1 3 1 Z" fill="#081924" stroke="#8ed9e8" strokeWidth={1.5} />
            {Array.from({ length: 16 }, (_, i) => (
              <rect key={i} x={10 + (i % 8) * 5} y={i < 8 ? 6 : 14} width={2.5} height={4.5} fill="#d9a520" />
            ))}
          </svg>
          Prise diagnostic
        </span>
        {/* Câble de l'analyseur, jusqu'au bloc voisin. */}
        {plugged && (
          <span aria-hidden className="relative -mr-[66px] hidden h-1.5 flex-1 bg-[#34505f] lg:block">
            <span className="absolute -top-[5px] left-0 h-4 w-3 bg-[#34505f]" />
            <span className="absolute -top-[5px] right-0 h-4 w-3 bg-[#34505f]" />
          </span>
        )}
      </div>
      <div className="relative">
        <svg width={CARD} height={height} className="pointer-events-none absolute top-0 left-0 z-10" fill="none" aria-hidden>
          {BOTH.map((w) => (
            <g key={w}>
              <path d={`${trunk(w)} ${branches(w)}`} stroke={WIRES[w].color} strokeWidth={6} />
              {tops.slice(0, last).map((t) => (
                <circle key={t} cx={X[w]} cy={t + Y[w]} r={6} fill={WIRES[w].color} />
              ))}
              {live && <path d={trunk(w)} stroke="#fff" strokeWidth={2.5} strokeLinecap="round" className="current-flow" />}
            </g>
          ))}
          {/* Manchon posé sur le fil réparé. */}
          {splice > 0 && <rect x={X.l - 7} y={tops[splice] - WIDE_GAP / 2 - 13} width={14} height={26} rx={3} fill="#081924" stroke="#fff" strokeWidth={2} />}
        </svg>
        <ol>
          {NODES.map((n, i) => {
            const on = picked.includes(n.id);
            const state = states[n.id];
            const inSection = i === at || i === at - 1;
            const mute = on || state?.bad;
            return (
              <li key={n.id}>
                <div className="group relative flex items-center" style={{ height: gaps[i], paddingLeft: CARD - PLUG }}>
                  {i > 0 && onSection && (
                    <>
                      <span aria-hidden className="absolute inset-y-0.5 left-0 w-[50px] rounded-lg group-hover:bg-sky-200 group-focus-within:bg-sky-200" />
                      <button className="btn py-1" aria-label={`Contrôler le tronçon entre ${NODES[i - 1].name} et ${n.name}`} onClick={() => onSection(n.id)}>
                        Contrôler ce tronçon
                      </button>
                    </>
                  )}
                  {repaired === n.id && <span className="text-base font-semibold text-[#23804d]">Fil réparé</span>}
                </div>
                <div className={`relative flex ${measured && !inSection ? "opacity-45" : ""}`} style={{ height: ROW, paddingLeft: CARD - PLUG }}>
                  {/* Connecteur du calculateur. */}
                  <span aria-hidden className="my-1.5 shrink-0 rounded-l-[4px] bg-sky-900" style={{ width: PLUG }} />
                  {onTerminal &&
                    inSection &&
                    (["h", "l"] as const).map((w) => {
                      const probe = (["black", "red"] as const).find((p) => probes[p]?.node === n.id && probes[p]?.wire === w);
                      return (
                        <button
                          key={w}
                          aria-label={`Borne ${WIRES[w].name}, ${n.name}`}
                          onClick={() => onTerminal({ node: n.id, wire: w })}
                          className={`absolute z-20 h-7 w-7 rounded-full border-[3px] ${
                            probe === "black" ? "border-white bg-slate-950 outline-2 outline-slate-950" : probe === "red" ? "border-white bg-red-600 outline-2 outline-red-600" : "border-[#78350f] bg-amber-400 hover:bg-amber-300"
                          }`}
                          style={{ left: 46, top: Y[w] - 14 }}
                        />
                      );
                    })}
                  <button
                    disabled={!onNode}
                    aria-pressed={onNode ? on : undefined}
                    onClick={() => onNode?.(n.id)}
                    className={`flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border-2 pr-1 text-left sm:gap-4 sm:pr-4 ${mute ? "border-red-700 bg-red-50" : onNode ? "border-teal bg-white hover:bg-sky-50" : "border-line bg-white"}`}
                  >
                    <span className={`flex h-full shrink-0 items-center px-1 sm:px-3 ${mute ? "bg-red-100" : "bg-sky-100"}`}>
                      <NodeGlyph id={n.id} className={`h-8 w-9 sm:h-12 sm:w-16 ${mute ? "opacity-50 grayscale" : ""}`} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col leading-tight sm:max-lg:flex-row sm:max-lg:items-center sm:max-lg:justify-between xl:flex-row xl:items-center xl:justify-between xl:gap-3">
                      <span className="text-lg font-bold whitespace-nowrap text-navy">{n.name}</span>
                      {(on || state) && (
                        <span className={`text-base font-semibold ${mute ? "text-red-700" : "text-[#23804d]"}`}>{on ? "Muet" : state!.text}</span>
                      )}
                    </span>
                    {onNode && (
                      <span aria-hidden className={`flex h-6 w-6 shrink-0 max-sm:hidden items-center justify-center rounded-[4px] border-2 ${on ? "border-red-700 bg-red-700 text-white" : "border-teal bg-white"}`}>
                        {on && <Cross className="h-4 w-4" strokeWidth={3.5} />}
                      </span>
                    )}
                    {!onNode && state && !state.bad && live && <Check aria-hidden className="h-5 w-5 shrink-0 text-[#23804d] max-sm:hidden" strokeWidth={3} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
