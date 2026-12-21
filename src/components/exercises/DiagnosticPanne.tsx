import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw, Trophy, XCircle } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { WIRE_COLORS } from "../../lib/parts";
import { ANTIFOG_CIRCUIT } from "../../lib/presets";
import type { Circuit, Fault } from "../../lib/types";
import { useBoards } from "../../store/boardStore";
import Board, { formatVolts, pointName, type Measure } from "../Board";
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

export default function DiagnosticPanne() {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [measures, setMeasures] = useState<Measure[]>([]);
  const [errors, setErrors] = useState(0);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [needMeasure, setNeedMeasure] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const finished = idx >= CASES.length;
  const c = CASES[Math.min(idx, CASES.length - 1)];

  useEffect(() => {
    useBoards.getState().resetBoard(BOARD_ID, circuitFor(c));
    setSelected(null);
    setMeasures([]);
    setErrors(0);
    setSolved(false);
    setNeedMeasure(false);
    setWrong(null);
  }, [idx]);

  const onMeasure = (m: Measure) =>
    setMeasures((list) => {
      const rest = list.filter((x) => !(x.red === m.red && x.black === m.black));
      return [m, ...rest].slice(0, 6);
    });

  const validate = () => {
    if (!selected || solved) return;
    if (measures.length === 0) return setNeedMeasure(true);
    setNeedMeasure(false);
    if (c.accept.includes(selected)) {
      setSolved(true);
      setWrong(null);
      if (errors === 0) setScore((s) => s + 1);
      if (idx === CASES.length - 1) useBoards.getState().markDone(ex.id);
    } else {
      setErrors((e) => e + 1);
      setWrong(selected);
    }
  };

  const restart = () => {
    setScore(0);
    if (idx === 0) useBoards.getState().resetBoard(BOARD_ID, circuitFor(CASES[0]));
    setIdx(0);
  };

  const circuit = circuitFor(c);

  return (
    <ExerciseShell
      ex={ex}
      board={
        <Board
          key={idx}
          boardId={BOARD_ID}
          preset={circuit}
          multimeter
          onMeasure={onMeasure}
          onSelect={(s) => {
            setSelected(s.id);
            setWrong(null);
          }}
        />
      }
      planTitle="Schéma constructeur (X44 07)"
      plan={<AntifogSchematic />}
      activity={
        finished ? (
          <div className="space-y-3 rounded-xl bg-green-50 p-4 text-green-900">
            <p className="flex items-center gap-2 text-xl font-bold">
              <Trophy className="h-6 w-6" /> Diagnostic terminé : {score} / {CASES.length} pannes trouvées du premier coup
            </p>
            <p>
              <strong>À retenir :</strong> on mesure de proche en proche, du + vers la masse. 12 V avant un élément et 0 V après :
              l'élément est coupé. Une tension côté masse (au lieu de 0 V) : mauvaise masse.
            </p>
            <button className="btn" onClick={restart}>
              <RotateCcw className="h-5 w-5" /> Recommencer
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-base">
            <div>
              <div className="mb-1 flex justify-between text-sm font-semibold text-slate-600">
                <span>
                  Panne {idx + 1} / {CASES.length}
                </span>
                <span>Trouvées du premier coup : {score}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-sky-100">
                <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${(idx / CASES.length) * 100}%` }} />
              </div>
            </div>

            <div className="glass rounded-xl p-4">
              <p className="text-sm font-semibold uppercase tracking-wide text-sky-700">Symptôme client</p>
              <p className="mt-1 text-xl font-semibold text-navy">{c.symptom}</p>
              <p className="mt-1 text-sm text-slate-600">Contact mis, commande des antibrouillards actionnée.</p>
            </div>

            <ol className="list-decimal space-y-1 pl-6 text-slate-700">
              <li>Mesure les tensions avec le multimètre (pointe noire à la masse, pointe rouge de proche en proche).</li>
              <li>Clique sur l'élément ou le fil en défaut, sur le plateau.</li>
              <li>Valide ton diagnostic.</li>
            </ol>

            <div>
              <p className="mb-1 font-semibold text-slate-800">Tes mesures</p>
              {measures.length === 0 ? (
                <p className="text-sm text-slate-500">Aucune mesure pour l'instant.</p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
                  {measures.map((m) => (
                    <li key={`${m.red}|${m.black}`} className="flex items-center justify-between gap-3 px-3 py-1.5">
                      <span>
                        <span className="font-semibold text-red-700">{pointName(circuit, m.red)}</span>
                        <span className="text-slate-400"> → </span>
                        <span className="font-semibold text-slate-800">{pointName(circuit, m.black)}</span>
                      </span>
                      <span className="font-mono font-bold tabular-nums">{formatVolts(m.value)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <p>
                Élément en défaut :{" "}
                <strong className="text-navy">{selected ? itemName(selected) : "clique sur le plateau"}</strong>
              </p>
              {!solved && (
                <button className="btn-primary mt-3" onClick={validate} disabled={!selected}>
                  Valider le diagnostic
                </button>
              )}
              {needMeasure && (
                <p className="mt-2 text-amber-700">Fais au moins une mesure avant de conclure : un diagnostic se justifie par une mesure.</p>
              )}
              {wrong && !solved && (
                <p className="mt-2 flex gap-2 text-red-700">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  Non, {itemName(wrong)} est en bon état. Continue tes mesures.
                </p>
              )}
              {errors >= 2 && !solved && (
                <p className="mt-2 flex gap-2 text-sky-800">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" /> {c.hint}
                </p>
              )}
            </div>

            {solved && (
              <div className="space-y-3 rounded-xl bg-green-50 p-4 text-green-900">
                <p className="flex gap-2 font-semibold">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> {c.explain}
                </p>
                <button className="btn-primary" onClick={() => setIdx((i) => i + 1)}>
                  {idx === CASES.length - 1 ? "Voir le bilan" : "Panne suivante"} <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        )
      }
    />
  );
}
