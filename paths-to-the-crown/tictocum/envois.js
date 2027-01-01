/* TicTocum : « Envoie ton TicTocum ». Un joueur choisit une image de manuscrit de la liste, écrit son texte, et le propose.
   Rien n'apparaît chez les autres avant d'avoir été accepté sur tri.html. À charger après js/net.js, avant que monter() soit appelé.
   Sans ce fichier, aucun bouton, aucune page « Envoie ton TicTocum » : le reste de TicTocum ne change pas.
   Les textes des joueurs sont toujours posés comme du texte simple (textContent), jamais comme du HTML. */
(function (FOF) {
  'use strict';
  var IMAGES = 'bourreau bouton c_brennenberg c_during c_geltar c_goeli c_haigerloch c_hamle c_hausen c_hawart c_luppin c_morungen c_neidhart c_niune c_puller c_ringgenberg c_rubin c_scharpfenberg c_schreiber c_starkenberg c_trostberg c_warte c_zweter douves dragon grimace grylle hache hamac jambes kepha m112v m117v m121r m122v m126r m127r m130r m138r m142r m142v m145v m148r m151r m155r m166v m173r m179r m189r m190v m198v m200r m209r m209v m211r m240v m243v m244r m265r m39r m41r m48r m58r m65r m71r m73r m76r m80v m89v massue queck renard rose saignee'.split(' ');
  var CA = 'fof-ttm-auteur', CB = 'fof-ttm-brouillon', H = null, a, B, date = 0, ap, t, suite = 0, vers = 0;
  var T = {
    fr: { nom: 'Envoie ton TicTocum', acc: 'Choisis une enluminure, écris ta bêtise. Si elle est acceptée, tous les joueurs la verront.', go: 'Créer le mien', fermer: 'Fermer', image: 'L\'image', vise: 'Touche l\'endroit à montrer', zoom: 'Zoom', texte: 'Le texte', film: 'Petite vidéo', seul: 'Grand texte', titre: 'Titre', l1: 'Phrase 1', l2: 'Phrase 2', l3: 'Phrase 3', haut: 'En haut', bas: 'En bas', cn: 'Qui commente', ct: 'Son commentaire', compte: 'Le faux compte', qui: 'Nom du compte', leg: 'Description', fac: 'facultatif', lire: 'Rejouer', oui: 'J\'ai écrit ce texte. Il ne parle d\'aucune vraie personne et ne contient rien de privé. J\'accepte qu\'il soit publié dans le jeu, et seulement là, s\'il est retenu.', regle: 'Il sera lu avant d\'être montré. Pas de haine, pas de sexe explicite, pas de lien. Tu peux le retirer quand tu veux, depuis cet appareil.', envoyer: 'Envoyer', part: 'Envoi...', recu: 'Bien reçu. Il sera lu avant d\'être montré.', miens: 'Mes TicTocums', attente: 'En attente de lecture', accepte: 'Accepté, tout le monde peut le voir', refuse: 'Pas retenu', retirer: 'Retirer', sur: 'Retirer pour toujours ?', retire: 'C\'est retiré.', signaler: 'Signaler', signale: 'Signalement enregistré',
      raisons: { haine: 'Propos haineux ou harcèlement', menace: 'Menaces ou violence', personne: 'Vise une vraie personne', prive: 'Informations privées', sexe: 'Contenu sexuel explicite', pub: 'Publicité ou lien', copie: 'Texte pris ailleurs', illegal: 'Contraire à la loi', style: 'Pas dans le ton du jeu' },
      masque: 'Un mot est caché par des étoiles : il va trop loin.',
      enleve: 'Retiré du jeu', conteste: 'Pas d\'accord ? Écris-nous', lois: [['Conditions d\'utilisation', '/conditions.html'], ['Confidentialité', '/confidentialite.html']], contact: '/#contact',
      sNom: 'Signaler ce TicTocum', sQuoi: 'Quel est le problème ?', sAide: 'Explique en quelques mots. N\'écris ni ton nom ni ton adresse. Tu n\'auras pas de réponse ici.', sEcrire: 'Pour une réponse, écris-nous', sSuite: 'Une personne le lira. Le TicTocum reste visible en attendant.', sVide: 'Explique le problème en quelques mots.', sNon: 'Le signalement n\'est pas parti. Réessaie plus tard, ou écris-nous.',
      r: { texte: 'Il manque une phrase, ou un nom de compte contient un caractère interdit (lettres, chiffres, point et _ seulement).', lien: 'Pas de lien, d\'adresse ni de numéro de téléphone.', deja: 'Tu as déjà envoyé celui-là.', doucement: 'Cinq par jour, c\'est le maximum. Reviens demain, ton brouillon est gardé.', plein: 'La boîte est pleine aujourd\'hui. Reviens demain, ton brouillon est gardé.', invalide: 'Ce meme n\'est pas passé. Change l\'image ou le zoom et réessaie.', panne: 'Le serveur ne répond pas. Ton brouillon est gardé, réessaie plus tard.', accord: 'Coche la case avant d\'envoyer.', mal: 'Ton texte pousse quelqu\'un à se faire du mal, ou le menace pour de vrai. On ne le publie pas. Change-le.', mineurs: 'Ton texte contient une demande intime ou personnelle. On ne le publie pas, pour protéger les mineurs. Change-le.', vide: 'Écris au moins une phrase.', qui: 'Donne un nom au faux compte (2 lettres au moins).', stock: 'Ton navigateur bloque le stockage : impossible d\'envoyer, tu ne pourrais plus le retirer.' } },
    en: { nom: 'Send your TicTocum', acc: 'Pick an old painting, write something stupid. If it gets approved, every player will see it.', go: 'Make mine', fermer: 'Close', image: 'Picture', vise: 'Tap the spot to show', zoom: 'Zoom', texte: 'Words', film: 'Short video', seul: 'Big text', titre: 'Title', l1: 'Line 1', l2: 'Line 2', l3: 'Line 3', haut: 'Top', bas: 'Bottom', cn: 'Commenter', ct: 'Their comment', compte: 'The fake account', qui: 'Account name', leg: 'Description', fac: 'optional', lire: 'Play', oui: 'I wrote this. It is not about any real person and contains nothing private. It can be published in the game, and only there, if it is approved.', regle: 'Someone reads it before anyone sees it. No hate, nothing explicit, no links. You can take it down any time, from this device.', envoyer: 'Send', part: 'Sending...', recu: 'Got it. Someone will read it before it shows up.', miens: 'My TicTocums', attente: 'Waiting to be read', accepte: 'Approved, everyone can see it', refuse: 'Not picked', retirer: 'Take down', sur: 'Take down for good?', retire: 'Gone.', signaler: 'Report', signale: 'Report saved',
      raisons: { haine: 'Hate or harassment', menace: 'Threats or violence', personne: 'About a real person', prive: 'Private information', sexe: 'Explicit sexual content', pub: 'Advertising or a link', copie: 'Text taken from somewhere else', illegal: 'Against the law', style: 'Not a fit for the game' },
      masque: 'A word goes too far, so it shows as stars.',
      enleve: 'Taken out of the game', conteste: 'Disagree? Write to us', lois: [['Terms of use', '/en/terms.html'], ['Privacy', '/en/privacy.html']], contact: '/en/#contact',
      sNom: 'Report this TicTocum', sQuoi: 'What is wrong with it?', sAide: 'A few words are enough. Leave out your name and address. You will not get an answer here.', sEcrire: 'To get an answer, write to us', sSuite: 'Someone will read it. The TicTocum stays up in the meantime.', sVide: 'Tell us what is wrong in a few words.', sNon: 'Your report was not sent. Try again later, or write to us.',
      r: { texte: 'A line is missing, or an account name has a character we do not allow (letters, numbers, dot and _ only).', lien: 'No links, addresses or phone numbers.', deja: 'You already sent that one.', doucement: 'Five a day is the limit. Come back tomorrow, your draft is saved.', plein: 'The box is full today. Come back tomorrow, your draft is saved.', invalide: 'That one did not go through. Change the picture or the zoom and try again.', panne: 'The server is not answering. Your draft is saved, try again later.', accord: 'Tick the box before sending.', mal: 'This tells someone to hurt themselves, or threatens them for real. We will not publish it. Change it.', mineurs: 'This asks for something intimate or personal. We will not publish it, to keep minors safe. Change it.', vide: 'Write at least one line.', qui: 'Give the fake account a name (2 letters or more).', stock: 'Your browser blocks storage, so sending is off: you could not take it down later.' } }
  };
  var SITE = 'https://nubegames.fr';
  function versSite(nom, ou, p) { var l = H.creer('a', '', nom, p); l.href = SITE + ou; l.target = '_blank'; l.rel = 'noopener'; return l; }
  function srv() { return (H && H.o.envois) || FOF.TTM_ENVOIS.serveur; }
  function rpc(f, x) { if (!FOF.sbReq || (FOF.onlineEnabled && !FOF.onlineEnabled())) return Promise.reject(new Error('pas de serveur')); return FOF.sbReq('POST', 'rpc/' + f, x); }
  /* un numéro au hasard, différent de celui des votes : il sert seulement à retrouver et retirer ses envois. Créé au premier envoi. */
  function auteur(creer) {
    try {
      var n = localStorage.getItem(CA); if (/^[0-9a-f]{32}$/.test(n || '')) return n; if (!creer) return '';
      n = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      localStorage.setItem(CA, n); return localStorage.getItem(CA) === n ? n : '';
    } catch (e) { return ''; }
  }
  /* ce qui vient du serveur est revérifié ici aussi, puis transformé en meme du module */
  function nb(v, min, max, d) { v = +v; return v >= min && v <= max ? v : d; }
  function coupe(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  /* mots très graves : masqués à l'affichage (js/filtre.js). Ce qui est envoyé ne change pas ; tri.html demande le texte d'origine (brut) */
  function cache(v) { return FOF.filtrer ? FOF.filtrer(v) : v; }
  /* tout le texte d'un envoi : une phrase qui pousse à se faire du mal ou qui met un mineur en danger n'est ni envoyée, ni montrée */
  function danger(c) { var l = [c.titre, c.haut].concat(Array.isArray(c.t) ? c.t : [], [c.bas, c.ct, c.leg]).filter(function (x) { return typeof x === 'string' && x; }); return FOF.filtre ? FOF.filtre.danger(l.join(' ')) || [c.qui, c.cn].concat(l).map(function (x) { return FOF.filtre.danger(x || ''); }).filter(Boolean)[0] || '' : ''; }
  function aide(c) { return !!FOF.filtre && [c.titre, c.haut, c.bas, c.ct, c.leg].concat(c.t || []).some(FOF.filtre.aide); }
  function meme(id, c, brut) {
    if (!brut && id !== 'apercu' && c && danger(c)) return null;
    var tx = function (v, n) { v = coupe(v, n); return brut ? v : cache(v); };
    if (!c || !H.D.images[c.img] || IMAGES.indexOf(c.img) < 0) return null;
    var i = H.D.images[c.img], x = nb(c.x, 0, 100, 50), y = nb(c.y, 0, 100, 50), z = nb(c.z, 100, 600, 150), large = i.h > i.w ? 112 : 124, d = { qui: tx(c.qui, 24) || '...', leg: tx(c.leg, 90) }, p;
    if (c.f === 'seul') { d.haut = tx(c.haut, 60); d.bas = tx(c.bas, 40); p = [[x, y, z, 50]]; }
    else {
      d.titre = tx(c.titre, 60); d.t = (Array.isArray(c.t) ? c.t : []).slice(0, 3).map(function (l) { return tx(l, 60); }); if (!d.t.length) d.t = ['']; if (c.ct) d.com = [[tx(c.cn, 24), tx(c.ct, 70)]];
      p = d.t.map(function (l, n) { var r = d.t.length === 1 ? 1 : n / (d.t.length - 1); return [50 + (x - 50) * r, 50 + (y - 50) * r, large + (z - large) * r, 46, 0, 1]; });
    }
    p.forEach(function (e) { var b = Math.min(50, 5000 / e[2]); e[0] = Math.max(b, Math.min(100 - b, e[0])); });   // l'image couvre toujours toute la largeur
    return { id: id, joueur: true, img: c.img, k: c.f === 'seul' ? 'seul' : 'film', plans: p, fr: d, en: d };
  }
  function charger() {
    if (!srv() || Date.now() - date < 600000) return; date = Date.now(); var v = vers;
    Promise.resolve().then(function () { return srv().liste(H.lg); }).then(function (l) {
      if (v !== vers || !Array.isArray(l)) return; var dehors = FOF.TTM_RETIRES || [];
      var n = l.map(function (x) { return /^j-[0-9a-f]{12}$/.test(x.id) && dehors.indexOf(x.id) < 0 ? meme(x.id, x.contenu) : null; }).filter(Boolean);
      H.D.memes = H.D.memes.filter(function (m) { return !m.joueur; }).concat(n);
    }).catch(function () { date = Date.now() - 480000; });   // nouvel essai dans 2 minutes
  }

  /* ---- l'atelier ---- */
  function neuf() { return { f: 'film', img: 'm48r', x: 47, y: 30, z: 300, titre: '', t: ['', '', ''], haut: '', bas: '', cn: '', ct: '', qui: '', leg: '' }; }
  function lireB() { var n = neuf(), b = {}; try { b = JSON.parse(localStorage.getItem(CB)) || {}; } catch (e) {} for (var k in n) if (typeof b[k] === typeof n[k]) n[k] = b[k]; if (!Array.isArray(n.t) || n.t.length !== 3) n.t = ['', '', '']; if (IMAGES.indexOf(n.img) < 0) n.img = 'm48r'; return n; }
  function garder() { try { localStorage.setItem(CB, JSON.stringify(B)); } catch (e) {} }
  function envoi() {
    var c = { f: B.f, img: B.img, x: Math.round(B.x * 10) / 10, y: Math.round(B.y * 10) / 10, z: Math.round(B.z), qui: B.qui.trim().replace(/^@/, '').replace(/\s+/g, '_'), leg: B.leg };
    if (B.f === 'seul') { c.haut = B.haut; c.bas = B.bas; } else { c.titre = B.titre; c.t = B.t.map(function (x) { return x.trim(); }).filter(Boolean); if (B.ct.trim()) { c.ct = B.ct; c.cn = B.cn.trim().replace(/^@/, '').replace(/\s+/g, '_'); } }
    return c;
  }
  function voir(k, joue) {
    var c = envoi(), s = ap, m; c.qui = c.qui || 'ton_compte'; if (H.lg === 'en' && !B.qui) c.qui = 'your_account';
    if (B.f === 'seul') c.haut = c.haut || t.haut + '...'; else if (!c.t.length) c.t = [t.l1 + '...'];
    m = meme('apercu', c); var av = a.querySelector('.masque'), br = meme('apercu', c, true); if (av) av.textContent = JSON.stringify(br.fr) === JSON.stringify(m.fr) ? '' : H.propre(t.masque); H.arret(); H.rendre(s, m);
    if (joue) H.jouer(s); else H.plan(s, k === undefined ? m.plans.length - 1 : Math.max(0, Math.min(k, m.plans.length - 1)));
  }
  function bientot(k) { clearTimeout(suite); suite = setTimeout(function () { voir(k); }, 120); }
  function champ(p, cle, max, nom, fac, n) {
    var l = H.creer('label', '', '', p), h = H.creer('span', '', nom, l), i = H.creer('input', '', '', l), r = H.creer('small', '', '', h);
    i.type = 'text'; i.maxLength = max; i.autocomplete = 'off'; i.value = n === undefined ? B[cle] : B.t[n];
    function reste() { r.textContent = (fac && !i.value ? t.fac : max - i.value.length < 16 ? '' + (max - i.value.length) : ''); } reste();
    function place() { return n === undefined ? cle === 'titre' ? 0 : undefined : B.t.slice(0, n).filter(function (x) { return x.trim(); }).length; }
    i.oninput = function () { if (n === undefined) B[cle] = i.value; else B.t[n] = i.value; reste(); garder(); bientot(place()); };
    i.onfocus = function () { bientot(place()); };
    return i;
  }
  function dessiner() {
    a.textContent = ''; var c = H.creer, h = c('div', 'tete', '', a); c('h2', '', t.nom, h); var x = c('button', 'sortie', t.fermer, h); x.type = 'button'; x.onclick = fermer;
    var boite = c('div', 'apercu', '', a); ap = c('section', 'ttm-page vue', '', boite); ap.setAttribute('aria-hidden', 'true'); ap.inert = true; var jouerB = c('button', 'lire', t.lire, boite); jouerB.type = 'button'; jouerB.onclick = function () { voir(0, true); };
    var f = c('form', '', '', a); f.noValidate = true;
    /* l'image */
    var g = c('fieldset', '', '', f); c('legend', '', t.image, g); var fil = c('div', 'vignettes', '', g), choix = [];
    IMAGES.forEach(function (k, n) { if (!H.D.images[k]) return; var b = c('button', '', '', fil), i = c('img', '', '', b); b.type = 'button'; i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = H.lien(k); b.setAttribute('aria-label', t.image + ' ' + (n + 1)); b.setAttribute('aria-pressed', k === B.img); choix.push(b); b.onclick = function () { B.img = k; B.x = B.y = 50; B.z = 150; garder(); choix.forEach(function (y) { y.setAttribute('aria-pressed', y === b); }); mire(); voir(); }; });
    c('p', 'aide', t.vise, g); var v = c('button', 'mire', '', g), vi = c('img', '', '', v), croix = c('i', '', '', v); v.type = 'button'; v.setAttribute('aria-label', t.vise); vi.alt = ''; vi.draggable = false;
    var z = c('label', 'zoom', '', g); c('span', '', t.zoom, z); var zi = c('input', '', '', z); zi.type = 'range'; zi.min = 100; zi.max = 600; zi.step = 10; zi.oninput = function () { B.z = +zi.value; garder(); voir(); };
    function mire() { var i = H.D.images[B.img]; if (vi.dataset.k !== B.img) { vi.src = H.lien(B.img); vi.dataset.k = B.img; } v.style.aspectRatio = i.w + '/' + i.h; v.style.width = 'min(100%,' + Math.round(210 * i.w / i.h) + 'px)'; croix.style.left = B.x + '%'; croix.style.top = B.y + '%'; zi.value = B.z; }
    function la(e) { var r = v.getBoundingClientRect(); B.x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); B.y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)); mire(); garder(); bientot(); }
    v.onpointerdown = function (e) { v.setPointerCapture(e.pointerId); la(e); }; v.onpointermove = function (e) { if (v.hasPointerCapture(e.pointerId)) la(e); };
    v.onkeydown = function (e) { var d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!d) return; e.preventDefault(); B.x = Math.max(0, Math.min(100, B.x + d[0])); B.y = Math.max(0, Math.min(100, B.y + d[1])); mire(); garder(); bientot(); };
    /* le texte */
    g = c('fieldset', '', '', f); c('legend', '', t.texte, g); var deux = c('div', 'deux', '', g), zone = c('div', 'champs', '', g); c('p', 'aide masque', '', g).setAttribute('role', 'status');
    ['film', 'seul'].forEach(function (k) { var l = c('label', '', '', deux), r = c('input', '', '', l); r.type = 'radio'; r.name = 'ttm-forme'; r.checked = B.f === k; c('span', '', t[k], l); r.onchange = function () { B.f = k; garder(); champs(); voir(); }; });
    function champs() {
      zone.textContent = '';
      if (B.f === 'seul') { champ(zone, 'haut', 60, t.haut); champ(zone, 'bas', 40, t.bas, 1); }
      else { champ(zone, 'titre', 60, t.titre, 1); champ(zone, 't', 60, t.l1, 0, 0); champ(zone, 't', 60, t.l2, 1, 1); champ(zone, 't', 60, t.l3, 1, 2); champ(zone, 'cn', 24, t.cn, 1); champ(zone, 'ct', 70, t.ct, 1); }
    }
    champs();
    g = c('fieldset', '', '', f); c('legend', '', t.compte, g); champ(g, 'qui', 24, t.qui); champ(g, 'leg', 90, t.leg, 1);
    var ac = c('label', 'accord', '', f), ok = c('input', '', '', ac); ok.type = 'checkbox'; c('span', '', t.oui, ac);
    c('p', 'aide', t.regle, f);
    var lo = c('p', 'aide liens', '', f); t.lois.forEach(function (l) { versSite(l[0], l[1], lo); });
    var err = c('p', 'erreur', '', f); err.setAttribute('role', 'alert'); var go = c('button', 'go', t.envoyer, f); go.type = 'submit';
    f.onsubmit = function (e) {
      e.preventDefault(); var m = envoi(), n; err.textContent = ''; err.className = 'erreur';
      function dit(k) { err.textContent = H.propre(t.r[k] || t.r.panne); err.scrollIntoView({ block: 'nearest' }); }
      if (B.f === 'seul' ? !m.haut.trim() : !m.t.length) return dit('vide'); if (m.qui.length < 2) return dit('qui'); if (!ok.checked) return dit('accord');
      var dg = danger(m); if (dg) return dit(dg); if (aide(m)) FOF.filtre.montrerAide();
      n = auteur(true); if (!n) return dit('stock');
      go.disabled = true; go.textContent = t.part;
      Promise.resolve().then(function () { if (!srv()) throw 0; return srv().proposer(n, H.lg, m); }).then(function (r) {
        if (!r || !r.id) return dit(r && r.refus || 'panne');
        B = neuf(); garder(); dessiner(); var z = a.querySelector('form'), q = H.creer('p', 'erreur bien', t.recu); q.setAttribute('role', 'status'); z.insertBefore(a.querySelector('.mes'), z.firstChild); z.insertBefore(q, z.firstChild); z.scrollTop = 0;
      }, function () { dit('panne'); }).then(function () { go.disabled = false; go.textContent = t.envoyer; });
    };
    c('div', 'mes', '', f); mire(); voir(0); miens();
  }
  function miens() {
    var z = a.querySelector('.mes'), n = auteur(); if (!n || !srv()) return;
    Promise.resolve().then(function () { return srv().miens(n); }).then(function (l) {
      if (!z.isConnected || !Array.isArray(l)) return; z.textContent = ''; if (!l.length) return; H.creer('h3', '', t.miens, z);
      l.forEach(function (e) {
        var c = e.contenu || {}, d = H.creer('div', 'mien', '', z), i = H.creer('img', '', '', d), b = H.creer('div', '', '', d), r = H.creer('button', '', t.retirer, d), sur = false; i.alt = ''; if (H.D.images[c.img]) i.src = H.lien(c.img);
        H.creer('b', '', cache(c.titre || c.haut || (c.t || [])[0] || '...'), b); H.creer('small', '', e.etat !== 'refuse' ? t[e.etat] || '' : (e.retire ? t.enleve : t.refuse) + (t.raisons[e.raison] ? ' : ' + t.raisons[e.raison] : ''), b); if (e.etat === 'refuse') versSite(t.conteste, t.contact, b); r.type = 'button'; r.setAttribute('aria-live', 'polite');
        r.onclick = function () {
          if (!sur) { sur = true; r.textContent = H.propre(t.sur); return; } r.disabled = true;
          srv().reprendre(n, e.id).then(function (o) { if (!o) throw 0; d.textContent = t.retire; H.D.memes = H.D.memes.filter(function (m) { return m.id !== e.id; }); }).catch(function () { r.disabled = false; sur = false; r.textContent = t.retirer; H.dire(t.r.panne); });
        };
      });
    }).catch(function () {});
  }
  function poser(nom) { if (!a) { a = H.creer('div', 'ttm-atelier', '', H.el); a.setAttribute('role', 'dialog'); } a.setAttribute('aria-label', nom); a.hidden = false; H.el.classList.add('atelier'); }
  function ouvrir() { poser(t.nom); B = lireB(); dessiner(); a.querySelector('.sortie').focus({ preventScroll: true }); }
  /* signaler : il faut dire pourquoi. Rien n'annonce « enregistré » avant que le serveur l'ait confirmé. */
  function plainte(m, bouton) {
    poser(t.sNom); H.arret(); ap = null; a.textContent = ''; var c = H.creer, h = c('div', 'tete', '', a); c('h2', '', t.sNom, h); var x = c('button', 'sortie', t.fermer, h); x.type = 'button'; x.onclick = fermer;
    var f = c('form', '', '', a), d = m[H.lg], l, z, e, go; f.noValidate = true; c('p', 'cite', d.titre || d.haut || (d.t || [])[0] || '', f);
    l = c('label', '', '', f); c('span', '', t.sQuoi, l); z = c('textarea', '', '', l); z.maxLength = 300; z.rows = 4; c('p', 'aide', t.sAide, f); versSite(t.sEcrire, t.contact, c('p', 'aide liens', '', f));
    e = c('p', 'erreur', '', f); e.setAttribute('role', 'alert'); go = c('button', 'go', t.signaler, f); go.type = 'submit'; z.focus({ preventScroll: true });
    f.onsubmit = function (v) {
      v.preventDefault(); var n, mots = z.value.trim(); e.textContent = ''; if (mots.length < 3) { e.textContent = H.propre(t.sVide); return; }
      n = auteur(true); go.disabled = true;
      Promise.resolve().then(function () { if (!n) throw 0; return srv().signaler(n, m.id, mots); }).then(function (o) {
        if (o !== true) throw 0; bouton.textContent = H.propre(t.signale); bouton.disabled = true; f.textContent = ''; c('p', 'erreur bien', t.signale + '.', f).setAttribute('role', 'status'); c('p', 'aide', t.sSuite, f); versSite(t.sEcrire, t.contact, c('p', 'aide liens', '', f)); x.focus({ preventScroll: true });
      }).catch(function () { go.disabled = false; e.textContent = H.propre(t.sNon); });
    };
  }
  function fermer() { clearTimeout(suite); if (!a || a.hidden) return; a.hidden = true; ap = null; a.textContent = ''; H.el.classList.remove('atelier'); H.reprendre(); }

  FOF.TTM_ENVOIS = {
    /* le pont vers le serveur du jeu. monter({ envois: {...} }) peut en donner un autre (maquette, essais) */
    serveur: {
      proposer: function (n, lg, m) { return rpc('fof_ttm_proposer', { p_auteur: n, p_lg: lg, p_meme: m }); },
      liste: function (lg) { return rpc('fof_ttm_envois', { p_lg: lg }); },
      miens: function (n) { return rpc('fof_ttm_mes_envois', { p_auteur: n }); },
      reprendre: function (n, id) { return rpc('fof_ttm_reprendre', { p_auteur: n, p_id: id }); },
      signaler: function (n, id, mots) { return rpc('fof_ttm_signaler', { p_auteur: n, p_id: id, p_mots: mots }); },
      tri: function (cle, etat) { return rpc('fof_ttm_tri', { p_cle: cle, p_etat: etat }); },
      trier: function (cle, id, choix, raison) { return rpc('fof_ttm_trier', { p_cle: cle, p_id: id, p_choix: choix, p_raison: raison || null }); }
    },
    raisons: T.fr.raisons, danger: danger,
    brancher: function (h) { H = h; t = T[h.lg]; a = null; date = 0; vers++; },
    surOuvrir: function () { charger(); if (a && !a.hidden && ap) voir(0); },   // une bataille a pu fermer TicTocum : on retrouve son brouillon
    ouvrir: ouvrir, fermer: fermer, meme: meme, recharger: function () { date = 0; charger(); },
    invite: function (s) { var z = H.creer('div', 'ttm-invite', '', s), i = H.creer('img', '', '', z), b; i.alt = ''; i.src = H.lien('m145v'); H.creer('h3', '', t.nom, z); H.creer('p', '', t.acc, z); b = H.creer('button', '', t.go, z); b.type = 'button'; b.onclick = ouvrir; },
    signal: function (m, p) {
      if (m.id.indexOf('j-')) return; var b = H.creer('button', 'ttm-signal', t.signaler, p); b.type = 'button';
      b.onclick = function () { plainte(m, b); };
      /* un meme de joueur n'est pas dans la liste des autres (autre langue, fil jamais ouvert) : on ne propose pas de l'envoyer à quelqu'un */
      Promise.resolve().then(function () { var g = p.closest('.ttm-page'), e = g && g.querySelector('.env'); if (e) e.remove(); });
    }
  };
})(window.FOF = window.FOF || {});
