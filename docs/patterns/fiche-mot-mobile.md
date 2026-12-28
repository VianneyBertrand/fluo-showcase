# Fiche de mot au toucher, depuis une grille, sur mobile web

Date du scout : 2026-11-15. Périmètre : une fiche de détail (prononciation, traduction, exemple, synonymes, bouton « je le connais finalement ») ouverte en touchant un mot d'une grille de 100 mots (2 colonnes), pendant qu'on continue à parcourir et toucher la grille. Web mobile, HTML/CSS/JS sans framework.

Légende : [V] vérifié dans la source citée · [I] inférence de ma part, non sourcée · [?] non vérifié.

---

## 1. Ce que disent les références

### Material Design 3 : bottom sheets (m3.material.io/components/bottom-sheets/guidelines)
Page lue le 2026-11-15, sans date de publication visible.
- [V] Standard : « co-exist with the screen's main UI region and allow for simultaneously viewing and interacting with both regions, especially when the main UI region is frequently scrolled or panned. » Usage : contenu qui complète le contenu principal (exemples donnés : lecteur audio, infos de lieu au-dessus d'une carte).
- [V] Modal : « disabling all other app functionality », jusqu'à confirmation, fermeture ou action requise. Adapté à un menu ou un dialogue simple. Fermeture : toucher le fond assombri (scrim), glisser vers le bas, bouton de fermeture, toucher une action. Hauteur initiale plafonnée à 50 % de l'écran.
- [V] Poignée (optionnelle) : on peut la faire glisser ou la toucher pour changer la hauteur. « Sheets should be able to cycle through preset heights and close completely without dragging. Selecting the drag handle should toggle through preset heights or close the sheet. » Si plusieurs hauteurs sans poignée, il faut une alternative à un seul pointeur.
- [V] Une feuille standard plein écran affiche une icône de repli dans une app bar. Les feuilles « should be scrollable when their content exceeds the initial viewable height », indépendamment du reste de l'écran.
- [V] Sur mobile compact, la feuille prend toute la largeur.

### Apple HIG : Sheets (developer.apple.com/design/human-interface-guidelines/sheets)
Page lue le 2026-11-15, journal des modifications : dernière mise à jour 24 mars 2026.
- [V] « In iOS and iPadOS, a sheet can be either modal or nonmodal. When a nonmodal sheet is onscreen, people use its functionality to affect the parent view without dismissing the sheet. » Exemple Apple : panneau de format dans Notes.
- [V] « Use a nonmodal view when you want to present supplementary items that affect the main task in the parent view. »
- [V] Crans (detents) : deux crans système, large (plein) et medium (environ la moitié), plus des crans personnalisés. « Consider supporting the medium detent to allow progressive disclosure. »
- [V] « Include a grabber in a resizable sheet » : on la glisse ou on la touche pour passer d'un cran à l'autre, et elle fonctionne avec VoiceOver.
- [V] « Support swiping to dismiss a sheet. People expect to swipe vertically to dismiss. »
- [V] « Display only one sheet at a time. » Les feuilles servent aux tâches courtes ; pour un flux long, préférer le plein écran.
- [V] Le HIG ne donne pas de détail sur le défilement du contenu de la feuille, ni sur le fait de continuer à toucher le contenu derrière. [?] Le comportement « arrière-plan interactif jusqu'à tel cran » vient de l'API (WWDC 2021, session 10063), pas du HIG. Je ne l'ai pas lu à la source.

### Apple HIG : Maps (developer.apple.com/design/human-interface-guidelines/maps), mis à jour déc. 2024 pour les place cards
- [V] « Keep the location on your map visible when displaying a place card. » Transposition pour nous : le mot touché doit rester visible au-dessus de la fiche [I].
- [V] Sur iPhone, la place card s'affiche comme une feuille depuis le bord bas. Dans les exemples d'indoor maps, une carte « minimisée » reste en bas pendant qu'on utilise la carte. [?] Je n'ai pas pu vérifier les crans exacts d'Apple Maps ni si la carte reste interactive au plus petit cran dans l'app Plans elle-même.

