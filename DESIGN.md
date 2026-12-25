# Identité visuelle

Un plateau de jeu imprimé, posé sur une table bordeaux. Les six couleurs des catégories sont les seules couleurs vives : le reste s'efface.

- **Couleurs** : table `#5a1230`, papier blanc, encre `#2b0a19`, rouge du dé `#e0315a`. Même palette de jour comme de nuit. Les couleurs des catégories sont dans `js/data/categories.js`.
- **Thème séries TV** : même identité, mais la table passe au bleu canard `#0c3b45`.
- **Symboles** : une couleur est toujours accompagnée de son symbole ou de son nom, pour les personnes daltoniennes.
- **Typographie** : Lilita One pour les titres et les questions, Figtree pour le reste. Les deux polices sont hébergées dans `assets/fonts/` (licence OFL).
- **Plateau** : un anneau et trois lignes qui se croisent au centre. Au moment du choix, les cases accessibles sont cerclées et les autres estompées.
- **Pions** : six animaux dessinés dans `js/dessins.js`. L'équipe active a un cerclage rouge et sa ligne de score passe en blanc.
- **Taille** : la question se lit de loin, les boutons font au moins 44 px de haut.
- **Mouvement** : dé qui roule, pion qui avance case par case, carte qui arrive. Tout est coupé avec `prefers-reduced-motion`.
