import { useEffect, useState, type ComponentType } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { EXERCISES } from "../lib/exercises";
import { useBoards } from "../store/boardStore";
import Partners from "./Partners";
import CircuitSimple from "./exercises/CircuitSimple";
import CommandePlusMasse from "./exercises/CommandePlusMasse";
import DiagnosticPanne from "./exercises/DiagnosticPanne";
import LectureSchema from "./exercises/LectureSchema";
import ParcoursCourant from "./exercises/ParcoursCourant";

const VIEWS: Record<string, ComponentType> = {
  "circuit-simple": CircuitSimple,
  "commande-plus-masse": CommandePlusMasse,
  "lecture-schema": LectureSchema,
  "parcours-courant": ParcoursCourant,
  "diagnostic-panne": DiagnosticPanne,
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
      <h1 className="font-display text-[clamp(40px,5vw,64px)] font-bold leading-[1.1]">Atelier électricité automobile</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed">
        Des situations d'atelier pour apprendre, pas à pas, à construire un circuit, à lire un schéma électrique et à trouver une panne. Commence par
        le niveau 1.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {EXERCISES.map((ex) => (
          <a key={ex.id} href={`#/${ex.id}`} className="card group flex flex-col gap-3 p-7 transition md:odd:last:col-span-2 hover:-translate-y-0.5 hover:border-sky-300">
            <div className="flex items-center justify-between">
              <span className="pill">Niveau {ex.niveau}</span>
              {done[ex.id] && (
                <span className="flex items-center gap-1 text-sm font-semibold text-green-700">
                  <CheckCircle2 className="h-4 w-4" /> Réussi
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold group-hover:text-sky-600">{ex.title}</h2>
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
      <header className="mx-auto flex max-w-[1800px] flex-col items-start gap-3 px-6 py-4 lg:px-8">
        <a href="#/" className="flex items-center gap-3">
          <img src="/logos/cymove.png" alt="CyMoVE" className="h-12 w-auto" />
          <span className="flex flex-col border-l border-sky-200 pl-3 leading-tight">
            <span className="font-display text-lg font-bold tracking-tight text-navy">
              Quand le courant <span className="text-brand">ne passe plus</span>
            </span>
            <span className="text-sm text-sky-600">Électricité automobile · Bac Pro MV</span>
          </span>
        </a>
        {View && (
          <a href="#/" className="btn">
            <ArrowLeft className="h-5 w-5" /> Tous les exercices
          </a>
        )}
      </header>
      {View ? <View /> : <Home />}
      <footer className="mx-auto mt-10 max-w-[1800px] border-t border-sky-100 px-6 pb-10 pt-10 lg:px-8">
        <Partners />
      </footer>
    </div>
  );
}
