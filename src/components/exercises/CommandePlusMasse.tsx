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
  A: "Oui ! L'interrupteur est avant la lampe, côté + : il coupe le +.",
  B: "Oui ! L'interrupteur est après la lampe, côté masse : il coupe la masse.",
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
      board={<Board boardId="ex2" preset={PLUS_MASSE_CIRCUIT} voltmeter />}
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
            Clique sur les interrupteurs. Regarde : l'interrupteur est-il <strong>avant</strong> ou <strong>après</strong> la lampe ?
          </p>
          <div className="space-y-3">
            {(["A", "B"] as const).map((m) => {
              const ok = answers[m] === EXPECTED[m];
              return (
                <div key={m} className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 text-lg font-semibold">Montage {m} : commandé…</p>
                  <div className="flex flex-wrap gap-2">
                    {(["plus", "masse"] as const).map((a) => (
                      <button key={a} className={`btn ${answers[m] === a ? "btn-on" : ""}`} onClick={() => choose(m, a)}>
                        {a === "plus" ? "par le +" : "par la masse"}
                      </button>
                    ))}
                  </div>
                  {checked && answers[m] && (
                    <p className={`mt-2 flex gap-2 ${ok ? "text-green-700" : "text-red-700"}`}>
                      {ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                      {ok ? EXPLAIN[m] : "Non. Regarde où est l'interrupteur par rapport à la lampe."}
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
              <strong>À retenir :</strong> interrupteur <strong>avant</strong> la lampe = commande par le +. Interrupteur{" "}
              <strong>après</strong> la lampe = commande par la masse.
              <span className="mt-1 block text-green-800">
                Astuce de pro : bouton « Tensions », interrupteur ouvert. Lampe à 0 V → commande par le +. Lampe à 12 V → commande
                par la masse.
              </span>
            </div>
          )}
        </div>
      }
    />
  );
}
