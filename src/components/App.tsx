import { useEffect, useState, type ComponentType } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Zap } from "lucide-react";
import { EXERCISES } from "../lib/exercises";
import { useBoards } from "../store/boardStore";
import CircuitSimple from "./exercises/CircuitSimple";
import CommandePlusMasse from "./exercises/CommandePlusMasse";
import LectureSchema from "./exercises/LectureSchema";
import ParcoursCourant from "./exercises/ParcoursCourant";

const VIEWS: Record<string, ComponentType> = {
  "circuit-simple": CircuitSimple,
  "commande-plus-masse": CommandePlusMasse,
  "lecture-schema": LectureSchema,
  "parcours-courant": ParcoursCourant,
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

function Home() {
  const done = useBoards((s) => s.done);
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-display text-4xl font-semibold md:text-5xl">Atelier électricité automobile</h1>
      <p className="mt-4 max-w-2xl text-lg">
        Des situations d'atelier pour apprendre, pas à pas, à construire un circuit et à lire un schéma électrique. Commence par
        le niveau 1.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {EXERCISES.map((ex) => (
          <a key={ex.id} href={`#/${ex.id}`} className="card group flex flex-col gap-3 p-7 transition hover:-translate-y-0.5 hover:shadow-xl">
            <div className="flex items-center justify-between">
              <span className="pill">Niveau {ex.niveau}</span>
              {done[ex.id] && (
                <span className="flex items-center gap-1 text-sm font-semibold text-green-700">
                  <CheckCircle2 className="h-4 w-4" /> Réussi
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl font-semibold group-hover:text-sky-700">{ex.title}</h2>
            <p className="text-lg">{ex.short}</p>
            <span className="mt-auto flex items-center gap-1 pt-2 font-semibold text-sky-600">
              Ouvrir <ArrowRight className="h-5 w-5" />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const route = useHashRoute();
  const View = VIEWS[route];
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1800px] items-center gap-4 px-6 py-4 lg:px-8">
        {View && (
          <a href="#/" className="btn">
            <ArrowLeft className="h-5 w-5" /> Tous les exercices
          </a>
        )}
        <a href="#/" className={`flex items-center gap-2 ${View ? "ml-auto" : ""}`}>
          <Zap className="h-6 w-6 text-sky-600" />
          <span className="font-display text-xl font-bold text-navy">CyMoVE</span>
          <span className="text-base text-slate-500">· Atelier électricité</span>
        </a>
      </header>
      {View ? <View /> : <Home />}
    </div>
  );
}
