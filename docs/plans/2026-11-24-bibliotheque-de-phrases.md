# Bibliothèque de phrases : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une bibliothèque de phrases de l'oral qu'on parcourt comme la liste des mots, par situation ou par ce qu'on fait, avec quatre listes remplies.

**Architecture:** les réponses aux phrases vivent dans une feuille `progress.phrases` de même forme qu'une feuille de mots (`{ words: { <id>: { status, at } } }`), ce qui permet de réutiliser telles quelles les fonctions de page de `lib/vocab.js`. La bibliothèque (`data/phrases.json`) est construite par un script à partir d'un fichier source rédigé et d'un fichier de relecture. Le calcul vit dans `lib/phrases.js`, le HTML dans `lib/phrase-list.js`, `public/app.js` ne fait que brancher.

**Tech Stack:** JavaScript sans dépendance (modules ES), `node --test`, Worker Cloudflare. Aucun paquet à installer.

**Spec:** `docs/specs/2026-11-24-bibliotheque-de-phrases.md`

## Global Constraints

- Une phrase existe une seule fois ; sa réponse vaut dans toutes les listes où elle sert ; son rang est propre à chaque liste.
- Chaque liste affiche la mention « ordre estimé ».
- Pages de 100. Non touché = connu. Mêmes trois états que les mots (`STATUS` de `lib/vocab.js`).
- Les réponses aux phrases ne se mélangent jamais à celles des mots : `LISTS`, `statusAcross`, `bandStats` ne changent pas.
- Le calcul hors de la page ; la page affiche.
- Texte de l'interface en français, commentaires de code en anglais, comme le reste du dépôt.
- Jamais de corps de texte sous 12 px. Tous les éléments empilés s'alignent sur les mêmes bords gauche et droit, par le conteneur `.col` existant.
- Commits : seulement les fichiers de la tâche, nommés un par un. Jamais `git add -A` ni `git add .` : le dépôt contient des modifications en cours sans rapport (`data/pronunciations.json`, `lib/ipa.js`, `public/style.css`, `scripts/build_pronunciations.py`, `test/ipa.test.js`, `test/pronunciations.test.js`). Pour `public/style.css`, déjà modifié, utiliser `git add -p` et ne prendre que les blocs de la tâche.
- Ne pas déployer (`npm run deploy`) : c'est une décision de Vianney, hors du plan.
- Messages de commit en français, terminés par `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

1. **Onglet resté ouvert sur l'ancienne version** : il réécrit tout `progress.json` sans la feuille des phrases. Attendu : l'écriture est refusée (400), les réponses aux phrases ne sont pas effacées. Test en tâche 1.
2. **Phrase retirée de la bibliothèque alors qu'une réponse existe** : attendu, elle ne compte dans aucun total ni dans les Lacunes, et sa réponse reste enregistrée. Test en tâche 2.
3. **Phrase ajoutée dans une page déjà validée** : la page redevient « à valider » ; la valider ne transforme pas en connues les lacunes déjà là. Test en tâche 2.
4. **Apostrophes, guillemets, `<` dans le texte d'une phrase** (« I didn't catch that ») : attendu, texte échappé, et l'attribut `data-` porte l'identifiant, jamais le texte. Test en tâche 6.
5. **Adresse d'une liste qui n'existe pas** (`#/phrases/situation/inconnue`) : attendu, l'écran de la bibliothèque, pas une page vide. Test en tâche 5 et vérifié en tâche 7.

---

### Task 1 : la feuille de réponses des phrases

**Files:**
- Modify: `lib/vocab.js` (`emptyProgress`, `migrateProgress`, `isValidProgress`)
- Test: `test/vocab.test.js`, `test/handlers.test.js`

**Interfaces:**
- Produces: `progress.phrases` (une feuille `{ words: {} }`), `phraseSheet(progress) -> sheet`, `withPhraseSheet(progress, sheet) -> progress`, exportées par `lib/vocab.js`.

- [ ] **Step 1: écrire les tests qui échouent** dans `test/vocab.test.js`

