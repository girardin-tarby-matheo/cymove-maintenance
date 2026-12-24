import { useEffect, useState } from "react";
import { frameAt, hex, NODES, parkedFrame, TICK, type NodeId } from "../../lib/can";

/** Un essai par calculateur, voiture à l'arrêt sur le pont. */
const TESTS: { id: NodeId; label: string }[] = [
  { id: "direction", label: "Tourner le volant" },
  { id: "moteur", label: "Accélérer" },
  { id: "radar", label: "Placer un obstacle devant" },
  { id: "freins", label: "Faire tourner les roues" },
  { id: "boitier", label: "Ouvrir une porte" },
];
/** Durée d'un essai, en ms : la valeur monte, tient assez longtemps pour être lue, puis redescend. */
const LENGTH = 5000;

type Props = {
  /** Calculateurs dont les trames arrivent à la prise diagnostic. */
  received: NodeId[];
  /** Essai routier : l'enregistrement réel de la 208 défile à la place des essais. */
  road?: boolean;
};

/** Analyseur de trame : une ligne par trame du réseau, mise à jour en direct. */
export default function Analyser({ received, road }: Props) {
  const [run, setRun] = useState<{ id: NodeId; start: number; t: number } | null>(null);
  const [tick, setTick] = useState(0);
  const start = run?.start;
  useEffect(() => {
    if (!start) return;
    const timer = setInterval(() => {
      const t = Date.now() - start;
      setRun((r) => (r && t < LENGTH ? { ...r, t } : null));
    }, 150);
    return () => clearInterval(timer);
  }, [start]);
  useEffect(() => {
    if (!road) return;
    // Deux fois plus lent que la réalité, pour avoir le temps de lire.
    const timer = setInterval(() => setTick((t) => t + 1), TICK * 2);
    return () => clearInterval(timer);
  }, [road]);

  return (
    <div className="min-w-0">
      {/* L'appareil : même boîtier et même écran que le multimètre. */}
      <div className="rounded-lg bg-sky-900 p-2 sm:p-4">
        <table className="w-full border-collapse overflow-hidden rounded-xl bg-[#c9d8b6] text-left text-slate-900">
          <thead>
            <tr className="border-b-2 border-slate-900 text-base [&>th]:px-1.5 [&>th]:py-2 [&>th]:font-semibold sm:[&>th]:px-4">
              <th className="w-[22%]">Trame</th>
              <th className="w-[26%]">Données</th>
              <th>Valeur</th>
            </tr>
          </thead>
          <tbody>
            {NODES.map((n) => {
              // Trame qui n'arrive pas : sa ligne reste à zéro, quel que soit l'essai.
              const here = received.includes(n.id);
              const amount = here && run?.id === n.id ? Math.min(1, 2.5 * Math.sin((Math.PI * run.t) / LENGTH)) : 0;
              const bytes = road ? frameAt(n.frame, tick).bytes : parkedFrame(n.id, amount);
              return (
                // La ligne passe en négatif quand la trame change.
                <tr key={n.id} className={`h-14 border-t border-[#9fb189] [&>td]:px-1.5 sm:[&>td]:px-4 ${amount > 0 ? "bg-slate-900 text-[#dcebc8]" : ""}`}>
                  <td className="font-mono text-base font-bold sm:text-xl">{n.frame}</td>
                  <td className="font-mono text-base whitespace-nowrap sm:text-xl">{hex(n.used.map((i) => bytes[i]))}</td>
                  <td className="text-base leading-tight font-semibold sm:text-lg">{n.read(bytes)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!road && (
        <div className="mt-4 flex flex-wrap gap-2">
          {TESTS.map((a) => (
            <button key={a.id} className={`btn ${run?.id === a.id ? "btn-on" : ""}`} onClick={() => setRun({ id: a.id, start: Date.now(), t: 0 })}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
