import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { WIRE_COLORS } from "../../lib/parts";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import type { Circuit, Fault } from "../../lib/types";
import { rate, type Rating } from "../../lib/score";
import { useBoards } from "../../store/boardStore";
import Board, { formatVolts, pointName, type Measure } from "../Board";
import type { ConsigneData } from "../Consigne";
import Multimeter, { useMeter } from "../Multimeter";
import ExerciseShell from "../ExerciseShell";
import AntifogSchematic from "../schematics/AntifogSchematic";

const ex = EXERCISES.find((e) => e.id === "diagnostic-panne")!;
const BOARD_ID = "ex5";

type Case = {
  /** Élément (pièce ou fil) en panne et type de panne. */
  target: string;
  fault: Fault;
  symptom: string;
  /** Sélections acceptées comme bonne réponse. */
  accept: string[];
  hint: string;
  explain: string;
};

const NO_LIGHT = "Les projecteurs antibrouillard ne s'allument pas.";

const CASES: Case[] = [
  {
    target: "b1016",
    fault: "open",
    symptom: NO_LIGHT,
    accept: ["b1016"],
    hint: "Pointe noire à la masse : mesure à l'entrée (+BAT) puis à la sortie (S39) du boîtier fusibles.",
    explain:
      "Fusible F39 coupé : 12 V sur +BAT mais 0 V sur S39. Avant de remplacer le fusible, cherche pourquoi il a fondu (court-circuit, consommateur en défaut).",
  },
  {
    target: "w9pgr",
    fault: "open",
    symptom: NO_LIGHT,
    accept: ["w9pgr"],
    hint: "Compare la tension en S39 (sortie du fusible) et à l'entrée de l'épissure E9P-1.",
    explain:
      "Fil 9P GR coupé : 12 V en S39 mais 0 V à l'entrée de l'épissure E9P-1. La coupure est entre les deux : on répare le fil (manchon) ou on le remplace.",
  },
  {
    target: "e173",
    fault: "open",
    symptom: NO_LIGHT,
    accept: ["e173"],
    hint: "Mesure sur la voie 1 puis sur la voie 3 de l'élément 173, pointe noire à la masse.",
    explain:
      "Projecteurs (élément 173) en défaut : 12 V sur la voie 1, 0 V sur la voie 3. Le courant arrive mais ne traverse pas : on contrôle et on remplace les ampoules.",
  },
  {
    target: "wmg2",
    fault: "resistive",
    symptom: "Les projecteurs antibrouillard éclairent faiblement.",
    accept: ["wmg2", "mg"],
    hint: "Une lampe qui éclaire faiblement : mesure côté masse. Entre la voie 3 et la masse, tu devrais trouver presque 0 V.",
    explain:
      "Mauvaise masse MG : environ 4 V côté masse au lieu de 0 V. Cette chute de tension vient d'un mauvais contact (cosse desserrée ou oxydée) : on nettoie et on resserre la masse MG.",
  },
  {
    target: "e9p",
    fault: "open",
    symptom: NO_LIGHT,
    accept: ["e9p"],
    hint: "Mesure de chaque côté de l'épissure E9P-1 : côté fil gris (GR), puis côté fil blanc (BA).",
    explain: "Épissure E9P-1 défectueuse : 12 V côté fil GR, 0 V côté fil BA. On refait l'épissure.",
  },
];

/** Entraînement au multimètre, sur le circuit en bon état : un geste par étape. */
const TUTO = [
  {
    text: "Pose la pointe noire : clique sur « Noire à la masse ».",
    detail: "La pointe noire (COM) reste à la masse pendant toutes les mesures.",
    short: "Pointe noire à la masse",
    red: null,
    learn: "La pointe noire est en place. C'est ta référence : 0 V.",
  },
  {
    text: "Pose la pointe rouge sur +BAT, l'entrée du boîtier 1016.",
    detail: "Clique sur la borne qui clignote en jaune.",
    short: "Pointe rouge sur +BAT",
    red: "b1016:in",
    learn: "Environ 12 V : c'est le + fourni par la batterie.",
  },
  {
    text: "Déplace la pointe rouge sur la voie 1 des projecteurs (élément 173).",
    detail: "Clique sur la borne qui clignote en jaune.",
    short: "Pointe rouge sur la voie 1",
    red: "e173:v1",
    learn: "Environ 12 V : le + arrive bien jusqu'aux projecteurs.",
  },
  {
    text: "Déplace la pointe rouge sur la voie 3 des projecteurs.",
    detail: "Clique sur la borne qui clignote en jaune.",
    short: "Pointe rouge sur la voie 3",
    red: "e173:v3",
    learn: "Presque 0 V : après les projecteurs, on est côté masse.",
  },
];

