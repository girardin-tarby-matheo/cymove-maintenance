import { useEffect, useState, type ComponentType } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { EXERCISES, EXTRAS, levelName, type ExerciseMeta } from "../lib/exercises";
import { mention } from "../lib/score";
import { useBoards } from "../store/boardStore";
import Partners from "./Partners";
import { RetryContext } from "./Consigne";
import Progress from "./Progress";
import { Legend, Segments } from "./Score";
import CircuitSimple from "./exercises/CircuitSimple";
import CommandePlusMasse from "./exercises/CommandePlusMasse";
import DiagnosticPanne from "./exercises/DiagnosticPanne";
import LectureSchema from "./exercises/LectureSchema";
import Multiplexage from "./exercises/Multiplexage";
import ParcoursCourant from "./exercises/ParcoursCourant";

const VIEWS: Record<string, ComponentType> = {
  "circuit-simple": CircuitSimple,
  "commande-plus-masse": CommandePlusMasse,
  "lecture-schema": LectureSchema,
  "parcours-courant": ParcoursCourant,
  "diagnostic-panne": DiagnosticPanne,
  multiplexage: Multiplexage,
};

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, "");
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

/** Case d'un niveau. `next` : prochain niveau à faire. */
function LevelCard({ ex, next }: { ex: ExerciseMeta; next: boolean }) {
  const done = useBoards((s) => s.done);
  const results = useBoards((s) => s.results);
  return (
    <a
      key={ex.id}
      href={`#/${ex.id}`}
      className={`level-card group flex flex-col gap-3 p-7 transition md:odd:last:col-span-2 hover:-translate-y-0.5 hover:border-sky-300 ${
        next ? "border-brand ring-1 ring-brand" : ""
      }`}
    >
      <div className="flex min-h-8 items-center justify-between">
        <span className="level-pill">{levelName(ex)}</span>
        {results[ex.id] ? (
          <span className={`rounded-full px-3 py-0.5 text-base font-bold ${mention(results[ex.id]).badge}`}>{mention(results[ex.id]).label}</span>
        ) : (
          done[ex.id] && (
            <span className="flex items-center gap-1 text-base font-semibold text-green-800">
              <CheckCircle2 className="h-5 w-5" /> Réussi
            </span>
          )
        )}
      </div>
      <h2 className="text-2xl font-bold group-hover:text-sky-600">{ex.title}</h2>
      <p className="text-lg">{ex.short}</p>
      <div className="mt-auto pt-2">
        {next ? (
          <span className="btn-primary rounded-[12px]">
            Commencer <ArrowRight className="h-5 w-5" />
          </span>
        ) : (
          <span className="flex items-center gap-1 py-2.5 font-semibold text-sky-600">
            {done[ex.id] ? "Refaire" : "Ouvrir"} <ArrowRight className="h-5 w-5" />
          </span>
        )}
      </div>
    </a>
  );
}

function Home() {
  const done = useBoards((s) => s.done);
  const results = useBoards((s) => s.results);
  const next = EXERCISES.find((e) => !done[e.id]);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-[clamp(36px,4.4vw,56px)] font-bold leading-[1.05]">Atelier électricité automobile</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed">
        Des situations d'atelier pour apprendre, pas à pas, à construire un circuit, à lire un schéma électrique et à trouver une panne.
      </p>
      <Progress />
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {EXERCISES.map((ex) => (
          <LevelCard key={ex.id} ex={ex} next={ex === next} />
        ))}
      </div>
      <h2 className="mt-12 text-2xl font-bold">Pour aller plus loin</h2>
      <div className="mt-4 grid">
        {EXTRAS.map((ex) => (
          <LevelCard key={ex.id} ex={ex} next={false} />
        ))}
      </div>
      {Object.keys(results).length > 0 && (
        <section className="card mt-8 p-6 md:p-7">
          <h2 className="text-2xl font-bold">Tes erreurs</h2>
          <p className="mt-1 mb-3 text-base">Un trait par étape, sur ta meilleure partie de chaque niveau.</p>
          <Legend />
          <ul className="mt-6 space-y-6 text-base">
            {[...EXERCISES, ...EXTRAS].filter((ex) => results[ex.id]).map((ex) => {
              const missed = results[ex.id].filter((r) => r !== "premier").length;
              return (
                <li key={ex.id}>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
                    <h3 className="text-lg font-bold">
                      <a href={`#/${ex.id}`} className="hover:text-sky-600">
                        {levelName(ex)} : {ex.title}
                      </a>
                    </h3>
                    <span>{missed === 0 ? "Aucune erreur" : `${missed} étape${missed > 1 ? "s" : ""} à revoir`}</span>
                  </div>
                  <Segments ratings={results[ex.id]} total={results[ex.id].length} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {Object.keys(done).length > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-base">
          {confirm ? (
            <>
              <span className="mr-2 font-semibold text-navy">Effacer tous les résultats de ce poste ?</span>
              <button
                className="btn"
                onClick={() => {
                  useBoards.getState().clearAll();
                  setConfirm(false);
                }}
              >
                Oui, effacer
              </button>
              <button className="btn" onClick={() => setConfirm(false)}>
                Annuler
              </button>
            </>
          ) : (
            <button className="link" onClick={() => setConfirm(true)}>
              Nouvel élève : repartir de zéro
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const route = useHashRoute();
  const View = VIEWS[route];
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    const ex = EXERCISES.find((e) => e.id === route);
    if (ex) useBoards.getState().clearBoard(ex.board);
    setAttempt((n) => n + 1);
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1800px] flex-col items-start gap-3 px-6 py-4 lg:px-8">
        <a href="#/" className="flex select-none flex-wrap items-center gap-4" draggable={false}>
          <img src="/logos/cymove.png" alt="CyMoVE" className="h-12 w-auto" draggable={false} />
          <span className="font-brand text-[22px] font-semibold text-navy">Quand le courant ne passe plus</span>
        </a>
        {View && (
          <a href="#/" className="link">
            ← Tous les exercices
          </a>
        )}
      </header>
      {View ? (
        <RetryContext.Provider value={retry}>
          <View key={`${route}-${attempt}`} />
        </RetryContext.Provider>
      ) : (
        <Home />
      )}
      <footer className="mx-auto mt-10 max-w-[1800px] border-t border-line px-6 pb-10 pt-10 lg:px-8">
        <Partners />
      </footer>
    </div>
  );
}
