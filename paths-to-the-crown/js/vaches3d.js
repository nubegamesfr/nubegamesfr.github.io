// Vie de la carte : un petit troupeau dans un pre, sans jamais marcher dans le ble.
// Elles broutent, relevent la tete, font quelques pas, se couchent et ruminent. Modele Quaternius (CC0), poses de animaux/vache.py.
import * as THREE from '../lib/three/three.module.js';
import { prendre, PEINT, matiereOmbre, plan, ecartMurs, relireMurs } from './animaux-ultra.js?v=1.0.1';
import { declarer, heurte, place, passage } from './voisins3d.js?v=1.0.1';
import { lire, SOL, auSol } from './faune3d.js?v=1.0.1';
const V3 = THREE.Vector3, LONG = .50, DUREE = { Broute: 4.6, Leve: 4.2, Couche: 4.8 };
// races anciennes : robe, taches, part de taches
const ROBES = [['#ddd3bf', '#4a2a1c', .46], ['#ddd3bf', '#8a4a26', .47], ['#ddd3bf', '#33211b', .52]]; // normandes : fond blanc, taches brunes, blondes ou bringees
let modele = null; const robes = {}; // trois robes de normandes : caille, blonde, bringee
  const robeDe = k => { if (!k) return modele.tR; if (!robes[k]) { robes[k] = new THREE.TextureLoader().load(new URL('../assets/animaux/ultra/vache-' + k + '.webp', import.meta.url).href); robes[k].colorSpace = THREE.SRGBColorSpace; robes[k].anisotropy = 8; } return robes[k]; };
