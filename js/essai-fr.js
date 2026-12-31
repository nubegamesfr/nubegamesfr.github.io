/* Nube Games - un tour à essayer, et la carte des terrains. Chargé seulement quand on s'en approche. Règles et chiffres : ceux du jeu. */
(() => {
  'use strict';
  const PLAN = {"0":{"b":"P","c":[2120,960],"n":"Hautelys","p":"2180,789 2123,764 2086,782 2048,837 2045,868 2028,902 1993,932 1962,942 1967,977 1960,991 1960,1004 1979,1041 1979,1066 1973,1075 1994,1079 2005,1099 2015,1101 2045,1085 2064,1086 2080,1077 2102,1096 2105,1104 2158,1075 2166,1059 2184,1061 2222,1052 2250,1035 2243,980 2228,956 2222,925 2232,905 2233,873 2217,853 2200,809"},"1":{"b":"F","c":[1869,943],"n":"Bellegarde","p":"1713,871 1718,901 1727,921 1751,931 1756,942 1755,957 1768,980 1782,981 1802,997 1807,1029 1849,1094 1904,1086 1938,1089 1973,1074 1978,1066 1978,1041 1959,1004 1966,974 1961,942 1955,938 1953,905 1965,894 1961,880 1924,862 1887,852 1867,857 1862,848 1869,835 1853,827 1836,841 1799,847 1784,858 1767,854 1738,857"},"2":{"b":"M","c":[2218,683],"n":"Aiguemorte","p":"2232,555 2199,564 2185,576 2168,577 2133,609 2107,618 2101,631 2109,653 2101,713 2113,752 2126,766 2180,788 2201,809 2218,853 2238,873 2284,842 2324,830 2324,787 2341,761 2350,716 2377,702 2392,707 2399,700 2393,675 2400,664 2401,639 2390,629 2391,609 2379,609 2366,597 2342,588 2324,595 2289,597 2273,571"},"3":{"b":"Ma","c":[1981,733],"n":"Isarde","p":"2005,580 1969,621 1941,629 1864,631 1838,638 1842,667 1873,711 1847,776 1854,827 1870,835 1863,853 1874,856 1887,851 1921,860 1961,879 1966,894 1955,903 1954,933 1960,941 1993,931 2020,910 2041,877 2047,837 2080,787 2122,763 2109,746 2100,713 2108,665 2103,635 2079,619 2039,604 2027,588 2012,587"},"4":{"b":"P","c":[1123,716],"n":"Orgemont","p":"1003,663 1004,678 1019,715 1010,730 1011,747 1001,765 1002,777 1031,798 1071,794 1097,807 1143,806 1166,834 1172,854 1186,869 1219,858 1231,846 1243,822 1267,824 1304,813 1283,780 1283,762 1273,747 1279,734 1269,710 1274,683 1288,670 1282,646 1217,657 1194,656 1183,639 1135,618 1117,628 1102,624 1029,653 1014,653"},"5":{"b":"F","c":[890,716],"n":"Sélune","p":"892,566 869,579 796,597 783,610 747,631 728,655 727,665 734,677 750,677 776,707 777,793 786,791 812,801 848,847 883,860 908,886 923,872 927,851 959,828 968,811 979,802 979,785 1002,778 1000,765 1010,747 1009,730 1018,709 1004,681 1002,662 975,641 974,624 962,614 942,610 904,592"},"6":{"b":"Ma","c":[1038,929],"n":"Vieilleroche","p":"1002,779 980,785 980,802 959,829 928,851 924,872 907,887 902,905 903,951 933,1003 937,1050 946,1075 967,1107 977,1115 986,1114 998,1096 1021,1088 1061,1116 1078,1082 1099,1065 1134,1059 1158,1021 1150,1010 1150,991 1162,955 1173,938 1172,922 1185,869 1173,857 1165,834 1143,807 1097,808 1071,795 1031,799"},"7":{"b":"F","c":[1318,978],"n":"Wyrmelande","p":"1243,823 1234,843 1219,859 1185,872 1173,922 1174,938 1163,955 1151,991 1151,1010 1159,1021 1191,1018 1225,1032 1240,1076 1256,1077 1260,1082 1257,1096 1290,1115 1324,1108 1343,1114 1361,1111 1373,1102 1385,1080 1412,1063 1429,1060 1418,1030 1428,1024 1430,1006 1417,925 1406,918 1399,902 1377,888 1368,873 1345,861 1319,825 1305,814 1267,825"},"8":{"b":"M","c":[1037,533],"n":"Éperonde","p":"1098,344 1084,344 1086,368 1046,415 1031,414 1022,425 996,433 976,429 956,441 945,454 926,463 901,461 892,467 898,544 894,567 900,587 942,609 967,616 976,626 976,641 1003,662 1014,652 1029,652 1087,632 1098,624 1117,627 1134,618 1131,606 1153,581 1170,586 1190,553 1195,517 1187,502 1202,492 1212,473 1217,452 1214,433 1187,395 1169,391 1151,376 1141,382 1132,381 1126,362 1107,355"},"9":{"b":"M","c":[759,515],"n":"Nordelys","p":"782,380 750,390 726,420 714,425 692,447 675,483 670,539 660,567 629,588 625,596 622,625 694,666 710,666 726,658 743,633 783,609 796,596 875,576 893,565 896,556 891,467 902,459 864,441 805,440 796,430 794,395"},"10":{"b":"P","c":[954,317],"n":"Taillefer","p":"907,148 893,160 872,158 852,167 845,185 817,205 825,227 840,241 836,265 840,272 841,311 809,355 783,380 795,395 797,430 805,439 864,440 903,460 926,462 945,453 956,440 976,428 996,432 1022,424 1031,413 1046,414 1072,387 1087,359 1058,262 1059,237 1075,224 1072,210 1041,189 997,172 925,170 918,163 925,152"},"11":{"b":"M","c":[294,921],"n":"Mortebrise","p":"365,776 315,775 301,769 277,787 261,808 217,815 212,833 179,854 178,872 147,901 155,910 163,909 169,901 174,903 175,941 121,973 114,984 114,1001 138,1023 179,1033 208,1058 201,1083 215,1105 235,1105 236,1097 245,1091 257,1097 259,1116 254,1133 303,1135 331,1108 343,1043 369,1018 391,1009 401,995 418,992 408,976 410,938 423,921 432,893 438,888 450,888 468,869 465,858 432,836 419,838"},"12":{"b":"P","c":[523,943],"n":"Roncevaux","p":"547,810 537,818 524,819 515,836 498,843 489,853 466,859 468,871 450,889 433,893 424,921 410,941 409,976 419,992 401,996 395,1006 427,1047 439,1046 461,1023 472,1021 495,1039 512,1071 523,1065 540,1070 564,1058 574,1041 593,1043 616,1028 607,972 627,955 621,943 619,906 578,850 574,838"},"13":{"b":"P","c":[448,738],"n":"Ulmecombe","p":"306,623 293,635 297,643 296,666 279,681 271,708 303,769 315,774 369,777 419,837 435,836 466,858 489,852 498,842 515,835 524,818 537,817 546,809 542,778 535,766 540,748 532,732 535,712 518,677 485,659 470,643 451,639 427,621 383,611 368,599 344,616"},"14":{"b":"Ma","c":[261,486],"n":"Brumeval","p":"98,399 103,414 90,435 89,451 107,465 108,471 100,482 95,503 107,518 108,532 138,549 153,571 175,568 180,572 180,588 185,595 215,613 229,612 242,599 272,605 292,634 309,620 344,615 365,598 383,610 427,620 431,604 419,588 413,586 402,595 394,591 384,548 389,515 368,439 288,317 268,306 239,316 228,330 227,346 207,366 194,389 173,408 159,403 133,404 119,394"},"15":{"b":"F","c":[426,316],"n":"Dorvanne","p":"438,148 417,175 401,164 377,166 332,186 275,180 267,189 285,204 290,222 272,240 280,257 268,270 268,305 291,319 368,438 382,430 413,457 437,453 466,424 503,411 525,415 538,406 534,399 538,385 560,378 551,362 577,346 568,329 575,311 564,302 560,291 560,242 538,223 522,228 506,214 491,220 481,217 459,186 458,164"},"16":{"b":"M","c":[1981,279],"n":"Harfleur","p":"2026,128 1984,133 1966,147 1912,163 1894,177 1870,173 1832,204 1829,238 1817,257 1822,274 1818,292 1847,308 1859,322 1870,376 1896,414 1922,432 1935,449 1946,451 1957,446 1972,470 1992,464 2007,475 2027,472 2040,461 2068,450 2080,420 2070,396 2072,387 2082,375 2109,363 2100,328 2142,299 2158,278 2152,242 2135,222 2137,208 2133,199 2096,175 2080,171 2067,151 2048,145"},"17":{"b":"F","c":[1729,310],"n":"Sombrelac","p":"1609,155 1606,164 1611,201 1635,217 1642,238 1642,294 1639,303 1628,310 1630,331 1601,382 1599,396 1565,422 1565,435 1573,453 1591,462 1611,457 1623,446 1646,449 1688,445 1695,433 1709,428 1723,443 1738,445 1754,432 1757,403 1763,394 1782,400 1800,393 1819,397 1867,386 1870,377 1858,322 1847,309 1816,290 1821,276 1816,257 1828,238 1830,206 1779,196 1754,183 1746,170 1734,170 1713,142 1671,144 1641,137"},"18":{"b":"P","c":[1599,558],"n":"Noirsable","p":"1468,397 1449,413 1442,428 1441,486 1430,506 1431,538 1504,621 1551,646 1568,676 1583,683 1610,686 1643,646 1659,644 1681,631 1712,591 1713,553 1707,537 1715,517 1707,499 1715,487 1713,450 1701,469 1693,466 1688,446 1646,450 1623,447 1611,458 1589,463 1569,449 1563,425 1570,416 1553,412 1536,387 1526,384 1485,398"},"19":{"b":"P","c":[1493,264],"n":"Vermeil","p":"1334,180 1328,190 1327,235 1305,250 1289,276 1300,294 1301,309 1330,327 1326,336 1345,360 1365,360 1392,389 1425,403 1434,413 1449,412 1468,396 1485,397 1526,383 1536,386 1548,406 1563,415 1572,415 1598,396 1600,382 1629,331 1627,310 1640,298 1641,238 1634,217 1610,201 1606,165 1574,136 1569,136 1558,150 1552,150 1539,140 1522,140 1508,128 1465,112 1453,119 1447,138 1433,143 1423,158 1403,173"},"20":{"b":"Ma","c":[2244,270],"n":"Clairefont","p":"2254,149 2236,151 2199,171 2148,177 2125,192 2137,204 2137,224 2152,239 2159,278 2142,300 2101,328 2108,343 2116,394 2094,416 2085,434 2094,451 2132,469 2168,473 2181,458 2197,461 2236,454 2246,447 2257,414 2292,373 2306,378 2334,369 2331,349 2308,351 2301,345 2306,340 2332,343 2319,331 2318,323 2331,277 2331,242 2340,228 2325,226 2290,197"}}, CHEFS = [{"k":"odon","n":"Odon le Brave","p":"Chacune de ses unités d’élite engagée dans un assaut lui donne +1, qu’il mène l’assaut ou non."},{"k":"gustave","n":"Gustave l’Irascible","p":"Tous ses territoires : +1 défense. Ses cités coûtent 6 or."},{"k":"edouard","n":"Édouard le Sage","p":"Une fois par partie, en temps de paix, s’il a 5 de diplomatie ou moins : 1 or contre 1 point de diplomatie."},{"k":"mathilde","n":"Mathilde la Bien-Aimée","p":"Sa première cité coûte 4 or."},{"k":"adele","n":"Adèle la Pieuse","p":"Ses temples coûtent 6 or et donnent +1 en défense."},{"k":"henri","n":"Henri le Stratège","p":"Toutes ses unités d’élite se déplacent d’une case de plus."},{"k":"hugues","n":"Hugues le Bâtisseur","p":"Ses forts et ses ports coûtent 1 or de moins."},{"k":"alienor","n":"Alinor l’Amirale","p":"Ses ports coûtent 2 or et ont +2 en défense."},{"k":"yusuf","n":"Yusuf le Marchand","p":"Une fois par partie, il peut acheter 3 cartes dans le marché."},{"k":"zaynab","n":"Zaynab la Vagabonde","p":"Toutes ses unités spéciales se déplacent d’une case de plus."}], ETAPES = ["Collecte","Recrutement","Militaire","Construction"];
  const L = document.documentElement.lang === 'fr' ? 'fr' : 'en', t = (f, e) => (L === 'fr' ? f : e);
  const base = new URL('../assets/images/jeu/', document.currentScript.src).href;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (n, a = {}, ...c) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); e.append(...c); return e; };
  const $ = (s, r) => r.querySelector(s), attends = (ms) => new Promise(r => setTimeout(r, calme ? 0 : ms));

  /* ---------- la carte des terrains : on touche un terrain, il s'éclaire ---------- */
  const choisit = (z, b) => {
    z.dataset.b = b;
    z.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', x.dataset.t === b));
    z.querySelectorAll('[data-forces]').forEach(x => { x.hidden = x.dataset.forces !== b; });
  };
  const terrains = (z) => {
    if (z.dataset.pret) return; z.dataset.pret = 1;
    const s = svg('svg', { viewBox: '0 0 2519 1245', 'aria-hidden': 'true' });
    for (const k in PLAN) s.append(svg('polygon', { points: PLAN[k].p, class: PLAN[k].b, 'data-b': PLAN[k].b }));
    $('.plan', z).append(s);
    z.addEventListener('click', (e) => { const x = e.target.closest('[data-t]'), p = e.target.closest('polygon'); if (x) choisit(z, x.dataset.t); else if (p) choisit(z, p.dataset.b); });
    choisit(z, 'P');
  };

  /* ---------- le tour à essayer ---------- */
  const CAP = 5, RIVAL = 8, NEUTRE = 7, COUR = 10, ILE = [4, 5, 6, 7, 8, 9, 10];
  const UN = {
    brigands: { n: ['Brigands', 'Brigands'], or: 1, il: ['C', 3], f: { P: 1, F: 1, M: 2, Ma: 1 } },
    milice: { n: ['Milice paysanne', 'Peasant Militia'], or: 2, il: ['C', 1], f: { P: 1, F: 1, M: 1, Ma: 1 } },
    ecumeurs: { n: ['Écumeurs', 'Corsairs'], or: 1, il: ['C', 3], f: { P: 1, F: 1, M: 1, Ma: 2 } },
    corbeau: { n: ['Corbeau messager', 'Messenger Raven'], or: 1, il: ['Ci', 1] },
    chevaliers: { n: ['Chevaliers', 'Knights'], or: 4, il: ['F', 3], f: { P: 5, F: 3, M: 1, Ma: 3 } }
  };
  const BA = {
    C: { n: ['Campement', 'Camp'], or: 1, q: ['+1 en défense', '+1 defence'] },
    F: { n: ['Fort', 'Fort'], or: 3, q: ['+3 en défense', '+3 defence'] },
    P: { n: ['Port', 'Port'], or: 3, q: ['pour prendre la mer', 'to put to sea'] },
    Ci: { n: ['Cité', 'City'], or: 5, q: ['+1 or par tour', '+1 gold a turn'] },
    T: { n: ['Temple', 'Temple'], or: 7, q: ['8 pour gagner', '8 to win'] },
    A: { n: ['Ambassade', 'Embassy'], or: 10, q: ['capitale seulement', 'capital only'] }
  };
  const nom = (x) => x.n[L === 'fr' ? 0 : 1];
  const besoin = (k, n) => n + ' ' + nom(BA[k]).toLowerCase().replace(/y$/, n > 1 ? 'ie' : 'y') + (n > 1 ? 's' : '');
  const or = (n) => t(`${n}\u00a0or`, `${n}\u00a0gold`);

  const essai = (z) => {
    if (z.dataset.pret) return; z.dataset.pret = 1;
    const mur = $('.plateau', z), pan = $('.main', z), dit = $('.dit', z), jauge = $('.jauges', z), fil = $('.etapes', z);
    // l'étape suivante commence toujours avec la carte sous les yeux
    const remonte = () => { const y = z.getBoundingClientRect().top; if (y < -60) scrollTo({ top: scrollY + y, behavior: calme ? 'auto' : 'smooth' }); };
    const s = svg('svg', { viewBox: '620 250 810 850', 'aria-hidden': 'true' }), sol = svg('g'), noms = svg('g', { class: 'noms' }), pions = svg('g');
    s.append(svg('image', { href: base + 'essai/ile.webp', x: 340, y: 180, width: 1400, height: 970, preserveAspectRatio: 'none' }), sol, noms, pions); mur.append(s);
    ILE.forEach(k => {
      sol.append(svg('polygon', { points: PLAN[k].p, 'data-k': k }));
      const [x, y] = PLAN[k].c; noms.append(svg('text', { x, y: k === COUR ? 442 : y - 40, 'data-n': k }, PLAN[k].n));
    });
    fil.innerHTML = ETAPES.map(e => `<li>${e}</li>`).join('');
    let E, vus = new Map();
    const neuf = (chef) => {
      E = { chef, etape: 0, or: 3, dip: 2, terr: [5, 4, 6], bat: { 5: ['F', 'C'], 4: chef === 'mathilde' ? ['C'] : ['Ci', 'C'], 6: ['C'], 7: [], 8: ['C'], 9: [], 10: [] }, un: [], pris: [], eus: [], ici: 6, occupe: false, combat: null };
      dit.textContent = ''; dessine();
    };
    const chef = () => CHEFS.find(c => c.k === E.chef);
    const places = (k) => (k === CAP ? 3 : 2) - E.bat[k].length;
    const compte = (b) => E.terr.reduce((n, k) => n + E.bat[k].filter(x => x === b).length, 0);
    const libres = () => E.terr.filter(k => k !== RIVAL && places(k) > 0);
    const prix = (b) => (b === 'Ci' && E.chef === 'gustave' ? 6 : b === 'Ci' && E.chef === 'mathilde' && !compte('Ci') ? 4 : b === 'T' && E.chef === 'adele' ? 6 : b === 'P' && E.chef === 'alienor' ? 2 : 'FP'.includes(b) && E.chef === 'hugues' ? BA[b].or - 1 : BA[b].or);
    const elites = () => E.un.filter(u => UN[u.k].f && !u.lutte);
    const force = () => elites().reduce((n, u) => n + UN[u.k].f.M + (E.chef === 'odon' ? 1 : 0), 0);
    const achats = () => (E.chef === 'yusuf' ? 3 : 1);

    /* le plateau */
    const pose = (cle, x, y, fait) => {
      let g = vus.get(cle);
      if (!g) { g = svg('g', { class: 'pion' }); g.append(svg('g', {}, ...fait())); pions.append(g); vus.set(cle, g); }
      g.style.transform = `translate(${x}px,${y}px)`; g.vu = true;
    };
    const plateau = () => {
      vus.forEach(g => { g.vu = false; });
      const cibles = E.etape === 1 ? E.terr.filter(k => !E.pris.includes(k)) : E.etape === 3 ? [!E.terr.includes(NEUTRE) && NEUTRE, !E.combat && elites().length && RIVAL, E.un.some(u => u.k === 'corbeau') && COUR].filter(Boolean) : E.etape === 4 ? libres() : [];
      sol.querySelectorAll('polygon').forEach(p => { const k = +p.dataset.k; p.setAttribute('class', (E.terr.includes(k) ? 'moi' : k === RIVAL || k === COUR ? 'rival' : '') + (cibles.includes(k) ? ' cible' : '') + (E.etape === 4 && k === E.ici && places(k) > 0 ? ' ici' : '')); });
      ILE.forEach(k => {
        const [x, y] = PLAN[k].c, b = E.bat[k], n = b.length;
        b.forEach((c, i) => pose(`b${k}-${i}`, x + (i - (n - 1) / 2) * 60, y + 4, () => [svg('circle', { r: 28, class: k === RIVAL || k === COUR ? 'adv' : '' }), svg('image', { href: `${base}essai/bld-${c}.webp`, x: -19, y: -19, width: 38, height: 38 })]));
        const ici = E.un.filter(u => u.t === k);
        ici.forEach((u, i) => pose('u' + u.id, x + (i - (ici.length - 1) / 2) * 74, y + (k === COUR ? 58 : 70), () => [svg('rect', { x: -44, y: -29, width: 88, height: 58, rx: 4 }), svg('image', { href: `${base}essai/${u.k}.webp`, x: -40, y: -25, width: 80, height: 50, preserveAspectRatio: 'xMidYMid slice' })]));
      });
      const [x, y] = PLAN[NEUTRE].c;
      const g = vus.get('chef'); if (g && g.dataset.c !== E.chef) { g.remove(); vus.delete('chef'); }
      pose('chef', x + (E.bat[NEUTRE].length ? -78 : 0), y + (E.bat[NEUTRE].length ? 6 : 22), () => [svg('circle', { r: 47, class: 'cercle' }), svg('image', { href: `${base}dirigeants/${E.chef}.webp`, x: -42, y: -42, width: 84, height: 89, preserveAspectRatio: 'xMidYMin slice', 'clip-path': 'circle(42px at 42px 42px)' })]);
      vus.get('chef').dataset.c = E.chef;
      vus.forEach((g, k) => { if (!g.vu) { vus.delete(k); g.classList.add('part'); setTimeout(() => g.remove(), calme ? 0 : 260); } });
      jauge.innerHTML = [[E.or, t('or', 'gold')], [E.dip, t('diplomatie', 'diplomacy')], [E.terr.length, t('territoires', 'territories')]].map(([n, m]) => `<div><b>${n}</b> ${m}</div>`).join('');
      [...fil.children].forEach((l, i) => { if (i + 1 === E.etape) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
    };
    const gain = (k, m) => { const [x, y] = PLAN[k].c, e = svg('text', { x, y: y - 6, class: 'gain' }, m); noms.append(e); setTimeout(() => e.remove(), 900); };

    /* le panneau */
    const act = (a, im, titre, quoi, prix2, non) => `<button type="button" class="act" data-a="${a}"${non ? ' aria-disabled="true"' : ''}>${im ? `<img src="${base}${im}" alt="" width="${/bld/.test(im) ? 40 : 88}" height="${/bld/.test(im) ? 40 : 54}"${/bld/.test(im) ? ' class="ic"' : ''}>` : ''}<span><b>${titre}</b>${quoi ? ` <i>${quoi}</i>` : ''}</span>${prix2 ? `<em>${prix2}</em>` : ''}</button>`;
    const suite = (m) => `<button type="button" class="b" data-a="suite">${m}</button>`;
    const de = (n, c) => `<span class="de ${c}">${n}</span>`;
    const dessine = (foyer) => {
      plateau();
      const c = chef(), e = E.etape; let h = '';
      if (e === 0) h = `<h3 tabindex="-1">${t('Votre dirigeant', 'Your lord')}</h3><div class="chefs">${CHEFS.map(x => `<button type="button" data-a="chef:${x.k}" aria-pressed="${x.k === E.chef}" aria-label="${x.n}"><img src="${base}dirigeants/${x.k}.webp" alt="" width="480" height="510"></button>`).join('')}</div>
        <p class="pouvoir"><b>${c.n}</b> ${c.p}</p>${E.chef === 'henri' || E.chef === 'zaynab' ? `<p>${t('Ici, tout est à portée : son pouvoir ne change pas ce tour.', 'Everything is close by here, so this power makes no difference this turn.')}</p>` : ''}${suite(t('Commencer', 'Start'))}`;
      if (e === 1) {
        const fini = E.pris.length === E.terr.length;
        h = `<h3 tabindex="-1">${ETAPES[0]}</h3>` + (fini ? `<p>${t('Vous avez', 'You have')} <b>${or(E.or)}</b>.</p>` + (E.chef === 'edouard' && !E.sage ? act('sage', '', t('Pouvoir d’Édouard', 'Edward’s power'), t('+1 en diplomatie', '+1 diplomacy'), or(1)) : '') + suite(t('Recruter', 'Recruit'))
          : `<p>${t('Touchez vos trois territoires. Chacun rapporte 1 or, une cité 1 de plus.', 'Tap your three territories. Each brings 1 gold, a city 1 more.')}</p><button type="button" class="b2" data-a="tout">${t('Tout encaisser', 'Collect it all')}</button>`);
      }
      if (e === 2) {
        const reste = achats() - E.eus.length;
        h = `<h3 tabindex="-1">${ETAPES[1]}</h3><p>${E.chef === 'yusuf' ? t(`Yusuf peut acheter 3 cartes. Il en reste ${reste}.`, `Yusuf can buy 3 cards. ${reste} left.`) : reste ? t('Le marché montre cinq cartes. Vous pouvez en acheter une.', 'The market shows five cards. You may buy one.') : t('Votre achat du tour est fait.', 'You have made your purchase for this turn.')}</p><div class="marche">` +
          Object.keys(UN).map(k => { const u = UN[k], eu = E.eus.includes(k), bloc = compte(u.il[0]) < u.il[1]; return act('achat:' + k, `essai/${k}.webp`, nom(u), eu ? t('dans vos rangs', 'in your ranks') : bloc ? t('il faut ', 'needs ') + besoin(...u.il) : u.f ? t(`force ${u.f.P}`, `strength ${u.f.P}`) + (k === 'brigands' ? t(', 2 en montagne', ', 2 in mountains') : k === 'ecumeurs' ? t(', 2 en marécage', ', 2 in marsh') : '') : t('porte un message', 'carries a message'), eu ? '' : or(u.or), eu || bloc || !reste); }).join('') + `</div>${suite(E.eus.length ? t('Passer aux armes', 'To arms') : t('Ne rien acheter', 'Buy nothing'))}`;
      }
      if (e === 3) {
        const L3 = [];
        if (!E.terr.includes(NEUTRE)) L3.push(act('banniere', '', t('Prendre Wyrmelande', 'Claim Wyrmelande'), t('votre dirigeant y est déjà', 'your lord is already there'), t('gratuit', 'free')));
        if (elites().length && !E.combat) L3.push(act('assaut', '', t('Attaquer Éperonde', 'Attack Éperonde'), t(`votre force ${force()}, la sienne 1`, `your strength ${force()}, theirs 1`), t('-1 diplomatie', '-1 diplomacy')));
        if (E.un.some(u => u.k === 'corbeau')) L3.push(act('message', '', t('Envoyer le corbeau', 'Send the raven'), t('à Taillefer, capitale rivale', 'to Taillefer, a rival capital'), t('+1 diplomatie', '+1 diplomacy')));
        h = `<h3 tabindex="-1">${ETAPES[2]}</h3>` + (E.combat ? `<div class="combat${E.combat.gagne == null ? ' roule' : ''}"><p>${t('Vous', 'You')}<br>${E.combat.f} + ${de(E.combat.a, 'moi')} = <b>${E.combat.gagne == null ? '?' : E.combat.f + E.combat.a}</b></p><p>${t('Éperonde', 'Éperonde')}<br>1 + ${de(E.combat.d, '')} = <b>${E.combat.gagne == null ? '?' : 1 + E.combat.d}</b></p></div>` : '') +
          (L3.length ? `<p>${t('Touchez une cible sur la carte, ou choisissez ici.', 'Tap a target on the map, or choose here.')}</p>` + L3.join('') : E.combat ? '' : `<p>${t('Plus rien à faire ici ce tour.', 'Nothing left to do here this turn.')}</p>`) + suite(t('Construire', 'Build'));
      }
      if (e === 4) {
        const l = libres(); if (!l.includes(E.ici) && l.length) E.ici = l[0]; plateau();
        h = `<h3 tabindex="-1">${ETAPES[3]}</h3>` + (l.length ? `<div class="lieux">${l.map(k => `<button type="button" data-a="lieu:${k}" aria-pressed="${k === E.ici}">${PLAN[k].n}</button>`).join('')}</div><p>${places(E.ici) > 1 ? t('2 places libres.', '2 free slots.') : t('1 place libre.', '1 free slot.')} ${t('Il vous reste', 'You have')} <b>${or(E.or)}</b>${t('.', ' left.')}</p><div class="batir">` +
          Object.keys(BA).map(b => { const double = b !== 'C' && E.bat[E.ici].includes(b), cap = b === 'A' && E.ici !== CAP; return act('bat:' + b, `essai/bld-${b}.webp`, nom(BA[b]), double ? t('déjà bâti ici', 'already here') : t(...BA[b].q), or(prix(b)), double || cap || prix(b) > E.or); }).join('') + '</div>' : `<p>${t('Toutes vos places sont prises.', 'All your slots are taken.')}</p>`) + suite(t('Finir le tour', 'End the turn'));
      }
      if (e === 5) h = `<h3 tabindex="-1">${t('Tour fini', 'Turn over')}</h3><ul class="bilan"><li><b>${E.terr.length}</b> / 11 ${t('territoires', 'territories')}</li><li><b>${compte('T')}</b> / 8 ${t('temples', 'temples')}</li><li><b>${E.dip}</b> / 12 ${t('diplomatie', 'diplomacy')}</li></ul><p>${t('Un seul des trois suffit pour gagner, à 3 joueurs.', 'Any one of the three wins, with 3 players.')}</p>` +
        (E.terr.includes(RIVAL) ? `<p>${t('Au prochain tour, pacifiez le campement ennemi d’Éperonde.', 'Next turn, pacify the enemy camp at Éperonde.')}</p>` : '') + `<a class="b" href="${z.dataset.jeu}">${t('Lancer une vraie partie', 'Start a full game')}</a> <button type="button" class="b2" data-a="rejouer">${t('Rejouer ce tour', 'Replay this turn')}</button>`;
      pan.innerHTML = h; z.dataset.e = e; const actif = $('.chefs [aria-pressed=true]', pan); if (actif) actif.parentNode.scrollLeft = actif.offsetLeft - actif.parentNode.offsetLeft - 120;
      if (foyer) { const f = foyer === 'titre' ? $('h3', pan) : pan.querySelector(`[data-a="${foyer}"]`) || $('h3', pan); f.focus({ preventScroll: true }); }
    };

    /* les gestes */
    const parle = (m) => { dit.textContent = m; };
    const encaisse = (k) => { if (E.pris.includes(k)) return; const n = 1 + E.bat[k].filter(b => b === 'Ci').length; E.pris.push(k); E.or += n; gain(k, '+' + n); };
    const fait = async (a) => {
      if (E.occupe) return;
      const [g, v] = a.split(':');
      if (g === 'chef') { E.chef = v; neuf(v); dessine(a); return; }
      if (g === 'rejouer') { neuf(E.chef); dessine('titre'); remonte(); return; }
      if (g === 'suite') { E.etape++; parle(''); dessine('titre'); remonte(); return; }
      if (g === 'tout') { E.terr.forEach(encaisse); dessine('titre'); return; }
      if (g === 'sage') { E.or--; E.dip++; E.sage = true; parle(t('Édouard gagne 1 en diplomatie.', 'Edward gains 1 diplomacy.')); dessine('titre'); return; }
      if (g === 'achat') {
        const u = UN[v];
        if (E.eus.includes(v)) return;
        if (compte(u.il[0]) < u.il[1]) return parle(t(`${nom(u)} : il vous faut ${besoin(...u.il)}.`, `${nom(u)}: you need ${besoin(...u.il)}.`));
        if (E.eus.length >= achats()) return parle(t('Un seul achat par tour.', 'One purchase per turn.'));
        E.or -= u.or; E.eus.push(v); E.un.push({ id: v, k: v, t: 4 }); parle(t(`${nom(u)} : à Orgemont, prêt à partir.`, `${nom(u)}: at Orgemont, ready to go.`)); dessine(a); return;
      }
      if (g === 'banniere') { E.terr.push(NEUTRE); gain(NEUTRE, '+1'); parle(t('Wyrmelande est à vous. Elle rapportera 1 or par tour.', 'Wyrmelande is yours. It will bring 1 gold a turn.')); dessine('titre'); return; }
      if (g === 'message') { const u = E.un.find(x => x.k === 'corbeau'); E.occupe = true; u.t = COUR; plateau(); await attends(700); E.un = E.un.filter(x => x !== u); E.dip++; gain(COUR, '+1'); E.occupe = false; parle(t('Message remis : 1 point pour vous, 1 pour votre rival. La carte est défaussée.', 'Message delivered: 1 point for you, 1 for your rival. The card is discarded.')); dessine('titre'); return; }
      if (g === 'assaut') {
        const tr = elites(), f = force(); E.occupe = true; E.dip--; tr.forEach(u => { u.t = RIVAL; u.lutte = true; });
        const d6 = () => 1 + Math.floor(Math.random() * 6); let x = d6(), y = d6(); while (f + x === 1 + y) { x = d6(); y = d6(); }
        E.combat = { f, a: '?', d: '?', gagne: null }; parle(''); dessine('titre'); await attends(1000);
        E.combat = { f, a: x, d: y, gagne: f + x > 1 + y };
        if (E.combat.gagne) E.terr.push(RIVAL); else E.un = E.un.filter(u => !tr.includes(u));
        E.occupe = false; parle(E.combat.gagne ? t('Victoire : Éperonde est à vous.', 'Victory: Éperonde is yours.') : t('Défaite : vos troupes sont perdues.', 'Defeat: your troops are lost.')); dessine('titre'); return;
      }
      if (g === 'lieu') { E.ici = +v; dessine(a); return; }
      if (g === 'bat') {
        const p = prix(v);
        if (v === 'A' && E.ici !== CAP) return parle(t('L’ambassade se bâtit dans la capitale, Sélune.', 'The embassy goes in your capital, Sélune.'));
        if (v !== 'C' && E.bat[E.ici].includes(v)) return parle(t('Pas de double, sauf le campement.', 'No doubles, except camps.'));
        if (p > E.or) return parle(t(`Il vous manque ${or(p - E.or)}.`, `You are ${or(p - E.or)} short.`));
        E.or -= p; E.bat[E.ici].push(v); parle(t(`${nom(BA[v])} : bâti à ${PLAN[E.ici].n}.`, `${nom(BA[v])} built at ${PLAN[E.ici].n}.`).replace(/^(Cité|Ambassade) : bâti/, '$1 : bâtie')); dessine(a);
      }
    };
    z.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (b) { fait(b.dataset.a); return; }
      const p = e.target.closest('polygon,.pion'); if (!p || E.occupe) return;
      let k = +p.dataset.k;
      if (!p.dataset.k) { const q = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset && x.dataset.k); if (!q) return; k = +q.dataset.k; }
      if (E.etape === 1 && E.terr.includes(k)) { encaisse(k); if (E.pris.length === E.terr.length) dessine('titre'); else plateau(); }
      else if (E.etape === 3) { if (k === NEUTRE && !E.terr.includes(k)) fait('banniere'); else if (k === RIVAL && !E.combat) { if (elites().length) fait('assaut'); else parle(t('Il faut une unité d’élite pour attaquer.', 'You need an elite unit to attack.')); } else if (k === COUR && E.un.some(u => u.k === 'corbeau')) fait('message'); else if (k === 9) parle(t('Nordelys est trop loin pour ce tour.', 'Nordelys is too far for this turn.')); }
      else if (E.etape === 4 && libres().includes(k)) fait('lieu:' + k);
    });
    window.ngChef = (k) => { if (CHEFS.some(c => c.k === k)) neuf(k); };
    neuf(z.dataset.chef || 'odon');
  };

  window.ngEssai = () => {
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('.terrains').forEach(terrains); document.querySelectorAll('#essai').forEach(essai); return; }
    const vu = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { vu.unobserve(e.target); (e.target.id === 'essai' ? essai : terrains)(e.target); } }), { rootMargin: '500px' });
    document.querySelectorAll('#essai,.terrains').forEach(x => { if (!x.dataset.pret) vu.observe(x); });
  };
  window.ngEssai();
})();
