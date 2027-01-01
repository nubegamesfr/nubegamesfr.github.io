/* Filtre des mots très graves. Les mots et les phrases sont dans filtre-mots.js, à charger juste avant. À charger après cards.js et net.js.
   FOF.filtrer(texte)         les mots graves passent en étoiles, la première lettre reste. Pour les noms et tout ce qui s'affiche.
   FOF.filtrerMessage(texte)  le tchat : pareil, plus les téléphones, e-mails et liens cachés ; et un message qui pousse quelqu'un
                              à se faire du mal ou qui met un mineur en danger est caché en entier.
   FOF.filtre.trouve(texte)   vrai s'il y a un mot grave. FOF.filtre.danger(texte) : 'mal', 'mineurs' ou ''.
   FOF.filtre.aide(texte)     vrai si quelqu'un parle de se faire du mal. FOF.filtre.montrerAide() affiche les numéros d'aide.
   À l'affichage seulement : ce qui est envoyé ou gardé ne change pas. Le tchat et FOF.esc sont branchés en bas de ce fichier. */
(function (F) {
  'use strict';
  var SE = { a: 'a4@', b: 'b8', e: 'e3€', g: 'g96', i: 'i1!|', l: 'l1|', o: 'o0', s: 's5$', t: 't7+', z: 'z2' }, VOY = 'aeiou',
    SOSIE = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'к': 'k', 'н': 'h', 'т': 't', 'м': 'm', 'α': 'a', 'ε': 'e', 'ι': 'i', 'ο': 'o', 'ν': 'n', 'κ': 'k', 'ı': 'i', 'ø': 'o', 'ł': 'l', 'đ': 'd' },
    COLLE = '[.\\-_*~·•|]{0,2}', ESPACE = '[ .\\-_*~·•|,/\\\\]{1,3}', INVISIBLE = /[\u0300-\u036f\u00ad\u200b-\u200f\u2060\ufe0f\ufeff]/;
  var mots = null, libres = null, vus = {}, nbVus = 0, exacts = [], graves = null, aides = null;
  function plat(c) { c = c.toLowerCase(); c = (SOSIE[c] || c).normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); return c.length === 1 ? c : '\uffff'; }
  function simple(x) { return Array.from(x.normalize('NFC')).map(plat).join(''); }
  function classe(s) { return '[' + s.replace(/[|\\\]^-]/g, '\\$&') + ']'; }
  /* un mot devient deux motifs : collé (n4zi, naaazi, na.zi) et lettre par lettre (n a z i) */
  function motif(m) {
    var court = m.length < 4, l = [], k; for (k = 0; k < m.length; k++) { if (l.length && l[l.length - 1].c === m[k]) l[l.length - 1].n++; else l.push({ c: m[k], n: 1 }); }
    function une(g, n) { var s = SE[g.c] || g.c; return classe(s + (!court && n && VOY.indexOf(g.c) >= 0 ? '*' : '')); }
    function encore(g) { return classe((SE[g.c] || g.c).replace(/[^a-z0-9]/g, '')); }
    var P = court ? '' : COLLE, a = l.map(function (g, n) { var r = une(g, n); for (var i = 1; i < g.n; i++) r += P + une(g, n); return r + encore(g) + '*'; }).join(P) + '[sxz5]*';
    if (court) return a;
    return a + '(?![a-z])|' + l.map(function (g, n) { var r = une(g, n); for (var i = 1; i < g.n; i++) r += ESPACE + une(g, n); return r + '(?:' + ESPACE + encore(g) + ')*'; }).join(ESPACE) + '(?:' + ESPACE + '[sxz5])?';
  }
  function preparer(familles, innocents) {
    exacts = []; var entiers = [], courts = [], dedans = [];
    familles.forEach(function (f) { f.forEach(function (m) {
      if (m[0] === '=') exacts.push(simple(m.slice(1))); var etoile = /\*$/.test(m); m = simple(m.replace(/\*/g, '')).replace(/[^a-z ]/g, ''); if (m.length < 2) return;
      if (m.indexOf(' ') > 0) entiers.push([m, m.split(' ').map(function (x) { return motif(x).split('(?![a-z])|')[0]; }).join('[^a-z0-9]{1,3}')]);
      else if (m.length < 4) courts.push([m, motif(m)]);
      else { entiers.push([m, motif(m)]); if (etoile) dedans.push([m, motif(m).split('(?![a-z])|')[0].replace(/\[sxz5\]\*$/, '')]); }
    }); });
    function long(a, b) { return b[0].length - a[0].length; } function tout(l) { return l.sort(long).map(function (x) { return x[1]; }).join('|'); }
    mots = [entiers.length && new RegExp('(^|[^a-z])(?:' + tout(entiers) + ')(?![a-z])', 'g'), courts.length && new RegExp('(^|[^a-z0-9])(?:' + tout(courts) + ')(?![a-z0-9])', 'g'), dedans.length && new RegExp('()(?:' + tout(dedans) + ')', 'g')].filter(Boolean);
    libres = innocents.length ? new RegExp('(^|[^a-z])(?:' + innocents.map(function (x) { return simple(x).replace(/ /g, '[^a-z]+').replace(/\*$/, '[a-z]*'); }).join('|') + ')(?![a-z])', 'g') : null;
    vus = {}; nbVus = 0;
  }
  /* ---- les phrases : on lit le texte comme une suite de mots simples, sans accents, sans ponctuation et sans lettres doublées ---- */
  var LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's', '!': 'i', '€': 'e' };
  function unique(s) { return s.replace(/([a-z])\1+/g, '$1'); }
  function phrases(l) { return l.length ? new RegExp('(^| )(?:' + l.map(function (x) { return '(?:' + unique(simple(x).replace(/['’-]/g, ' ')) + ')'; }).join('|') + ')s?(?= |$)', 'g') : null; }
  function mot(m) { var x = m.replace(/!+$/, ''); return /[a-z]/.test(x) && /[^a-z]/.test(x) ? x.replace(/[^a-z]/g, function (c) { return LEET[c] || c; }) : x; }
  function lecture(x) {
    var c = Array.from(x), l = [], m = '', p = [];
    function fin() { if (m) { var y = mot(m), z = '', q = []; for (var i = 0; i < y.length; i++) if (y[i] !== y[i - 1] || /[0-9]/.test(y[i])) { z += y[i]; q.push(p[i]); } if (z) { q.push(p[y.length - 1]); l.push([z, q]); } } m = ''; p = []; }
    c.forEach(function (o, i) { if (INVISIBLE.test(o)) return; var n = plat(o); if (/[a-z0-9@$€!]/.test(n)) { m += n; p.push(i); } else fin(); }); fin();
    /* k.y.s, n u d e : trois lettres seules ou plus à la suite font aussi un mot */
    var s = [], suite = []; function vider() { if (suite.length > 2) s.push([unique(suite.map(function (w) { return w[0]; }).join('')), [].concat.apply([], suite.map(function (w) { return w[1]; }))]); else s = s.concat(suite); suite = []; }
    l.forEach(function (w) { if (w[0].length === 1) suite.push(w); else { vider(); s.push(w); } }); vider();
    return s.length === l.length ? [l] : [l, s];
  }
  /* rend les endroits du texte où la phrase est trouvée : [[début, fin], ...] */
  function phrase(r, x) {
    var z = []; if (r) lecture(x).forEach(function (l) {
      var m, t = l.map(function (w) { return w[0]; }).join(' '); r.lastIndex = 0;
      while ((m = r.exec(t))) { var d = m.index + m[1].length, f = m.index + m[0].length, pos = 0, a = -1, b = -1; if (f <= d) { r.lastIndex++; continue; } l.forEach(function (w) { if (pos + w[0].length > d && pos < f) { if (a < 0) a = w[1][0]; b = w[1][w[1].length - 1]; } pos += w[0].length + 1; }); z.push([a, b]); }
    }); return z;
  }
  function pretPhrases() { if (graves) return; var g = F.PHRASES_GRAVES || {}; graves = {}; Object.keys(g).forEach(function (k) { graves[k] = phrases(g[k]); }); aides = phrases(F.PHRASES_AIDE || []); }
  function danger(x) { if (typeof x !== 'string' || x.length < 3) return ''; pretPhrases(); return Object.keys(graves).filter(function (k) { return phrase(graves[k], x.slice(0, 2000)).length; })[0] || ''; }
  /* dans un nom ou une ligne de chronique, on ne cache que la phrase, et en entier */
  function etoiles(x) {
    if (x.length < 3 || x.length > 2000) return x; pretPhrases(); var z = []; Object.keys(graves).forEach(function (k) { z = z.concat(phrase(graves[k], x)); }); if (!z.length) return x;
    var c = Array.from(x); z.forEach(function (y) { for (var i = y[0]; i <= y[1]; i++) if (!/\s/.test(c[i])) c[i] = INVISIBLE.test(c[i]) ? '' : '*'; }); return c.join('');
  }
  /* téléphones, e-mails, liens. Le lien d'invitation au salon reste (nubegames.fr), et un code de salon n'a pas assez de chiffres */
  var LIEN = /(?:https?:\/\/|www\.)[^\s<>"']+|[\p{L}\p{N}._%+-]+\s?(?:@|\(at\)|\[at\]|\(arobase\)|\sarobase\s)\s?[\p{L}\p{N}-]+(?:\s?\.\s?[\p{L}]{2,})+|(?:[\p{L}\p{N}-]+\.)+(?:(?:com|net|org|fr|gg|io|co|tv|xyz|eu)(?![\p{L}\p{N}])(?:[/?#][^\s<>"']*)?|[a-z]{2,6}\/[^\s<>"']+)/giu,
    TEL = /(^|[^\p{L}\p{N}])(\+?\(?\d(?:[\s.\-_/()]{0,3}\d){8,14})(?![\p{L}\p{N}])/gu, NOUS = /^(?:https?:\/\/)?(?:www\.)?nubegames\.fr(?:[/?#]|$)/i;
  function contacts(x) {
    var e = en(); return x.replace(LIEN, function (m) { return NOUS.test(m) ? m : /@|\(at\)|\[at\]|arobase/i.test(m) && !/^(?:https?:|www)/i.test(m) ? (e ? '[email hidden]' : '[e-mail masqué]') : (e ? '[link hidden]' : '[lien masqué]'); }).replace(TEL, function (m, a, n, i, t) { return dansNous(t, i + a.length) ? m : a + (e ? '[number hidden]' : '[numéro masqué]'); });
  }
  function dansNous(t, i) { var d = t.slice(0, i).search(/\S*$/); return NOUS.test(t.slice(d)); }
  function en() { return document.documentElement.lang === 'en'; }
  function pret() { if (!mots) preparer(F.MOTS_GRAVES || [], F.MOTS_INNOCENTS || []); }
  function cherche(r, s, place, l) { var m; r.lastIndex = 0; while ((m = r.exec(s))) { var d = m.index + m[1].length, f = m.index + m[0].length; if (f <= d) { r.lastIndex++; continue; } 
    /* « k*k* » : trop d'étoiles pour savoir, et un texte déjà masqué ne doit pas l'être deux fois */
    var b = s.slice(d, f); if (b.indexOf('*') < 0 || b.replace(/[^a-z0-9]/g, '').length >= 2 * b.replace(/[^*]/g, '').length) l.push([place[d], place[f - 1]]); } return l; }
  function masquer(x) {
    var c = Array.from(x), s = '', p = [], s2 = '', p2 = [], coupe = false, avant = '', zones = [], ok = [];
    c.forEach(function (o, i) {
      if (INVISIBLE.test(o)) return; var n = plat(o), suite = c[i + 1] || '';
      /* SuperMot, xXMotXx : une majuscule suivie d'une minuscule commence un mot, et une majuscule après une minuscule aussi */
      if (/[a-z]/.test(n) && o !== o.toLowerCase() && avant && (avant === avant.toLowerCase() || suite !== suite.toUpperCase())) { s2 += ' '; p2.push(i); coupe = true; }
      s += n; p.push(i); s2 += n; p2.push(i); avant = /[a-z]/.test(n) ? o : '';
    });
    mots.forEach(function (r) { cherche(r, s, p, zones); if (coupe) cherche(r, s2, p2, zones); });
    if (!zones.length) return x; if (libres) cherche(libres, s, p, ok);
    zones = zones.filter(function (z) { return !ok.some(function (y) { return z[0] <= y[1] && z[1] >= y[0]; }); });
    zones = zones.filter(function (z) { var b = c.slice(z[0], z[1] + 2).join('').normalize('NFD'); if (!/[\u0300-\u036f]/.test(b)) return true; b = simple(c.slice(z[0], z[1] + 1).join('')); return exacts.indexOf(b) < 0 && exacts.indexOf(b.replace(/s$/, '')) < 0; });
    zones.forEach(function (z) {
      while (c[z[1] + 1] && INVISIBLE.test(c[z[1] + 1])) z[1]++;
      var phrase = /\S{2}/.test(c.slice(z[0], z[1] + 1).join('').replace(/[^\s\p{L}\p{N}]/gu, '')), debut = true, i;
      for (i = z[0]; i <= z[1]; i++) {
        if (/\s/.test(c[i])) { if (phrase) debut = true; continue; } if (!c[i] || INVISIBLE.test(c[i])) { c[i] = ''; continue; }
        if (debut) debut = false; else c[i] = '*';
      }
    });
    return c.join('');
  }
  F.filtrer = function (x) {
    if (typeof x !== 'string' || x.length < 2) return x; pret(); var k = '$' + x; if (k in vus) return vus[k];
    if (nbVus++ > 600) { vus = {}; nbVus = 0; } return (vus[k] = masquer(etoiles(x)));
  };
  var dits = {}, nbDits = 0;
  F.filtrerMessage = function (x) {
    if (typeof x !== 'string' || F.memeEnvoye(x)) return x; var k = '$' + x; if (k in dits) return dits[k]; if (nbDits++ > 600) { dits = {}; nbDits = 0; }
    return (dits[k] = danger(x) ? (en() ? 'Message hidden' : 'Message masqué') : F.filtrer(contacts(x)));
  };
  /* le numéro d'aide : une petite carte en haut de l'écran, pour celui qui écrit seulement. Rien n'est envoyé ni noté. */
  var AIDE = {
    fr: ['Si ça ne va pas, tu peux en parler. Le 3114 est gratuit, jour et nuit. En cas de danger immédiat : 15 ou 112.', 'Hors de France : ', 'Fermer'],
    en: ['If you are having a hard time, you can talk to someone now. US and Canada: call or text 988. UK and Ireland: 116 123. In immediate danger, call your local emergency number.', 'Other countries: ', 'Close']
  };
  function montrerAide() {
    var t = AIDE[en() ? 'en' : 'fr'], d = document.getElementById('aideEcoute'), p, a, b; if (d) d.remove();
    d = document.createElement('aside'); d.id = 'aideEcoute'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;z-index:99999;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);box-sizing:border-box;width:min(440px,calc(100% - 24px));padding:16px 18px;background:#fff6e6;color:#181029;font:16px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px #0009';
    p = document.createElement('p'); p.style.cssText = 'margin:0 0 8px'; p.textContent = t[0]; d.appendChild(p);
    p = document.createElement('p'); p.style.cssText = 'margin:0 0 10px'; p.textContent = t[1]; a = document.createElement('a'); a.href = 'https://findahelpline.com'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'findahelpline.com'; a.style.color = '#8a1020'; p.appendChild(a); d.appendChild(p);
    b = document.createElement('button'); b.type = 'button'; b.textContent = t[2]; b.style.cssText = 'min-height:44px;padding:8px 18px;border:0;background:#181029;color:#fff6e6;font:600 16px system-ui,sans-serif;cursor:pointer'; b.onclick = function () { d.remove(); }; d.appendChild(b);
    document.body.appendChild(d);
  }
  F.filtre = {
    trouve: function (x) { return F.filtrer(x) !== x; }, danger: danger, regler: preparer, montrerAide: montrerAide,
    reglerPhrases: function (g, a) { F.PHRASES_GRAVES = g; if (a) F.PHRASES_AIDE = a; graves = null; vus = {}; dits = {}; },
    aide: function (x) { if (typeof x !== 'string') return false; pretPhrases(); return !danger(x) && !!phrase(aides, x.slice(0, 2000)).length; }
  };
  /* ---- branchement : le tchat (salon, partie, bulles) passe par chatList, les noms et les chroniques par FOF.esc ---- */
  if (F.chatList) { var liste = F.chatList; F.chatList = function () { return liste.apply(this, arguments).then(function (l) { (l || []).forEach(function (m) { m.msg = F.filtrerMessage(m.msg); m.name = F.filtrer(m.name); }); return l; }); }; }
  if (F.chatSend) { var envoi = F.chatSend; F.chatSend = function (n, m) { if (F.filtre.aide(m)) montrerAide(); return envoi.apply(this, arguments); }; }
  if (F.esc) { var esc = F.esc; F.esc = function (x) { return esc(typeof x === 'string' ? F.filtrer(x) : x); }; }
})(window.FOF = window.FOF || {});
