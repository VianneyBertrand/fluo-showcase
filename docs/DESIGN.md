# Style et ton

Comment Fluo se présente et comment il parle. À lire avant de dessiner ou d'écrire. Le détail de chaque écran est dans le
`docs/DECISIONS.md`, section « Code » ; les goûts de Vianney, dans la compétence `design-ui`.

**27 décembre 2026**, relevé dans l'interface et `docs/DECISIONS.md`. Les valeurs vivent dans `web/src/theme.css` : en cas d'écart, il a
raison. Une correction de Vianney qui change une règle s'ajoute ici, datée.

## L'idée

**Du papier, de l'encre, un surligneur** (Vianney, 26/11/2026).

1. **Le jaune ne veut dire qu'une chose : ce que tu ne connais pas encore.** Un mot, une phrase, un nombre de lacunes. Rien
   d'autre n'est jaune, à part le logo : ni un bouton, ni l'entrée active du menu, ni une mise en avant.
2. **L'anglais est en serif, l'appli parle en sans-serif.** On voit d'un coup d'œil ce qui est à apprendre.
3. **Mots, Phrases, Lacunes et Tests s'ouvrent sur ce qui est fait**, en une phrase : « 3 300 mots lus. 163 surlignés. »
4. **Un dessin montre toujours la même chose** : un trait par mot ou par phrase, à sa vraie longueur. Encre = connu, jaune =
   lacune, vert = appris depuis, pâle = pas encore lu.
5. **Un seul bouton plein par écran** : la prochaine chose à faire.

## Les valeurs

| Rôle | Clair | Sombre |
|---|---|---|
| fond `--paper` | `#ffffff` | `#191918` |
| fond de la barre `--desk` | `#f6f6f3` | `#121211` |
| texte `--ink` | `#1b1b18` | `#ecece6` |
| texte secondaire `--muted` | `#6c6c64` | `#9d9d94` |
| filets `--rule` | `#e9e9e4` | `#2c2c2a` |
| surligneur `--fluo` | `#f4f03c` | `#ece83a` |
| appris `--learned` | `#1e7a52` | `#63c69b` |
| danger `--danger` | `#b3261e` | `#f2877f` |

- **Clair et sombre** suivent l'appareil : toujours regarder les deux. Sur le jaune, le texte reste foncé (`--fluo-ink`), même
  en sombre. Le jaune couvre donc les lettres entières, du haut du « d » au bas du « y » : ce qui dépasse se perd dans le noir
  (Vianney, 27/12/2026).
- **Polices** : Newsreader pour l'anglais, Bricolage Grotesque pour l'interface. Texte de l'appli à 14 px, secondaire à
  12, jamais moins. L'anglais commence à 20 px, un mot appris monte à 44.
- **Tailles de texte** : sept, choisies par Vianney à l'œil le 27/12/2026 à la place de 25 : 12, 14, 16, 20
  (l'anglais), 24, 32, 44. Elles portent un nom dans `web/src/theme.css`. Jamais une huitième sans lui demander.
- **Colonne** de 960 px au plus, marges de 40 px, 32 sous 1 100 px, 16 au téléphone.
- **Boutons** : plein, 36 px de haut, coins de 9 px, à l'encre ; discret, 30 px, coins de 7 px, un filet.
- **Mouvement** : 120 ms pour un survol ; le trait de surligneur se dessine une fois (200 à 260 ms), sur le mot qu'on vient de
  toucher, jamais sur les autres. Tout s'arrête si l'appareil demande moins d'animations.

## Trois formes, une navigation

- **Ordinateur** : barre latérale ; elle reste visible pendant une liste.
- **Sous 1 100 px** : un rail d'icônes.
- **Téléphone, 640 px et moins** : une barre d'onglets en bas ; une liste ouverte prend tout l'écran. La fiche d'un mot est un
  panneau en bas, la moitié de l'écran au plus, sans bloquer la liste derrière.
- **Visiteur** : un bandeau gris en haut de l'écran dit que ses réponses sont seulement sur cet appareil. Dès la première
  réponse, jamais pendant un exercice, et une fois fermé il ne revient pas (27/12/2026).

## Le ton

- **Tu**, en français. Des phrases courtes, des mots qu'on dirait à voix haute.
- **Deux verbes : lire et surligner.** Un mot est « lu », jamais « vu » (Vianney, 27/11/2026, vérifié par un test).
- **Français et anglais, toujours les deux.** L'interface s'ouvre en anglais, même pour un navigateur en français. Ce qui
  apprend quelque chose à un francophone reste en français : le sens d'un mot, la traduction d'une phrase.
- **Exception, les tests de niveau** : l'explication est en anglais, avec « Voir en français » dessous.
- Dire d'où vient un chiffre ou une phrase : « ordre estimé », « phrases écrites par Claude, relues ».
