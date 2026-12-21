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
  A: "Exact : l'interrupteur est entre le + et la lampe. Ouvert, il coupe l'alimentation : 0 V aux deux bornes de la lampe.",
  B: "Exact : la lampe est alimentée en permanence, l'interrupteur coupe le retour masse. Ouvert : 12 V aux deux bornes de la lampe.",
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
      board={<Board boardId="ex2" preset={PLUS_MASSE_CIRCUIT} multimeter />}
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
            Interrupteurs <strong>ouverts</strong>, prends le multimètre : pointe noire <strong>à la masse</strong>, pointe rouge sur
            chaque borne de la lampe. L'interrupteur est-il côté <strong>+</strong> ou côté <strong>masse</strong> de la lampe ?
          </p>
          <ol className="list-decimal space-y-1 pl-6 text-base text-slate-600">
            <li>Clique sur « Noire à la masse ».</li>
            <li>Clique sur une borne jaune de la lampe A, puis de la lampe B : lis l'afficheur.</li>
            <li>Ferme un interrupteur et mesure à nouveau pour comparer.</li>
          </ol>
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
                      {ok ? EXPLAIN[m] : "Non. Interrupteur ouvert, mesure la tension entre une borne de la lampe et la masse : 0 V ou 12 V ?"}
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
                Au multimètre, commande ouverte : 0 V aux bornes du consommateur → commande au + ; 12 V → commande à la masse.
                Un consommateur commandé à la masse est donc « sous tension » même éteint.
              </span>
            </div>
          )}
        </div>
      }
    />
  );
}
