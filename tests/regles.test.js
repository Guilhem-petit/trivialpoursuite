// Tests des règles et du contenu : node tests/regles.test.js
const assert = require('assert');
const R = require('../js/regles.js');
const C = require('../js/data/categories.js');
const Q = require('../js/data/questions.js');
const equipes = n => Array.from({ length: n }, (_, i) => ({ nom: 'E' + i, embleme: i }));
const jeu = { a: [{ q: 'q1', r: 'r1' }, { q: 'q2', r: 'r2' }] };

// Contenu
const toutes = [];
for (const c of C) {
  assert(Q[c.id] && Q[c.id].length >= 20, c.id + ' : au moins 20 questions');
  for (const x of Q[c.id]) { assert(x.q && x.r, 'question incomplète : ' + JSON.stringify(x)); toutes.push(x.q); }
}
assert.strictEqual(new Set(toutes).size, toutes.length, 'question en double');

// Plateau : quatre cases par catégorie et quatre Jokers
for (let k = 0; k <= 6; k++) assert.strictEqual(R.CASES.filter(x => x === k).length, 4);
assert.throws(() => R.nouvellePartie(equipes(1)));
assert.throws(() => R.nouvellePartie(equipes(7)));

// Déplacement, dont le passage sous la case 0
let e = R.lancer(R.nouvellePartie(equipes(2)), 3);
assert.strictEqual(R.arrivee(e, 1), 3);
assert.strictEqual(R.arrivee(e, -1), 25);
assert.throws(() => R.lancer(e, 2), /impossible/);

// Mauvaise réponse : rien n'est gagné, l'équipe suivante joue
let q = R.deplacer(e, 1, C, Q);
assert.strictEqual(q.phase, 'question');
let faux = R.juger(q, false, 6);
assert.deepStrictEqual(faux.equipes[0].couleurs, []);
assert.strictEqual(faux.tour, 1);

// Bonne réponse : la couleur est gagnée, une seule fois
let bon = R.juger(q, true, 6);
assert.deepStrictEqual(bon.equipes[0].couleurs, [q.question.categorie]);
let deja = JSON.parse(JSON.stringify(q));
deja.equipes[0].couleurs = [q.question.categorie];
assert.strictEqual(R.juger(deja, true, 6).equipes[0].couleurs.length, 1);

// Correction d'un verdict
assert.deepStrictEqual(R.corriger(bon), q);

// Les questions ne se répètent pas avant épuisement de la catégorie
let j = { ...R.nouvellePartie(equipes(2)), phase: 'joker' };
j = R.choisirCategorie(j, 'a', jeu);
const premiere = j.question.q;
j = R.choisirCategorie({ ...j, phase: 'joker' }, 'a', jeu);
assert.notStrictEqual(j.question.q, premiere);
j = R.choisirCategorie({ ...j, phase: 'joker' }, 'a', jeu);
assert.strictEqual(j.vues.length, 1);

// Parties complètes, avec une équipe qui vise les couleurs manquantes et répond juste 6 fois sur 10
let tours = 0;
const N = 200;
for (let p = 0; p < N; p++) {
  let s = R.nouvellePartie(equipes(2 + p % 5));
  while (s.phase !== 'fin') {
    const manque = k => k === R.JOKER || !s.equipes[s.tour].couleurs.includes(C[k].id);
    s = R.lancer(s, 1 + Math.floor(Math.random() * 6));
    s = R.deplacer(s, manque(R.CASES[R.arrivee(s, 1)]) ? 1 : -1, C, Q);
    if (s.phase === 'joker') s = R.choisirCategorie(s, C.find(c => !s.equipes[s.tour].couleurs.includes(c.id)).id, Q);
    s = R.juger(R.reveler(s), Math.random() < 0.6, 6);
    assert(++tours < 1e6, 'partie sans fin');
  }
  assert.strictEqual(s.equipes[s.tour].couleurs.length, 6);
}
console.log('Tests réussis. Durée moyenne : ' + Math.round(tours / N) + ' questions par partie.');
