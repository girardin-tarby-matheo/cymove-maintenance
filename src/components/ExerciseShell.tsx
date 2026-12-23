import { useContext, type ReactNode } from "react";
import { HardHat, UserRound } from "lucide-react";
import { levelName, type ExerciseMeta } from "../lib/exercises";
import { useBoards } from "../store/boardStore";
import { mention, ratio } from "../lib/score";
import { ErrorReport, Mention } from "./Score";
import Consigne, { NextLevel, RetryContext, ZoneBadge, ZoneProvider, type ConsigneData, type Zone } from "./Consigne";

type Props = {
  ex: ExerciseMeta;
  /** Ce que l'élève doit faire maintenant (bandeau commun à tous les niveaux). */
  consigne: ConsigneData;
  /** Contenu libre, à la place du plateau, du schéma et de l'activité. */
  children?: ReactNode;
  board?: ReactNode;
  boardTop?: ReactNode;
  plan?: ReactNode;
  planTitle?: string;
  activity?: ReactNode;
  /** Met le schéma en grand à la place du plateau (exercices de lecture). */
  schemaFirst?: boolean;
  /** Place l'activité (réponses) avant le schéma. */
  answersFirst?: boolean;
  /** Appareil affiché à gauche du plateau (multimètre). */
  tool?: ReactNode;
  boardBottom?: ReactNode;
};

const SPEAKER = {
  cliente: { label: "La cliente", Icon: UserRound },
  client: { label: "Le client", Icon: UserRound },
  chef: { label: "Ton chef d'atelier", Icon: HardHat },
};

export default function ExerciseShell({
  ex,
  consigne,
  children,
  board,
  boardTop,
  boardBottom,
  plan,
  planTitle,
  activity,
  tool,
  schemaFirst = false,
  answersFirst = false,
}: Props) {
  const done = useBoards((s) => s.done[ex.id]);
  const best = useBoards((s) => s.results[ex.id]);
  const retry = useContext(RetryContext);
  /** Résultat de la partie en cours si elle est finie, sinon le meilleur enregistré. */
  const now = consigne.done ? consigne.ratings : undefined;
  const shown = now ?? best;
  const speaker = SPEAKER[ex.qui];
  /** Contour de la zone où il faut agir. */
  const ring = (z: Zone) => (!consigne.done && consigne.where === z ? "outline-4 outline-sky-500" : "");
  const planCard = (cls: string) => (
    <section className={`card overflow-hidden ${ring("schema")} ${cls}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2">
        <h2 className="text-lg font-bold text-slate-800">{planTitle}</h2>
        <ZoneBadge zone="schema" />
      </div>
      <div className="p-3">{plan}</div>
    </section>
  );
  return (
    <div className="mx-auto max-w-[1800px] px-6 pb-10 pt-2 lg:px-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold md:text-4xl">
          <span className="text-teal">{levelName(ex)}.</span> {ex.title}
        </h1>
        <section className="card mt-4 max-w-5xl">
          <h2 className="border-b border-line px-5 py-2 text-lg font-bold">Situation professionnelle</h2>
          {/* La demande, comme un message reçu à l'atelier. */}
          <figure className="flex items-start gap-3 px-5 pb-2 pt-4">
            <div className="mt-7 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-100 text-teal">
              <speaker.Icon className="h-6 w-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <figcaption className="text-base font-semibold">{speaker.label}</figcaption>
              <blockquote className="mt-1 rounded-[20px] rounded-tl-[4px] bg-teal px-5 py-3 text-xl font-semibold leading-snug text-white">
                {ex.demande}
              </blockquote>
            </div>
          </figure>
          <dl className="divide-y divide-line px-5 text-lg [&>div]:grid [&>div]:gap-x-6 [&>div]:py-3 md:[&>div]:grid-cols-[7rem_minmax(0,1fr)] [&_dt]:text-base [&_dt]:leading-7 [&_dt]:font-semibold">
            <div>
              <dt>À savoir</dt>
              <dd className="max-w-[75ch] leading-snug">{ex.situation}</dd>
            </div>
            <div>
              <dt>Ta mission</dt>
              <dd className="font-semibold text-navy">{ex.objectif}</dd>
            </div>
          </dl>
        </section>
      </div>

      <ZoneProvider value={consigne.done ? undefined : consigne.where}>
        {/* Toujours visible pendant qu'on travaille sur le plateau ou le schéma. */}
        <div className="z-20 mb-4 md:sticky md:top-2">
          <Consigne data={consigne} ex={ex} />
        </div>

        {children ? (
          children
        ) : tool ? (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
              {tool}
              <section className={`card flex h-[62vh] min-h-[495px] flex-col overflow-hidden ${ring("plateau")}`}>
                <div className="min-h-0 flex-1">{board}</div>
                {boardBottom}
              </section>
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <section className="card p-4">{activity}</section>
              {planCard("")}
            </div>
          </div>
        ) : schemaFirst ? (
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-4">
              {planCard("")}
              <section className="card p-4">{activity}</section>
            </div>
            <section className="card flex h-[55vh] min-h-[380px] flex-col overflow-hidden">{board}</section>
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <section className={`card flex h-[72vh] min-h-[520px] flex-col overflow-hidden xl:self-start ${ring("plateau")}`}>
              {boardTop}
              <div className="min-h-0 flex-1">{board}</div>
            </section>
            <div className="flex flex-col gap-4">
              {answersFirst && <section className={`card p-4 ${ring("reponses")}`}>{activity}</section>}
              {planCard("")}
              {!answersFirst && <section className="card p-4">{activity}</section>}
            </div>
          </div>
        )}
      </ZoneProvider>

      {(done || consigne.done) && (
        <section className="card mt-6 space-y-5 px-6 py-6 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 flex-1 basis-80">
              <h2 className="flex flex-wrap items-center gap-3 text-2xl font-bold">
                {levelName(ex)} réussi {shown && <Mention ratings={shown} />}
              </h2>
              {shown && (
                <p className="mt-2">
                  {mention(shown).advice}{" "}
                  {now && best && ratio(best) > ratio(now) && (
                    <>
                      Ton meilleur résultat reste : <strong>{mention(best).label}</strong>.
                    </>
                  )}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn" onClick={retry}>
                Refaire le niveau
              </button>
              <NextLevel ex={ex} />
            </div>
          </div>
          {/* Le nom des étapes donnerait les réponses avant de refaire : seulement à la fin d'une partie. */}
          {shown && <ErrorReport ratings={shown} names={now && consigne.stepNames} />}
        </section>
      )}
    </div>
  );
}