```js
test('a fresh progress has an empty phrase sheet, apart from the word lists', () => {
  const progress = emptyProgress();
  assert.deepEqual(phraseSheet(progress), { words: {} });
  assert.deepEqual(Object.keys(progress.lists), LISTS);
});

test('answers stored before the phrases are read and written back without loss', () => {
  const stored = { version: 2, lists: { nation: { words: { cat: { status: 'known', at: NOW } } }, subtitles: { words: {} } } };
  const read = migrateProgress(stored);
  assert.deepEqual(read.lists, stored.lists);
  assert.deepEqual(phraseSheet(read), { words: {} });
  assert.equal(isValidProgress(read), true);
});

test('a progress without its phrase sheet is refused: a stale tab must not erase the phrase answers', () => {
  const { phrases, ...stale } = emptyProgress();
  assert.equal(isValidProgress(stale), false);
});

test('a phrase answer never counts as a word answer', () => {
  const progress = withPhraseSheet(emptyProgress(), setStatus(emptySheet(), 'p0001', STATUS.UNKNOWN, NOW));
  assert.equal(statusAcross(progress, 'p0001'), null);
});
```

Dans `test/handlers.test.js`, à la manière des tests PUT existants : un PUT du corps `stale` ci-dessus répond 400 et `storage.write` n'est pas appelé.

- [ ] **Step 2:** `npm test` : les nouveaux tests échouent (`phraseSheet is not a function`).
- [ ] **Step 3: implémenter.** `emptyProgress()` ajoute `phrases: emptySheet()` ; `migrateProgress` l'ajoute quand elle manque (versions 1 et 2) ; `isValidProgress` exige en plus `isValidSheet(value.phrases)` ; `phraseSheet` et `withPhraseSheet` sur le modèle de `sheetOf` et `withSheet`.
- [ ] **Step 4:** `npm test` : tout passe, y compris les tests existants.
- [ ] **Step 5: commit** `git add lib/vocab.js test/vocab.test.js test/handlers.test.js` : « Réponses aux phrases : une feuille à part dans la progression ».

---

### Task 2 : la logique de la bibliothèque

**Files:**
- Create: `lib/phrases.js`, `test/phrases.test.js`

**Interfaces:**
- Consumes: `statusOf`, `STATUS`, `pagesOf`, `validatePage`, `isPageDone`, `selectionFor` de `lib/vocab.js`.
- Produces (tout dans `lib/phrases.js`) :

```js
// library = le contenu de data/phrases.json :
// { families: [{ id, label }], acts: [{ id, family, label, added? }],
//   situations: [{ id, label, shelf }],
//   phrases: [{ id, en, fr, family, act, rank, in: [{ situation, rank, who? }], register?, source }] }
export const KINDS = ['situation', 'family'];
export function listPhrases(library, kind, id)   // -> phrases de la liste, triées par leur rang dans CETTE liste ; [] si inconnue
export function listOrder(library, kind, id)     // -> leurs identifiants, dans le même ordre (ce que prend pagesOf)
export function rankIn(phrase, kind, id)         // -> son rang dans cette liste, ou null
export function whoIn(phrase, kind, id)          // -> 'say' | 'hear' | null (toujours null pour une famille)
export function libraryLists(library, sheet)     // -> [{ kind, id, label, total, seen, unknown }], listes vides exclues, situations puis familles, dans l'ordre du fichier
export function phraseGaps(library, sheet, status = STATUS.UNKNOWN) // -> phrases de ce statut, par rang de famille puis ordre des familles
export function listsOfPhrase(library, phrase)   // -> [{ kind, id, label }] où elle sert : sa famille, puis ses situations
export function libraryErrors(library)           // -> string[] ; vide quand la bibliothèque est cohérente
```

`libraryErrors` signale, une ligne par défaut : identifiant en double ; texte anglais en double (comparé sans casse ni ponctuation finale) ; `fr` vide ; `source` absente ; famille ou acte hors des listes fermées ; acte qui n'appartient pas à la famille de la phrase ; situation inconnue ; `who` autre que `say`/`hear` ; `register` autre que `informal`/`formal` ; dans une liste, rangs qui ne vont pas de 1 à n sans trou ni doublon.

- [ ] **Step 1: écrire les tests qui échouent** dans `test/phrases.test.js`, sur une petite bibliothèque écrite dans le test (2 familles, 2 situations, 5 phrases dont `p2` présente dans les deux situations avec des rangs différents) :

