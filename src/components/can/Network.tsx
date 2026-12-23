import { NODES, WIRES, type NodeId, type Terminal, type Wire } from "../../lib/can";
import NodeGlyph from "./NodeGlyph";
import type { OhmProbes } from "./Ohmmeter";

type Props = {
  /** État affiché sous le nom d'un calculateur. */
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
};

const Y: Record<Wire, number> = { h: 14, l: 48 };
/** Hauteur d'un calculateur, en px. */
const ROW = 68;
const X: Record<Wire, number> = { h: 12, l: 30 };

/** Le réseau : la prise diagnostic en haut, puis les calculateurs branchés sur les deux fils. */
export default function Network({ states = {}, picked = [], onNode, onSection, measured, probes = {}, onTerminal, repaired }: Props) {
  const at = NODES.findIndex((n) => n.id === measured);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <span className="rounded-md bg-sky-900 px-3 py-1.5 text-base font-semibold text-white">Prise diagnostic</span>
        {(["h", "l"] as const).map((w) => (
          <span key={w} className="flex items-center gap-2 text-base font-semibold text-navy">
            <span className="h-1.5 w-7 rounded-full" style={{ background: WIRES[w].color }} />
            {WIRES[w].name}
          </span>
        ))}
      </div>
      <div className="relative">
        {(["h", "l"] as const).map((w) => (
          <div key={w} className="absolute top-0 w-1.5" style={{ left: X[w], bottom: ROW - Y[w] - 6, background: WIRES[w].color }} />
        ))}
        <ol>
          {NODES.map((n, i) => {
            const on = picked.includes(n.id);
            const state = states[n.id];
            return (
              <li key={n.id}>
                <div className={`relative z-10 flex items-center pl-1 ${i && (onSection || repaired === n.id) ? "h-11" : "h-3"}`}>
                  {i > 0 && onSection && (
                    <button className="btn bg-white py-1" aria-label={`Contrôler le tronçon entre ${NODES[i - 1].name} et ${n.name}`} onClick={() => onSection(n.id)}>
                      Contrôler ce tronçon
                    </button>
                  )}
                  {repaired === n.id && <span className="rounded-md bg-[#23804d] px-3 py-1 text-base font-semibold text-white">Fil réparé</span>}
                </div>
                <div className="relative flex h-[68px] pl-[76px]">
                  {(["h", "l"] as const).map((w) => {
                    const live = onTerminal && (i === at || i === at - 1);
                    const probe = (["black", "red"] as const).find((p) => probes[p]?.node === n.id && probes[p]?.wire === w);
                    return (
                      <span key={w}>
                        <span className="absolute h-1.5" style={{ left: X[w], width: 76 - X[w], top: Y[w], background: WIRES[w].color }} />
                        {live && (
                          <button
                            aria-label={`Borne ${WIRES[w].name}, ${n.name}`}
                            onClick={() => onTerminal({ node: n.id, wire: w })}
                            className={`absolute z-10 h-7 w-7 rounded-full border-[3px] ${
                              probe === "black" ? "border-white bg-slate-950 outline-2 outline-slate-950" : probe === "red" ? "border-white bg-red-600 outline-2 outline-red-600" : "border-[#78350f] bg-amber-400 hover:bg-amber-300"
                            }`}
                            style={{ left: 47, top: Y[w] - 11 }}
                          />
                        )}
                      </span>
                    );
                  })}
                  <button
                    disabled={!onNode}
                    aria-pressed={onNode ? on : undefined}
                    onClick={() => onNode?.(n.id)}
                    className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg border-2 px-2 text-left sm:gap-4 sm:px-3 ${on ? "border-red-700 bg-red-50" : onNode ? "border-teal bg-white hover:bg-sky-100" : "border-line bg-white"}`}
                  >
                    <NodeGlyph id={n.id} className="h-9 w-12 shrink-0 sm:h-12 sm:w-16" />
                    <span className="min-w-0 leading-tight">
                      <span className="block text-lg font-bold whitespace-nowrap text-navy">{n.name}</span>
                      {on ? <span className="block text-base font-semibold text-red-700">Muet</span> : state && <span className={`block text-base ${state.bad ? "font-semibold text-red-700" : ""}`}>{state.text}</span>}
                    </span>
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
