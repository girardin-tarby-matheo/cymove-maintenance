import { NODES, WIRES, type Terminal } from "../../lib/can";

export type Probe = "black" | "red";
export type OhmProbes = Partial<Record<Probe, Terminal>>;

const PROBE = {
  black: { name: "Pointe noire", port: "COM", dot: "bg-slate-950 ring-2 ring-white/70" },
  red: { name: "Pointe rouge", port: "Ω", dot: "bg-red-600" },
};
const nameOf = (t: Terminal) => `${WIRES[t.wire].name}, ${NODES.find((n) => n.id === t.node)!.name}`;

/** Le multimètre du niveau 5, réglé sur les ohms pour contrôler la continuité d'un fil. */
export default function Ohmmeter({ probes, active, reading, onActive }: { probes: OhmProbes; active: Probe; reading?: { value: string; meaning: string }; onActive: (p: Probe) => void }) {
  return (
    <div className="grid gap-4 rounded-lg bg-sky-900 p-4 text-white">
      <div>
        <div className="rounded-xl bg-[#c9d8b6] px-4 py-3 text-right font-mono text-4xl font-bold text-slate-900" aria-live="polite" aria-label="Affichage du multimètre">
          {reading?.value ?? "– – –"}
        </div>
        <p className="mt-2 min-h-[3em] text-base font-semibold">{reading?.meaning ?? "Pose les deux pointes sur les bornes jaunes, aux deux bouts d'un même fil."}</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["black", "red"] as const).map((w) => {
          const at = probes[w];
          return (
            <button
              key={w}
              aria-pressed={active === w}
              onClick={() => onActive(w)}
              className={`rounded-xl border-2 px-3 py-2 text-left ${active === w ? "border-sky-300 bg-sky-800" : "border-sky-700 hover:border-slate-400"}`}
            >
              <span className="flex items-center gap-2 font-bold">
                <span className={`h-4 w-4 shrink-0 rounded-full ${PROBE[w].dot}`} />
                {PROBE[w].name} <span className="text-sm font-semibold text-slate-300">({PROBE[w].port})</span>
              </span>
              <span className="mt-0.5 block text-base text-slate-100">{at ? nameOf(at) : "Pas encore posée"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
