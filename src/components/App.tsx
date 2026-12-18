import { useEffect, useState, type ComponentType } from "react";
import { BatteryCharging, CheckCircle2, Lightbulb, Plug, Zap, ArrowRight, Clock } from "lucide-react";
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

/** Sommaire latéral avec ligne de progression. */
function Sidebar({ route }: { route: string }) {
  const done = useBoards((s) => s.done);
  const items = [{ id: "", label: "Introduction" }, ...EXERCISES.map((e) => ({ id: e.id, label: `Niveau ${e.niveau}` }))];
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col px-5 py-6 lg:flex">
      <a href="#/" className="mb-8 block">
        <span className="font-display text-2xl font-bold text-navy">CyMoVE</span>
        <span className="mt-1 block text-sm leading-snug text-slate-500">Atelier électricité automobile</span>
      </a>
      <nav className="relative">
        <div className="absolute bottom-3 left-[7px] top-3 w-0.5 bg-sky-200" />
        <ul className="space-y-5">
          {items.map((it) => {
            const active = route === it.id;
            const ok = it.id && done[it.id];
            return (
              <li key={it.id || "intro"}>
                <a href={`#/${it.id}`} className="relative flex items-center gap-3">
                  <span
                    className={`z-10 h-4 w-4 shrink-0 rounded-full border-2 ${
                      active ? "border-sky-600 bg-sky-600" : ok ? "border-sky-500 bg-white" : "border-sky-200 bg-white"
                    }`}
                  >
                    {ok && !active && <span className="m-[3px] block h-1.5 w-1.5 rounded-full bg-sky-500" />}
                  </span>
                  <span className={`text-base ${active ? "font-semibold text-sky-700" : "text-slate-500 hover:text-sky-700"}`}>{it.label}</span>
                  {ok && <CheckCircle2 className="h-4 w-4 text-sky-500" />}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="mt-auto text-sm text-slate-400">Bac Pro Maintenance des véhicules</p>
    </aside>
  );
}

function Bubble({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={`absolute flex items-center justify-center rounded-full text-white shadow-xl shadow-sky-900/20 ${className}`}>{children}</div>;
}

function Home() {
  const done = useBoards((s) => s.done);
  return (
    <div className="mx-auto max-w-6xl px-6 py-10 lg:px-10">
      <p className="text-sm text-slate-400">
        Bac Pro Maintenance des véhicules <span className="mx-2">·</span> 4 niveaux <span className="mx-2">·</span>
        <Clock className="mb-0.5 mr-1 inline h-4 w-4" />
        environ 45 min
      </p>

      <section className="relative grid items-center gap-8 py-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="font-display text-5xl font-semibold leading-tight text-navy md:text-6xl">
            Comprendre l'électricité automobile
          </h1>
          <p className="mt-6 max-w-xl text-lg">
            Ce module propose une suite simple et concrète de situations d'atelier, pour apprendre à construire un circuit, à
            reconnaître une commande et à lire un schéma constructeur.
          </p>
          <p className="mt-3 max-w-xl text-lg">
            Sur le plateau, tu manipules les vrais éléments ; à côté, tu retrouves leur schéma.
          </p>
          <a href={`#/${EXERCISES[0].id}`} className="btn-primary mt-8">
            Commencer <ArrowRight className="h-5 w-5" />
          </a>
        </div>
        <div className="relative hidden h-80 md:block">
          <Bubble className="right-6 top-6 h-56 w-56 bg-ink">
            <BatteryCharging className="h-24 w-24" strokeWidth={1.5} />
          </Bubble>
          <Bubble className="right-64 top-0 h-16 w-16 bg-ink">
            <Plug className="h-8 w-8" />
          </Bubble>
          <Bubble className="right-0 top-0 h-20 w-20 bg-ink">
            <Zap className="h-10 w-10" />
          </Bubble>
          <Bubble className="bottom-0 right-2 h-20 w-20 bg-ink">
            <Lightbulb className="h-10 w-10" />
          </Bubble>
        </div>
      </section>

      <div className="mt-12 space-y-6">
        {EXERCISES.map((ex) => (
          <a key={ex.id} href={`#/${ex.id}`} className="card group flex flex-col gap-3 p-7 transition hover:-translate-y-0.5 hover:shadow-xl md:flex-row md:items-center">
            <div className="flex-1">
              <h2 className="font-display text-3xl font-semibold">
                {ex.niveau} - {ex.title}
              </h2>
              <div className="mt-2 flex items-center gap-2">
                <span className="pill">Niveau {ex.niveau}</span>
                {done[ex.id] && (
                  <span className="flex items-center gap-1 text-sm font-semibold text-green-700">
                    <CheckCircle2 className="h-4 w-4" /> Réussi
                  </span>
                )}
              </div>
              <p className="mt-3 text-lg">{ex.short}</p>
            </div>
            <span className="flex items-center gap-1 font-semibold text-sky-600 group-hover:text-sky-700">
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
    <div className="flex min-h-screen">
      <Sidebar route={View ? route : ""} />
      <main className="min-w-0 flex-1">
        <div className="flex items-center gap-3 px-6 py-3 lg:hidden">
          <a href="#/" className="font-display text-xl font-bold text-navy">CyMoVE</a>
          <span className="text-sm text-slate-500">Atelier électricité</span>
        </div>
        {View ? <View /> : <Home />}
      </main>
    </div>
  );
}
