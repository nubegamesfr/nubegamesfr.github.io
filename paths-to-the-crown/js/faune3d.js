// Vie de la carte : le renard. Rare, discret, jamais deux fois de suite dans la meme foret, coupe avec les animations.
// Modele PixelMannen (CC0), animation tomkranis (CC BY 4.0). Les poses sont lues dans une texture, sans squelette.
import * as THREE from '../lib/three/three.module.js';
import { prendre, PEINT, matiereOmbre, plan, ecartMurs } from './animaux-ultra.js?v=1.0.1';
import { declarer, heurte, libreEn } from './voisins3d.js?v=1.0.1';
const V3 = THREE.Vector3, LONG = .46; // longueur du museau a la queue, en unites de carte
let modele = null;
// Chaque patte touche le vrai sol. Le corps suit la pente (avant-arriere et cote), puis une petite grille de hauteurs
// (3 en largeur, 5 en longueur) corrige le bas du corps dans la carte graphique : sabot par sabot, et le museau qui broute aussi.
export const SOL = { decl: `uniform vec3 uSol[5]; float solLocal(vec2 p) { float k = clamp((p.y + .5) * 4., 0., 3.999), x = clamp(p.x / .16, -1., 1.); int i = int(k); vec3 a = mix(uSol[i], uSol[i + 1], fract(k)); return x < 0. ? mix(a.y, a.x, -x) : mix(a.y, a.z, x); }`,
  pose: `transformed.y += .012 + solLocal(transformed.xz) * (1. - smoothstep(.17, .40, transformed.y));`, neuf: () => ({ value: Array.from({ length: 5 }, () => new V3()) }) };
