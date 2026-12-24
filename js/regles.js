// Règles du jeu, sans affichage : chaque fonction reçoit un état et en renvoie un nouveau.
// Phases d'un tour : de → choix → (joker) → question → tour suivant, ou fin.
var Regles = (function () {
  // Suite des cases du plateau. Les chiffres sont des rangs dans CATEGORIES, 6 est une case Joker.
  // L'ordre est choisi pour qu'avancer et reculer mènent à deux catégories différentes.
  var CASES = [6, 0, 3, 1, 4, 5, 2, 6, 4, 2, 1, 5, 0, 3, 6, 0, 3, 1, 5, 4, 2, 6, 5, 2, 1, 4, 0, 3];
  var JOKER = 6;
  var MIN_EQUIPES = 2;
  var MAX_EQUIPES = 6;

  function copie(etat) { return JSON.parse(JSON.stringify(etat)); }

  function exiger(etat, phase) {
    if (etat.phase !== phase) throw new Error('Action impossible : phase ' + etat.phase + ', attendue ' + phase);
  }

  // equipes : [{ nom, embleme }]. vues : questions déjà posées lors des parties précédentes.
  function nouvellePartie(equipes, vues) {
    if (equipes.length < MIN_EQUIPES || equipes.length > MAX_EQUIPES) throw new Error('Il faut 2 à 6 équipes');
    return {
      phase: 'de',
      tour: 0,
      de: null,
      equipes: equipes.map(function (e) {
        return { nom: e.nom, embleme: e.embleme, position: 0, couleurs: [] };
      }),
      question: null,
      vues: vues || [],
      avantVerdict: null
    };
  }

  function lancer(etat, valeur) {
    exiger(etat, 'de');
    var e = copie(etat);
    e.de = valeur;
    e.phase = 'choix';
    e.avantVerdict = null;
    return e;
  }

  // Case d'arrivée. sens : 1 pour avancer, -1 pour reculer.
  function arrivee(etat, sens) {
    var n = CASES.length;
    return (etat.equipes[etat.tour].position + sens * etat.de + n) % n;
  }

  // Tire une question jamais vue. Quand la catégorie est épuisée, elle repart à zéro.
  function poser(e, categorie, questions, hasard) {
    var toutes = questions[categorie];
    var libres = toutes.filter(function (x) { return e.vues.indexOf(x.q) < 0; });
    if (!libres.length) {
      e.vues = e.vues.filter(function (q) { return !toutes.some(function (x) { return x.q === q; }); });
      libres = toutes;
    }
    var tiree = libres[Math.floor(hasard() * libres.length)];
    e.vues.push(tiree.q);
    e.question = { categorie: categorie, q: tiree.q, r: tiree.r, revelee: false };
    e.phase = 'question';
    return e;
  }

  function deplacer(etat, sens, categories, questions, hasard) {
    exiger(etat, 'choix');
    var e = copie(etat);
    var position = arrivee(etat, sens);
    e.equipes[e.tour].position = position;
    if (CASES[position] === JOKER) { e.phase = 'joker'; return e; }
    return poser(e, categories[CASES[position]].id, questions, hasard || Math.random);
  }

  function choisirCategorie(etat, categorie, questions, hasard) {
    exiger(etat, 'joker');
    return poser(copie(etat), categorie, questions, hasard || Math.random);
  }

  function reveler(etat) {
    exiger(etat, 'question');
    var e = copie(etat);
    e.question.revelee = true;
    return e;
  }

  // Le verdict est donné par les joueurs. L'état précédent est gardé pour pouvoir corriger une erreur.
  function juger(etat, bonne, nombreCouleurs) {
    exiger(etat, 'question');
    var e = copie(etat);
    var equipe = e.equipes[e.tour];
    if (bonne && equipe.couleurs.indexOf(e.question.categorie) < 0) equipe.couleurs.push(e.question.categorie);
    e.avantVerdict = copie(etat);
    e.question = null;
    e.de = null;
    if (equipe.couleurs.length === nombreCouleurs) { e.phase = 'fin'; return e; }
    e.tour = (e.tour + 1) % e.equipes.length;
    e.phase = 'de';
    return e;
  }

  function corriger(etat) { return etat.avantVerdict ? copie(etat.avantVerdict) : etat; }

  return {
    CASES: CASES, JOKER: JOKER, MIN_EQUIPES: MIN_EQUIPES, MAX_EQUIPES: MAX_EQUIPES,
    nouvellePartie: nouvellePartie, lancer: lancer, arrivee: arrivee, deplacer: deplacer,
    choisirCategorie: choisirCategorie, reveler: reveler, juger: juger, corriger: corriger
  };
})();
if (typeof module !== 'undefined') module.exports = Regles;
