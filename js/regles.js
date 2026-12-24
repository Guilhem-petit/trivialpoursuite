// Règles du jeu, sans affichage : chaque fonction reçoit un état et en renvoie un nouveau.
// Phases d'un tour : de → choix → (joker) → question → tour suivant, ou fin.
var Regles = (function () {
  // Plateau : un anneau de 30 cases (0 à 29) et trois lignes qui se croisent au centre,
  // soit six branches de 3 cases (30 à 47, de l'anneau vers le centre). Le centre (48) est la case Joker et le départ.
  // CASES donne la catégorie de chaque case (rang dans CATEGORIES, 6 pour le Joker), VOISINS les cases reliées.
  var JOKER = 6;
  var ANNEAU = 30;
  var BRANCHE = 3;
  var CENTRE = 48;
  var CASES = [];
  var VOISINS = [];
  (function () {
    var k, i;
    for (i = 0; i <= CENTRE; i++) VOISINS.push([]);
    function relier(a, b) { VOISINS[a].push(b); VOISINS[b].push(a); }
    // Le même motif tourne d'une catégorie à chaque branche : les couleurs sont réparties à égalité
    for (k = 0; k < 6; k++) [0, 3, 5, 2, 4].forEach(function (x) { CASES.push((k + x) % 6); });
    for (k = 0; k < 6; k++) [1, 4, 2].forEach(function (x) { CASES.push((k + x) % 6); });
    CASES.push(JOKER);
    for (i = 0; i < ANNEAU; i++) relier(i, (i + 1) % ANNEAU);
    for (k = 0; k < 6; k++) {
      var debut = ANNEAU + k * BRANCHE;
      relier(k * 5, debut);
      for (i = 1; i < BRANCHE; i++) relier(debut + i - 1, debut + i);
      relier(debut + BRANCHE - 1, CENTRE);
    }
  })();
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
        return { nom: e.nom, embleme: e.embleme, position: CENTRE, couleurs: [] };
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

  // Chemins possibles avec la valeur du dé, sans demi-tour : [[case, case, …, arrivée], …], un par arrivée
  function chemins(etat) {
    var trouves = {};
    (function suivre(chemin, ici, avant) {
      if (chemin.length === etat.de) { trouves[ici] = trouves[ici] || chemin; return; }
      VOISINS[ici].forEach(function (v) { if (v !== avant) suivre(chemin.concat(v), v, ici); });
    })([], etat.equipes[etat.tour].position, -1);
    return Object.keys(trouves).map(function (k) { return trouves[k]; });
  }

  // La bonne réponse mélangée aux trois mauvaises. Les précisions entre parenthèses la trahiraient : on les retire.
  function melanger(question, hasard) {
    if (!question.p) return null;
    var l = [question.r.replace(/ ?\([^)]*\)/g, '')].concat(question.p).map(function (t, i) { return { texte: t, juste: i === 0 }; });
    for (var i = l.length - 1; i > 0; i--) {
      var j = Math.floor(hasard() * (i + 1));
      var x = l[i]; l[i] = l[j]; l[j] = x;
    }
    return l;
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
    e.question = { categorie: categorie, q: tiree.q, r: tiree.r, revelee: false, propositions: melanger(tiree, hasard), aide: false, choix: null };
    e.phase = 'question';
    return e;
  }

  function deplacer(etat, position, categories, questions, hasard) {
    exiger(etat, 'choix');
    var e = copie(etat);
    if (!chemins(etat).some(function (c) { return c[c.length - 1] === position; })) throw new Error('Case hors de portée : ' + position);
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

  // L'équipe demande à voir les quatre propositions
  function proposer(etat) {
    exiger(etat, 'question');
    var e = copie(etat);
    e.question.aide = !!e.question.propositions;
    return e;
  }

  // L'équipe choisit une proposition : la réponse s'affiche
  function choisirProposition(etat, rang) {
    var e = reveler(etat);
    e.question.choix = rang;
    return e;
  }

  // Le verdict est donné par les joueurs, ou déduit de la proposition choisie. L'état précédent est gardé pour pouvoir corriger une erreur.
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

  // Revient à la question, réponse affichée. Le choix est effacé pour laisser les joueurs trancher.
  function corriger(etat) {
    if (!etat.avantVerdict) return etat;
    var e = copie(etat.avantVerdict);
    e.question.choix = null;
    return e;
  }

  return {
    CASES: CASES, VOISINS: VOISINS, JOKER: JOKER, ANNEAU: ANNEAU, BRANCHE: BRANCHE, CENTRE: CENTRE, MIN_EQUIPES: MIN_EQUIPES, MAX_EQUIPES: MAX_EQUIPES,
    nouvellePartie: nouvellePartie, lancer: lancer, chemins: chemins, deplacer: deplacer,
    choisirCategorie: choisirCategorie, reveler: reveler, proposer: proposer, choisirProposition: choisirProposition, juger: juger, corriger: corriger
  };
})();
if (typeof module !== 'undefined') module.exports = Regles;
