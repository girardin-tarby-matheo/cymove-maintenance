import { createContext, useContext, type ReactNode } from "react";
import { CheckCircle2, Lightbulb, XCircle } from "lucide-react";
import { EXERCISES, type ExerciseMeta } from "../lib/exercises";
import { mention, RATINGS, type Rating } from "../lib/score";
import { Segments } from "./Score";

/** Endroit de la page où l'élève doit agir. */
export type Zone = "plateau" | "schema" | "multimetre" | "reponses" | "ecran";

const WHERE: Record<Zone, string> = {
  plateau: "Sur le plateau",
  schema: "Sur le schéma",
  multimetre: "Sur le multimètre",
  reponses: "Dans les réponses",
  ecran: "Sur l'écran",
};

export type ConsigneData = {
  /** Avancement, toujours sous la forme « Étape 2 / 5 ». */
  label: string;
  /** Avancement entre 0 et 1, quand les étapes ne sont pas notées une à une. */
  progress?: number;
  /** Notation des étapes déjà réussies (toutes, quand le niveau est terminé). */
  ratings?: Rating[];
  /** Nom de chaque étape notée, pour le bilan des erreurs. */
  stepNames?: string[];
  /** Nombre d'étapes notées. */
  total?: number;
  /** Où agir. Absent quand il n'y a rien à faire sur la page. */
  where?: Zone;
  /** Ce qu'il faut faire maintenant : une seule action, à l'impératif. */
  prompt: ReactNode;
  /** Précision courte, remplacée par le retour quand il y en a un. */
  detail?: ReactNode;
  feedback?: { kind: "ok" | "bad" | "hint"; text: ReactNode; rating?: Rating } | null;
  actions?: ReactNode;
  /** Niveau terminé : le bandeau passe au vert et propose la suite. */
  done?: boolean;
};

const ZoneContext = createContext<Zone | undefined>(undefined);
export const ZoneProvider = ZoneContext.Provider;

/** Relance le niveau depuis le début (fourni par App). */
export const RetryContext = createContext<() => void>(() => {});

/** Précision à côté du titre d'un bloc où il n'y a rien à faire. La zone active est signalée par son contour. */
export function ZoneBadge({ zone }: { zone: Zone }) {
  const active = useContext(ZoneContext);
  if (!active || active === zone) return null;
  return <span className="text-base">{zone === "reponses" ? "Ensuite" : "À consulter"}</span>;
}

/** Passage au niveau suivant (ou retour à l'accueil après le dernier). */
export function NextLevel({ ex, className = "btn-primary" }: { ex: ExerciseMeta; className?: string }) {
  const next = EXERCISES.find((e) => e.niveau === ex.niveau + 1);
  return next ? (
    <a href={`#/${next.id}`} className={className}>
      Passer au niveau {next.niveau}
    </a>
  ) : (
    <a href="#/" className={className}>
      Retour à l'accueil
    </a>
  );
}

const FEEDBACK = {
  ok: { cls: "bg-green-50 text-green-900", Icon: CheckCircle2 },
  bad: { cls: "bg-red-50 text-red-800", Icon: XCircle },
  hint: { cls: "bg-amber-50 text-amber-900", Icon: Lightbulb },
};

/** Bandeau de consigne, identique et au même endroit sur tous les niveaux. */
export default function Consigne({ data, ex }: { data: ConsigneData; ex: ExerciseMeta }) {
  const where = data.where && !data.done ? WHERE[data.where] : null;
  const fb = data.feedback ? FEEDBACK[data.feedback.kind] : null;
  return (
    <section
      aria-label="Consigne"
      className={`overflow-hidden rounded-lg text-white ${data.done ? "bg-[#23804d]" : "bg-teal"}`}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <div className="min-w-0 flex-1 basis-80">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-semibold">
            <span>{data.done ? "Niveau réussi" : data.label}</span>
            {data.done && data.ratings && <span>{mention(data.ratings).label}</span>}
            {where && (
              <span className="bg-white px-2 text-teal">{where}</span>
            )}
          </div>
          <p className="mt-1 text-2xl font-bold leading-tight" aria-live="polite">
            {data.prompt}
          </p>
          {data.feedback && fb ? (
            <div role="status" className={`mt-2 flex gap-2 rounded-xl px-3 py-2 text-base ${fb.cls}`}>
              <fb.Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                {data.feedback.rating && <strong>{RATINGS[data.feedback.rating].one} ! </strong>}
                {data.feedback.text}
              </div>
            </div>
          ) : (
            data.detail && <p className="mt-1 text-base text-white">{data.detail}</p>
          )}
        </div>
        {(data.actions || data.done) && (
          <div className="flex flex-wrap items-center gap-2">
            {data.actions}
            {data.done && <NextLevel ex={ex} className="btn" />}
          </div>
        )}
      </div>
      {data.ratings && data.total ? (
        <div className="px-5 pb-4">
          <Segments ratings={data.ratings} total={data.total} onDark />
        </div>
      ) : (
        !data.done && (
          <div className="h-1.5 bg-black/20">
            <div className="h-full bg-white transition-all" style={{ width: `${Math.round((data.progress ?? 0) * 100)}%` }} />
          </div>
        )
      )}
    </section>
  );
}
