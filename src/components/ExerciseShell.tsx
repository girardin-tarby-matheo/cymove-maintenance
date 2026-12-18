import type { ReactNode } from "react";
import { Briefcase, Target, CheckCircle2 } from "lucide-react";
import type { ExerciseMeta } from "../lib/exercises";
import { useBoards } from "../store/boardStore";

type Props = {
  ex: ExerciseMeta;
  board: ReactNode;
  boardTop?: ReactNode;
  plan: ReactNode;
  planTitle: string;
  activity: ReactNode;
};

export default function ExerciseShell({ ex, board, boardTop, plan, planTitle, activity }: Props) {
  const done = useBoards((s) => s.done[ex.id]);
  return (
    <div className="mx-auto max-w-[1800px] px-4 py-4">
      <div className="mb-4 grid gap-3 md:grid-cols-[auto_1fr_1fr]">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-sky-600 px-3 py-2 text-lg font-bold text-white">Niveau {ex.niveau}</span>
          <h1 className="text-2xl font-bold text-slate-900">{ex.title}</h1>
          {done && <CheckCircle2 className="h-7 w-7 text-green-600" aria-label="Exercice réussi" />}
        </div>
        <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-base text-amber-900">
          <Briefcase className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <strong>Situation professionnelle. </strong>
            {ex.situation}
          </p>
        </div>
        <div className="flex gap-2 rounded-xl bg-sky-50 p-3 text-base text-sky-900">
          <Target className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <strong>Objectif. </strong>
            {ex.objectif}
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="card flex h-[78vh] min-h-[520px] flex-col overflow-hidden xl:sticky xl:top-4 xl:self-start">
          <h2 className="border-b border-slate-200 px-4 py-2 text-lg font-bold text-slate-800">Plateau de câblage</h2>
          {boardTop}
          <div className="min-h-0 flex-1">{board}</div>
        </section>
        <div className="flex flex-col gap-4">
          <section className="card overflow-hidden">
            <h2 className="border-b border-slate-200 px-4 py-2 text-lg font-bold text-slate-800">{planTitle}</h2>
            <div className="p-3">{plan}</div>
          </section>
          <section className="card p-4">{activity}</section>
        </div>
      </div>
    </div>
  );
}
