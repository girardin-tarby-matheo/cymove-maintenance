/** Notation d'une étape selon le nombre d'erreurs faites avant de réussir. */
export type Rating = "premier" | "deuxieme" | "plusieurs";

export const RATINGS: Record<Rating, { one: string; points: number; dot: string; bar: string }> = {
  premier: { one: "Premier coup", points: 3, dot: "bg-ok", bar: "bg-[#61daa9]" },
  deuxieme: { one: "Deuxième essai", points: 2, dot: "bg-sky-500", bar: "bg-[#b8e5f1]" },
  plusieurs: { one: "Plusieurs essais", points: 1, dot: "bg-amber-500", bar: "bg-amber-400" },
};

export const rate = (errors: number): Rating => (errors === 0 ? "premier" : errors === 1 ? "deuxieme" : "plusieurs");

/** Part des points obtenus, entre 1/3 et 1. */
export const ratio = (r: Rating[]) => (r.length ? r.reduce((n, x) => n + RATINGS[x].points, 0) / (3 * r.length) : 0);

/** Mention du niveau. */
export function mention(r: Rating[]) {
  const v = ratio(r);
  if (v === 1) return { label: "Sans faute", advice: "Tu peux passer à la suite.", cls: "text-green-800", badge: "bg-green-100 text-green-900" };
  if (v >= 0.8) return { label: "Maîtrisé", advice: "Tu peux passer à la suite.", cls: "text-green-800", badge: "bg-green-100 text-green-900" };
  if (v >= 0.6) return { label: "En bonne voie", advice: "Refais le niveau pour gagner en assurance.", cls: "text-teal", badge: "bg-sky-100 text-sky-900" };
  return { label: "À retravailler", advice: "Reprends le niveau tranquillement, en t'aidant des explications.", cls: "text-amber-800", badge: "bg-amber-100 text-amber-900" };
}