function circuitFor(c: Case): Circuit {
  return {
    ...ANTIFOG_CIRCUIT,
    parts: ANTIFOG_CIRCUIT.parts.map((p) => (p.id === c.target ? { ...p, fault: c.fault } : p)),
    wires: ANTIFOG_CIRCUIT.wires.map((w) => (w.id === c.target ? { ...w, fault: c.fault } : w)),
  };
}

function itemName(id: string) {
  const part = ANTIFOG_CIRCUIT.parts.find((p) => p.id === id);
  if (part) return part.id === "b1016" ? "Fusible F39 (boîtier 1016)" : part.label ?? id;
  const w = ANTIFOG_CIRCUIT.wires.find((x) => x.id === id);
  if (!w) return id;
  return w.code ? `Fil ${w.code} ${WIRE_COLORS[w.color].code}` : "Fil de masse batterie";
}

/** Nom des étapes notées, pour le bilan des erreurs. */
const STEP_NAMES = CASES.map((c) => itemName(c.target));

export default function DiagnosticPanne() {
  /** -1 : entraînement ; 0 à 4 : pannes ; 5 : bilan. */
  const [idx, setIdx] = useState(-1);
  const [ratings, setRatings] = useState<Rating[]>([]);
  return (
    <Stage
      key={idx}
      idx={idx}
      ratings={ratings}
      onSolved={(errors) => {
        const r = [...ratings, rate(errors)];
        setRatings(r);
        if (r.length === CASES.length) useBoards.getState().finish(ex.id, r);
      }}
      onNext={() => setIdx(idx + 1)}
    />
  );
}

type StageProps = { idx: number; ratings: Rating[]; onSolved: (errors: number) => void; onNext: () => void };

