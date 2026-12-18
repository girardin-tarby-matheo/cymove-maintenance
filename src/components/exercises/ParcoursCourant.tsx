import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Play, RotateCcw, Shuffle } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import ExerciseShell from "../ExerciseShell";
import AntifogSchematic from "../schematics/AntifogSchematic";

const ex = EXERCISES[3];

type Item = { id: string; label: string; refs: string[] };

/** Ordre attendu, du + batterie vers la masse. */
const ANSWER: Item[] = [
  { id: "i1", label: "Élément 1016 / Fusible F39 / 15 A", refs: ["el-1016", "fuse-F39"] },
  { id: "i2", label: "Connecteur NO voie S39", refs: ["conn-1016", "voie-S39"] },
  { id: "i3", label: "Fil 9P GR", refs: ["wire-9P-GR", "rep-9P-GR"] },
  { id: "i4", label: "Épissure E9P-1", refs: ["splice-E9P-1"] },
  { id: "i5", label: "Fil 9P BA", refs: ["wire-9P-BA", "rep-9P-BA"] },
  { id: "i6", label: "Connecteur NO voie 1", refs: ["conn-173", "voie-1"] },
  { id: "i7", label: "Élément 173", refs: ["el-173", "lamps-173"] },
  { id: "i8", label: "Connecteur NO voie 3", refs: ["conn-173", "voie-3"] },
  { id: "i9", label: "Fil MG NO", refs: ["wire-MG-NO-1", "rep-MG-NO-1"] },
  { id: "i10", label: "Épissure EMG-1", refs: ["splice-EMG-1"] },
  { id: "i11", label: "Fil MG NO", refs: ["wire-MG-NO-2", "rep-MG-NO-2"] },
  { id: "i12", label: "Masse MG", refs: ["masse-MG"] },
];

function shuffle(items: Item[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ParcoursCourant() {
  const [order, setOrder] = useState<Item[]>(() => shuffle(ANSWER));
  const [result, setResult] = useState<boolean[] | null>(null);
  const [focus, setFocus] = useState<string[]>([]);
  const [step, setStep] = useState<number | null>(null);
  const dragIndex = useRef<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    setOrder(next);
    setResult(null);
  };

  const verify = () => {
    // Les deux « Fil MG NO » sont interchangeables : on compare les libellés.
    const r = order.map((it, i) => it.label === ANSWER[i].label);
    setResult(r);
    if (r.every(Boolean)) useBoards.getState().markDone(ex.id);
  };

  const allGood = !!result?.every(Boolean);

  useEffect(() => {
    if (step === null) return;
    if (step >= ANSWER.length) {
      const t = setTimeout(() => setStep(null), 1500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep(step + 1), 1300);
    return () => clearTimeout(t);
  }, [step]);

  const highlight = step !== null && step < ANSWER.length ? ANSWER[step].refs : focus;

  return (
    <ExerciseShell
      ex={ex}
      board={<Board boardId="ex4" preset={ANTIFOG_CIRCUIT} highlight={highlight} />}
      planTitle="Schéma constructeur X44 · page 07 — projecteurs antibrouillard"
      plan={<AntifogSchematic highlight={highlight} />}
      activity={
        <div className="space-y-4 text-base">
          <div className="text-lg text-slate-700">
            <p>
              <strong>Range les étiquettes</strong> dans l'ordre où le courant passe, du + batterie à la masse.
            </p>
            <p className="text-base text-slate-500">Glisse-les ou utilise les flèches. Clique sur une étiquette pour la voir sur le schéma.</p>
            <details className="mt-1 text-base">
              <summary className="cursor-pointer font-semibold text-slate-600">Consigne complète</summary>
              <p className="mt-1">
                Classez les éléments dans l'ordre chronologique de passage du courant. Pour chaque étape, indiquez : le numéro de
                l'élément ; la désignation du fusible (si présente) ; la couleur et la voie du connecteur ; le numéro et la couleur du
                fil ; les éventuelles épissures ; le point de masse. Le cheminement doit être présenté du + batterie vers le −
                batterie (masse).
              </p>
            </details>
          </div>

          <ol className="space-y-1.5">
            <li className="rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white">+ Batterie</li>
            {order.map((it, i) => {
              const state = result ? (result[i] ? "ok" : "ko") : "idle";
              return (
                <li
                  key={it.id}
                  draggable
                  onDragStart={() => (dragIndex.current = i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex.current !== null) move(dragIndex.current, i);
                    dragIndex.current = null;
                  }}
                  onClick={() => setFocus(it.refs)}
                  className={`flex cursor-grab items-center gap-2 rounded-lg border px-2 py-1.5 ${
                    state === "ok"
                      ? "border-green-400 bg-green-50"
                      : state === "ko"
                        ? "border-red-400 bg-red-50"
                        : focus === it.refs
                          ? "border-amber-400 bg-amber-50"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <GripVertical className="h-5 w-5 shrink-0 text-slate-400" />
                  <span className="w-7 shrink-0 text-right font-bold text-slate-500">{i + 1}.</span>
                  <span className="flex-1 font-medium">{it.label}</span>
                  <button className="rounded p-1 hover:bg-slate-200" onClick={(e) => (e.stopPropagation(), move(i, i - 1))} aria-label="Monter">
                    <ArrowUp className="h-5 w-5" />
                  </button>
                  <button className="rounded p-1 hover:bg-slate-200" onClick={(e) => (e.stopPropagation(), move(i, i + 1))} aria-label="Descendre">
                    <ArrowDown className="h-5 w-5" />
                  </button>
                </li>
              );
            })}
            <li className="rounded-lg bg-blue-700 px-3 py-1.5 font-bold text-white">− Batterie (masse)</li>
          </ol>

          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={verify}>
              Vérifier
            </button>
            <button
              className="btn"
              onClick={() => {
                setOrder(shuffle(ANSWER));
                setResult(null);
              }}
            >
              <Shuffle className="h-5 w-5" /> Mélanger
            </button>
            {allGood && (
              <button className="btn" onClick={() => setStep(0)} disabled={step !== null}>
                <Play className="h-5 w-5" /> Voir le parcours
              </button>
            )}
          </div>

          {result && !allGood && (
            <p className="text-red-700">
              {result.filter(Boolean).length} / {ANSWER.length} bien placées. Astuce : sur le schéma, pars du fusible et suis le trait.
            </p>
          )}
          {allGood && (
            <div className="rounded-xl bg-green-50 p-4 text-green-900">
              <strong>Bravo !</strong> Clique sur « Voir le parcours » pour suivre le courant étape par étape. Chaque étape est un
              point de contrôle pour un diagnostic.
            </div>
          )}
          {step !== null && step < ANSWER.length && (
            <p className="flex items-center gap-2 font-semibold text-amber-700">
              <RotateCcw className="h-5 w-5 animate-spin" /> Étape {step + 1} : {ANSWER[step].label}
            </p>
          )}
        </div>
      }
    />
  );
}
