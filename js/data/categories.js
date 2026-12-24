// Les six catégories du jeu. L'identifiant sert de clé dans questions.js.
// Couleur et symbole sont modifiables ici ; garder six couleurs bien distinctes.
var CATEGORIES = [
  { id: 'sport', nom: 'Sport', couleur: '#F47B20' },
  { id: 'musique', nom: 'Musique', couleur: '#E85A9B' },
  { id: 'cinema', nom: 'Cinéma et séries', couleur: '#9B6BDF' },
  { id: 'geographie', nom: 'Géographie', couleur: '#2F8FE0' },
  { id: 'histoire', nom: 'Histoire', couleur: '#F5C518' },
  { id: 'sciences', nom: 'Sciences et nature', couleur: '#2FAE66' }
];
if (typeof module !== 'undefined') module.exports = CATEGORIES;
