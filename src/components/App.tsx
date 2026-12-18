import { Wrench } from "lucide-react";
import { useApp } from "../store/appStore";

export default function App() {
  const title = useApp((state) => state.title);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
      <Wrench className="h-10 w-10 text-slate-500" />
      <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
      <p className="text-lg text-slate-600">Astro + React + Zustand + Tailwind prêts.</p>
    </main>
  );
}
