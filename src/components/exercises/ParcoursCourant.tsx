import { useEffect, useState } from "react";
import { EXERCISES } from "../../lib/exercises";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import { rate, type Rating } from "../../lib/score";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import type { ConsigneData } from "../Consigne";
import ExerciseShell from "../ExerciseShell";
import AntifogSchematic from "../schematics/AntifogSchematic";

const ex = EXERCISES.find((e) => e.id === "parcours-courant")!;

type Info = { k: string; v: string };
type Step = { label: string; accept: string[]; show: string[]; info: Info[] };

/** Parcours attendu, du + batterie vers la masse (consigne imposée). */
const STEPS: Step[] = [
  {
    label: "Élément 1016 / Fusible F39 / 15 A",
    accept: ["fuse-F39", "el-1016"],
    show: ["fuse-F39", "el-1016"],
    info: [{ k: "Élément", v: "1016" }, { k: "Fusible", v: "F39 · 15 A" }],
  },
  {
    label: "Connecteur NO voie S39",
    accept: ["conn-1016", "voie-S39"],
    show: ["conn-1016", "voie-S39"],
    info: [{ k: "Connecteur", v: "NO (noir)" }, { k: "Voie", v: "S39" }],
  },
  { label: "Fil 9P GR", accept: ["wire-9P-GR", "rep-9P-GR"], show: ["wire-9P-GR", "rep-9P-GR"], info: [{ k: "Fil", v: "9P" }, { k: "Couleur", v: "GR (gris)" }] },
  { label: "Épissure E9P-1", accept: ["splice-E9P-1"], show: ["splice-E9P-1"], info: [{ k: "Épissure", v: "E9P-1" }] },
  { label: "Fil 9P BA", accept: ["wire-9P-BA", "rep-9P-BA"], show: ["wire-9P-BA", "rep-9P-BA"], info: [{ k: "Fil", v: "9P" }, { k: "Couleur", v: "BA (blanc)" }] },
  {
    label: "Connecteur NO voie 1",
    accept: ["voie-1", "conn-173"],
    show: ["voie-1"],
    info: [{ k: "Connecteur", v: "NO (noir)" }, { k: "Voie", v: "1" }],
  },
  {
    label: "Élément 173",
    accept: ["lamps-173", "el-173"],
    show: ["lamps-173", "el-173"],
    info: [{ k: "Élément", v: "173" }, { k: "Rôle", v: "consommateur" }],
  },
  {
    label: "Connecteur NO voie 3",
    accept: ["voie-3", "conn-173"],
    show: ["voie-3", "conn-173"],
    info: [{ k: "Connecteur", v: "NO (noir)" }, { k: "Voie", v: "3" }],
  },
  { label: "Fil MG NO", accept: ["wire-MG-NO-1", "rep-MG-NO-1"], show: ["wire-MG-NO-1", "rep-MG-NO-1"], info: [{ k: "Fil", v: "MG" }, { k: "Couleur", v: "NO (noir)" }] },
  { label: "Épissure EMG-1", accept: ["splice-EMG-1"], show: ["splice-EMG-1"], info: [{ k: "Épissure", v: "EMG-1" }] },
  { label: "Fil MG NO", accept: ["wire-MG-NO-2", "rep-MG-NO-2"], show: ["wire-MG-NO-2", "rep-MG-NO-2"], info: [{ k: "Fil", v: "MG" }, { k: "Couleur", v: "NO (noir)" }] },
  { label: "Masse MG", accept: ["masse-MG"], show: ["masse-MG"], info: [{ k: "Masse", v: "MG" }] },
];

/** Nom des étapes notées, pour le bilan des erreurs. */
const STEP_NAMES = STEPS.map((s) => s.label);

