import { useState } from "react";
import { CheckCircle2, XCircle, RotateCcw, Trophy } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import { WIRE_COLORS } from "../../lib/parts";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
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

export default function LectureSchema() {
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState(0);
  const [score, setScore] = useState(0);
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
    if (ok && errors === 0) setScore((s) => s + 1);
    if (!ok) setErrors((e) => e + 1);
  };

  const next = () => {
    setFeedback(null);
    setErrors(0);
    setBoardHighlight([]);
    const n = idx + 1;
    setIdx(n);
    if (n >= QUESTIONS.length) useBoards.getState().markDone(ex.id);
  };

  const restart = () => {
    setIdx(0);
    setScore(0);
    setErrors(0);
    setFeedback(null);
    setBoardHighlight([]);
  };

  return (
    <ExerciseShell
      ex={ex}
      schemaFirst
      board={
        <Board
          boardId="ex3"
          preset={ANTIFOG_CIRCUIT}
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
          {!finished ? (
            <div className="glass space-y-4 p-5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-sky-100 px-3 py-1 font-semibold text-sky-800">
                  Question {idx + 1} / {QUESTIONS.length} · {q.notion}
                </span>
                <span className="font-semibold text-white/90">Score : {score}</span>
              </div>
              <p className="font-display text-2xl font-semibold text-white">{q.prompt}</p>
              {boardHint && !feedback && (
                <p className="rounded-xl bg-amber-50 p-3 text-amber-900">👉 Clique sur le <strong>schéma constructeur</strong>, pas sur le plateau.</p>
              )}
              {feedback && (
                <div className={`flex gap-2 rounded-xl p-3 ${feedback.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
                  {feedback.ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                  <p>
                    {feedback.ok
                      ? q.explain
                      : errors >= 2
                        ? "La bonne zone clignote en jaune sur le schéma. Clique dessus."
                        : "Ce n'est pas cela. Essaie encore !"}
                  </p>
                </div>
              )}
              {feedback?.ok && (
                <div className="flex items-center gap-3">
                  <button className="btn" onClick={next}>
                    Question suivante
                  </button>
                  <span className="text-white/90">L'élément est aussi mis en évidence sur le plateau.</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl bg-green-50 p-4 text-green-900">
              <p className="flex items-center gap-2 text-xl font-bold">
                <Trophy className="h-6 w-6" /> Terminé : {score} / {QUESTIONS.length} du premier coup
              </p>
              <p>Tu sais maintenant repérer les principaux éléments d'un schéma constructeur. Passe au niveau 5 pour trouver des pannes au multimètre !</p>
              <button className="btn" onClick={restart}>
                <RotateCcw className="h-5 w-5" /> Recommencer
              </button>
            </div>
          )}
          <details className="rounded-xl border border-slate-200 p-3">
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
