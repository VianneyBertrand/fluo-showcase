# Sécurité

Ce que Fluo protège, de qui, et les risques acceptés. Une page au plus.

**27 décembre 2026.** Écrit par Claude d'après le code, `docs/DECISIONS.md` et le design des comptes (27/11/2026).

## Ce que nous protégeons, dans l'ordre

1. **Les réponses des comptes**, celles de Vianney comprises : des mois de travail. Les perdre serait pire que les montrer.
2. **Les adresses e-mail** des comptes.
3. **L'envoi de mails** : que personne ne se serve de fluo.day pour écrire à des inconnus.
4. **Le site en ligne**, et la clé Resend.

Il n'y a ni mot de passe, ni paiement, ni numéro de carte.

## De qui

Des robots et des inconnus ; d'un compte qui voudrait lire celui d'un autre ; d'un ordinateur ou d'un compte volé ; d'une erreur
d'une session Claude. Hors du champ : une attaque professionnelle qui nous vise.

## Où sont les données

| Quoi | Où |
|---|---|
| comptes, sessions, liens, limites d'envoi | base D1 `fluo-accounts` |
| réponses, un fichier par compte | stockage R2 `english-lessons-progress`, `users/<id>/progress.json` |
| réponses sans compte, démo | dans le navigateur, jamais envoyées |

## Les règles

- **Un compte ne lit et n'écrit que ses réponses.** L'identifiant vient de la session, jamais de la demande.
- **Un lien de connexion** sert une fois, 15 minutes. Le serveur n'en garde que l'empreinte, comme pour les sessions.
- **La même réponse** à une demande de lien, que l'adresse ait un compte ou non.
- **Limites d'envoi** : 3 liens par adresse et 10 par adresse IP par heure, 90 par jour en tout.
- **Un aperçu de branche n'a ni base, ni stockage, ni clé** (`previews` dans `wrangler.jsonc`, vérifié par un test). Ne jamais lui
  en donner : il s'ouvre en visiteur. Son adresse est sous `previews.fluo.day`, réservée aux aperçus. `preview_urls` reste à
  `false` : il ouvrirait aussi une seconde adresse publique, sur la vraie base, à chaque version mise en ligne.
- **Aucune clé ni adresse e-mail** dans git, un message, une capture ou un journal. Le cloud n'a aucun secret.
- Une migration de base, une commande `--remote`, `npm run push` ou `migrate-owner` touchent les vraies données : seulement sur
  l'accord de Vianney pour cette fois-là.
- **Une page de Fluo n'appelle que Fluo** (27/12/2026) : les polices sont dans `public/fonts/`, et les en-têtes de
  `scripts/site-headers.mjs` font refuser tout le reste par le navigateur, statistiques de Cloudflare comprises. Un service
  extérieur s'y ajoute seulement si la page Confidentialité le dit.
- Ce que dit `public/privacy.html` est vrai. Un changement de ce qu'on garde change cette page, dans les deux langues.

## Relire de près, ou pas

- **De près, avec `/code-review`** : `lib/handlers.js`, `lib/accounts.js`, `lib/auth.js`, `lib/merge.js`, `lib/store.js`,
  `worker.js`, `migrations/`, `wrangler.jsonc`, et dans l'interface `web/src/data/session.ts`, `saver.ts`, `load.ts`.
- **Un coup d'œil suffit** : un écran, un texte, une couleur, une phrase d'exemple.
