# Comptes et page d'accueil

Brouillon du 27/11/2026, à valider par Vianney. Ce qui est marqué **(décidé)** a été tranché avec Vianney dans la conversation du 27/11 ; ce qui est marqué **(proposition)** est un choix de Claude, à corriger.

## Pourquoi

Aujourd'hui, fluo.day n'a qu'une porte : le mot de passe de Vianney (`APP_PASSWORD`), derrière lequel il n'y a qu'une progression, la sienne (`progress.json` dans R2). Personne d'autre ne peut s'en servir pour de vrai ; la démo (`/?demo`) ne montre que des réponses inventées.

Vianney veut pouvoir partager Fluo : que n'importe qui puisse s'en servir avec ses propres réponses. Le but de cette étape n'est pas de gagner de l'argent, mais de **savoir si des inconnus reviennent**. Si oui, on parlera prix (et on réglera d'abord la licence de SUBTLEX-US, voir Contraintes).

## Pour qui

- **(décidé)** Des francophones qui se débrouillent déjà en anglais, pas seulement les gens du produit et de la tech. Tout ce que Fluo apprend (sens des mots, traduction des phrases, leçon de prononciation) est écrit pour un francophone. D'autres langues maternelles : plus tard, peut-être, un autre projet.
- **(décidé)** L'interface s'ouvre en anglais à la première visite, même pour un navigateur en français (immersion, et lisible d'emblée par un employeur anglophone). Le choix FR est gardé sur l'appareil. Fait et en ligne le 27/11 (commit b017c57). La page d'accueil suit la même règle.
- Deux publics voient fluo.day : la personne qui veut s'en servir (la cible), et le recruteur qui vient du portfolio (il doit pouvoir essayer sans rien donner : la démo reste).

## Objectifs, non-objectifs, anti-objectifs

Objectifs :
- Quelqu'un arrive sur fluo.day, comprend ce que fait Fluo, commence tout de suite sans compte, et peut créer un compte pour garder ses réponses.
- Ses réponses le suivent d'un appareil à l'autre une fois connecté.
- Vianney sait combien de comptes existent et combien reviennent.

Non-objectifs (pour cette étape) : paiement, abonnement ; connexion avec Google ; autres langues maternelles ; application mobile ; partage ou classement entre comptes ; e-mails de relance ou newsletter.

Anti-objectifs (ce qui serait un échec même si ça marche) :
- Demander un e-mail avant que la personne ait vu ce que Fluo lui apporte.
- Perdre une réponse : en créant un compte, en se connectant sur un deuxième appareil, ou pour Vianney en passant du mot de passe à son compte.
- Qu'un compte puisse lire ou modifier les réponses d'un autre.
- Que fluo.day devienne une machine à envoyer des mails à des inconnus (quelqu'un qui tape l'adresse d'un autre en boucle).

## Approches considérées

**Où l'on commence**
1. Compte d'abord : l'accueil demande un e-mail avant tout. Simple à construire, mais c'est l'anti-objectif n° 1.
2. **(décidé)** Sans compte d'abord : le visiteur commence le relevé tout de suite, ses réponses restent dans son navigateur ; Fluo propose le compte une fois la première estimation affichée, et ses réponses passent dans le compte.

**Comment on se connecte**
1. **(décidé)** Lien par e-mail : on tape son e-mail, on clique sur le lien reçu. Pas de mot de passe, donc pas de « mot de passe oublié ». Il faut un service d'envoi de mails.
2. « Continuer avec Google » : un clic, pas de mail. Écarté pour l'instant : configuration Google, et exclut qui ne veut pas l'utiliser. À ajouter plus tard si l'inscription coince.
3. E-mail et mot de passe : écarté. Il faut quand même des mails (mot de passe oublié) et stocker des mots de passe ; le plus de travail pour le moins de confort.

## Le parcours

```
fluo.day  ── page d'accueil (EN par défaut) : ce que fait Fluo, « Start », « Try the demo », « Log in »
   │
   ├─ Start ──► l'appli, sans compte, réponses vides, gardées dans ce navigateur
   │              └─ première page validée → première estimation → proposition de compte (non bloquante)
   │                    └─ e-mail → lien reçu → connecté ; ses réponses du navigateur passent dans le compte
   │
   ├─ Try the demo ──► la démo actuelle (réponses inventées), inchangée — le lien du portfolio
   │
   └─ Log in ──► e-mail → lien reçu → connecté sur cet appareil
```

## Les objets, d'où ils viennent, où ils réapparaissent

### Les réponses (`progress`, format version 2 inchangé)

- **Viennent de** : le navigateur pour un visiteur sans compte ; le serveur pour un compte (un fichier par compte dans R2).
- **Bougent quand** : on touche un mot ou une phrase, on valide une page, on apprend une lacune, comme aujourd'hui.
- **Réapparaissent** : tableau de bord, Mots, Phrases, Lacunes, badge du menu, tunnel d'apprentissage. Rien ne change dans ces écrans : ils lisent `state.progress` quelle que soit sa provenance.
- **Trois rangements, jamais mélangés** (proposition) : réponses du visiteur (`localStorage`, clé à part de celle de la démo), réponses de la démo (`fluo-demo-progress`, inchangé), réponses d'un compte (serveur). Ouvrir la démo ne touche jamais aux réponses du visiteur, et inversement.
- **Les réponses d'un compte ne sont jamais gardées dans le navigateur** (proposition) : toujours lues sur le serveur. Après « Se déconnecter », le navigateur ne garde rien du compte ; la personne suivante sur le même appareil repart de zéro.
- **Deux appareils ne s'effacent jamais** (proposition) : chaque enregistrement est fusionné sur le serveur avec ce qui y est déjà, réponse par réponse, la plus récente gagnant (la même règle que ci-dessous). Une réponse n'est jamais retirée, seulement changée (`setStatus`, `validatePage`, `toggleWord` dans `lib/vocab.js` ne font que poser un statut daté), donc la règle suffit.
- Les réponses du visiteur peuvent être effacées par le navigateur lui-même (Safari efface le stockage d'un site non visité depuis un moment). C'est accepté : le rappel « Saved on this device only » le dit, et la proposition de compte arrive tôt.

### Le passage des réponses du navigateur vers un compte

C'est le moment où une réponse peut se perdre. Règle **(proposition)** :
- À la connexion, si ce navigateur a des réponses de visiteur, elles sont **fusionnées** avec celles du compte, réponse par réponse : pour un même mot ou une même phrase, la réponse la plus récente gagne (chaque réponse porte déjà sa date, `at`). Les pages validées suivent la même règle.
- La fusion a lieu à toute connexion depuis ce navigateur, par « Start » puis le compte comme par « Log in ». Sur un appareil partagé, les réponses de visiteur iraient au compte qui se connecte : risque accepté pour ce test.
- Une fois la fusion enregistrée sur le serveur, les réponses de visiteur sont effacées du navigateur (sinon elles seraient refusionnées à chaque connexion).
- Si l'envoi échoue, rien n'est effacé ; on réessaie au prochain chargement.
- Cas couverts par des tests : compte vide + visiteur (tout passe) ; compte rempli + visiteur vide (rien ne bouge) ; les deux remplis sur des mots différents (union) ; même mot, deux réponses (la plus récente).

### Le compte

- **Contient** : un identifiant, l'e-mail (en minuscules), la date de création, la date de dernière visite.
- **Vient de** : la première connexion par lien avec un e-mail inconnu crée le compte (il n'y a pas d'« inscription » distincte de « connexion » : même formulaire, même mail).
- **Réapparaît** : dans un petit menu « Compte » (l'e-mail, « Se déconnecter », « Supprimer mon compte ») ; dans le compteur de Vianney (voir Mesurer).
- **Se supprime** : « Supprimer mon compte » efface le compte, ses sessions et ses réponses, après confirmation. Irréversible, et dit comme tel.

### Le lien de connexion

- Valable 15 minutes, une seule fois (proposition). Le serveur n'en garde qu'une empreinte (hash), jamais le lien en clair.
- Ouvrir le lien affiche une page avec un bouton « Log in » ; c'est ce clic qui consomme le lien et crée la session (proposition). Sinon les messageries qui ouvrent les liens d'avance pour les vérifier le brûleraient avant la personne.
- La session est créée dans le navigateur où le lien est ouvert, pas forcément celui où l'e-mail a été tapé (lien ouvert sur le téléphone : connecté sur le téléphone). Accepté.
- Le mail est court, en anglais ou en français selon la langue de l'interface au moment de la demande (le navigateur l'envoie avec l'e-mail).
- Limites contre l'abus (proposition) : 3 liens par adresse e-mail par heure, 10 par adresse IP par heure. Au-delà, un message dit d'attendre. L'adresse IP vient de l'en-tête `CF-Connecting-IP` (absent en local : pas de limite par IP en local). Pas de captcha (Turnstile) pour l'instant ; à ajouter si des abus apparaissent. Le formulaire répond toujours « Check your inbox », que l'adresse ait un compte ou non (ne pas révéler qui est inscrit).

### La session

- Un cookie `HttpOnly; Secure; SameSite=Lax`, valable un an, qui contient un identifiant aléatoire ; le serveur garde son empreinte et le compte auquel il appartient.
- « Se déconnecter » efface la session de cet appareil seulement.
- Remplace le cookie actuel tiré du mot de passe commun.

### La page d'accueil

- **(proposition)** Une page statique à `/`, rapide et lisible par les moteurs de recherche ; l'appli passe à `/app`. `/?demo` (le lien déjà sur le portfolio) redirige vers `/app?demo`.
- Si ce navigateur a une session ou des réponses de visiteur, `/` envoie directement dans l'appli : on ne remontre pas l'accueil à quelqu'un qui s'en sert. Proposition : le Worker regarde le cookie de session sur `/` et redirige vers `/app` ; un petit script en haut de l'accueil redirige s'il trouve des réponses de visiteur, ou une adresse de l'ancienne forme (`/#/lacunes`… → `/app#/lacunes`), pour que les anciens favoris marchent.
- Contenu (proposition, en anglais par défaut, FR par la bascule) : la promesse (« Highlight what you're missing. »), pour qui (« for French speakers who already get by in English »), comment ça marche en trois temps (lire, surligner, apprendre ses lacunes), un aperçu visuel (le dessin des tranches du tableau de bord), « Start », « Try the demo », « Log in », et en pied de page les sources des données et la confidentialité.
- **L'apparence se décide en maquettes avant d'être codée** (dossier `maquettes/`) : c'est à Vianney de trancher.

### La proposition de compte dans l'appli

- Apparaît une fois la première page validée (c'est là qu'existe la première estimation), sous l'estimation du tableau de bord et en bas de l'exercice : « Create a free account to keep your answers. » Non bloquante, refermable.
- Tant qu'il n'a pas de compte, un rappel discret reste en bas de la barre latérale (là où la démo affiche « Démo ») : « Saved on this device only ».

## Côté serveur

- **(proposition)** D1 (base SQL de Cloudflare) pour les comptes, les sessions, les liens et les compteurs d'abus. R2 garde les réponses, une par compte (`users/<id>/progress.json`). Les limites gratuites de D1 (5 millions de lignes lues et 100 000 écrites par jour) dépassent de loin ce test.
- Routes : demander un lien ; ouvrir un lien (crée la session, renvoie vers `/app`) ; se déconnecter ; qui suis-je ; lire et enregistrer les réponses (celles du compte connecté seulement) ; supprimer son compte.
- Les gestionnaires restent partagés entre le serveur local et le Worker, comme aujourd'hui (`lib/handlers.js`), avec le stockage donné en paramètre pour les tests.
- En local (`npm start`), aucun mail n'est envoyé : le lien s'affiche dans le terminal.

## Envoi des mails

**(décidé)** Resend, offre gratuite. Le code passe par une seule fonction d'envoi, pour pouvoir changer de service sans toucher au reste ; la clé Resend est un secret du Worker. Les deux possibilités comparées le 27/11/2026 :
- **Resend** (retenu) : 3 000 mails par mois et 100 par jour gratuits, un domaine ([tarifs](https://resend.com/docs/knowledge-base/what-is-resend-pricing)). Suffisant pour le test.
- **Cloudflare Email Sending** : intégré au Worker, sans clé à gérer, mais réservé à l'offre Workers payante (5 $/mois minimum) et en bêta publique depuis avril 2026 ([annonce](https://developers.cloudflare.com/changelog/post/2026-04-16-email-sending-public-beta/)).

Expéditeur : une adresse de fluo.day (par exemple `hello@fluo.day`), ce qui demande de déclarer le domaine chez le service choisi (enregistrements DNS chez Cloudflare).

## Ton compte, Vianney

- Ton `progress.json` actuel devient les réponses de ton compte (ton e-mail), par un script lancé une fois avant la mise en ligne (proposition) : il crée ton compte dans D1 et copie `progress.json` vers `users/<ton id>/progress.json` dans R2, par Wrangler, sans passer par un mail. L'ancien `progress.json` reste dans R2 comme sauvegarde jusqu'à ce que tu aies vérifié.
- Ordre : sauvegarde (`npm run pull`, commit), migration, puis mise en ligne du nouveau Worker. Le mot de passe commun (`APP_PASSWORD`, `/api/login`) disparaît avec cette mise en ligne.
- `npm run pull` / `push` passent déjà par Wrangler et non par le mot de passe : ils visent simplement le fichier de ton compte.

## Mesurer

Le but est de savoir qui revient. **(proposition)** Un script `npm run stats` qui lit D1 et affiche : comptes créés par semaine, et parmi eux combien sont revenus au moins une fois 7 jours ou plus après leur création. Rien dans l'interface, aucun outil d'analyse tiers. Les créations sont comptées dans une table à part, sans e-mail : supprimer un compte efface tout ce qui le concerne, mais le chiffre « comptes créés cette semaine-là » reste juste.

## Contraintes

- **RGPD** : on stocke des e-mails. Il faut une page de confidentialité courte (ce qui est gardé, pourquoi, combien de temps, comment le supprimer) et la suppression du compte. Pas de cookie autre que la session, donc pas de bandeau de cookies.
- **Licences** : Wiktionary, wordfreq (CC BY-SA 4.0) et Tatoeba (CC BY 2.0 FR) demandent de citer leurs sources sur un site public : un pied de page « Sources » sur l'accueil, en plus des liens déjà dans les fiches. SUBTLEX-US (liste des sous-titres) serait sous une licence non commerciale : sans importance tant que Fluo est gratuit, à régler avant tout paiement.
- Toutes les nouvelles phrases de l'interface passent par `t()` avec leur anglais (`test/i18n.test.js` le vérifie).

## Ce qui est laissé au constructeur

Le schéma exact de D1, le nom des routes, la forme du code du lien, la façon de détecter « première page validée », l'organisation des fichiers, la redirection de `/?demo`.

## Tests attendus (au moins)

- Un compte ne lit ni n'écrit jamais les réponses d'un autre (balayage : deux comptes, chaque route).
- Un lien ne sert qu'une fois, expire, et un lien inconnu ne crée rien.
- La fusion visiteur → compte (les quatre cas ci-dessus).
- Les limites d'envoi, et la même réponse que l'adresse ait un compte ou non.
- Supprimer un compte efface ses réponses et ses sessions.
- La démo ne touche jamais aux réponses du visiteur, ni au serveur.
- Deux appareils qui enregistrent l'un après l'autre : aucune réponse perdue.
- Un lien ouvert sans clic sur « Log in » ne connecte pas et reste valable.
- Après déconnexion, rien du compte ne reste dans le navigateur.
