import type { Circuit, Fault } from "./types";
import { PART_DEFS } from "./parts";

export const BATTERY_VOLTAGE = 12;
const R_WIRE = 0.005;
const R_CONTACT = 0.003;
const R_INTERNAL = 0.02;
const R_SPLICE = 0.001;
const LEAK = 1e-6;
const SHORT_CURRENT = 60;
/** Résistance parasite d'un mauvais contact (masse oxydée, cosse desserrée…). */
const R_FAULT = 0.6;

/** Conductance d'un composant selon sa panne éventuelle (null = circuit ouvert). */
function withFault(g: number, fault?: Fault): number | null {
  if (fault === "open") return null;
  if (fault === "resistive") return 1 / (1 / g + R_FAULT);
  return g;
}

type Edge = { a: string; b: string; g: number; owner: string };

export type SimResult = {
  /** Potentiel de chaque borne ("partId:terminalId"), en volts. */
  voltages: Record<string, number>;
  /** Courant dans chaque fil / élément (signé : de from vers to, ou de a vers b). */
  currents: Record<string, number>;
  /** Éclairement des lampes (0 = éteinte, 1 = nominal). */
  brightness: Record<string, number>;
  batteryCurrent: number;
  short: boolean;
  /** Fusibles qui ont fondu pendant la simulation. */
  blown: string[];
};

export const termKey = (partId: string, termId: string) => `${partId}:${termId}`;

function buildEdges(circuit: Circuit, blown: Set<string>) {
  const edges: Edge[] = [];
  const add = (a: string, b: string, g: number, owner: string, fault?: Fault) => {
    const gf = withFault(g, fault);
    if (gf !== null) edges.push({ a, b, g: gf, owner });
  };
  const fixed = new Map<string, number>([["GND", 0]]);

  for (const p of circuit.parts) {
    const k = (t: string) => termKey(p.id, t);
    const def = PART_DEFS[p.kind];
    switch (p.kind) {
      case "battery":
        fixed.set(`${p.id}#int`, BATTERY_VOLTAGE);
        edges.push({ a: `${p.id}#int`, b: k("pos"), g: 1 / R_INTERNAL, owner: p.id });
        edges.push({ a: k("neg"), b: "GND", g: 1 / R_CONTACT, owner: `${p.id}#neg` });
        break;
      case "ground":
        add(k("g"), "GND", 1 / R_CONTACT, p.id, p.fault);
        break;
      case "switch":
        if (p.closed) add(k("a"), k("b"), 1 / R_CONTACT, p.id, p.fault);
        break;
      case "fuse":
        if (!p.blown && !blown.has(p.id)) add(k("a"), k("b"), 1 / R_CONTACT, p.id, p.fault);
        break;
      case "fusebox":
        if (!p.blown && !blown.has(p.id)) add(k("in"), k("out"), 1 / R_CONTACT, p.id, p.fault);
        break;
      case "lamp":
        add(k("a"), k("b"), def.watts! / BATTERY_VOLTAGE ** 2, p.id, p.fault);
        break;
      case "foglamps":
        add(k("v1"), k("v3"), def.watts! / BATTERY_VOLTAGE ** 2, p.id, p.fault);
        break;
      case "splice":
        for (const t of def.terminals) add(k(t.id), `${p.id}#hub`, 1 / R_SPLICE, `${p.id}#${t.id}`, p.fault);
        break;
    }
  }
  for (const w of circuit.wires) add(w.from, w.to, 1 / R_WIRE, w.id, w.fault);
  return { edges, fixed };
}

function solveNodes(edges: Edge[], fixed: Map<string, number>) {
  const nodes = new Set<string>();
  for (const e of edges) {
    nodes.add(e.a);
    nodes.add(e.b);
  }
  const unknown = [...nodes].filter((n) => !fixed.has(n));
  const index = new Map(unknown.map((n, i) => [n, i]));
  const n = unknown.length;
  const G = Array.from({ length: n }, () => new Float64Array(n));
  const rhs = new Float64Array(n);
  for (let i = 0; i < n; i++) G[i][i] = LEAK;

  for (const e of edges) {
    const ia = index.get(e.a);
    const ib = index.get(e.b);
    if (ia !== undefined) {
      G[ia][ia] += e.g;
      if (ib !== undefined) G[ia][ib] -= e.g;
      else rhs[ia] += e.g * fixed.get(e.b)!;
    }
    if (ib !== undefined) {
      G[ib][ib] += e.g;
      if (ia !== undefined) G[ib][ia] -= e.g;
      else rhs[ib] += e.g * fixed.get(e.a)!;
    }
  }

  // Élimination de Gauss avec pivot partiel.
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(G[r][c]) > Math.abs(G[pivot][c])) pivot = r;
    if (pivot !== c) {
      [G[c], G[pivot]] = [G[pivot], G[c]];
      [rhs[c], rhs[pivot]] = [rhs[pivot], rhs[c]];
    }
    const pv = G[c][c];
    if (Math.abs(pv) < 1e-15) continue;
    for (let r = c + 1; r < n; r++) {
      const f = G[r][c] / pv;
      if (f === 0) continue;
      for (let k = c; k < n; k++) G[r][k] -= f * G[c][k];
      rhs[r] -= f * rhs[c];
    }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = rhs[r];
    for (let k = r + 1; k < n; k++) s -= G[r][k] * x[k];
    x[r] = Math.abs(G[r][r]) < 1e-15 ? 0 : s / G[r][r];
  }

  const V = new Map<string, number>(fixed);
  unknown.forEach((node, i) => V.set(node, x[i]));
  return V;
}

export function simulate(circuit: Circuit): SimResult {
  const blown = new Set<string>();
  let V = new Map<string, number>();
  let edges: Edge[] = [];

  for (let iter = 0; iter < 8; iter++) {
    const built = buildEdges(circuit, blown);
    edges = built.edges;
    V = solveNodes(edges, built.fixed);
    let changed = false;
    for (const p of circuit.parts) {
      if ((p.kind !== "fuse" && p.kind !== "fusebox") || p.blown || blown.has(p.id)) continue;
      const e = edges.find((x) => x.owner === p.id);
      if (!e) continue;
      const i = Math.abs((V.get(e.a)! - V.get(e.b)!) * e.g);
      if (i > PART_DEFS[p.kind].rating!) {
        blown.add(p.id);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const currents: Record<string, number> = {};
  for (const e of edges) {
    const i = (V.get(e.a)! - V.get(e.b)!) * e.g;
    currents[e.owner] = Math.abs(i) < 1e-3 ? 0 : i;
  }

  const brightness: Record<string, number> = {};
  for (const p of circuit.parts) {
    if (p.kind !== "lamp" && p.kind !== "foglamps") continue;
    const watts = PART_DEFS[p.kind].watts!;
    const i = currents[p.id] ?? 0;
    const power = (i * i * BATTERY_VOLTAGE ** 2) / watts;
    brightness[p.id] = Math.min(1.3, power / watts);
  }

  const voltages: Record<string, number> = {};
  for (const [node, v] of V) if (!node.includes("#") && node !== "GND") voltages[node] = v;

  let batteryCurrent = 0;
  for (const p of circuit.parts) if (p.kind === "battery") batteryCurrent += Math.abs(currents[p.id] ?? 0);

  return { voltages, currents, brightness, batteryCurrent, short: batteryCurrent > SHORT_CURRENT, blown: [...blown] };
}

/** Éclairement maximal des lampes d'un circuit. */
export function maxBrightness(circuit: Circuit) {
  const sim = simulate(circuit);
  return Math.max(0, ...Object.values(sim.brightness));
}
