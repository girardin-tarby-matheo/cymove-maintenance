import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Circle, Lightbulb } from "lucide-react";
import type { Circuit, WireColor } from "../../lib/types";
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
  const [wireColor, setWireColor] = useState<WireColor>("rouge");

  const checks = useMemo(() => {
    const has = (k: string) => circuit.parts.some((p) => p.kind === k);
    const on = withSwitches(circuit, true);
    const off = withSwitches(circuit, false);
    const lit = maxBrightness(on) > 0.5;
    const noShort = !simulate(on).short && !simulate(on).blown.length && !simulate(off).short;
    return [
      { label: "Un générateur (batterie) est placé", ok: has("battery") },
      { label: "Un consommateur (lampe) est placé", ok: has("lamp") },
      { label: "Un interrupteur est placé", ok: has("switch") },
      { label: "Les liaisons forment un circuit fermé : la lampe s'allume", ok: lit },
      { label: "L'interrupteur commande la lampe (ouvert = éteinte)", ok: lit && maxBrightness(off) < 0.05 },
      { label: "Aucun court-circuit", ok: circuit.wires.length > 0 && noShort },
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
      board={<Board boardId={BOARD} preset={EMPTY_CIRCUIT} editable wireColor={wireColor} onWireColorChange={setWireColor} />}
      planTitle="Schéma de principe"
      plan={<LoopSchematic />}
      activity={
        <div className="space-y-4 text-base">
          <div>
            <h3 className="mb-2 text-lg font-bold">Comment faire ?</h3>
            <ol className="list-decimal space-y-1 pl-6 text-slate-700">
              <li>Glisse les éléments sur le plateau (ou clique dessus pour les ajouter).</li>
              <li>Pour relier deux éléments, tire un fil d'une borne jaune vers une autre borne.</li>
              <li>Clique sur l'interrupteur pour l'ouvrir ou le fermer.</li>
              <li>Sélectionne un fil ou un élément puis « Supprimer » pour l'enlever.</li>
            </ol>
          </div>
          <div>
            <h3 className="mb-2 text-lg font-bold">Vérifications</h3>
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
                <strong>À retenir :</strong> un circuit électrique est une <strong>boucle fermée</strong>. Le courant sort du{" "}
                <strong>+ du générateur</strong>, traverse le <strong>consommateur</strong> et revient au <strong>−</strong>. L'
                <strong>interrupteur</strong> ouvre ou ferme cette boucle : ouvert, le courant ne circule plus.
              </p>
              <p className="mt-2 text-green-800">
                Pour aller plus loin : relie directement le + au − sans lampe… puis ajoute un fusible. Que se passe-t-il ?
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}
