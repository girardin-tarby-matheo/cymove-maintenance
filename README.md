# CyMoVe · Atelier électricité automobile

Simulations interactives pour les élèves de Bac Pro Maintenance des véhicules : un **plateau de câblage** où l'on
manipule de vrais éléments (batterie, fusible, interrupteur, lampes, masse, épissures), à côté du **schéma
électrique** correspondant.

## Exercices (progression)

1. **Câbler un circuit d'éclairage** : glisser-déposer générateur, consommateur, interrupteur et fils ; vérifications automatiques.
2. **Commande au + ou à la masse** : deux montages à manipuler, identification de la commande avec le schéma.
3. **Parcours du courant** : cliquer sur le schéma, dans l'ordre, chaque élément traversé du + batterie à la masse ; le trajet se colore et la fiche de chaque étape se remplit.
4. **Lire un schéma automobile** : repérer sur le schéma constructeur (projecteurs antibrouillard X44 07) fusible, consommateur, fils, repères, connecteurs, voies, éléments, épissures, masse.
5. **Trouver la panne** : 5 pannes cachées sur le circuit des antibrouillards (fusible, fil coupé, épissure, lampes, mauvaise masse) à localiser au multimètre (pointes rouge et noire), après une courte prise en main.

**Pour aller plus loin, multiplexage** : une seule voiture à dépanner, du symptôme à la réparation. L'analyseur de trame CAN montre où chercher, le multimètre prouve la coupure, et l'essai routier rejoue un vrai enregistrement de Peugeot 208.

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

Données CAN : `src/lib/can-208.json` est un extrait de 7 s d'un enregistrement réel d'une Peugeot 208 publié par comma.ai (jeu de test d'openpilot, route `6a7075a4fdd765ee/0000004e--1f612006dd`), limité à 5 trames, sans les trames d'identité du véhicule. Signification des octets : projet [opendbc](https://github.com/commaai/opendbc) (licence MIT, © comma.ai).

Logos : `public/logos/` (CyMoVE dans l'en-tête) et `public/logos/partenaires/` (bandeau défilant des partenaires et institutions en pied de page).