```js
test('one phrase, one answer: marked in one list, it is marked in every list it serves', () => {
  let sheet = emptySheet();
  sheet = validatePage(sheet, listOrder(LIB, 'situation', 'meeting'), ['p2'], NOW);
  for (const { kind, id } of listsOfPhrase(LIB, phrase('p2'))) {
    assert.equal(statusOf(sheet, listOrder(LIB, kind, id).find((x) => x === 'p2')), STATUS.UNKNOWN);
  }
  assert.equal(libraryLists(LIB, sheet).find((l) => l.id === 'user-test').unknown, 1);
});

test('a phrase keeps its own rank in each list', () => {
  assert.equal(rankIn(phrase('p2'), 'situation', 'meeting'), 2);
  assert.equal(rankIn(phrase('p2'), 'situation', 'user-test'), 1);
  assert.deepEqual(listOrder(LIB, 'situation', 'user-test')[0], 'p2');
});

test('validating a page leaves the phrases of other pages untouched', () => { /* p5 n'est dans aucune page validée : statusOf === null */ });

test('an answer to a phrase no longer in the library counts nowhere and stays stored', () => {
  const sheet = setStatus(emptySheet(), 'gone', STATUS.UNKNOWN, NOW);
  assert.equal(phraseGaps(LIB, sheet).length, 0);
  assert.ok(libraryLists(LIB, sheet).every((l) => l.seen === 0));
  assert.equal(statusOf(sheet, 'gone'), STATUS.UNKNOWN);
});

test('a phrase added to a validated page reopens it, and validating again keeps the gaps already there', () => {
  const before = ['p1', 'p2'];
  let sheet = validatePage(emptySheet(), before, ['p2'], NOW);
  const after = [...before, 'p3'];
  assert.equal(isPageDone(sheet, after), false);
  sheet = validatePage(sheet, after, [...selectionFor(sheet, after)], NOW);
  assert.equal(statusOf(sheet, 'p2'), STATUS.UNKNOWN);
});

test('only lists that hold phrases are shown, situations first', () => { /* une famille sans phrase est absente de libraryLists */ });
test('an unknown list is empty rather than an error', () => assert.deepEqual(listPhrases(LIB, 'situation', 'nope'), []));
test('libraryErrors names each defect', () => { /* un cas par défaut de la liste ci-dessus, chacun donne au moins une ligne ; LIB en donne zéro */ });
```

- [ ] **Step 2:** `node --test test/phrases.test.js` : échec (module introuvable).
- [ ] **Step 3: implémenter `lib/phrases.js`** selon les signatures.
- [ ] **Step 4:** `npm test` : tout passe.
- [ ] **Step 5: commit** `git add lib/phrases.js test/phrases.test.js` : « Bibliothèque de phrases : listes, rangs, lacunes, contrôle de cohérence ».

---

### Task 3 : les listes fermées, le script de construction, « Réparer la communication »

**Files:**
- Create: `data/sources/phrases-claude.json`, `data/sources/phrases-review.json`, `scripts/build-phrases.mjs`, `data/phrases.json` (produit), `test/phrases-data.test.js`
- Modify: `package.json` (script `build:phrases`), `scripts/site-files.mjs`

**Interfaces:**
- Consumes: `libraryErrors` (tâche 2).
- Produces: `data/phrases.json` au format `library` de la tâche 2 ; `npm run build:phrases`.

Format du fichier source `data/sources/phrases-claude.json` :

```json
{
  "families": [{ "id": "information", "label": "Donner et demander une information" }],
  "acts": [{ "id": "ask-repeat", "family": "repair", "label": "Faire répéter" }],
  "situations": [{ "id": "meeting", "label": "Réunion", "shelf": "formal-discussion" }],
  "phrases": { "p0001": { "en": "Sorry, could you say that again?", "fr": "Pardon, vous pouvez répéter ?", "family": "repair", "act": "ask-repeat" } },
  "familyOrder": { "repair": ["p0001"] },
  "situationOrder": { "meeting": [{ "id": "p0001", "who": "say" }] }
}
```

L'ordre d'un tableau est le rang. Les identifiants sont `p` + quatre chiffres, attribués à la rédaction, jamais réutilisés ni renumérotés.

Les six familles, avec ces identifiants et ces libellés exacts : `information` « Donner et demander une information », `attitude` « Exprimer une attitude », `action` « Faire faire », `social` « Vie sociale », `discourse` « Organiser sa parole », `repair` « Réparer la communication ».

