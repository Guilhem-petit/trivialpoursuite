# De toutes les couleurs

Un quiz de plateau pour 2 à 6 équipes autour d'un même écran. On lance le dé, on répond, et la première équipe qui réunit les six couleurs gagne.

## Lancer le jeu

Double-cliquez sur `index.html`. Aucune installation, aucune connexion.

## Modifier le contenu

- Questions : `js/data/questions.js` pour la culture générale, `js/data/series.js` pour les séries TV (`q` pour la question, `r` pour la réponse, `p` pour les trois mauvaises propositions).
- Thèmes, catégories et couleurs : `js/data/themes.js` et `js/data/categories.js`.

Après une modification, vérifiez avec :

```bash
node tests/regles.test.js
```

## Organisation

`js/regles.js` contient les règles, `js/jeu.js` l'affichage, `js/dessins.js` les dessins. L'équipe d'agents est décrite dans `AGENTS.md`, l'apparence dans `DESIGN.md`, l'avancement dans `ETAT_PROJET.md`.
