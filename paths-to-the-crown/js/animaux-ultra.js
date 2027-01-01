// Animaux de la qualité Ultra : squelette, pelage peint, et une vraie ombre portée dans le sens du soleil.
// Rien de ce fichier ne télécharge quoi que ce soit en Normal.
import * as THREE from '../lib/three/three.module.js';
import * as LU from './lumiere3d.js?v=1.0.0';
const V3 = THREE.Vector3, borne = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- lecture : une matrice par os et par image. Fichier « PTCO » + image .webp du même nom ---------- */
export const estOs = b => new Uint8Array(b)[3] === 79;
export function lireOs(b, chemin) {
  const l = new Uint32Array(b, 4, 1)[0], m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, l))), n = m.n, B = m.os, F = m.clips.reduce((s, c) => s + c[1], 0); let o = 8 + l;
  const pos = new Float32Array(b, o, n * 3); o += n * 12; const uv = new Float32Array(b, o, n * 2); o += n * 8; const mat = new Float32Array(b, o, F * B * 12); o += F * B * 48; const no = new Int8Array(b, o, n * 4); o += n * 4; const os = new Uint8Array(b, o, n * 4); o += n * 4; const po = new Uint8Array(b, o, n * 4); o += n * 4; const idx = new Uint16Array(b, o, m.tri);
  const c = new Float32Array(n * 4), L = 2048, H = Math.ceil(n * 2 / L), w = new Float32Array(L * H * 4); for (let i = 0; i < n; i++) { c[i * 4] = uv[i * 2]; c[i * 4 + 1] = uv[i * 2 + 1]; c[i * 4 + 2] = Math.max(0, no[i * 4 + 3]) / 127; c[i * 4 + 3] = 1; for (let k = 0; k < 4; k++) { w[i * 8 + k] = os[i * 4 + k]; w[i * 8 + 4 + k] = po[i * 4 + k] / 255; } }
  const tex = (d, x, y) => { const t = new THREE.DataTexture(d, x, y, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const clips = {}; let s = 0; for (const [k, q, dur] of m.clips) { clips[k] = { s, k: q, dur }; s += q; }
  const tR = new THREE.TextureLoader().load(new URL('../assets/animaux/' + chemin + '.webp', import.meta.url).href); tR.colorSpace = THREE.SRGBColorSpace; tR.anisotropy = 8;
  return { g, clips, marche: m.marche, course: m.course, os: true, tP: tex(mat, B * 3, F), tN: tex(w, L, H), tR };
}
// morceaux de shader ; a, b : images de départ et d'arrivée, k : mélange
export const OS = { sommet: `mat3x4 osA(int r, vec4 b, vec4 w) { mat3x4 m = mat3x4(0.); for (int i = 0; i < 4; i++) if (w[i] > 0.) { int c = int(b[i] + .5) * 3; m += w[i] * mat3x4(texelFetch(tP, ivec2(c, r), 0), texelFetch(tP, ivec2(c + 1, r), 0), texelFetch(tP, ivec2(c + 2, r), 0)); } return m; }
  mat3x4 osDe(vec3 k, vec4 b, vec4 w) { return osA(int(k.x), b, w) * (1. - k.z) + osA(int(k.y), b, w) * k.z; } mat3x4 osM;`,
  normale: (a, b, k) => `int oi = gl_VertexID * 2; vec4 ob = texelFetch(tN, ivec2(oi & 2047, oi >> 11), 0), ow = texelFetch(tN, ivec2((oi + 1) & 2047, oi >> 11), 0); osM = ${k} >= .999 ? osDe(${b}.xyz, ob, ow) : osDe(${a}.xyz, ob, ow) * (1. - ${k}) + osDe(${b}.xyz, ob, ow) * ${k}; vec3 objectNormal = normalize(vec4(normal, 0.) * osM);`,
  place: 'vec4(position, 1.) * osM' };

/* ---------- ombre portée : l'animal lui-même, couché sur le sol le long des rayons du soleil ----------
   Le sol est un plan incliné pris sous l'ombre (voir plan). La profondeur est calculée par pixel sur ce plan : deux pattes
   qui se croisent donnent la même valeur, donc la même ombre, jamais deux fois plus noire. Ce qui est déjà à l'ombre ne s'assombrit pas. */
export function matiereOmbre(corps, cle, instances) {
  const m = new THREE.ShadowMaterial({ color: '#150b22', opacity: .60, transparent: true, depthWrite: true, side: THREE.DoubleSide }), u = { uO: { value: new THREE.Vector4(0, 0, 0, 1) }, sSoleil: LU.P.lVersSoleil, sEcran: LU.P.lEcran };
  m.depthFunc = THREE.LessDepth; m.userData.sol = u.uO;
  m.onBeforeCompile = s => { corps(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${instances ? 'attribute vec4 iO;' : 'uniform vec4 uO;'} uniform vec3 sSoleil; flat varying vec3 sPlan; flat varying float sForce; varying float sHaut, sBord;`)
      .replace('#include <project_vertex>', `vec4 O_ = ${instances ? 'iO' : 'uO'}, sM = modelMatrix * ${instances ? 'instanceMatrix * ' : ''}vec4(transformed, 1.); sForce = O_.w; float nB = floor((O_.x + 2.) / 4.); O_.x -= 4. * nB;
        sHaut = sM.y - O_.x * sM.x - O_.y * sM.z - O_.z; sM.xyz -= sSoleil * max(sHaut, 0.) / max(sSoleil.y - O_.x * sSoleil.x - O_.y * sSoleil.z, .12); sM.y += .016; sBord = nB > 0. ? dot(sM.xz - (modelMatrix * ${instances ? 'instanceMatrix * ' : ''}vec4(0., 0., 0., 1.)).xz, -normalize(sSoleil.xz)) - .04 * (nB - .5) : -1.;
        vec4 mvPosition = viewMatrix * sM; gl_Position = projectionMatrix * mvPosition; if (sForce < .01) gl_Position = vec4(2., 2., 2., 1.);
        vec4 sC = vec4(-O_.x, 1., -O_.y, -O_.z - .016) * inverse(projectionMatrix * viewMatrix); sPlan = -vec3(sC.x, sC.y, sC.w) / sC.z;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = sM; transformedNormal = (viewMatrix * vec4(normalize(vec3(-O_.x, 1., -O_.y)), 0.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 sEcran; flat varying vec3 sPlan; flat varying float sForce; varying float sHaut, sBord;')
      .replace('opacity * ( 1.0 - getShadowMask() )', 'opacity * sForce * (1. - smoothstep(-.20, 0., sBord)) * getShadowMask()').replace('#include <logdepthbuf_fragment>', 'if (sHaut < -.012 || sBord > 0.) discard; gl_FragDepth = clamp(dot(sPlan, vec3(gl_FragCoord.xy / sEcran * 2. - 1., 1.)) * .5 + .5, 0., 1.);'); };
  m.customProgramCacheKey = () => 'ombre-' + cle; return m;
}
// le plan du sol là où l'ombre tombe : (pente x, pente z, hauteur à l'origine, force). y : pieds de l'animal, l : sa longueur
const sortie = new THREE.Vector4(), sol = (O, x, z) => Math.max(0, O.hauteur(x, z));
// Au bord d'une falaise, le vide n'est pas une pente : l'ombre reste a plat et s'arrete au bord. La distance du bord est rangee avec la premiere pente (pas de 4 cm, 0 : pas de bord)
const pente0 = q => q - 4 * Math.floor((q + 2) / 4);
export function plan(O, x, y, z, l, v = sortie) {
  const S = LU.P.lVersSoleil.value, h = Math.hypot(S.x, S.z) || 1, dx = -S.x / h, dz = -S.z / h, per = h / Math.max(.2, S.y), alt = Math.max(0, y - sol(O, x, z)), X = x + dx * alt * per, Z = z + dz * alt * per, h0 = sol(O, X, Z);
  let E = 0; if (h0 > .1) for (let i = 1, p = h0; i <= 24; i++) { const n = sol(O, X + dx * .04 * i, Z + dz * .04 * i); if (p - n > .07) { E = i; break; } p = n; }
  let L = Math.max(.12, l * .6 * per); if (E) L = Math.min(L, .04 * (E - 1)); const P = Math.max(.08, l * .32), pt = L => (sol(O, X + dx * L, Z + dz * L) - h0) / L, a = L < .04 ? 0 : borne(E ? Math.max(pt(L), pt(L * .66), pt(L * .33)) : pt(L), -.55, .40); // pres d'un bord arrondi, le plan passe au-dessus du bombe, sinon l'ombre y disparait par morceaux
  const g = (sol(O, X - dz * P, Z + dx * P) - h0) / P, d = (h0 - sol(O, X + dz * P, Z - dx * P)) / P, vg = Math.abs(g) < .9, vd = Math.abs(d) < .9, b = borne(vg && vd ? (g + d) / 2 : vg ? g : vd ? d : 0, -.6, .6), p = a * dx - b * dz, q = a * dz + b * dx;
  return v.set(p + (alt < .05 ? 4 * E : 0), q, h0 - p * X - q * Z, 1 / (1 + alt * .35));
}
// la version simple, pour Normal : une tache douce et allongée, posée du bon côté. Remplit l'objet o3 et rend sa force
export function tache(O, o3, x, y, z, cap, l, large) {
  const S = LU.P.lVersSoleil.value, h = Math.hypot(S.x, S.z) || 1, dx = -S.x / h, dz = -S.z / h, per = h / Math.max(.2, S.y), q = plan(O, x, y, z, l), alt = Math.max(0, y - sol(O, x, z)), e = Math.abs(Math.sin(cap) * dx + Math.cos(cap) * dz), lo = l * (.45 * per + .65 * e), la = l * (.95 * (1 - e) + .9 * large * e), d = l * .30 * per + alt * per, X = x + dx * d, Z = z + dz * d;
  const px = pente0(q.x); o3.position.set(X, px * X + q.y * Z + q.z + .013, Z); o3.up.set(-px, 1, -q.y).normalize(); o3.quaternion.setFromUnitVectors(HAUT, o3.up); o3.up.set(0, 1, 0); o3.quaternion.multiply(TOUR.setFromAxisAngle(HAUT, Math.atan2(dx, dz))); o3.scale.set(la, 1, lo); o3.updateMatrix(); return q.w;
}
const HAUT = new V3(0, 1, 0), TOUR = new THREE.Quaternion();

/* ---------- animaux repris : chaque point arrondi est une moyenne de quelques points du modèle d'origine, à toutes les images.
   Le calcul se fait par petits morceaux, pour ne pas figer l'écran. Mêmes textures de poses que les anciens (fonction lu). ---------- */
const texteMax = () => { if (!texteMax.v) { const g = document.createElement('canvas').getContext('webgl2'); texteMax.v = g ? g.getParameter(g.MAX_TEXTURE_SIZE) : 1; const e = g && g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } return texteMax.v; };
const souffler = () => new Promise(r => setTimeout(r, 0));
export async function lireS(b, chemin) {
  const l = new Uint32Array(b, 4, 1)[0], m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, l))), n = m.n, B = m.base, F = m.clips.reduce((s, c) => s + c[1], 0), q4 = v => v + (-v & 3); let o = 8 + l; if (n > texteMax()) throw new Error('texture trop large');
  const uv = new Float32Array(b, o, n * 2); o += n * 8; const P0 = new Int16Array(b, o, F * B * 3); o = q4(o + F * B * 6); const J = new Uint16Array(b, o, m.poids); o = q4(o + m.poids * 2); const W = new Uint16Array(b, o, m.poids); o = q4(o + m.poids * 2); const K = new Uint8Array(b, o, n); o = q4(o + n); const net = new Uint8Array(b, o, n); o = q4(o + n); const idx = new Uint16Array(b, o, m.tri);
  const P = new Uint16Array(n * F * 4), N = new Uint8Array(n * F * 4), demi = THREE.DataUtils.toHalfFloat, X = new Float32Array(n * 3), M = new Float32Array(n * 3), rep = new Uint16Array(n), cle = new Map(), pos = new Float32Array(n * 3), c = new Float32Array(n * 4); let t0 = performance.now();
  for (let i = 0, k = 0; i < n; i++) { let h = ''; for (let j = 0; j < K[i]; j++, k++) h += J[k] + ':' + W[k] + ','; if (!cle.has(h)) cle.set(h, i); rep[i] = cle.get(h); c[i * 4] = uv[i * 2]; c[i * 4 + 1] = uv[i * 2 + 1]; c[i * 4 + 2] = net[i] / 255; c[i * 4 + 3] = 1; }
  for (let f = 0; f < F; f++) { const z = f * B * 3; M.fill(0);
    for (let i = 0, k = 0; i < n; i++) { let x = 0, y = 0, v = 0; for (let j = K[i]; j-- > 0; k++) { const w = W[k], a = z + J[k] * 3; x += w * P0[a]; y += w * P0[a + 1]; v += w * P0[a + 2]; } const e = 1 / (65535 * 32767), a = i * 3; X[a] = x * e; X[a + 1] = y * e; X[a + 2] = v * e; }
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, d = idx[t + 1] * 3, g = idx[t + 2] * 3, ax = X[d] - X[a], ay = X[d + 1] - X[a + 1], az = X[d + 2] - X[a + 2], bx = X[g] - X[a], by = X[g + 1] - X[a + 1], bz = X[g + 2] - X[a + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (let j = 0; j < 3; j++) { const r = rep[idx[t + j]] * 3; M[r] += nx; M[r + 1] += ny; M[r + 2] += nz; } }
    for (let i = 0; i < n; i++) { const r = rep[i] * 3, e = 127 / (Math.hypot(M[r], M[r + 1], M[r + 2]) || 1), a = (f * n + i) * 4; for (let j = 0; j < 3; j++) { P[a + j] = demi(X[i * 3 + j]); N[a + j] = 127.5 + M[r + j] * e; } }
    if (!f) pos.set(X); if (performance.now() - t0 > 7) { await souffler(); t0 = performance.now(); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const tex = (d, ty) => { const t = new THREE.DataTexture(d, n, F, THREE.RGBAFormat, ty); t.needsUpdate = true; return t; }, clips = {}; let s = 0; for (const [k, q, dur] of m.clips) { clips[k] = { s, k: q, dur }; s += q; }
  const tR = new THREE.TextureLoader().load(new URL('../assets/animaux/' + chemin + '.webp', import.meta.url).href); tR.colorSpace = THREE.SRGBColorSpace; tR.anisotropy = 8;
  return { g, clips, marche: m.marche, course: m.course, peint: true, ref: m.ref, k: m.k, tP: tex(P, THREE.HalfFloatType), tN: tex(N, THREE.UnsignedByteType), tR };
}
// normale d'un animal repris, et sa robe : la teinte demandée remplace la couleur moyenne, les ombres et les coups de pinceau restent
export const PEINT = { normale: (a, b, k) => `vec3 objectNormal = normalize(mix(lu(tN, ${a}.xyz), lu(tN, ${b}.xyz), ${k}) - .5 + vec3(0., 1e-5, 0.));`,
  robe: (M, teinte, force) => M.ref ? `poil = mix(poil, ${teinte} * pow(max(dot(poil, vec3(.3, .6, .1)), 1e-4) / ${Math.max(.004, M.ref[0] * .3 + M.ref[1] * .6 + M.ref[2] * .1).toFixed(5)}, ${(M.k || 1).toFixed(2)}), ${force} * (1. - vColor.z));` : `poil = mix(poil, poil * ${teinte}, ${force} * (1. - vColor.z));` };

/* ---------- chargement commun : undefined tant que le fichier n'est pas là, null s'il manque. En Ultra, on retombe sur l'ancien modèle si le nouveau manque ---------- */
const stock = {}, parti = {};
export function prendre(nom, ultra, lire, ancien = true) {
  const k = ultra ? 'ultra/' + nom : nom;
  if (!parti[k]) parti[k] = fetch(new URL('../assets/animaux/' + k + '.bin', import.meta.url)).then(q => { if (!q.ok) throw 0; return q.arrayBuffer(); }).then(b => { const c = new Uint8Array(b)[3]; return c === 79 ? lireOs(b, k) : c === 83 ? lireS(b, k) : lire(b); }).then(m => { stock[k] = m; }).catch(() => { stock[k] = null; });
  return stock[k] === null && ultra && ancien ? prendre(nom, false, lire) : stock[k];
}

/* ---------- les bâtiments tels qu'ils sont posés : murs, murets et étendard. Distance d'un point au plus proche, négative à l'intérieur ---------- */
const formes = new WeakMap(), TR = 64;
function contour(g, e) { // jusqu'où va le modèle dans chaque direction, à hauteur de bête
  let c = formes.get(g); if (c && c.e === e) return c.r; const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, r = new Float32Array(TR), A = new V3(), B = new V3(), at = i => I ? I.getX(i) : i;
  for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { A.fromBufferAttribute(p, at(i + k)); B.fromBufferAttribute(p, at(i + (k + 1) % 3)); for (let j = 0; j < 8; j++) { const u = j / 8, x = (A.x + (B.x - A.x) * u) * e, y = (A.y + (B.y - A.y) * u) * e, z = (A.z + (B.z - A.z) * u) * e; if (y > .5) continue; const a = ((Math.round(Math.atan2(x, z) / 6.2832 * TR) % TR) + TR) % TR; r[a] = Math.max(r[a], Math.hypot(x, z)); } }
  const q = r.map((v, i) => Math.max(v, r[(i + 1) % TR], r[(i + TR - 1) % TR])); formes.set(g, { e, r: q }); return q;
}
let murs = [], quand = -1e9, qui = null;
export function relireMurs() { quand = -1e9; }
export function ecartMurs(O, x, z) {
  const t = performance.now(); if (t - quand > 700 || qui !== O.monde()) { quand = t; qui = O.monde(); murs = O.batiments(); }
  let m = 9; for (const b of murs) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d > 3.2) continue; const r = contour(b.g, b.e), E = b.ech, c = Math.cos(b.a), s = Math.sin(b.a), a = Math.atan2(dx * c - dz * s, dx * s + dz * c) / 6.2832 * TR + TR, i = Math.floor(a), u = a - i; m = Math.min(m, d - (r[i % TR] * (1 - u) + r[(i + 1) % TR] * u) * E); if (b.mat) m = Math.min(m, Math.hypot(x - b.mat[0], z - b.mat[1]) - .16); }
  return m;
}
