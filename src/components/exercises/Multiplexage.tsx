import { useState } from "react";
import { Lightbulb, UserRound } from "lucide-react";
import { NODES, received, WIRES, type NodeId, type Terminal, type Wire } from "../../lib/can";
import { EXTRAS } from "../../lib/exercises";
import { rate, type Rating } from "../../lib/score";
import { useBoards } from "../../store/boardStore";
import Analyser from "../can/Analyser";
import Network from "../can/Network";
import Ohmmeter, { type OhmProbes, type Probe } from "../can/Ohmmeter";
import type { ConsigneData } from "../Consigne";
import ExerciseShell from "../ExerciseShell";

const ex = EXTRAS.find((e) => e.id === "multiplexage")!;
const rank = (id: NodeId) => NODES.findIndex((n) => n.id === id);

/** La panne : le fil CAN L est coupé juste avant la direction. */
const CUT: { before: NodeId; wire: Wire } = { before: "direction", wire: "l" };
const SILENT = NODES.slice(rank(CUT.before)).map((n) => n.id);

/** Une seule voiture, du symptôme à la réparation. L'essai final n'est pas noté. */
const STEPS = ["cours", "constater", "localiser", "prouver", "verifier", "fin"] as const;
type Step = (typeof STEPS)[number];
const STEP_NAMES = ["Constater à l'analyseur", "Localiser la coupure", "Prouver au multimètre"];

const TEXTS: Record<"constater" | "localiser" | "prouver", { prompt: string; detail: string; hint: string; learned: string }> = {
  constater: {
    prompt: "Quels calculateurs ne répondent plus ?",
    detail: "Fais les essais à l'analyseur, puis clique sur les calculateurs muets et valide.",
    hint: "Chaque essai devrait faire bouger une trame. Pour lesquels ne se passe-t-il rien ?",
    learned: "Deux calculateurs n'envoient plus rien. Deux pannes en même temps, c'est rare : on cherche ce qu'ils ont en commun.",
  },
  localiser: {
    prompt: "Quel tronçon du réseau faut-il contrôler ?",
    detail: "L'analyseur est branché sur la prise diagnostic. Une trame ne traverse pas une coupure.",
    hint: "Pars de la prise diagnostic et suis les fils. Jusqu'où les trames circulent-elles ?",
    learned: "Avant ce tronçon, tout répond. Après, plus rien. L'analyseur t'a dit où mesurer, il reste à le prouver.",
  },
  prouver: {
    prompt: "Mesure les deux fils du tronçon, puis désigne celui qui est coupé.",
    detail: "Contact coupé, les deux connecteurs sont débranchés. Le multimètre est réglé sur les ohms.",
    hint: "Pose une pointe à chaque bout du même fil. Un fil en bon état a une résistance presque nulle.",
    learned: "OL : le courant ne passe pas d'un bout à l'autre, le fil CAN L est coupé. On le répare en gardant les deux fils torsadés ensemble, puis on rebranche.",
  },
};

