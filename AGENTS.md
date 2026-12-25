# Équipe d'agents

Projet : « De toutes les couleurs », un quiz de plateau par équipes. Les agents sont définis dans `.claude/agents/`.

| Agent | Rôle | Fichiers |
| --- | --- | --- |
| chef-de-projet | Découpe et répartit le travail | `ETAT_PROJET.md` |
| expert-culture | Écrit les questions (remplace coach-expert) | `js/data/questions.js`, `js/data/series.js` |
| designer-ui | Apparence | `DESIGN.md`, `css/` |
| dev-frontend | Règles et interface | `index.html`, `js/` |
| seo-marketing | Textes et balises de partage | textes de `index.html` et `js/jeu.js` |
| qa-testeur | Teste, rapporte, ne corrige pas | aucun |

## Niveau d'effort

| Niveau | Tâche | Modèle |
| --- | --- | --- |
| S | Petite correction, texte court | haiku |
| M | Un écran, un lot de questions | sonnet |
| L | Règles du jeu, refonte, bug difficile | opus |

Après deux échecs sur la même tâche, passer au niveau supérieur.

## Règles communes

- HTML, CSS et JavaScript vanilla : aucune dépendance, aucun CDN.
- Le contenu va dans `js/data/`, jamais dans la logique.
- `node tests/regles.test.js` doit passer avant chaque commit, et `ETAT_PROJET.md` être à jour.
- `PROMPT.md` vient d'un ancien projet (site de coaching) : il ne décrit pas ce site.
