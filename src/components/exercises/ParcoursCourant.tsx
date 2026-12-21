import { useEffect, useState } from "react";
import { CheckCircle2, Lightbulb, Play, RotateCcw, XCircle } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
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

export default function ParcoursCourant() {
  const [found, setFound] = useState(0);
  const [errors, setErrors] = useState(0);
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
      setMessage({ ok: true, text: `Étape ${n} : ${step.label}` });
      if (n >= STEPS.length) useBoards.getState().markDone(ex.id);
      return;
    }
    setErrors((e) => e + 1);
    setBad([ref]);
    const doneBefore = STEPS.slice(0, found).some((s) => s.accept.includes(ref));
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

  const restart = () => {
    setFound(0);
    setErrors(0);
    setBad([]);
    setMessage(null);
    setReplay(null);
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

  return (
    <ExerciseShell
      ex={ex}
      schemaFirst
      board={<Board boardId="ex4" preset={ANTIFOG_CIRCUIT} highlight={current} />}
      planTitle="Schéma constructeur X44 · page 07 — projecteurs antibrouillard"
      plan={<AntifogSchematic onPick={pick} good={good} bad={bad} highlight={hint} />}
      activity={
        <div className="space-y-4 text-base">
          <div className="glass space-y-2 p-5">
            <p className="font-display text-xl font-semibold text-white">
              {finished
                ? "Parcours complet, bravo !"
                : found === 0
                  ? "Le courant part du + batterie. Clique sur le premier élément qu'il traverse."
                  : "Clique sur l'élément suivant, dans le sens du courant."}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-white/40">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${(found / STEPS.length) * 100}%` }} />
            </div>
            <p className="text-sm text-white/90">
              {found} / {STEPS.length} étapes
            </p>
          </div>

          {message && !finished && (
            <p className={`flex gap-2 rounded-xl p-3 ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
              {message.ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
              {message.text}
              {!message.ok && errors >= 2 && " La bonne zone clignote en jaune."}
            </p>
          )}

          <ol className="space-y-1.5">
            <li className="rounded-xl bg-red-600 px-3 py-1.5 font-bold text-white">+ Batterie</li>
            {STEPS.map((s, i) =>
              i < found ? (
                <li key={i} className="rounded-xl border border-green-200 bg-green-50 px-3 py-1.5">
                  <div className="flex items-baseline gap-2">
                    <span className="w-6 shrink-0 font-bold text-green-700">{i + 1}.</span>
                    <span className="font-semibold text-slate-800">{s.label}</span>
                  </div>
                  <div className="ml-8 mt-1 flex flex-wrap gap-1.5">
                    {s.info.map((x) => (
                      <span key={x.k} className="rounded-full bg-white px-2 py-0.5 text-sm text-slate-600">
                        {x.k} : <strong>{x.v}</strong>
                      </span>
                    ))}
                  </div>
                </li>
              ) : i === found ? (
                <li key={i} className="rounded-xl border-2 border-dashed border-sky-300 px-3 py-1.5 text-sky-700">
                  <span className="mr-2 font-bold">{i + 1}.</span>À toi : clique sur le schéma…
                </li>
              ) : null,
            )}
            {finished && <li className="rounded-xl bg-blue-700 px-3 py-1.5 font-bold text-white">− Batterie (masse)</li>}
          </ol>

          {finished && (
            <div className="space-y-3 rounded-xl bg-green-50 p-4 text-green-900">
              <p className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 shrink-0" />
                En diagnostic, chacune de ces étapes est un point de mesure : on suit la tension du + jusqu'à la masse pour trouver
                où le circuit est coupé.
              </p>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={() => setReplay(0)} disabled={replay !== null}>
                  <Play className="h-5 w-5" /> Revoir le parcours
                </button>
                <button className="btn" onClick={restart}>
                  <RotateCcw className="h-5 w-5" /> Recommencer
                </button>
              </div>
            </div>
          )}

          <details className="rounded-xl border border-slate-200 p-3">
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