### Nielsen Norman Group : « Bottom Sheets: Definition and UX Guidelines » (nngroup.com/articles/bottom-sheet/)
Publié le 11 juin 2023, donc hors de la fenêtre 2024-2026. À prendre comme référence de fond, pas comme actualité.
- [V] Modal : bloque l'arrière-plan, fond sombre, pour ce qu'il faut résoudre avant de continuer. Non modal : l'utilisateur continue d'interagir avec l'arrière-plan (exemple : déplacer une carte en regardant le détail d'un lieu). « Use sheets for short interactions », « nonmodal when they need to see the background ».
- [V] Prévoir un bouton Fermer (X) visible : la poignée est facile à rater, et la croix aide aussi lecteurs d'écran et clavier. Prévoir aussi Retour / geste retour.
- [V] Risque de défilement : un glissé vers le bas pendant qu'on fait défiler le contenu de la feuille peut la fermer par accident.
- [V] Ne pas empiler plusieurs feuilles. Ne pas remplacer de vraies pages par des feuilles. Pas de contenu long ou complexe.
- [V] Le bas de l'écran n'est pas la zone la plus facile à atteindre : NN/g juge l'argument d'accessibilité au pouce « largement incorrect », le milieu de l'écran est le plus facile. Donc ne pas justifier la feuille basse par la zone du pouce.

---

## 2. Produits réels : ce que j'ai pu et pas pu vérifier

| Produit | Vérifié | Source |
|---|---|---|
| Kindle (liseuses récentes) | [V] appui long sur un mot, une fenêtre de définition s'affiche, un onglet « More » (enregistrer, Wikipédia, traduire), fermeture en touchant en dehors ou par la croix. [?] Sur l'appli téléphone : une source dit qu'un simple toucher suffit, non recoupée. Un billet de 2026 dit que « full definition » a disparu de la fenêtre des nouveaux logiciels : source unique, non vérifiée. Forme (carte centrée, bas de page) non établie. | guidingtech.com/how-to-use-dictionary-in-kindle, blog.the-ebook-reader.com (2026-04-03), résumé de recherche, sources tierces |
| Apple Books / iOS | [V partiel] sélection du mot, menu « Look Up », carte de définition. [?] Crans et interactivité du texte derrière non vérifiés (pas de page officielle trouvée). | discussions.apple.com (communauté, tierce) |
| Google Maps | [V partiel] la doc Material dit que la feuille persistante garde le détail du lieu pendant qu'on déplace la carte. Un résumé de développeur (non officiel) décrit : lieu touché, feuille à mi-hauteur, glissable vers le haut ou le bas, contenu qui s'enrichit à chaque cran. [?] Rien de première main de Google. | proandroiddev.com (Maps-style sheet), BottomSheetBehavior (developer.android.com) |
| Apple Plans | [?] Non vérifié au-delà du HIG Maps ci-dessus. | |
| Duolingo | [V partiel] mots soulignés en pointillé, touchables pour un indice, une bulle sous le mot avec la traduction ; l'indice ne compte pas contre le score (sources secondaires). [?] Ce n'est pas une feuille basse ; aucune doc Duolingo trouvée. | bootcamp.uxdesign.cc, eltabbjournal.com (secondaires) |
| Readlang | [V partiel] clic sur un mot ou glissé sur une phrase pour traduire ; barre d'outils réduite sur mobile. Des utilisateurs jugent le style « popover » peu distinct du remplacement dans le texte. [?] Pas de feuille basse documentée. | forum.readlang.com, blog.readlang.com |
| LingQ, Language Reactor | [?] Rien de vérifiable sur le toucher mobile. | |

Conclusion honnête sur ce point : je n'ai trouvé aucune source première qui décrive précisément « feuille non modale sur une liste qu'on continue à toucher » pour un produit d'apprentissage de vocabulaire. La preuve la plus solide vient des design systems (Material standard, Apple nonmodal), pas de produits de langue.

---

## 3. Recommandation pour cette appli

Panneau bas non modal, un seul à la fois, à contenu court. Pas de fond assombri, pas de plein écran.

Pourquoi :
- Material dit que « standard » existe pour voir et manipuler les deux zones en même temps quand la zone principale est souvent défilée. Apple dit la même chose du nonmodal. Votre geste principal est de toucher des mots de la grille : un fond assombri ou un modal casse la boucle (fermer, toucher, rouvrir) [I].
- Le contenu de la fiche est court (une ligne de traduction, un exemple, quelques synonymes, un bouton). NN/g : feuilles pour interactions courtes ; le plein écran est pour les flux longs (Apple).
- Le modal Material est pensé pour « menu / dialogue simple », avec fermeture au scrim. Ici le toucher « ailleurs » doit être l'action principale (sélectionner un autre mot), pas fermer. À éviter.

