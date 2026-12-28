# Plus de phrases d'exemple, une série par sens

Décidé avec Vianney le 19/12/2026. Pilote : *treat* et les 1 000 mots les plus fréquents (bande 1), sur la branche `exemples-par-sens`, montré à Vianney avant les neuf autres bandes.

## Le constat

Un mot se retient avec plusieurs phrases d'exemple. *treat* montrait deux phrases dans « Apprendre » et cinq sur sa fiche : quatre de « traiter quelqu'un comme… », une de « régal ». Aucune de « soigner » (un malade, une maladie), d'« inviter, offrir » (*it's my treat*) ni de « traiter » une matière. La cause : la fiche ne donne à *treat* que deux lignes (« traiter, soigner » ; « régal »), et les phrases suivent les lignes (décision du 27/11/2026).

## Ce qui est décidé

1. **Chaque sens courant du mot a au moins deux phrases.** Un sens est ce qu'un apprenant B2-C1 doit distinguer, plus fin qu'une ligne du haut de la fiche : *treat* a « traiter (quelqu'un) », « soigner », « traiter (une matière) », « inviter, offrir », « régal ».
2. **Dix phrases au plus par mot**, donc cinq sens au plus. Les sens dans l'ordre de leur fréquence, les phrases de chaque sens ensemble.
3. **Sur la fiche, les phrases sont groupées par sens, sous une petite étiquette** (le sens en français : « soigner »). Les lignes du haut de la fiche ne changent pas.
4. **Dans « Apprendre », la lecture montre 3 ou 4 phrases** (2 avant) : la première de chaque sens, quatre sens au plus ; s'il y a moins de trois sens, les phrases suivantes complètent jusqu'à trois. Vaut pour tous les mots, pilote ou non.
5. **D'abord des phrases réelles** (Tatoeba, CC BY 2.0 FR) quand l'une montre clairement ce sens, sinon des phrases rédigées par Claude, signalées comme aujourd'hui. **Une seconde lecture indépendante** retire ce qui est faux (un sens qui n'existe pas ou n'est plus courant, une phrase qui ne montre pas ce sens, une traduction fausse) et ne retire que ça. Un sens qui n'a plus deux phrases après la seconde lecture est complété puis relu à nouveau.

Les réponses ne bougent pas : elles sont rangées par mot, pas par phrase. Les exercices tirent leurs phrases de la même liste : ils gagnent en variété sans autre changement.

## Données

- `data/sources/senses-claude.json` : `{ mot: [{ "fr": "soigner", "gloss": "give medical care to", "sentences": [{ "source": "tatoeba #123" } | { "source": "claude", "en": "…", "fr": "…" }] }] }`, écrit par Claude à partir de candidates Tatoeba.
- `data/sources/senses-review.json` : `{ mot: [{ "ok": true|false, "why": "…", "sentences": [true|false, …] }] }`, une entrée par sens écrit, dans l'ordre.
- `scripts/build_examples.py` : un mot présent dans les deux fichiers prend ses phrases de là, chacune avec `"meaning": "<fr du sens>"`, dans l'ordre des sens ; il ne suit plus les lignes du haut. Les autres mots ne changent pas.

## À faire après le pilote

- Le poids : `data/examples.json` fait 11 Mo (3,4 Mo compressé), chargé d'un coup au démarrage. Doubler les phrases de tous les mots ralentirait l'iPhone : charger les phrases par paquets, à la demande, avant d'étendre aux autres bandes.
- Les neuf autres bandes, une par une, avec l'accord de Vianney (coût en usage de Claude).

## Bilan du pilote (19/12/2026)

- 1 000 mots (bande 1, *treat* compris) montrés par sens : 3,0 sens et 6,2 phrases par mot en moyenne (5 au plus avant), 26 % de phrases rédigées par Claude, le reste réel (Tatoeba).
- Première écriture : 20 lots de 50 mots, chacun relu par un second lecteur indépendant. 77 sens refusés (surtout des verbes à particule, *go ahead*, *count on*, et des doublons), 261 phrases retirées, dont beaucoup de traductions Tatoeba fausses (*rabbits* « lièvres », *three miles* « trois kilomètres », un *two-story house* compté à deux étages), et un extrait de chanson.
- Trois lots dont l'écrivain avait ignoré les phrases réelles (12, 17, la fin du 14) ont été refaits avant relecture.
- Deux tours de complément pour les sens restés sous deux phrases : 488 puis 216 phrases nouvelles, 368 puis 214 gardées. Il reste un sens incomplet (*can* « mettre en conserve » : les formes *canned*, *breaded* ne sont pas reconnues comme formes du mot ; sens rare, non montré).
- Vu à l'œil, en local, sur la fiche de *treat* : quatre étiquettes, chacune au-dessus de ses deux phrases, alignées sur le bord gauche des phrases.
- Question ouverte pour Vianney : les verbes à particule sont exclus des sens (*figure out* pour *figure*, *wake up* pour *wake*), alors que certains sont l'usage le plus courant du mot.

## Ajouté le 19/12/2026 au soir : les verbes à particule

Décision de Vianney : un verbe à particule courant compte comme un sens de son verbe (*figure out*
pour *figure*, *wake up* pour *wake*, *grow up* pour *grow*). Étiquette : le verbe et sa particule, puis le français
(« figure out : comprendre »). Rangé parmi les autres sens selon sa fréquence, dans la même limite (cinq sens, dix
phrases). Seulement pour les verbes : le sens appartient au verbe, pas à la particule (*up*). Les sens refusés plus
tôt parce que verbes à particule restent refusés ; les nouveaux sont écrits puis relus comme les autres.

Bilan des verbes à particule (19/12/2026, soir) : 465 verbes du pilote, 390 avec des candidates Tatoeba « verbe + particule ». 130 sens à particule proposés, relus par un second lecteur (1 refusé, *come back*, sens devinable ; 11 phrases retirées, surtout des traductions). 114 sont sur les fiches (*figure out : comprendre*, *give up : abandonner*, *run out : s'épuiser, manquer*, *grow up : grandir*) ; 15 autres, gardés, passent au-delà du cinquième sens et ne sont pas montrés (*run into*, *give in*, *take off*). *wake up* réétiqueté « (se) réveiller » par le coordinateur : ses phrases montraient « réveiller quelqu'un ». Vu à l'œil sur la fiche de *run*. Pas fait : mettre la particule en gras avec le verbe (seul le verbe l'est).
