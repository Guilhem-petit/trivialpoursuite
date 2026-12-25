// Affichage et déroulement de la partie. Les règles sont dans regles.js.
(function () {
  var CLE = 'toutes-les-couleurs';
  var $ = function (id) { return document.getElementById(id); };
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  var PAS = 360 / Regles.ANNEAU;

  var choixTheme = THEMES[0].id; // thème de la prochaine partie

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
      return e && typeof e.nom === 'string' && !!Dessins.EMBLEMES[e.embleme] && (e.position === undefined || !!Regles.VOISINS[e.position]);
    });
  }
  function charger() {
    try {
      var s = JSON.parse(localStorage.getItem(CLE));
      if (!s) return;
      if (listeValide(s.equipes)) equipes = s.equipes;
      if (THEMES.some(function (t) { return t.id === s.theme; })) choixTheme = s.theme;
      if (Array.isArray(s.vues)) vues = s.vues;
      if (s.etat && listeValide(s.etat.equipes) && PHASES.indexOf(s.etat.phase) >= 0) etat = s.etat;
    } catch (err) { /* stockage indisponible : la partie ne sera simplement pas reprise */ }
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify({ theme: choixTheme, equipes: equipes, vues: vues, etat: etat })); } catch (err) { /* idem */ }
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
  // Thème de la partie en cours, sinon celui qui est choisi. Une ancienne sauvegarde n'en a pas : c'est la culture générale.
  function theme() {
    var id = etat ? etat.theme : choixTheme;
    return THEMES.find(function (t) { return t.id === id; }) || THEMES[0];
  }
  function categorie(id) { return theme().categories.find(function (c) { return c.id === id; }); }
  function caseInfo(i) {
    var k = Regles.CASES[i];
    return k === Regles.JOKER ? { id: 'joker', nom: 'Joker', couleur: '#ffffff' } : theme().categories[k];
  }
  function annoncer(t) { $('annonce').textContent = t; }
  function attendre(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function equipeActive() { return etat.equipes[etat.tour]; }

  // ---------- Plateau ----------
  // Centre d'une case : rayon et angle depuis le milieu du plateau
  function lieu(i) {
    if (i === Regles.CENTRE) return { r: 0, a: 0 };
    if (i < Regles.ANNEAU) return { r: 425, a: i * PAS };
    var n = i - Regles.ANNEAU;
    return { r: 323 - (n % Regles.BRANCHE) * 86, a: Math.floor(n / Regles.BRANCHE) * 60 };
  }
  function forme(i) {
    var l = lieu(i);
    if (i === Regles.CENTRE) return '<circle r="102"/>';
    if (i < Regles.ANNEAU) return '<path d="' + Dessins.secteur(373, 477, l.a - PAS / 2 + 0.5, l.a + PAS / 2 - 0.5) + '"/>';
    return '<rect x="-46" y="' + (-l.r - 39) + '" width="92" height="78" transform="rotate(' + l.a + ')"/>';
  }

  function dessinerPlateau() {
    var s = '<circle cy="14" r="488" fill="#2f0618"/><circle r="488" fill="#fff"/>';
    for (var k = 0; k < 6; k++) s += '<path d="' + Dessins.secteur(114, 363, k * 60, k * 60 + 60) + '" class="creux"/>';
    for (k = 0; k < 3; k++) s += '<rect x="-54" y="-368" width="108" height="736" fill="#fff" transform="rotate(' + k * 60 + ')"/>';
    s += '<circle r="114" fill="#fff"/><g id="cases">';
    Regles.CASES.forEach(function (_, i) {
      var c = caseInfo(i);
      var l = lieu(i);
      var p = Dessins.polaire(l.r, l.a);
      var t = i === Regles.CENTRE ? 5.4 : 2.3;
      s += '<g class="case" data-case="' + i + '" fill="' + (c.id === 'joker' ? Dessins.ENCRE : c.couleur) + '">' + forme(i) +
        '<g transform="translate(' + (p[0] - 12 * t) + ' ' + (p[1] - 12 * t) + ') scale(' + t + ')">' +
        (c.id === 'joker' ? '<g class="etoile">' + Dessins.traits('joker') + '</g>' : Dessins.traits(c.id)) + '</g></g>';
    });
    $('plateau').innerHTML = s + '</g><g id="pions"></g>';
    $('cases').addEventListener('click', function (ev) {
      var c = ev.target.closest('.cible');
      if (c) bouger(+c.dataset.case);
    });
  }

  // Taille des pions et décalages (vers l'extérieur, sur le côté) selon leur nombre sur une même case
  function places(n, centre) {
    var p = [], i;
    if (n === 1) return { t: 72, p: [[0, 0]] };
    if (centre) {
      for (i = 0; i < n; i++) p.push(Dessins.polaire(60, i * 360 / n));
      return { t: 58, p: p };
    }
    if (n === 2) return { t: 46, p: [[0, -22], [0, 22]] };
    var pas = n > 4 ? 27 : 40;
    for (i = 0; i < n; i++) p.push([(Math.ceil(n / 2) - 1) * pas / 2 - Math.floor(i / 2) * pas, i % 2 ? 21 : -21]);
    return { t: n > 4 ? 36 : 40, p: p };
  }

  function placerPions() {
    var liste = etat ? etat.equipes : equipes.map(function (e) { return { embleme: e.embleme, position: Regles.CENTRE }; });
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
      var l = places(groupes[pos].length, +pos === Regles.CENTRE);
      var ou = lieu(+pos);
      groupes[pos].forEach(function (i, rang) {
        var xy = Dessins.polaire(ou.r + l.p[rang][0], ou.a);
        var cote = Dessins.polaire(l.p[rang][1], ou.a + 90);
        var pion = g.children[i];
        pion.style.transform = 'translate(' + (xy[0] + cote[0]).toFixed(1) + 'px,' + (xy[1] + cote[1]).toFixed(1) + 'px) scale(' + l.t / 100 + ')';
        pion.classList.toggle('actif', !!etat && i === etat.tour && etat.phase !== 'fin');
      });
    });
  }

  // Met en avant les cases accessibles, cliquables sur le plateau, et estompe les autres
  function dessinerCibles() {
    var choix = etat && etat.phase === 'choix' && !occupe;
    var arrivees = choix ? Regles.chemins(etat).map(function (c) { return c[c.length - 1]; }) : [];
    $('cases').classList.toggle('choisir', !!choix);
    document.querySelectorAll('.case').forEach(function (c, i) { c.classList.toggle('cible', arrivees.indexOf(i) >= 0); });
  }

  // ---------- Panneau ----------
  function rendreAction() {
    var a = $('action');
    if (!etat) { a.replaceChildren(preparation()); return; }
    var e = equipeActive();
    var contenu = [];
    if (etat.phase === 'fin') {
      contenu = [el('div', { class: 'tour' }, [dessin(Dessins.tete(e.embleme)), el('div', {}, [el('h2', { texte: e.nom }), el('p', { texte: 'Six couleurs, victoire !' })])]),
        bouton('Rejouer avec les mêmes équipes', demarrer, 'principal'), bouton('Changer les équipes', preparer, 'discret')];
    } else {
      var de = el('button', { type: 'button', id: 'de', 'aria-label': etat.de ? 'Dé : ' + etat.de : 'Lancer le dé', dessin: Dessins.de(etat.de || 6), clic: lancer });
      de.disabled = etat.phase !== 'de';
      contenu = [el('div', { class: 'tour' }, [de, el('div', {}, [el('h2', { texte: e.nom }),
        el('p', { texte: etat.phase === 'choix' ? 'Vous avez fait ' + etat.de + '. Où allez-vous ? Touchez une case ou une couleur.' : 'À vous de lancer le dé.' })])])];
      if (etat.phase === 'choix') {
        // Un bouton par catégorie accessible, les couleurs qui manquent d'abord
        var vus = {};
        var options = Regles.chemins(etat).map(function (c) { return c[c.length - 1]; }).filter(function (i) {
          var id = caseInfo(i).id;
          return vus[id] ? false : (vus[id] = true);
        });
        var gagnee = function (i) { return e.couleurs.indexOf(caseInfo(i).id) >= 0 ? 1 : 0; };
        options.sort(function (a, b) { return gagnee(a) - gagnee(b); });
        contenu.push(el('div', { class: 'choix' }, options.map(function (i) {
          var info = caseInfo(i);
          var b = bouton(info.nom, function () { bouger(i); }, 'tuile', Dessins.symbole(info.id));
          b.style.setProperty('--c', info.couleur);
          if (gagnee(i)) b.lastChild.append(el('small', { texte: 'Déjà gagnée' }));
          return b;
        })));
      } else {
        var b = bouton('Lancer le dé', lancer, 'principal');
        b.disabled = etat.phase !== 'de';
        contenu.push(b);
      }
    }
    if (etat.avantVerdict) contenu.push(bouton('Corriger la dernière réponse', function () { agir(Regles.corriger(etat)); }, 'discret'));
    a.replaceChildren.apply(a, contenu);
  }

  function preparation() {
    var f = el('form', { id: 'equipes' }, [el('h2', { texte: 'Quel thème ?' }), el('div', { class: 'choix themes', role: 'group', 'aria-label': 'Thème' }, THEMES.map(function (t) {
      return el('button', { type: 'button', id: 'theme-' + t.id, 'aria-pressed': String(t.id === choixTheme), clic: function () {
        choixTheme = t.id; sauver(); rendre(); $('theme-' + t.id).focus({ preventScroll: true });
      } }, [el('span', {}, [el('b', { texte: t.nom }), el('small', { texte: t.detail })])]);
    })), el('h2', { texte: 'Qui joue ?' })]);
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
      var li = el('li', {}, [dessin(Dessins.roue(e.couleurs, theme().categories)), el('div', {}, [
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
      contenu = [el('h2', { id: 'carte-titre', texte: 'Joker : choisissez votre catégorie' }), el('div', { class: 'choix' }, theme().categories.map(function (c) {
        var b = bouton(c.nom, function () { agir(Regles.choisirCategorie(etat, c.id, theme().questions)); }, 'tuile', Dessins.symbole(c.id));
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
      if (q.aide) contenu.push(propositions(q));
      if (q.revelee && q.choix !== null && q.choix !== undefined) {
        var juste = q.propositions[q.choix].juste;
        contenu.push(el('p', { class: 'reponse', tabindex: '-1', texte: (juste ? 'Bonne réponse : ' : 'Raté, c’était : ') + q.r }),
          bouton('Continuer', function () { verdict(juste); }, 'principal'));
      } else if (q.revelee) {
        contenu.push(el('p', { class: 'reponse', tabindex: '-1', texte: q.r }), el('p', { texte: 'L’équipe a-t-elle bien répondu ?' }), el('div', { class: 'choix' }, [
          bouton('Bonne réponse', function () { verdict(true); }, 'principal'),
          bouton('Mauvaise réponse', function () { verdict(false); }, 'second')
        ]));
      } else {
        contenu.push(el('div', { class: q.propositions && !q.aide ? 'choix' : 'seul' }, [
          q.propositions && !q.aide && bouton('Voir 4 propositions', function () { agir(Regles.proposer(etat)); }, 'second'),
          bouton('Voir la réponse', function () { agir(Regles.reveler(etat)); }, q.aide ? 'second' : 'principal')
        ]));
      }
    }
    if (!contenu) { if (d.open) d.close(); return; }
    d.style.setProperty('--c', info.couleur);
    d.replaceChildren.apply(d, contenu);
    if (!d.open) d.showModal();
    // Le focus ne va pas sur « Bonne réponse » : un appui de trop sur Entrée donnerait la couleur
    var premier = d.querySelector('.reponse') || d.querySelector('.propositions') || d.querySelector('button');
    if (premier) premier.focus();
  }

  function propositions(q) {
    return el('div', { class: 'propositions', role: 'group', tabindex: '-1', 'aria-label': 'Propositions' }, q.propositions.map(function (p, i) {
      var b = el('button', { type: 'button', clic: function () { agir(Regles.choisirProposition(etat, i)); } },
        [el('b', { 'aria-hidden': 'true', texte: 'ABCD'[i] }), el('span', { texte: p.texte })]);
      if (q.revelee) {
        b.disabled = true;
        if (p.juste) b.className = 'juste';
        else if (i === q.choix) { b.className = 'faux'; b.lastChild.append(el('small', { texte: 'Votre choix' })); }
      }
      return b;
    }));
  }

  function rendre() {
    document.body.classList.toggle('en-jeu', !!etat);
    $('nouvelle').disabled = occupe;
    $('nouvelle').hidden = !etat || etat.phase === 'fin';
    if (document.body.dataset.theme !== theme().id) {
      document.body.dataset.theme = theme().id;
      dessinerPlateau();
    }
    placerPions();
    dessinerCibles();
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
      var b = $('action').querySelector('button:not(:disabled)');
      if (b) b.focus({ preventScroll: true });
    }
  }

  function demarrer() {
    var partie = Regles.nouvellePartie(equipes.map(function (e) {
      return { nom: e.nom.trim() || Dessins.EMBLEMES[e.embleme].nom, embleme: e.embleme };
    }), vues);
    partie.theme = choixTheme;
    agir(partie);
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

  async function bouger(arrivee) {
    if (occupe || !etat || etat.phase !== 'choix') return;
    bloquer();
    var chemin = Regles.chemins(etat).find(function (c) { return c[c.length - 1] === arrivee; });
    var suivant = Regles.deplacer(etat, arrivee, theme().categories, theme().questions);
    // La partie est enregistrée tout de suite : recharger pendant l'animation ne permet pas de rejouer le coup
    etat = suivant;
    vues = etat.vues;
    sauver();
    dessinerCibles();
    if (!calme.matches) {
      for (var i = 0; i < chemin.length; i++) {
        equipeActive().position = chemin[i];
        placerPions();
        await attendre(230);
      }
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
    agir(Regles.juger(etat, bonne, theme().categories.length));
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
  try { rendre(); } catch (err) { etat = null; rendre(); } // sauvegarde illisible : retour à la préparation
})();
