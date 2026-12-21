export type ExerciseMeta = {
  id: string;
  niveau: number;
  title: string;
  short: string;
  situation: string;
  objectif: string;
};

export const EXERCISES: ExerciseMeta[] = [
  {
    id: "circuit-simple",
    niveau: 1,
    title: "Câbler un circuit d'éclairage",
    short: "Batterie, interrupteur, lampe P21W, retour masse : câble ton premier circuit et fais-le fonctionner.",
    situation:
      "Une cliente signale que l'éclairage de coffre de son véhicule ne s'allume plus. Avant de chercher la panne, tu dois savoir comment est câblé ce type de circuit : la source (batterie), la protection (fusible), la commande (interrupteur), le consommateur (lampe) et le retour par la masse.",
    objectif: "Câble la lampe pour pouvoir l'allumer et l'éteindre avec l'interrupteur.",
  },
  {
    id: "commande-plus-masse",
    niveau: 2,
    title: "Commande au + ou à la masse",
    short: "Deux montages réels : trouve où se fait la commande, avec l'aide des mesures de tension.",
    situation:
      "Sur véhicule, certains consommateurs sont commandés côté + (l'interrupteur coupe l'alimentation), d'autres côté masse (l'interrupteur coupe le retour). Avant de mesurer, le technicien doit savoir quelle tension il doit trouver aux bornes du consommateur.",
    objectif: "Pour chaque montage, dis si la lampe est commandée au + ou à la masse.",
  },
  {
    id: "parcours-courant",
    niveau: 3,
    title: "Suivre le parcours du courant",
    short: "Du + batterie jusqu'à la masse : suis le courant élément par élément sur le schéma.",
    situation:
      "Un véhicule arrive à l'atelier : les projecteurs antibrouillard ne fonctionnent plus. Tu disposes du schéma constructeur. Pour organiser ton diagnostic, tu reconstitues le trajet du courant sur le schéma : chaque étape est un point de contrôle où tu pourras mesurer.",
    objectif: "Clique sur le schéma, dans l'ordre, chaque élément traversé par le courant, du + batterie à la masse.",
  },
  {
    id: "lecture-schema",
    niveau: 4,
    title: "Lire un schéma constructeur",
    short: "Fusible, consommateur, repères de fils, connecteurs, voies, épissures, masse : repère-les sur un vrai schéma.",
    situation:
      "Les projecteurs antibrouillard ne s'allument toujours pas. Avant de sortir le multimètre, tu dois savoir repérer précisément chaque élément sur le schéma constructeur : fusible, repères de fils, connecteurs, voies, épissures, masse.",
    objectif: "Repère chaque élément demandé sur le schéma constructeur.",
  },
  {
    id: "diagnostic-panne",
    niveau: 5,
    title: "Trouver la panne",
    short: "Au multimètre, localise la panne sur le circuit des antibrouillards : fusible, fil coupé, mauvaise masse…",
    situation:
      "Un client se plaint de ses projecteurs antibrouillard. Comme à l'atelier, tu ne changes pas les pièces au hasard : tu mesures, tu raisonnes avec le schéma, puis tu désignes l'élément en défaut.",
    objectif: "Mesure au multimètre, puis clique sur l'élément ou le fil en panne et valide ton diagnostic.",
  },
];
