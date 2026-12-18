import { useState, type ReactNode } from "react";
import { Briefcase, CheckCircle2, ChevronDown } from "lucide-react";
import type { ExerciseMeta } from "../lib/exercises";
import { useBoards } from "../store/boardStore";

type Props = {
  ex: ExerciseMeta;
  board: ReactNode;
  boardTop?: ReactNode;
  plan: ReactNode;
  planTitle: string;
  activity: ReactNode;
  /** Met le schéma en grand à la place du plateau (exercices de lecture). */
  schemaFirst?: boolean;
};

export default function ExerciseShell({ ex, board, boardTop, plan, planTitle, activity, schemaFirst = false }: Props) {
  const done = useBoards((s) => s.done[ex.id]);
  const [showSituation, setShowSituation] = useState(false);
  return (
    <div className="mx-auto max-w-[1800px] px-6 pb-10 pt-2 lg:px-8">
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="pill">Niveau {ex.niveau}</span>
          <h1 className="font-display text-3xl font-semibold">{ex.title}</h1>
          {done && <CheckCircle2 className="h-7 w-7 text-green-600" aria-label="Exercice réussi" />}
        </div>
        <p className="mt-3 text-lg">
          <span className="font-semibold text-sky-700">{ex.objectif}</span>{" "}
          <button className="ml-1 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-sky-700" onClick={() => setShowSituation((v) => !v)}>
            <Briefcase className="h-4 w-4" /> Situation pro
            <ChevronDown className={`h-4 w-4 transition ${showSituation ? "rotate-180" : ""}`} />
          </button>
        </p>
        {showSituation && <p className="mt-3 max-w-4xl text-base">{ex.situation}</p>}
      </div>

      {schemaFirst ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          {/* Ordre à l'écran étroit : question, schéma, plateau. */}
          <section className="card p-4 xl:col-start-2 xl:row-start-1">{activity}</section>
          <section className="card self-start overflow-hidden xl:sticky xl:top-4 xl:col-start-1 xl:row-span-2 xl:row-start-1">
            <h2 className="border-b border-slate-200 px-4 py-2 text-lg font-bold text-slate-800">{planTitle}</h2>
            <div className="p-3">{plan}</div>
          </section>
          <section className="card flex h-[55vh] min-h-[380px] flex-col overflow-hidden xl:col-start-2 xl:row-start-2">{board}</section>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section className="card flex h-[78vh] min-h-[520px] flex-col overflow-hidden xl:sticky xl:top-4 xl:self-start">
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
      )}
    </div>
  );
}
