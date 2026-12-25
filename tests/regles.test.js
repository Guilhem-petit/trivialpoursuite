// Tests des règles et du contenu : node tests/regles.test.js
const assert = require('assert');
const R = require('../js/regles.js');
const THEMES = require('../js/data/themes.js');
const C = THEMES[0].categories;
const Q = THEMES[0].questions;
const equipes = n => Array.from({ length: n }, (_, i) => ({ nom: 'E' + i, embleme: i }));
const jeu = { a: [{ q: 'q1', r: 'r1' }, { q: 'q2', r: 'r2' }] };

// Contenu de chaque thème
THEMES.forEach(t => assert.strictEqual(t.categories.length, 6));
const toutes = [];
for (const { categories: C, questions: Q } of THEMES) for (const c of C) {
  assert(Q[c.id] && Q[c.id].length >= 20, c.id + ' : au moins 20 questions');
  for (const x of Q[c.id]) { assert(x.q && x.r, 'question incomplète : ' + JSON.stringify(x)); toutes.push(x.q);
    const quatre = [x.r.replace(/ ?\([^)]*\)/g, ''), ...(x.p || [])].map(t => t.trim().toLowerCase());
    assert(quatre.length === 4 && quatre.every(Boolean) && new Set(quatre).size === 4, 'il faut 3 mauvaises propositions différentes : ' + x.q);
  }
}
assert.strictEqual(new Set(toutes).size, toutes.length, 'question en double');

// Plateau : huit cases par catégorie, un Joker au centre, aucune couleur identique côte à côte
for (let k = 0; k < 6; k++) assert.strictEqual(R.CASES.filter(x => x === k).length, 8);
assert.deepStrictEqual(R.CASES.map((x, i) => x === R.JOKER ? i : -1).filter(i => i >= 0), [R.CENTRE]);
R.VOISINS.forEach((v, i) => {
  assert.strictEqual(v.length, i === R.CENTRE ? 6 : i < R.ANNEAU && i % 5 === 0 ? 3 : 2);
  v.forEach(j => assert.notStrictEqual(R.CASES[i], R.CASES[j], 'cases voisines ' + i + ' et ' + j));
});
assert.throws(() => R.nouvellePartie(equipes(1)));
assert.throws(() => R.nouvellePartie(equipes(7)));

// Déplacement : distance exacte, sans demi-tour, avec un choix aux croisements
const arrivees = s => R.chemins(s).map(c => c[c.length - 1]).sort((a, b) => a - b);
const depuis = (position, de) => { const s = R.nouvellePartie(equipes(2)); s.equipes[0].position = position; return R.lancer(s, de); };
let e = depuis(R.CENTRE, 3);
assert.deepStrictEqual(arrivees(e), [30, 33, 36, 39, 42, 45]);
assert.deepStrictEqual(arrivees(depuis(0, 1)), [1, 29, 30]);
assert.deepStrictEqual(arrivees(depuis(1, 2)), [3, 29, 30]);
assert.deepStrictEqual(arrivees(depuis(30, 3)), [2, 28, R.CENTRE]);
assert.throws(() => R.deplacer(e, 5, C, Q), /hors de portée/);
assert.throws(() => R.lancer(e, 2), /impossible/);

// Mauvaise réponse : rien n'est gagné, l'équipe suivante joue
let q = R.deplacer(e, 30, C, Q);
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

// Propositions : quatre, une seule juste, et le choix est effacé quand on corrige
const pr = R.proposer(q);
assert.strictEqual(pr.question.aide, true);
assert.strictEqual(pr.question.propositions.length, 4);
assert.strictEqual(pr.question.propositions.filter(x => x.juste).length, 1);
const ch = R.choisirProposition(pr, 2);
assert(ch.question.revelee && ch.question.choix === 2);
assert.strictEqual(R.corriger(R.juger(ch, false, 6)).question.choix, null);
assert.strictEqual(R.proposer({ ...q, question: { ...q.question, propositions: null } }).question.aide, false);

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
    const possibles = arrivees(s);
    s = R.deplacer(s, possibles.find(i => manque(R.CASES[i])) ?? possibles[0], C, Q);
    if (s.phase === 'joker') s = R.choisirCategorie(s, C.find(c => !s.equipes[s.tour].couleurs.includes(c.id)).id, Q);
    s = R.juger(R.reveler(s), Math.random() < 0.6, 6);
    assert(++tours < 1e6, 'partie sans fin');
  }
  assert.strictEqual(s.equipes[s.tour].couleurs.length, 6);
}
console.log('Tests réussis. Durée moyenne : ' + Math.round(tours / N) + ' questions par partie.');