export default function Multiplexage() {
  const [step, setStep] = useState<Step>("cours");
  const [picked, setPicked] = useState<NodeId[]>([]);
  const [probes, setProbes] = useState<OhmProbes>({});
  const [active, setActive] = useState<Probe>("black");
  /** Fils déjà mesurés d'un bout à l'autre du tronçon. */
  const [checked, setChecked] = useState<Wire[]>([]);
  const [road, setRoad] = useState(false);
  const [errors, setErrors] = useState(0);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [message, setMessage] = useState<ConsigneData["feedback"]>(null);
  const [solved, setSolved] = useState(false);

  const scored = step === "constater" || step === "localiser" || step === "prouver" ? step : null;
  const repaired = step === "verifier" || (step === "prouver" && solved);

  const answer = (good: boolean, why: string) => {
    if (!good) {
      setErrors(errors + 1);
      setMessage({ kind: "bad", text: why });
      return;
    }
    const r = [...ratings, rate(errors)];
    setRatings(r);
    setSolved(true);
    setMessage({ kind: "ok", rating: r.at(-1), text: TEXTS[scored!].learned });
  };
  const next = () => {
    const to = STEPS[STEPS.indexOf(step) + 1];
    if (to === "fin") useBoards.getState().finish(ex.id, ratings);
    setStep(to);
    setErrors(0);
    setMessage(null);
    setSolved(false);
  };

  const checkSilent = () => {
    const extra = picked.some((id) => !SILENT.includes(id));
    answer(
      !extra && picked.length === SILENT.length,
      extra ? "Un des calculateurs choisis envoie encore une trame. Refais l'essai qui le concerne." : "Il en manque. As-tu fait les cinq essais ?",
    );
  };
  const checkSection = (id: NodeId) =>
    answer(
      id === CUT.before,
      rank(id) < rank(CUT.before) ? "Un calculateur situé après ce tronçon répond encore. Ses trames passent donc par ici." : "Si la coupure était ici, la direction répondrait-elle ?",
    );

  const place = (t: Terminal) => {
    const p = { ...probes, [active]: t };
    setProbes(p);
    setActive(active === "black" ? "red" : "black");
    if (p.black && p.red && p.black.wire === p.red.wire && p.black.node !== p.red.node && !checked.includes(t.wire)) setChecked([...checked, t.wire]);
  };
  const { black, red } = probes;
  let reading: { value: string; meaning: string } | undefined;
  if (black && red) {
    if (black.wire !== red.wire) reading = { value: "OL", meaning: "Les pointes sont sur deux fils différents : cette mesure ne dit rien sur leur état." };
    else if (black.node === red.node) reading = { value: "0,0 Ω", meaning: "Les deux pointes sont sur la même borne." };
    else if (black.wire === CUT.wire && !solved) reading = { value: "OL", meaning: "OL : résistance trop grande pour être mesurée." };
    else reading = { value: "0,2 Ω", meaning: "Résistance presque nulle." };
  }
  const checkWire = (w: Wire) => {
    if (checked.length < 2) return setMessage({ kind: "hint", text: "Mesure d'abord les deux fils, chacun d'un bout à l'autre du tronçon. On ne répare pas sans preuve." });
    answer(w === CUT.wire, "Compare tes deux mesures : dans quel fil le courant passe-t-il ?");
  };

  const button = (label: string, onClick = next) => (
    <button className="btn" onClick={onClick}>
      {label}
    </button>
  );
  let consigne: ConsigneData;
  if (step === "fin") {
    consigne = { label: "", done: true, ratings, stepNames: STEP_NAMES, total: STEP_NAMES.length, prompt: "La voiture est réparée, le client peut repartir." };
  } else if (step === "cours") {
    consigne = { label: "Avant de commencer", progress: 0, prompt: "Ce que contient une trame CAN.", actions: button("Brancher l'analyseur") };
  } else if (step === "verifier") {
    consigne = {
      label: "Étape 4 / 4",
      ratings,
      total: STEP_NAMES.length,
      prompt: road ? "Toutes les trames sont revenues." : "Vérifie ta réparation par un essai routier.",
      detail: road ? "Tu lis un vrai enregistrement de Peugeot 208, deux fois ralenti. Compare avec ce que tu voyais au début." : "On ne rend jamais une voiture sans avoir contrôlé.",
      actions: road ? button("Rendre la voiture") : button("Lancer l'essai routier", () => setRoad(true)),
    };
  } else {
    const t = TEXTS[step];
    consigne = {
      label: `Étape ${STEPS.indexOf(step)} / 4`,
      ratings,
      total: STEP_NAMES.length,
      prompt: t.prompt,
      detail: t.detail,
      feedback: message,
      actions: solved ? (
        button("Continuer")
      ) : (
        <button className="btn" onClick={() => setMessage({ kind: "hint", text: t.hint })}>
          <Lightbulb className="h-5 w-5" aria-hidden />
          Un indice
        </button>
      ),
    };
  }

  const known = step !== "constater" || solved;
  const states: Parameters<typeof Network>[0]["states"] = {};
  if (known) for (const n of NODES) states[n.id] = !repaired && SILENT.includes(n.id) ? { text: "Muet", bad: true } : { text: "Répond" };

  return (
    <ExerciseShell ex={ex} consigne={consigne}>
      {step === "fin" ? (
        <section className="callout-success text-base">
          <h2 className="text-lg font-bold">À retenir</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Les calculateurs partagent leurs informations sur deux fils. Un seul fil coupé peut mettre plusieurs fonctions en panne.</li>
            <li>La direction ne recevait plus la vitesse : son assistance ne s'adaptait plus. Le régulateur ne recevait plus le radar.</li>
            <li>L'analyseur de trame dit où chercher. Le multimètre apporte la preuve.</li>
          </ul>
        </section>
      ) : step === "cours" ? (
        <section className="card px-5 py-6 text-lg leading-snug text-navy lg:px-8">
          <p className="max-w-[90ch] text-pretty">
            Les calculateurs partagent leurs informations sur deux fils, CAN H et CAN L. Chacun envoie ses trames, et tous les autres peuvent les lire. La vitesse est mesurée par les freins, mais la direction et le
            compteur s'en servent aussi.
          </p>
          <h2 className="mt-6 text-lg font-bold">Une trame relevée sur une 208 en train de rouler</h2>
          <dl className="mt-3 grid overflow-hidden rounded-lg border-2 border-sky-900 sm:grid-cols-3 max-sm:[&>div+div]:border-t-2 sm:[&>div+div]:border-l-2 [&>div+div]:border-sky-900 [&_dd]:px-4 [&_dd]:pb-4 [&_dt]:text-lg [&_dt]:font-bold [&_strong]:mb-3 [&_strong]:block [&_strong]:bg-[#c9d8b6] [&_strong]:px-4 [&_strong]:py-3 [&_strong]:font-mono [&_strong]:text-4xl [&_strong]:text-slate-900">
            <div>
              <dt>
                <strong>38D</strong>
                <span className="px-4">Identifiant</span>
              </dt>
              <dd>Il indique de quelle trame il s'agit. Ici, celle des freins.</dd>
            </div>
            <div>
              <dt>
                <strong>12 6F</strong>
                <span className="px-4">Données</span>
              </dt>
              <dd>L'information, en code. L'analyseur la traduit : 47{"\u00a0"}km/h.</dd>
            </div>
            <div>
              <dt>
                <strong>CRC</strong>
                <span className="px-4">Contrôle</span>
              </dt>
              <dd>Il permet de repérer une trame abîmée, qui est alors renvoyée.</dd>
            </div>
          </dl>
        </section>
      ) : (
        <>
          {step === "constater" && (
            <figure className="mb-4 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-100 text-teal">
                <UserRound className="h-6 w-6" aria-label="Le client" />
              </div>
              <blockquote className="rounded-[20px] rounded-bl-[4px] bg-teal px-5 py-3 text-lg font-semibold leading-snug text-white">{ex.demande}</blockquote>
            </figure>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <section className="card relative z-10 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-line px-4 py-2 sm:px-5">
                <h2 className="text-lg font-bold">Réseau de la voiture</h2>
                <p className="flex gap-4 text-base font-semibold text-navy">
                  {(["h", "l"] as const).map((w) => (
                    <span key={w} className="flex items-center gap-2">
                      <span className="h-1.5 w-6" style={{ background: WIRES[w].color }} />
                      {WIRES[w].name}
                    </span>
                  ))}
                </p>
              </div>
              <div className="p-4 sm:px-5">
                <Network
                  states={states}
                  picked={known ? [] : picked}
                  onNode={known ? undefined : (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])}
                  onSection={step === "localiser" && !solved ? checkSection : undefined}
                  measured={step === "prouver" ? CUT.before : undefined}
                  probes={step === "prouver" ? probes : undefined}
                  onTerminal={step === "prouver" && !solved ? place : undefined}
                  repaired={repaired ? CUT.before : undefined}
                  plugged={step !== "prouver"}
                  live={road}
                />
                {!known && (
                  <button className="btn-primary mt-5" disabled={!picked.length} onClick={checkSilent}>
                    Valider
                  </button>
                )}
              </div>
            </section>
            {/* Un seul appareil à la fois, à droite du réseau. Sur téléphone, l'analyseur passe devant pour les essais. */}
            <section className={`card min-w-0 ${step === "constater" || step === "verifier" ? "max-lg:order-first" : ""}`}>
              <h2 className="border-b border-line px-5 py-2 text-lg font-bold">{step === "prouver" ? "Multimètre" : "Analyseur de trame"}</h2>
              <div className="p-4 sm:px-5">
                {step === "prouver" ? (
                  <>
                    <Ohmmeter probes={probes} active={active} reading={reading} onActive={setActive} />
                    {!solved && (
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <span className="text-lg font-semibold text-navy">Fil coupé :</span>
                        {(["h", "l"] as const).map((w) => (
                          <button key={w} className="btn" onClick={() => checkWire(w)}>
                            <span className="h-1.5 w-7 rounded-full" style={{ background: WIRES[w].color }} />
                            {WIRES[w].name}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Analyser key={step} received={received(repaired ? undefined : CUT.before)} road={road} />
                )}
              </div>
            </section>
          </div>
        </>
      )}
      {step !== "fin" && <p className="mt-2 text-sm">Trames et codage d'une vraie Peugeot 208 (enregistrement : comma.ai). Réseau simplifié, panne et essais à l'arrêt simulés.</p>}
    </ExerciseShell>
  );
}
