/* Paths to the Crown - jeu en ligne : salons (code), synchronisation de l'état par Supabase (REST + sondage) */
(function (FOF) {
  'use strict';
  var C = FOF.CONFIG;
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  FOF.onlineEnabled = function () { return !!(C.supabaseUrl && C.supabaseKey); };

  function req(method, path, body, prefer) {
    var h = { apikey: C.supabaseKey, Authorization: 'Bearer ' + C.supabaseKey, 'Content-Type': 'application/json' };
    if (prefer) h.Prefer = prefer;
    var envoi = Date.now();
    return fetch(C.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (FOF.horloge) FOF.horloge.note(r.headers.get('Date'), envoi, Date.now());   // l'heure du serveur, pour la musique commune
        if (r.status === 204) return null;
        return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) { var e = new Error((j && j.message) || ('Erreur serveur ' + r.status)); e.status = r.status; e.code = j && j.code; throw e; } return j; });
      });
  }
  FOF.sbReq = req;
  // v1.9.28 - les salons et le tchat passent par des fonctions serveur (voir securite-1-fonctions.sql)
  function rpc(fn, args) { return req('POST', 'rpc/' + fn, args); }

  /* v1.9.28 - identité de ce joueur (par onglet, pour pouvoir tester à plusieurs onglets).
     Le secret ne quitte l'onglet que vers les fonctions serveur ; les sièges du salon, lisibles par
     tous les joueurs, n'en contiennent que l'empreinte (sha256, 32 caractères), calculée aussi par
     le serveur. Lire un salon ne permet donc plus de jouer à la place de quelqu'un. */
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function empreinte(sec) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('Ce navigateur ne permet pas le jeu en ligne (connexion non sécurisée ou navigateur trop ancien).'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(sec)).then(function (h) { return hex(h).slice(0, 32); });
  }
  FOF.identity = function () {
    var sec = null, cid = null;
    try { sec = sessionStorage.getItem('fof-sec'); cid = sessionStorage.getItem('fof-cid'); } catch (e) {}
    if (sec && cid) return Promise.resolve({ cid: cid, sec: sec });
    var a = new Uint8Array(16); crypto.getRandomValues(a); sec = hex(a);
    return empreinte(sec).then(function (c) {
      try { sessionStorage.setItem('fof-sec', sec); sessionStorage.setItem('fof-cid', c); } catch (e) {}
      return { cid: c, sec: sec };
    });
  };

  /* v1.9.28 - tout ce qui vient du serveur est revu avant affichage : un client modifié pourrait y
     glisser du code HTML (noms, types de bâtiments, journal). Les textes du jeu ne contiennent
     jamais ces caractères ; on les retire donc partout dans l'état et les sièges. */
  var INTERDITS = /[<>"`]/g;
  function nettoie(o) {
    if (typeof o === 'string') return o.replace(INTERDITS, '');
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) o[i] = nettoie(o[i]); return o; }
    if (o && typeof o === 'object') { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) o[k] = nettoie(o[k]); return o; }
    return o;
  }
  FOF.nettoie = nettoie;
  function nomPropre(n) { return nettoie(String(n || '')).trim() || 'Joueur'; }   // le serveur refuse ces caractères dans un nom
  // un dirigeant ou une couleur qui n'existe pas empêcherait d'exclure ce joueur et de lancer la partie : à l'écran, on lui donne le premier libre
  function connus(l) {
    var D = Object.keys(FOF.LEADERS), C = FOF.PLAYER_COLORS.map(function (c) { return c.id; });
    function libre(L, k) { return L.filter(function (v) { return !l.some(function (s) { return s[k] === v; }); })[0] || L[0]; }
    l.forEach(function (s) { if (D.indexOf(s.leader) < 0) s.leader = libre(D, 'leader'); if (C.indexOf(s.color) < 0) s.color = libre(C, 'color'); });
  }
  // les sièges tels que le serveur les garde : on les lui rend à l'identique, il refuse qu'un joueur change le siège d'un autre
  function ligne(rows) { var b = rows && rows.length ? JSON.stringify(rows[0].seats || []) : '', r = b ? nettoie(rows[0]) : null; if (r) { Object.defineProperty(r, 'bruts', { value: JSON.parse(b) }); connus(r.seats); } if (r && r.state && FOF.partieIci) FOF.partieIci(r.state); return r; }   // v1.0 : chronique et batailles dans la langue de cette page
  function newCode() { var s = ''; var a = new Uint32Array(5); crypto.getRandomValues(a); for (var i = 0; i < 5; i++) s += ALPHA[a[i] % ALPHA.length]; return s; }   // v1.0 : tirage que personne ne peut prévoir
  FOF.normCode = function (c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); };

  /* ---------- Salon ---------- */
  function Room(code, id) { this.code = code; this.cid = id.cid; this.sec = id.sec; this.row = null; this.timer = null; this.listeners = []; this.busy = false; }
  Room.prototype.seatIndex = function () { var s = this.row ? this.row.seats : []; for (var i = 0; i < s.length; i++) if (s[i].cid === this.cid) return i; return -1; };
  Room.prototype.isHost = function () { return this.row && this.row.host_id === this.cid; };
  Room.prototype.on = function (fn) { this.listeners.push(fn); };
  Room.prototype.emit = function () { var self = this; this.listeners.forEach(function (f) { f(self.row); }); };
  Room.prototype.fetch = function () {
    var self = this;
    return rpc('fof_room_get', { p_code: this.code }).then(function (rows) {
      var r = ligne(rows); if (!r) throw new Error('Salon introuvable : ' + self.code);
      self.row = r; return self.row;
    });
  };
  Room.prototype.poll = function () {
    var self = this;
    if (this.busy) return Promise.resolve();
    var v = this.row ? this.row.version : -1;
    return rpc('fof_room_get', { p_code: this.code, p_after: v }).then(function (rows) {
      var r = ligne(rows);
      self.liaison(true);
      if (r && (!self.row || r.version > self.row.version)) { self.retard = null; self.row = r; self.emit(); }
      else if (self.retard && !self.busy) return self.pushState(self.retard);   // le coup joué pendant la coupure part enfin
    }).catch(function () { self.liaison(false); });
  };
  // v1.0 - la connexion se coupe : on le dit au joueur après deux essais manqués (voir bulles.js), et on le dit aussi quand elle revient
  Room.prototype.liaison = function (ok) {
    this.rates = ok ? 0 : (this.rates || 0) + 1; var coupee = this.rates > 1;
    if (coupee !== !!this.coupee) { this.coupee = coupee; document.dispatchEvent(new CustomEvent('fof-reseau', { detail: !coupee })); }
  };
  Room.prototype.start = function (ms) { var self = this; this.stop(); this.timer = setInterval(function () { self.poll(); }, ms || 1500); if (FOF.horloge) FOF.horloge.regler(function () { return rpc('fof_room_get', { p_code: self.code, p_after: self.row ? self.row.version : -1 }); }); };
  Room.prototype.stop = function () { if (this.coupee) { this.rates = 0; this.coupee = false; document.dispatchEvent(new CustomEvent('fof-reseau', { detail: null })); } if (this.timer) clearInterval(this.timer); this.timer = null; };
  // écriture optimiste : on n'écrit que si personne n'a modifié le salon entre-temps
  Room.prototype.cas = function (patch) {
    var self = this, v = this.row.version;
    this.busy = true; if (FOF.synchro) FOF.synchro.signer(patch);
    var vus = this.row.seats.map(function (s) { return JSON.stringify(s); }), bruts = this.row.bruts;
    if (patch.seats && bruts) patch.seats = patch.seats.map(function (s) { var i = s.cid === self.cid ? -1 : vus.indexOf(JSON.stringify(s)); return i < 0 ? s : bruts[i]; });
    (patch.seats || []).forEach(function (s) { if (s.cid === self.cid) s.name = nomPropre(s.name); });
    return rpc('fof_room_write', { p_code: this.code, p_sec: this.sec, p_version: v, p_patch: patch }).then(function (rows) {
      self.busy = false;
      var r = ligne(rows);
      if (r) { self.row = r; return true; }
      return false;
    }, function (e) {
      self.busy = false;
      // un serveur qui refuse un blason ne doit jamais bloquer un salon : on réécrit sans les dessins, puis sans blason
      var s = patch.seats && FOF.Blasons && e && e.status >= 400 && [401, 403, 404, 409, 429].indexOf(e.status) < 0 ? FOF.Blasons.reduire(patch.seats) : null; if (!s) throw e;
      var p = {}; for (var k in patch) p[k] = patch[k]; p.seats = s; return self.cas(p);
    });
  };
  // modifier le salon à partir de sa dernière version (réessaie en cas de conflit)
  Room.prototype.mutate = function (fn, tries) {
    var self = this; tries = tries === undefined ? 5 : tries;
    return this.fetch().then(function (row) {
      var patch = fn(JSON.parse(JSON.stringify(row)));
      if (!patch) return false;
      return self.cas(patch).then(function (ok) {
        if (ok) { self.emit(); return true; }
        if (tries <= 0) throw new Error('Le salon est trop sollicité, réessayez.');
        return self.mutate(fn, tries - 1);
      });
    });
  };
  // pousser un nouvel état de partie (seul le joueur dont c'est le tour le fait)
  Room.prototype.pushState = function (state) {
    var self = this; this.retard = null;
    return this.cas({ state: state, status: state.winner ? 'ended' : 'playing' }).catch(function (e) {
      if (!e.status) self.retard = state;   // pas de réponse du serveur : ce coup repartira tout seul au retour de la connexion
      throw e;
    }).then(function (ok) {
      if (!ok) return self.fetch().then(function () { self.emit(); return false; });
      return true;
    });
  };

  FOF.createRoom = function (name) { name = nomPropre(name);
    return FOF.identity().then(function (id) {
      function attempt(n) {
        var code = newCode();
        var seat = { cid: id.cid, name: name, color: FOF.PLAYER_COLORS[0].id, leader: FOF.randomHumanLeader([]), regles: FOF.REGLES };
        return rpc('fof_room_create', { p_code: code, p_sec: id.sec, p_seat: seat }).then(function (rows) {
          var r = new Room(code, id); r.row = ligne(rows); return r;
        }, function (e) { if (e.status === 409 && n > 0) return attempt(n - 1); throw e; });
      }
      return attempt(5);
    });
  };
  FOF.joinRoom = function (code, name) { name = nomPropre(name);
    return FOF.identity().then(function (id) { return joindre(new Room(FOF.normCode(code), id), name); });
  };
  // v1.0 : retiré par l'hôte, on ne revient pas dans ce salon depuis cet appareil (codes gardés 48 h)
  FOF.exclus = function (code, noter) {
    var l = {}, t = Date.now(), k; try { l = JSON.parse(localStorage.getItem('fof-exclus')) || {}; } catch (e) {}
    for (k in l) if (!(t - l[k] < 1728e5)) delete l[k];
    if (noter) { l[code] = t; try { localStorage.setItem('fof-exclus', JSON.stringify(l)); } catch (e) {} }
    return !!l[code];
  };
  function joindre(r, name) {
    if (FOF.exclus(r.code)) return Promise.reject(new Error('L’hôte vous a retiré de ce salon : vous ne pouvez plus y revenir.'));
    return r.fetch().then(function (row) {
      if (r.seatIndex() >= 0) return checkStale(r); // déjà assis (reconnexion)
      if (row.status !== 'lobby') throw new Error('La partie a déjà commencé.');
      if (row.seats.length >= 6) throw new Error('Le salon est complet (6 joueurs).');
      return r.mutate(function (row) {
        if (row.status !== 'lobby' || row.seats.length >= 6) return null;
        if (row.seats.some(function (s) { return s.cid === r.cid; })) return null;
        var usedC = row.seats.map(function (s) { return s.color; }), usedL = row.seats.map(function (s) { return s.leader; });
        var col = FOF.PLAYER_COLORS.filter(function (c) { return usedC.indexOf(c.id) < 0; })[0].id;
        row.seats.push({ cid: r.cid, name: name, color: col, leader: FOF.randomHumanLeader(usedL), regles: FOF.REGLES });
        return { seats: row.seats };
      }).then(function () { if (r.seatIndex() < 0) throw new Error('Impossible de rejoindre ce salon.'); return r; });
    });
  }
  // v1.8 : toutes les parties commencées avant cette date sont retirées (remise à zéro du prototype).
  // Les salons restent dans la base, ils ne sont simplement plus jouables.
  FOF.PURGE_BEFORE = Date.parse('2026-09-23T16:47:30Z');

  // une partie sans action depuis plus de 48 h est close automatiquement
  function checkStale(r) {
    var row = r.row;
    if (row && row.status === 'closed') { if (FOF.clearOnline) FOF.clearOnline(); throw new Error('Cette partie est terminée.'); }
    if (row && row.status === 'playing' && row.state && row.state.t0 < FOF.PURGE_BEFORE) {
      FOF.statsAbandon(row.state);
      return r.cas({ status: 'closed' }).catch(function () {}).then(function () {
        throw new Error('Cette partie date d’avant la remise à zéro du 23/09 : elle a été close. Créez un nouveau salon.');
      });
    }
    if (!row || row.status !== 'playing' || !row.state || !FOF.expired(row.state)) return r;
    FOF.statsAbandon(row.state);
    return r.cas({ status: 'closed' }).catch(function () {}).then(function () { throw new Error('Partie abandonnée : plus aucune action depuis 48 heures.'); });
  }
  // sec absent : salon rejoint avec une version antérieure à la 1.9.28 (l'identifiant servait de secret)
  FOF.resumeRoom = function (code, cid, sec) {
    sec = sec || cid;
    try { sessionStorage.setItem('fof-cid', cid); sessionStorage.setItem('fof-sec', sec); } catch (e) {}
    var r = new Room(code, { cid: cid, sec: sec });
    return r.fetch().then(function () { if (r.seatIndex() < 0) throw new Error('Vous ne faites plus partie de ce salon.'); return checkStale(r); });
  };
  // regarder un salon sans s'y asseoir : qui invite, combien de joueurs
  FOF.voirSalon = function (code) { return new Room(FOF.normCode(code), { cid: '', sec: '' }).fetch(); };
  FOF.randomFreeLeader = function (used) {
    var free = Object.keys(FOF.LEADERS).filter(function (k) { return used.indexOf(k) < 0; });
    return free[Math.floor(Math.random() * free.length)];
  };
  FOF.saveOnline = function (code, cid, sec) { try { localStorage.setItem('fof-online', JSON.stringify({ code: code, cid: cid, sec: sec, at: Date.now() })); } catch (e) {} };
  // tchat (v1.9.28 : fonctions serveur ; le nom et la couleur sont repris du siège par le serveur)
  FOF.chatList = function (r, after) { return rpc('fof_tchat_lire', { p_code: r.code, p_sec: r.sec, p_after: after }).catch(function (e) {
    if (e.status !== 404) throw e; return rpc('fof_chat_list', { p_code: r.code, p_after: after });   // serveur pas encore passé au tchat de la 1.0 : l'ancienne lecture
  }).then(function (rows) { return nettoie(rows || []); }); };
  // la seule forme de message réservée au jeu : un TicTocum envoyé. Tout le reste s'affiche, passe au filtre et peut être signalé
  FOF.memeEnvoye = function (m) { return /^§ttm:(\d{1,2}(?:,\d{1,2}){0,7}):([\w-]{1,60})$/.exec(m || ''); };
  FOF.chatSend = function (r, msg) { return rpc('fof_chat_send', { p_code: r.code, p_sec: r.sec, p_msg: msg }); };
  FOF.loadOnline = function () { try { return JSON.parse(localStorage.getItem('fof-online')); } catch (e) { return null; } };
  FOF.clearOnline = function () { try { localStorage.removeItem('fof-online'); } catch (e) {} };
})(window.FOF = window.FOF || {});
