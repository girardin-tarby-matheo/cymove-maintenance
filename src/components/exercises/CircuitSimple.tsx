import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import type { Circuit } from "../../lib/types";
import { EXERCISES } from "../../lib/exercises";
import { EMPTY_CIRCUIT } from "../../lib/presets";
import { maxBrightness, simulate } from "../../lib/solver";
import { rate, type Rating } from "../../lib/score";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import Palette from "../Palette";
import type { ConsigneData } from "../Consigne";
import ExerciseShell from "../ExerciseShell";
import { LoopSchematic } from "../schematics/Symbols";

const ex = EXERCISES[0];
const BOARD = "ex1";

function withSwitches(c: Circuit, closed: boolean): Circuit {
  return { ...c, parts: c.parts.map((p) => ({ ...p, blown: false, closed: p.kind === "switch" ? closed : p.closed })) };
}

/** Nom des étapes notées, pour le bilan des erreurs. */
const STEP_NAMES = ["Câbler sans court-circuit", "Commander la lampe avec l'interrupteur"];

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
  const empty = circuit.parts.length === 0;
  const live = useMemo(() => simulate(circuit), [circuit]);
  const shorted = live.short || live.blown.length > 0 || circuit.parts.some((p) => p.blown);
  const uncontrolled = checks.slice(0, 4).every((c) => c.ok) && !success;
  const [errors, setErrors] = useState({ cablage: 0, commande: 0 });
  /** Circuit déjà réussi à l'ouverture : on ne le note pas une deuxième fois. */
  const [resumed, setResumed] = useState(success);
  const [result, setResult] = useState<Rating[] | null>(null);

  useEffect(() => {
    if (shorted && !result && !resumed) setErrors((e) => ({ ...e, cablage: e.cablage + 1 }));
  }, [shorted]);
  useEffect(() => {
    if (uncontrolled && !result && !resumed) setErrors((e) => ({ ...e, commande: e.commande + 1 }));
  }, [uncontrolled]);
  useEffect(() => {
    if (!empty) return;
    setErrors({ cablage: 0, commande: 0 });
    setResumed(false);
    setResult(null);
  }, [empty]);
  useEffect(() => {
    if (!success || resumed || result) return;
    const r = [rate(errors.cablage), rate(errors.commande)];
    setResult(r);
    useBoards.getState().finish(ex.id, r);
  }, [success]);

  const nDone = checks.filter((c) => c.ok).length;
  const placed = checks.slice(0, 3).every((c) => c.ok);
  const consigne: ConsigneData = success
    ? { label: "", progress: 1, done: true, ratings: result ?? undefined, stepNames: STEP_NAMES, total: 2, prompt: "Bravo, ton circuit fonctionne !" }
    : {
        label: `Étape ${!placed ? 1 : !checks[3].ok ? 2 : 3} / 3`,
        progress: nDone / checks.length,
        where: "plateau",
        ...(!placed
          ? {
              prompt: "Pose une batterie, un interrupteur et une lampe.",
              detail: "Clique sur un élément au-dessus du plateau, ou fais-le glisser dessus.",
            }
          : !checks[3].ok
            ? {
                prompt: "Relie les éléments : tire un fil d'une borne jaune à l'autre.",
                detail: "Le courant doit partir du +, traverser l'interrupteur et la lampe, puis revenir au −. Pour le retour, tu peux utiliser une masse.",
              }
            : {
                prompt: "Place l'interrupteur sur le trajet du courant pour pouvoir éteindre la lampe.",
                detail: "La lampe reste allumée même quand l'interrupteur est ouvert. Clique sur un fil pour le sélectionner, puis supprime-le.",
              }),
      };

  return (
    <ExerciseShell
      ex={ex}
      consigne={consigne}
      boardTop={<Palette boardId={BOARD} />}
      board={<Board boardId={BOARD} preset={EMPTY_CIRCUIT} editable />}
      planTitle="Schéma de principe"
      plan={<LoopSchematic />}
      activity={
        <div className="space-y-4 text-base">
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
            <div className="callout-success">
              <p className="mb-1 flex items-center gap-2 text-lg font-bold">
                Ce qu'il faut retenir
              </p>
              <p>
                Le courant part du <strong>+</strong>, traverse la <strong>lampe</strong> et revient au{" "}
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