const pt = new V3();
export function auSol(O, g, u, x, z, cap, l) { // l : longueur de l'animal
  const s = Math.sin(cap), c = Math.cos(cap), a = l * .3, b = l * .16, h1 = O.hauteur(x + s * a, z + c * a), h0 = O.hauteur(x - s * a, z - c * a), d1 = O.hauteur(x + c * b, z - s * b), d0 = O.hauteur(x - c * b, z + s * b);
  g.position.set(x, (h0 + h1) / 2, z); g.rotation.set(-Math.atan2(h1 - h0, 2 * a), cap, Math.atan2(d1 - d0, 2 * b), 'YXZ'); g.updateMatrix();
  for (let k = 0; k < 5; k++) { const v = u.value[k]; for (let i = 0; i < 3; i++) { pt.set((i - 1) * .16 * l, 0, (k / 4 - .5) * l).applyMatrix4(g.matrix); v.setComponent(i, (O.hauteur(pt.x, pt.z) - pt.y) / l); } }
}
export function lire(b) {
  const l = new Uint32Array(b, 4, 1)[0], m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, l))), n = m.n; let o = 8 + l; const F = m.clips.reduce((s, c) => s + c[1], 0);
  const col = new Uint8Array(b, o, n * 4); o += n * 4; const pos = new Int16Array(b, o, n * 4 * F); o += n * 8 * F; const idx = new Uint16Array(b, o, m.tri);
  const P = new Float32Array(n * 4 * F), N = new Float32Array(n * 4 * F), cle = new Map(), rep = new Uint16Array(n);
  for (let i = 0; i < P.length; i++) P[i] = pos[i] / 32767;
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(q => Math.round(P[i * 4 + q] * 400)).join(); if (!cle.has(k)) cle.set(k, i); rep[i] = cle.get(k); } // normales adoucies : le pelage ne montre pas ses facettes
  const a = new V3(), c = new V3(), d = new V3();
  for (let f = 0; f < F; f++) { const z = f * n * 4;
    for (let t = 0; t < idx.length; t += 3) { const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]].map(v => z + v * 4); a.set(P[j] - P[i], P[j + 1] - P[i + 1], P[j + 2] - P[i + 2]); c.set(P[k] - P[i], P[k + 1] - P[i + 1], P[k + 2] - P[i + 2]); d.crossVectors(a, c); for (const v of [idx[t], idx[t + 1], idx[t + 2]]) { const r = z + rep[v] * 4; N[r] += d.x; N[r + 1] += d.y; N[r + 2] += d.z; } }
    for (let i = 0; i < n; i++) { const r = z + rep[i] * 4, s = Math.hypot(N[r], N[r + 1], N[r + 2]) || 1; if (rep[i] === i) { N[r] /= s; N[r + 1] /= s; N[r + 2] /= s; } else for (let q = 0; q < 3; q++) N[z + i * 4 + q] = N[r + q]; } }
  const tex = d => { const t = new THREE.DataTexture(d, n, F, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, n * 4), 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const clips = {}; let s = 0; for (const [nom, k, dur] of m.clips) { clips[nom] = { s, k, dur }; s += k; }
  return { g, tP: tex(P), tN: tex(N), clips, marche: m.marche, course: m.course };
}
export function creerFaune(O) { // O : U (valeurs communes), hauteur, lieuEn, places(), arbres(), biome(t), nuee(), salir()
  let r = null, attente = 6 + Math.random() * 6, derniere = -1; const moi = () => ({ nom: 'renard', x: r.g.position.x, z: r.g.position.z, cap: r.cap || 0, s: LONG }); declarer('renard', () => r && r.cap !== null ? [[r.soi = Object.assign(r.soi || {}, moi())]] : []);
  // chemin entre deux arbres de la meme foret, a l'ecart des troncs, des batiments et des pions
  function chemin(t) {
    const pl = O.places()[t], pris = O.occupe(t), A = O.arbres().filter(a => a.t === t && a.gros), B = O.arbres().filter(a => a.t === t && a.bas), couv = A.filter(a => a.s > .75); if (A.length < 7) return null;
    const pas = .13, c = pl.pion, R = 4.6, n = Math.ceil(2 * R / pas), X = i => c.x - R + i * pas, bloc = new Uint8Array(n * n), cout = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X(i), z = c.z - R + j * pas, k = j * n + i; const h = O.hauteur(x, z); if (h < .2 || [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].some(([u, v]) => O.lieuEn(x + u, z + v) !== 't' + t || Math.abs(O.hauteur(x + u, z + v) - h) > .16)) { bloc[k] = 1; continue; } /* ni falaise ni rivage */ let m = 9; for (const a of A) m = Math.min(m, Math.hypot(a.x - x, a.z - z) - .15); for (const a of B) m = Math.min(m, Math.hypot(a.x - x, a.z - z) - .24 * a.s); for (const p of pris) m = Math.min(m, Math.hypot(p.x - x, p.z - z) - p.r * .95); m = Math.min(m, ecartMurs(O, x, z) - .15); if (m > 0 && !libreEn(x, z, .16)) m = -1; if (m < 0) bloc[k] = 1; cout[k] = 1 + 1.6 * Math.max(0, .25 - m) / .25; }
    const pres = a => { let b = -1, bd = .5; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (bloc[k]) continue; const d = Math.hypot(X(i) - a.x, c.z - R + j * pas - a.z); if (d < bd) { bd = d; b = k; } } return b; };
    // un point est cache s'il y a un arbre juste devant lui, cote camera
    const sx = Math.sin(O.cap), sz = Math.cos(O.cap), vu = (q, large = 0) => !A.some(a => { const dx = a.x - q.x, dz = a.z - q.z, av = dx * sx + dz * sz, co = Math.abs(dx * sz - dz * sx); return av > .08 && av < 1.75 * a.s && co < .3 * a.s + large; }) && !pris.some(b => { const dx = b.x - q.x, dz = b.z - q.z, av = dx * sx + dz * sz, co = Math.abs(dx * sz - dz * sx); return av > 0 && av < b.r + 1.3 && co < b.r + .12; });
    let mieux = null; for (let e = 0; e < 26; e++) {
      const a = couv[Math.random() * couv.length | 0], b = couv[Math.random() * couv.length | 0]; if (!a || !b || Math.hypot(a.x - b.x, a.z - b.z) < 1.7) continue; const s = pres(a), f = pres(b); if (s < 0 || f < 0) continue;
      const g = new Float32Array(n * n).fill(1e9), de = new Int32Array(n * n).fill(-1), file = [[0, s]]; g[s] = 0;
      while (file.length) { let m = 0; for (let i = 1; i < file.length; i++) if (file[i][0] < file[m][0]) m = i; const [, k] = file[m]; file[m] = file[file.length - 1]; file.pop(); if (k === f) break;
        for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const i = k % n + u, j = (k / n | 0) + v; if (i < 0 || j < 0 || i >= n || j >= n) continue; const q = j * n + i; if (bloc[q]) continue; const w = g[k] + Math.hypot(u, v) * (cout[k] + cout[q]) / 2; if (w < g[q] - 1e-4) { g[q] = w; de[q] = k; file.push([w + Math.hypot(i - f % n, j - (f / n | 0)), q]); } } }
      if (de[f] < 0) continue; let l = []; for (let k = f; k >= 0; k = de[k]) l.unshift(new V3(X(k % n), 0, c.z - R + (k / n | 0) * pas)); if (l.length < 12) continue;
      for (let q = 0; q < 14; q++) l = l.map((p, i) => i && i < l.length - 1 ? new V3((l[i - 1].x + 2 * p.x + l[i + 1].x) / 4, 0, (l[i - 1].z + 2 * p.z + l[i + 1].z) / 4) : p); // virages souples
      const co = new THREE.CatmullRomCurve3(l.filter((_, i) => i % 2 === 0 || i === l.length - 1)); co.arcLengthDivisions = 200; const lg = co.getLength(); if (lg < 1.8 || lg > 7) continue; let nb = 0; for (let i = 1; i < 24; i++) if (vu(co.getPointAt(i / 24))) nb++; const note = nb / 23 + Math.min(lg, 4) * .06 + .4 * Math.abs((b.x - a.x) * sz - (b.z - a.z) * sx) / lg; /* de profil si possible */ if (!mieux || note > mieux.note) mieux = { co, lg, t, note, visible: nb / 23, vu };
    } if (!mieux || mieux.visible < .5) return null;
    for (let i = 0; i < 16; i++) { const u = .5 + (i % 2 ? 1 : -1) * i * .02; if (vu(mieux.co.getPointAt(u), LONG * .55)) { mieux.halte = u; break; } } return mieux; // il s'arrete la ou on le voit
  }
  function partir(t) {
    modele = prendre('renard', !O.legere(), lire) || null; if (!modele) return false; const m = O.racine(), ch = chemin(t); if (!ch) return false; derniere = t;
    const u = { tP: { value: modele.tP }, tN: { value: modele.tN }, uA: { value: new V3() }, uB: { value: new V3() }, uM: { value: 0 }, uSol: SOL.neuf(), tR: { value: modele.tR || null } }, mat = new THREE.MeshStandardMaterial({ roughness: .8, vertexColors: true, transparent: true, alphaHash: false });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, u, { tBrosse: O.U.tBrosse });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform highp sampler2D tP, tN; uniform vec3 uA, uB; uniform float uM; varying vec3 vLoc; ${SOL.decl}
        vec3 lu(highp sampler2D t, vec3 k) { return mix(texelFetch(t, ivec2(gl_VertexID, int(k.x)), 0).xyz, texelFetch(t, ivec2(gl_VertexID, int(k.y)), 0).xyz, k.z); }`)
        .replace('#include <beginnormal_vertex>', modele.peint ? PEINT.normale('uA', 'uB', 'uM').replaceAll('.xyz', '') : 'vec3 objectNormal = normalize(mix(lu(tN, uA), lu(tN, uB), uM));').replace('#include <begin_vertex>', `vec3 transformed = mix(lu(tP, uA), lu(tP, uB), uM); vLoc = transformed; ${SOL.pose}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBrosse, tR; varying vec3 vLoc;').replace('#include <color_fragment>', modele.peint ? 'vec3 poil = texture2D(tR, vColor.xy).rgb; diffuseColor.rgb = poil; vec3 doux = poil * vec3(.10, .09, .11) + vec3(.008, .009, .015);' : 'vec3 poil = pow(vColor.rgb, vec3(2.2)); poil = mix(vec3(dot(poil, vec3(.3, .6, .1))), poil, .80) * vec3(.66, .60, .60) * (.55 + .8 * texture2D(tBrosse, vLoc.zy * vec2(.9, 2.2)).r); diffuseColor.rgb = poil; vec3 doux = poil * vec3(.10, .09, .11);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += doux;'); }; const cle = 'renard' + (modele.peint ? '-p' : ''); mat.customProgramCacheKey = () => cle;
    const g = new THREE.Group(), me = new THREE.Mesh(modele.g, mat); me.scale.setScalar(LONG); me.frustumCulled = false; me.receiveShadow = true; me.renderOrder = 1;
    const om = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: O.nuee(), color: '#120a1c', transparent: true, depthWrite: false, opacity: .8 })); om.scale.set(LONG * .62, 1, LONG * 1.25); om.position.y = .012; g.add(me, om); const v = {}; if (!O.legere()) { v.mo = matiereOmbre(mat.onBeforeCompile, 'renard' + (modele.peint ? '-p' : ''), false); v.os = new THREE.Mesh(modele.g, v.mo); v.os.scale.copy(me.scale); v.os.frustumCulled = false; v.os.receiveShadow = true; v.os.renderOrder = 2; om.scale.multiplyScalar(.72); } if (v.os) g.add(v.os); g.name = 'renard'; m.add(g);
    // il marche, s'arrete pour observer, repart, et finit parfois en courant
    const arret = ch.halte ? ch.lg * ch.halte : 1e9, fuite = Math.random() < .6 ? ch.lg * (.3 + .7 * (ch.halte || .5)) : 1e9;
    if (window.FOF && FOF.sonAnimal && Math.random() < .5) setTimeout(() => FOF.sonAnimal('renard'), 1200);
    r = { g, me, om, mat, mo: v.mo, u, ch, s: 0, v: 0, arret, fuite, pause: 0, vu: false, clip: 'Walk', ph: Math.random(), avant: null, phA: 0, mix: 1, age: 0, cap: null }; return true;
  }
  const image = (c, ph) => { const C = modele.clips[c], x = (ph % 1) * C.k, i = Math.floor(x) % C.k; return [C.s + i, C.s + (i + 1) % C.k, x - Math.floor(x)]; };
  function changer(c) { if (r.clip === c) return; r.avant = r.clip; r.phA = r.ph; r.clip = c; r.ph = c === 'Survey' ? 0 : r.ph; r.mix = 0; }
  function finir() { if (!r) return; r.g.removeFromParent(); r.mat.dispose(); if (r.mo) r.mo.dispose(); r.om.geometry.dispose(); r.om.material.dispose(); r = null; }
  const p = new V3(), q = new V3(), ta = new V3();
  return {
    finir, get actif() { return !!r; }, partir: t => { finir(); return partir(t); }, etat: () => r && { s: r.s, lg: r.ch.lg, clip: r.clip, v: r.v, visible: r.ch.visible, mi: r.ch.co.getPointAt(.55).toArray(), x: r.g.position.x, z: r.g.position.z },
    avancer(dt, permis) { // rend vrai si l'image doit etre redessinee
      if (!permis) { if (r) { finir(); return true; } return false; }
      if (!r) { attente -= dt; if (attente > 0) return false; if (prendre('renard', !O.legere(), lire) === undefined) return false; attente = 28 + Math.random() * 40; const F = O.forets().filter(t => t !== derniere); for (let e = 0; e < 3 && F.length; e++) { const t = F.splice(Math.random() * F.length | 0, 1)[0]; if (partir(t)) break; } return !!r; }
      const C = modele.clips, vM = modele.marche * LONG * 1.2, vC = modele.course * LONG * 1.7; r.age += dt; let but = vM, cl = 'Walk';
      if (!r.vu && r.s >= r.arret - .03) { but = 0; cl = 'Survey'; r.pause += dt; if (r.pause > C.Survey.dur * .95) r.vu = true; } else if (r.s > r.fuite) { but = vC; cl = 'Run'; }
      if (r.soi && r.cap !== null && (r.attend || 0) < 14) { const u = Math.min(1, (r.s + .10 + r.v * .30) / r.ch.lg); r.ch.co.getPointAt(u, p); r.ch.co.getTangentAt(u, ta); if (u < 1 && heurte(r.soi, p.x, p.z, Math.atan2(ta.x, ta.z), r.cap)) { but = 0; cl = 'Survey'; r.attend = (r.attend || 0) + dt; } }
      if (r.mix >= 1) changer(cl); r.v += (but - r.v) * (1 - Math.exp(-dt * (but > vM ? 3.2 : 7))); r.s += r.v * dt;
      // la cadence des pattes suit la vitesse reelle : pas de glissade
      const cad = (c, v) => c === 'Survey' ? 1 / C.Survey.dur : Math.max(.25, v / ((c === 'Run' ? modele.course : modele.marche) * LONG)) / C[c].dur;
      r.ph += dt * cad(r.clip, r.v); if (r.mix < 1) { r.mix = Math.min(1, r.mix + dt / .32); r.phA += dt * cad(r.avant, r.v); }
      const [a, b, k] = image(r.clip, r.ph); r.u.uB.value.set(a, b, k); if (r.avant) { const [c, d, e] = image(r.avant, r.phA); r.u.uA.value.set(c, d, e); } else r.u.uA.value.set(a, b, k); r.u.uM.value = r.mix * r.mix * (3 - 2 * r.mix);
      const u = Math.min(1, r.s / r.ch.lg); r.ch.co.getPointAt(u, p); r.ch.co.getTangentAt(u, ta); const cap = Math.atan2(ta.x, ta.z); if (r.cap === null) r.cap = cap; let e = cap - r.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); r.cap += e * (1 - Math.exp(-dt * 7));
      auSol(O, r.g, r.u.uSol, p.x, p.z, r.cap, LONG);
      const voile = Math.min(1, r.s / .22, (r.ch.lg - r.s) / .22); r.mat.opacity = Math.max(0, voile); r.mat.transparent = voile < 1; r.om.material.opacity = .8 * Math.max(0, voile); if (r.mo) { const q = plan(O, p.x, r.g.position.y, p.z, LONG, r.mo.userData.sol.value); q.w *= Math.max(0, voile); } if (r.s >= r.ch.lg - .005) finir(); return true;
    }
  };
}
