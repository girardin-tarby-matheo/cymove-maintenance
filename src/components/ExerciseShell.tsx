import { useState, type ReactNode } from "react";
import { Briefcase, CheckCircle2, ChevronDown, ChevronUp, HardHat, Target, UserRound } from "lucide-react";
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

const SPEAKER = {
  cliente: { label: "La cliente", Icon: UserRound },
  client: { label: "Le client", Icon: UserRound },
  chef: { label: "Ton chef d'atelier", Icon: HardHat },
};

export default function ExerciseShell({ ex, board, boardTop, plan, planTitle, activity, schemaFirst = false }: Props) {
  const done = useBoards((s) => s.done[ex.id]);
  // Toujours affichée à l'arrivée sur un exercice.
  const [showSituation, setShowSituation] = useState(true);
  const speaker = SPEAKER[ex.qui];
  return (
    <div className="mx-auto max-w-[1800px] px-6 pb-10 pt-2 lg:px-8">
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="pill">Niveau {ex.niveau}</span>
          <h1 className="font-display text-3xl font-semibold">{ex.title}</h1>
          {done && <CheckCircle2 className="h-7 w-7 text-green-600" aria-label="Exercice réussi" />}
        </div>
        {showSituation ? (
          <section className="mt-4 max-w-5xl overflow-hidden rounded-2xl border border-sky-100 bg-white/85 shadow-sm">
            <div className="flex items-center gap-2 border-b border-sky-100 bg-sky-50/80 px-5 py-2.5">
              <Briefcase className="h-5 w-5 text-sky-700" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-sky-800">Situation professionnelle</h2>
              <button
                className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-sky-700"
                onClick={() => setShowSituation(false)}
              >
                Masquer <ChevronUp className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-start">
              <figure className="flex gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                  <speaker.Icon className="h-6 w-6" />
                </div>
                <div>
                  <figcaption className="text-sm font-semibold text-slate-500">{speaker.label}</figcaption>
                  <blockquote className="mt-1 rounded-2xl rounded-tl-sm bg-sky-600 px-4 py-3 text-lg font-medium text-white shadow-sm">
                    « {ex.demande} »
                  </blockquote>
                </div>
              </figure>
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Ce qu'il faut savoir</p>
                <p className="mt-1 text-base leading-relaxed">{ex.situation}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-amber-100 bg-amber-50 px-5 py-3">
              <Target className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p className="text-lg">
                <span className="font-semibold text-amber-800">Ta mission : </span>
                <span className="font-semibold text-navy">{ex.objectif}</span>
              </p>
            </div>
          </section>
        ) : (
          <p className="mt-3 text-lg">
            <span className="font-semibold text-sky-700">{ex.objectif}</span>{" "}
            <button
              className="ml-1 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-sky-700"
              onClick={() => setShowSituation(true)}
            >
              <Briefcase className="h-4 w-4" /> Situation pro
              <ChevronDown className="h-4 w-4" />
            </button>
          </p>
        )}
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
