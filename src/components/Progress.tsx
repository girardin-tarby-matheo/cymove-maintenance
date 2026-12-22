import { EXERCISES } from "../lib/exercises";
import { useBoards } from "../store/boardStore";

/** Avancement dans le module : une seule barre. Le détail de chaque niveau est sur sa carte. */
export default function Progress() {
  const done = useBoards((s) => s.done);
  const n = EXERCISES.filter((e) => done[e.id]).length;
  if (n === 0) return null;
  return (
    <div className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold">{n === EXERCISES.length ? "Module terminé, bravo !" : "Ta progression"}</h2>
        <p className="font-semibold text-navy tabular-nums">
          {n} / {EXERCISES.length} niveaux
        </p>
      </div>
      <div
        className="mt-2 h-3 border border-line bg-white"
        role="progressbar"
        aria-label="Niveaux réussis"
        aria-valuemin={0}
        aria-valuemax={EXERCISES.length}
        aria-valuenow={n}
      >
        <div className="h-full bg-sky-500" style={{ width: `${(100 * n) / EXERCISES.length}%` }} />
      </div>
    </div>
  );
}
