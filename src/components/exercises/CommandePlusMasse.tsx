import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { EXERCISES } from "../../lib/exercises";
import { PLUS_MASSE_CIRCUIT } from "../../lib/presets";
import { useBoards } from "../../store/boardStore";
import Board from "../Board";
import ExerciseShell from "../ExerciseShell";
import { ChainSchematic } from "../schematics/Symbols";

const ex = EXERCISES[1];
type Answer = "plus" | "masse";
const EXPECTED: Record<"A" | "B", Answer> = { A: "plus", B: "masse" };
const EXPLAIN = {
  A: "Exact : l'interrupteur est entre le + et la lampe. Ouvert, il coupe l'alimentation de la lampe.",
  B: "Exact : la lampe est alimentée en permanence, l'interrupteur coupe son retour à la masse.",
};

export default function CommandePlusMasse() {
  const [answers, setAnswers] = useState<Partial<Record<"A" | "B", Answer>>>({});
  const [checked, setChecked] = useState(false);
  const allGood = checked && answers.A === EXPECTED.A && answers.B === EXPECTED.B;

  const choose = (m: "A" | "B", a: Answer) => {
    setAnswers({ ...answers, [m]: a });
    setChecked(false);
  };

  const verify = () => {
    setChecked(true);
    if (answers.A === EXPECTED.A && answers.B === EXPECTED.B) useBoards.getState().markDone(ex.id);
  };

  return (
    <ExerciseShell
      ex={ex}
      board={<Board boardId="ex2" preset={PLUS_MASSE_CIRCUIT} />}
      planTitle="Schémas des deux montages"
      plan={
        <div className="space-y-2">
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
          <p className="text-lg text-slate-700">
            Actionne les interrupteurs et regarde le schéma : dans chaque montage, l'interrupteur est-il placé côté{" "}
            <strong>+</strong> (entre le fusible et la lampe) ou côté <strong>masse</strong> (entre la lampe et la masse) ?
          </p>
          <div className="space-y-3">
            {(["A", "B"] as const).map((m) => {
              const ok = answers[m] === EXPECTED[m];
              return (
                <div key={m} className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 text-lg font-semibold">Montage {m} : commande…</p>
                  <div className="flex flex-wrap gap-2">
                    {(["plus", "masse"] as const).map((a) => (
                      <button key={a} className={`btn ${answers[m] === a ? "btn-on" : ""}`} onClick={() => choose(m, a)}>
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
            <button className="btn-primary" onClick={verify} disabled={!answers.A || !answers.B}>
              Vérifier
            </button>
          </div>
          {allGood && (
            <div className="rounded-xl bg-green-50 p-4 text-green-900">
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
