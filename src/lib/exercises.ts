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
    title: "Construire un circuit électrique simple",
    short: "Générateur, consommateur, interrupteur et liaisons : réalise ton premier circuit.",
    situation:
      "Une cliente signale que l'éclairage de coffre de son véhicule ne s'allume plus. Avant d'intervenir, le technicien doit comprendre comment est organisé un circuit d'éclairage : d'où vient l'énergie, ce qui la consomme et ce qui la commande.",
    objectif:
      "Réaliser un circuit comprenant un générateur, un consommateur, un interrupteur et les liaisons électriques, puis le faire fonctionner.",
  },
  {
    id: "commande-plus-masse",
    niveau: 2,
    title: "Commande par le + ou par la masse",
    short: "Deux montages, deux façons de commander une lampe : identifie-les.",
    situation:
      "Sur un véhicule, certains équipements sont commandés en coupant l'alimentation positive (+), d'autres en coupant la masse (−). Pour diagnostiquer une panne, le technicien doit savoir où se trouve la commande.",
    objectif: "Identifier, pour chaque montage, si le consommateur est commandé par le + ou par la masse.",
  },
  {
    id: "lecture-schema",
    niveau: 3,
    title: "Lire un schéma électrique automobile",
    short: "Repère liaisons, consommateurs, fusibles, repères de fils, connecteurs, voies et éléments.",
    situation:
      "Un véhicule arrive à l'atelier : les projecteurs antibrouillard ne fonctionnent plus. Le technicien dispose du schéma électrique constructeur. Avant de mesurer, il doit savoir le lire.",
    objectif:
      "Repérer sur un schéma professionnel les liaisons électriques, consommateurs, protections, repères de fils, connecteurs, numéros de voies et numéros d'éléments.",
  },
  {
    id: "parcours-courant",
    niveau: 4,
    title: "Reconstituer le parcours du courant",
    short: "Du + batterie jusqu'à la masse : classe les éléments dans l'ordre de passage du courant.",
    situation:
      "Les projecteurs antibrouillard du véhicule ne s'allument toujours pas. Pour organiser son diagnostic, le technicien reconstitue le trajet du courant sur le schéma : chaque étape est un point de contrôle possible.",
    objectif:
      "À l'aide du schéma électrique, reconstituer le parcours du courant électrique en partant du + batterie jusqu'au point de masse.",
  },
];
