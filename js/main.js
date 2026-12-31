/* Nube Games · main.js · vanilla, sans bibliothèque, sans tracker */

/* =========================================================
   CONFIGURATION : les seules lignes à modifier au quotidien
   ========================================================= */
const SITE = {
  // Le formulaire écrit directement dans la table `bug_reports` du projet Supabase du jeu,
  // avec `context.source = 'site'`. Les messages sont donc lisibles au même endroit que les
  // signalements du jeu : /fields-of-fire/bugs.html
  supabaseUrl: 'https://wucrnsmogswphekitodw.supabase.co',
  supabaseKey: 'sb_publishable_1ah4C-mmBA8nhFTRGsx1LQ_qPzUB_eM',
  // Adresse affichée en secours si l'envoi échoue. Vide = rien n'est proposé.
  contactMail: 'nubegamesfr@gmail.com',
  // URL du jeu en ligne.
  playUrl: '/fields-of-fire/'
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
  const prepare = () => { if (modele && !app) { modele.after(modele.content.cloneNode(true)); app = $('.app'); plie(app); } };
  // téléphone : dans chaque écran, seul le premier groupe est ouvert, les autres s'ouvrent au toucher
  const plie = (z) => { if (tel.matches) $$('[data-ecran]', z).forEach(e => $$('details.g', e).forEach((d, n) => { d.open = !n && !e.querySelector('.lit>dl'); })); };
  if ($('main.regles')) plie($('main.regles'));
  tel.addEventListener('change', () => $$('details.g').forEach(d => { d.open = true; }));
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
    ecrans.forEach(e => e.classList.toggle('la', e === ecran));
    const regles = ecran.closest('.regles'), cats = regles && $('.cats', regles);
    if (app) app.classList.toggle('ouverte', !!regles);
    if (modele) document.title = regles ? modele.dataset.titre : titre;
    allume(regles ? 'regles' : ecran.dataset.ecran);
    let haut = 0;
    if (cats) $$('a', cats).forEach((a, n) => {
      const ici = a.hash === '#' + ecran.id;
      if (ici) { a.setAttribute('aria-current', 'true'); cats.scrollTo({ left: a.offsetLeft - (cats.clientWidth - a.offsetWidth) / 2 }); if (n) haut = cats.offsetTop; } else a.removeAttribute('aria-current');
    });
    scrollTo({ top: haut, behavior: 'instant' });
    requestAnimationFrame(() => { if (Math.abs(scrollY - haut) > 1) scrollTo({ top: haut, behavior: 'instant' }); });   // après le saut du navigateur vers l'ancre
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

  /* ---------- le corbeau bat des ailes ---------- */
  // La vidéo porte l'image en haut et sa découpe en bas : la carte graphique les réunit, donc le titre et le ruban restent derrière l'oiseau.
  // L'image fixe reste en place si la vidéo ne peut pas jouer, si les animations sont réduites ou en économie de données.
  const oiseau = $('.oiseau');
  if (oiseau && oiseau.dataset.film && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
    const lance = () => {
      const toile = document.createElement('canvas'), gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return;
      const petit = matchMedia('(max-width: 760px)').matches, lt = petit ? 720 : 944, ht = petit ? 574 : 752;
      toile.width = lt; toile.height = ht; gl.viewport(0, 0, lt, ht); toile.setAttribute('aria-hidden', 'true');
      const film = document.createElement('video');
      film.muted = film.loop = film.playsInline = true; film.setAttribute('muted', ''); film.setAttribute('playsinline', ''); film.preload = 'auto';
      const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(v.x,v.y*.5)).rgb;float a=smoothstep(.06,.94,texture2D(t,vec2(v.x,v.y*.5+.5)).r);gl_FragColor=vec4(c*a,a);}'));
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));
      let visible = false, montree = false, fini = false;
      const arrete = () => { fini = true; film.pause(); toile.remove(); oiseau.classList.remove('vole'); };
      // Appareil trop lent : si préparer une image prend plus de 18 ms, on garde l'image fixe et le site reste réactif.
      const temps = [];
      const suivante = () => (film.requestVideoFrameCallback ? film.requestVideoFrameCallback(dessine) : requestAnimationFrame(dessine));
      const dessine = () => {
        if (film.readyState >= 2) {
          const debut = performance.now();
          try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film); } catch (x) { return arrete(); }
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          if (temps.length < 13) { temps.push(performance.now() - debut); if (temps.length === 13 && temps.slice(1).sort((x, y) => x - y)[6] > 18) return arrete(); }
          if (!montree) { montree = true; oiseau.classList.add('vole'); }
        }
        if (!film.paused) suivante();
      };
      const regle = () => { if (fini) return; if (visible && !document.hidden) { const p = film.play(); if (p) p.catch(() => {}); } else film.pause(); };
      film.addEventListener('play', suivante);
      toile.addEventListener('webglcontextlost', () => { film.pause(); oiseau.classList.remove('vole'); });
      oiseau.append(toile); film.src = petit ? oiseau.dataset.filmTel : oiseau.dataset.film;
      // Au toucher d'un lien, l'oiseau se fige : tout le téléphone sert à ouvrir l'écran demandé.
      addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('a,button')) { film.pause(); setTimeout(regle, 600); } }, { capture: true, passive: true });
      new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; regle(); }).observe(oiseau);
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
  if (SITE.playUrl) $$('a[href="/fields-of-fire/"]').forEach(a => { a.href = SITE.playUrl; });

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
      say(t('C’est parti. On vous répond vite.', 'Sent. We’ll get back to you shortly.'), 'ok');
    } catch (err) {
      say(SITE.contactMail
        ? t('L’envoi a échoué. Écrivez-nous à ' + SITE.contactMail + '.', 'Sending failed. Write to ' + SITE.contactMail + '.')
        : t('L’envoi a échoué. Réessayez dans un moment.', 'Sending failed. Please try again in a moment.'), 'ko');
    } finally {
      btn.disabled = false;
    }
  });
})();
