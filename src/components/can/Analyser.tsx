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

/** Analyseur de trame : une ligne par trame reçue, mise à jour en direct. */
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
      {!road && (
        <div className="mb-5 flex flex-wrap gap-2">
          {TESTS.map((a) => (
            <button key={a.id} className={`btn ${run?.id === a.id ? "btn-on" : ""}`} onClick={() => setRun({ id: a.id, start: Date.now(), t: 0 })}>
              {a.label}
            </button>
          ))}
        </div>
      )}
      <table className="w-full border-collapse text-left text-navy">
        <thead>
          <tr className="border-b-2 border-navy text-base [&>th]:py-2 [&>th]:pr-3 [&>th]:font-semibold">
            <th className="w-[22%]">Trame</th>
            <th className="w-[26%]">Données</th>
            <th>Valeur</th>
          </tr>
        </thead>
        <tbody>
          {NODES.filter((n) => received.includes(n.id)).map((n) => {
            const amount = run?.id === n.id ? Math.min(1, 2.5 * Math.sin((Math.PI * run.t) / LENGTH)) : 0;
            const bytes = road ? frameAt(n.frame, tick).bytes : parkedFrame(n.id, amount);
            return (
              <tr key={n.id} className="h-14 border-b border-line [&>td]:pr-3">
                <td className="font-mono text-xl font-bold">{n.frame}</td>
                <td className="font-mono text-xl whitespace-nowrap">{hex(n.used.map((i) => bytes[i]))}</td>
                <td className="text-lg leading-tight font-semibold">{n.read(bytes)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
