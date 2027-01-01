/* « Signaler » un message du tchat. À charger après net.js et filtre.js.
   FOF.signalerTchat.ouvrir(net, message, apres) ouvre la fenêtre. net : le salon (FOF.currentNet()). message : l'objet reçu de chatList.
   Après un envoi réussi, message.msg devient « Message signalé » et apres() est appelée : y mettre ce qui redessine le tchat.
   FOF.signalerTchat.peut(net, message) dit s'il faut montrer le bouton (pas pour soi, pas pour un meme envoyé).
   Rien n'est gardé sur l'appareil. Le serveur recopie lui-même le message : on n'envoie que son numéro et la raison. */
(function (F) {
  'use strict';
  var T = {
    fr: { nom: 'Signaler ce message', quoi: 'Quel est le problème ?', envoyer: 'Signaler', part: 'Envoi...', fermer: 'Fermer', choix: 'Choisis une raison.', signale: 'Message signalé', merci: 'C\'est signalé. L\'équipe le lira.', urgence: 'En cas de danger immédiat, appelle le 17 ou le 112. Nous ne lisons pas les signalements en direct.', ecoute: 'Si on te harcèle en ligne, tu peux appeler le 3018. C\'est gratuit, tous les jours de 9 h à 23 h.', garde: 'Une copie du message, le nom de son auteur et le code du salon sont envoyés à l\'équipe. Ton nom n\'est pas montré.', doucement: 'Trop de signalements aujourd\'hui. Réessaie demain.', panne: 'Le signalement n\'est pas parti. Réessaie.', inconnu: 'Ce message n\'existe plus.',
      r: { enfant: 'Danger pour un enfant', menace: 'Menace ou danger pour quelqu\'un', suicide: 'Suicide ou automutilation', haine: 'Haine ou racisme', harcelement: 'Harcèlement', sexe: 'Contenu sexuel', prive: 'Informations privées', autre: 'Autre chose' } },
    en: { nom: 'Report this message', quoi: 'What is wrong with it?', envoyer: 'Report', part: 'Sending...', fermer: 'Close', choix: 'Pick a reason.', signale: 'Message reported', merci: 'Reported. The team will read it.', urgence: 'If someone is in immediate danger, call your local emergency number (112 in Europe). We do not read reports live.', ecoute: 'Being bullied online? UK, under 19: call Childline free on 0800 1111. US: stopbullying.gov. France: call 3018.', garde: 'A copy of the message, its author\'s name and the room code go to the team. Your name is not shown.', doucement: 'Too many reports today. Try again tomorrow.', panne: 'Your report was not sent. Try again.', inconnu: 'That message no longer exists.',
      r: { enfant: 'A child is in danger', menace: 'Threat or danger to someone', suicide: 'Suicide or self-harm', haine: 'Hate or racism', harcelement: 'Harassment', sexe: 'Sexual content', prive: 'Private information', autre: 'Something else' } }
  }, ouverte = null;
  function el(n, x, p, css) { var e = document.createElement(n); if (x) e.textContent = x; if (css) e.style.cssText = css; p.appendChild(e); return e; }
  var B = 'min-height:46px;padding:8px 20px;border:0;font:600 16px system-ui,sans-serif;cursor:pointer;';
  function bouton(x, p, css) { var b = el('button', x, p, B + css); b.type = 'button'; return b; }
  function ouvrir(net, m, apres) {
    if (ouverte) ouverte.remove(); var t = T[document.documentElement.lang === 'en' ? 'en' : 'fr'], avant = document.activeElement;
    var d = ouverte = el('dialog', '', document.body, 'box-sizing:border-box;width:min(440px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;padding:20px;border:0;background:#1b1330;color:#fff6e6;font:16px/1.45 system-ui,sans-serif;box-shadow:0 0 0 200vmax #0b0716b0'), zone, err, go;
    d.setAttribute('aria-label', t.nom); d.addEventListener('keydown', function (e) { e.stopPropagation(); }); d.addEventListener('close', function () { d.remove(); if (ouverte === d) ouverte = null; if (avant && avant.isConnected) avant.focus(); });
    function fermer() { if (d.close) d.close(); else { d.remove(); ouverte = null; } }
    el('h2', t.nom, d, 'margin:0 0 8px;font-size:22px;line-height:1.1;color:inherit'); el('p', '« ' + m.msg + ' »', d, 'margin:0 0 14px;color:#cfc2e6;overflow-wrap:anywhere');
    zone = el('div', '', d); var f = el('fieldset', '', zone, 'margin:0;padding:0;border:0'); el('legend', t.quoi, f, 'padding:0;margin-bottom:4px;font-weight:600');
    Object.keys(t.r).forEach(function (k) { var l = el('label', '', f, 'display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer'), i = el('input', '', l, 'width:22px;height:22px;margin:0;flex:none;accent-color:#f0384a'); i.type = 'radio'; i.name = 'raison-tchat'; i.value = k; el('span', t.r[k], l); });
    el('p', t.garde, zone, 'margin:10px 0;font-size:14px;color:#cfc2e6'); err = el('p', '', zone, 'margin:0 0 10px;color:#ffcf5c;min-height:1.4em'); err.setAttribute('role', 'alert');
    var g = el('div', '', zone, 'display:flex;gap:8px;flex-wrap:wrap'); go = bouton(t.envoyer, g, 'background:#c81a2b;color:#fff'); bouton(t.fermer, g, 'background:#3a2b5c;color:#fff6e6').onclick = fermer;
    go.onclick = function () {
      var r = f.querySelector('input:checked'); if (!r) { err.textContent = t.choix; return; } err.textContent = ''; go.disabled = true; go.textContent = t.part;
      Promise.resolve().then(function () { return F.sbReq('POST', 'rpc/fof_tchat_signaler', { p_code: net.code, p_sec: net.sec, p_id: String(m.id), p_raison: r.value }); }).then(function (o) {
        if (!o || !o.fait) { err.textContent = t[o && o.refus] || t.panne; go.disabled = false; go.textContent = t.envoyer; return; }
        m.msg = t.signale; m.signale = true; zone.textContent = ''; d.querySelector('p').remove(); el('p', t.merci, zone, 'margin:0 0 10px;font-weight:600').setAttribute('role', 'status'); el('p', t.urgence, zone, 'margin:0 0 10px'); el('p', t.ecoute, zone, 'margin:0 0 16px'); var b = bouton(t.fermer, zone, 'background:#fff6e6;color:#1b1330'); b.onclick = fermer; b.focus(); if (apres) apres(m);
      }, function () { err.textContent = t.panne; go.disabled = false; go.textContent = t.envoyer; });
    };
    if (d.showModal) d.showModal(); else d.setAttribute('open', ''); f.querySelector('input').focus();
  }
  F.signalerTchat = { ouvrir: ouvrir, peut: function (net, m) { return !!(net && m && m.id && m.cid !== net.cid && !m.signale && !F.memeEnvoye(m.msg)); }, raisons: T.fr.r };
})(window.FOF = window.FOF || {});
