import { mention, RATINGS, type Rating } from "../lib/score";

export function Mention({ ratings }: { ratings: Rating[] }) {
  const m = mention(ratings);
  return <span className={`font-bold ${m.cls}`}>{m.label}</span>;
}

/** Une case par étape, colorée selon le nombre d'essais. */
export function Segments({ ratings, total, onDark = false }: { ratings: Rating[]; total: number; onDark?: boolean }) {
  return (
    <div className="flex gap-1" role="img" aria-label={`${ratings.length} étapes réussies sur ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const r = ratings[i];
        const cls = r ? RATINGS[r][onDark ? "bar" : "dot"] : onDark ? "bg-white/25" : "bg-slate-200";
        return <span key={i} title={r && `Étape ${i + 1} : ${RATINGS[r].one}`} className={`h-2 flex-1 ${cls}`} />;
      })}
    </div>
  );
}

/** Signification des couleurs, avec le nombre d'étapes si on donne un résultat. */
export function Legend({ ratings }: { ratings?: Rating[] }) {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-1 text-base">
      {(Object.keys(RATINGS) as Rating[]).map((k) => (
        <li key={k} className="flex items-center gap-2">
          <span className={`h-2 w-6 ${RATINGS[k].dot}`} />
          {RATINGS[k].one}
          {ratings && (
            <>
              {" "}
              : <strong className="text-navy">{ratings.filter((r) => r === k).length}</strong>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Étapes qui n'ont pas été réussies du premier coup. */
export function MissedSteps({ ratings, names }: { ratings: Rating[]; names: string[] }) {
  return (
    <ul className="mt-1 grid gap-x-8 gap-y-1 md:grid-cols-2">
      {ratings.map(
        (r, i) =>
          r !== "premier" && (
            <li key={i} className="flex items-baseline gap-2">
              <span className={`h-3 w-3 shrink-0 ${RATINGS[r].dot}`} />
              <span>
                <strong className="text-navy">
                  {i + 1}. {names[i]}
                </strong>{" "}
                : {RATINGS[r].one.toLowerCase()}
              </span>
            </li>
          ),
      )}
    </ul>
  );
}

/** Où étaient les erreurs : la barre des étapes, le compte par couleur, et le nom des étapes à revoir. */
export function ErrorReport({ ratings, names }: { ratings: Rating[]; names?: string[] }) {
  return (
    <div className="space-y-3 text-base">
      <Segments ratings={ratings} total={ratings.length} />
      <Legend ratings={ratings} />
      {names && ratings.some((r) => r !== "premier") && (
        <div className="border-t border-slate-200 pt-3">
          <h3 className="text-base font-bold">Étapes à revoir</h3>
          <MissedSteps ratings={ratings} names={names} />
        </div>
      )}
    </div>
  );
}
