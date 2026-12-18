# CyMoVe · Atelier électricité automobile

Simulations interactives pour les élèves de Bac Pro Maintenance des véhicules : un **plateau de câblage** où l'on
manipule de vrais éléments (batterie, fusible, interrupteur, lampes, masse, épissures), à côté du **schéma
électrique** correspondant.

## Exercices (progression)

1. **Construire un circuit simple** : glisser-déposer générateur, consommateur, interrupteur et fils ; vérifications automatiques.
2. **Commande par le + ou par la masse** : deux montages à manipuler, affichage des tensions, identification.
3. **Lire un schéma automobile** : repérer sur le schéma constructeur (projecteurs antibrouillard X44 07) fusible, consommateur, fils, repères, connecteurs, voies, éléments, épissures, masse.
4. **Parcours du courant** : classer les éléments du + batterie à la masse, puis animer le trajet sur le schéma et le plateau.

Le plateau simule réellement le circuit (calcul des tensions et courants) : lampes qui s'allument, courant animé,
fusible qui fond en cas de court-circuit.

## Démarrage

```bash
npm install
npm run dev
```

## Structure

```text
src/
  components/            Composants React (plateau, éléments, exercices)
  components/schematics/ Schéma constructeur et symboles normalisés
  lib/                   Types, catalogue d'éléments, moteur électrique, circuits préréglés
  store/                 Store Zustand (plateaux et progression, sauvegardés dans le navigateur)
  pages/                 Routes Astro
```

Stack : Astro + React + Zustand + Tailwind CSS.
