import { Fragment, useMemo, useState } from "react";
import type { Circuit } from "../lib/types";
import { simulate } from "../lib/solver";
import { formatVolts, pointName } from "./Board";

export type Probe = "red" | "black";
/** Position d'une pointe : borne "partId:termId" ou "GND" (masse caisse). */
export type Probes = { red?: string; black?: string };
export type Meter = {
  probes: Probes;
  active: Probe;
  reading?: number;
  setActive: (p: Probe) => void;
  place: (key: string, which?: Probe) => void;
  clear: () => void;
};

export function useMeter(circuit: Circuit, initial: Probes = {}): Meter {
  const sim = useMemo(() => simulate(circuit), [circuit]);
  const [probes, setProbes] = useState<Probes>(initial);
  // La pointe noire se pose en premier.
  const [active, setActive] = useState<Probe>(initial.black ? "red" : "black");
  const potential = (key?: string) => (key === "GND" ? 0 : key ? sim.voltages[key] : undefined);
  const r = potential(probes.red);
  const b = potential(probes.black);
  return {
    probes,
    active,
    reading: r !== undefined && b !== undefined ? r - b : undefined,
    setActive,
    place: (key, which = active) => {
      setProbes((p) => ({ ...p, [which]: key }));
      const other = which === "red" ? "black" : "red";
      if (!probes[other]) setActive(other);
      else if (which === "black") setActive("red");
    },
    clear: () => {
      setProbes({});
      setActive("black");
    },
  };
}

function meaning(meter: Meter) {
  const v = meter.reading;
  if (v === undefined) return "Pose les deux pointes pour lire la tension.";
  if (Math.abs(v) < 0.5) return "Presque 0 V : pas de tension entre les pointes.";
  if (Math.abs(v) > 10) return "Environ 12 V : la tension de la batterie est là.";
  return "Ni 0 V ni 12 V : valeur à surveiller.";
}

const PROBE = {
  black: { name: "Pointe noire", port: "COM", dot: "bg-slate-950 ring-2 ring-white/70" },
  red: { name: "Pointe rouge", port: "V", dot: "bg-red-600" },
};

/** Le multimètre, présenté comme un appareil : écran, puis les deux pointes. */
export default function Multimeter({ meter, circuit, pulseGround }: { meter: Meter; circuit: Circuit; pulseGround?: boolean }) {
  return (
    <div className="grid h-full content-start gap-4 rounded-lg bg-sky-900 p-4 text-white sm:grid-cols-2 lg:grid-cols-1">
      <div>
        <h2 className="text-lg font-bold text-white">Multimètre</h2>
        <div
          className="mt-2 rounded-xl bg-[#c9d8b6] px-4 py-3 text-right font-mono text-4xl font-bold tabular-nums text-slate-900"
          aria-live="polite"
          aria-label="Affichage du multimètre"
        >
          {meter.reading === undefined ? "– – –" : formatVolts(meter.reading)}
        </div>
        <p className="mt-2 text-base font-semibold">{meaning(meter)}</p>
      </div>
      <div className="space-y-2">
        {(["black", "red"] as const).map((w) => {
          const on = meter.active === w;
          return (
            <Fragment key={w}>
              <button
                aria-pressed={on}
                onClick={() => meter.setActive(w)}
                className={`block w-full rounded-xl border-2 px-3 py-2 text-left ${on ? "border-sky-300 bg-sky-800" : "border-sky-700 hover:border-slate-400"}`}
              >
                <span className="flex items-center gap-2 font-bold">
                  <span className={`h-4 w-4 shrink-0 rounded-full ${PROBE[w].dot}`} />
                  {PROBE[w].name} <span className="text-sm font-semibold text-slate-300">({PROBE[w].port})</span>
                </span>
                <span className="mt-0.5 block text-base text-slate-100">
                  {meter.probes[w] ? pointName(circuit, meter.probes[w]) : "Pas encore posée"}
                </span>
                {on && w === "red" && (
                  <span className="block text-sm font-semibold text-sky-200">Clique sur une borne jaune pour la poser</span>
                )}
              </button>
              {w === "black" && (
                <button
                  className={`btn w-full justify-center ${pulseGround ? "outline-4 outline-offset-2 outline-amber-400" : ""}`}
                  onClick={() => meter.place("GND", "black")}
                >
                  Noire à la masse
                </button>
              )}
            </Fragment>
          );
        })}
        {(meter.probes.red || meter.probes.black) && (
          <button
            className="flex w-full items-center justify-center gap-1 py-1 text-sm font-semibold text-slate-200 hover:text-white"
            onClick={meter.clear}
          >
            Retirer les pointes
          </button>
        )}
      </div>
    </div>
  );
}
