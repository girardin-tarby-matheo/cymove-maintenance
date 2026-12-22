import { useState } from "react";
import { EXERCISES } from "../../lib/exercises";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import { WIRE_COLORS } from "../../lib/parts";
import { rate, type Rating } from "../../lib/score";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import type { ConsigneData } from "../Consigne";
import ExerciseShell from "../ExerciseShell";
import AntifogSchematic from "../schematics/AntifogSchematic";

const ex = EXERCISES.find((e) => e.id === "lecture-schema")!;

type Question = { prompt: string; notion: string; accept: string[]; explain: string };

const QUESTIONS: Question[] = [
  {
    notion: "Protection",
    prompt: "Clique sur la protection du circuit (le fusible).",
    accept: ["fuse-F39"],
    explain: "F39 est un fusible de 15 A. Il protège le circuit : il fond si le courant devient trop fort (court-circuit).",
  },
  {
    notion: "Numéro d'élément",
    prompt: "Clique sur le numéro de l'élément qui contient ce fusible.",
    accept: ["el-1016"],
    explain: "Chaque élément porte un numéro encadré. Le fusible F39 se trouve dans l'élément 1016.",
  },
  {
    notion: "Consommateur",
    prompt: "Clique sur le consommateur (ce qui transforme l'énergie électrique).",
    accept: ["lamps-173"],
    explain: "Le symbole ⊗ représente une lampe. Les lampes de l'élément 173 transforment l'énergie électrique en lumière.",
  },
  {
    notion: "Liaison électrique",
    prompt: "Clique sur une liaison électrique (un fil).",
    accept: ["wire-9P-GR", "wire-9P-BA", "wire-MG-NO-1", "wire-MG-NO-2"],
    explain: "Les traits représentent les fils qui relient les éléments entre eux.",
  },
  {
    notion: "Repère de fil",
    prompt: "Clique sur le repère d'un fil (son numéro et sa couleur).",
    accept: ["rep-9P-GR", "rep-9P-BA", "rep-MG-NO-1", "rep-MG-NO-2"],
    explain: "« 9P — GR » : 9P est le numéro du fil, GR son code couleur (gris). Après l'épissure E9P-1, le même fil 9P continue en BA (blanc).",
  },
  {
    notion: "Connecteur",
    prompt: "Clique sur un connecteur.",
    accept: ["conn-1016", "conn-173"],
    explain: "Le crochet représente le connecteur. « NO » indique sa couleur : noir.",
  },
  {
    notion: "Numéro de voie",
    prompt: "Clique sur le numéro de la voie par laquelle le courant sort de l'élément 1016.",
    accept: ["voie-S39"],
    explain: "S39 est le numéro de la voie (de la borne) du connecteur noir de l'élément 1016.",
  },
  {
    notion: "Numéro de voie",
    prompt: "Clique sur la voie par laquelle le courant entre dans l'élément 173.",
    accept: ["voie-1"],
    explain: "Le fil 9P BA arrive sur la voie 1 du connecteur noir de l'élément 173.",
  },
  {
    notion: "Épissure",
    prompt: "Clique sur une épissure.",
    accept: ["splice-E9P-1", "splice-EMG-1"],
    explain: "Une épissure (rectangle noir) est un point de raccordement de plusieurs fils dans le faisceau.",
  },
  {
    notion: "Masse",
    prompt: "Clique sur le point de masse.",
    accept: ["masse-MG"],
    explain: "Le symbole en « râteau » représente la masse : le retour du courant vers le − batterie, par la carrosserie.",
  },
];

/** Nom des étapes notées, pour le bilan des erreurs. */
const STEP_NAMES = QUESTIONS.map((q) => q.notion);

export default function LectureSchema() {
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [feedback, setFeedback] = useState<{ ref: string; ok: boolean } | null>(null);
  const [boardHighlight, setBoardHighlight] = useState<string[]>([]);
  const [boardHint, setBoardHint] = useState(false);
  const q = QUESTIONS[idx];
  const finished = idx >= QUESTIONS.length;

  const pick = (ref: string) => {
    if (finished || feedback?.ok) return;
    setBoardHint(false);
    const ok = q.accept.includes(ref);
    setFeedback({ ref, ok });
    setBoardHighlight([ref]);
    if (ok) {
      const r = [...ratings, rate(errors)];
      setRatings(r);
      if (r.length === QUESTIONS.length) useBoards.getState().finish(ex.id, r);
    }
    if (!ok) setErrors((e) => e + 1);
  };

  const next = () => {
    setFeedback(null);
    setErrors(0);
    setBoardHighlight([]);
    setIdx(idx + 1);
  };

  const consigne: ConsigneData = finished
    ? { label: "", done: true, ratings, stepNames: STEP_NAMES, total: QUESTIONS.length, prompt: "Bravo, tu sais te repérer sur un schéma constructeur !" }
    : {
        label: `Étape ${idx + 1} / ${QUESTIONS.length}`,
        ratings,
        total: QUESTIONS.length,
        where: "schema",
        prompt: q.prompt,
        detail: `Notion : ${q.notion.toLowerCase()}.`,
        feedback: feedback
          ? {
              kind: feedback.ok ? "ok" : "bad",
              rating: feedback.ok ? ratings.at(-1) : undefined,
              text: feedback.ok
                ? q.explain
                : errors >= 2
                  ? "La bonne zone clignote en jaune sur le schéma. Clique dessus."
                  : "Ce n'est pas cela. Essaie encore !",
            }
          : boardHint
            ? { kind: "hint", text: "Ici, tu es sur le plateau. Clique sur le schéma constructeur." }
            : null,
        actions: feedback?.ok && (
          <button className="btn" onClick={next}>
            Continuer
          </button>
        ),
      };

  return (
    <ExerciseShell
      ex={ex}
      consigne={consigne}
      schemaFirst
      board={
        <Board
          boardId="ex3"
          preset={ANTIFOG_CIRCUIT}
          locked
          highlight={boardHighlight}
          onPick={() => !finished && !feedback?.ok && setBoardHint(true)}
        />
      }
      planTitle="Schéma constructeur X44 · page 07 — projecteurs antibrouillard"
      plan={
        <AntifogSchematic
          onPick={pick}
          good={feedback?.ok ? [feedback.ref] : []}
          bad={feedback && !feedback.ok ? [feedback.ref] : []}
          highlight={feedback && !feedback.ok && errors >= 2 ? q.accept : []}
        />
      }
      activity={
        <div className="space-y-4 text-base">
          {finished && (
            <div className="callout-success space-y-3">
              <p>Tu sais maintenant repérer les principaux éléments d'un schéma constructeur. Au niveau 5, tu vas trouver des pannes au multimètre.</p>
            </div>
          )}
          <details className="tile">
            <summary className="cursor-pointer font-semibold">Codes couleur des fils</summary>
            <div className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-4">
              {Object.values(WIRE_COLORS).map((c) => (
                <span key={c.code} className="flex items-center gap-2">
                  <span className="inline-block h-4 w-4 rounded border border-slate-400" style={{ background: c.hex }} />
                  <strong>{c.code}</strong> {c.name}
                </span>
              ))}
            </div>
          </details>
        </div>
      }
    />
  );
}
