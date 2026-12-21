import { useEffect, useMemo } from "react";
import { CheckCircle2, Circle, Lightbulb } from "lucide-react";
import type { Circuit } from "../../lib/types";
import { EXERCISES } from "../../lib/exercises";
import { EMPTY_CIRCUIT } from "../../lib/presets";
import { maxBrightness, simulate } from "../../lib/solver";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import Palette from "../Palette";
import ExerciseShell from "../ExerciseShell";
import { LoopSchematic } from "../schematics/Symbols";

const ex = EXERCISES[0];
const BOARD = "ex1";

function withSwitches(c: Circuit, closed: boolean): Circuit {
  return { ...c, parts: c.parts.map((p) => ({ ...p, blown: false, closed: p.kind === "switch" ? closed : p.closed })) };
}

export default function CircuitSimple() {
  const circuit = useBoards((s) => s.boards[BOARD]) ?? EMPTY_CIRCUIT;

  const checks = useMemo(() => {
    const has = (k: string) => circuit.parts.some((p) => p.kind === k);
    const on = withSwitches(circuit, true);
    const off = withSwitches(circuit, false);
    const lit = maxBrightness(on) > 0.5;
    const noShort = !simulate(on).short && !simulate(on).blown.length && !simulate(off).short;
    return [
      { label: "Batterie placée", ok: has("battery") },
      { label: "Lampe placée", ok: has("lamp") },
      { label: "Interrupteur placé", ok: has("switch") },
      { label: "La lampe s'allume", ok: lit && noShort },
      { label: "L'interrupteur l'éteint", ok: lit && noShort && maxBrightness(off) < 0.05 },
    ];
  }, [circuit]);

  const success = checks.every((c) => c.ok);
  useEffect(() => {
    if (success) useBoards.getState().markDone(ex.id);
  }, [success]);

  return (
    <ExerciseShell
      ex={ex}
      boardTop={<Palette boardId={BOARD} />}
      board={<Board boardId={BOARD} preset={EMPTY_CIRCUIT} editable />}
      planTitle="Schéma de principe"
      plan={<LoopSchematic />}
      activity={
        <div className="space-y-4 text-base">
          <ol className="list-decimal space-y-1 pl-6 text-lg text-slate-700">
            <li>Pose une batterie, un interrupteur et une lampe (clic ou glisser).</li>
            <li>Tire les fils d'une borne jaune à l'autre. Pour le retour, tu peux utiliser une masse.</li>
            <li>Clique sur l'interrupteur pour le fermer.</li>
          </ol>
          <div>
            <h3 className="mb-2 text-lg font-bold">Ta progression</h3>
            <ul className="space-y-1.5">
              {checks.map((c) => (
                <li key={c.label} className={`flex items-center gap-2 ${c.ok ? "text-green-700" : "text-slate-600"}`}>
                  {c.ok ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <Circle className="h-5 w-5 shrink-0" />}
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
          {success && (
            <div className="rounded-xl bg-green-50 p-4 text-green-900">
              <p className="mb-1 flex items-center gap-2 text-lg font-bold">
                <Lightbulb className="h-5 w-5" /> Bravo, ton circuit fonctionne !
              </p>
              <p>
                <strong>À retenir :</strong> le courant part du <strong>+</strong>, traverse la <strong>lampe</strong> et revient au{" "}
                <strong>−</strong>. L'interrupteur ouvre ou ferme ce chemin. Sur véhicule, le retour se fait par la{" "}
                <strong>masse</strong> (la caisse), reliée au − batterie : un seul fil suffit jusqu'au consommateur.
              </p>
              <p className="mt-2 text-green-800">
                Pour aller plus loin : ajoute un fusible côté + et relie le + directement à la masse. Que devient le fusible ?
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