export function creerVaches(O) {
  let T = [], g = null, fait = false, retard = 0; const h = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + O.graine() * .013) * 43758.5453; return x - Math.floor(x); };
  const gene = (t, x, z) => { // place libre autour d'un point (negatif : interdit)
    const y = O.hauteur(x, z); if (y < .2) return -1; for (const [u, v] of [[.3, 0], [-.3, 0], [0, .3], [0, -.3]]) if (O.lieuEn(x + u, z + v) !== 't' + t || Math.abs(O.hauteur(x + u, z + v) - y) > .16) return -1;
    let m = 9; for (const a of t in obst ? obst[t] : obst[t] = O.arbres().filter(a => a.t === t && (a.gros || a.bas || a.ble))) m = Math.min(m, Math.hypot(a.x - x, a.z - z) - (a.ble ? .20 : a.gros ? .34 : .36 * a.s)); for (const p of O.occupe(t)) m = Math.min(m, Math.hypot(p.x - x, p.z - z) - p.r - .12); return Math.min(m, ecartMurs(O, x, z) - LONG * .42); };
  let obst = {}; declarer('vaches', () => [T]);
  // devant un pion, une vache cacherait le portrait ; derriere un batiment, on ne la verrait pas
  const cachee = (t, x, z) => { const sx = Math.sin(O.cap), sz = Math.cos(O.cap); return O.occupe(t).some(b => { const dx = b.x - x, dz = b.z - z, av = dx * sx + dz * sz, co = Math.abs(dx * sz - dz * sx); return av > 0 ? av < b.r + 1.1 && co < b.r + .1 : av > -b.r - .35 && co < b.r; }); };
  function pre(t) { // le meilleur coin de la plaine : le plus de points libres dans un rayon de 1,3
    const c = O.places()[t].pion, L = []; for (let x = c.x - 4.4; x < c.x + 4.4; x += .22) for (let z = c.z - 4.4; z < c.z + 4.4; z += .22) if (O.lieuEn(x, z) === 't' + t && gene(t, x, z) > .06 && !cachee(t, x, z)) L.push([x, z]);
    let m = null; for (const p of L) { const l = L.filter(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.3); if (!m || l.length > m.l.length) m = { t, l, x: p[0], z: p[1] }; } return m && m.l.length > 26 ? m : null;
  }
  const loinDes = (x, z, v) => T.every(o => o === v || Math.hypot((o.but || o).x - x, (o.but || o).z - z) > .56 && Math.hypot(o.x - x, o.z - z) > .5) && place(v, x, z, LONG * .46);
  function vache(P, i) {
    const l = P.l.filter(q => loinDes(q[0], q[1], null)); if (!l.length) return; const q = l[Math.floor(h(i, P.t) * l.length)], rb = ROBES[Math.floor(h(P.t, i + 9) * ROBES.length)], u = { tP: { value: modele.tP }, tN: { value: modele.tN }, uA: { value: new V3() }, uB: { value: new V3() }, uM: { value: 1 }, uSol: SOL.neuf(), uRobe: { value: new THREE.Color(rb[0]) }, uTache: { value: new THREE.Color(rb[1]) }, tR: { value: modele.peint ? robeDe((i + P.t) % 3) : null }, uF: { value: modele.peint ? 0 : 1 }, uPart: { value: new THREE.Vector2(rb[2], h(i, 77) * 40) } };
    const mat = new THREE.MeshStandardMaterial({ roughness: .85, vertexColors: true });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, u, { tBrosse: O.U.tBrosse });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform highp sampler2D tP, tN; uniform vec3 uA, uB; uniform float uM; varying vec3 vLoc; ${SOL.decl}
        vec3 lu(highp sampler2D t, vec3 k) { return mix(texelFetch(t, ivec2(gl_VertexID, int(k.x)), 0).xyz, texelFetch(t, ivec2(gl_VertexID, int(k.y)), 0).xyz, k.z); }`)
        .replace('#include <beginnormal_vertex>', modele.peint ? PEINT.normale('uA', 'uB', 'uM').replaceAll('.xyz', '') : 'vec3 objectNormal = normalize(mix(lu(tN, uA), lu(tN, uB), uM));').replace('#include <begin_vertex>', `vec3 transformed = mix(lu(tP, uA), lu(tP, uB), uM); vLoc = position; ${SOL.pose}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBrosse, tR; uniform float uF; uniform vec3 uRobe, uTache; uniform vec2 uPart; varying vec3 vLoc;').replace('#include <color_fragment>', `
        vec3 b = texture2D(tBrosse, vLoc.zy * vec2(.8, 1.5) + uPart.y).rgb; vec3 q = vLoc * vec3(7., 6.5, 6.5) + uPart.y;
        float ta = .5 + .25 * (sin(q.z + 1.7 * sin(q.y * .8)) + sin(q.y * 1.3 + 1.4 * sin(q.z * .7) + q.x * 1.6)) + (b.g - .5) * .16;
        ${modele.peint ? `vec3 poil = texture2D(tR, vColor.xy).rgb; ${PEINT.robe(modele, 'mix(uRobe, uTache, smoothstep(uPart.x + .02, uPart.x - .02, ta))', 'uF')} diffuseColor = vec4(poil, 1.); vec3 doux = poil * vec3(.10, .09, .12) + vec3(.030, .034, .060) * .25;` : `vec3 poil = mix(pow(vColor.rgb, vec3(2.2)), mix(uRobe, uTache, smoothstep(uPart.x + .02, uPart.x - .02, ta)), vColor.a); poil *= .62 + .70 * b.r; poil *= mix(.72, 1.06, smoothstep(.10, .42, vLoc.y)); diffuseColor = vec4(poil, 1.); vec3 doux = poil * vec3(.10, .09, .12);`}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += doux;'); }; const cle = 'vache' + (modele.peint ? '-p' : ''); mat.customProgramCacheKey = () => cle;
    const s = LONG * (i === 0 ? 1.06 : .86 + .18 * h(i, 5)), v = { t: P.t, P, i, u, mat, s, x: q[0], z: q[1], cap: h(i, 3) * 6.28, v: 0, but: null, clip: 'Broute', ph: h(i, 21), sens: 1, avant: null, phA: 0, mix: 1, fin: 5 + h(i, 31) * 12, repos: 20 + h(i, 41) * 60, g: new THREE.Group() };
    if (h(i, P.t + 50) < .3) { v.clip = 'Couche'; v.fin = 14 + h(i, 8) * 25; } // a l'ouverture, une des vaches est deja couchee
    const me = new THREE.Mesh(modele.g, mat); me.scale.setScalar(s); me.frustumCulled = false; me.receiveShadow = true; const om = new THREE.Mesh(ombre(), noir()); om.scale.set(s * .74, 1, s * 1.32); om.position.y = .014; if (!O.legere()) { v.mo = matiereOmbre(mat.onBeforeCompile, 'vache' + (modele.peint ? '-p' : ''), false); v.os = new THREE.Mesh(modele.g, v.mo); v.os.scale.copy(me.scale); v.os.frustumCulled = false; v.os.receiveShadow = true; v.os.renderOrder = 2; om.scale.multiplyScalar(.72); } v.g.add(me, om); if (v.os) v.g.add(v.os); g.add(v.g); T.push(v); poser(v); image(v);
  }
  let oG = null, oM = null; const ombre = () => oG || (oG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), noir = () => oM || (oM = new THREE.MeshBasicMaterial({ map: O.nuee(), color: '#120a1c', transparent: true, depthWrite: false, opacity: .85 }));
  function poser(v) { auSol(O, v.g, v.u.uSol, v.x, v.z, v.cap, v.s); if (v.mo) plan(O, v.x, v.g.position.y, v.z, v.s, v.mo.userData.sol.value); }
  const BOUCLE = { Marche: 1, Broute: 1, Leve: 1, Couche: 1 };
  function cadre(c, ph) { const C = modele.clips[c]; if (!BOUCLE[c]) { const x = Math.min(.9999, Math.max(0, ph)) * (C.k - 1), i = Math.floor(x); return [C.s + i, C.s + i + 1, x - i]; } const x = (ph % 1) * C.k, i = Math.floor(x) % C.k; return [C.s + i, C.s + (i + 1) % C.k, x - Math.floor(x)]; }
  function image(v) { v.u.uB.value.set(...cadre(v.clip, v.ph)); v.u.uA.value.set(...cadre(v.avant || v.clip, v.avant ? v.phA : v.ph)); v.u.uM.value = v.mix * v.mix * (3 - 2 * v.mix); }
  function jouer(v, c, ph = 0, sens = 1, fondu = .45) { v.avant = v.clip; v.phA = v.ph; v.clip = c; v.ph = ph; v.sens = sens; v.mix = 0; v.fondu = fondu; }
  function decider(v) { // ce qu'elle fait ensuite ; toujours par un mouvement complet, jamais d'un coup
    const r = Math.random;
    if (v.clip === 'Broute') { v.suite = r() < .55 ? 'marcher' : 'regarder'; jouer(v, 'Baisse', 1, -1); }
    else if (v.clip === 'Leve') { if (v.repos <= 0 && T.filter(o => o.P === v.P && (o.clip === 'Couche' || o.clip === 'Descend')).length < 2) { v.repos = 70 + r() * 80; v.suite = 'dormir'; jouer(v, 'Descend', 0, 1); } else if (r() < .5 && aller(v)) jouer(v, 'Marche', 0); else { v.suite = 'brouter'; jouer(v, 'Baisse', 0, 1); } }
    else if (v.clip === 'Couche') { v.suite = 'regarder'; jouer(v, 'Descend', 1, -1); }
  }
  function aller(v) { for (let e = 0; e < 14; e++) { const q = v.P.l[Math.random() * v.P.l.length | 0], d = Math.hypot(q[0] - v.x, q[1] - v.z); if (d < .35 || d > 1.5 || gene(v.t, q[0], q[1]) < .02 || !loinDes(q[0], q[1], v)) continue; let ok = true; for (let k = 1; k < 8 && ok; k++) { const x = v.x + (q[0] - v.x) * k / 8, z = v.z + (q[1] - v.z) * k / 8; ok = gene(v.t, x, z) > -.02 && T.every(o => o === v || Math.hypot(o.x - x, o.z - z) > .44); } if (ok && passage(v, q[0], q[1])) { v.but = { x: q[0], z: q[1] }; return true; } } return false; }
  function vivre(v, dt) {
    v.repos -= dt; const M = modele.marche * v.s, vit = M * 1.05;
    if (v.mix < 1) { v.mix = Math.min(1, v.mix + dt / v.fondu); if (v.avant && BOUCLE[v.avant]) v.phA += v.avant === 'Marche' ? dt * Math.max(.2, v.v / M) / modele.clips.Marche.dur : dt / DUREE[v.avant]; if (v.mix >= 1) v.avant = null; }
    if (v.clip === 'Marche') {
      const dx = v.but.x - v.x, dz = v.but.z - v.z, d = Math.hypot(dx, dz); let e = Math.atan2(dx, dz) - v.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); const vb = d < .07 ? 0 : vit * Math.max(.30, Math.cos(e)) * Math.min(1, .35 + d * 2.2);
      v.v += (vb - v.v) * (1 - Math.exp(-dt * 3.5)); const cap0 = v.cap; if (d > .05) v.cap += Math.max(-.85, Math.min(.85, e * 2)) * dt * Math.min(1, v.v / vit * 2); const nx = v.x + Math.sin(v.cap) * v.v * dt, nz = v.z + Math.cos(v.cap) * v.v * dt;
      if (T.some(o => o !== v && Math.hypot(o.x - nx, o.z - nz) < .34 && Math.hypot(o.x - nx, o.z - nz) < Math.hypot(o.x - v.x, o.z - v.z)) || gene(v.t, nx, nz) < -.12 || heurte(v, nx, nz, v.cap, cap0)) { v.arret = 1; if (heurte(v, v.x, v.z, v.cap, cap0)) v.cap = cap0; } else { v.x = nx; v.z = nz; } poser(v);
      v.ph += dt * Math.max(.25, v.v / M) / modele.clips.Marche.dur; v.duree = (v.duree || 0) + dt;
      if (v.arret || d < .075 || v.duree > 26) { v.arret = 0; v.duree = 0; v.v = 0; v.but = null; v.suite = 'brouter'; if (Math.random() < .3) { jouer(v, 'Leve', 0, 1, .6); v.fin = 3 + Math.random() * 5; } else jouer(v, 'Baisse', 0, 1, .6); }
    } else if (BOUCLE[v.clip]) { v.ph += dt / DUREE[v.clip]; v.fin -= dt; if (v.fin <= 0 && v.mix >= 1) decider(v); }
    else { if (v.mix > .35 || v.sens < 0) v.ph += v.sens * dt / modele.clips[v.clip].dur;
      if (v.mix >= 1 && (v.ph >= 1 || v.ph <= 0)) { const s = v.suite; if (v.clip === 'Descend' && v.sens > 0) { jouer(v, 'Couche'); v.fin = 24 + Math.random() * 36; } else if (s === 'brouter') { jouer(v, 'Broute'); v.fin = 7 + Math.random() * 14; } else if (s === 'marcher' && aller(v)) jouer(v, 'Marche', 0, 1, .5); else { jouer(v, 'Leve'); v.fin = 3 + Math.random() * 6; } } }
    image(v);
  }
  function peupler() {
    fait = true; obst = {}; relireMurs(); g = new THREE.Group(); g.name = 'vaches'; O.racine().add(g); const leger = O.legere(), P = O.plaines().map(pre).filter(Boolean).sort((a, b) => b.l.length - a.l.length).slice(0, leger ? 1 : 3);
    P.forEach((p, k) => { const n = leger ? 3 : Math.min(5 - (k > 1), 2 + Math.floor(p.l.length / 22)); for (let i = 0; i < n; i++) vache(p, i + k * 7); });
  }
  function finir() { T.forEach(v => { v.mat.dispose(); if (v.mo) v.mo.dispose(); }); T = []; if (g) g.removeFromParent(); g = null; fait = false; }
  let occ = '', controle = 0;
  return {
    finir, liste: () => T.map(v => ({ t: v.t, x: v.x, y: v.g.position.y, z: v.z, cap: v.cap, s: v.s, clip: v.clip, v: v.v, ecart: Math.min(...v.u.uSol.value.flatMap(q => [q.x, q.y, q.z])) , haut: Math.max(...v.u.uSol.value.flatMap(q => [q.x, q.y, q.z])), g: gene(v.t, v.x, v.z) })), ordre(i, o, cap) { const v = T[i]; if (cap !== undefined) { v.cap = cap; poser(v); } if (o === 'coucher') { v.repos = 0; v.fin = 0; v.clip = 'Leve'; v.mix = 1; v.avant = null; } else v.fin = 0; },
    avancer(dt, permis, bouge = true) { // rend vrai si l'image doit etre redessinee
      if (!permis) { if (fait) { finir(); return true; } return false; } const neuf = prendre('vache', !O.legere(), lire); if (!neuf) return false; if (neuf !== modele) { if (fait) finir(); modele = neuf; }
      controle += dt; if (!fait || controle > 1.2) { controle = 0; const k = O.plaines().map(t => t + ':' + O.occupe(t).map(p => p.x.toFixed(1) + p.z.toFixed(1)).join()).join('|'); if (fait && k !== occ && T.some(v => gene(v.t, v.x, v.z) < -.15 || cachee(v.t, v.x, v.z))) finir(); if (!fait) { peupler(); occ = k; return true; } if (k !== occ) { occ = k; T.forEach(v => { v.P.l = v.P.l.filter(q => gene(v.t, q[0], q[1]) > 0 && !cachee(v.t, q[0], q[1])); }); } }
      if (!bouge || !T.length) return false; retard += dt; if (O.legere() && retard < .08) return false; const d = Math.min(.12, retard); retard = 0; T.forEach(v => vivre(v, d)); return true;
    }
  };
}
