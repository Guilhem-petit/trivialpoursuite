// Dessins SVG du jeu : symboles des catégories, têtes des équipes, faces du dé, roue des couleurs.
var Dessins = (function () {
  var ENCRE = '#2b0a19';

  // Symboles dans un carré de 24, au trait
  var SYMBOLES = {
    sport: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4.3 3.1-1.6 5H9.3l-1.6-5zM12 3v4.5M20.6 9.6l-4.3 1M17.4 19.2l-2.7-3.6M6.6 19.2l2.7-3.6M3.4 9.6l4.3 1"/>',
    musique: '<path d="M9 18V5.5L20 3v12.5"/><ellipse cx="6.2" cy="18" rx="2.8" ry="2.4"/><ellipse cx="17.2" cy="15.5" rx="2.8" ry="2.4"/>',
    cinema: '<path d="M3 10.5h18V20H3zM3 10.5L2.2 7 19.8 3l.8 3.6zM7.5 5.8l2.3 3M13 4.5l2.3 3"/>',
    geographie: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18"/>',
    histoire: '<path d="M3 9l9-6 9 6zM3 20.5h18M6 9v8.5M10 9v8.5M14 9v8.5M18 9v8.5M4.5 17.5h15"/>',
    sciences: '<path d="M9.5 3h5M10.5 3v6.5L4.6 19a1.5 1.5 0 0 0 1.3 2h12.2a1.5 1.5 0 0 0 1.3-2l-5.9-9.5V3M7.5 15h9"/>',
    comedies: '<circle cx="12" cy="12" r="9"/><path d="M7 13.5c1.5 4.5 8.500 4.500 10 0zM8.500 8.500v1M15.500 8.500v1"/>',
    enquetes: '<circle cx="10" cy="10" r="6.500"/><path d="M14.800 14.800L21 21M7 10a3 3 0 0 1 3-3"/>',
    fantastique: '<ellipse cx="12" cy="11" rx="9.500" ry="3.800"/><path d="M7.500 8.300C8 2.500 16 2.500 16.500 8.300M7.500 16.500L6 21M12 17v4M16.500 16.500L18 21"/>',
    francaises: '<path d="M12 2.500V6M12 6c0 6-2 11-6 15h3.500c.5-4 4.500-4 5 0H18c-4-4-6-9-6-15zM8.500 16h7M10.500 11h3"/>',
    drames: '<path d="M12 20.500C5 15.500 2.500 12 3 8.500 3.500 4.500 9 3 12 7.500 15 3 20.500 4.500 21 8.500c.5 3.500-2 7-9 12zM12 7.500l-2 3.500 3.500 2-2 3.500"/>',
    animation: '<path d="M4 20l1.200-5L16 4.200a1.500 1.500 0 0 1 2.100 0l1.700 1.700a1.500 1.500 0 0 1 0 2.100L9 18.800zM14 6.200l3.800 3.800M5.200 15L9 18.800"/>',
    joker: '<path d="M12 2.5l2.8 6.2 6.7.7-5 4.5 1.4 6.6-5.9-3.4-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z"/>'
  };

  function yeux(y) { return '<circle cx="37" cy="' + y + '" r="5"/><circle cx="63" cy="' + y + '" r="5"/>'; }

  // Têtes dans un carré de 100. nom : nom d'équipe proposé par défaut.
  var EMBLEMES = [
    { nom: 'Les Renards', d: '<path fill="#e8662a" d="M14 10l22 18h28l22-18 2 42-38 40-38-40z"/><path fill="#fff" d="M12 52l26 4 12 22 12-22 26-4-38 40z"/><g fill="#2b0a19">' + yeux(48) + '<ellipse cx="50" cy="86" rx="8" ry="6"/></g>' },
    { nom: 'Les Chouettes', d: '<path fill="#8a5a3c" d="M14 12l24 10h24l24-10-2 46c0 20-14 32-34 32S16 78 16 58z"/><circle cx="33" cy="46" r="18" fill="#ffe9c4"/><circle cx="67" cy="46" r="18" fill="#ffe9c4"/><g fill="#2b0a19"><circle cx="35" cy="46" r="8"/><circle cx="65" cy="46" r="8"/></g><path fill="#f5a623" d="M42 58h16l-8 16z"/>' },
    { nom: 'Les Chats', d: '<path fill="#6d7480" d="M14 10l24 16h24l24-16 2 46c0 22-16 34-38 34S12 78 12 56z"/><ellipse cx="50" cy="70" rx="20" ry="14" fill="#fff"/><g fill="#2b0a19">' + yeux(48) + '<path d="M43 62h14l-7 8z"/></g><path fill="none" stroke="#2b0a19" stroke-width="3" d="M10 62l18 3M10 74l18-3M90 62l-18 3M90 74l-18-3"/>' },
    { nom: 'Les Grenouilles', d: '<g fill="#6fbf4a"><circle cx="28" cy="28" r="18"/><circle cx="72" cy="28" r="18"/><ellipse cx="50" cy="58" rx="42" ry="32"/></g><g fill="#fff"><circle cx="28" cy="27" r="11"/><circle cx="72" cy="27" r="11"/></g><g fill="#2b0a19"><circle cx="30" cy="28" r="6"/><circle cx="70" cy="28" r="6"/></g><path fill="none" stroke="#2b0a19" stroke-width="4" stroke-linecap="round" d="M24 62c14 16 38 16 52 0"/>' },
    { nom: 'Les Lapins', d: '<g fill="#d9c3d0"><ellipse cx="34" cy="26" rx="11" ry="25"/><ellipse cx="66" cy="26" rx="11" ry="25"/><circle cx="50" cy="64" r="31"/></g><g fill="#f29bb7"><ellipse cx="34" cy="26" rx="5" ry="17"/><ellipse cx="66" cy="26" rx="5" ry="17"/><path d="M43 68h14l-7 8z"/></g><g fill="#2b0a19">' + yeux(58) + '</g><path fill="#fff" stroke="#2b0a19" stroke-width="2" d="M44 80h12v10H44z"/>' },
    { nom: 'Les Ours', d: '<g fill="#5b3a29"><circle cx="22" cy="24" r="15"/><circle cx="78" cy="24" r="15"/><circle cx="50" cy="54" r="38"/></g><ellipse cx="50" cy="68" rx="19" ry="15" fill="#e3bf98"/><g fill="#2b0a19">' + yeux(44) + '<ellipse cx="50" cy="62" rx="8" ry="6"/></g><path fill="none" stroke="#2b0a19" stroke-width="3" d="M50 68v8"/>' }
  ];

  function svg(vue, contenu, classe) {
    return '<svg class="' + classe + '" viewBox="' + vue + '" aria-hidden="true">' + contenu + '</svg>';
  }
  function traits(id) {
    return '<g fill="none" stroke="' + ENCRE + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + SYMBOLES[id] + '</g>';
  }
  function symbole(id) { return svg('0 0 24 24', traits(id), 'symbole'); }
  function tete(i) { return svg('0 0 100 100', EMBLEMES[i].d, 'tete'); }

  function polaire(rayon, angle) {
    var a = (angle - 90) * Math.PI / 180;
    return [rayon * Math.cos(a), rayon * Math.sin(a)];
  }
  function pt(rayon, angle) { return polaire(rayon, angle).map(function (v) { return v.toFixed(2); }).join(' '); }

  // Secteur d'anneau centré sur l'origine, entre deux angles en degrés
  function secteur(r1, r2, a1, a2) {
    return 'M' + pt(r2, a1) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + pt(r2, a2) + 'L' + pt(r1, a2) + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + pt(r1, a1) + 'Z';
  }

  // Roue d'une équipe : une part pleine par couleur gagnée, une part en creux sinon
  function roue(couleurs, categories) {
    var parts = categories.map(function (c, i) {
      var gagne = couleurs.indexOf(c.id) >= 0;
      var p = polaire(63, i * 60 + 30);
      return '<path d="M0 0L' + pt(92, i * 60) + 'A92 92 0 0 1 ' + pt(92, i * 60 + 60) + 'Z" fill="' + (gagne ? c.couleur : '#ead9cf') +
        '" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><g opacity="' + (gagne ? 1 : 0.38) + '" transform="translate(' + (p[0] - 17) + ' ' + (p[1] - 17) + ') scale(1.42)">' + traits(c.id) + '</g>';
    }).join('');
    return svg('-100 -100 200 200', '<circle r="99" fill="#fff"/>' + parts, 'roue');
  }

  var POINTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  function de(n) {
    return svg('0 0 100 100', '<rect x="4" y="9" width="92" height="89" rx="20" fill="#a01c3c"/><rect x="4" y="2" width="92" height="89" rx="20" fill="#e0315a"/>' +
      POINTS[n].map(function (p) {
        return '<circle cx="' + (26 + p % 3 * 24) + '" cy="' + (23 + Math.floor(p / 3) * 24) + '" r="8.5" fill="#fff"/>';
      }).join(''), 'face');
  }

  return { ENCRE: ENCRE, EMBLEMES: EMBLEMES, traits: traits, symbole: symbole, tete: tete, polaire: polaire, secteur: secteur, roue: roue, de: de };
})();
