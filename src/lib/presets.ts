import type { Circuit } from "./types";

export const EMPTY_CIRCUIT: Circuit = { parts: [], wires: [] };

/** Deux montages : A commandé par le +, B commandé par la masse. */
export const PLUS_MASSE_CIRCUIT: Circuit = {
  parts: [
    { id: "bat", kind: "battery", x: 80, y: 60, label: "Batterie" },
    { id: "gbat", kind: "ground", x: 270, y: 80, label: "Masse batterie" },
    { id: "fA", kind: "fuse", x: 220, y: 205, label: "Fusible A" },
    { id: "sA", kind: "switch", x: 390, y: 200, label: "Interrupteur A", closed: false },
    { id: "lA", kind: "lamp", x: 590, y: 140, label: "Lampe A" },
    { id: "gA", kind: "ground", x: 780, y: 260, label: "Masse" },
    { id: "fB", kind: "fuse", x: 220, y: 455, label: "Fusible B" },
    { id: "lB", kind: "lamp", x: 410, y: 390, label: "Lampe B" },
    { id: "sB", kind: "switch", x: 590, y: 450, label: "Interrupteur B", closed: false },
    { id: "gB", kind: "ground", x: 780, y: 510, label: "Masse" },
  ],
  wires: [
    { id: "w0", from: "bat:neg", to: "gbat:g", color: "noir" },
    { id: "wA1", from: "bat:pos", to: "fA:a", color: "rouge" },
    { id: "wA2", from: "fA:b", to: "sA:a", color: "rouge" },
    { id: "wA3", from: "sA:b", to: "lA:a", color: "rouge" },
    { id: "wA4", from: "lA:b", to: "gA:g", color: "noir" },
    { id: "wB1", from: "bat:pos", to: "fB:a", color: "rouge" },
    { id: "wB2", from: "fB:b", to: "lB:a", color: "rouge" },
    { id: "wB3", from: "lB:b", to: "sB:a", color: "noir" },
    { id: "wB4", from: "sB:b", to: "gB:g", color: "noir" },
  ],
  annotations: [
    { x: 920, y: 236, text: "Montage A" },
    { x: 920, y: 486, text: "Montage B" },
  ],
};

/** Circuit des projecteurs antibrouillard (schéma X44 07). */
export const ANTIFOG_CIRCUIT: Circuit = {
  parts: [
    { id: "bat", kind: "battery", x: 40, y: 70, label: "Batterie", refs: ["bat"] },
    { id: "gbat", kind: "ground", x: 200, y: 90, label: "Masse batterie" },
    {
      id: "b1016",
      kind: "fusebox",
      x: 230,
      y: 250,
      label: "Élément 1016 · F39 15 A",
      refs: ["el-1016", "fuse-F39", "conn-1016", "voie-S39"],
    },
    { id: "e9p", kind: "splice", x: 520, y: 283, label: "E9P-1", refs: ["splice-E9P-1"] },
    {
      id: "e173",
      kind: "foglamps",
      x: 770,
      y: 260,
      label: "Élément 173",
      refs: ["el-173", "lamps-173", "conn-173", "voie-1", "voie-3"],
    },
    { id: "emg", kind: "splice", x: 560, y: 470, label: "EMG-1", refs: ["splice-EMG-1"] },
    { id: "mg", kind: "ground", x: 840, y: 530, label: "Masse MG", refs: ["masse-MG"] },
  ],
  wires: [
    { id: "wbat", from: "bat:pos", to: "b1016:in", color: "rouge", code: "BAT" },
    { id: "wgbat", from: "bat:neg", to: "gbat:g", color: "noir" },
    { id: "w9pgr", from: "b1016:out", to: "e9p:a", color: "gris", code: "9P", refs: ["wire-9P-GR", "rep-9P-GR"] },
    { id: "w9pba", from: "e9p:b", to: "e173:v1", color: "blanc", code: "9P", refs: ["wire-9P-BA", "rep-9P-BA"] },
    { id: "wmg1", from: "e173:v3", to: "emg:a", color: "noir", code: "MG", refs: ["wire-MG-NO-1", "rep-MG-NO-1"] },
    { id: "wmg2", from: "emg:b", to: "mg:g", color: "noir", code: "MG", refs: ["wire-MG-NO-2", "rep-MG-NO-2"] },
  ],
};