function Stage({ idx, ratings, onSolved, onNext }: StageProps) {
  const tuto = idx < 0;
  const finished = idx >= CASES.length;
  const c = CASES[Math.max(0, Math.min(idx, CASES.length - 1))];
  const circuit = useMemo(() => (tuto || finished ? ANTIFOG_CIRCUIT : circuitFor(c)), [idx]);
  // Après l'entraînement, la pointe noire est déjà à la masse.
  const meter = useMeter(circuit, tuto ? {} : { black: "GND" });
  const [selected, setSelected] = useState<string | null>(null);
  const [measures, setMeasures] = useState<Measure[]>([]);
  const [errors, setErrors] = useState(0);
  const [solved, setSolved] = useState(false);
  const [needMeasure, setNeedMeasure] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => useBoards.getState().resetBoard(BOARD_ID, circuit), []);

  const { red, black } = meter.probes;
  useEffect(() => {
    if (tuto) {
      const t = TUTO[step];
      if (t && black === "GND" && (t.red === null || t.red === red)) setStep(step + 1);
    }
    if (red && black && meter.reading !== undefined) {
      const m = { red, black, value: meter.reading };
      setNeedMeasure(false);
      setMeasures((list) => [m, ...list.filter((x) => !(x.red === red && x.black === black))].slice(0, 6));
    }
  }, [red, black, step]);

  const validate = () => {
    if (!selected || solved) return;
    if (measures.length === 0) return setNeedMeasure(true);
    if (c.accept.includes(selected)) {
      setSolved(true);
      setWrong(null);
      onSolved(errors);
    } else {
      setErrors((e) => e + 1);
      setWrong(selected);
    }
  };

  const tutoOver = tuto && step >= TUTO.length;
  const t = TUTO[Math.min(step, TUTO.length - 1)];

  let consigne: ConsigneData;
  if (finished) {
    consigne = { label: "", done: true, ratings, stepNames: STEP_NAMES, total: CASES.length, prompt: "Bravo, tu as trouvé toutes les pannes !" };
  } else if (tutoOver) {
    consigne = {
      label: "Entraînement terminé",
      progress: 1,
      prompt: "Tu sais mesurer une tension. À toi de trouver les pannes !",
      feedback: { kind: "ok", text: TUTO[TUTO.length - 1].learn },
      actions: (
        <button className="btn" onClick={onNext}>
          Commencer le diagnostic
        </button>
      ),
    };
  } else if (tuto) {
    consigne = {
      label: `Entraînement, étape ${step + 1} / ${TUTO.length}`,
      progress: step / TUTO.length,
      where: t.red === null || black !== "GND" ? "multimetre" : "plateau",
      prompt: black !== "GND" && step > 0 ? TUTO[0].text : t.text,
      detail: t.detail,
      feedback: step > 0 ? { kind: "ok", text: TUTO[step - 1].learn } : null,
      actions: (
        <button className="text-sm font-semibold border-b border-current text-white" onClick={onNext}>
          Passer l'entraînement
        </button>
      ),
    };
  } else {
    consigne = {
      label: `Panne ${idx + 1} / ${CASES.length}`,
      ratings,
      total: CASES.length,
      where: solved ? undefined : "plateau",
      prompt: solved
        ? "Bien vu, tu as trouvé la panne !"
        : measures.length === 0
          ? "Mesure : clique sur une borne jaune pour y poser la pointe rouge."
          : selected
            ? `En panne : ${itemName(selected)} ? Valide ton diagnostic sous le plateau.`
            : "Continue de mesurer, puis clique sur l'élément ou le fil en panne.",
      detail: (
        <>
          <strong>Symptôme :</strong> {c.symptom} Contact mis, commande actionnée.
        </>
      ),
      feedback: solved
        ? { kind: "ok", rating: ratings.at(-1), text: c.explain }
        : needMeasure
          ? { kind: "hint", text: "Fais au moins une mesure avant de conclure : un diagnostic se justifie par une mesure." }
          : wrong
            ? {
                kind: errors >= 2 ? "hint" : "bad",
                text: `Non, ${itemName(wrong)} est en bon état. ${errors >= 2 ? c.hint : "Continue tes mesures."}`,
              }
            : null,
      actions: solved && (
        <button className="btn" onClick={onNext}>
          {idx === CASES.length - 1 ? "Voir le bilan" : "Panne suivante"}
        </button>
      ),
    };
  }

  return (
    <ExerciseShell
      ex={ex}
      consigne={consigne}
      tool={<Multimeter meter={meter} circuit={circuit} pulseGround={tuto && !tutoOver && black !== "GND"} />}
      board={
        <Board
          boardId={BOARD_ID}
          preset={circuit}
          locked
          meter={meter}
          targetTerm={tuto && !tutoOver && black === "GND" ? (t.red ?? undefined) : undefined}
          onSelect={(s) => {
            setSelected(s.id);
            setWrong(null);
          }}
        />
      }
      boardBottom={
        !tuto &&
        !finished && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
            <p>
              Élément en panne : <strong className="text-navy">{selected ? itemName(selected) : "pas encore choisi"}</strong>
            </p>
            <button className="btn-primary" onClick={validate} disabled={!selected || solved}>
              Valider le diagnostic
            </button>
          </div>
        )
      }
      planTitle="Schéma constructeur (X44 07)"
      plan={<AntifogSchematic />}
      activity={
        tuto ? (
          <div className="space-y-3 text-base">
            <h2 className="text-lg font-bold">Ton entraînement</h2>
            <p>Les projecteurs sont allumés : le circuit est en bon état.</p>
            <ol className="space-y-2">
              {TUTO.map((s, i) => (
                <li key={s.short} className="flex gap-2">
                  {i < step ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <p className={i === step ? "font-bold text-navy" : ""}>{s.short}</p>
                    {i < step && <p className="text-green-800">{s.learn}</p>}
                  </div>
                </li>
              ))}
            </ol>
            {tutoOver && (
              <p className="callout-success">
                <strong>À retenir :</strong> sur un circuit en bon état, on trouve environ 12 V avant le consommateur et presque 0 V après
                (quelques dixièmes de volt de chute dans les fils, c'est normal). Pendant le diagnostic, une valeur différente de celle
                attendue te montre où chercher.
              </p>
            )}
          </div>
        ) : finished ? (
          <div className="callout-success space-y-3">
            <p>
              <strong>À retenir :</strong> on mesure de proche en proche, du + vers la masse. 12 V avant un élément et 0 V après :
              l'élément est coupé. Une tension côté masse (au lieu de 0 V) : mauvaise masse.
            </p>
          </div>
        ) : (
          <div className="text-base">
            <h2 className="mb-2 text-lg font-bold">Tes mesures</h2>
            {measures.length === 0 ? (
              <p>Tes mesures s'ajoutent ici pour que tu puisses les comparer.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {measures.map((m) => (
                  <li key={`${m.red}|${m.black}`} className="flex items-center justify-between gap-3 py-1.5">
                    <span>
                      <span className="font-semibold text-red-700">{pointName(circuit, m.red)}</span>
                      <span className="text-slate-500"> → </span>
                      <span className="font-semibold text-slate-800">{pointName(circuit, m.black)}</span>
                    </span>
                    <span className="shrink-0 font-mono font-bold tabular-nums">{formatVolts(m.value)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      }
    />
  );
}
