import raw from "./can-208.json";

/**
 * Extrait d'un enregistrement réel du réseau CAN d'une Peugeot 208 (modèle 2019-2025), publié par comma.ai.
 * Pour chaque identifiant : la trame reçue tous les quarts de seconde pendant 7 s, octets en hexadécimal.
 * Signification des octets : projet opendbc de comma.ai (licence MIT), fichier psa_aee2010_r3.dbc.
 */
const LOG: Record<string, string[]> = raw;

/** Durée entre deux trames de l'extrait, en ms. */
export const TICK = 250;
export type Frame = { id: string; bytes: number[] };

const signed = (n: number) => (n > 0x7fff ? n - 0x10000 : n);

export type NodeId = "boitier" | "moteur" | "freins" | "direction" | "radar";
/** Calculateurs dans l'ordre où ils sont branchés sur les fils, en partant de la prise diagnostic. */
export const NODES: { id: NodeId; name: string; frame: string; /** Octets qui portent l'information. */ used: number[]; read: (b: number[]) => string }[] = [
  { id: "boitier", name: "Boîtier central", frame: "412", used: [6], read: (b) => (b[6] & 0x18 ? "Porte ouverte" : "Portes fermées") },
  { id: "moteur", name: "Moteur", frame: "208", used: [3], read: (b) => `Accélérateur à ${Math.round(b[3] / 2)} %` },
  { id: "freins", name: "Freins", frame: "38D", used: [0, 1], read: (b) => `Vitesse : ${Math.round((b[0] * 256 + b[1]) / 100)} km/h` },
  { id: "direction", name: "Direction", frame: "305", used: [0, 1], read: (b) => `Volant à ${Math.abs(Math.round(signed(b[0] * 256 + b[1]) / 10))}°` },
  { id: "radar", name: "Radar avant", frame: "4F6", used: [1], read: (b) => (b[4] & 0x10 ? `Obstacle à ${b[1]} m` : "Voie libre") },
];

/** Trame envoyée par un calculateur à un instant donné. L'extrait tourne en boucle. */
export function frameAt(id: string, tick: number): Frame {
  const hex = LOG[id][tick % LOG[id].length];
  return { id, bytes: (hex.match(/../g) ?? []).map((h) => parseInt(h, 16)) };
}

/** Octets en hexadécimal, comme sur un analyseur : « 12 6F ». */
export const hex = (bytes: number[]) => bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");

/**
 * Trame de la voiture à l'arrêt, pendant que l'élève agit. On part de la vraie trame et on n'y change
 * que l'information, avec le codage de la 208. `amount` va de 0 (rien) à 1 (action à fond).
 */
export function parkedFrame(id: NodeId, amount: number): number[] {
  const bytes = [...frameAt(NODES.find((n) => n.id === id)!.frame, 0).bytes];
  if (id === "boitier") bytes[6] = (bytes[6] & ~0x18) | (amount > 0 ? 0x08 : 0);
  if (id === "moteur") bytes[3] = Math.round(amount * 200);
  if (id === "freins") {
    const speed = Math.round(amount * 20) * 100;
    bytes[0] = speed >> 8;
    bytes[1] = speed & 0xff;
  }
  if (id === "direction") {
    const angle = Math.round(amount * 90) * 10;
    bytes[0] = angle >> 8;
    bytes[1] = angle & 0xff;
  }
  if (id === "radar") {
    bytes[1] = amount > 0 ? 2 : 0;
    bytes[4] = (bytes[4] & ~0x10) | (amount > 0 ? 0x10 : 0);
  }
  return bytes;
}

/** Les deux fils du réseau, et une borne : un fil au connecteur d'un calculateur. */
export type Wire = "h" | "l";
export const WIRES: Record<Wire, { name: string; color: string }> = {
  h: { name: "CAN H", color: "#2f6fed" },
  l: { name: "CAN L", color: "#23804d" },
};
export type Terminal = { node: NodeId; wire: Wire };

/** Calculateurs dont les trames arrivent à la prise diagnostic, quand le réseau est coupé juste avant l'un d'eux. */
export const received = (cutBefore?: NodeId): NodeId[] => {
  const ids = NODES.map((n) => n.id);
  return cutBefore ? ids.slice(0, ids.indexOf(cutBefore)) : ids;
};
