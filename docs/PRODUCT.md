# Produit

Pour qui est Fluo, ce qu'il promet, ce qu'il ne fait pas. À lire avant d'ajouter un écran ou une fonction.

**27 décembre 2026**, tiré du `docs/DECISIONS.md` et de `docs/specs/2026-11-27-comptes-et-accueil.md`. « Vianney » et une date : sa
décision. « Claude » : écrit par Claude, à corriger s'il le faut.

## En une phrase

> Surligne ce qui te manque.

Pas un cours, un relevé : on passe en revue les 10 000 mots anglais les plus fréquents et les phrases qu'on dit vraiment,
on surligne ce qu'on ne connaît pas, et on ne travaille que ça (Vianney, 26/11/2026).

## Pour qui

1. **Des francophones qui se débrouillent déjà en anglais**, pas seulement des gens de la tech (Vianney, 27/11/2026).
2. **Vianney lui-même**, chaque jour : son but est d'être sûr de son B2, puis d'atteindre le C1. C'est le premier
   utilisateur réel, et ses réponses comptent.
3. **Le recruteur qui vient du portfolio** : il doit pouvoir essayer sans rien donner. C'est la démo, `/?demo`.

## Ce qu'on donne

| | La question à laquelle ça répond |
|---|---|
| **Mots**, deux listes de 10 000 | « où en est mon vocabulaire, et quels mots me manquent ? » |
| **Phrases**, 2 375, par situation, intention ou tournure | « comment ça se dit vraiment ? » |
| **Lacunes et Apprendre** | « qu'est-ce que je travaille maintenant, et est-ce que je le sais ? » |
| **Tests B2 et C1** | « est-ce que je tiendrais à un test de niveau ? » |
| **Prononciation** | « comment lire ce mot ? » |

## Ce qu'on promet

- **On commence tout de suite, sans compte.** Le compte se propose une fois qu'il y a quelque chose à garder, jamais avant.
- **Une réponse n'est jamais perdue**, d'un appareil à l'autre, ni en créant un compte.
- **C'est le lecteur qui tranche** : « Je l'ai appris » n'est jamais décidé à sa place.
- **Les chiffres sont honnêtes** : une estimation dit qu'elle en est une, avec sa source. Pas de série de jours : l'appli ne
  garde que la date de la dernière réponse, un historique serait faux.
- **Un test ne dit jamais quelle règle est en jeu** avant la réponse (Vianney, 19/12/2026).

## Ce qu'on ne fait pas

Décidé pour cette étape, le 27/11/2026 : ni paiement, ni connexion Google, ni autre langue maternelle, ni partage ou classement
entre comptes, ni mail de relance.

**Avant tout paiement** : la liste des sous-titres (SUBTLEX-US) serait sous licence non commerciale. À régler d'abord.

## Comment savoir si ça marche

La seule question : **est-ce que des inconnus reviennent ?** `npm run stats` compte les comptes créés et ceux qui sont revenus
sept jours plus tard ou après. Aucun outil de mesure tiers. Le prix se discutera seulement si la réponse est oui.

## Pas encore

- La page d'accueil publique, qui dit ce que fait Fluo : décrite, pas encore dessinée. C'est à Vianney de trancher son
  apparence. Aujourd'hui, un inconnu arrive directement dans le tableau de bord vide.
- Tests : compréhension écrite et orale, chronomètre, erreurs reprises dans les Lacunes.
- Prononciation : la leçon n'existe qu'en français.

## Comment décider (Claude)

1. Est-ce que ça risque de perdre ou de montrer une réponse ? Alors non.
2. Est-ce que ça aide à trouver ce qui manque, ou à l'apprendre ? Sinon, à quoi bon.
3. Peut-on enlever quelque chose à la place ?
4. Est-ce que ça se comprend au téléphone, à une main, en quelques minutes ?
