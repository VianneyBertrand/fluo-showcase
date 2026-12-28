# Fiche d'un mot : panneau mobile, synonymes et contraires

Décidé avec Vianney le 15/11/2026. Les sources ci-dessous viennent de deux recherches documentaires faites ce jour-là (résumés d'études lus, pas les textes complets, sauf Nation 2000 et Webb 2007).

## Ce qui est décidé

- **Sur téléphone, la fiche est un panneau en bas, non bloquant**, la moitié de l'écran au plus : on continue à faire défiler et à toucher la liste derrière. Détail et sources d'ergonomie : `docs/patterns/fiche-mot-mobile.md`.
- **Synonymes et contraires pour le plus de mots possible**, sans rien afficher de non vérifié : seconde source (Open English WordNet), relecture de chaque candidat, accord des deux sources à défaut.
- **D'abord le sens affiché ; à défaut, ceux d'un autre sens de la fiche, avec ce sens indiqué.**
- **Les mots déjà connus en premier**, les lacunes en dernier et surlignées.

## Pourquoi « connus en premier »

- Un mot qui a un synonyme déjà connu s'apprend un peu mieux (effets faibles) : Webb 2007, https://www2.hawaii.edu/~readfl/rfl/October2007/webb/webb.pdf
- Apprendre ensemble des mots proches encore inconnus ralentit (mots artificiels) : Tinkham 1997, https://journals.sagepub.com/doi/10.1191/026765897672376469 ; Waring 1997, https://eric.ed.gov/?id=EJ547530
- L'interférence joue quand les deux mots sont mal établis ; une fois l'un connu, le contraste devient utile : Nation 2000, http://whaaales.com/Nation2000.pdf

## Ajouté le 15/11/2026 au soir, à la demande de Vianney

1. Trois phrases d'exemple au lieu d'une : une seule phrase n'apporte rien de mesurable par rapport à la paire mot-traduction (Webb 2007, https://eric.ed.gov/?id=EJ803465) ; trois phrases font apprendre la collocation (Webb & Kagimoto 2009, https://doi.org/10.1002/j.1545-7249.2009.tb00227.x). Tatoeba d'abord ; Claude complète (choix de Vianney), phrases signalées sur la fiche.
2. Une icône son par phrase : lire en écoutant aide le lien forme-sens (Uchihara et al., https://onlinelibrary.wiley.com/doi/full/10.1111/modl.12775).
3. Traduction des phrases cachée jusqu'au toucher : avis de Nation, https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/paul-nations-publications/publications/documents/foreign-language_1125.pdf
4. Formes irrégulières (wept, mice, better) et étiquette « Surtout à l'écrit » (mesure de `lessons/plan.md`).

## Pistes notées, pas faites

1. Le registre familier (informal) : avis d'expert (Nation, « contraintes d'usage »), aucune étude d'efficacité trouvée.
2. Signaler les mots proches du français : cognats plus faciles à apprendre (De Groot & Keijzer 2000, https://onlinelibrary.wiley.com/doi/10.1111/0023-8333.00110), mais pas de source de données fiable pour le faire.

## Non vérifié

- Le défilement interne du panneau sur un vrai iPhone (ancien bug WebKit 243452 : `overscroll-behavior` ignoré quand le contenu ne déborde pas ; d'où le blocage du glissé en JavaScript dans ce cas).
- Le taux de faux synonymes d'Open English WordNet n'a pas été mesuré à part ; c'est la relecture qui filtre.

## Sens de fiche relus (15/11/2026)

Les rédacteurs des phrases avaient signalé une quarantaine de fiches dont le premier sens était rare, vieilli ou faux ; un test grossier en signalait 168 de plus. Ces 258 fiches ont été relues une à une (verdicts de Claude, à la demande de Vianney) : 154 corrigées, 100 gardées, 4 ignorées (formes ou noms propres : coursed, femme, mayflower, palp). Exemples : tasty « élégant » → délicieux ; disparage « mésalliance » → dénigrer ; entree « hors-d'œuvre » → plat principal ; atm « en ce moment » → distributeur de billets ; pundit « pandit » → expert, commentateur.

Pour chaque fiche corrigée : le sens est dans `data/sources/sense-review.json` (« relecture du 15/11/2026 »), ses phrases rédigées dans `data/sources/examples-claude.json`, ses synonymes jugés pour l'ancien sens ont été retirés et relus pour le nouveau (532 candidats, 124 retenus). Prononciations et formes suivent le nouveau sens à la reconstruction.

Choix des relecteurs à connaître : tablet = tablette tactile (pas le comprimé) ; blowout = victoire écrasante ; chivalry = galanterie ; met, pursed, wells corrigés vers le sens de la forme (passé de meet, etc.).
