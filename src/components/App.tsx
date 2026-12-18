import { useEffect, useState, type ComponentType } from "react";
import { ArrowLeft, Boxes, CheckCircle2 } from "lucide-react";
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
    <div>
      <section className="relative overflow-hidden bg-sky-50">
        {/* Bulles décoratives, dans l'esprit des visuels CyMoVE */}
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-sky-300/50" />
        <div className="pointer-events-none absolute right-40 top-24 h-20 w-20 rounded-full bg-sky-500/40" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-sky-200/70" />
        <div className="relative mx-auto max-w-6xl px-6 py-12">
          <span className="inline-block rounded-2xl rounded-bl-none bg-sky-200 px-4 py-1.5 text-lg font-semibold text-sky-800">
            Électricité automobile
          </span>
          <h1 className="mt-4 text-4xl font-black text-sky-700 md:text-5xl">Atelier électricité</h1>
          <p className="mt-3 max-w-2xl text-xl">
            Des situations professionnelles pour apprendre, pas à pas, à lire et comprendre un schéma électrique.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid gap-5 md:grid-cols-2">
          {EXERCISES.map((ex) => (
            <a key={ex.id} href={`#/${ex.id}`} className="card group flex flex-col gap-3 p-6 transition hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-sky-600 px-4 py-1 font-bold text-white">Niveau {ex.niveau}</span>
                {done[ex.id] && (
                  <span className="flex items-center gap-1 font-semibold text-green-700">
                    <CheckCircle2 className="h-5 w-5" /> Réussi
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-bold text-sky-700 group-hover:text-sky-800">{ex.title}</h2>
              <p className="text-lg">{ex.short}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const route = useHashRoute();
  const View = VIEWS[route];
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-sky-100 bg-white">
        <div className="flex items-center gap-3 px-6 py-3">
          <a href="#/" className="flex items-center gap-3">
            <Boxes className="h-10 w-10 text-sky-500" strokeWidth={1.6} />
            <span className="leading-tight">
              <span className="block font-display text-2xl font-black tracking-wide text-slate-800">CyMoVE</span>
              <span className="block text-sm font-semibold text-sky-600">Cybersécurité et mobilité des véhicules électriques</span>
            </span>
          </a>
          <span className="ml-auto hidden text-base text-slate-500 md:block">Bac Pro Maintenance des véhicules</span>
        </div>
        <nav className="flex items-center gap-1 bg-sky-500 px-4 text-white">
          <a href="#/" className={`px-4 py-2.5 text-lg ${View ? "hover:bg-sky-700" : "bg-sky-700"}`}>
            {View ? (
              <span className="flex items-center gap-1">
                <ArrowLeft className="h-5 w-5" /> Tous les exercices
              </span>
            ) : (
              "Atelier électricité"
            )}
          </a>
        </nav>
      </header>
      {View ? <View /> : <Home />}
    </div>
  );
}
