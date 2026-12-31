/* Nube Games · main.js · vanilla, sans bibliothèque, sans tracker */

/* =========================================================
   CONFIGURATION : les seules lignes à modifier au quotidien
   ========================================================= */
const SITE = {
  // Le formulaire écrit directement dans la table `bug_reports` du projet Supabase du jeu,
  // avec `context.source = 'site'`. Les messages sont donc lisibles au même endroit que les
  // signalements du jeu : /paths-to-the-crown/bugs.html
  supabaseUrl: 'https://wucrnsmogswphekitodw.supabase.co',
  supabaseKey: 'sb_publishable_1ah4C-mmBA8nhFTRGsx1LQ_qPzUB_eM',
  // Adresse affichée en secours si l'envoi échoue. Vide = rien n'est proposé.
  contactMail: 'nubegamesfr@gmail.com',
  // URL du jeu en ligne.
  playUrl: '/paths-to-the-crown/'
};

(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- menu du téléphone ---------- */
  const menu = $('.menu'), liens = $('#liens');
  if (menu && liens) {
    const ouvre = (o) => { menu.setAttribute('aria-expanded', o); liens.classList.toggle('ouvert', o); doc.classList.toggle('fige', o); };
    menu.addEventListener('click', () => ouvre(menu.getAttribute('aria-expanded') !== 'true'));
    liens.addEventListener('click', (e) => { if (e.target.closest('a')) ouvre(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { ouvre(false); menu.focus(); } });
    matchMedia('(min-width: 1001px)').addEventListener('change', (e) => { if (e.matches) ouvre(false); });
  }

  /* ---------- téléphone : une section = un écran, choisi par l'adresse (#dirigeants, #jouer...) ---------- */
  const tel = matchMedia('(max-width: 760px)');
  const modele = $('.app-regles'), titre = document.title;
  let app = null;                                                   // les règles, gardées dans l'accueil : pas de rechargement
  const prepare = () => { if (modele && !app) { modele.after(modele.content.cloneNode(true)); app = $('.app'); suit(app); } };
  // règles : le sommaire souligne la partie qu'on est en train de lire
  const suit = (z) => {
    const liens = $$('.cats a', z), vu = new IntersectionObserver((l) => l.forEach(x => {
      if (!x.isIntersecting) return;
      liens.forEach(a => { if (a.hash === '#' + x.target.id) { a.setAttribute('aria-current', 'true'); const c = a.parentNode; c.scrollTo({ left: a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2 }); } else a.removeAttribute('aria-current'); });
    }), { rootMargin: '-30% 0px -65% 0px' });
    $$('.texte>section', z).forEach(s => vu.observe(s));
  };
  if ($('main.regles')) suit($('main.regles'));
  const montre = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!tel.matches) { if (modele && h.startsWith('r-')) location.replace($('.onglets [data-onglet="regles"]').href + '#' + h.slice(2)); return; }
    if (modele && h.startsWith('r-')) prepare();
    const ecrans = $$('[data-ecran]');
    if (!ecrans.length) return;
    const cible = h ? document.getElementById(h) : null;
    if (cible && cible.id === 'main') return;                       // lien « aller au contenu »
    const ecran = (cible && cible.closest('[data-ecran]')) || ecrans[0];
    if (ecran.dataset.ecran === 'ordi') { location.replace('#r-' + h); return; }   // tour et carte : sur téléphone, ils sont dans les règles
    const deja = ecran.classList.contains('la') && scrollY > 0;
    ecrans.forEach(e => e.classList.toggle('la', e === ecran));
    if (window.ngEssai) window.ngEssai();
    const regles = ecran.closest('.regles');
    if (app) app.classList.toggle('ouverte', !!regles);
    if (modele) document.title = regles ? modele.dataset.titre : titre;
    allume(regles ? 'regles' : ecran.dataset.ecran === 'essai' ? 'jouer' : ecran.dataset.ecran);
    const but = regles && cible && cible !== $('section', regles) ? cible : null;      // une partie des règles, sinon le haut de l'écran
    const place = () => { if (but) but.scrollIntoView({ behavior: deja ? 'smooth' : 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); };
    place(); if (!deja) requestAnimationFrame(place);                // après le saut du navigateur vers l'ancre
  };
  const allume = (k) => $$('.onglets a').forEach(a => { if (a.dataset.onglet === k) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if ($('[data-ecran]')) {
    addEventListener('hashchange', montre); tel.addEventListener('change', montre); montre();
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || !tel.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (modele && a.pathname === $('.onglets [data-onglet="regles"]').pathname && !a.dataset.lang) {
        e.preventDefault(); const but = '#r-' + (a.hash.slice(1) || modele.content.querySelector('section').id.slice(2));
        if (location.hash === but) scrollTo({ top: 0 }); else location.hash = but;
      } else if (a.hash && a.hash === location.hash && a.closest('.onglets')) scrollTo({ top: 0 });
    });
    // l'onglet s'allume dès que le doigt se pose, sans attendre qu'il se lève
    const barre = $('.onglets');
    let avant = null;
    barre.addEventListener('pointerdown', (e) => { const a = e.target.closest('a'); if (a && tel.matches) { avant = $('[aria-current]', barre); allume(a.dataset.onglet); } });
    barre.addEventListener('pointercancel', () => { if (avant) allume(avant.dataset.onglet); });
    // le reste se prépare pendant que l'accueil est lu
    const repos = window.requestIdleCallback || ((f) => setTimeout(f, 600));
    addEventListener('load', () => repos(() => {
      if (!tel.matches || (navigator.connection && navigator.connection.saveData)) return;
      prepare(); $$('.dirigeants img').forEach(i => { i.loading = 'eager'; });
    }));
  }

  /* ---------- téléphone : le ruban se déroule à l'ouverture, puis suit la lecture ---------- */
  const rouleau = $('.rouleau');
  if (rouleau && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const r = JSON.parse(rouleau.dataset.axe), ruban = $('.ruban'), page = $('.page');
    let y = r.d, boucle = 0, dernier = 0;
    const pas = (maintenant) => {
      boucle = 0;
      if (!tel.matches) { ruban.style.clipPath = ''; return; }
      if (!page.classList.contains('la')) return;
      const u = page.clientWidth / 390, haut = ruban.offsetTop;
      const but = Math.max(r.d, Math.min(r.f, (scrollY + innerHeight - 76 - 62 - haut) / u));   // 76 : la barre d'onglets
      const dt = Math.min(50, maintenant - dernier || 16); dernier = maintenant;
      y += (but - y) * (1 - Math.exp(-dt / (scrollY > 4 ? 45 : 170))); if (Math.abs(but - y) < .5) y = but;   // suit le doigt de près, se déroule plus doucement à l'ouverture
      const k = (y - r.d) / 10, i = Math.min(r.x.length - 1, Math.floor(k)), x = r.x[i] + ((r.x[i + 1] ?? r.x[i]) - r.x[i]) * (k - i);
      const reste = (r.f - y) / (r.f - r.d), t = y >= r.f ? 0 : .45 + .55 * reste;              // le rouleau s'amincit en se vidant
      ruban.style.clipPath = y >= r.f ? 'none' : `inset(0 0 ${(r.h - y) * u}px 0)`;
      rouleau.style.transform = `translate(${x * u - 24}px, ${haut + y * u - 24}px) rotate(${-y * 1.6}deg) scale(${t * u})`;
      if (y !== but) boucle = requestAnimationFrame(pas);
    };
    const va = () => { if (!boucle) { dernier = 0; boucle = requestAnimationFrame(pas); } };
    addEventListener('scroll', va, { passive: true }); addEventListener('resize', va); addEventListener('hashchange', () => { y = r.d; va(); }); va();
  }

  /* ---------- le tour à essayer et la carte des terrains : chargés à part, quand on s'en approche ---------- */
  const interactif = $$('#essai,.terrains').concat(modele ? $$('.terrains', modele.content) : []);
  if (interactif.length) {
    let charge = false, dirigeant = null;
    const charge_ = () => { if (charge) return; charge = true; const s = document.createElement('script'); s.src = interactif[0].dataset.js; s.onload = () => { if (dirigeant && window.ngChef) window.ngChef(dirigeant); }; document.body.append(s); };
    if ('IntersectionObserver' in window) { const v = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { v.disconnect(); charge_(); } }, { rootMargin: '900px' }); interactif.forEach(x => v.observe(x)); } else charge_();
    addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(charge_), 1500));
    // depuis la carte d'un dirigeant : le tour s'ouvre avec lui
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-dirigeant]'); if (!a) return;
      dirigeant = a.dataset.dirigeant; $('#essai').dataset.chef = dirigeant; if (window.ngChef) window.ngChef(dirigeant); else charge_();
    });
  }

  /* ---------- changer de langue sans perdre sa place ---------- */
  const LIEUX = { 'le-jeu': 'the-game', victoires: 'victory', tour: 'turn', carte: 'map', unites: 'units', dirigeants: 'lords', tyrannie: 'tyranny', jouer: 'play' };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a.langue'); if (!a) return;
    let h = decodeURIComponent(location.hash.slice(1));
    if (!tel.matches) { h = ''; $$('main section[id], main div[id]').forEach(x => { const r = x.getBoundingClientRect(); if (r.height && r.top < innerHeight / 2) h = x.id; }); if (scrollY < innerHeight / 2) h = ''; }
    const r = h.startsWith('r-'), k = r ? h.slice(2) : h, autre = LIEUX[k] || Object.keys(LIEUX).find(x => LIEUX[x] === k) || k;
    a.hash = autre && autre !== 'top' ? (r ? 'r-' : '') + autre : '';
  }, true);

  /* ---------- le corbeau bat des ailes ---------- */
  // Une seule peinture, découpée une fois en quatre pièces : aile du fond, corps, ruban, aile de devant. La carte graphique plie les pièces, rien n'est redécoupé, donc aucun bord ne peut clignoter.
  // Au départ, les pièces sont exactement à la place de l'image fixe. Celle-ci reste si les animations sont réduites, en économie de données ou si l'appareil est trop lent.
  const oiseau = $('.oiseau');
  if (oiseau && oiseau.dataset.pieces && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
    const PIECES = [[1206, 202, 1555, 624, 0.72838, 0.0, 0.9906, 0.38736], [703, 519, 1769, 1031, 0.0, 0.52989, 0.80075, 1.0], [1070, 916, 1330, 1107, 0.80451, 0.52989, 1.0, 0.7046], [393, 148, 1357, 720, 0.0, 0.0, 0.72462, 0.52529]];   // x0, y0, x1, y1 dans la peinture (2400 x 1464), puis place dans l'image
    const CADRE = [370, -80, 1430, 1210], N = 28, DUREE = 4000;
    const lance = async () => {
      const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return;
      const image = new Image(); image.src = matchMedia('(max-width: 760px)').matches ? oiseau.dataset.piecesTel : oiseau.dataset.pieces;
      try { await image.decode(); } catch (x) { return; }
      const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es
        in vec2 q; in vec2 uv; in float k; uniform float p; uniform vec4 cadre; out vec2 v;
        vec2 coup(vec2 c, float force, float rayon) { vec2 d = q - c; float r = min(1., length(d) / rayon), a = force * pow(r, 1.3) * (sin(p - .75 * r) + sin(.75 * r)); return mat2(cos(a), sin(a), -sin(a), cos(a)) * d - d; }
        float onde(float t, float o) { return sin(t + o) - sin(o); }
        void main() {
          float penche = .008 * sin(p); vec2 m = vec2(-(q.y - 660.) * penche, (q.x - 1300.) * penche - 4. * (sin(p - .9) + sin(.9)));
          if (k > 2.5) m += coup(vec2(1300., 650.), .13, 900.);
          else if (k < .5) m += coup(vec2(1400., 610.), -.11, 420.);
          else if (k > 1.5) { float d = max(0., 1290. - q.x), f = d / 210. * smoothstep(930., 990., q.y); m += vec2(6. * f * onde(2. * p, 1. - d / 70.), 15. * f * onde(2. * p, -d / 55.)); }
          v = uv; vec2 s = (q + m - cadre.xy) / cadre.zw * 2. - 1.; gl_Position = vec4(s.x, -s.y, 0., 1.);
        }`));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `#version 300 es
        precision mediump float; in vec2 v; uniform sampler2D t; out vec4 c; void main() { c = texture(t, v, -.35); }`));
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      const pts = [], tri = [];
      PIECES.forEach((c, k) => {
        const base = pts.length / 5;
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N, b = j / N; pts.push(c[0] + (c[2] - c[0]) * a, c[1] + (c[3] - c[1]) * b, c[4] + (c[6] - c[4]) * a, c[5] + (c[7] - c[5]) * b, k); }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = base + j * (N + 1) + i; tri.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); }
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tri), gl.STATIC_DRAW);
      [['q', 2, 0], ['uv', 2, 8], ['k', 1, 16]].forEach(([nom, n, o]) => { const l = gl.getAttribLocation(prog, nom); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 20, o); });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4fv(gl.getUniformLocation(prog, 'cadre'), CADRE);
      const phase = gl.getUniformLocation(prog, 'p');
      toile.setAttribute('aria-hidden', 'true'); oiseau.append(toile);
      const taille = () => { const l = Math.min(1430, Math.round(oiseau.clientWidth * Math.min(2, devicePixelRatio || 1))); if (l && toile.width !== l) { toile.width = l; toile.height = Math.round(l * CADRE[3] / CADRE[2]); gl.viewport(0, 0, l, toile.height); dessine(); } };
      let visible = false, tourne = 0, avant = 0, temps = 0, fini = false; const ecarts = [];
      const dessine = () => { gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(phase, temps / DUREE * 2 * Math.PI); gl.drawElements(gl.TRIANGLES, tri.length, gl.UNSIGNED_SHORT, 0); };
      const pas = (t) => {
        const e = avant ? t - avant : 0; avant = t; temps = (temps + Math.min(e, 50)) % DUREE; dessine(); oiseau.classList.add('vole');
        if (e && ecarts.length < 40) { ecarts.push(e); if (ecarts.length === 40 && ecarts.slice(10).sort((x, y) => x - y)[15] > 60) { fini = true; oiseau.classList.remove('vole'); toile.remove(); return; } }
        tourne = requestAnimationFrame(pas);
      };
      const regle = () => { cancelAnimationFrame(tourne); avant = 0; if (!fini && visible && !document.hidden) tourne = requestAnimationFrame(pas); };
      window.ngCorbeau = (ms) => { cancelAnimationFrame(tourne); temps = ms; dessine(); oiseau.classList.add('vole'); };
      toile.addEventListener('webglcontextlost', () => { fini = true; cancelAnimationFrame(tourne); oiseau.classList.remove('vole'); });
      taille(); addEventListener('resize', taille);
      new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) taille(); regle(); }).observe(oiseau);
      document.addEventListener('visibilitychange', regle);
    };
    if (document.readyState === 'complete') lance(); else addEventListener('load', () => (window.requestIdleCallback || setTimeout)(lance));
  }

  /* ---------- téléphone : les dirigeants en cartes à faire glisser, avec leurs portraits pour choisir ---------- */
  const liste = $('.dirigeants ul');
  if (liste) {
    const cartes = Array.from(liste.children), choix = document.createElement('div');
    choix.className = 'choix';
    cartes.forEach((c) => {
      const b = document.createElement('button'), i = c.querySelector('img').cloneNode();
      b.type = 'button'; b.setAttribute('aria-label', c.querySelector('h3').textContent); i.alt = ''; b.append(i);
      b.addEventListener('click', () => liste.scrollTo({ left: c.offsetLeft - liste.offsetLeft - (liste.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }));
      choix.append(b);
    });
    liste.before(choix);
    const actif = (n) => Array.from(choix.children).forEach((b, k) => {
      b.setAttribute('aria-pressed', k === n);
      if (k === n) choix.scrollTo({ left: b.offsetLeft - choix.offsetLeft - (choix.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    });
    actif(0);
    if ('IntersectionObserver' in window) {
      const vu = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting && tel.matches) actif(cartes.indexOf(e.target)); }), { root: liste, threshold: .7 });
      cartes.forEach(c => vu.observe(c));
    }
  }

  /* ---------- liens du jeu ---------- */
  if (SITE.playUrl) $$('a[href="/paths-to-the-crown/"]').forEach(a => { a.href = SITE.playUrl; });

  /* ---------- formulaire ---------- */
  const form = $('#contact');
  if (!form) return;
  const msg = $('#form-msg');
  const t = (fr, en) => (doc.lang === 'en' ? en : fr);

  const say = (txt, cls) => { if (!msg) return; msg.textContent = txt; msg.className = 'form-msg ' + (cls || ''); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.querySelector('[name="_honey"]').value) return;       // piège à robots

    // garde-fou contre les envois répétés : un message par demi-minute depuis ce navigateur.
    // Ce n'est qu'un premier filtre - la vraie limitation doit être posée côté serveur.
    try {
      const last = +(localStorage.getItem('nube-sent') || 0);
      if (Date.now() - last < 30000) {
        say(t('Message déjà envoyé. Patientez une trentaine de secondes.', 'Message already sent. Please wait about thirty seconds.'), 'ko');
        return;
      }
    } catch (x) {}

    const name = form.querySelector('[name="name"]');
    const mail = form.querySelector('[name="email"]');
    if (!name.value.trim()) { say(t('Il manque votre nom ou votre pseudo.', 'Please add your name or handle.'), 'ko'); name.focus(); return; }
    if (!mail.value.trim() || !mail.checkValidity()) { say(t('Vérifiez votre e-mail, par exemple nom@domaine.fr.', 'Please check your e-mail, for example name@domain.com.'), 'ko'); mail.focus(); return; }

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    say(t('Envoi…', 'Sending…'));
    try {
      const d = Object.fromEntries(new FormData(form));
      const r = await fetch(SITE.supabaseUrl + '/rest/v1/bug_reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SITE.supabaseKey, Prefer: 'return=minimal' },
        body: JSON.stringify({
          message: (d.message || '').slice(0, 3000),   // la base refuse au-delà de 3000 caractères
          contact: [d.name, d.email].filter(Boolean).join(' · ').slice(0, 200),
          context: { source: 'site', motif: d.motif || null, lang: doc.lang || 'fr', ua: navigator.userAgent.slice(0, 200) }
        })
      });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      try { localStorage.setItem('nube-sent', String(Date.now())); } catch (x) {}
      say(t('Message envoyé. Nous vous répondrons par e-mail.', 'Message sent. We’ll reply by e-mail.'), 'ok');
    } catch (err) {
      say(SITE.contactMail
        ? t('L’envoi a échoué. Écrivez-nous à ' + SITE.contactMail + '.', 'Sending failed. Write to ' + SITE.contactMail + '.')
        : t('L’envoi a échoué. Réessayez dans un moment.', 'Sending failed. Please try again in a moment.'), 'ko');
    } finally {
      btn.disabled = false;
    }
  });
})();
