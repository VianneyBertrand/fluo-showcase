---
name: design-ui
description: Concevoir, améliorer ou juger une interface à l'exigence de Vianney, pour ses applis et ses prototypes. À lire avant de créer ou modifier un écran, une page, un composant, du CSS, une maquette, une couverture ou une illustration d'interface, et quand il demande un avis ou des idées. Contient ses goûts et ses refus, la recherche de références, l'anti-slop, l'alignement et la typographie.
---

> `docs/DESIGN.md` et les décisions de `docs/DECISIONS.md` passent avant `references/gouts.md`.

# Design d'interface

But : un écran qu'il valide au premier coup d'œil, parce que les défauts qu'il voit toujours ont déjà été corrigés.

Projet de client : son design system passe avant tout, goûts compris. Proto fonctionnel : lire aussi `proto`, pour la
logique de l'objet. Texte d'une page qui vend : lire aussi `copywriting`.

## L'ordre de travail

1. Lire `references/gouts.md`, puis les décisions visuelles du projet (son `CLAUDE.md`, sa page d'état).
2. Regarder l'écran actuel en capture, téléphone et ordinateur, avant d'en parler.
3. Écran nouveau ou qui ne convainc pas : partir de références (plus bas). Simple réglage : passer à la suite.
4. Faire, sur l'aperçu, avec le vrai contenu.
5. Relire avec la grille, corriger, puis montrer une capture et une recommandation.

Pour un travail visuel, pas de suite de tests : changer, regarder, montrer.

## Éviter le design généré (anti-slop)

- Pour la direction visuelle, suivre la compétence `frontend-design` (Anthropic, installée le 14/12/2026).
- Le design system du client passe avant tout. L'anti-slop porte alors sur la mise en page et les textes de l'interface, pas sur la marque.
- **Ses goûts et ce qu'il refuse : lire `references/gouts.md` avant tout travail visuel sur un de ses projets**, et y ajouter
  chaque nouvelle correction, datée.

## Partir de vraies références (Mobbin)

Vianney le demande souvent. Le faire sans qu'il le demande quand l'écran est
nouveau, quand il vend quelque chose, ou quand il doute que l'écran soit moderne ou professionnel. Pas pour un réglage.

1. Regarder d'abord **notre** écran, en capture, téléphone et ordinateur, et dire en une phrase ce qui ne va pas. Sans
   ce constat, on ramène de jolies images qui ne répondent à rien.
2. Une ou deux recherches ciblées : `search_screens` (un écran), `search_sections` (une section de site),
   `search_flows` (un parcours). Décrire le type d'écran et de produit, pas un style. Limite de 8 à 10 résultats.
3. Regarder les images, pas seulement les titres. Garder deux ou trois références, avec leur lien `mobbin_url`.
4. Dire ce qu'elles ont en commun, ce qu'on prend, et **ce qu'on ne prend pas** parce que ça ne nous ressemble pas.
5. Proposer **une** direction, montrée avec notre vrai contenu. S'inspirer d'une structure, jamais recopier un écran.

Mobbin montre ce que font les autres, pas ce qui vend : ne pas promettre un résultat à partir d'une capture. Si la réponse
contient un `ai_usage_notice` ou une erreur d'accès, la montrer telle quelle.

## Relire avant de montrer

Sur la capture, téléphone puis ordinateur, se poser ses questions à lui :

1. Le logo est-il trop gros ? Le texte important trop petit ?
2. Quelque chose est-il hors de l'axe, isolé sur un bord, coupé ?
3. Que peut-on retirer : étiquette, doublon, image qui redit le texte ?
4. Le titre se lit-il d'un coup, même en petit ?
5. Voit-on ce que la personne y gagne et quoi faire ensuite ?
6. Est-ce que ça pourrait être le site de n'importe qui ?

Corriger, puis montrer. Si j'ai vu une amélioration hors de la demande, la proposer en une phrase, une seule, sans la faire.

## Alignement

- Dans une pile d'éléments, tous s'alignent sur les mêmes bords gauche et droit de leur conteneur.
- Un seul conteneur parent porte la marge horizontale ; jamais de marges horizontales différentes entre éléments frères.
- Si un enfant a besoin de place (ex. débordement d'un curseur), marge verticale seulement.
- Avant de dire que c'est fini : tracer une ligne verticale le long des bords gauche et droit, chaque élément doit la toucher. Capture zoomée à l'appui.

## Typographie

- Jamais moins de 12 px pour le texte courant et les libellés. Une police à chasse fixe paraît plus petite à taille égale : en tenir compte.
- Police à chasse fixe : pas par défaut (`frontend-design` la classe parmi les tics d'IA). Seulement si le proto le justifie (outil de réglage, données techniques), et alors 12 px minimum pour les libellés, 11 px pour le texte secondaire (valeurs de curseur, compteurs).
