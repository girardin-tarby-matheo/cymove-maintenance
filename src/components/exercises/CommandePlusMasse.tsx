import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { PLUS_MASSE_CIRCUIT } from "../../lib/presets";
import { rate } from "../../lib/score";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import { ZoneBadge, type ConsigneData } from "../Consigne";
import ExerciseShell from "../ExerciseShell";
import { ChainSchematic } from "../schematics/Symbols";

const ex = EXERCISES[1];
type Answer = "plus" | "masse";
const EXPECTED: Record<"A" | "B", Answer> = { A: "plus", B: "masse" };
const EXPLAIN = {
  A: "Exact : l'interrupteur est entre le + et la lampe. Ouvert, il coupe l'alimentation de la lampe.",
  B: "Exact : la lampe est alimentée en permanence, l'interrupteur coupe son retour à la masse.",
};

/** Nom des étapes notées, pour le bilan des erreurs. */
const STEP_NAMES = ["Montage A", "Montage B"];

export default function CommandePlusMasse() {
  const [answers, setAnswers] = useState<Partial<Record<"A" | "B", Answer>>>({});
  const [checked, setChecked] = useState(false);
  const [errors, setErrors] = useState({ A: 0, B: 0 });
  const [toggled, setToggled] = useState<string[]>([]);
  const [planClicked, setPlanClicked] = useState(false);
  const allGood = checked && answers.A === EXPECTED.A && answers.B === EXPECTED.B;

  const choose = (m: "A" | "B", a: Answer) => {
    setAnswers({ ...answers, [m]: a });
    setChecked(false);
  };

  const verify = () => {
    setChecked(true);
    const next = { ...errors };
    for (const m of ["A", "B"] as const) if (answers[m] !== EXPECTED[m]) next[m]++;
    setErrors(next);
    if (answers.A === EXPECTED.A && answers.B === EXPECTED.B) useBoards.getState().finish(ex.id, [rate(next.A), rate(next.B)]);
  };

  const tried = toggled.length;
  const consigne: ConsigneData = allGood
    ? { label: "", done: true, stepNames: STEP_NAMES, ratings: [rate(errors.A), rate(errors.B)], total: 2, prompt: "Bravo, tu sais reconnaître les deux montages !" }
    : tried < 2
      ? {
          label: "Étape 1 / 2",
          progress: tried / 4,
          where: "plateau",
          prompt: "Sur le plateau, clique sur les interrupteurs A et B pour les fermer.",
          detail: "Regarde chaque lampe s'allumer. Le schéma sert seulement à lire : il n'est pas cliquable.",
          feedback: planClicked
            ? { kind: "hint", text: "Ici, tu es sur le schéma. Clique sur les interrupteurs du plateau." }
            : null,
        }
      : {
          label: "Étape 2 / 2",
          progress: 0.5,
          where: "reponses",
          prompt: "Pour chaque montage, choisis « au + » ou « à la masse », puis vérifie.",
          detail: "Interrupteur entre le + et la lampe : au +. Interrupteur entre la lampe et la masse : à la masse.",
          feedback: checked ? { kind: "bad", text: "Pas encore : corrige la réponse marquée en rouge, puis vérifie à nouveau." } : null,
        };

  return (
    <ExerciseShell
      ex={ex}
      consigne={consigne}
      answersFirst
      board={
        <Board
          boardId="ex2"
          preset={PLUS_MASSE_CIRCUIT}
          onSelect={({ id }) => {
            setPlanClicked(false);
            if (id === "sA" || id === "sB") setToggled((t) => (t.includes(id) ? t : [...t, id]));
          }}
        />
      }
      planTitle="Schémas des deux montages"
      plan={
        <div className="space-y-2" onClick={() => setPlanClicked(true)}>
          <ChainSchematic
            title="Montage A"
            items={[
              { kind: "fuse", label: "Fusible" },
              { kind: "switch", label: "Interrupteur" },
              { kind: "lamp", label: "Lampe" },
            ]}
          />
          <ChainSchematic
            title="Montage B"
            items={[
              { kind: "fuse", label: "Fusible" },
              { kind: "lamp", label: "Lampe" },
              { kind: "switch", label: "Interrupteur" },
            ]}
          />
        </div>
      }
      activity={
        <div className="space-y-4 text-base">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">Tes réponses</h2>
            <ZoneBadge zone="reponses" />
          </div>
          <div className="space-y-3">
            {(["A", "B"] as const).map((m) => {
              const ok = answers[m] === EXPECTED[m];
              return (
                <div key={m} className="tile">
                  <p className="mb-2 text-lg font-semibold">Montage {m} : commande…</p>
                  <div className="flex flex-wrap gap-2">
                    {(["plus", "masse"] as const).map((a) => (
                      <button key={a} className={`btn ${answers[m] === a ? "btn-on" : ""}`} disabled={allGood} onClick={() => choose(m, a)}>
                        {a === "plus" ? "au +" : "à la masse"}
                      </button>
                    ))}
                  </div>
                  {checked && answers[m] && (
                    <p className={`mt-2 flex gap-2 ${ok ? "text-green-700" : "text-red-700"}`}>
                      {ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                      {ok ? EXPLAIN[m] : "Non. Suis le trajet du courant sur le schéma : l'interrupteur vient-il avant ou après la lampe ?"}
                    </p>
                  )}
                </div>
              );
            })}
            <button className="btn-primary" onClick={verify} disabled={!answers.A || !answers.B || checked}>
              Vérifier
            </button>
          </div>
          {allGood && (
            <div className="callout-success">
              <strong>À retenir :</strong> commande entre le + et le consommateur = <strong>commande au +</strong>. Commande entre
              le consommateur et la masse = <strong>commande à la masse</strong>.
              <span className="mt-1 block text-green-800">
                Une lampe commandée à la masse reste reliée au + même éteinte : on le vérifiera au multimètre au niveau 5.
              </span>
            </div>
          )}
        </div>
      }
    />
  );
}
