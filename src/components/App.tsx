import { useEffect, useState, type ComponentType } from "react";
import { ArrowLeft, CheckCircle2, Zap } from "lucide-react";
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
    const on = () => setRoute(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

function Home() {
  const done = useBoards((s) => s.done);
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-4xl font-bold text-slate-900">Atelier électricité automobile</h1>
      <p className="mt-2 text-xl text-slate-600">
        Des situations professionnelles pour apprendre, pas à pas, à lire et comprendre un schéma électrique.
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {EXERCISES.map((ex) => (
          <a key={ex.id} href={`#/${ex.id}`} className="card group flex flex-col gap-3 p-6 transition hover:border-sky-400 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-sky-600 px-3 py-1 font-bold text-white">Niveau {ex.niveau}</span>
              {done[ex.id] && (
                <span className="flex items-center gap-1 font-semibold text-green-700">
                  <CheckCircle2 className="h-5 w-5" /> Réussi
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-slate-900 group-hover:text-sky-700">{ex.title}</h2>
            <p className="text-lg text-slate-600">{ex.short}</p>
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
    <div className="min-h-screen bg-slate-100">
      <header className="flex items-center gap-4 bg-slate-900 px-6 py-3 text-white">
        {View && (
          <a href="#/" className="flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-slate-700">
            <ArrowLeft className="h-5 w-5" /> Exercices
          </a>
        )}
        <a href="#/" className="flex items-center gap-2 text-xl font-bold">
          <Zap className="h-6 w-6 text-amber-400" /> CyMoVe · Maintenance
        </a>
        <span className="ml-auto text-slate-300">Bac Pro Maintenance des véhicules</span>
      </header>
      {View ? <View /> : <Home />}
    </div>
  );
}
