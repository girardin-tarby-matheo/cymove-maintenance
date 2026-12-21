export type PartKind =
  | "battery"
  | "switch"
  | "lamp"
  | "fuse"
  | "ground"
  | "splice"
  | "fusebox"
  | "foglamps";

export type WireColor = "rouge" | "noir" | "gris" | "blanc" | "bleu" | "jaune" | "vert" | "marron";

/** Panne cachée : "open" = coupure, "resistive" = mauvais contact (résistance parasite). */
export type Fault = "open" | "resistive";

export type Terminal = { id: string; x: number; y: number; label?: string };

export type Part = {
  id: string;
  kind: PartKind;
  x: number;
  y: number;
  label?: string;
  /** Interrupteur fermé ? */
  closed?: boolean;
  /** Fusible grillé ? */
  blown?: boolean;
  /** Repères du schéma constructeur associés à cet élément. */
  refs?: string[];
  /** Panne cachée (niveau diagnostic). */
  fault?: Fault;
};

export type Wire = {
  id: string;
  /** "partId:terminalId" */
  from: string;
  to: string;
  color: WireColor;
  /** Numéro de fil (ex. "9P"). */
  code?: string;
  refs?: string[];
  /** Panne cachée (niveau diagnostic). */
  fault?: Fault;
};

export type Annotation = { x: number; y: number; text: string };

export type Circuit = { parts: Part[]; wires: Wire[]; annotations?: Annotation[] };
