// Les thèmes proposés avant la partie. Chacun a six catégories et ses questions.
// Pour en ajouter un : un fichier de questions, une entrée ici, et un symbole par catégorie dans js/dessins.js.
if (typeof require !== 'undefined') {
  var CATEGORIES = require('./categories.js');
  var QUESTIONS = require('./questions.js');
  var QUESTIONS_SERIES = require('./series.js');
}
var THEMES = [
  { id: 'culture', nom: 'Culture générale', detail: 'Sport, musique, cinéma, géographie, histoire, sciences', categories: CATEGORIES, questions: QUESTIONS },
  {
    id: 'series', nom: 'Séries TV', detail: 'Des années 2000 à aujourd’hui', questions: QUESTIONS_SERIES,
    categories: [
      { id: 'comedies', nom: 'Comédies', couleur: '#F5C518' },
      { id: 'enquetes', nom: 'Crimes et enquêtes', couleur: '#2F8FE0' },
      { id: 'fantastique', nom: 'Fantastique et SF', couleur: '#9B6BDF' },
      { id: 'francaises', nom: 'Séries françaises', couleur: '#F47B20' },
      { id: 'drames', nom: 'Drames', couleur: '#E85A9B' },
      { id: 'animation', nom: 'Animation', couleur: '#2FAE66' }
    ]
  }
];
if (typeof module !== 'undefined') module.exports = THEMES;
