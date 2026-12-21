import type { PartKind, Terminal, WireColor } from "./types";

export type PartRole = "generateur" | "commande" | "consommateur" | "protection" | "liaison" | "masse";

export type PartDef = {
  kind: PartKind;
  name: string;
  role: PartRole;
  description: string;
  width: number;
  height: number;
  terminals: Terminal[];
  /** Puissance nominale des consommateurs (W). */
  watts?: number;
  /** Calibre des fusibles (A). */
  rating?: number;
};

export const PART_DEFS: Record<PartKind, PartDef> = {
  battery: {
    kind: "battery",
    name: "Batterie 12 V",
    role: "generateur",
    description: "Le générateur : il fournit l'énergie électrique au circuit.",
    width: 140,
    height: 90,
    terminals: [
      { id: "pos", x: 30, y: 0, label: "+" },
      { id: "neg", x: 110, y: 0, label: "−" },
    ],
  },
  switch: {
    kind: "switch",
    name: "Interrupteur",
    role: "commande",
    description: "La commande : il ouvre ou ferme le circuit. Clique dessus pour le basculer.",
    width: 110,
    height: 60,
    terminals: [
      { id: "a", x: 0, y: 30 },
      { id: "b", x: 110, y: 30 },
    ],
  },
  lamp: {
    kind: "lamp",
    name: "Lampe P21W",
    role: "consommateur",
    description: "Le consommateur : lampe 12 V 21 W (type P21W). Elle transforme l'énergie électrique en lumière.",
    width: 80,
    height: 100,
    watts: 21,
    terminals: [
      { id: "a", x: 10, y: 100 },
      { id: "b", x: 70, y: 100 },
    ],
  },
  fuse: {
    kind: "fuse",
    name: "Fusible 15 A",
    role: "protection",
    description: "La protection : il fond si le courant est trop fort (court-circuit).",
    width: 90,
    height: 50,
    rating: 15,
    terminals: [
      { id: "a", x: 0, y: 25 },
      { id: "b", x: 90, y: 25 },
    ],
  },
  ground: {
    kind: "ground",
    name: "Masse",
    role: "masse",
    description: "Le retour masse : la caisse du véhicule est reliée au − batterie. Le courant y retourne.",
    width: 60,
    height: 50,
    terminals: [{ id: "g", x: 30, y: 0 }],
  },
  splice: {
    kind: "splice",
    name: "Épissure",
    role: "liaison",
    description: "Point de raccordement de plusieurs fils dans le faisceau.",
    width: 60,
    height: 24,
    terminals: [
      { id: "a", x: 0, y: 12 },
      { id: "b", x: 60, y: 12 },
      { id: "c", x: 30, y: 24 },
    ],
  },
  fusebox: {
    kind: "fusebox",
    name: "Boîtier fusibles",
    role: "protection",
    description: "Boîtier contenant le fusible F39 (15 A).",
    width: 150,
    height: 90,
    rating: 15,
    terminals: [
      { id: "in", x: 0, y: 45, label: "+BAT" },
      { id: "out", x: 150, y: 45, label: "S39" },
    ],
  },
  foglamps: {
    kind: "foglamps",
    name: "Projecteurs antibrouillard",
    role: "consommateur",
    description: "Les projecteurs antibrouillard (consommateurs).",
    width: 180,
    height: 120,
    watts: 110,
    terminals: [
      { id: "v1", x: 0, y: 35, label: "1" },
      { id: "v3", x: 0, y: 90, label: "3" },
    ],
  },
};

export const ROLE_LABELS: Record<PartRole, string> = {
  generateur: "Générateur",
  commande: "Commande",
  consommateur: "Consommateur",
  protection: "Protection",
  liaison: "Liaison",
  masse: "Masse",
};

export const PALETTE: PartKind[] = ["battery", "switch", "lamp", "fuse", "ground"];

/** Codes couleur des fils (nomenclature constructeur). */
export const WIRE_COLORS: Record<WireColor, { code: string; hex: string; name: string }> = {
  rouge: { code: "RG", hex: "#dc2626", name: "Rouge" },
  noir: { code: "NO", hex: "#1f2937", name: "Noir" },
  gris: { code: "GR", hex: "#9ca3af", name: "Gris" },
  blanc: { code: "BA", hex: "#f1f5f9", name: "Blanc" },
  bleu: { code: "BE", hex: "#2563eb", name: "Bleu" },
  jaune: { code: "JA", hex: "#eab308", name: "Jaune" },
  vert: { code: "VE", hex: "#16a34a", name: "Vert" },
  marron: { code: "MA", hex: "#92400e", name: "Marron" },
};
