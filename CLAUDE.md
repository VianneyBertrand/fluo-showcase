# Fluo

L'appli d'anglais de Vianney, en ligne sur https://fluo.day : on surligne les mots et les phrases qu'on ne connaît pas,
et on ne travaille que ceux-là. Pour des francophones qui se débrouillent déjà en anglais.

`lib/` (la logique, partagée avec le serveur), `worker.js` (Cloudflare, en ligne), `server.js` (la même chose en local).
Node 22 ou plus. L'interface est dans `web/` : React, TypeScript, Vite, Tailwind, shadcn (`docs/DECISIONS.md`, « Refonte de l’interface »).
`public/` garde ce qui est servi tel quel : polices, icône, page Confidentialité.

## À lire selon la tâche

| Avant de… | Lire |
|---|---|
| changer ce que fait l'appli, ajouter un écran | `docs/PRODUCT.md`, puis la section concernée de `docs/DECISIONS.md` |
| toucher à un écran, du CSS, un texte de l'interface | `docs/DESIGN.md`, compétence `design-ui` |
| toucher aux comptes, aux réponses, aux mails, à `wrangler.jsonc` | `docs/SECURITY.md` |
| changer les mots, traductions, exemples, phrases | la fin de `docs/DECISIONS.md` (chaque fichier de `data/` a son script) |

`docs/DECISIONS.md` garde **toutes les décisions, datées** : long, à chercher par mot-clé, jamais à lire en entier. Une décision
nouvelle s'y ajoute dans la même pull request, avec sa date et sa raison. Si une demande contredit une
décision écrite, le dire en une phrase avant de commencer.

## Règles

- Partir de `main` à jour, une branche `claude/<sujet>` par tâche.
- **Mettre en ligne, pousser ou fusionner `main` : seulement sur le oui de Vianney pour ce changement précis.** Un ordre explicite de mise en ligne vaut ce oui : tout faire ensuite, jusqu'au contrôle de fluo.day.
- **Une réponse ne se perd jamais.** Elle change, elle ne s'efface pas ; deux appareils se fusionnent (`lib/merge.js`).
  Tout changement du format de `progress` lit encore l'ancien, avec un test.
- Tout texte de l'interface s'écrit en français dans le code, passe par `t()`, et a son anglais dans `lib/i18n-en.js`.
  Un test échoue s'il en manque un ; `node scripts/i18n-keys.mjs` donne la liste.
- Un fichier nouveau de `public/` ou `data/` demandé par la page se déclare dans `scripts/site-files.mjs`. Sinon il ne
  marche nulle part. `lib/` et `web/` n'en ont pas besoin : Vite les embarque.
- Dans `web/` : chercher un composant avant d'en créer un (`npm run storybook` les montre tous), et lui écrire ses stories ; couleurs et tailles seulement dans `web/src/theme.css` ; pas de
  code copié. `npm run check` le refuse : corriger le code, jamais la règle.
- `lib/` reste sans navigateur : les calculs y sont, `web/` ne fait qu'afficher. Une décision tranchée devient un
  test qui la nomme.
- Ne jamais éditer à la main un fichier construit de `data/` : corriger sa source dans `data/sources/`, puis relancer son
  script.
- Les vraies réponses ne sont pas dans le dépôt et ne servent jamais d'exemple. Pour des écrans remplis : `/?demo`.
- Compétences d'Addy Osmani (`addy-front-end:…`) : elles guident la façon d'écrire le code. En cas
  de désaccord, les règles de Fluo passent devant : `design-ui` et `docs/DESIGN.md` pour l'apparence, `verify` pour ce qui se
  teste, `/code-review` avant la mise en ligne (la relecture d'Addy s'y ajoute pour un gros changement, sans la remplacer),
  `docs/DECISIONS.md` pour noter une décision.

## Avant de dire « fini »

Compétence `verify`. Un réglage visuel ou un mot corrigé se regarde, il ne se teste pas. Un écran ou
un composant : `quick` sur les écrans touchés. `full` seulement pour l'enregistrement, les comptes, le Worker, les données, un
composant partagé partout, ou un gros changement avant sa mise en ligne (Vianney, 27/12/2026).

## Mise en ligne

Worker Cloudflare `fluo`, sur fluo.day seul. GitHub et Cloudflare sont reliés depuis le 27/12/2026 : **pousser ou
fusionner `main` met fluo.day en ligne**, après les tests (`npm test` puis `npx wrangler deploy`, chez Cloudflare). Toute
autre branche ne donne qu'un aperçu. Une migration de base (`migrations/`) ne part jamais avec : elle s'applique à part,
avant, sur son oui.
