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
  A: "L'interrupteur est placé entre le + et la lampe : il coupe l'alimentation positive. Interrupteur ouvert, les deux bornes de la lampe sont à 0 V.",
  B: "La lampe est reliée en permanence au + ; l'interrupteur est placé entre la lampe et la masse. Interrupteur ouvert, les deux bornes de la lampe sont à 12 V : c'est la masse qui est commandée.",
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
          <div>
            <h3 className="mb-2 text-lg font-bold">Observe</h3>
            <ol className="list-decimal space-y-1 pl-6 text-slate-700">
              <li>Clique sur les interrupteurs A et B pour allumer et éteindre les lampes.</li>
              <li>Active « Tensions » puis ouvre les interrupteurs : quelle tension lis-tu sur les bornes de chaque lampe ?</li>
              <li>Compare la place de l'interrupteur sur les deux schémas.</li>
            </ol>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-bold">Réponds</h3>
            {(["A", "B"] as const).map((m) => {
              const ok = answers[m] === EXPECTED[m];
              return (
                <div key={m} className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 font-semibold">Le montage {m} est commandé…</p>
                  <div className="flex flex-wrap gap-2">
                    {(["plus", "masse"] as const).map((a) => (
                      <button key={a} className={`btn ${answers[m] === a ? "btn-on" : ""}`} onClick={() => choose(m, a)}>
                        {a === "plus" ? "par le + (alimentation positive)" : "par la masse (−)"}
                      </button>
                    ))}
                  </div>
                  {checked && answers[m] && (
                    <p className={`mt-2 flex gap-2 ${ok ? "text-green-700" : "text-red-700"}`}>
                      {ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                      {ok ? EXPLAIN[m] : "Pas tout à fait : regarde où se trouve l'interrupteur par rapport à la lampe."}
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
              <strong>À retenir :</strong> on dit qu'un consommateur est <strong>commandé par le +</strong> quand l'organe de
              commande est placé du côté de l'alimentation, et <strong>commandé par la masse</strong> quand il est placé entre le
              consommateur et la masse. En diagnostic, la mesure de tension aux bornes du consommateur permet de le savoir.
            </div>
          )}
        </div>
      }
    />
  );
}