Les actes : ceux que la spec énumère sous chaque famille ; sous `attitude`, les émotions de GoEmotions utiles à l'oral (la liste complète est dans la spec, avec sa source) ; les six ajouts de Claude portent `"added": true` et se rangent comme la spec le dit. Les huit rayons (`shelf`) : `conversation`, `informal-discussion`, `formal-discussion`, `goal-oriented`, `goods-services`, `information-exchange`, `interview`, `telecom`.

`data/sources/phrases-review.json` : `{ "p0001": { "verdict": "keep" | "drop", "note": "..." } }`. Une phrase `drop` est retirée de `data/phrases.json` et de tous les ordres ; son identifiant reste réservé.

- [ ] **Step 1: écrire `test/phrases-data.test.js`** (balayage des données réelles)

```js
test('the library is coherent: every phrase, every list', () => assert.deepEqual(libraryErrors(library), []));
test('the six families and their labels are the ones decided', () => { /* ids et libellés exacts ci-dessus, dans cet ordre */ });
test('every phrase was written by a named source', () => assert.ok(library.phrases.every((p) => p.source === 'claude')));
test('no dropped phrase is published', () => { /* aucun id de verdict drop dans library.phrases */ });
test('Réparer la communication holds about a hundred phrases', () => {
  const n = listPhrases(library, 'family', 'repair').length;
  assert.ok(n >= 90 && n <= 120, `${n} phrases`);
});
test('the build is up to date with its sources', () => { /* reconstruire en mémoire, comparer à data/phrases.json */ });
```

