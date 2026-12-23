export type ExerciseMeta = {
  id: string;
  niveau: number;
  /** Plateau enregistré utilisé par le niveau. */
  board: string;
  title: string;
  short: string;
  /** Qui fait la demande (cliente, chef d'atelier…). */
  qui: "cliente" | "client" | "chef";
  /** La demande, telle qu'on l'entend à l'atelier. */
  demande: string;
  /** Ce que le technicien doit savoir pour y répondre. */
  situation: string;
  objectif: string;
  /** Niveau à part, hors de la progression : ce nom remplace « Niveau N ». */
  extra?: string;
};

export const levelName = (ex: ExerciseMeta) => ex.extra ?? `Niveau ${ex.niveau}`;

export const EXERCISES: ExerciseMeta[] = [
  {
    id: "circuit-simple",
    niveau: 1,
    board: "ex1",
    title: "Câbler un circuit d'éclairage",
    short: "Batterie, interrupteur, lampe P21W, retour masse : câble ton premier circuit et fais-le fonctionner.",
    qui: "cliente",
    demande: "L'éclairage de mon coffre ne s'allume plus.",
    situation:
      "Avant de chercher la panne, tu dois savoir comment est câblé ce type de circuit : la source (batterie), la protection (fusible), la commande (interrupteur), le consommateur (lampe) et le retour par la masse.",
    objectif: "Sur le plateau, câble la lampe pour pouvoir l'allumer et l'éteindre avec l'interrupteur.",
  },
  {
    id: "commande-plus-masse",
    niveau: 2,
    board: "ex2",
    title: "Commande au + ou à la masse",
    short: "Deux montages réels : trouve si l'interrupteur commande la lampe côté + ou côté masse.",
    qui: "chef",
    demande: "Avant de mesurer quoi que ce soit, dis-moi comment ces deux lampes sont commandées.",
    situation:
      "Sur véhicule, certains consommateurs sont commandés côté + (l'interrupteur coupe l'alimentation), d'autres côté masse (l'interrupteur coupe le retour). Savoir reconnaître les deux montages est indispensable avant tout diagnostic.",
    objectif: "Sur le plateau, actionne les interrupteurs, puis dis si chaque lampe est commandée au + ou à la masse.",
  },
  {
    id: "parcours-courant",
    niveau: 3,
    board: "ex4",
    title: "Suivre le parcours du courant",
    short: "Du + batterie jusqu'à la masse : suis le courant élément par élément sur le schéma.",
    qui: "client",
    demande: "Mes antibrouillards ne s'allument plus.",
    situation:
      "Tu disposes du schéma constructeur. Pour organiser ton diagnostic, tu reconstitues le trajet du courant : chaque étape est un point de contrôle où tu pourras mesurer.",
    objectif: "Sur le schéma, clique dans l'ordre sur chaque élément traversé par le courant, du + batterie à la masse.",
  },
  {
    id: "lecture-schema",
    niveau: 4,
    board: "ex3",
    title: "Lire un schéma constructeur",
    short: "Fusible, consommateur, repères de fils, connecteurs, voies, épissures, masse : repère-les sur un vrai schéma.",
    qui: "chef",
    demande: "Les antibrouillards ne marchent toujours pas. Repère-moi chaque élément sur le schéma avant de sortir le multimètre.",
    situation:
      "Fusible, repères de fils, connecteurs, voies, épissures, masse : tu dois savoir les retrouver précisément sur le schéma constructeur.",
    objectif: "Sur le schéma, clique sur chaque élément demandé.",
  },
  {
    id: "diagnostic-panne",
    niveau: 5,
    board: "ex5",
    title: "Trouver la panne",
    short: "Au multimètre, localise la panne sur le circuit des antibrouillards : fusible, fil coupé, mauvaise masse…",
    qui: "client",
    demande: "Mes antibrouillards ne marchent pas bien, vous pouvez regarder ?",
    situation:
      "Comme à l'atelier, tu ne changes pas les pièces au hasard : tu mesures, tu raisonnes avec le schéma, puis tu désignes l'élément en défaut.",
    objectif: "Sur le plateau, mesure au multimètre, puis clique sur l'élément ou le fil en panne et valide ton diagnostic.",
  },
];

/** Niveaux à part : ils ne comptent pas dans la progression du module. */
export const EXTRAS: ExerciseMeta[] = [
  {
    id: "multiplexage",
    niveau: 6,
    extra: "Multiplexage",
    board: "",
    title: "Dépanner un réseau multiplexé",
    short: "La direction est dure, le régulateur ne marche plus : remonte jusqu'à la panne avec un analyseur de trame et un multimètre.",
    qui: "client",
    demande: "La direction est devenue dure et le régulateur ne marche plus.",
    situation: "Sur cette Peugeot 208, les calculateurs communiquent par un réseau de deux fils. L'analyseur de trame montre les messages qui y circulent. Il se branche sur la prise diagnostic.",
    objectif: "Trouve la panne avec l'analyseur, prouve-la au multimètre, puis vérifie ta réparation.",
  },
];
