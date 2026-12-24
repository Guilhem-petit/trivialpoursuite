// Affichage et déroulement de la partie. Les règles sont dans regles.js.
(function () {
  var CLE = 'toutes-les-couleurs';
  var $ = function (id) { return document.getElementById(id); };
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  var N = Regles.CASES.length;
  var PAS = 360 / N;

  // etat vaut null pendant la préparation des équipes
  var etat = null;
  var vues = [];
  var equipes = [{ nom: '', embleme: 0 }, { nom: '', embleme: 1 }];
  var occupe = false; // vrai pendant une animation : les clics sont ignorés
  var confirmation = false;

  var PHASES = ['de', 'choix', 'joker', 'question', 'fin'];
  // Écarte une sauvegarde abîmée ou venant d'une autre version
  function listeValide(l) {
    return Array.isArray(l) && l.length >= Regles.MIN_EQUIPES && l.length <= Regles.MAX_EQUIPES && l.every(function (e) {
      return e && typeof e.nom === 'string' && !!Dessins.EMBLEMES[e.embleme];
    });
  }
  function charger() {
    try {
      var s = JSON.parse(localStorage.getItem(CLE));
      if (!s) return;
      if (listeValide(s.equipes)) equipes = s.equipes;
      if (Array.isArray(s.vues)) vues = s.vues;
      if (s.etat && listeValide(s.etat.equipes) && PHASES.indexOf(s.etat.phase) >= 0) etat = s.etat;
    } catch (err) { /* stockage indisponible : la partie ne sera simplement pas reprise */ }
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify({ equipes: equipes, vues: vues, etat: etat })); } catch (err) { /* idem */ }
  }

  // Espaces insécables autour des guillemets et avant la ponctuation double
  function insecables(t) { return t.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1'); }

  // Crée un élément. Le texte passe par textContent : les noms d'équipe ne sont jamais lus comme du HTML.
  function el(balise, props, enfants) {
    var n = document.createElement(balise);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'texte') n.textContent = insecables(props[k]);
      else if (k === 'clic') n.addEventListener('click', props[k]);
      else if (k === 'dessin') n.innerHTML = props[k]; // réservé aux SVG de dessins.js
      else n.setAttribute(k, props[k]);
    });
    (enfants || []).forEach(function (x) { if (x) n.append(x); });
    return n;
  }
  function dessin(html) { return el('span', { dessin: html, class: 'dessin' }); }
  function bouton(texte, clic, classe, image) {
    var b = el('button', { type: 'button', class: classe || '', clic: clic }, [image && dessin(image)]);
    b.append(el('span', { texte: texte }));
    return b;
  }
  function categorie(id) { return CATEGORIES.find(function (c) { return c.id === id; }); }
  function caseInfo(i) {
    var k = Regles.CASES[i];
    return k === Regles.JOKER ? { id: 'joker', nom: 'Joker', couleur: '#ffffff' } : CATEGORIES[k];
  }
  function annoncer(t) { $('annonce').textContent = t; }
  function attendre(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function equipeActive() { return etat.equipes[etat.tour]; }

  // ---------- Plateau ----------
  function dessinerPlateau() {
    var s = '<circle cx="500" cy="512" r="488" fill="#2f0618"/><circle cx="500" cy="500" r="488" fill="#fff"/>';
    for (var i = 0; i < N; i++) {
      var c = caseInfo(i);
      var a = i * PAS;
      var p = Dessins.polaire(412, a);
      s += '<g class="case" data-case="' + i + '"><path transform="translate(500 500)" d="' + Dessins.secteur(348, 476, a - PAS / 2 + 0.55, a + PAS / 2 - 0.55) +
        '" fill="' + (c.id === 'joker' ? Dessins.ENCRE : c.couleur) + '"/><g transform="translate(' + (500 + p[0] - 30) + ' ' + (500 + p[1] - 30) + ') scale(2.5)">' +
        (c.id === 'joker' ? '<g fill="#fff" class="etoile">' + Dessins.traits('joker') + '</g>' : Dessins.traits(c.id)) + '</g></g>';
    }
    s += '<circle cx="500" cy="500" r="336" fill="#fbeee6"/><g id="cibles"></g><g id="pions"></g>';
    $('plateau').innerHTML = s;
  }

  // Écarts (rayon, angle) et taille des pions selon leur nombre sur une même case
  function places(n) {
    if (n === 1) return { t: 74, p: [[0, 0]] };
    if (n === 2) return { t: 58, p: [[31, 0], [-31, 0]] };
    var p = [];
    for (var i = 0; i < n; i++) p.push([40 - Math.floor(i / 2) * 40, i % 2 ? 2.9 : -2.9]);
    return { t: 40, p: p };
  }

  function placerPions() {
    var liste = etat ? etat.equipes : equipes.map(function (e) { return { embleme: e.embleme, position: 0 }; });
    var g = $('pions');
    var signature = liste.map(function (e) { return e.embleme; }).join();
    if (g.dataset.signature !== signature) {
      g.dataset.signature = signature;
      g.innerHTML = liste.map(function (e) {
        return '<g class="pion"><circle cy="5" r="50" fill="#2b0a19"/><circle r="50" fill="#fff" stroke="#2b0a19" stroke-width="5"/><g transform="translate(-34 -34) scale(.68)">' +
          Dessins.EMBLEMES[e.embleme].d + '</g></g>';
      }).join('');
    }
    var groupes = {};
    liste.forEach(function (e, i) { (groupes[e.position] = groupes[e.position] || []).push(i); });
    Object.keys(groupes).forEach(function (pos) {
      var l = places(groupes[pos].length);
      groupes[pos].forEach(function (i, rang) {
        var xy = Dessins.polaire(412 + l.p[rang][0], pos * PAS + l.p[rang][1]);
        var pion = g.children[i];
        pion.style.transform = 'translate(' + (500 + xy[0]).toFixed(1) + 'px,' + (500 + xy[1]).toFixed(1) + 'px) scale(' + l.t / 100 + ')';
        pion.classList.toggle('actif', !!etat && i === etat.tour && etat.phase !== 'fin');
      });
    });
  }

  // Entoure les deux cases possibles ; elles sont aussi cliquables à la souris
  function dessinerCibles() {
    var g = $('cibles');
    g.innerHTML = '';
    if (!etat || etat.phase !== 'choix' || occupe) return;
    [-1, 1].forEach(function (sens) {
      var a = Regles.arrivee(etat, sens) * PAS;
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', Dessins.secteur(340, 484, a - PAS / 2, a + PAS / 2));
      p.setAttribute('transform', 'translate(500 500)');
      p.setAttribute('class', 'cible');
      p.addEventListener('click', function () { bouger(sens); });
      g.append(p);
    });
  }

  // ---------- Centre du plateau ----------
  function rendreCentre() {
    var c = $('centre');
    if (!etat) {
      c.replaceChildren(el('p', { class: 'affiche', 'aria-hidden': 'true', texte: 'De toutes les couleurs' }),
        dessin(Dessins.roue(CATEGORIES.map(function (x) { return x.id; }))));
      return;
    }
    var e = equipeActive();
    if (etat.phase === 'fin') {
      c.replaceChildren(dessin(Dessins.tete(e.embleme)), el('p', { class: 'qui', texte: e.nom }), el('p', { texte: 'Six couleurs, victoire !' }));
      return;
    }
    var de = el('button', { type: 'button', id: 'de', 'aria-label': etat.de ? 'Dé : ' + etat.de : 'Lancer le dé', dessin: Dessins.de(etat.de || 6), clic: lancer });
    de.disabled = etat.phase !== 'de';
    c.replaceChildren(el('p', { class: 'qui', texte: e.nom }), de, el('p', { texte: etat.de ? 'Vous avez fait ' + etat.de : 'À vous de lancer' }));
  }

  // ---------- Panneau ----------
  function rendreAction() {
    var a = $('action');
    if (!etat) { a.replaceChildren(preparation()); return; }
    var e = equipeActive();
    var contenu = [];
    if (etat.phase === 'fin') {
      contenu = [el('h2', { texte: e.nom + ' : victoire !' }), bouton('Rejouer avec les mêmes équipes', demarrer, 'principal'), bouton('Changer les équipes', preparer, 'discret')];
    } else if (etat.phase === 'choix') {
      contenu = [el('h2', { texte: 'De quel côté partez-vous ?' }), el('div', { class: 'choix' }, [-1, 1].map(function (sens) {
        var info = caseInfo(Regles.arrivee(etat, sens));
        var b = el('button', { type: 'button', class: 'tuile', clic: function () { bouger(sens); } }, [
          dessin(Dessins.symbole(info.id)),
          el('span', {}, [el('small', { texte: (sens > 0 ? 'Avancer de ' : 'Reculer de ') + etat.de }), el('b', { texte: info.nom })])
        ]);
        b.style.setProperty('--c', info.couleur);
        if (e.couleurs.indexOf(info.id) >= 0) b.lastChild.append(el('small', { texte: 'Déjà gagnée' }));
        return b;
      }))];
    } else {
      var b = bouton('Lancer le dé', lancer, 'principal');
      b.disabled = etat.phase !== 'de';
      contenu = [el('h2', { texte: 'Au tour de : ' + e.nom }), b];
    }
    if (etat.avantVerdict) contenu.push(bouton('Corriger la dernière réponse', function () { agir(Regles.corriger(etat)); }, 'discret'));
    a.replaceChildren.apply(a, contenu);
  }

  function preparation() {
    var f = el('form', { id: 'equipes' }, [el('h2', { texte: 'Qui joue ?' })]);
    equipes.forEach(function (e, i) {
      var defaut = Dessins.EMBLEMES[e.embleme].nom;
      var champ = el('input', { id: 'equipe-' + i, type: 'text', maxlength: '24', placeholder: defaut, autocomplete: 'off', 'aria-label': 'Nom de l’équipe ' + (i + 1) });
      champ.value = e.nom;
      champ.addEventListener('input', function () { e.nom = champ.value; sauver(); });
      var tete = el('button', { type: 'button', class: 'embleme', 'aria-label': 'Changer l’animal de l’équipe ' + (i + 1), dessin: Dessins.tete(e.embleme), clic: function () { changerEmbleme(i); } });
      tete.disabled = equipes.length === Regles.MAX_EQUIPES; // les six animaux sont pris
      var retirer = el('button', { type: 'button', class: 'retirer', 'aria-label': 'Retirer l’équipe ' + (i + 1), texte: '×', clic: function () { equipes.splice(i, 1); sauver(); rendre(); $('equipe-' + Math.min(i, equipes.length - 1)).focus(); } });
      retirer.disabled = equipes.length <= Regles.MIN_EQUIPES;
      f.append(el('div', { class: 'ligne' }, [tete, champ, retirer]));
    });
    if (equipes.length < Regles.MAX_EQUIPES) f.append(bouton('Ajouter une équipe', ajouter, 'discret'));
    f.append(el('button', { type: 'submit', class: 'principal', texte: 'Commencer la partie' }));
    f.addEventListener('submit', function (ev) { ev.preventDefault(); demarrer(); });
    return f;
  }

  function emblemeLibre(depart) {
    for (var k = 0; k < Dessins.EMBLEMES.length; k++) {
      var x = (depart + k) % Dessins.EMBLEMES.length;
      if (!equipes.some(function (e) { return e.embleme === x; })) return x;
    }
    return depart;
  }
  function changerEmbleme(i) {
    equipes[i].embleme = emblemeLibre(equipes[i].embleme);
    sauver(); rendre();
    document.querySelectorAll('.embleme')[i].focus();
  }
  function ajouter() {
    equipes.push({ nom: '', embleme: emblemeLibre(0) });
    sauver(); rendre();
    $('equipe-' + (equipes.length - 1)).focus();
  }

  function rendreScores() {
    var s = $('scores');
    if (!etat) { s.replaceChildren(); return; }
    s.replaceChildren(el('ol', {}, etat.equipes.map(function (e, i) {
      var noms = e.couleurs.map(function (id) { return categorie(id).nom; }).join(', ');
      var li = el('li', {}, [dessin(Dessins.roue(e.couleurs)), el('div', {}, [
        el('b', { texte: e.nom }),
        el('span', { texte: e.couleurs.length + ' sur 6' }),
        el('span', { class: 'lecteur', texte: noms ? ' : ' + noms : '' })
      ]), dessin(Dessins.tete(e.embleme))]);
      if (i === etat.tour) li.setAttribute('aria-current', 'true');
      return li;
    })));
  }

  // ---------- Carte : question, choix du Joker, confirmation ----------
  function rendreCarte() {
    var d = $('carte');
    var contenu = null;
    var info = { couleur: '#ffffff' };
    if (confirmation) {
      contenu = [el('h2', { id: 'carte-titre', texte: 'Arrêter cette partie ?' }), el('p', { texte: 'Les couleurs déjà gagnées seront perdues.' }),
        el('div', { class: 'choix' }, [bouton('Continuer la partie', function () { confirmation = false; rendre(); }, 'principal'), bouton('Arrêter', preparer, 'second')])];
    } else if (etat && !occupe && etat.phase === 'joker') {
      contenu = [el('h2', { id: 'carte-titre', texte: 'Joker : choisissez votre catégorie' }), el('div', { class: 'choix' }, CATEGORIES.map(function (c) {
        var b = bouton(c.nom, function () { agir(Regles.choisirCategorie(etat, c.id, QUESTIONS)); }, 'tuile', Dessins.symbole(c.id));
        b.style.setProperty('--c', c.couleur);
        if (equipeActive().couleurs.indexOf(c.id) >= 0) b.lastChild.append(el('small', { texte: 'Déjà gagnée' }));
        return b;
      }))];
    } else if (etat && !occupe && etat.phase === 'question') {
      var q = etat.question;
      info = categorie(q.categorie);
      contenu = [
        el('p', { class: 'bandeau' }, [dessin(Dessins.symbole(info.id)), el('b', { texte: info.nom }), el('span', { texte: equipeActive().nom })]),
        el('h2', { id: 'carte-titre', texte: q.q })
      ];
      if (q.revelee) {
        contenu.push(el('p', { class: 'reponse', tabindex: '-1', texte: q.r }), el('p', { texte: 'L’équipe a-t-elle bien répondu ?' }), el('div', { class: 'choix' }, [
          bouton('Bonne réponse', function () { verdict(true); }, 'principal'),
          bouton('Mauvaise réponse', function () { verdict(false); }, 'second')
        ]));
      } else contenu.push(bouton('Voir la réponse', function () { agir(Regles.reveler(etat)); }, 'principal'));
    }
    if (!contenu) { if (d.open) d.close(); return; }
    d.style.setProperty('--c', info.couleur);
    d.replaceChildren.apply(d, contenu);
    if (!d.open) d.showModal();
    // Le focus ne va pas sur « Bonne réponse » : un appui de trop sur Entrée donnerait la couleur
    var premier = d.querySelector('.reponse') || d.querySelector('button');
    if (premier) premier.focus();
  }

  function rendre() {
    document.body.classList.toggle('en-jeu', !!etat);
    $('nouvelle').disabled = occupe;
    $('nouvelle').hidden = !etat || etat.phase === 'fin';
    placerPions();
    dessinerCibles();
    rendreCentre();
    rendreAction();
    rendreScores();
    rendreCarte();
  }

  // Désactive les boutons pendant une animation ; rendre() les rétablit
  function bloquer() {
    occupe = true;
    $('nouvelle').disabled = true;
    $('action').querySelectorAll('button').forEach(function (b) { b.disabled = true; });
  }

  // ---------- Actions ----------
  function agir(suivant) {
    etat = suivant;
    if (etat) vues = etat.vues;
    sauver();
    rendre();
    if (etat && !$('carte').open) {
      var b = $('action').querySelector('button');
      if (b) b.focus({ preventScroll: true });
    }
  }

  function demarrer() {
    agir(Regles.nouvellePartie(equipes.map(function (e) {
      return { nom: e.nom.trim() || Dessins.EMBLEMES[e.embleme].nom, embleme: e.embleme };
    }), vues));
    window.scrollTo(0, 0);
  }
  function preparer() { confirmation = false; agir(null); $('equipe-0').focus({ preventScroll: true }); }

  async function lancer() {
    if (occupe || !etat || etat.phase !== 'de') return;
    bloquer();
    var valeur = 1 + Math.floor(Math.random() * 6);
    var suivant = Regles.lancer(etat, valeur);
    if (!calme.matches) {
      var de = $('de');
      de.classList.add('roule');
      for (var i = 0; i < 9; i++) { de.innerHTML = Dessins.de(1 + (valeur + i) % 6); await attendre(75); }
    }
    occupe = false;
    agir(suivant);
    annoncer('Le dé donne ' + valeur + '.');
  }

  async function bouger(sens) {
    if (occupe || !etat || etat.phase !== 'choix') return;
    bloquer();
    var depart = equipeActive().position;
    var pas = etat.de;
    var suivant = Regles.deplacer(etat, sens, CATEGORIES, QUESTIONS);
    // La partie est enregistrée tout de suite : recharger pendant l'animation ne permet pas de rejouer le coup
    etat = suivant;
    vues = etat.vues;
    sauver();
    dessinerCibles();
    if (!calme.matches) {
      var fin = equipeActive().position;
      for (var i = 1; i <= pas; i++) {
        equipeActive().position = (depart + sens * i + N) % N;
        placerPions();
        await attendre(230);
      }
      equipeActive().position = fin;
      await attendre(200);
    }
    occupe = false;
    agir(etat);
  }

  function verdict(bonne) {
    if (!etat || etat.phase !== 'question') return;
    var e = equipeActive();
    var c = categorie(etat.question.categorie);
    var nouvelle = bonne && e.couleurs.indexOf(c.id) < 0;
    agir(Regles.juger(etat, bonne, CATEGORIES.length));
    annoncer(e.nom + (nouvelle ? ' : couleur ' + c.nom + ' gagnée. ' : ' : pas de nouvelle couleur. ') +
      (etat.phase === 'fin' ? 'Victoire !' : 'Au tour de ' + equipeActive().nom + '.'));
  }

  // Une touche maintenue ne déclenche qu'une seule action
  document.addEventListener('keydown', function (ev) {
    if (ev.repeat && ev.key === 'Enter' && ev.target.closest && ev.target.closest('button, dialog')) ev.preventDefault();
  }, true);
  $('nouvelle').addEventListener('click', function () { if (!occupe) { confirmation = true; rendre(); } });
  // Échap ferme la confirmation, mais jamais une question en cours
  $('carte').addEventListener('cancel', function (ev) {
    ev.preventDefault();
    if (confirmation) { confirmation = false; rendre(); }
  });
  $('carte').addEventListener('close', function () {
    if (!$('carte').open) { confirmation = false; rendreCarte(); }
  });

  charger();
  dessinerPlateau();
  try { rendre(); } catch (err) { etat = null; rendre(); } // sauvegarde illisible : retour à la préparation
})();