### Règles d'ergonomie

1. **Hauteur : deux états, pas de scroll-snap.** État normal : hauteur du contenu, plafonnée à environ 45-50 dvh [I, aligné sur le 50 % de M3 et le medium d'Apple]. Si le contenu dépasse (beaucoup de synonymes), défilement interne. Un seul cran supplémentaire (plus haut) est optionnel : à ajouter seulement si la fiche s'allonge. Plein écran : non.
2. **Poignée + croix.** Poignée en haut, zone tactile d'au moins 44 px de haut [I, norme habituelle ; non vérifiée ici]. Glisser vers le bas ferme ; toucher la poignée alterne entre hauteurs ou ferme (M3). Croix visible dans l'en-tête, parce que la poignée est peu repérée (NN/g). Échap ferme aussi (voir section 4).
3. **Toucher un autre mot = remplacer le contenu de la fiche, sans la fermer ni en empiler une deuxième** (Apple : une feuille à la fois ; NN/g : pas d'empilement). Le nouveau mot est surligné, l'ancien reste surligné s'il est « inconnu ». Transition courte du contenu, pas de fermeture-réouverture.
4. **Garder le mot touché visible.** Au moment d'ouvrir ou de changer de mot, si sa carte est sous la fiche, faire défiler la grille pour la remonter au-dessus. Ajouter en bas de la grille un espace égal à la hauteur de la fiche, pour que les derniers mots restent atteignables (Apple Maps : garder le lieu visible [V], transposition [I]).
5. **Zone du pouce.** Le bouton « je le connais finalement » et la croix : à portée du pouce mais sans empiéter sur la zone du geste glissé. NN/g invalide l'argument « le bas est plus facile » : ne pas déplacer des contrôles en bas pour cette raison, mais l'action principale de la fiche peut y rester par cohérence [I].
6. **Défilement interne sans entraîner la page.** Voir section 4. Seule la zone de contenu défile ; l'en-tête (poignée + croix) ne défile pas, et un glissé dessus doit piloter la feuille (fermer), jamais la page.
7. **Éviter les fermetures accidentelles** (NN/g) : le glissé de fermeture ne part que de la poignée/en-tête, pas du contenu qui défile.

### Clavier / lecteur d'écran
- [V] APG « modal dialog » : le focus entre dans le dialogue, Tab y reste, Échap ferme, le focus revient à l'élément déclencheur ; `aria-modal` seulement si le reste est vraiment bloqué. Cette page ne décrit pas le non-modal. [?] Pas de source sur la gestion du focus d'une feuille non modale.
- [I] Proposition : fiche non modale = ne pas piéger le focus ; le mot touché reste le déclencheur ; une région nommée (`aria-label` avec le mot) ; annoncer l'ouverture sans voler le focus de la grille (ex. `aria-live="polite"` sur le titre) ; un vrai bouton Fermer ; Échap ferme et rend le focus au mot. À tester avec VoiceOver sur iPhone.
- [V] MDN : toujours un bouton de fermeture explicite, c'est le plus robuste pour tous.

---

## 4. Techniques web et support (à confirmer sur un iPhone réel)

Support Safari iOS (caniuse, lu le 2026-11-15) :

| Fonction | Safari iOS | Remarque |
|---|---|---|
| `overscroll-behavior` | 16.0 (caniuse) ; iOS 14.5-15.8 « désactivé par défaut » | Notes de version Safari 16 : « Added support for Overscroll Behavior ». MDN dit que l'effet de rebond peut subsister avec `contain` (seul `none` le supprime). |
| `dvh` / `svh` / `lvh` | 15.4 | |
| `touch-action` | partiel 9.3, complet 13 | Les valeurs supportées ne sont pas détaillées par caniuse [?]. |
| scroll-snap | 11 | |
| `<dialog>` | 15.4 | MDN : « Baseline Widely available » depuis mars 2022. |
| attribut `popover` | 17.0 | |

### Cause probable de votre bug [I, non reproduite]
Une fiche `position: fixed; overflow-y: auto` fait chaîner le défilement vers la page quand (a) le contenu atteint le haut ou le bas de la fiche, (b) le contenu ne dépasse pas la hauteur (rien à défiler, tout le geste passe à la page), ou (c) le doigt est sur une zone non défilante (poignée, en-tête). MDN : `overscroll-behavior: contain` « prevents scrolling from continuing outside the scroll container » et sert aussi pour un conteneur sans débordement.

### Recette
1. Zone défilante de la fiche : `overflow-y: auto; overscroll-behavior-y: contain; -webkit-overflow-scrolling: touch` (ce dernier n'est plus nécessaire sur iOS récent [?], non vérifié). C'est le correctif direct du bug, supporté dès iOS 16.
2. En-tête (poignée + croix) : `touch-action: none` et gestion du glissé en JS (pointer events) pour fermer ou changer de hauteur. MDN : `none` désactive pan et zoom sur l'élément ; les valeurs de l'élément et de ses ancêtres s'intersectent jusqu'au premier conteneur défilant. Attention : ne pas mettre `touch-action: none` sur toute la fiche (bloquerait le défilement interne ; recommandation d'un blog tiers, openreplay.com, et cohérent avec MDN).
3. Hauteur : `max-height: 50dvh` avec repli `50vh` pour iOS < 15.4. Ajouter `padding-bottom: env(safe-area-inset-bottom)` [I].
4. Risque connu : WebKit bug 243452 (août 2022) : `overscroll-behavior` ignoré sur un élément sans contenu qui déborde. Son état actuel dans WebKit n'est pas établi [?] (un commentaire de 2025 parle d'un correctif côté Chromium). Parade [I] : si le contenu ne déborde pas, intercepter `touchmove` (non passif) sur la fiche et appeler `preventDefault()` quand `scrollHeight <= clientHeight`. À tester.
5. Autre bug WebKit signalé en juin 2024 : sur iOS 16, `overscroll-behavior: none` ou `contain` ne désactive pas le « pull to refresh » (bug 275947, état NEW dans ma lecture). Concerne la page, pas la fiche.
6. Ne pas verrouiller le défilement de la page quand la fiche est ouverte : le non-modal veut au contraire que la grille reste défilable. Les techniques de « body scroll lock » (position: fixed sur le body) sont pour les modaux ; elles sont à éviter ici [I]. Un fil de la communauté Shopify (iOS 26) rapporte que position fixed, dvh, safe-area et `overscroll-behavior: contain` combinés ne règlent pas tous les cas de défilement d'arrière-plan : pas de correctif unique garanti, d'où test sur appareil.
7. Crans : le scroll-snap est faisable mais n'est pas le mécanisme standard d'une feuille ; pour deux hauteurs, des classes CSS + transition de `height`/`transform` suffisent. Le scroll-snap n'a pas de source qui le recommande pour cet usage [?].
8. Élément `<dialog>` : `dialog.show()` donne un dialogue non modal (reste interactif, exposé `aria-modal="false"`) ; `showModal()` rend le reste inerte et ajoute un `::backdrop` (MDN). Échap ne ferme pas un `show()` par défaut ; `closedby` existe mais je n'ai pas pu vérifier son support Safari [?]. Utilisable à partir d'iOS 15.4. Alternative : un simple `<aside>` ou `<section role="region" aria-label>`, sans les comportements de `<dialog>`. Je n'ai pas de source qui tranche entre les deux ; `<dialog>.show()` est cohérent avec la sémantique non modale.
9. `popover` : `popover="manual"` n'a ni fermeture au toucher extérieur ni Échap automatiques (MDN), mais il exige iOS 17 : à écarter pour la portée de support [I].

---

## 5. À éviter ici

- **Feuille modale avec fond assombri** : contredit le besoin (toucher d'autres mots tout de suite). Material la réserve aux menus et dialogues simples ; Apple et NN/g réservent le modal à ce qu'il faut résoudre avant de continuer.
- **Plein écran** : trop lourd pour un contenu court, perd la grille.
- **Fermeture en touchant ailleurs (light dismiss)** : ici toucher ailleurs, c'est choisir un autre mot. Ne pas mettre `closedby="any"` ni `popover="auto"`.
- **Empiler une feuille par mot touché.**
- **Verrouiller le body** comme pour un modal.
- **`touch-action: none` sur toute la fiche.**
- **Justifier le bas de l'écran par la zone du pouce** (NN/g).

## 6. Directions pour l'explorateur

**A. Fiche compacte, un seul état (la plus simple, à faire en premier).**
Feuille basse non modale, pleine largeur, `max-height: 50dvh`, coins hauts arrondis, ombre légère, pas de fond assombri. En-tête fixe : poignée centrée (zone de 44 px) à gauche du titre le mot, croix à droite. Zone de contenu : prononciation avec bouton audio, traduction, exemple, synonymes, bouton « je le connais finalement ». Défilement interne avec `overscroll-behavior-y: contain`. La grille reçoit `padding-bottom` égal à la hauteur de la fiche et fait défiler le mot touché au-dessus de la fiche. Toucher un autre mot remplace le contenu avec un fondu court. Fermeture : croix, glissé vers le bas depuis l'en-tête, Échap. États : chargement (le contenu apparaît avec le mot, sans attente si les données sont locales), mot sans exemple ou sans synonymes (sections masquées), erreur audio (bouton désactivé avec libellé).

**B. Deux crans (aperçu + détail).**
Cran bas : en-tête + traduction + bouton « je le connais finalement » (environ 25-30 dvh). Cran haut : tout le contenu (jusqu'à 60 dvh). Toucher la poignée alterne entre les deux, glisser la déplace ; glisser vers le bas depuis le cran bas ferme. Garder l'état du cran entre deux mots touchés. Avantage : plus de grille visible ; coût : plus de JS et un geste à découvrir (poignée, M3 et Apple). À choisir seulement si la fiche A cache trop de grille en test.

**C. Fiche attachée au mot (bulle), sans feuille.**
Sur les deux colonnes, une bulle ancrée sous ou au-dessus du mot touché (modèle Duolingo décrit par des sources secondaires). Contenu réduit à traduction + prononciation + bouton. Risque : la bulle est tronquée sur la colonne de droite et le contenu long (exemple, synonymes) ne tient pas ; Apple Maps lui-même ne l'utilise sur iPhone que sous forme de feuille. Je la mentionne comme variante à comparer, pas comme recommandation.

---

## 7. Ce que je n'ai pas pu vérifier

- Le texte exact des crans et du comportement « arrière-plan interactif » dans Apple (HIG muet ; la source est la session WWDC 2021 10063, non lue).
- Le comportement exact de Kindle sur téléphone, d'Apple Books (carte et hauteur), d'Apple Plans (crans, carte interactive), de Google Maps (sources de développeurs seulement).
- Rien de vérifiable sur LingQ, Language Reactor, ni sur une feuille basse chez Duolingo ou Readlang.
- La date de dernière mise à jour de la page Material 3 ; NN/g date de 2023.
- Le support Safari iOS de `closedby` sur `<dialog>`, et les valeurs de `touch-action` supportées sur iOS.
- Que `overscroll-behavior: contain` règle votre bug sur votre iPhone, notamment quand le contenu ne dépasse pas : à tester sur appareil (cf. WebKit bug 243452).
- Les règles de focus et d'annonce pour une feuille non modale (aucune source trouvée, proposition [I]).

## Sources

- https://m3.material.io/components/bottom-sheets/guidelines
- https://developer.apple.com/design/human-interface-guidelines/sheets (version .md lue)
- https://developer.apple.com/design/human-interface-guidelines/maps (version .md lue)
- https://www.nngroup.com/articles/bottom-sheet/
- https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior
- https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- https://caniuse.com/css-overscroll-behavior
- https://caniuse.com/viewport-unit-variants
- https://caniuse.com/css-snappoints
- https://caniuse.com/css-touch-action
- https://caniuse.com/dialog
- https://caniuse.com/mdn-html_global_attributes_popover
- https://developer.apple.com/documentation/safari-release-notes/safari-16-release-notes.md
- https://bugs.webkit.org/show_bug.cgi?id=243452
- https://bugs.webkit.org/show_bug.cgi?id=275947
- https://community.shopify.dev/t/cart-drawer-shows-page-under-bottom-bar-background-scroll-how-to-fix-ios-safari-iphone-ios-26/22737
- https://blog.openreplay.com/stop-page-scrolling-dialog-open/
- https://proandroiddev.com/building-a-google-maps-style-bottom-sheet-with-jetpack-compose-eccc1f3cf578
- https://www.guidingtech.com/how-to-use-dictionary-in-kindle/
- https://blog.the-ebook-reader.com/2026/04/03/how-to-open-the-full-dictionary-on-kindles-with-newer-software/
- https://bootcamp.uxdesign.cc/language-learning-with-duolingo-the-interaction-and-instruction-ed5ac0029332
- https://forum.readlang.com/t/popover-and-review-summary-seem-to-be-missing/4973