- [ ] **Step 2:** `node --test test/phrases-data.test.js` : échec (fichier absent).
- [ ] **Step 3: écrire `scripts/build-phrases.mjs`** : lit les deux sources, retire les `drop`, calcule `rank` et `in[].rank` depuis les ordres, ajoute `source: 'claude'`, refuse d'écrire et sort en erreur si `libraryErrors` n'est pas vide (en affichant les lignes) ou si une phrase n'apparaît pas exactement une fois dans l'ordre de sa famille. Exporte une fonction `buildLibrary(source, review)` que le test réutilise. Ajouter `"build:phrases": "node scripts/build-phrases.mjs"` à `package.json` et `'data/phrases.json'`, `'lib/phrases.js'` à `SITE_FILES` (`'lib/phrase-list.js'` s'ajoute en tâche 6, quand le fichier existe).
- [ ] **Step 4: rédiger la famille `repair`** dans le fichier source : 100 à 110 phrases complètes, telles qu'on les dit à l'oral aujourd'hui en anglais américain courant, de la plus courante à la moins courante. Couvrir tous les actes de la famille (dire qu'on n'a pas compris, faire répéter, faire répéter un mot, vérifier qu'on a compris, vérifier qu'on a été compris, demander un mot, se reprendre, faire ralentir, problèmes de son en visio). Variantes seulement quand la formulation change vraiment. Marquer `register` quand ce n'est pas neutre. Traductions en français courant, pas mot à mot.
- [ ] **Step 5: seconde lecture.** Dispatcher un sous-agent neuf avec la liste et cette seule consigne : pour chaque phrase, `keep` ou `drop` avec une note ; `drop` seulement si elle est fausse, mal traduite, ou si un locuteur natif ne la dirait pas ; ne rien retirer pour une question de goût. Écrire le résultat dans `data/sources/phrases-review.json`. Corriger dans la source les traductions signalées fausses plutôt que de retirer la phrase.
- [ ] **Step 6:** `npm run build:phrases` puis `npm test` : tout passe. Si la relecture a fait tomber la liste sous 90, compléter et relire les ajouts.
- [ ] **Step 7: commit** des fichiers créés et de `package.json`, `scripts/site-files.mjs` : « Phrases : listes fermées, construction, Réparer la communication ».

---

### Task 4 : les trois situations

**Files:**
- Modify: `data/sources/phrases-claude.json`, `data/sources/phrases-review.json`, `data/phrases.json` (produit), `test/phrases-data.test.js`

**Interfaces:**
- Consumes: le format et le script de la tâche 3.
- Produces: les situations `meeting` (« Réunion », rayon `formal-discussion`), `user-test` (« Test utilisateur », rayon `interview`), `small-talk` (« Small talk », rayon `conversation`).

- [ ] **Step 1: ajouter les tests**

```js
for (const id of ['meeting', 'user-test', 'small-talk']) {
  test(`${id} holds about a hundred phrases`, () => {
    const n = listPhrases(library, 'situation', id).length;
    assert.ok(n >= 90 && n <= 120, `${n} phrases`);
  });
}
test('repair phrases are shared, not rewritten: each situation reuses at least five of them', () => { /* par situation, ≥ 5 phrases de famille repair, toutes déjà dans la liste repair */ });
test('the user test says who speaks: both sides are there', () => { /* who === 'say' et who === 'hear' présents, aucun null, dans user-test */ });
```

- [ ] **Step 2:** `node --test test/phrases-data.test.js` : les nouveaux tests échouent.
- [ ] **Step 3: rédiger les trois situations**, une centaine de phrases chacune, de la plus courante à la moins courante dans la situation. Avant d'écrire une phrase, chercher si elle existe déjà : si oui, la référencer par son identifiant. Chaque nouvelle phrase reçoit sa famille, son acte, et sa place dans `familyOrder`.
  - **Réunion** : ouvrir, donner et demander un avis, être d'accord ou non, interrompre poliment, garder la parole, recentrer, décider, répartir les suites, conclure ; visio comprise.
  - **Test utilisateur** : `who` obligatoire. Côté animateur (`say`) : accueillir, mettre à l'aise, donner la consigne, faire penser à voix haute, relancer sans influencer, creuser, clore, remercier. Côté participant (`hear`) : hésiter, dire qu'on est perdu, réagir à l'interface, donner un avis.
  - **Small talk** : saluer, demander des nouvelles et y répondre, le week-end, la météo, relancer, réagir (petits mots d'écoute), raconter brièvement, prendre congé.
- [ ] **Step 4: seconde lecture**, même consigne qu'en tâche 3, sur les seules phrases nouvelles.
- [ ] **Step 5:** `npm run build:phrases` puis `npm test` : tout passe.
- [ ] **Step 6: commit** : « Phrases : Réunion, Test utilisateur, Small talk ».

---

### Task 5 : les adresses

**Files:**
- Modify: `lib/route.js`
- Test: `test/route.test.js`

**Interfaces:**
- Produces: `{ view: 'phrases' }` ↔ `#/phrases` ; `{ view: 'phrase-list', kind: 'situation', id }` ↔ `#/phrases/situation/<id>` ; `{ view: 'phrase-list', kind: 'family', id }` ↔ `#/phrases/fonction/<id>`.

- [ ] **Step 1: tests**

```js
test('the phrase library and its lists have their own addresses', () => {
  assert.deepEqual(parseRoute('#/phrases'), { view: 'phrases' });
  assert.deepEqual(parseRoute('#/phrases/situation/user-test'), { view: 'phrase-list', kind: 'situation', id: 'user-test' });
  assert.deepEqual(parseRoute('#/phrases/fonction/repair'), { view: 'phrase-list', kind: 'family', id: 'repair' });
  for (const route of [{ view: 'phrases' }, { view: 'phrase-list', kind: 'family', id: 'repair' }]) assert.deepEqual(parseRoute(formatRoute(route)), route);
});
test('a phrase address we cannot read opens the library', () => {
  for (const hash of ['#/phrases/autre/x', '#/phrases/situation', '#/phrases/situation/a/b', '#/phrases/situation/A B']) assert.deepEqual(parseRoute(hash), { view: 'phrases' });
});
```

- [ ] **Step 2:** échec. **Step 3:** implémenter ; `id` accepté s'il correspond à `/^[a-z0-9-]+$/` (l'existence de la liste se vérifie dans la page, tâche 7, qui renvoie alors à `{ view: 'phrases' }`). **Step 4:** `npm test` passe.
- [ ] **Step 5: commit** `git add lib/route.js test/route.test.js` : « Adresses de la bibliothèque de phrases ».

---

### Task 6 : le HTML des écrans de phrases

**Files:**
- Create: `lib/phrase-list.js`, `test/phrase-list.test.js`
- Modify: `scripts/site-files.mjs` (ajouter `'lib/phrase-list.js'`)

**Interfaces:**
- Consumes: `escapeHtml`, `sayButtonHtml` de `lib/word-detail.js` ; `formatRoute` ; `rankIn`, `whoIn`, `listsOfPhrase` ; `STATUS`.
- Produces:

```js
export function libraryHtml(lists)   // lists = libraryLists(...) ; deux blocs titrés « Où on est » et « Ce qu'on fait »
export function phraseListHtml({ library, kind, id, label, page, pageIndex, pageCount, done, marked, tally, canSpeak })
// page = phrases de la page ; marked = Set d'identifiants dépliés (clics en cours, ou lacunes une fois validée) ; tally = pageTally(...)
export function phraseGapsHtml({ library, toReview, learned, canSpeak })
```

Ce que le HTML doit contenir (les classes sont libres, dans le style existant) :
- **Bibliothèque** : par liste, un lien vers son adresse, son libellé, « N phrases », « N vues » si > 0, « N lacunes » si > 0.
- **Liste** : la mention « ordre estimé » ; une ligne par phrase, un `<button data-phrase="<id>" aria-pressed>` avec le rang dans cette liste et le texte anglais ; sous une phrase marquée, la traduction, le bouton son (`data-say` avec le texte anglais échappé, absent si `canSpeak` est faux), l'acte en étiquette, « tu dis » / « tu entends » si `whoIn` le donne, « familier » / « soutenu » si `register`. En bas : le décompte et « Valider la page », ou « Page suivante », ou un lien « Retour aux phrases » sur la dernière page validée. Consigne en haut : « Touche les phrases avec lesquelles tu n'es pas à l'aise. Les autres seront comptées comme connues. » ; une fois validée : « Page validée. Touche une phrase pour changer ta réponse. »
- **Lacunes** : par phrase, le texte, la traduction, le son, les listes où elle sert (liens), un bouton `data-learn-phrase="<id>"` « Je l'ai apprise » ; les apprises dans un `<details>` « Apprises (N) » avec `data-forget-phrase` « Remettre à réviser ».

- [ ] **Step 1: tests** (sur la petite bibliothèque de la tâche 2, exportée d'un fichier `test/fixtures/phrases.js` partagé)

```js
test('a list says its order is estimated', () => assert.match(html, /ordre estimé/));
test('a marked phrase shows its translation; an unmarked one does not', () => { /* fr de p2 présent, fr de p1 absent */ });
test('the text of a phrase is escaped and the button carries its id, never its text', () => {
  /* phrase « I didn't <catch> "that" » : &lt;catch&gt; présent, <catch> absent, data-phrase="p4" présent */
});
test('the rank shown is the rank in this list', () => { /* p2 : 2 dans meeting, 1 dans user-test */ });
test('who speaks is shown only where the list says so', () => { /* « tu entends » dans user-test, absent dans la famille */ });
test('no sound button on a device that cannot speak', () => { /* canSpeak false : aucun data-say */ });
test('the library shows a count of gaps only when there are some', () => {});
test('a gap names every list it serves', () => {});
```

- [ ] **Step 2:** échec. **Step 3:** implémenter. **Step 4:** `npm test` passe.
- [ ] **Step 5: commit** : « Écrans des phrases : bibliothèque, liste, lacunes (HTML) ».

---

### Task 7 : brancher la page

**Files:**
- Modify: `public/app.js`, `public/index.html`, `public/style.css`

**Interfaces:**
- Consumes: tout ce que produisent les tâches 1, 2, 5, 6 ; `pagesOf`, `nextPageIndex`, `pageTally`, `selectionFor`, `toggled`, `validatePage`, `toggleWord`, `isPageDone`, `setStatus` de `lib/vocab.js`.

- [ ] **Step 1: brancher.**
  - `index.html` : un onglet `<a class="tab" href="#/phrases" data-tab="phrases">Phrases <span id="phrase-gap-count"></span></a>` entre Lacunes et Prononciation.
  - `load()` : charger `/data/phrases.json` avec les listes de mots ; `state.phrases = { library, kind: null, id: null, pageIndex: 0 }`.
  - `applyRoute` : `phrase-list` avec une liste vide ou inconnue → `go({ view: 'phrases' })`. Sinon régler `kind`, `id`, `pageIndex = nextPageIndex(...)`, et `state.selected = selectionFor(phraseSheet(state.progress), page)`.
  - `render()` : `phrases` → `libraryHtml(libraryLists(...))` ; `phrase-list` → `phraseListHtml(...)`, sous l'en-tête partagé (`$('top')`), pas celui de l'exercice. L'onglet Phrases est actif sur les deux vues.
  - Une fonction `commitPhrases(sheet, { now })` à côté de `commit`, qui écrit par `withPhraseSheet` et réutilise la même sauvegarde groupée (`save`, `flush`).
  - Clics : `data-phrase` sur une page non validée bascule `state.selected` (`toggled`) ; sur une page validée, `toggleWord` puis `commitPhrases`. « Valider la page » : `validatePage(sheet, ids, [...state.selected], now())` puis `commitPhrases(..., { now: true })`. `data-say` réutilise `say()`. `data-page` change de page dans la liste.
  - `renderTabs` : `phrase-gap-count` = nombre de `phraseGaps`.
  - `style.css` : une phrase par ligne sur toute la largeur de `.col`, le rang en chiffres alignés à droite dans une colonne fixe, la traduction dépliée alignée sur le texte anglais ; corps ≥ 12 px ; la barre du bas reprend `.actions`.
- [ ] **Step 2:** `npm test` passe (aucun test ne casse).
- [ ] **Step 3: vérifier dans le navigateur** (`npm start`, http://localhost:4321 ; ajouter une entrée `.claude/launch.json` si besoin). Parcours : accueil → onglet Phrases → Réunion → toucher trois phrases dont une de la famille `repair` → la traduction se déplie, le son parle → Valider → ouvrir « Réparer la communication » : la phrase partagée y est déjà marquée → recharger : les réponses sont là → `#/phrases/situation/inconnue` ouvre la bibliothèque → bouton retour du navigateur.
- [ ] **Step 4: vérifier à l'œil, captures à l'appui**, en 1280 px et en 375 px : zoomer sur les bords gauche et droit et confirmer que titre, lignes, traductions dépliées et barre du bas s'alignent ; mesurer par `getComputedStyle` qu'aucun texte n'est sous 12 px ; aucune erreur dans la console.
- [ ] **Step 5: commit** `git add public/app.js public/index.html` et `git add -p public/style.css` (seulement les blocs des phrases) : « Phrases : bibliothèque et listes dans la page ».

---

### Task 8 : les phrases dans les Lacunes, et la documentation

**Files:**
- Modify: `public/app.js` (`renderGaps`, clics), `public/style.css`, `README.md`

**Interfaces:**
- Consumes: `phraseGapsHtml`, `phraseGaps`, `commitPhrases`, `setStatus`.

- [ ] **Step 1:** dans `renderGaps`, sous les mots, un bloc « Phrases » : `phraseGapsHtml({ library, toReview: phraseGaps(library, sheet), learned: phraseGaps(library, sheet, STATUS.LEARNED), canSpeak })`. Il ne dépend pas du choix de liste de mots. Clics `data-learn-phrase` → `STATUS.LEARNED`, `data-forget-phrase` → `STATUS.UNKNOWN`, par `commitPhrases`. Le message « Aucune lacune » des mots ne masque pas le bloc des phrases.
- [ ] **Step 2:** `npm test` passe.
- [ ] **Step 3: navigateur** : une phrase touchée en tâche 7 est dans les Lacunes avec ses listes ; « Je l'ai apprise » la fait passer dans « Apprises » et baisse le compteur de l'onglet ; dans sa liste elle n'est plus dépliée ; revalider la page ne la remet pas en lacune. Capture en 375 px, bords alignés vérifiés au zoom.
- [ ] **Step 4: `README.md`** : un paragraphe « Phrases » dans la section Code, dans le style des autres : ce que c'est, la décision « une phrase, une réponse partout », « ordre estimé », les fichiers (`data/phrases.json`, `scripts/build-phrases.mjs`, sources, relecture), comment ajouter une situation, le renvoi à la spec.
- [ ] **Step 5: commit** : « Phrases dans les Lacunes ; documentation ».
- [ ] **Step 6: bilan pour Vianney**, en trois colonnes : garanti par un test / vu une fois à l'œil / pas vérifié (au moins : naturel réel des phrases, ordre de fréquence, voix sur téléphone).
