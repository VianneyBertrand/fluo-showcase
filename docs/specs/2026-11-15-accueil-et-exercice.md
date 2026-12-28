# Deux écrans : accueil et exercice

Décidé avec Vianney le 15/11/2026.

## Pourquoi

Une seule page empilait le graphique des tranches, les explications et l'exercice : on ne savait plus où l'on était. L'outil doit ressembler à une application d'exercice : un écran pour choisir, un écran pour répondre.

## Ce qui est décidé

- **Accueil** (`#/`) : bouton Reprendre (la page où l'on en était), choix de la liste, graphique des tranches, explications et score de la tranche sélectionnée, bouton pour l'ouvrir. Cliquer une barre la sélectionne, ne lance pas l'exercice.
- **Exercice** (`#/exercice/<liste>/<tranche>`) : pleine page. En-tête fixe avec retour, liste et tranche, score de la page et de la tranche, pages précédente et suivante, une pastille par page (validée, en cours, à faire). En dessous, seulement les mots et le bouton de validation collé en bas. Le défilement mot à mot reste un mode de l'exercice, sous le même en-tête.
- **Lacunes** (`#/lacunes`) et **Prononciation** (`#/prononciation`) : accessibles depuis l'accueil, pas depuis l'exercice.
- Chaque écran a son adresse : le bouton retour du navigateur ou du téléphone revient à l'écran précédent.
- Même structure sur ordinateur et sur téléphone.

## Ce qui ne change pas

Les réponses, les taux, la règle « non cliqué = connu », les fiches de mots, le format enregistré. Un clic dans l'exercice met toujours à jour les barres de l'accueil et le compteur de lacunes : ils lisent les mêmes réponses.

## Autres pistes écartées

- Tout garder sur une page avec des sections repliables : ne règle pas « où suis-je ».
- Ouvrir l'exercice dès le clic sur une barre : on ne pourrait plus lire les explications d'une tranche sans la lancer.

## Calculs hors de la page

`lib/route.js` (adresse ↔ écran), `pageSteps`, `pageTally`, `resumeBand` dans `lib/vocab.js`. La page ne fait qu'afficher.