export default function ParcoursCourant() {
  const [found, setFound] = useState(0);
  const [errors, setErrors] = useState(0);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [bad, setBad] = useState<string[]>([]);
  const [replay, setReplay] = useState<number | null>(null);
  const finished = found >= STEPS.length;

  const pick = (ref: string) => {
    if (finished || replay !== null) return;
    const step = STEPS[found];
    if (step.accept.includes(ref)) {
      const n = found + 1;
      setFound(n);
      setErrors(0);
      setBad([]);
      const r = [...ratings, rate(errors)];
      setRatings(r);
      setMessage({ ok: true, text: step.label });
      if (n >= STEPS.length) useBoards.getState().finish(ex.id, r);
      return;
    }
    const doneBefore = STEPS.slice(0, found).some((s) => s.accept.includes(ref));
    // Recliquer un élément déjà trouvé n'est pas compté comme une erreur.
    if (!doneBefore) setErrors((e) => e + 1);
    setBad([ref]);
    const later = STEPS.slice(found + 1).some((s) => s.accept.includes(ref));
    setMessage({
      ok: false,
      text: doneBefore
        ? "Déjà trouvé. Continue à partir de la dernière étape validée."
        : later
          ? "Il est bien sur le trajet, mais le courant passe d'abord ailleurs."
          : "Cet élément n'est pas sur le trajet du courant.",
    });
  };

  useEffect(() => {
    if (replay === null) return;
    const t = setTimeout(() => setReplay(replay + 1 > STEPS.length ? null : replay + 1), replay === 0 ? 400 : 900);
    return () => clearTimeout(t);
  }, [replay]);

  const shownCount = replay ?? found;
  const good = STEPS.slice(0, shownCount).flatMap((s) => s.show);
  const hint = !finished && errors >= 2 ? STEPS[found].show : [];
  const current = shownCount > 0 ? STEPS[Math.min(shownCount, STEPS.length) - 1].show : [];

  const consigne: ConsigneData = finished
    ? { label: "", done: true, ratings, stepNames: STEP_NAMES, total: STEPS.length, prompt: "Bravo, tu as suivi tout le parcours du courant !" }
    : {
        label: `Étape ${found + 1} / ${STEPS.length}`,
        ratings,
        total: STEPS.length,
        where: "schema",
        prompt:
          found === 0
            ? "Clique sur le premier élément que le courant traverse après le + batterie."
            : "Clique sur l'élément suivant, dans le sens du courant.",
        detail: "Le plateau montre en jaune où tu en es.",
        feedback: message && {
          kind: message.ok ? "ok" : "bad",
          rating: message.ok ? ratings.at(-1) : undefined,
          text: message.text + (!message.ok && errors >= 2 ? " La bonne zone clignote en jaune." : ""),
        },
      };

  return (
    <ExerciseShell
      ex={ex}
      consigne={consigne}
      schemaFirst
      board={<Board boardId="ex4" preset={ANTIFOG_CIRCUIT} highlight={current} />}
      planTitle="Schéma constructeur X44 · page 07 — projecteurs antibrouillard"
      plan={<AntifogSchematic onPick={pick} good={good} bad={bad} highlight={hint} />}
      activity={
        <div className="space-y-4 text-base">
          <h2 className="text-lg font-bold">Le trajet du courant</h2>
          <ol className="space-y-1.5">
            <li className="rounded-2xl bg-red-600 px-3 py-1.5 font-bold text-white">+ Batterie</li>
            {STEPS.map((s, i) =>
              i < found ? (
                <li key={i} className="rounded-2xl border border-green-200 bg-green-50 px-3 py-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="w-6 shrink-0 font-bold text-green-700">{i + 1}.</span>
                    <span className="font-semibold text-slate-800">{s.label}</span>
                  </div>
                  <div className="ml-8 mt-1 flex flex-wrap gap-x-4">
                    {s.info.map((x) => (
                      <span key={x.k} className="text-base">
                        {x.k} : <strong>{x.v}</strong>
                      </span>
                    ))}
                  </div>
                </li>
              ) : i === found ? (
                <li key={i} className="rounded-2xl border border-sky-500 px-3 py-1.5 font-semibold text-teal">
                  <span className="mr-2 font-bold">{i + 1}.</span>À toi : clique sur le schéma…
                </li>
              ) : null,
            )}
            {finished && <li className="rounded-2xl bg-blue-700 px-3 py-1.5 font-bold text-white">− Batterie (masse)</li>}
          </ol>

          {finished && (
            <div className="callout-success space-y-3">
              <p>
                En diagnostic, chacune de ces étapes est un point de mesure : on suit la tension du + jusqu'à la masse pour trouver
                où le circuit est coupé.
              </p>
              <div className="flex flex-wrap gap-2">
                <button className="btn" onClick={() => setReplay(0)} disabled={replay !== null}>
                  Revoir le parcours
                </button>
              </div>
            </div>
          )}

          <details className="tile">
            <summary className="cursor-pointer font-semibold text-slate-600">Consigne complète</summary>
            <p className="mt-1">
              À l'aide du schéma électrique, reconstituez le parcours du courant électrique en partant du + batterie jusqu'au point
              de masse. Pour chaque étape, indiquez : le numéro de l'élément ; la désignation du fusible (si présente) ; la couleur
              et la voie du connecteur ; le numéro et la couleur du fil ; les éventuelles épissures ; le point de masse.
            </p>
          </details>
        </div>
      }
    />
  );
}
