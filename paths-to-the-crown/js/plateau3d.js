/* Paths to the Crown - plateau 3D (three.js r188). Remplace le dessin à plat de board.js.
   Les règles et l'interface ne changent pas : ce module lit l'état de partie, il ne le modifie jamais.
   Repère : x vers l'est, z vers le sud, y vers le haut. Une case moyenne fait environ 5,6 unités de large. */
import { creerLimites, teintesDeMer } from './limites3d.js?v=1.0.1';
import * as THREE from '../lib/three/three.module.js';
import { creerFaune } from './faune3d.js?v=1.0.1';
import { creerVaches } from './vaches3d.js?v=1.0.1';
import { creerAnimaux } from './animaux3d.js?v=1.0.1';
import { creerVie } from './vie3d.js?v=1.0.1';
import { creerCapitales } from './capitale3d.js?v=1.0.1';
import * as LU from './lumiere3d.js?v=1.0.1';
import { decorer } from './salle3d.js?v=1.0.1';
import { mergeGeometries } from '../lib/three/addons/utils/BufferGeometryUtils.js';

const FOF = window.FOF, V3 = THREE.Vector3;
const TAILLE_CASE = 5.6;
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const anime = () => FOF.animOn !== false && !reduit;
const lisse = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- hasard avec graine ---------- */
function alea(g) { return () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hach(x, y, s) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function bruit(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const p = hach(xi, yi, s), q = hach(xi + 1, yi, s), r = hach(xi, yi + 1, s), t = hach(xi + 1, yi + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; }
function fbm(x, y, s, o = 4) { let v = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { v += a * bruit(x, y, s + i * 17); n += a; a *= .5; x *= 2.03; y *= 2.03; } return v / n; }
function cretes(x, y, s) { let v = 0, a = .55, n = 0; for (let i = 0; i < 4; i++) { const r = 1 - Math.abs(bruit(x, y, s + i * 31) * 2 - 1); v += a * r * r; n += a; a *= .5; x *= 2.1; y *= 2.1; } return v / n; }

/* ---------- distance exacte (Felzenszwalb) ---------- */
function distance(estGraine, w, h) {
  const INF = 1e12, d = new Float64Array(w * h), m = Math.max(w, h), f = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let i = 0; i < d.length; i++) d[i] = estGraine(i) ? 0 : INF;
  const passe = (o, pas, n) => {
    for (let q = 0; q < n; q++) f[q] = d[o + q * pas];
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[o + q * pas] = (q - r) * (q - r) + f[r]; }
  };
  for (let x = 0; x < w; x++) passe(x, w, h);
  for (let y = 0; y < h; y++) passe(y * w, 1, w);
  const r = new Float32Array(w * h); for (let i = 0; i < r.length; i++) r[i] = Math.min(9999, Math.sqrt(d[i])); return r;
}
// Limites entre territoires sans marches d'escalier. Deux voisins n'ont jamais la meme classe (4 classes) : on adoucit l'appartenance
// a chaque classe, et la plus forte gagne, ce qui dessine une courbe. proche : pour chaque classe, le territoire le plus pres d'ici.
function classes(T, reg, w, h, r, loin) {
  const n = T.length, cl = new Int8Array(n).fill(-1), ordre = T.map((t, i) => i).sort((a, b) => T[b].adj.length - T[a].adj.length); let essais = 0;
  const colorer = k => { if (k === n) return true; if (++essais > 20000) return false; const i = ordre[k], pris = T[i].adj.map(j => cl[j]); for (let c = 0; c < 4; c++) if (!pris.includes(c)) { cl[i] = c; if (colorer(k + 1)) return true; } cl[i] = -1; return false; };
  if (!colorer(0)) for (const i of ordre) { const nb = [0, 0, 0, 0]; T[i].adj.forEach(j => { if (cl[j] >= 0) nb[cl[j]]++; }); cl[i] = nb.indexOf(Math.min(...nb)); }
  const N = w * h, poids = new Uint8Array(N * 4), proche = new Uint8Array(N * 4), ou = i => ((h - 1 - (i / w | 0)) * w + i % w) * 4;
  for (let c = 0; c < 4; c++) {
    const m = new Float32Array(N), v = new Int16Array(N); let file = [];
    for (let i = 0; i < N; i++) if (reg[i] > 0 && cl[reg[i] - 1] === c) { m[i] = 1; v[i] = reg[i]; const x = i % w; if ((x && reg[i - 1] !== reg[i]) || (x < w - 1 && reg[i + 1] !== reg[i]) || (i >= w && reg[i - w] !== reg[i]) || (i + w < N && reg[i + w] !== reg[i])) file.push(i); }
    for (let p = 0; p < loin && file.length; p++) { const s = []; for (const i of file) { const x = i % w; for (const k of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (k >= 0 && k < N && !v[k]) { v[k] = v[i]; s.push(k); } } file = s; }
    const d = flou(m, w, h, r); for (let i = 0; i < N; i++) { const j = ou(i) + c; poids[j] = d[i] * 255; proche[j] = v[i]; }
  }
  return { poids, proche, cl };
}
function flou(a, w, h, r) { // trois passes de moyenne : proche d'un flou gaussien
  let s = a; for (let p = 0; p < 2; p++) for (const dir of [0, 1]) {
    const o = new Float32Array(s.length), L = dir ? h : w, M = dir ? w : h, pas = dir ? w : 1, saut = dir ? 1 : w;
    for (let m = 0; m < M; m++) { let som = 0; const b = m * saut; for (let i = -r; i <= r; i++) som += s[b + borne(i, 0, L - 1) * pas]; for (let i = 0; i < L; i++) { o[b + i * pas] = som / (2 * r + 1); som += s[b + Math.min(L - 1, i + r + 1) * pas] - s[b + Math.max(0, i - r) * pas]; } }
    s = o;
  } return s;
}

/* ---------- scène ---------- */
let rendu, scene, cam, toile, soleil, ciel, monde = null, etat = null, couleurDe = null;
const NEUTRE = new THREE.DataArrayTexture(new Uint8Array(48).fill(128), 1, 1, 12); NEUTRE.needsUpdate = true;
const MAXO = 48, U = { tMatieres: { value: NEUTRE }, uMat: { value: 1 }, uLoin: { value: 0 }, oP: { value: Array.from({ length: 48 }, () => new THREE.Vector4()) }, oN: { value: 0 }, oDir: { value: new THREE.Vector2(1, 0) }, uVent: { value: 0 }, tBrosse: { value: null }, uT: { value: 0 }, uGris: { value: 0 }, tId: { value: null }, tCl: { value: null }, tProche: { value: null }, tClM: { value: null }, tProcheM: { value: null }, tBatis: { value: null }, uFondu: { value: 1 }, tD: { value: null }, tEtat: { value: null }, uTaille: { value: new THREE.Vector2() }, uLim: { value: 0 } };
let LIMITES = (/[?&]limites=(A|B)/.exec(location.search) || [0, 'B'])[1]; // limites des mers : A laiton, B mers de bleus differents
let repere = 'A';
const effets = { ombreDouce: true, fondu: true, vie: true, ombres: true, arbres: true, bordures: true, pions: true };
const INC = 1.06; // inclinaison habituelle de la caméra (radians)
const vue = { x: 0, z: 0, d: 60, cap: 0, inc: INC }, but = { x: 0, z: 0, d: 60, cap: 0, inc: INC };
let sale = true, bas = 0, basBut = 0, hautBut = 0, dernier = 0, larg = 0, haut = 0, figee = false, horloge = 0;
const tweens = []; let faune = null, vaches = null, animaux = null, petits = null; let souffle = 0;

function creer() {
  toile = document.createElement('canvas'); toile.id = 'cv3d'; toile.setAttribute('aria-label', 'Plateau de jeu en 3D');
  // image opaque : sinon les bords adoucis du feuillage laissent voir la page et font des points blancs
  const ctx = toile.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!ctx) throw new Error('WebGL 2 absent');
  rendu = new THREE.WebGLRenderer({ canvas: toile, context: ctx, antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false;
  rendu.toneMapping = THREE.NoToneMapping;
  scene = new THREE.Scene(); scene.background = new THREE.Color(FOF.Table ? '#2a2140' : '#6f747c'); if (FOF.Table) scene.background.set('#0d0a14');
  cam = new THREE.PerspectiveCamera(30, 1, 1, 600);
  soleil = new THREE.DirectionalLight('#ffbf8a', 4.3); soleil.castShadow = true; soleil.shadow.mapSize.set(4096, 4096); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .05;
  ciel = new THREE.HemisphereLight('#a9b0dc', '#6a4a62', 1.55);
  scene.add(soleil, soleil.target, ciel);
  gestes();
  // carte graphique qui décroche : on laisse 4 s au navigateur pour la récupérer, sinon plateau à plat
  toile.addEventListener('webglcontextlost', e => { e.preventDefault(); perdu = setTimeout(() => FOF.repli2D('contexte graphique perdu'), 4000); });
  toile.addEventListener('webglcontextrestored', () => { clearTimeout(perdu); if (monde) { const { st, rs } = monde; monde.cle = null; construire(st, rs); premier = true; maj(etat, derniereVue, couleurDe); } });
}
let perdu = 0;

/* ---------- terrain ---------- */
const MOTIF = { P: 0, F: 1, M: 2, Ma: 3 };
function construire(st, rs) {
  if (monde && monde.cle === rs.key) return;
  if (!rendu) creer();
  if (monde) { scene.remove(monde.racine); monde.racine.traverse(o => { if (o.geometry && !o.userData.partage) o.geometry.dispose(); }); for (const k of ['tId', 'tD', 'tEtat', 'tCl', 'tProche', 'tClM', 'tProcheM', 'tBatis']) if (U[k].value) U[k].value.dispose(); monde.racine.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material) { const t = o.material.map; if (t && t.isCanvasTexture) t.dispose(); o.material.dispose(); } }); pions.forEach(p => { scene.remove(p.g); p.tex.dispose(); if (p.tex2) p.tex2.dispose(); p.mat.dispose(); }); pions.clear(); tweens.length = 0; ombreJeton.forEach(m => m.dispose()); ombreJeton.clear(); }
  const t0 = performance.now(), T = st.map.terr, gr = rs.seed;
  // trame réduite : assez fine pour les frontières, assez légère pour les calculs
  const pas = Math.max(1, Math.round(rs.gw / 1500)), w0 = Math.floor(rs.gw / pas), h0 = Math.floor(rs.gh / pas), uPx = pas / rs.S;
  // carte historique : les terres vont jusqu'au bois. La case du bord se prolonge de quelques carreaux, caches sous le cadre
  const mg = rs.hist ? Math.round(w0 / 45) : 0, w = w0 + 2 * mg, h = h0 + 2 * mg, N = w * h;
  const reg = new Int16Array(N); // > 0 terre (id + 1), < 0 mer (-id - 1), 0 hors carte
  let aire = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (borne(y - mg, 0, h0 - 1) * pas + (pas >> 1)) * rs.gw + borne(x - mg, 0, w0 - 1) * pas + (pas >> 1), k = rs.kind[j]; reg[y * w + x] = k === 1 ? rs.id[j] + 1 : k === 2 ? -rs.id[j] - 1 : 0; if (k === 1 && x >= mg && y >= mg && x < w - mg && y < h - mg) aire++; }
  const ech = TAILLE_CASE / (Math.sqrt(aire / T.length) * uPx * 1.06); // unités du jeu -> unités 3D
  const px = uPx * ech, W = w * px, H = h * px, cache = mg ? mg * px + 1.06 : 0; // cache : ce que le cadre recouvre, compte depuis son bord habituel
  const auBois = (x, y) => (Math.min(x, y, w - 1 - x, h - 1 - y) - mg) * px; // distance au bois, negative dessous
  const terre = i => reg[i] > 0;
  const bordure = i => { const x = i % w, r = reg[i]; return (x > 0 && reg[i - 1] !== r) || (x < w - 1 && reg[i + 1] !== r) || (i >= w && reg[i - w] !== r) || (i + w < N && reg[i + w] !== r); };
  const dMer = distance(i => !terre(i), w, h), dTerre = distance(terre, w, h), dB = distance(bordure, w, h);
  const cote = flou(dMer.map((v, i) => (terre(i) ? v - .5 : .5 - dTerre[i]) * px), w, h, 4); // positif sur terre
  const dDoux = flou(Float32Array.from(dB, v => v * px), w, h, 2); // frontieres sans escalier
  if (mg) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; dB[i] = Math.min(dB[i], Math.max(0, auBois(x, y) - .25) / px); } // rien ne se pose contre le cadre
  const poids = [0, 1, 2, 3].map(b => flou(Float32Array.from(reg, r => r > 0 && MOTIF[T[r - 1].biome] === b ? 1 : 0), w, h, Math.round(.45 / px)));
  // place libre autour de l'ancre de chaque territoire, pour poser bâtiments et pions à plat
  const ancres = {}; Object.keys(rs.anchor).forEach(k => { const a = rs.anchor[k]; ancres[k] = { x: (a.x - rs.minX) * ech + mg * px - W / 2, z: (a.y - rs.minY) * ech + mg * px - H / 2 }; });
  capBase = larg ? sensPour(W, H) : 0;
  const places = placer4(T, ancres, reg, dB, w, h, px, W, H); placerPorts(T, places, reg, cote, w, h, px, W, H, mg ? auBois : null); const relief = new Float32Array(N), mont = massif(T, places, reg, cote, poids[2], dB, w, h, px, W, H, gr);
  for (let i = 0; i < N; i++) {
    const x = (i % w + .5) * px - W / 2, z = ((i / w | 0) + .5) * px - H / 2, c = cote[i];
    if (c <= -.16) { relief[i] = -lisse(0, 2.4, -c) * 1.6 - .06; continue; }
    const r = reg[i], pl = poids[0][i], f = poids[1][i], m = poids[2][i], ma = poids[3][i];
    let calme = 1, pose = 0;
    if (r > 0) { // terrain aplani sous le pion et sous chaque emplacement de bâtiment
      const q = places[r - 1]; for (const p of q.tout) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + .55) calme = Math.min(calme, lisse(p.r, p.r + .55, d)); }
      pose = 1 - calme;
    }
    const rive = lisse(0, .55, c);
    let y = .045 + .48 * lisse(0, .30, c);
    y += pl * calme * rive * .32 * fbm(x * .35, z * .35, gr);
    y += f * calme * rive * .5 * fbm(x * .4, z * .4, gr + 5);
    y += m * rive * .18 + mont[i];
    // marécage : terre basse, trouée de mares (le plan d'eau est à y = 0)
    const mare = lisse(.43, .54, fbm(x * .75, z * .75, gr + 23, 3)) * calme * lisse(.35, .8, dB[i] * px) * lisse(.3, .9, c);
    y = y * (1 - ma * .55) - ma * mare * .62;
    const po = r > 0 && places[r - 1].port; // sous un port, la rive est aplanie a la hauteur de sa terrasse
    if (po) { const dx = x - po.x, dz = z - po.z, v = -(dx * Math.sin(po.rot) + dz * Math.cos(po.rot)), u = Math.abs(dx * Math.cos(po.rot) - dz * Math.sin(po.rot)), e = po.ech, k = (1 - lisse(.62 * e, 1.0 * e, u)) * (1 - lisse(.50 * e, .95 * e, v)) * lisse(0, .25, c); y += (PORT_H * e - .015 - y) * k; }
    if (pose > 0 && c > 0) y += (Math.max(y, .5) - y) * pose; // jamais de bâtiment dans la pente d'une côte
    if (mg) { const e = lisse(0, 1.1, auBois(i % w, i / w | 0)); y = y * e + Math.min(y, .42) * (1 - e); } // jamais plus haut que le bois
    relief[i] = y;
  }
  { const num = new Float32Array(N), den = new Float32Array(N), fort = new Float32Array(N), BORD = .50; // chaque emplacement tire le sol vers la hauteur de sa case ; loin du centre, son poids tombe a zero
    places.forEach((q, n) => { const ht = { P: .525, F: .525, M: .70, Ma: .50 }[T[n].biome]; for (const p of q.bat) { const R = p.r * 1.13, D = R + BORD, x0 = Math.max(0, Math.floor((p.x - D + W / 2) / px)), x1 = Math.min(w - 1, Math.ceil((p.x + D + W / 2) / px)), y0 = Math.max(0, Math.floor((p.z - D + H / 2) / px)), y1 = Math.min(h - 1, Math.ceil((p.z + D + H / 2) / px));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (cote[i] <= 0) continue; const v = (1 - lisse(R, D, Math.hypot((x + .5) * px - W / 2 - p.x, (y + .5) * px - H / 2 - p.z))) * (mg ? lisse(0, .25, auBois(x, y)) : 1); if (v <= 0) continue; const k = v ** 6; num[i] += k * ht; den[i] += k; fort[i] = Math.max(fort[i], v); } } });
    for (const q of places) if (q.port) for (let y = 0, e = q.port.ech * 1.25; y < h; y++) { const dz = (y + .5) * px - H / 2 - q.port.z; if (Math.abs(dz) > e) continue; for (let x = 0; x < w; x++) if (Math.hypot((x + .5) * px - W / 2 - q.port.x, dz) < e) fort[y * w + x] = 0; } // la terrasse d'un port garde son propre sol
    for (let i = 0; i < N; i++) if (fort[i] > 0 && den[i] > 0) relief[i] += (num[i] / den[i] - relief[i]) * fort[i]; }
  monde = { cle: rs.key, st, rs, w, h, px, W, H, cadreW: W - 2 * cache, cadreH: H - 2 * cache, ech, reg, dB, cote, relief, ancres, places, racine: new THREE.Group(), uPx };
  const R = monde.racine; scene.add(R);

  // textures de données lues par les matières
  const id = new Uint8Array(N * 4), dist = new Uint8Array(N * 4);
  // cote lissee pour le dessin du bord seulement : la distance brute suit les carreaux de la carte
  let coteD = Float32Array.from(cote); for (let n = 0; n < 4; n++) { const o = coteD.slice(), pas = n % 2 ? w : 1; for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; o[i] = (coteD[i - 2 * pas] + 4 * coteD[i - pas] + 6 * coteD[i] + 4 * coteD[i + pas] + coteD[i + 2 * pas]) / 16; } coteD = o; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // v = 0 au sud
    const i = y * w + x, j = ((h - 1 - y) * w + x) * 4, r = reg[i];
    id[j] = r > 0 ? r : 0; id[j + 1] = r < 0 ? -r : 0; id[j + 3] = 255;
    dist[j] = borne((dDoux[i] - .8 * px) * 100, 0, 255); dist[j + 1] = borne(128 + coteD[i] * 40, 0, 255);
    if (r > 0) { const b = MOTIF[T[r - 1].biome]; id[j + 2] = b; }
    dist[j + 2] = poids[2][i] * 255; dist[j + 3] = poids[1][i] * 255;
  }
  { const t = teintesDeMer(st, reg, w, h, px, flou); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) id[((h - 1 - y) * w + x) * 4 + 3] = 255 * borne(t[y * w + x], 0, 1); }
  // la case deborde un peu sous l'eau : la cote est lissee, son bord ne doit pas tomber sur un point sans case
  for (let n = 0; n < 7; n++) { const av = id.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = (y * w + x) * 4; if (av[j]) continue; for (const k of [j - 4, j + 4, j - w * 4, j + w * 4]) if (av[k]) { id[j] = av[k]; id[j + 2] = av[k + 2]; break; } } }
  const tex = (d, f) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = f; t.needsUpdate = true; return t; };
  U.tId.value = tex(id, THREE.NearestFilter); U.tD.value = tex(dist, THREE.LinearFilter);
  { const c = classes(T, reg, w, h, Math.max(2, Math.round(.15 / px)), Math.round(.8 / px)); U.tCl.value = tex(c.poids, THREE.LinearFilter); U.tProche.value = tex(c.proche, THREE.NearestFilter); U.uFondu.value = effets.fondu ? 1 : 0; }
  { // les mers aussi : sans ces poids adoucis, le bord d'une mer choisie suit les carreaux de la carte
    let nm = 0; const mer = new Int16Array(N); for (let i = 0; i < N; i++) if (reg[i] < 0) { mer[i] = -reg[i]; nm = Math.max(nm, mer[i]); }
    const V = Array.from({ length: nm }, () => new Set()); for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x, a = mer[i]; if (a) for (const k of [i + 1, i + w]) { const b = mer[k]; if (b && b !== a) { V[a - 1].add(b - 1); V[b - 1].add(a - 1); } } }
    const c = classes(V.map(v => ({ adj: [...v] })), mer, w, h, Math.max(2, Math.round(.15 / px)), Math.round(.8 / px)); U.tClM.value = tex(c.poids, THREE.LinearFilter); U.tProcheM.value = tex(c.proche, THREE.NearestFilter); }
  if (!LU.P.tTouches.value) LU.touches(new URL('../assets/table/brosse.webp', import.meta.url).href, () => { sale = true; }); U.tBrosse.value = texture('brosse', false, true); U.tBrosse.value.wrapS = U.tBrosse.value.wrapT = THREE.RepeatWrapping;
  monde.etat = new Float32Array(128 * 4 * 4); T.forEach((t, i) => { monde.etat[(256 + i) * 4 + 3] = MOTIF[t.biome]; });
  U.tEtat.value = new THREE.DataTexture(monde.etat, 128, 4, THREE.RGBAFormat, THREE.FloatType); U.uTaille.value.set(W, H);

  { const c = document.createElement('canvas'), k = qualite === 'basse' ? Math.min(16, 1400 / Math.max(W, H)) : Math.min(32, 2048 / Math.max(W, H)); c.width = Math.round(W * k); c.height = Math.round(H * k); monde.pied = c.getContext('2d'); monde.pied.fillRect(0, 0, c.width, c.height); U.tBatis.value = new THREE.CanvasTexture(c); U.tBatis.value.generateMipmaps = false; U.tBatis.value.minFilter = THREE.LinearFilter; }

  // sol
  matieres();
  const nx = Math.min(qualite === 'basse' ? 260 : 520, w - 1), nz = Math.round(nx * H / W), sol = new THREE.PlaneGeometry(W, H, nx, nz); sol.rotateX(-Math.PI / 2);
  const p = sol.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hauteur(p.getX(i), p.getZ(i), true));
  sol.computeVertexNormals();
  const mSol = new THREE.Mesh(sol, matSol()); mSol.castShadow = mSol.receiveShadow = true; mSol.name = 'terrain'; R.add(mSol);
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, H + 2).rotateX(-Math.PI / 2), matMer()); mer.material.userData.mer = true; mer.receiveShadow = true; mer.name = 'mer'; R.add(mer);
  R.add(...tableDeRoi(monde.cadreW, monde.cadreH)); { const t = tableDeRoi.cotes(monde.cadreW, monde.cadreH), d = FOF.decorTable && FOF.decorTable({ THREE, qualite, table: t }); if (d) { R.add(d); R.children.filter(o => o.name === 'salle').forEach(o => { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); }); } } U.uLim.value = LIMITES === 'B' ? 1 : 0; R.add(creerLimites(monde, LIMITES, { tBrosse: U.tBrosse, nom: i => FOF.locName(st, 's' + i), cap: capBase }));
  semer(st); brume(st); batir(); LU.creux(monde, flou); monde.bougies = LU.bougies(monde.cadreW, monde.cadreH, E_CADRE * monde.cadreW / REF, qualite === 'basse'); R.add(monde.bougies); monde.rayons = LU.rayons(Math.hypot(W, H) / 2, capBase); R.add(monde.rayons); LU.P.lDemi.value = Math.hypot(W, H) / 2 * .62; if (faune) faune.finir(); if (vaches) vaches.finir(); if (animaux) animaux.finir(); if (petits) petits.finir();
  const terreO = { U, get cap() { return capBase; }, occupe: t => { const s = etat || monde.st, l = 't' + t, q = monde.places[t]; return [...s.map.terr[t].blds.slice(0, 3).map((b, i) => lieuBat(t, i, b)), ...(s.players.some(p => p.lpos === l || FOF.unitsAt(s, l, p.id).length) ? [q.pion] : [])]; }, hauteur, lieuEn, lieuBat, nuee, racine: () => monde.racine, places: () => monde.places, arbres: () => monde.arbres, forets: () => monde.st.map.terr.map((t, i) => t.biome === 'F' ? i : -1).filter(i => i >= 0), plaines: () => monde.st.map.terr.map((t, i) => t.biome === 'P' ? i : -1).filter(i => i >= 0), graine: () => monde.rs.seed, legere: () => qualite === 'basse', par: b => monde.st.map.terr.map((t, i) => b === '*' || t.biome === b ? i : -1).filter(i => i >= 0), monde: () => monde, vaches: () => vaches,
    batiments: () => { const st = etat || monde.st, l = []; st.map.terr.forEach(t => t.blds.forEach((b, i) => { const dc = lieuBat(t.id, i, b), po = dc.port; for (const k of b.fort ? [ORDRE.indexOf(b.t), 6] : [ORDRE.indexOf(b.t)]) { const m = monde.bat && monde.bat[k] && monde.bat[k][0]; if (m) l.push({ t: b.t, g: m.geometry, e: (k === 0 ? 1.55 : 1.4) * (m.userData.taille || 1), ech: dc.ech, x: (po || dc).x, z: (po || dc).z, a: po ? po.rot : capBase + (hach(t.id, i, 5) - .5) * .5, mat: k === 6 ? null : typeof lieuMat === 'function' ? lieuMat(t.id, dc) : null }); } })); return l; } };
  faune = faune || creerFaune(terreO); vaches = vaches || creerVaches(terreO); animaux = animaux || creerAnimaux(terreO); petits = petits || creerVie(terreO);
  const ray = Math.hypot(W, H) / 2 + 2;
  soleilK = -1; // couchant : bas, venu du fond a gauche soleil.target.position.set(0, 0, 0);
  Object.assign(soleil.shadow.camera, { left: -ray, right: ray, top: ray * .8, bottom: -ray * .8, near: 1, far: ray * 3 }); soleil.shadow.camera.updateProjectionMatrix();
  monde.duree = Math.round(performance.now() - t0);
  cadrer(true); ombres();
}
// hauteur du sol en un point du monde ; brut = même sous l'eau
// choisit dans chaque case la place du pion et de trois bâtiments : loin des bords, sans se toucher ni se cacher
const FORME = [[-1.3, -.7], [1.3, -.7], [0, -1.55]];
// massifs : un relief de cretes larges, puis une regle de pente. Aucun point ne monte plus vite que la pente permise depuis les terrains plats voisins :
// les parois deviennent des versants, et un versant tourne vers le fond de la carte reste doux, pour ne rien cacher au joueur
function massif(T, places, reg, cote, poids, dB, w, h, px, W, H, gr) {
  const N = w * h, a = new Float32Array(N), sx = Math.sin(capBase), sz = Math.cos(capBase), pente = new Float32Array(N), rav = new Float32Array(N).fill(1); let y0 = h, y1 = -1;
  for (let i = 0; i < N; i++) { const m = poids[i], c = cote[i]; if (m < .02 || c <= .12) continue; const x = (i % w + .5) * px - W / 2, z = ((i / w | 0) + .5) * px - H / 2, j = i / w | 0, r = reg[i]; if (j < y0) y0 = j; if (j > y1) y1 = j;
    const tx = x + 1.1 * (fbm(x * .5, z * .5, gr + 41, 3) - .5), tz = z + 1.1 * (fbm(x * .5 + 40, z * .5, gr + 43, 3) - .5); // cretes qui serpentent
    a[i] = lisse(0, .7, m) * lisse(.1, .9, c) * (.55 + .45 * lisse(0, .8, dB[i] * px)) * (.22 + 1.9 * Math.pow(cretes(tx * .34 + 9, tz * .34, gr + 11), 1.5)) * (r > 0 ? 1.15 - .72 * lisse(-.1, 1.3, (x - places[r - 1].pion.x) * sx + (z - places[r - 1].pion.z) * sz) : 1);
    pente[i] = (.80 + .90 * fbm(x * .9, z * .9, gr + 47, 3)) * (1.12 - .12 * lisse(.2, 1, c)); } // devant le pion le massif s'abaisse, les sommets sont derriere et sur les cotes ; eboulis doux, ressauts plus raides
  if (y1 < 0) return a;
  const pas = Math.max(1, Math.round(.14 / px)), cimes = T.map(() => []); // une vraie cime par case, et une seconde plus basse : la ou il reste le plus de place entre les terrains plats et la cote
  for (let y = y0; y <= y1; y += pas) for (let x = 0; x < w; x += pas) { const i = y * w + x, n = reg[i] - 1; if (n < 0 || T[n].biome !== 'M' || cote[i] < .3) continue; const X = (x + .5) * px - W / 2, Z = (y + .5) * px - H / 2, q = places[n]; let d = Math.min(9, cote[i] * .95); places.forEach(u => { for (const p of u.tout) d = Math.min(d, Math.hypot(X - p.x, Z - p.z) - p.r); }); if (d > .25) cimes[n].push({ X, Z, d, s: d - .22 * ((X - q.pion.x) * sx + (Z - q.pion.z) * sz) }); }
  cimes.forEach((l, n) => { if (!l.length) return; l.sort((p, q) => q.s - p.s); const A = l[0], B = l.find(p => Math.hypot(p.X - A.X, p.Z - A.Z) > 1.5), g = gr + n * 13;
    [[A, 1], [B, .72]].forEach(([C, k], j) => { if (!C) return; const ht = k * borne(1.15 + 1.5 * C.d, 1.5, 3), R = ht / 1.02, X0 = Math.max(0, Math.floor((C.X - R * 1.4 + W / 2) / px)), X1 = Math.min(w - 1, Math.ceil((C.X + R * 1.4 + W / 2) / px)), Y0 = Math.max(y0, Math.floor((C.Z - R * 1.4 + H / 2) / px)), Y1 = Math.min(y1, Math.ceil((C.Z + R * 1.4 + H / 2) / px));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * w + x; if (poids[i] < .02 || cote[i] <= .12) continue; const dx = (x + .5) * px - W / 2 - C.X, dz = (y + .5) * px - H / 2 - C.Z, t = Math.atan2(dz, dx), tt = t + .5 * (bruit(dx * 1.1 + C.X, dz * 1.1 + C.Z, gr + 61) - .5), ar = 1 - Math.abs(Math.sin(tt * 1.5 + g)), ar2 = 1 - Math.abs(Math.sin(tt * 3.5 + g * 1.7 + j)), e = .74 + .42 * ar + .14 * ar2, u = Math.hypot(dx, dz) / (R * e); // trois grandes aretes et des plus petites, qui descendent de la cime
        if (u >= 1) continue; const v = ht * (Math.pow(1 - u, 1.12) + .07 * lisse(.25, .42, u) * (1 - lisse(.5, .95, u))) * lisse(0, .7, poids[i]) * lisse(.1, .95, cote[i]); pente[i] += .75 * (1 - u); rav[i] = Math.min(rav[i], 1 - .34 * (1 - ar2) * lisse(.04, .40, u) * (1 - lisse(.75, 1, u))); if (v > a[i]) a[i] = v; } }); });
  places.forEach((q, n) => { for (const p of q.tout) { const R = p.r, X0 = Math.max(0, Math.floor((p.x - R + W / 2) / px)), X1 = Math.min(w - 1, Math.ceil((p.x + R + W / 2) / px)), Y0 = Math.max(0, Math.floor((p.z - R + H / 2) / px)), Y1 = Math.min(h - 1, Math.ceil((p.z + R + H / 2) / px)); for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) if (Math.hypot((x + .5) * px - W / 2 - p.x, (y + .5) * px - H / 2 - p.z) < R) a[y * w + x] = 0; } });
  const V = [[-1, 0], [-1, -1], [0, -1], [1, -1]].map(([x, y]) => { const d = Math.hypot(x, y), k = (-x * sx - y * sz) / d; return { o: y * w + x, x, d: d * px, av: 1 - .38 * lisse(0, .9, k), ar: 1 - .38 * lisse(0, .9, -k) }; }); // de la voisine vers le point : plus doux si l'on monte vers le joueur
  y0 = Math.max(1, y0 - 1); y1 = Math.min(h - 2, y1 + 1);
  for (let t = 0; t < 2; t++) {
    for (let y = y0; y <= y1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; let v = a[i]; if (v <= 0) continue; for (const q of V) { const k = a[i + q.o] + pente[i] * q.d * q.av; if (k < v) v = k; } a[i] = v; }
    for (let y = y1; y >= y0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; let v = a[i]; if (v <= 0) continue; for (const q of V) { const k = a[i - q.o] + pente[i] * q.d * q.ar; if (k < v) v = k; } a[i] = v; } }
  for (let i = 0; i < N; i++) if (a[i] > 0) { const x = (i % w + .5) * px, z = ((i / w | 0) + .5) * px; a[i] *= rav[i] * (.78 + .46 * cretes(x * .95 + 3, z * .95, gr + 53)); } // epaules et ravines, d'autant plus marquees qu'on est haut
  return flou(a, w, h, Math.max(1, Math.round(.03 / px))); // sommets uses, pas de pointe
}
function placer4(T, ancres, reg, dB, w, h, px, W, H) {
  const pas = Math.max(1, Math.round(.16 / px)), par = T.map(() => []);
  for (let y = 0; y < h; y += pas) for (let x = 0; x < w; x += pas) { const i = y * w + x; if (reg[i] > 0 && dB[i] * px > .3) par[reg[i] - 1].push({ x: (x + .5) * px - W / 2, z: (y + .5) * px - H / 2, c: dB[i] * px }); }
  return T.map((t, n) => {
    const a = ancres['t' + n], l = par[n], pris = []; const c = Math.cos(capBase), q = Math.sin(capBase), dec = (o, d, v) => ({ x: o.x + d * c + v * q, z: o.z - d * q + v * c });
    const choisir = (ideal, vise, ecart, poidsD) => { let best = null, bs = -1e9; for (const p of l) { let s = Math.min(p.c, vise) * 4 - poidsD * Math.hypot(p.x - ideal.x, p.z - ideal.z); for (const o of pris) { const d = Math.hypot(p.x - o.x, p.z - o.z); if (d < ecart) s -= (ecart - d) * 9; } if (s > bs) { bs = s; best = p; } } best = best || { x: ideal.x, z: ideal.z, c: .4 }; const v = { x: best.x, z: best.z, c: best.c }; pris.push(v); return v; };
    const pion = choisir(dec(a, 0, .55), 1, 0, .9), bat = FORME.map(f => choisir(dec(pion, f[0], f[1]), .95, 1.5, .8));
    let e = 9; bat.forEach((b, i) => { e = Math.min(e, b.c / .8, Math.hypot(b.x - pion.x, b.z - pion.z) / 1.3); for (let k = 0; k < i; k++) e = Math.min(e, Math.hypot(b.x - bat[k].x, b.z - bat[k].z) / 1.45); });
    const ech = borne(e, .6, 1); pion.r = .75; bat.forEach(b => { b.r = .85 * ech; });
    return { pion, bat, ech, tout: [pion, ...bat] };
  });
}
// port : il se colle a la rive de sa case, tourne vers le large. On essaie chaque point de la cote : mer libre devant, terre derriere, loin du pion et des autres batiments, plutot du cote ou le joueur le voit
const PORT_H = .40 * 1.4 * .88; // hauteur de la terrasse (H de batiments/port.py) une fois le modele a sa taille
function placerPorts(T, places, reg, cote, w, h, px, W, H, auBois) {
  const pas = Math.max(1, Math.round(.10 / px)), lire = (x, z) => { const X = (x + W / 2) / px | 0, Y = (z + H / 2) / px | 0; return X < 0 || Y < 0 || X >= w || Y >= h ? null : Y * w + X; }, best = T.map(() => null), g = Math.max(2, Math.round(.45 / px));
  for (let y = g; y < h - g; y += pas) for (let x = g; x < w - g; x += pas) {
    const i = y * w + x, n = reg[i] - 1; if (n < 0 || cote[i] > .13 || cote[i] < 0) continue; if (!T[n].seas.length) continue;
    let gx = cote[i - g] - cote[i + g], gz = cote[i - g * w] - cote[i + g * w]; const L = Math.hypot(gx, gz); if (L < .2) continue; gx /= L; gz /= L; // vers le large
    const X = (x + .5) * px - W / 2 + gx * cote[i], Z = (y + .5) * px - H / 2 + gz * cote[i], P = places[n];
    for (const e of [1, .88, .76, .64]) { const m = 1.232 * e; let mer = 0, sol = 0, nm = 0, ns = 0;
      for (const u of [-.52, -.26, 0, .26, .52]) { for (const v of [.16, .34, .54, .74]) { const k = lire(X + (gx * v + gz * u) * m, Z + (gz * v - gx * u) * m); nm++; if (k !== null && reg[k] < 0 && cote[k] < -.03) mer++; } for (const v of [.12, .28, .44]) { const k = lire(X + (-gx * v + gz * u) * m, Z + (-gz * v - gx * u) * m); ns++; if (k !== null && reg[k] === n + 1) sol++; } }
      let s = mer / nm * 9 + sol / ns * 7 + e * 2.2 + .9 * (gx * Math.sin(capBase) + gz * Math.cos(capBase)); const cx = X - gx * .2 * m, cz = Z - gz * .2 * m;
      s -= Math.max(0, 1.15 + .25 * e - Math.hypot(cx - P.pion.x, cz - P.pion.z)) * 7; for (const b of P.bat) s -= Math.max(0, (.55 * P.ech + .62 * e) - Math.hypot(cx - b.x, cz - b.z)) * 3; if (auBois) s -= Math.max(0, 1.5 - auBois(x, y)) * 4;
      if (!best[n] || s > best[n].s) best[n] = { s, x: X, z: Z, rot: Math.atan2(gx, gz), ech: e, mer: mer / nm, sol: sol / ns, r: .7 * e, tx: cx - gx * .1, tz: cz - gz * .1 }; }
  }
  best.forEach((b, n) => { places[n].port = b; });
}
const lieuBat = (t, i, b) => { const p = monde.places[t]; return b && b.t === 'P' && p.port ? { x: p.port.tx, z: p.port.tz, r: p.port.r, port: p.port, ech: p.port.ech } : { x: p.bat[Math.min(i, 2)].x, z: p.bat[Math.min(i, 2)].z, r: p.bat[Math.min(i, 2)].r, ech: p.ech }; }; // ou se tient le i-eme batiment d'une case
function hauteur(x, z, brut) {
  const m = monde, fx = borne((x + m.W / 2) / m.px - .5, 0, m.w - 1.001), fy = borne((z + m.H / 2) / m.px - .5, 0, m.h - 1.001), xi = fx | 0, yi = fy | 0, u = fx - xi, v = fy - yi, i = yi * m.w + xi, a = m.relief;
  const y = (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (a[i + m.w] * (1 - u) + a[i + m.w + 1] * u) * v;
  return brut ? y : Math.max(0, y);
}
// le sol le plus bas sous l'empreinte d'un objet : sur une pente, son bord ne flotte plus
const piedSol = (x, z, r, brut) => { let y = hauteur(x, z, brut); for (let k = 0; k < 8; k++) y = Math.min(y, hauteur(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r, brut)); return y; };
const EMPRISE = { rocA: .17, rocB: .14, eboulis: .17, meule: .20, haie: .30, pommier: .06, sapinA: .05, sapinB: .05, chene: .055, hetre: .055, pin: .05, saule: .07, mort: .06, fourre: .12, fleurs: .06 };
const lieuEn = (x, z) => { const m = monde; if (Math.abs(x) >= m.W / 2 || Math.abs(z) >= m.H / 2) return null; const r = m.reg[((z + m.H / 2) / m.px | 0) * m.w + ((x + m.W / 2) / m.px | 0)]; return r > 0 ? 't' + (r - 1) : r < 0 ? 's' + (-r - 1) : null; };

/* ---------- matières (étape grise : valeurs seulement, la peinture viendra ensuite) ---------- */
// matieres peintes (textures-ultra/peindre.py) : rouge = ton, vert et bleu = pente ; 0 pierre, 1 enduit, 2 tuile, 3 chaume, 4 bois, 5 toile, 6 ble, 7 sous-bois, 8 roche, 9 neige, 10 tourbe, 11 terre
let matVoulue = false;
function matieres() {
  if (matVoulue || qualite === 'basse') return; matVoulue = true; const im = new Image();
  im.onload = () => { const n = 1024, k = 12, d = new Uint8Array(n * n * 4 * k), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
    let i = 0; const suite = () => { x.drawImage(im, 0, i * n, n, n, 0, 0, n, n); d.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); if (++i < k) return setTimeout(suite, 0); // une matiere a la fois : l'image ne se fige pas
      const t = new THREE.DataArrayTexture(d, n, n, k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.onUpdate = () => { t.onUpdate = null; }; t.needsUpdate = true; U.tMatieres.value = t; sale = true; }; suite(); };
  im.onerror = () => { matVoulue = false; }; im.src = new URL('../assets/matieres/matieres.webp', import.meta.url).href;
}
const ultra = () => qualite !== 'basse';
// lecture d'une matiere, et relief pose sur n'importe quelle surface a partir de ses coordonnees
const LIRE_MAT = `
uniform highp sampler2DArray tMatieres; uniform float uMat;
vec3 lireMat(vec2 uv, float k) { return (texture(tMatieres, vec3(uv, k)).rgb - .502) * uMat; }
vec3 teinter(vec3 c, float t, float f) { return c * max(.12, 1. + t * f) * mix(vec3(1.), t > 0. ? vec3(1.10, 1.01, .86) : vec3(.90, .97, 1.14), min(1., abs(t) * 2.2)); }
vec3 gonfler(vec3 N, vec3 P, vec2 uv, vec2 g) { vec3 a = cross(dFdy(P), N), b = cross(N, dFdx(P)); vec2 u = dFdx(uv), v = dFdy(uv); vec3 T = a * u.x + b * v.x, B = a * u.y + b * v.y; float m = max(dot(T, T), dot(B, B)); return m == 0. ? N : normalize(N - (T * g.x + B * g.y) * inversesqrt(m)); }`;
const ENTETE = () => `
  // carte de distance lue en courbe (4 lectures) : lue en ligne droite, la cote montrait les carreaux de la carte
  vec4 lisse4(sampler2D t, vec2 uv) { vec2 n = vec2(textureSize(t, 0)), p = uv * n - .5, f = fract(p); p -= f; vec2 f2 = f * f, f3 = f2 * f, a = (1. - 3. * f + 3. * f2 - f3) / 6., b = (4. - 6. * f2 + 3. * f3) / 6., d = f3 / 6., c = 1. - a - b - d, g0 = a + b, g1 = c + d, h0 = (p - .5 + b / g0) / n, h1 = (p + 1.5 + d / g1) / n;
    return (texture2D(t, vec2(h0.x, h0.y)) * g0.x + texture2D(t, vec2(h1.x, h0.y)) * g1.x) * g0.y + (texture2D(t, vec2(h0.x, h1.y)) * g0.x + texture2D(t, vec2(h1.x, h1.y)) * g1.x) * g1.y; }

uniform sampler2D tId, tD, tEtat, tBrosse, tCl, tProche, tClM, tProcheM, tBatis; ${ultra() ? LIRE_MAT : ''} uniform float uT, uLim, uFondu, uGris, uLoin; uniform vec4 oP[48]; uniform int oN; uniform vec2 oDir; uniform vec2 uTaille; varying vec2 vCarte; varying vec3 vMonde;
// ombre des pions : sombre et nette au pied, puis etiree et fondue dans le sens du soleil. oP : x, z, taille, piles (entier) + force (reste)
vec3 ombrePions() { float s = 0.; for (int i = 0; i < 48; i++) { if (i >= oN) break; vec4 o = oP[i]; vec2 r = (vMonde.xz - o.xy) / o.z; if (dot(r, r) > 12.) continue;
    float n = floor(o.w), u = dot(r, oDir), v = (r.x * oDir.y - r.y * oDir.x) / (1. + .16 * n), k = clamp(u / 2.6, 0., 1.), fl = .10 + .30 * k, lg = .56 + .22 * sin(min(1., k * 1.5) * 1.571);
    float pied = .95 * (1. - smoothstep(.45, 1.28, length(vec2(u * .92, v)))), portee = .90 * (1. - smoothstep(lg - fl, lg + fl, abs(v))) * (1. - smoothstep(.35, 1., k)) * smoothstep(-.35, .15, u); s = max(s, (1. - (1. - pied) * (1. - portee)) * fract(o.w)); }
  return mix(vec3(1.), vec3(.24, .20, .36), s); }
// un champ de la plaine : tirage, sens des sillons, presence. Il s'efface vers ses bords : entre deux champs passe une bande de terre, jamais une coupure nette
float champDe(vec2 m, out float tir, out float sens, out vec2 dir) {
  vec2 z = mat2(.89, -.45, .45, .89) * m / 1.5; z += .16 * vec2(sin(z.y * 1.9 + 1.3) + .5 * sin(z.y * 4.3 + z.x), sin(z.x * 1.7 + .4) + .5 * sin(z.x * 3.9 - z.y));
  vec2 c = floor(z), f = z - c, e = min(f, 1. - f); tir = fract(sin(dot(c, vec2(12.99, 78.23))) * 4375.5); bool lg = tir > .5; sens = lg ? z.x : z.y; dir = lg ? vec2(.89, .45) : vec2(-.45, .89);
  float bord = min(e.x, e.y) + (texture2D(tBrosse, m * .30, 2.).g - .5) * .10; return step(.28, fract(tir * 7.3)) * smoothstep(.03, .15, bord); }
float sillons(float s) { vec2 w = fwidth(vMonde.xz); return .5 + .5 * sin(s * 34.) * (1. - smoothstep(.055, .11, max(w.x, w.y) / 1.5)); } // trop fins de loin : ils se fondent, sinon ils scintillent
vec4 lireEtat(float n, float ligne){ return texelFetch(tEtat, ivec2(int(n + .5), int(ligne + .5)), 0); }
// quatre terrains peints : chacun sa couleur dominante et son dessin. q : distance au bord, a la cote, montagne, foret
vec3 solPeint(float b, vec4 q) {
  vec3 p = texture2D(tBrosse, vMonde.xz * .115).rgb, p2 = texture2D(tBrosse, vMonde.zx * .043 + .37).rgb; float h = vMonde.y, t = p.r * .65 + p2.r * .35, k = p2.b; vec3 g;
  if (b < .5) { // plaine : ble dore, parcelles cultivees en sillons
    float n1, sens; vec2 dr; float la = champDe(vMonde.xz, n1, sens, dr), sil = sillons(sens);
    g = mix(vec3(.62, .40, .095), vec3(.80, .56, .16), t);
    vec3 champ = n1 < .3 ? vec3(.44, .44, .11) : n1 < .62 ? vec3(.86, .62, .20) : vec3(.50, .29, .11); g = mix(g, champ * mix(.74, 1.08, sil), .72 * la);
  } else if (b < 1.5) { g = mix(vec3(.050, .115, .060), vec3(.105, .195, .075), t); g = mix(g, vec3(.20, .27, .07), smoothstep(.56, .74, k) * .75); // foret : sous-bois sombre, mousse
  } else if (b < 2.5) { g = mix(vec3(.150, .135, .215), vec3(.40, .355, .43), smoothstep(.15, .85, t)); g = mix(g, vec3(.30, .30, .17), smoothstep(.62, .45, h) * .55); g = mix(g, vec3(.90, .87, .92), smoothstep(1.05, 1.28, h + (p.r - .5) * .55)); // montagne : roche violette, neige
  } else { g = mix(vec3(.060, .200, .150), vec3(.130, .340, .250), t); g = mix(g, vec3(.165, .235, .110), smoothstep(.62, .76, k) * .55);
    float fl = smoothstep(.55, .69, texture2D(tBrosse, vMonde.xz * .031 + .11, 2.5).b * .82 + p.r * .18) * smoothstep(.62, .72, q.g); g = mix(g, mix(vec3(.060, .230, .310), vec3(.25, .48, .60), smoothstep(.40, .75, texture2D(tBrosse, vMonde.xz * .06, 3.).g)), fl * .92); g = mix(g, vec3(.10, .20, .25), smoothstep(.20, .06, h) * smoothstep(.62, .75, q.g)); } // marais : tourbe, olive, mares sombres
  g *= .90 + .20 * p.g; return mix(vec3(.60, .47, .33), g, smoothstep(.51, .59, q.g + (p.r - .5) * .03)); // greve
}`;
// textures de la table, tirees des memes calculs que la peinture (table-roi/cuire_jeu.py). Relief : pente en rouge et vert, matiere en bleu (dorure, ou peinture sur la mer)
const chargees = new Map();
function texture(nom, couleur, seule) {
  const n = nom + (qualite === 'basse' && !seule ? '-bas' : ''); let t = chargees.get(n);
  if (!t) { t = new THREE.TextureLoader().load(new URL('../assets/table/' + n + '.webp', import.meta.url).href, () => { sale = true; }); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = qualite === 'basse' ? 4 : 16; chargees.set(n, t); }
  return t;
}
function reliefPlat(s, matiere) {
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); mapN.xy *= normalScale;')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + matiere);
}
const E_CADRE = 7.6, REF = 65.3;
function tableDeRoi(W, H) {
  const k = W / REF, E = E_CADRE * k, X0 = W / 2 + 1, Y0 = H / 2 + 1, haut = .75, bas = -2.6, LX = 82.5; // LX : longueur du grand cote dans la texture
  const pos = [], uv = [], idx = [];
  // un cote : le motif sculpte garde ses proportions, seul le bois uni s'etire. p(l, e) donne le point du monde, e = 0 au bord interieur
  const cote = (demi, demiRef, motif, u0, v0, p, envers) => {
    const xs = [-demi, -motif * k, motif * k, demi], us = [-demiRef, -motif, motif, demiRef].map(x => u0 + x / LX), prof = [[-.02, -.9, .995], [0, haut - .10, .99], [.10 * k, haut, .97], [E - .3 * k, haut, .04], [E - .08 * k, haut - .12, .012], [E, haut - .4, .001], [E, bas, .10]], n = pos.length / 3;
    prof.forEach(([e, y, v]) => xs.forEach((x, i) => { const q = p(x, e); pos.push(q[0], y, q[1]); uv.push(us[i], (v0 + v) / 3); }));
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < 3; i++) { const a = n + j * 4 + i; envers ? idx.push(a, a + 1, a + 5, a, a + 5, a + 4) : idx.push(a, a + 5, a + 1, a, a + 4, a + 5); }
  };
  cote(X0 + E, 41.25, 23.6, .5, 0, (x, e) => [x, Y0 + e]);
  cote(X0 + E, 41.25, 23.6, .5, 1, (x, e) => [x, -Y0 - e], true);
  cote(Y0, 16.75, 11, 16.775 / LX, 2, (x, e) => [-X0 - e, x]);
  cote(Y0, 16.75, 11, 1 - 16.775 / LX, 2, (x, e) => [X0 + e, -x]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const plat = g.toNonIndexed(); plat.computeVertexNormals();
  const bois = new THREE.MeshStandardMaterial({ map: texture('cadre', true), normalMap: texture('cadre-relief'), roughness: .5, side: THREE.DoubleSide }); bois.normalScale.set(1, 1);
  bois.onBeforeCompile = s => reliefPlat(s, 'float dore = texture2D(normalMap, vNormalMapUv).b; metalnessFactor = dore * .45; roughnessFactor = mix(.52, .30, dore);'); bois.customProgramCacheKey = () => 'cadre';
  const cadre = new THREE.Mesh(plat, bois); cadre.castShadow = cadre.receiveShadow = true; cadre.name = 'cadre';
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2).translate(0, -16, 0), new THREE.MeshStandardMaterial({ color: '#3a2c48', roughness: 1 })); sol.receiveShadow = true; sol.name = 'salle';
  return [cadre, sol];
}
// point d'accroche du decor autour de la table. FOF.decorTable({ THREE, qualite, table }) rend un objet, pose a la racine de la carte et jete avec elle ; il remplace le sol uni (« salle »).
// table, en unites du monde, centree en 0 : lx et lz = dimensions hors tout, haut et bas = dessus et dessous du cadre, sol = hauteur du plancher actuel
tableDeRoi.cotes = (W, H) => { const E = E_CADRE * W / REF; return { lx: W + 2 + 2 * E, lz: H + 2 + 2 * E, haut: .75, bas: -2.6, sol: -16, cadre: E }; };
function greffer(m, corps, relief, normale = '', apres = '', fonctions = '') {
  m.onBeforeCompile = s => {
    if (relief) reliefPlat(s, relief);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uTaille; varying vec2 vCarte; varying vec3 vMonde;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde = (modelMatrix * vec4(position, 1.)).xyz; vCarte = vec2(vMonde.x / uTaille.x + .5, .5 - vMonde.z / uTaille.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ENTETE() + LU.SOL_HAUTEUR).replace('void main() {', fonctions + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 lueur = vec3(0.);\n' + corps).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normale).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (relief ? normale : '') + apres + '\ntotalEmissiveRadiance += lueur;');
  };
  const uk = ultra() ? 'u' : ''; m.customProgramCacheKey = () => uk + corps + (relief || ''); // sinon three réutilise le même programme pour le sol et la mer
  return m;
}
// surbrillances communes : r = atteignable, g = choisi, b = capitale, a = survol
const SURBRILLANCE = `
  float puls = .5 + .5 * sin(uT * 4.2);
  float lisere = smoothstep(.34, .2, d) ;
  lueur += f.r * (vec3(.20, .19, .15) * (.35 + .65 * puls) + vec3(.75, .72, .6) * lisere * (.4 + .6 * puls));
  lueur += f.g * vec3(.95, .92, .82) * smoothstep(.26, .12, d);
  lueur += f.a * vec3(.055);`;
const SOL_MAT = `
  { vec2 mm = vMonde.xz; float la = smoothstep(.38, .62, texture2D(tBrosse, mm * .055 + .2, 2.).b); vec2 u1 = mm * .34, u2 = mat2(.77, .64, -.64, .77) * mm * .29 + .37; vec3 m1, m2, m; float k = b < .5 ? 6. : b < 1.5 ? 7. : b < 2.5 ? 8. : 10.;
    if (b > 1.5 && b < 2.5) { vec3 Nw = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz), w = pow(abs(Nw), vec3(4.)); w /= w.x + w.y + w.z; // roche : les strates suivent la paroi
      float raide = smoothstep(.25, .75, 1. - w.y), ne = smoothstep(.45, .72, dot(g, vec3(.33))); vec2 px = vec2(vMonde.z, -vMonde.y), pz = vec2(vMonde.x, -vMonde.y);
      vec3 rx = lireMat(px * .30, 8.), rz = lireMat(pz * .30, 8.), ry = lireMat(u1, 8.), n9 = mix(lireMat(u1, 9.), lireMat(u2, 9.), la) * w.y + lireMat(px * .34, 9.) * w.x + lireMat(pz * .34, 9.) * w.z;
      float gros = lireMat(px * .11 + .3, 8.).r * w.x + lireMat(pz * .11 + .6, 8.).r * w.z, t = rx.r * w.x + ry.r * w.y + rz.r * w.z; vec2 p = ry.gb * w.y + vec2(rz.g * w.z, rx.g * w.x);
      float perce = ne * raide * smoothstep(-.02, .12, gros + t * .7); ne *= 1. - perce; g = mix(g, vec3(.36, .29, .33), perce * .78); // la ou c'est raide, la neige ne tient pas
      m = mix(vec3(t, p * (1. + raide)), n9, ne); g = teinter(g, m.r + gros * raide * .6, mix(2.1 + .7 * raide, 1.5, ne)); }
    else { m1 = lireMat(u1, k); m2 = lireMat(u2, k); m2.gb = m2.gb * mat2(.77, .64, -.64, .77); m = mix(m1, m2, la);
      if (b < .5) { float n1, se; vec2 dir; float ch = champDe(mm, n1, se, dir); vec2 du = vec2(dot(mm, vec2(-dir.y, dir.x)), dot(mm, dir)); vec3 t1 = lireMat(du * .42, n1 > .62 ? 11. : 6.); t1.gb = vec2(-dir.y, dir.x) * t1.g + dir * t1.b; m = mix(m, t1, smoothstep(.3, .7, ch)); }
      g = teinter(g, m.r, 2.5); g = mix(g, g * (b < .5 ? vec3(.80, 1.04, .62) : b < 1.5 ? vec3(1.30, 1.10, .62) : vec3(1.25, 1.12, .72)), smoothstep(.02, .16, m.r) * .5 * (1. - la * .6)); } // quelques touches d'une autre teinte
    m *= smoothstep(.515, .56, q.g) * .7 + .3; gTon = mix(gTon, m.r, gPoids); gPoids = .5; lPente += m.gb * 1.5; }`;
const matSol = () => greffer(new THREE.MeshStandardMaterial({ roughness: .95, alphaToCoverage: true }), `
  vec4 c = texture2D(tId, vCarte) * 255.; vec4 q = lisse4(tD, vCarte); float d = q.r * 2.55;
  float n = floor(c.r + .5) - 1., n2 = -1., part = 0.; float b = c.b, b2 = c.b, melange = 0.;
  if (uFondu > .5) { // la classe la plus forte ici, puis la deuxieme : ecart nul = frontiere
    vec4 k = lisse4(tCl, vCarte), ids = texelFetch(tProche, ivec2(vCarte * vec2(textureSize(tProche, 0))), 0) * 255.; k *= step(.5, ids); int i1 = 0; for (int i = 1; i < 4; i++) if (k[i] > k[i1]) i1 = i; int i2 = i1 == 0 ? 1 : 0; for (int i = 0; i < 4; i++) if (i != i1 && k[i] > k[i2]) i2 = i;
    float u = (k[i1] - k[i2]) / max(k[i1] + k[i2], .001), ec = max(fwidth(k[0] - k[1]) + fwidth(k[2] - k[3]), .002);
    if (k[i1] > .002) { n = floor(ids[i1] + .5) - 1.; b = lireEtat(n, 2.).a; }
    if (k[i2] > .002) { n2 = floor(ids[i2] + .5) - 1.; b2 = lireEtat(n2, 2.).a; part = .5 - .5 * smoothstep(0., 1., u / ec);
      float pinceau = (texture2D(tBrosse, vMonde.xz * .17).r - .5) * 1.1 + (texture2D(tBrosse, vMonde.zx * .46).g - .5) * .5; // bord irregulier, comme deux couches posees au pinceau
      if (b2 != b) melange = 1. - smoothstep(-.30, .30, u + (i1 < i2 ? pinceau : -pinceau)); } }
  float cote = clamp((q.g - .499) / max(fwidth(q.g), 1e-5) + .5, 0., 1.); if (cote <= 0.) discard; // le bord vient de la carte de distance, adouci sur un point d'ecran
  diffuseColor.a = cote;
  vec2 lPente; vec3 g = terrain(b, q, lPente); if (melange > .004) { vec2 lP2; vec3 g2 = terrain(b2, q, lP2); g = mix(g, g2, melange); lPente = mix(lPente, lP2, melange); }
  { // pied des batiments : la terre tassee du terrain de la case, au bord irregulier, et l'ombre de contact
    vec3 bt = texture2D(tBatis, vCarte).rgb; if (bt.r + bt.g > .01) { vec3 w1 = texture2D(tBrosse, vMonde.xz * .31).rgb, w2 = texture2D(tBrosse, vMonde.zx * .83 + .2).rgb;
      vec3 te = b < .5 ? vec3(.47, .31, .13) : b < 1.5 ? vec3(.165, .135, .070) : b < 2.5 ? vec3(.25, .22, .29) : vec3(.105, .135, .085); float h1 = (w1.r - .5) * .75 + (w2.g - .5) * .55;
      g = mix(g, te * (.72 + .56 * mix(w1.g, w2.r, .5)), smoothstep(.34, .70, bt.r + h1) * .74); g *= mix(vec3(1.), vec3(.27, .24, .36), smoothstep(.06, .62, bt.g + h1 * .12) * .94); } }
  if (n > -.5) {
    vec4 e = lireEtat(n, 0.), f = lireEtat(n, 1.); if (n2 > -.5 && part > .001) { vec4 e2 = lireEtat(n2, 0.); e.rgb = mix(e.rgb, e2.rgb, e.a > 0. ? part * step(.001, e2.a) : 1.); e.a = mix(e.a, e2.a, part); f.rga = mix(f.rga, lireEtat(n2, 1.).rga, part); }
    d += gTon * .16; e.rgb *= 1. + gTon * 1.5;
    float larg = f.b > 1.5 ? .66 : f.b > .5 ? .48 : .38;
    float bande = smoothstep(larg, larg - .07, d) * e.a, eclat = 1. - uGris * (1. - f.r) * .9;
    g = mix(g, e.rgb, e.a * (f.b > 1.5 ? .34 : .20)); // la couleur du joueur reste sur le contour
    float bordure = e.a * smoothstep(larg + .11, larg + .04, d) * smoothstep(larg - .05, larg, d); g = mix(g, vec3(.030, .018, .050), bordure * .80); // lisere sombre : le jaune reste lisible sur le ble
    vec3 trait = e.rgb * 1.15; if (f.b > .5 && f.b < 1.5) { // capitale : le meme contour, strie de blanc en biais, comme peint a la main. De tres loin les stries se fondent au lieu de scintiller
      float s = (vMonde.x + vMonde.z) * .68 + sin(vMonde.x * 3.1 + vMonde.z * .9) * .045 + sin(vMonde.z * 4.7 - vMonde.x * 1.3) * .03 + sin((vMonde.x - vMonde.z) * 9.) * .008, l = max(fwidth(s) * 2., .012), x = abs(fract(s) - .5) * 2.; trait = mix(e.rgb * 1.25, vec3(1.22, 1.17, 1.06) * (1. + clamp(gTon, -.3, .3) * .35), mix(smoothstep(.76 - l, .76 + l, x), .24, smoothstep(.45, 1.1, l))); }
    g = mix(g, trait, bande * .92); totalEmissiveRadiance += (trait * bande * (f.b > .5 ? .17 : .24) + e.rgb * e.a * .035) * eclat; // un peu de clarte propre : la capitale se repere aussi du cote a l'ombre
    if (f.b > 1.5) { float ray = smoothstep(-.12, .12, sin((vMonde.x + vMonde.z) * 5.2)); g = mix(g, mix(e.rgb, vec3(.92, .80, .62), ray), smoothstep(.56, .50, d) * smoothstep(.16, .22, d)); g = mix(g, vec3(.90, .62, .16), smoothstep(.96, .88, d) * smoothstep(.72, .80, d)); } // capitale B : lisere raye, double d'or
    g = mix(g, vec3(dot(g, vec3(.30, .55, .15))) * vec3(.50, .48, .58), uGris * (1. - f.r) * .78); // déploiement : ce qui n'est pas possible s'efface
    g = mix(g, vec3(.05), smoothstep(.09, .03, d) * .8);
    ${SURBRILLANCE}
  }
  diffuseColor.rgb = g * ombrePions();`, '', LU.SOL_NORMALE, '', 'float gTon = 0., gPoids = 1.; vec3 terrain(float b, vec4 q, out vec2 lPente) { vec3 g = solPeint(b, q); lPente = vec2(0.);\n' + LU.SOL_COULEUR + (ultra() ? SOL_MAT : '') + '\nreturn g; }');
const matMer = () => greffer(new THREE.MeshStandardMaterial({ map: texture('mer', true), normalMap: texture('mer-relief'), roughness: .5 }), `
  vec4 c = texture2D(tId, vCarte) * 255.; vec4 q = lisse4(tD, vCarte); float d = q.r * 2.55; float large = (.502 - q.g) * 6.4;
  vec3 g = diffuseColor.rgb * vec3(1.18, 1.34, 1.42); // le couchant orange eteint le bleu : on compense
  if (c.r > .5 && q.g > .53) { // mare : eau sombre, reflet du soir, nenuphars
    vec3 p = texture2D(tBrosse, vMonde.xz * .22).rgb, p2 = texture2D(tBrosse, vMonde.zx * .9).rgb; g = mix(vec3(.060, .150, .185), vec3(.130, .260, .280), p.r); g = mix(g, vec3(.28, .50, .62), smoothstep(.45, .75, texture2D(tBrosse, vMonde.xz * .07, 3.).r) * .45); g = mix(g, vec3(.17, .26, .06), smoothstep(.80, .86, p2.r) * smoothstep(.45, .6, p.b));
  } else g *= mix(.62, 1., smoothstep(0., 1.1, large));
  float lOnde = 0., lEcume = 0.; vec2 lPenteE = vec2(0.); ${LU.EAU_COULEUR} // ombre de contact au pied des iles
  float n = floor(c.g + .5) - 1., n2 = -1., part = 0.;
  { vec4 k = lisse4(tClM, vCarte), ids = texelFetch(tProcheM, ivec2(vCarte * vec2(textureSize(tProcheM, 0))), 0) * 255.; k *= step(.5, ids); int i1 = 0; for (int i = 1; i < 4; i++) if (k[i] > k[i1]) i1 = i; int i2 = i1 == 0 ? 1 : 0; for (int i = 0; i < 4; i++) if (i != i1 && k[i] > k[i2]) i2 = i;
    float u = (k[i1] - k[i2]) / max(k[i1] + k[i2], .001), ec = max(fwidth(k[0] - k[1]) + fwidth(k[2] - k[3]), .002) / max(k[i1] + k[i2], .05);
    if (k[i1] > .004) n = floor(ids[i1] + .5) - 1.; if (k[i2] > .004) { n2 = floor(ids[i2] + .5) - 1.; part = .5 - .5 * smoothstep(0., 1., u / ec); }
    ivec2 tt = textureSize(tId, 0); vec2 pm = vCarte * vec2(tt) - .5, fm = fract(pm); ivec2 o = ivec2(floor(pm)), mx = tt - 1; // la teinte des mers, lue en douceur elle aussi
    c.a = 255. * mix(mix(texelFetch(tId, clamp(o, ivec2(0), mx), 0).a, texelFetch(tId, clamp(o + ivec2(1, 0), ivec2(0), mx), 0).a, fm.x), mix(texelFetch(tId, clamp(o + ivec2(0, 1), ivec2(0), mx), 0).a, texelFetch(tId, clamp(o + 1, ivec2(0), mx), 0).a, fm.x), fm.y); }
  if (n > -.5) {
    vec4 f = lireEtat(n, 3.); if (n2 > -.5 && part > .001) f = mix(f, lireEtat(n2, 3.), part);
g *= mix(vec3(1.), mix(mix(vec3(.92, .97, 1.05), vec3(.96, 1.13, 1.04), smoothstep(0., .333, c.a / 255.)), mix(vec3(.84, .87, .97), vec3(1.10, 1.13, 1.12), smoothstep(.667, 1., c.a / 255.)), smoothstep(.333, .667, c.a / 255.)), uLim); // chaque mer a son bleu
    g = mix(g, vec3(dot(g, vec3(.30, .55, .15))) * vec3(.50, .50, .62), uGris * .72);
    lueur += (f.a * .9 + f.r * .5) * (vec3(.0, .040, .065) + vec3(.34, .27, .15) * smoothstep(.55, .12, d)); // toute la mer s'eclaire
    ${SURBRILLANCE.replace('f.a * vec3(.055)', 'f.a * vec3(.012)')}
  }
  diffuseColor.rgb = g * ombrePions();`, 'float peint = texture2D(normalMap, vNormalMapUv).b; roughnessFactor = mix(.70, .40, peint);', LU.EAU_NORMALE, LU.EAU_REFLET);

/* ---------- petites géométries biseautées ---------- */
function biseau(l, h, p, b = .04) {
  const s = new THREE.Shape(), x = l / 2 - b, z = p / 2 - b; s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, b, 0);
}
const cyl = (r1, r2, h, n = 14) => new THREE.CylinderGeometry(r1, r2, h, n).translate(0, h / 2, 0);
const toit = (l, h, p) => { const s = new THREE.Shape(); s.moveTo(-p / 2, 0); s.lineTo(p / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: l - .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }).translate(0, 0, -(l - .04) / 2).rotateY(Math.PI / 2); };
function fusion(l) { return mergeGeometries(l.map(g => { const k = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(a)) k.deleteAttribute(a); return k; })); }

/* ---------- végétation : un kit de pièces par type de case ---------- */
// chaque sommet porte sa couleur : sombre en bas, claire en haut, comme une touche posée sur l'autre
function teinter(g, bas, haut, y0, y1) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(bas), b = new THREE.Color(haut), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const n = hach(Math.round(p.getX(i) * 90), Math.round(p.getZ(i) * 90), Math.round(p.getY(i) * 90)); q.lerpColors(a, b, lisse(y0, y1, p.getY(i)) * .85 + n * .15); q.toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
function unir(l) { return mergeGeometries(l.map(g => { // tout ce qui n'est pas une carte de feuillage lit le coin plein de la texture
  if (!g.userData.carte) { const n = g.attributes.position.count; g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(.03), 2)); } else if (!g.userData.decale) { g.userData.decale = true; const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, .09 + .91 * u.getX(k), .09 + .91 * u.getY(k)); } for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(a)) g.deleteAttribute(a); return g; })); }
// masse de feuillage : un coeur sombre et des touches de pinceau tout autour, éclairées comme une boule pour rester douces
function touffe(cx, cy, cz, rx, ry, n, taille, bas, haut, graine) {
  const A = new THREE.Color(bas), B = new THREE.Color(haut), l = [], o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = 1 - 1.72 * (i + .5) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + graine, d = new V3(Math.cos(a) * q, y, Math.sin(a) * q), t = taille * (.8 + .5 * hach(i, graine, 3));
    const g = new THREE.PlaneGeometry(t, t).toNonIndexed(); o.position.set(cx + d.x * rx * .74, cy + d.y * ry * .74, cz + d.z * rx * .74); o.lookAt(o.position.x + d.x, o.position.y + d.y * .8 + .45, o.position.z + d.z); o.rotateZ(hach(i, graine, 9) * 6.28); o.updateMatrix(); g.applyMatrix4(o.matrix);
    const p = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p.count * 3), v = new V3(); for (let k = 0; k < p.count; k++) { v.set((p.getX(k) - cx) / rx, (p.getY(k) - cy) / ry + .25, (p.getZ(k) - cz) / rx).normalize(); nn.setXYZ(k, v.x, v.y, v.z); c.lerpColors(A, B, borne(.5 + .5 * v.y * .9 + (hach(i, graine, 5) - .5) * .35, 0, 1)).toArray(col, k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.userData.carte = true; l.push(g);
  }
  const coeur = new THREE.IcosahedronGeometry(1, 0).scale(rx * .62, ry * .62, rx * .62).translate(cx, cy, cz); return [teinter(coeur, bas, bas, 0, 1), ...l];
}
function boule(r, n, graine, force = .28) { // masse de feuillage ou rocher : une sphère cabossée
  const g = new THREE.IcosahedronGeometry(r, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + force * (hach(Math.round(p.getX(i) / r * 50), Math.round(p.getY(i) / r * 50) + Math.round(p.getZ(i) / r * 50) * 131, graine) - .5) * 2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g;
}
function caillou(r, graine) { // bloc aux plans francs mais aux aretes adoucies
  const g = boule(r, 2, graine, .07), p = g.attributes.position, v = new V3(), pl = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + graine, y = 1 - 2 * (i + .5) / 9, q = Math.sqrt(1 - y * y); return [new V3(Math.cos(a) * q, y, Math.sin(a) * q), r * (.62 + .30 * hach(i, graine, 3))]; });
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of pl) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e * .93); } p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const n = g.attributes.normal, som = new Map(), cl = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 2000)).join(); for (let i = 0; i < p.count; i++) { const k = cl(i); if (!som.has(k)) som.set(k, new V3()); som.get(k).add(v.fromBufferAttribute(n, i)); }
  for (let i = 0; i < p.count; i++) { const s = som.get(cl(i)).clone().normalize(); n.setXYZ(i, s.x, s.y, s.z); } return g;
}
const brin = (h, r, x, z, pench, tour) => new THREE.ConeGeometry(r, h, 3, 1, true).translate(0, h / 2, 0).rotateZ(pench).rotateY(tour).translate(x, 0, z);
function kit() {
  const tronc = (h, r, c = '#3a2620') => teinter(cyl(r * .7, r, h, 5), c, '#6b4a3a', 0, h);
  // sapin : des couronnes de touches qui retombent, larges en bas, serrées en haut
  const sapin = (h, larg, n, bas, haut) => {
    const l = [tronc(h * .3, .05), teinter(new THREE.ConeGeometry(larg * .60, h * (.09 + .70 * (n - 1) / n), 6, 1, true).translate(0, h * (.215 + .35 * (n - 1) / n), 0), bas, bas, 0, 1)], o = new THREE.Object3D(), A = new THREE.Color(bas), B = new THREE.Color(haut), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const k = i / n, R = larg * (1.12 - k * .92), y = h * (.24 + .70 * k), m = Math.max(4, Math.round(8 - k * 4));
      for (let j = 0; j < m; j++) { const a = (j + .5 * (i % 2)) / m * 6.283 + i * .4, H = R * 1.25, g = new THREE.PlaneGeometry(R * 1.35, H).toNonIndexed(); o.position.set(Math.sin(a) * R * .52, y, Math.cos(a) * R * .52); o.rotation.set(-.92, a, 0, 'YXZ'); o.updateMatrix(); g.applyMatrix4(o.matrix);
        const p = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p.count * 3), v = new V3(); for (let q = 0; q < p.count; q++) { const d = Math.hypot(p.getX(q), p.getZ(q)); v.set(p.getX(q), .16 + larg * .5, p.getZ(q)).normalize(); nn.setXYZ(q, v.x, v.y, v.z); c.lerpColors(A, B, borne(.15 + .55 * d / R + .35 * k + (hach(i, j, 6) - .5) * .3, 0, 1)).toArray(col, q * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.userData.carte = true; l.push(g); } }
    return unir(l);
  };
  const feuillu = (h, r, bas, haut, g) => unir([tronc(h * .5, .055), ...touffe(0, h * .66, 0, r, r * .88, 15, r * 1.05, bas, haut, g), ...touffe(r * .62, h * .52, r * .2, r * .66, r * .58, 8, r * .85, bas, haut, g + 1), ...touffe(-r * .55, h * .50, -r * .25, r * .58, r * .52, 7, r * .8, bas, haut, g + 2)]);
  const roc = (r, g, sy) => unir([teinter(caillou(r, g).scale(1, sy, .85).translate(0, r * sy * .45, 0), '#4a4060', '#b3a4b4', 0, r * sy * 1.3)]);
  const branche = (x, y, z, l, inc, tour) => cyl(.010, .026, l, 4).rotateZ(inc).rotateY(tour).translate(x, y, z);
  return {
    // plaine
    ble: unir(Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = .035 * Math.sqrt(i) * 1.25, h = .24 + .07 * hach(i, 3, 1); return teinter(brin(h, .030, Math.cos(a) * r, Math.sin(a) * r, .12 * Math.sin(i * 5), a), '#b8842c', '#ffe08a', .02, .22); })),
    haie: unir([0, 1, 2, 3].flatMap(i => touffe(-.3 + i * .2, .10, .02 * Math.sin(i * 4), .13, .12, 6, .19, '#2e4a1e', '#8aa338', 40 + i))),
    meule: unir([teinter(cyl(.17, .20, .17, 9), '#9a6420', '#e8b04a', 0, .2), teinter(new THREE.ConeGeometry(.235, .26, 9).translate(0, .29, 0), '#b87a28', '#ffd873', .16, .42), teinter(cyl(.012, .012, .12, 4).translate(0, .38, 0), '#5a3a22', '#5a3a22', 0, 1)]),
    fleurs: unir(Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, r = .05 * Math.sqrt(i + .3) * 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r, y = .09 + .05 * hach(i, 1, 9); return [teinter(brin(y, .010, x, z, 0, 0), '#56702a', '#7f9a3a', 0, .1), teinter(new THREE.OctahedronGeometry(.026).translate(x, y, z), i % 3 ? '#e8303a' : '#fff0d8', i % 3 ? '#ff5a4a' : '#ffffff', 0, .2)]; }).flat()),
    pommier: feuillu(.62, .24, '#3f5c22', '#b3b544', 11),
    // foret
    sapinA: sapin(.98, .30, 4, '#0f2a24', '#4c7f45'), sapinB: sapin(1.32, .27, 5, '#0d2626', '#3f7550'), chene: feuillu(.86, .31, '#1c3a1e', '#6f9a3c', 21), hetre: feuillu(.72, .27, '#33441a', '#a89a38', 31),
    fourre: unir([...touffe(0, .07, 0, .13, .10, 7, .18, '#173220', '#527a36', 51), ...touffe(.13, .05, .05, .09, .07, 5, .14, '#173220', '#527a36', 52)]),
    // montagne
    rocA: roc(.21, 61, 1.25), rocB: roc(.16, 64, .8), eboulis: unir([0, 1, 2, 3, 4].map(i => roc(.055 + .03 * hach(i, 7, 7), 70 + i, .8).translate(Math.cos(i * 2.2) * .13, 0, Math.sin(i * 2.2) * .11))), pin: sapin(.70, .19, 3, '#14302c', '#527a55'),
    // marais
    roseaux: unir(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = .045 * Math.sqrt(i) * 1.2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .36 + .16 * hach(i, 5, 5); return i % 3 ? [teinter(brin(h, .018, x, z, .16 * Math.sin(i * 7), a), '#3e4a1e', '#a8a24c', 0, h)] : [teinter(cyl(.007, .008, h, 3).translate(x, 0, z), '#4a4a20', '#8a8440', 0, h), teinter(cyl(.022, .022, .11, 5).translate(x, h - .03, z), '#4a2618', '#7a4426', h - .03, h + .1)]; }).flat()),
    mort: unir([teinter(cyl(.024, .06, .52, 5).rotateZ(.10), '#2a2028', '#8a7a78', 0, .5), ...[[.0, .26, 0, .34, .85, .3], [-.02, .34, 0, .30, -.8, .9], [-.04, .46, 0, .28, .45, 2.2], [-.05, .48, 0, .26, -.5, 3.6], [-.03, .40, 0, .22, 1.1, 4.6]].map(q => teinter(branche(...q), '#3a2e34', '#a09088', .2, .8))]),
    saule: unir([tronc(.46, .07, '#2c2222'), ...touffe(0, .58, 0, .27, .17, 12, .27, '#2c3a22', '#93a35a', 81), ...Array.from({ length: 13 }, (_, i) => { const a = i * .4833, h = .36 + .14 * hach(i, 8, 8), g = new THREE.PlaneGeometry(.15, h).toNonIndexed().translate(0, -h / 2, 0).rotateX(-.10).rotateY(a).translate(Math.sin(a) * .25, .60, Math.cos(a) * .25), t = teinter(g, '#27341f', '#8a9a55', .1, .6), n = t.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, Math.sin(a) * .8, .6, Math.cos(a) * .8); t.userData.carte = true; return t; })])
  };
}
let KIT = null, KITU = null;
// Ultra : trois cartes croisees, peintes ; memes places et memes hauteurs que les plantes simples
function kitUltra() { if (KITU) return KITU; const carte = (l, h, a, x, z, cl) => { const g = new THREE.PlaneGeometry(l, h, 1, 3).toNonIndexed().translate(0, h / 2, 0).rotateX(-.10).rotateY(a).translate(x, 0, z), n = g.attributes.normal, k = g.attributes.position, c = new Float32Array(k.count * 3); for (let i = 0; i < n.count; i++) { n.setXYZ(i, -.35, .9, -.25); c.fill((.68 + .45 * borne(k.getY(i) / h, 0, 1)) * (cl || 1), i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  KITU = { ble: mergeGeometries([carte(.40, .36, .2, 0, .05), carte(.38, .33, 1.25, .04, -.03), carte(.38, .35, 2.3, -.05, -.02)]), fleurs: mergeGeometries([carte(.38, .30, .3, 0, .02, 1.5), carte(.36, .27, 1.9, .02, 0, 1.5)]), roseaux: mergeGeometries([carte(.36, .50, .4, 0, .03, 1.1), carte(.34, .46, 1.5, .03, -.02, 1.1), carte(.34, .48, 2.6, -.03, -.01, 1.1)]) }; for (const g of Object.values(KITU)) g.userData = { partage: true }; return KITU; }
const forme = k => ultra() && kitUltra()[k] || KIT[k], imageDe = k => ultra() ? matiereImage(['ble', 'fleurs', 'roseaux'].includes(k) ? k : 'feuille') : texture('feuille', true, true);
function matiereImage(n) { const c = 'm-' + n; let t = chargees.get(c); if (!t) { t = new THREE.TextureLoader().load(new URL('../assets/matieres/' + n + '.webp', import.meta.url).href, () => { sale = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; chargees.set(c, t); } return t; }
// le vent : le haut des tiges se couche, par rafales qui traversent la case. Rien ne bouge si les animations sont coupées ou en qualité légère
const SOUPLE = { ble: .20, roseaux: .16, saule: .09, fleurs: .12 };
function auVent(m, force, herbe) { // herbe : eclairee comme le sol quel que soit le tour de la touffe, sinon une touffe sur deux vire au gris
  m.onBeforeCompile = s => { s.uniforms.uVent = U.uVent; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = ' + (herbe ? 'normalize((viewMatrix * vec4(-.35, .9, -.25, 0.)).xyz)' : 'normalize(vNormal)') + '; vec3 nonPerturbedNormal = normal;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVent;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 pied = instanceMatrix[3].xyz; float raf = .5 + .5 * sin(uVent * .9 - pied.x * .55 - pied.z * .35), fr = sin(uVent * 3.1 + pied.x * 2.3 + pied.z * 1.7);
    transformed.xz += vec2(.8, .5) * ${force.toFixed(3)} * position.y * (raf * 1.5 + fr * .45);
    transformed += normal * ${(force < .05 && force > 0 ? .016 : 0).toFixed(3)} * (.4 + raf) * sin(uVent * 5.2 + position.x * 23. + position.y * 17. + pied.x * 3.) * smoothstep(.12, .5, position.y);`); }; m.customProgramCacheKey = () => 'vent' + force + (herbe ? 'h' : '');
}
let texBrume = null;
function nuee() {
  if (!texBrume) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 6 * Math.sqrt(i), X = 64 + Math.cos(a) * d * 1.2, Y = 64 + Math.sin(a) * d * .7, R = 26 - i * .5, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } texBrume = new THREE.CanvasTexture(c); }
  return texBrume;
}
function brume(st) { // nappes basses sur les marais
  nuee();
  const l = []; st.map.terr.forEach((t, n) => { if (t.biome !== 'Ma') return; const q = monde.places[n]; q.bat.forEach((b, i) => l.push([b.x + (hach(n, i, 2) - .5), b.z + (hach(n, i, 3) - .5) * .8, 2.5 + hach(n, i, 4) * 1.2, i])); });
  const m = new THREE.MeshBasicMaterial({ map: texBrume, color: '#d9c3cf', transparent: true, depthWrite: false, opacity: .30 }), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, .62).rotateX(-Math.PI / 2), m, Math.max(1, l.length)), o3 = new THREE.Object3D(); im.count = l.length; im.name = 'brume'; im.renderOrder = 2; im.frustumCulled = false;
  l.forEach((q, i) => { o3.position.set(q[0], .62 + q[3] * .12, q[1]); o3.rotation.y = capBase; o3.scale.set(q[2], 1, q[2]); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); });
  m.onBeforeCompile = s => { s.uniforms.uVent = U.uVent; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVent;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += .16 * sin(uVent * .22 + instanceMatrix[3].x * 1.7);'); }; m.customProgramCacheKey = () => 'brume';
  im.visible = effets.vie; monde.brume = im; monde.racine.add(im);
}
function semer(st) {
  const r = alea(monde.rs.seed * 7 + 3), m = monde, L = {}, HAUTS = ['sapinA', 'sapinB', 'chene', 'hetre', 'pin', 'pommier', 'mort', 'saule', 'rocA'], mettre = (k, o, s = 1) => { if (o.masque && HAUTS.includes(k)) { if (k[0] === 'm' || k[0] === 'r') return; k = 'fourre'; } (L[k] = L[k] || []).push({ ...o, s: o.s * s }); };
  const essais = Math.round(m.W * m.H * (qualite === 'basse' ? 9 : 15)), T = st.map.terr;
  for (let i = 0; i < essais; i++) {
    const x = (r() - .5) * m.W, z = (r() - .5) * m.H, t = lieuEn(x, z), a = r(), b = r(), rot = r() * 6.28; if (!t || t[0] !== 't') continue;
    const j = ((z + m.H / 2) / m.px | 0) * m.w + ((x + m.W / 2) / m.px | 0), y = hauteur(x, z, true), bord = m.dB[j] * m.px; if (y < .10 || bord < .36 || m.cote[j] < .3) continue;
    const loin = Math.min(...m.places[+t.slice(1)].tout.map(p => Math.hypot(x - p.x, z - p.z) / (p.r + .16))), bio = T[+t.slice(1)].biome; if (loin < 1) continue; const serre = m.places.some(q => q.bat.some(p => Math.hypot(x - p.x, z - p.z) < p.r + .48));
    const pn = m.places[+t.slice(1)].pion, dx = x - pn.x, dz = z - pn.z, vers = dx * Math.sin(capBase) + dz * Math.cos(capBase), cote = Math.abs(dx * Math.cos(capBase) - dz * Math.sin(capBase)), masque = vers > 0 && vers < 1.9 && cote < 1; // devant un pion, rien de haut : le portrait reste visible
    const o = { x, y, z, s: .78 + b * .5, r: rot, k: b, a, masque }, n = fbm(x * .5, z * .5, 71);
    if (bio === 'F') { if (a < .86) mettre(n > .5 ? (b < .5 ? 'sapinA' : 'sapinB') : b < .45 ? 'chene' : b < .62 ? 'hetre' : 'sapinA', o); else if (a > .92) mettre('fourre', o); }
    else if (bio === 'M') { if (a < .07 && y < 1.5) mettre('pin', o); else if (a > .90 && y < 2.2) { if (!serre) mettre(b < .5 ? 'rocA' : 'rocB', o); } else if (a > .80 && y < 1.6) mettre('eboulis', o); }
    else if (bio === 'Ma') { if (a < .80 && n > .36) mettre('roseaux', o, 1.3); else if (a > .975) mettre('mort', o, 1.15); else if (a > .945) mettre('saule', o, 1.1); }
    else { // la plaine : champs de ble par parcelles, haies au bord, meules, fleurs, un pommier isole
      const champ = fbm(x * .42, z * .42, 91); if (champ > .46 && a < .93) mettre('ble', o); else if (a > .985) mettre('pommier', o); else if (a > .966) { if (!serre) mettre('meule', o); } else if (a > .90 && bord < .9) mettre('haie', { ...o, r: rot > 3.14 ? .5 : 2.07 }); else if (a < .10) mettre('fleurs', o);
    }
  }
  const ECART = { ble: .115, haie: .5, meule: 1.1, fleurs: .5, pommier: 1.2, sapinA: .27, sapinB: .30, chene: .38, hetre: .38, fourre: .3, rocA: .45, rocB: .4, eboulis: .45, pin: .5, roseaux: .20, mort: 1.0, saule: 1.1 };
  // on garde un écart entre deux pièces ; les grandes sont placées d'abord et tiennent les petites à distance
  const pris = new Map(), libre = (o, d) => { const gx = Math.floor(o.x), gz = Math.floor(o.z); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const p of pris.get((gx + u) + ':' + (gz + v)) || []) if (Math.hypot(p.x - o.x, p.z - o.z) < (d + p.e) / 2) return false; const c = gx + ':' + gz; if (!pris.has(c)) pris.set(c, []); pris.get(c).push({ x: o.x, z: o.z, e: d }); return true; };
  if (!KIT) { KIT = kit(); for (const k of ['ble', 'roseaux', 'fleurs']) { const n = KIT[k].attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -.35, .9, -.25); } // herbes : eclairees comme le sol, sinon les brins fins virent au noir
    for (const g of Object.values(KIT)) g.userData = { partage: true }; }
  monde.arbres = []; const g = new THREE.Group(); g.name = 'vegetation'; monde.racine.add(g); monde.vege = g; const c = new THREE.Color(), o3 = new THREE.Object3D();
  for (const k of Object.keys(ECART).sort((a, b) => ECART[b] - ECART[a])) {
    const l = (L[k] || []).filter(o => libre(o, ECART[k] * o.s)); if (!l.length) continue; for (const o of l) monde.arbres.push({ x: o.x, z: o.z, s: o.s, t: +lieuEn(o.x, o.z).slice(1), ble: k === 'ble', gros: HAUTS.includes(k), bas: ['fourre', 'haie', 'rocB', 'meule', 'eboulis'].includes(k) });
    const im = new THREE.InstancedMesh(forme(k), new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true, map: imageDe(k), alphaTest: .42, alphaToCoverage: true, side: ['ble', 'roseaux'].includes(k) ? THREE.DoubleSide : k[0] === 'r' || k === 'eboulis' || k === 'mort' || k === 'meule' ? THREE.FrontSide : THREE.DoubleSide }), l.length); im.name = k; if (HAUTS.includes(k)) im.userData.grands = l; else im.userData.petits = l;
    if (['rocA', 'rocB', 'eboulis'].includes(k)) { im.material.dispose(); im.material = matRoche(); } else if (k === 'meule' && ultra()) peindrePion(im.material, 3, 2.4, 2.6); else auVent(im.material, SOUPLE[k] || (HAUTS.includes(k) && k !== 'rocA' && k !== 'mort' ? .040 : 0), ['ble', 'roseaux', 'fleurs'].includes(k));
    l.forEach((o, i) => { o3.position.set(o.x, (EMPRISE[k] ? piedSol(o.x, o.z, EMPRISE[k] * o.s, true) : o.y) - .03, o.z); o3.rotation.set((o.a - .5) * .08, o.r, (o.k - .5) * .1); o3.scale.set(o.s, o.s * (.82 + o.k * .42), o.s); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); im.setColorAt(i, c.setHSL(.09 + .05 * (o.k - .5), .35, .84 + .16 * o.a)); });
    im.castShadow = !['fleurs'].includes(k); im.receiveShadow = true; g.add(im);
  }
}

/* ---------- aménagements : une silhouette différente pour chacun ---------- */
const ORDRE = ['C', 'F', 'P', 'Ci', 'T', 'A', 'R']; // R : enceinte ajoutée autour d'un temple fortifié
function modeles() {
  const creneaux = (l, y, n) => { const o = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const k = -l / 2 + l * (i + .5) / n; o.push(biseau(l / n * .55, .1, .07, .012).translate(k, y, s * l / 2), biseau(.07, .1, l / n * .55, .012).translate(s * l / 2, y, k)); } return o; };
  const drap = (x, y, z, l = .34, h = .2) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(l, h * .12); s.lineTo(l * .72, h * .5); s.lineTo(l, h * .92); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false }).translate(x, y, z); };
  const mat = (x, z, y0, h) => cyl(.018, .022, h, 6).translate(x, y0, z);
  const tente = (x, z, s, r) => [new THREE.ConeGeometry(.3 * s, .42 * s, 8).translate(0, .21 * s, 0).rotateY(r).translate(x, 0, z)];
  const maison = (x, z, l, p, h, r) => [biseau(l, h, p, .02).rotateY(r).translate(x, 0, z), toit(l + .06, h * .75, p + .1).rotateY(r).translate(x, h - .01, z)];
  const M = {
    // campement : trois tentes et un étendard
    C: [[...tente(-.24, .06, 1, .2), ...tente(.27, .16, .82, .5), ...tente(.08, -.24, .9, .9), mat(-.02, .32, 0, .85), ...[0, 1, 2, 3, 4].map(i => new THREE.DodecahedronGeometry(.045).translate(.02 + Math.cos(i * 1.26) * .1, .03, .42 + Math.sin(i * 1.26) * .1))], [drap(0, .62, .32)]],
    // fort : donjon carré, enceinte et quatre tours
    F: [[biseau(.9, .3, .9, .03), ...creneaux(.86, .29, 5), biseau(.46, .9, .46, .03), ...creneaux(.46, .89, 3), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [cyl(.13, .15, .5, 12).translate(a * .42, 0, b * .42), cyl(.16, .14, .1, 12).translate(a * .42, .48, b * .42)]), mat(0, 0, .9, .5), biseau(.22, .2, .06, .02).translate(0, 0, .46)], [drap(0, 1.17, 0, .4, .22)]],
    // port : quai sur pilotis, grue et nef à voile
    P: [[biseau(.95, .07, .34, .015).translate(0, .16, -.24), ...[-.4, -.13, .13, .4].flatMap(x => [cyl(.028, .032, .2, 6).translate(x, 0, -.12), cyl(.028, .032, .2, 6).translate(x, 0, -.36)]), ...maison(-.3, -.27, .3, .24, .22, 0).map(g => g.translate(0, .22, 0)), mat(.3, -.28, .2, .6), biseau(.4, .035, .035, .008).rotateZ(.35).translate(.42, .72, -.28), coque().translate(.05, .02, .26), mat(.05, .26, .1, .72)], [voile().translate(.05, .34, .29)]],
    // cité : maisons serrées autour d'un beffroi
    Ci: [[...maison(-.3, .2, .34, .26, .26, .1), ...maison(.12, .3, .3, .24, .22, -.15), ...maison(.38, .02, .3, .24, .28, 1.5), ...maison(-.36, -.16, .3, .24, .3, 1.4), ...maison(.2, -.3, .36, .26, .26, .05), biseau(.22, .78, .22, .02).translate(-.04, 0, -.06), biseau(.28, .06, .28, .015).translate(-.04, .76, -.06)], [new THREE.ConeGeometry(.2, .36, 4).rotateY(Math.PI / 4).translate(-.04, .99, -.06)]],
    // temple : nef, clocher et flèche haute
    T: [[biseau(.42, .42, .8, .02).translate(.12, 0, .02), toit(.84, .3, .5).rotateY(Math.PI / 2).translate(.12, .41, .02), biseau(.84, .36, .26, .02).translate(.08, 0, -.12), toit(.88, .2, .32).translate(.08, .35, -.12), biseau(.28, .86, .28, .025).translate(-.24, 0, .26), cyl(.24, .24, .4, 10).translate(.12, 0, -.38)], [new THREE.ConeGeometry(.2, .72, 8).translate(-.24, 1.2, .26), biseau(.03, .2, .03, .005).translate(-.24, 1.52, .26), biseau(.12, .03, .03, .005).translate(-.24, 1.61, .26)]],
    // ambassade : logis à perron et deux grandes bannières
    R: [[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => { const a = i * Math.PI / 4 + .39; return [biseau(.5, .2, .09, .015).translate(0, 0, .66).rotateY(a), cyl(.075, .085, .3, 8).translate(0, 0, .7).rotateY(a + .39)]; }), [biseau(.24, .24, .03, .01).translate(.0, .16, .73)]],
    A: [[biseau(1, .1, .72, .02), biseau(.82, .44, .5, .025).translate(0, .1, -.05), toit(.9, .26, .6).translate(0, .53, -.05), ...[-.28, -.1, .1, .28].map(x => cyl(.035, .042, .42, 8).translate(x, .1, .27)), biseau(.72, .07, .16, .015).translate(0, .5, .27), toit(.2, .16, .74).rotateY(Math.PI / 2).translate(0, .56, .26), mat(-.46, .32, 0, 1.15), mat(.46, .32, 0, 1.15)], [biseau(.2, .52, .025, .006).translate(-.35, .56, .33), biseau(.2, .52, .025, .006).translate(.35, .56, .33)]]
  };
  function coque() { const s = new THREE.Shape(); s.moveTo(-.36, .15); s.quadraticCurveTo(-.3, 0, -.1, 0); s.lineTo(.12, 0); s.quadraticCurveTo(.32, .02, .4, .18); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .05, bevelSegments: 2 }).translate(0, 0, -.05); }
  function voile() { const g = new THREE.PlaneGeometry(.4, .38, 6, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .1 * (1 - (p.getX(i) / .2) ** 2) * (1 - (p.getY(i) / .24) ** 2)); g.computeVertexNormals(); return fusion([g.translate(0, .19, 0), g.clone().scale(1, 1, -1)]); }
  return ORDRE.map(k => M[k].map(fusion));
}
const MAXB = 200;
// batiments peints (batiments/*.py) : pierre peinte par sommet + tissu a la couleur du joueur
const MODELES = { C: 'campement', F: 'fort', P: 'port', Ci: 'cite', T: 'temple', A: 'ambassade' }, TAILLE = { C: .80, F: .9, P: .88, Ci: .88, T: .88, A: .88 }, charges = {};
function lireModele(b) {
  const e = new Uint32Array(b, 4, 1)[0], t = new Uint32Array(b, 8, e * 2); let o = 8 + e * 8; const out = [];
  for (let i = 0; i < e; i++) {
    const n = t[i * 2], m = t[i * 2 + 1], g = new THREE.BufferGeometry();
    const p = new Int16Array(b, o, n * 4), P = new Float32Array(n * 3); for (let k = 0; k < n; k++) for (let q = 0; q < 3; q++) P[k * 3 + q] = p[k * 4 + q] / 32767 * 1.7; o += n * 8;
    const mt = new Uint8Array(n); for (let k = 0; k < n; k++) mt[k] = p[k * 4 + 3]; g.setAttribute('aMat', new THREE.BufferAttribute(mt, 1)); const no = new THREE.InterleavedBuffer(new Int8Array(b, o, n * 4), 4); o += n * 4; const c = new Uint8Array(b, o, n * 4); o += n * 4;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(no, 3, 0, true)); g.setAttribute('aEtape', new THREE.InterleavedBufferAttribute(no, 1, 3, false)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, m), 1)); o += m * 2 + (m % 2 ? 2 : 0); g.userData = { partage: true }; out.push(g);
  } return out;
}
// petit chantier avant l'arrivee d'un batiment. aNe : temps ecoule, de 0 a 1. Etapes : 0 piquets, 1 tas, 2 echafaudage, 3 grue, 4 roue, 5 bloc leve
const NAITRE = `
  float et = floor(aEtape / 25. + .5), dep = et < .5 ? 0. : et < 1.5 ? .15 : et < 2.5 ? .30 : .44, av = clamp((aNe - dep) / .17, 0., 1.), so = 1. - pow(1. - av, 3.) + sin(av * 3.1416) * (1. - av) * .16;
  if (et > 3.5 && et < 4.5) { float an = aNe * 9., cy = .33, cz = -.06; vec2 q = transformed.yz - vec2(cy, cz); transformed.yz = vec2(cy, cz) + mat2(cos(an), -sin(an), sin(an), cos(an)) * q; }
  if (et > 4.5) transformed.y += .42 * smoothstep(.58, .96, aNe) * (1. - smoothstep(.75, 1.08, position.y));
  if (et > .5 && et < 1.5) transformed.y += (1. - so) * .45 * step(.001, av); else transformed.y *= so;
  transformed.y -= smoothstep(.90, 1., aNe) * 1.25; if (av <= 0. || aNe >= 1.) transformed *= 0.;`;
function matRoche() { // roche peinte : coups de pinceau, dessus poudre de neige
  const m = new THREE.MeshStandardMaterial({ roughness: .92, vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.tBrosse = U.tBrosse; s.uniforms.tMatieres = U.tMatieres; s.uniforms.uMat = U.uMat; const ul = ultra(); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position + instanceMatrix[3].xyz * .37; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBrosse; varying vec3 vLoc, vNl;' + (ul ? LIRE_MAT : '')).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 an = abs(vNl); vec2 ur = an.y > .7 ? vLoc.xz : an.x > an.z ? vLoc.zy : vLoc.xy; vec3 pr = texture2D(tBrosse, ur * .55, 1.5).rgb, ps = texture2D(tBrosse, ur.yx * .28 + .4, 1.).rgb;
      diffuseColor.rgb *= .55 + .85 * mix(pr.r, ps.r, .4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .83, .90), smoothstep(.62, .80, vNl.y + (pr.r - .5) * .5) * .8);` + (ul ? 'vec2 um = ur * 1.15; vec3 tr = lireMat(um, 8.); diffuseColor.rgb = teinter(diffuseColor.rgb, tr.r, 2.5);' : '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (ul ? '\nnormal = gonfler(normal, -vViewPosition, um, tr.gb * 1.6);' : '')); }; const cle = ultra() ? 'roche-u' : 'roche'; m.customProgramCacheKey = () => cle; return m;
}
// pions : bois peint a la couleur du joueur, veines et touches visibles
function peindrePion(m, k = 4, e = .9, f = 1.7) { if (!ultra()) return m; m.onBeforeCompile = s => { s.uniforms.tMatieres = U.tMatieres; s.uniforms.uMat = U.uMat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc, vNl;' + LIRE_MAT).replace('#include <color_fragment>', '#include <color_fragment>\nvec3 an = abs(vNl); vec2 um = (an.y > .7 ? vLoc.xz : an.x > an.z ? vLoc.zy : vLoc.xy) * ' + e.toFixed(2) + '; vec3 tr = lireMat(um, ' + k + '.); diffuseColor.rgb = teinter(diffuseColor.rgb, tr.r, ' + f.toFixed(2) + ');').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = gonfler(normal, -vViewPosition, um, tr.gb);'); }; m.customProgramCacheKey = () => 'pion-u' + k; return m; }
const naissant = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEtape, aNe;').replace('#include <project_vertex>', NAITRE + '\n#include <project_vertex>').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>'); };
const ombreNaissante = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = naissant; m.customProgramCacheKey = () => 'ombre-naissante'; return m; };
// chaque face recoit sa matiere dans son propre sens : rangs de pierre horizontaux, tuiles et chaume dans la pente
const MAT_BATI = `
      float mk = -1.; vec2 um = vec2(0.), mg = vec2(0.); { vec3 ng = normalize(cross(dFdx(vLoc), dFdy(vLoc))); if (dot(ng, vNl) < 0.) ng = -ng; vec3 tg = abs(ng.y) > .96 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), ng)), bg = cross(ng, tg); vec2 fa = vec2(dot(vLoc, tg), -dot(vLoc, bg));
        float id = floor(vMat + .5), e = 1.5, co = 1.; if (id == 1.) { mk = abs(ng.y) > .96 ? 1. : 0.; co = 1.25; } else if (id == 2.) { mk = 1.; e = 1.6; co = 2.6; } else if (id == 3. || id == 7.) { mk = 2.; e = 1.75; co = 1.7; } else if (id == 4.) { mk = 3.; e = 1.7; co = 2.3; } else if (id == 5.) { mk = 4.; e = 2.3; co = 1.5; } else if (id == 6.) { mk = 5.; e = 1.3; co = 2.; }
        um = fa * e + vec2(floor(ng.x * 3.) * .37, 0.); if (mk > -.5) { vec3 t = texture(tMatieres, vec3(um, mk), -.7).rgb - .502; t *= uMat; float loin = smoothstep(.0035, .014, length(fwidth(um))); cs = teinter(cs, t.r * (1. + .5 * loin) + loin * .75 * lireMat(um * .31 + .17, mk).r, co); // de loin, des touches trois fois plus larges prennent le relais
         mg = t.gb * (mk == 0. ? 1.5 : 1.3); } }`;
function matPierre() { // meme matiere pour tous les batiments : couleurs du sommet, coups de pinceau, fenetres allumees
  const m = new THREE.MeshStandardMaterial({ roughness: .86, vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.tBrosse = U.tBrosse; s.uniforms.tMatieres = U.tMatieres; s.uniforms.uMat = U.uMat; const ul = ultra();
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc, vNl;' + (ul ? 'attribute float aMat; flat varying float vMat;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position; vNl = normal;' + (ul ? 'vMat = aMat;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBrosse; varying vec3 vLoc, vNl;' + (ul ? 'flat varying float vMat;' + LIRE_MAT : '')).replace('#include <color_fragment>', `
      vec3 cs = pow(vColor.rgb, vec3(2.2)); vec3 an = abs(vNl); vec2 uvb = an.y > .7 ? vLoc.xz : an.x > an.z ? vLoc.zy : vLoc.xy;
      vec3 pb = texture2D(tBrosse, uvb * 1.1).rgb, pc = texture2D(tBrosse, uvb.yx * .5 + .3).rgb; float feu = 1. - vColor.a;
      cs *= .72 + .56 * mix(pb.r, pc.r, .4); cs = mix(cs, cs * vec3(1.14, .98, .84), pc.b * .6); ${ul ? MAT_BATI : ''} diffuseColor.rgb = cs; vec3 rebond = cs * vec3(.40, .27, .25) * (.55 + .45 * smoothstep(0., .9, vLoc.y)); // lumiere renvoyee par la table : la face tournee vers le joueur reste lisible`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (ul ? '\nif (mk > -.5) normal = gonfler(normal, -vViewPosition, um, mg);' : '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += feu * vec3(1.5, .72, .22) + rebond * (1. - feu);'); };
  const cle = ultra() ? 'pierre-u' : 'pierre'; m.customProgramCacheKey = () => cle; return m;
}
function matTissu() {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uVent = U.uVent; s.uniforms.tBrosse = U.tBrosse; s.uniforms.tMatieres = U.tMatieres; s.uniforms.uMat = U.uMat; const ul = ultra();
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVent; varying vec3 vLoc;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vLoc = position; float lib = position.y > .8 ? position.x : max(0., .33 - position.y) * .5; transformed.z += lib * .22 * sin(uVent * 4.2 - position.x * 13. + position.y * 6. + instanceMatrix[3].x);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBrosse; varying vec3 vLoc;' + (ul ? LIRE_MAT : '')).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .78 + .5 * texture2D(tBrosse, vLoc.xy * 1.6).r;' + (ul ? 'diffuseColor.rgb = teinter(diffuseColor.rgb, lireMat(vec2(vLoc.x, -vLoc.y) * 2.1, 5.).r, 2.4);' : '')); };
  const cle = ultra() ? 'tissu-u' : 'tissu'; m.customProgramCacheKey = () => cle; return m;
}
function poserModele(k) { const l = monde && monde.bat && monde.bat[ORDRE.indexOf(k)], g = charges[k]; if (!l || !g || !g.length) return; l.forEach((im, q) => { im.geometry = g[q]; im.material = q ? matTissu() : matPierre(); im.userData.taille = TAILLE[k]; }); coupes = ''; }
function batir() {
  const mp = new THREE.MeshStandardMaterial({ color: '#b9b5ab', roughness: .9 }), mc = new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide });
  monde.bat = modeles().map((g, i) => g.map((geo, k) => { const im = new THREE.InstancedMesh(geo, k ? mc : mp, MAXB); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.name = ORDRE[i] + k; if (k) im.setColorAt(0, new THREE.Color()); monde.racine.add(im); return im; }));
  for (const k in MODELES) if (charges[k]) poserModele(k);
  if (!preparer3D) { preparer3D = true; setTimeout(async () => { await chargerChantier(); if (qualite !== 'basse') for (const k in MODELES) await chargerModele(k); }, 2500); } // Ultra prepare tout, un fichier a la fois, une fois la carte affichee ; Normal attend qu'on construise
}
let preparer3D = false;
function chargerModele(k) { if (!MODELES[k] || charges[k]) return; charges[k] = []; // tant que le modele n'est pas la, la forme simple le remplace
  return fetch(new URL('../assets/batiments/' + MODELES[k] + '.bin', import.meta.url)).then(q => { if (!q.ok) throw 0; return q.arrayBuffer(); }).then(b => { charges[k] = lireModele(b); poserModele(k); if (etat && derniereVue) maj(etat, derniereVue, couleurDe); sale = true; }).catch(() => { delete charges[k]; });
}

// un nouveau batiment monte du sol dans un nuage de poussiere ; un batiment detruit laisse le meme nuage
let connus = null; const DUREE = 1.1, CHANTIER = 2.4, COURT = 1.3, MAXC = 12, chantiers = new Map(), CACHE = new THREE.Matrix4().makeScale(0, 0, 0); let geoChantier = null; // chantiers : clef du batiment -> temps ecoule et place
let chantierVoulu = false; const chargerChantier = () => { if (chantierVoulu) return Promise.resolve(); chantierVoulu = true; return fetch(new URL('../assets/batiments/chantier.bin', import.meta.url)).then(q => { if (!q.ok) throw 0; return q.arrayBuffer(); }).then(b => { geoChantier = lireModele(b)[0]; }).catch(() => {}); };
function outilChantier() { if (monde.chantier) return monde.chantier; const g = geoChantier.clone(); g.setAttribute('aNe', new THREE.InstancedBufferAttribute(new Float32Array(MAXC), 1)); const m = matPierre(), av = m.onBeforeCompile; m.onBeforeCompile = s => { av(s); naissant(s); }; m.customProgramCacheKey = () => 'chantier'; const im = new THREE.InstancedMesh(g, m, MAXC); im.name = 'chantier'; im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.customDepthMaterial = ombreNaissante(); monde.racine.add(im); return monde.chantier = im; }
function ecrireChantiers() { if (!chantiers.size && !monde.chantier) return; const im = outilChantier(); let i = 0; for (const c of chantiers.values()) { monde.bat[c.k].forEach(b => { b.setMatrixAt(c.j, CACHE); b.instanceMatrix.needsUpdate = true; }); im.setMatrixAt(i, c.sol); im.geometry.attributes.aNe.array[i++] = Math.min(.999, c.t / c.duree); } im.count = i; im.instanceMatrix.needsUpdate = im.geometry.attributes.aNe.needsUpdate = true; }
function avancerChantiers(dt) { if (!chantiers.size) return false; for (const [cle, c] of chantiers) { const a = c.t / c.duree; c.t += dt; const b = c.t / c.duree; for (const [s, r] of [[.17, .65], [.46, .7]]) if (a < s && b >= s) poussiere(c.x, c.y, c.z, r); if (!a && FOF.son) c.taire = FOF.son(c.duree < 2 ? 'chantier-court' : 'chantier-' + (MODELES[ORDRE[c.k]] || 'fort'), c.duree < 2 ? .10 : .165); if (b >= (FOF.sonPionAuClic ? .9 : 1) && !c.leve) { c.leve = true; if (c.saute && c.taire) c.taire(); if (FOF.son) FOF.son('arrivee', c.duree < 2 ? .10 : .165, undefined, 0, coteDe(c.x, c.y, c.z)); if (FOF.sonBatiment && c.duree >= 2) FOF.sonBatiment(ORDRE[c.k]); poussiere(c.x, c.y, c.z, .85); } if (b >= 1) { chantiers.delete(cle); monter(c); } } ecrireChantiers(); return true; }
function monter(c) { etendards(); monde.bat[c.k].forEach(b => { b.setMatrixAt(c.j, c.m); b.instanceMatrix.needsUpdate = true; }); surgir(monde.bat[c.k], c.j, c.m); tweens[tweens.length - 1].surgir = true; }
function sauterChantiers() { for (const c of chantiers.values()) if (c.t && c.t < c.duree * .9) { c.t = c.duree * .9; c.saute = true; } } // un clic passe directement a l'arrivee du batiment
function poussiere(x, y, z, r) {
  const g = new THREE.Group(), l = []; for (let i = 0; i < 16; i++) { const a = i * .3927, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: nuee(), color: i % 3 ? '#d8bfa4' : '#a98f86', transparent: true, depthWrite: false, opacity: 0, rotation: a * 2 })); l.push([m, Math.cos(a), Math.sin(a), .7 + .6 * hach(i, 4, 1), hach(i, 9, 2)]); g.add(m); }
  monde.racine.add(g); tween(g, 1.7, u => { const e = 1 - (1 - u) ** 3; for (const [m, c, q, v, h] of l) { m.position.set(x + c * r * (.55 + e * .75 * v), y + .10 + e * .5 * h, z + q * r * (.55 + e * .75 * v)); m.scale.setScalar(r * (.7 + e * 1.3 * v)); m.material.opacity = 1.6 * Math.min(1, u * 9) * (1 - u) ** 1.6; } if (u >= 1) { g.removeFromParent(); l.forEach(q => q[0].material.dispose()); } });
}
function surgir(ims, j, m) { // m : place finale. Le batiment sort de terre, depasse un peu sa taille, puis se tasse
  const p = new V3(), q = new THREE.Quaternion(), e = new V3(), t = new THREE.Matrix4(), p2 = new V3(), e2 = new V3(); m.decompose(p, q, e);
  tween({}, DUREE, u => { const k = borne(u * 1.15, 0, 1) - 1, y = 1 + 2.1 * k * k * k + 1.1 * k * k; p2.copy(p); p2.y -= (1 - borne(u * 2, 0, 1)) * .12; p2.x += Math.sin(u * 60) * .012 * (1 - u); e2.set(e.x * (.86 + .14 * Math.min(1, u * 2)), e.y * Math.max(.02, y), e.z * (.86 + .14 * Math.min(1, u * 2))); t.compose(p2, q, e2); ims.forEach(im => { if (j < im.count) { im.setMatrixAt(j, t); im.instanceMatrix.needsUpdate = true; } }); });
}

/* ---------- jetons ---------- */
const images = new Map(), pions = new Map(), ombreJeton = new Map();
function image(src) { let i = images.get(src); if (!i) { i = new Image(); i.onload = () => { i.pret = true; pions.forEach(p => { if (p.src === src) p.sig = ''; }); if (etat) jetons(); }; i.src = src; images.set(src, i); } return i; }
const G = {};
function geosJeton() {
  if (G.socle) return; const prof = [[0, 0], [.6, 0], [.64, .04], [.64, .12], [.58, .17], [0, .17]].map(a => new THREE.Vector2(...a));
  G.socle = new THREE.LatheGeometry(prof, 32);
  G.rond = new THREE.CylinderGeometry(.8, .8, .1, 40).rotateX(Math.PI / 2); G.carre = biseau(1.36, .1, 1.36, .03).rotateX(Math.PI / 2).translate(0, 0, -.05); G.face = new THREE.PlaneGeometry(2, 2);
  const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10; pts.push([-.4 + .8 * a, i % 2 ? .1 : .34 + (i === 5 ? 0 : 0)]); }
  const s = new THREE.Shape(); s.moveTo(-.36, 0); s.lineTo(-.42, .34); s.lineTo(-.2, .16); s.lineTo(0, .42); s.lineTo(.2, .16); s.lineTo(.42, .34); s.lineTo(.36, 0); s.closePath();
  G.couronne = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }).translate(0, 0, -.05);
  G.halo = new THREE.RingGeometry(.72, .9, 40).rotateX(-Math.PI / 2);
  for (const g of Object.values(G)) g.userData = { partage: true };
}
function pastille(c, x, y, r, fond, txt, encre = '#fff') { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fond; c.fill(); c.lineWidth = 4; c.strokeStyle = '#17120e'; c.stroke(); if (txt !== '') { c.fillStyle = encre; c.font = '800 ' + Math.round(r * 1.35) + 'px "Alegreya Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + r * .08); } }
// la puissance : un petit écu parchemin, qui ne ressemble à la couleur d'aucun joueur
function ecuForce(c, x, y, n) { c.beginPath(); c.moveTo(x - 32, y - 34); c.lineTo(x + 32, y - 34); c.lineTo(x + 32, y + 4); c.quadraticCurveTo(x + 30, y + 26, x, y + 40); c.quadraticCurveTo(x - 30, y + 26, x - 32, y + 4); c.closePath(); c.fillStyle = '#ffe9d2'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#17102b'; c.stroke(); c.fillStyle = '#17102b'; c.font = '600 46px Grenze, "Alegreya Sans", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y - 1); }
/* ---------- contour des pions ---------- FOF.contourPion : '' (trait uni), 'metal' (bronze et email, choisi le 31/12/2026) */
if (FOF.contourPion === undefined) FOF.contourPion = 'metal';
const contour = () => FOF.contourPion;
function cadre(rond, r1, r2, ep, bis) { // anneau ou cadre biseaute, face vers la camera
  const s = new THREE.Shape(), h = new THREE.Path(), carre = (q, r, k) => { q.moveTo(-r + k, -r); q.lineTo(r - k, -r); q.quadraticCurveTo(r, -r, r, -r + k); q.lineTo(r, r - k); q.quadraticCurveTo(r, r, r - k, r); q.lineTo(-r + k, r); q.quadraticCurveTo(-r, r, -r, r - k); q.lineTo(-r, -r + k); q.quadraticCurveTo(-r, -r, -r + k, -r); };
  if (rond) { s.absarc(0, 0, r1 - bis, 0, Math.PI * 2); h.absarc(0, 0, r2 + bis, 0, Math.PI * 2, true); } else { carre(s, (r1 - bis) * .86, .14); carre(h, (r2 + bis) * .86, .09); } s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: ep - 2 * bis, bevelEnabled: true, bevelSize: bis, bevelThickness: bis, bevelSegments: 2, curveSegments: rond ? 28 : 4 }).translate(0, 0, bis); g.userData = { partage: true };
  const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), v = .86 + .14 * Math.sin(a * 5 + 1.3) * Math.sin(a * 11) + .05 * Math.sin(a * 37); c[i * 3] = v; c[i * 3 + 1] = v * (.985 + .015 * Math.sin(a * 3)); c[i * 3 + 2] = v; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; // patine : jamais une teinte unique
}
const CT = { mats: {} };
// NUANCIER : une image de 128 x 512 dessinee par le jeu (rien a telecharger). Une bande = une couleur, de l'ombre a gauche a la lumiere a droite : violet profond, couleur, puis ton chaud. Ajouter une bande suffit pour une nouvelle couleur de joueur
const NU = { l: new Map(), n: 32, t: null, cv: null, copies: [] };
function bande(hex) { if (!NU.cv) { NU.cv = document.createElement('canvas'); NU.cv.width = 128; NU.cv.height = 16 * NU.n; NU.t = new THREE.CanvasTexture(NU.cv); NU.t.colorSpace = THREE.SRGBColorSpace; NU.t.generateMipmaps = false; NU.t.minFilter = THREE.LinearFilter; }
  if (NU.l.has(hex)) return NU.l.get(hex); const k = NU.l.size % NU.n, x = NU.cv.getContext('2d'), c = new THREE.Color(hex), h = {}; NU.l.set(hex, k); c.getHSL(h, THREE.SRGBColorSpace);
  const ton = (dh, s, l) => new THREE.Color().setHSL((h.h + dh + 1) % 1, borne(h.s * s, 0, 1), borne(l, 0, 1), THREE.SRGBColorSpace), versV = borne(((.76 - h.h + 1.5) % 1) - .5, -.07, .07), versJ = borne(((.11 - h.h + 1.5) % 1) - .5, -.045, .045);
  const A = [[0, ton(versV, .85, h.l * .26)], [.30, ton(versV * .5, 1, h.l * .58)], [.58, c], [.82, ton(versJ * .6, 1.02, h.l + (1 - h.l) * .20)], [1, ton(versJ, .95, h.l + (1 - h.l) * .52)]];
  for (let y = 0; y < 16; y++) for (let i = 0; i < 128; i++) { const u = borne(i / 127 + (hach(y >> 2, k, 3) - .5) * .04, 0, 1); let j = 0; while (j < 3 && u > A[j + 1][0]) j++; const q = (u - A[j][0]) / (A[j + 1][0] - A[j][0]), m = A[j][1].clone().lerp(A[j + 1][1], borne(q, 0, 1)); x.fillStyle = '#' + m.getHexString(); x.fillRect(i, k * 16 + y, 1, 1); } // chaque ligne decalee : le degrade garde des traits de pinceau
  NU.t.needsUpdate = true; NU.copies.forEach(t => { t.needsUpdate = true; }); return k; }
function nuancer(m, hex, lueur) { const k = bande(hex), t = NU.t.clone(); t.offset.y = 1 - (k + 1) / NU.n; t.needsUpdate = true; NU.copies.push(t); m.color.set('#ffffff'); m.map = m.emissiveMap = t; m.emissive.set('#ffffff'); m.emissiveIntensity = lueur; return m; }
function nuUV(g, anneau) { if (g.userData.nu) return g; g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, n = g.attributes.normal, h = b.max.y - b.min.y || 1, l = Math.max(b.max.x - b.min.x, .001), uv = new Float32Array(p.count * 2); // lumiere venue du haut a gauche, comme le soleil de la carte
  for (let i = 0; i < p.count; i++) { const y = (p.getY(i) - b.min.y) / h, x = (p.getX(i) - b.min.x) / l, a = Math.atan2(p.getY(i), p.getX(i)) + Math.atan2(p.getZ(i), p.getX(i)); if (anneau) { const X = p.getX(i), Y = p.getY(i), r = Math.hypot(X, Y) || 1; uv[i * 2] = borne(.55 + .45 * (Y * .84 - X * .54) / r + (r > .78 ? .05 : -.07), .03, .97); } else uv[i * 2] = borne(.40 + .26 * y + .12 * (1 - x) + .12 * n.getY(i) - .08 * n.getX(i), .02, .98); uv[i * 2 + 1] = .5 / NU.n; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.userData.nu = true; return g; }
const NUE = { or: ['#b98a3c', .24], clou: ['#e0b863', .30], orC: ['#e3ab45', .42], lisC: ['#ffd277', .40] };
const matCT = (cle, o) => CT.mats[cle] || (CT.mats[cle] = (m => NUE[cle] ? nuancer(m, ...NUE[cle]) : o.nu ? nuancer(m, o.nu, .58) : m)(peindrePion(new THREE.MeshStandardMaterial({ vertexColors: true, ...(({ nu, ...q }) => q)(o) }), 1, 1.3, 1.1)));
function souder(l) { // plusieurs petites pieces de meme matiere en une seule : un seul envoi a la carte graphique
  const P = [], N = [], I = []; for (const [g, x = 0, y = 0, z = 0, ry = 0] of l) { const o = P.length / 3, q = g.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (const i of q.index.array) I.push(i + o); q.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData = { partage: true }; return g;
}
function couronneOr() { // un vrai cercle ouvert : bandeau, huit fleurons, perles au bout
  if (CT.cour) return CT.cour; const N = 96, P = [], C = [], I = [], F = 8, R0 = .47, haut = a => { const u = (a / (Math.PI * 2) * F) % 1, d = Math.abs(u - .5) * 2, grand = Math.floor(a / (Math.PI * 2) * F) % 2 ? .82 : 1; return .17 + .31 * grand * Math.pow(1 - d, 1.25) + .05 * (d > .82 ? (d - .82) / .18 : 0); };
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, h = haut(a % (Math.PI * 2)), v = .88 + .12 * Math.sin(a * 9) * Math.sin(a * 4 + 1); for (const [r, y, k] of [[R0, 0, .8], [R0 + h * .26, h, 1.12], [R0 - .045 + h * .26, h, 1], [R0 - .045, 0, .5]]) { P.push(Math.sin(a) * r, y, Math.cos(a) * r); C.push(k * v, k * v, k * v); } if (i < N) for (let q = 0; q < 3; q++) { const o = i * 4 + q; I.push(o, o + 4, o + 1, o + 1, o + 4, o + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  g.userData = { partage: true }; const perle = new THREE.SphereGeometry(.05, 10, 8), gemme = new THREE.SphereGeometry(.066, 10, 8).scale(1, 1, .6), L = [[new THREE.TorusGeometry(R0 + .005, .04, 8, 48).rotateX(Math.PI / 2)], [new THREE.TorusGeometry(R0 + .045, .024, 6, 48).rotateX(Math.PI / 2), 0, .165]], M = [];
  for (let i = 0; i < F; i++) { const a = (i + .5) / F * Math.PI * 2, h = haut(a), R = R0 + h * .26 - .02, b = R0 + .03; L.push([perle, Math.sin(a) * R, h + .03, Math.cos(a) * R]); M.push([gemme, Math.sin(a) * b, .1, Math.cos(a) * b, a]); }
  return CT.cour = { g, lis: souder(L), gem: souder(M) };
}
function couronner(p, col) {
  const T = p.tyran;
  const K = couronneOr(), or = T ? matCT('orT', { color: '#1d1020', roughness: .4, metalness: .5, emissive: '#3a0610', emissiveIntensity: .6, side: THREE.DoubleSide }) : matCT('orC', { color: '#e3ab45', roughness: .32, metalness: .3, emissive: '#6b3d0c', emissiveIntensity: .85, side: THREE.DoubleSide }), lis = T ? matCT('lisT', { color: '#e02234', roughness: .3, emissive: '#e02234', emissiveIntensity: .8, vertexColors: false }) : matCT('lisC', { color: '#ffd277', roughness: .3, metalness: .25, emissive: '#7a4a12', emissiveIntensity: .8, vertexColors: false }), gem = T ? matCT('gT', { color: '#ff3a48', roughness: .12, emissive: '#e02234', emissiveIntensity: 1.1, vertexColors: false }) : matCT('g' + col, { color: col, roughness: .12, emissive: col, emissiveIntensity: .7, vertexColors: false });
  const g = new THREE.Group(); for (const [geo, m] of [[K.g, or], [K.lis, lis], [K.gem, gem]]) { const q = new THREE.Mesh(nuUV(geo), m); q.castShadow = true; g.add(q); }
  g.position.set(0, .9, 0); g.rotation.x = .06; g.scale.setScalar(T ? 1.28 : 1.04); return g;
}
function contourner(p, col) { // monte ou remonte le contour d'un pion, et ceux des unites empilees derriere lui
  const m = contour(), k = m + col + (p.autres || '') + (p.tyran ? 'T' : ''); if (p.ct === k) return; p.ct = k; if (p.gct) p.gct.removeFromParent(); p.gct = null; if (p.vieille) p.vieille.visible = !m; if (!m) return;
  const or = matCT('or', { color: '#b98a3c', roughness: .42, metalness: .3, emissive: '#3d230a', emissiveIntensity: .8 }), em = matCT('e' + col, { nu: col, color: col, roughness: .28, emissive: col, emissiveIntensity: .62 }), cl = matCT('clou', { color: '#e0b863', roughness: .35, metalness: .3, emissive: '#4a2c0c', vertexColors: false }), clou = new THREE.SphereGeometry(.036, 8, 5);
  const medaillon = (rond, dos) => { const g = new THREE.Group(), n = rond ? 'R' : 'C', pose = (geo, mat, an) => { const q = new THREE.Mesh(nuUV(geo, an), mat); q.castShadow = true; g.add(q); return q; };
    const b = pose(CT['a' + n] || (CT['a' + n] = cadre(rond, .93, .865, .2, .024)), or); pose(CT['b' + n] || (CT['b' + n] = cadre(rond, .875, .685, .15, .012)), em, true);
    if (dos) { pose(rond ? G.rond : G.carre, matCT('fond', { color: '#2b1c30', roughness: .8, vertexColors: false })); return g; }
    p.bord = b; pose(CT['c' + n] || (CT['c' + n] = cadre(rond, .695, .65, .18, .016)), or);
    pose(CT['k' + n] || (CT['k' + n] = souder(Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * Math.PI / 4, r = rond ? .78 : .671 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [clou, Math.cos(a) * r, Math.sin(a) * r, .15]; }))), cl); return g; };
  const g = p.gct = medaillon(p.rond); (p.autres || '').split('').forEach((n, i) => { const q = medaillon(n === 'R', true), e = 1 - .07 * (i + 1); q.position.set(.3 * (i + 1), -.03 * (i + 1), -.24 * (i + 1)); q.scale.setScalar(e); g.add(q); }); if (p.chef) g.add(couronner(p, col));
  p.tete.add(g);
  if (!p.cv2) { p.cv2 = document.createElement('canvas'); p.cv2.width = p.cv2.height = 256; p.tex2 = new THREE.CanvasTexture(p.cv2); p.tex2.colorSpace = THREE.SRGBColorSpace; p.tex2.anisotropy = 4; p.face2 = new THREE.Mesh(G.face, new THREE.MeshBasicMaterial({ map: p.tex2, transparent: true, alphaTest: .02 })); p.face2.position.z = .25; p.face2.renderOrder = 4; p.tete.add(p.face2);
    p.contact = new THREE.Mesh(CT.sol || (CT.sol = Object.assign(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), { userData: { partage: true } })), new THREE.MeshBasicMaterial({ map: nuee(), color: '#120a1c', transparent: true, depthWrite: false, opacity: .75 })); p.contact.position.y = .025; p.g.add(p.contact); }
}
FOF.changerContour = m => { FOF.contourPion = m; pions.forEach(p => { p.sig = ''; }); if (etat) { jetons(); sale = true; } };
function dessinerFace(p) {
  if (contour()) return dessinerFace2(p);
  const c = p.cv.getContext('2d'), S = 256; c.clearRect(0, 0, S, S); c.save();
  const rond = p.rond, R = rond ? 94 : 80; c.beginPath(); if (rond) c.arc(128, 128, R, 0, 7); else c.roundRect(128 - R, 128 - R, 2 * R, 2 * R, 18); c.fillStyle = '#4a4640'; c.fill(); c.clip();
  const im = p.src && image(p.src); if (im && im.pret) { const q = p.cadre, e = q ? 2 * R / q[2] : Math.max(2 * R / im.width, 2 * R / im.height), w = im.width * e, h = im.height * e; c.drawImage(im, 128 - (q ? q[0] * e : w / 2), 128 - (q ? q[1] * e : h / 2), w, h); }
  c.restore(); c.lineWidth = p.choisi ? 15 : 11; c.strokeStyle = p.choisi ? '#fff' : p.col; c.beginPath(); if (rond) c.arc(128, 128, R, 0, 7); else c.roundRect(128 - R, 128 - R, 2 * R, 2 * R, 18); c.stroke();
  if (p.force > 0) { if (FOF.reglesTel) { c.save(); c.translate(62, 66); c.scale(1.55, 1.55); c.translate(-50, -52); ecuForce(c, 50, 52, p.force); c.restore(); } else ecuForce(c, 50, 52, p.force); } // reglesTel : pose par le module telephone, chiffres plus gros
  if (p.nb > 1) pastille(c, 206, 202, 29, '#1c1712', p.nb, '#f1d488');
  if (p.mob !== null) pastille(c, 50, 202, FOF.reglesTel ? 40 : 27, '#17102b', p.mob, '#ffe9d2');
  p.tex.needsUpdate = true;
}
function dessinerFace2(p) { // l'image d'un cote, les chiffres de l'autre, par-dessus le contour en relief
  const c = p.cv.getContext('2d'), S = 256, R = p.rond ? 87 : 76; c.clearRect(0, 0, S, S); c.save(); c.beginPath(); if (p.rond) c.arc(128, 128, R, 0, 7); else c.roundRect(128 - R, 128 - R, 2 * R, 2 * R, 12); c.fillStyle = '#4a4640'; c.fill(); c.clip();
  const im = p.src && image(p.src); if (im && im.pret) { const q = p.cadre, e = q ? 2 * R / q[2] : Math.max(2 * R / im.width, 2 * R / im.height), w = im.width * e, h = im.height * e; c.drawImage(im, 128 - (q ? q[0] * e : w / 2), 128 - (q ? q[1] * e : h / 2), w, h); }
  c.lineWidth = 16; c.strokeStyle = 'rgba(18,8,24,.35)'; c.beginPath(); if (p.rond) c.arc(128, 128, R, 0, 7); else c.rect(128 - R, 128 - R, 2 * R, 2 * R); c.stroke(); c.restore(); p.tex.needsUpdate = true; // le contour fait une ombre sur l'image
  const d = p.cv2.getContext('2d'); d.clearRect(0, 0, S, S); const g = FOF.reglesTel;
  if (p.force > 0) { // plusieurs unites : la force totale, dans un ecu plus grand, avec deux ecus a la couleur du joueur derriere lui
    const pl = p.nb > 1, e = (g ? 1.5 : 1.08) * (pl ? 1.14 : 1), x = g ? 62 : pl ? 56 : 48, y = g ? 66 : pl ? 58 : 50; d.save(); d.translate(x, y); d.scale(e, e); d.shadowColor = 'rgba(12,4,18,.6)'; d.shadowBlur = 8; d.shadowOffsetY = 3;
    if (pl) for (const k of p.nb > 2 ? [2, 1] : [1]) ecu(d, k * 9, -k * 6, p.col); ecuForce(d, 0, 0, p.force); d.shadowColor = 'transparent'; lisere(d, 0, 0, 1); d.restore(); }
  if (p.nb > 1) { d.save(); d.translate(202, 204); d.beginPath(); d.roundRect(-40, -27, 80, 54, 27); d.fillStyle = '#17102b'; d.fill(); d.lineWidth = 5; d.strokeStyle = '#d9a648'; d.stroke(); d.fillStyle = '#ffe9d2'; d.font = '600 44px Grenze, serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText('×' + p.nb, 0, 1); d.restore(); }
  if (p.mob !== null) pastille(d, 48, 204, g ? 40 : 27, '#17102b', p.mob, '#ffe9d2'); p.tex2.needsUpdate = true;
  p.gct.traverse(o => { if (o === p.bord) o.material = p.choisi ? matCT('choisi', { color: '#fff6e4', emissive: '#ffe9c4', emissiveIntensity: .75, roughness: .4 }) : p.bordM || (p.bordM = o.material); });
}
function ecu(c, x, y, col) { c.beginPath(); c.moveTo(x - 32, y - 34); c.lineTo(x + 32, y - 34); c.lineTo(x + 32, y + 4); c.quadraticCurveTo(x + 30, y + 26, x, y + 40); c.quadraticCurveTo(x - 30, y + 26, x - 32, y + 4); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = '#17102b'; c.stroke(); }
function lisere(c, x, y, e) { c.save(); c.translate(x, y); c.scale(e, e); c.beginPath(); c.moveTo(-28, -30); c.lineTo(28, -30); c.lineTo(28, 3); c.quadraticCurveTo(26, 23, 0, 35); c.quadraticCurveTo(-26, 23, -28, 3); c.closePath(); c.lineWidth = 3.5; c.strokeStyle = '#b98a3c'; c.stroke(); c.restore(); }
function groupes(st) { // un jeton par joueur et par case, comme dans l'ancien plateau
  const par = {}; const mettre = (loc, it) => ((par[loc] = par[loc] || {})[it.owner] = par[loc][it.owner] || []).push(it);
  st.players.forEach(q => { if (q.alive && q.lpos) mettre(q.lpos, { leader: true, owner: q.id }); }); st.units.forEach(u => mettre(u.pos, u));
  const out = {};
  for (const loc in par) {
    const bi = loc[0] === 't' ? FOF.BIOMES.indexOf(st.map.terr[+loc.slice(1)].biome) : -1;
    const val = it => it.leader ? st.players[it.owner].mod : !FOF.isElite(it.key) ? 0 : bi >= 0 ? FOF.unitDef(it.key).pow[bi] : Math.max(...FOF.unitDef(it.key).pow);
    out[loc] = Object.keys(par[loc]).map(o => { const list = par[loc][o]; let pw = 0, rep = null, best = -1; list.forEach(it => { const v = val(it); pw += v; const s = it.leader ? 1e3 : v + (FOF.isElite(it.key) ? .5 : 0); if (s > best) { best = s; rep = it; } }); return { owner: +o, list, rep, pw }; }).sort((a, b) => (b.owner === st.cur) - (a.owner === st.cur) || a.owner - b.owner);
  }
  return out;
}
/* ---------- ombre des pions ---------- une ombre peinte, douce, collee au pied et etiree dans le sens du soleil. La vraie ombre d'un medaillon mince et penche faisait une dalle grise detachee du pion */
// dessinee dans la peinture du sol et de la mer (fonction ombrePions) : elle ne peut ni flotter, ni etre coupee par le relief
function ombrerPions() {
  const L = Math.hypot(soleil.position.x, soleil.position.z) || 1, dx = -soleil.position.x / L, dz = -soleil.position.z / L; let k = 0; U.oDir.value.set(dx, dz);
  if (effets.ombreDouce && effets.ombres && effets.pions) pions.forEach(p => { if (k >= MAXO || !p.g.visible) return; const o = p.g.position, saut = Math.max(0, o.y - hauteur(o.x, o.z)); // le pion saute : l'ombre s'eloigne et palit
    U.oP.value[k++].set(o.x + dx * saut * .9, o.z + dz * saut * .9, Math.max(.001, p.g.scale.x), (p.autres ? p.autres.length : 0) + .99 * (1 - .55 * Math.min(1, saut / 1.6))); });
  U.oN.value = k;
}
let choix = null, vientDeBouger = false;
function jetons() {
  geosJeton(); const st = etat, vus = new Set(), gr = FOF.groupesPions = groupes(st), rs = monde.rs, V = derniereVue, moi = V.moi === undefined ? st.cur : V.moi, pj = st.players[st.cur], mil = st.phase === 'military' && !st.pending.length && !st.winner;
  const peut = o => o.leader ? !(pj.lConq || pj.lFought || !(pj.lMovesLeft > 0)) : !(o.fought || o.pacif || !(o.movesLeft > 0));
  vientDeBouger = false;
  for (const loc in gr) {
    const a = monde.ancres[loc]; if (!a) continue; const n = gr[loc].length, mer = loc[0] === 's' && FOF.placeMer, base = mer ? a : monde.places[+loc.slice(1)] ? monde.places[+loc.slice(1)].pion : a;
    // à terre : assez écartés pour ne pas se toucher si la case le permet, sinon serrés et rangés l'un devant l'autre
    let E = Math.min(1.75, 4.6 / n); if (!mer && n > 1) for (const e of [2.5, 2.3, 2.1]) if (gr[loc].every((g, i) => { const q = deca(base, (i - (n - 1) / 2) * e, 0); return lieuEn(q.x, q.z) === loc; })) { E = e; break; }
    const cote = !mer && repere === 'A' && loc[0] === 't' && st.players.some(q => q.alive && q.capital === +loc.slice(1)) ? ecartRoyal(+loc.slice(1), n, E) : 0;
    gr[loc].forEach((g, i) => {
      const it = g.rep, cle = (it.leader ? 'L' : it.uid) + '|' + g.owner, col = couleurDe(g.owner), mien = g.owner === st.cur; vus.add(cle);
      let p = pions.get(cle); const neuf = !p;
      if (neuf) {
        p = { g: new THREE.Group(), tete: new THREE.Group(), cv: document.createElement('canvas'), h: 0 }; p.cv.width = p.cv.height = 256; p.tex = new THREE.CanvasTexture(p.cv); p.tex.colorSpace = THREE.SRGBColorSpace; p.tex.anisotropy = 4;
        p.mat = peindrePion(new THREE.MeshStandardMaterial({ color: col, roughness: .6 })); p.socles = [];
        p.rond = it.leader || FOF.isElite(it.key); const dos = new THREE.Mesh(p.rond ? G.rond : G.carre, p.mat); dos.castShadow = true;
        const face = new THREE.Mesh(G.face, new THREE.MeshBasicMaterial({ map: p.tex, transparent: true, alphaTest: .02 })); face.position.z = .07; face.renderOrder = 3; p.tete.add(dos, face);
        if (it.leader) { const c = new THREE.Mesh(G.couronne, new THREE.MeshStandardMaterial({ color: '#e8b440', roughness: .4, metalness: .25, emissive: '#7a4a10', emissiveIntensity: .7 })); c.position.y = .8; c.castShadow = true; p.vieille = c; p.tete.add(c); p.tete.scale.setScalar(1.12); }
        p.halo = new THREE.Mesh(G.halo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false })); p.halo.position.y = .05; p.g.add(p.tete, p.halo); scene.add(p.g); pions.set(cle, p);
      }
      const nMob = mien && mil ? g.list.filter(peut).length : 0, seul = g.list.length === 1;
      Object.assign(p, { loc, owner: g.owner, chef: !!it.leader, tyran: !!(it.leader && st.players[g.owner].tyran), col, nb: g.list.length, autres: g.list.filter(o => o !== it).slice(0, 2).map(o => o.leader || FOF.isElite(o.key) ? 'R' : 'C').join(''), force: g.pw, piece: seul ? (it.leader ? 'L' : it.uid) : 'G', src: it.leader ? FOF.heroRond(st.players[g.owner].leader) : FOF.unitArt(it.key), cadre: it.leader ? null : FOF.CADRE[it.key], mob: nMob ? (seul ? (it.leader ? pj.lMovesLeft : it.movesLeft) : nMob) : null, choisi: !!(mien && choix !== null && g.list.some(o => choix === (o.leader ? 'L' : o.uid))) });
      const sig = [p.nb, p.autres, p.force, p.mob, p.choisi, p.src, col, p.tyran].join(); if (sig !== p.sig) { p.sig = sig; const av = p.ct; contourner(p, col); if (av !== p.ct) { p.bordM = null; if (p.face2) p.face2.visible = p.contact.visible = !!contour(); } dessinerFace(p); }
      const etages = contour() ? Math.min(3, p.nb) : p.nb; while (p.socles.length < etages) { const s = new THREE.Mesh(G.socle, p.mat); s.castShadow = s.receiveShadow = true; s.position.y = p.socles.length * .16; p.g.add(s); p.socles.push(s); }
      while (p.socles.length > etages) p.g.remove(p.socles.pop());
      p.hTete = p.tete.position.y = etages * .16 + (p.chef ? .92 : .82); p.halo.visible = p.choisi; p.moi = g.owner === moi; p.agit = !!(V.agit && p.moi && g.list.some(o => FOF.peutAgir && FOF.peutAgir(st, st.players[moi], o.leader ? 'L' : o))); luire(p);
      const e = mer ? 1 : Math.min(1, E / 1.6), pm = mer && FOF.placeMer(st, loc, g, 2.75 / monde.ech), dc = pm ? { x: a.x + (pm.x - rs.anchor[loc].x) * monde.ech, z: a.z + (pm.y - rs.anchor[loc].y) * monde.ech } : deca(base, cote + (i - (n - 1) / 2) * E, 0), but = new V3(dc.x, 0, dc.z); but.y = hauteur(but.x, but.z);
      p.ech = e; p.pop = p.pop || 1;
      if (neuf) { p.g.position.copy(but); if (anime() && !premier) tween(p, .42, t => { p.pop = Math.max(.01, (1 + .25 * Math.sin(t * Math.PI)) * Math.min(1, t * 2)); }); }
      else if (!p.but || p.but.distanceTo(but) > .01) {
        const de = p.g.position.clone(), L = de.distanceTo(but); if (L > .6) vientDeBouger = true;
        const dur = borne(.35 + L * .055, .35, .95); if (L > .6 && FOF.sonPion) FOF.sonPion(anime() ? dur : 0, coteDe(but.x, but.y, but.z)); if (anime()) tween(p, dur, t => { const u = t * t * (3 - 2 * t); p.g.position.lerpVectors(de, but, u); const s = hauteur(p.g.position.x, p.g.position.z); p.g.position.y = Math.max(s, de.y + (but.y - de.y) * u) + Math.sin(Math.PI * u) * Math.min(1.8, L * .22); }); else p.g.position.copy(but);
      }
      p.but = but;
    });
  }
  pions.forEach((p, k) => { if (!vus.has(k)) { scene.remove(p.g); p.tex.dispose(); if (p.tex2) p.tex2.dispose(); p.mat.dispose(); for (let i = tweens.length; i--;) if (tweens[i].o === p) tweens.splice(i, 1); pions.delete(k); } });
  pions.forEach(p => { p.g.traverse(o => { if (o.isMesh && o.castShadow === effets.ombreDouce && (o.castShadow || o.userData.ombre)) { o.userData.ombre = true; o.castShadow = !effets.ombreDouce; } }); if (p.contact) p.contact.visible = !effets.ombreDouce && !!contour(); });
  // la place de chacun : à quelle distance est son plus proche voisin de case
  const lp = [...pions.values()]; lp.forEach(p => { p.voisin = 1e9; lp.forEach(q => { if (q !== p && q.loc === p.loc) p.voisin = Math.min(p.voisin, Math.hypot(q.but.x - p.but.x, q.but.z - p.but.z)); }); });
  premier = false; ombres();
}
// lueur des pions qui peuvent encore agir : un halo blanc très doux derrière le médaillon, qui respire au même rythme que dans la liste
let tLueur = null, gLueur = null, devant = null, respT = 0;
function luire(p) {
  if (!p.agit) { if (p.lu) p.lu.visible = false; return; }
  if (!tLueur) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 34, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.28, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); tLueur = new THREE.CanvasTexture(c); gLueur = new THREE.PlaneGeometry(2.9, 2.9); gLueur.userData = { partage: true }; }
  if (!p.lu) { p.lu = new THREE.Mesh(gLueur, new THREE.MeshBasicMaterial({ map: tLueur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3, fog: false })); p.lu.position.z = -.06; p.lu.renderOrder = 2; p.tete.add(p.lu); }
  p.lu.visible = true;
}
const souffleLueur = () => anime() ? .30 - .20 * Math.cos(performance.now() / 2800 * Math.PI * 2) : .36;
let premier = true;
function tween(o, d, f) { for (let i = tweens.length; i--;) if (tweens[i].o === o) tweens.splice(i, 1); tweens.push({ o, d, f, t: 0 }); f(0); sale = true; }

/* ---------- mise à jour d'après l'état ---------- */
const cLin = new THREE.Color(), o3 = new THREE.Object3D();
let derniereVue = {};
// devant un batiment, les grands arbres sont coupes court : il reste lisible. Ils repoussent s'il disparait
let coupes = '', coupesDe = null;
const DEMI = 1.45, pas1 = 56; // l'empreinte d'un modele : une petite image, dessinee une fois
function empreinte(k) { const g = charges[k] && charges[k][0]; if (!g) return null; if (g.userData.pied) return g.userData.pied;
  const c = n => { const a = document.createElement('canvas'); a.width = a.height = Math.round(2 * DEMI * pas1); return a.getContext('2d'); }, net = c(), L = net.canvas.width, p = g.attributes.position, I = g.index, e = (k === 'C' ? 1.55 : 1.4) * TAILLE[k], n = I ? I.count : p.count, X = i => (p.getX(i) * e + DEMI) * pas1, Z = i => (p.getZ(i) * e + DEMI) * pas1;
  net.fillStyle = net.strokeStyle = '#0f0'; net.lineWidth = 2; net.beginPath(); for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; if (Math.min(p.getY(a), p.getY(b), p.getY(d)) * e > .12) continue; net.moveTo(X(a), Z(a)); net.lineTo(X(b), Z(b)); net.lineTo(X(d), Z(d)); net.closePath(); } net.fill(); net.stroke();
  const flouter = s => { const a = c(); a.shadowColor = '#0f0'; a.shadowBlur = s * 2 * pas1; a.shadowOffsetX = L * 2; a.drawImage(net.canvas, -L * 2, 0); return a.canvas; };
  return g.userData.pied = [[flouter(.05), .80, .02], [flouter(.17), .75, .10]]; }
const lieuMat = (t, dc) => { const po = dc.port; if (po) { const a = Math.cos(po.rot) * po.ech, b = Math.sin(po.rot) * po.ech, x = po.x + .2 * a - .74 * b, z = po.z - .2 * b - .74 * a; if (lieuEn(x, z) === 't' + t && hauteur(x, z) > .1) return [x, z]; } const e0 = monde.places[t].ech, c = Math.cos(capBase), s = Math.sin(capBase), ou = e => [dc.x + (-.66 * c + .52 * s) * e0 * e, dc.z + (.66 * s + .52 * c) * e0 * e], loin = ou(1.24); return lieuEn(...loin) === 't' + t && hauteur(...loin) > .08 ? loin : ou(1); }; // ou se plante l'etendard d'un batiment
// le sol autour des batiments : terre tassee et ombre (peintes dans tBatis, lues par le terrain), petit chemin vers le pion, touffes et cailloux du terrain au pied des murs
const PIED = { P: [['fleurs', .85], ['ble', .62], ['haie', .42]], F: [['fourre', .62], ['fleurs', .5], ['fourre', .45]], M: [['eboulis', .75], ['rocB', .48], ['eboulis', .55]], Ma: [['roseaux', .55], ['fourre', .5], ['roseaux', .42]] };
function pieds(st) {
  const x = monde.pied, W = x.canvas.width, H = x.canvas.height, k = W / monde.W, c = Math.cos(capBase), s = Math.sin(capBase), L = {};
  x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  const rond = (X, Z, r, coul, f, dur) => { const px = (X + monde.W / 2) * k, pz = (Z + monde.H / 2) * k, g = x.createRadialGradient(px, pz, r * k * dur, px, pz, r * k); g.addColorStop(0, `rgba(${coul},${f})`); g.addColorStop(1, `rgba(${coul},0)`); x.fillStyle = g; x.fillRect(px - r * k, pz - r * k, 2 * r * k, 2 * r * k); };
  st.map.terr.forEach(t => t.blds.forEach((b, i) => { const q = lieuBat(t.id, i, b), R = .80 * q.ech, pn = monde.places[t.id].pion, port = !!q.port;
    rond(q.x, q.z, R * 1.28, '255,0,0', port ? .55 : .85, .30); if (!port) rond(q.x, q.z, R * 1.02, '0,255,0', .35, .62); else rond(q.x, q.z, R * .85, '0,255,0', .5, .5);
    { const e = empreinte(b.t), a = port ? q.port.rot : capBase + (hach(t.id, i, 5) - .5) * .5, X = port ? q.port.x : q.x, Z = port ? q.port.z : q.z, ca = Math.cos(a) * q.ech * k / pas1, sa = Math.sin(a) * q.ech * k / pas1, D = DEMI * pas1; // dans le sens de la lumiere : le soleil vient de -x, -z
      if (e) for (const [im, f, dec] of e) { x.globalAlpha = f; x.setTransform(ca, -sa, sa, ca, (X + dec * .8 + monde.W / 2) * k, (Z + dec * .6 + monde.H / 2) * k); x.drawImage(im, -D, -D); } x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
      const [mx, mz] = lieuMat(t.id, q); rond(mx + .02, mz + .015, .15, '0,255,0', .9, .2);
      if (qualite !== 'basse') for (const im of monde.vege.children) { const l = im.userData.grands || im.userData.petits, r = (EMPRISE[im.name] || 0) * (im.userData.grands ? 3.4 : 1.5); if (l && r && im.name !== 'fleurs') for (const o of l) if (Math.hypot(o.x - q.x, o.z - q.z) < 1.9) rond(o.x + .03, o.z + .02, r * o.s, '0,255,0', .6, .25); } }
    const dx = pn.x - q.x, dz = pn.z - q.z, d = Math.hypot(dx, dz), co = (hach(t.id, i, 21) - .5) * .5; for (let u = R * .8; u < d - .45; u += .11) { const v = (u - R * .8) / Math.max(.1, d - R * .8), e = Math.sin(v * 3.14) * co; rond(q.x + dx / d * u - dz / d * e, q.z + dz / d * u + dx / d * e, .17, '255,0,0', .30 * (1 - .5 * v), 0); } // petit chemin
    for (let j = 0; j < 13; j++) { const a = (j + hach(t.id * 3 + i, j, 5) * .8) / 13 * 6.283, av = Math.sin(a) * s + Math.cos(a) * c, rr = R * ((b.t === 'Ci' ? 1.04 : .86) + .22 * hach(t.id + i, j, 7)) * (port ? 1.12 : 1); if (av > .55 && Math.abs(Math.sin(a) * c - Math.cos(a) * s) < .45) continue; // l'entree reste degagee
      const X = q.x + Math.sin(a) * rr, Z = q.z + Math.cos(a) * rr; if (lieuEn(X, Z) !== 't' + t.id || hauteur(X, Z, true) < .12 || Math.hypot(X - pn.x, Z - pn.z) < .62) continue;
      const [n, e] = PIED[t.biome][j % 3]; if (n !== 'fleurs' && n !== 'ble' && n !== 'roseaux') rond(X + .02, Z + .015, (EMPRISE[n] || .1) * e * 1.4, '0,255,0', .6, .25); (L[n] = L[n] || []).push([X, Z, e * (.75 + .5 * hach(i, j, 9)) * (.7 + .3 * q.ech), hach(j, t.id, 3) * 6.28, hach(j, i, 2)]); } }));
  // rien ne pousse a travers le quai d'un port
  const quais = st.map.terr.flatMap(t => t.blds.map((b, i) => lieuBat(t.id, i, b)).filter(q => q.port)), mq = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const im of monde.vege.children) { const l = im.userData.petits; if (!l) continue; const caches = im.userData.caches || (im.userData.caches = new Map()); let chg = false;
    l.forEach((o, i) => { const c = quais.some(q => Math.hypot(o.x - q.x, o.z - q.z) < .78 * q.ech); if (c === caches.has(i)) return; chg = true; if (c) { im.getMatrixAt(i, mq); caches.set(i, mq.clone()); im.setMatrixAt(i, zero); } else { im.setMatrixAt(i, caches.get(i)); caches.delete(i); } }); if (chg) im.instanceMatrix.needsUpdate = true; }
  U.tBatis.value.needsUpdate = true; if (monde.touffes) { monde.touffes.removeFromParent(); monde.touffes.children.forEach(m => { m.material.dispose(); m.dispose(); }); }
  const G = monde.touffes = new THREE.Group(), cl = new THREE.Color(); G.name = 'pieds des batiments'; monde.racine.add(G);
  for (const n in L) { const roc = n === 'rocB' || n === 'eboulis', m = roc ? matRoche() : new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true, map: imageDe(n), alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide }); if (!roc) auVent(m, SOUPLE[n] || 0, ['ble', 'roseaux', 'fleurs'].includes(n));
    const im = new THREE.InstancedMesh(forme(n), m, L[n].length); L[n].forEach(([X, Z, e, r, h], i) => { o3.position.set(X, (EMPRISE[n] ? piedSol(X, Z, EMPRISE[n] * e) : hauteur(X, Z)) - .025, Z); o3.rotation.set(0, r, 0); o3.scale.set(e, e * (.8 + .4 * h), e); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); im.setColorAt(i, cl.setHSL(.09 + .05 * (h - .5), .35, .84 + .16 * h)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); }
}
function degager(st) {
  const l = []; st.map.terr.forEach(t => t.blds.forEach((b, i) => { const p = lieuBat(t.id, i, b); l.push([p.x, p.z, p.ech]); }));
  const clef = l.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(';'); if (clef === coupes && coupesDe === monde) return; const net = coupesDe !== monde || !anime(); coupes = clef; coupesDe = monde;
  pieds(st);
  const s = Math.sin(capBase), c = Math.cos(capBase), bouge = [];
  for (const im of monde.vege.children) { const g = im.userData.grands; if (!g) continue; const e = im.userData.taille = im.userData.taille || g.map(() => 1);
    g.forEach((o, i) => { const but = l.some(p => { const dx = o.x - p[0], dz = o.z - p[1], v = dx * s + dz * c, w = Math.abs(dx * c - dz * s); return v > -.2 && v < 1.1 + .9 * p[2] && w < .35 + (.8 - .2 * Math.max(0, v)) * p[2]; }) ? .3 : 1; if (but === e[i]) return; const m = new THREE.Matrix4(); im.getMatrixAt(i, m); bouge.push([im, i, m, e[i], but]); e[i] = but; }); }
  if (!bouge.length) return; const t = new THREE.Matrix4(), v3 = new V3(), touches = new Set(bouge.map(b => b[0])), poser = u => { u = lisse(0, 1, u); for (const [im, i, m, a, b] of bouge) { const k = (a + (b - a) * u) / a; im.setMatrixAt(i, t.copy(m).scale(v3.set(k, k, k))); } touches.forEach(im => { im.instanceMatrix.needsUpdate = true; }); };
  if (net) poser(1); else { tween({}, .5, poser); tweens[tweens.length - 1].surgir = true; }
}
function maj(st, v, couleur) {
  st.map.terr.forEach(t => t.blds.forEach(b => chargerModele(b.t)));
  if (!monde) return; derniereVue = v; if (etat && etat.t0 !== st.t0) { premier = true; } etat = st; couleurDe = couleur;
  const E = monde.etat; E.fill(0); monde.st.map.terr.forEach((t, i) => { E[(256 + i) * 4 + 3] = MOTIF[t.biome]; }); /* ligne 2 : le type de terrain */ const mettre = (n, l, c, x) => { E[(l * 128 + n) * 4 + c] = x; };
  st.map.terr.forEach(t => { if (t.ctrl === null) return; cLin.set(FOF.couleurSol(couleur(t.ctrl))); [cLin.r, cLin.g, cLin.b, 1].forEach((x, k) => mettre(t.id, 0, k, x)); const q = st.players[t.ctrl]; if (q.alive && q.capital === t.id) mettre(t.id, 1, 2, repere === 'B' ? 2 : 1); }); monde.gris = v.gris ? 1 : 0; sale = true;
  const marque = (loc, k) => mettre(+loc.slice(1), loc[0] === 't' ? 1 : 3, k, 1);
  Object.keys(v.reach || {}).forEach(l => marque(l, 0)); (v.picks || []).forEach(t => marque('t' + t, 0)); if (v.sel) marque(v.sel, 1); if (survol) marque(survol, 3);
  monde.pulse = !!(v.reach || (v.picks && v.picks.length)); U.tEtat.value.needsUpdate = true; choix = v.piece === undefined ? null : v.piece;
  // aménagements
  const n = ORDRE.map(() => 0), vus = new Map(), neufs = []; monde.marteaux = v.batir || []; for (let i = tweens.length; i--;) if (tweens[i].surgir) tweens[i].f(1), tweens.splice(i, 1); degager(st);
  st.map.terr.forEach(t => {
    const a = monde.ancres['t' + t.id]; if (!a) return; const nb = t.blds.length;
    t.blds.forEach((b, i) => { for (const k of b.fort ? [ORDRE.indexOf(b.t), 6] : [ORDRE.indexOf(b.t)]) { const j = n[k]++; const dc = lieuBat(t.id, i, b), po = dc.port, ys = hauteur(dc.x, dc.z) - .02 - (b.t === 'T' || b.t === 'A' ? .015 : .035) * dc.ech; if (po) o3.position.set(po.x, 0, po.z); else o3.position.set(dc.x, ys, dc.z); o3.rotation.set(0, po ? po.rot : capBase + (hach(t.id, i, 5) - .5) * .5, 0); o3.scale.setScalar((k === 0 ? 1.55 : 1.4) * dc.ech * (monde.bat[k][0].userData.taille || 1)); o3.updateMatrix(); const cb = t.id + ':' + i + ':' + b.t + (k === 6 ? '+' : ''); vus.set(cb, [dc.x, ys, dc.z, b.o]); if (connus && connus.t0 === st.t0 && !connus.l.has(cb)) neufs.push([k, j, o3.matrix.clone(), dc.x, ys, dc.z, cb]); const cc = chantiers.get(cb); if (cc) { cc.k = k; cc.j = j; cc.m = o3.matrix.clone(); } monde.bat[k].forEach((im, q) => { im.setMatrixAt(j, o3.matrix); if (q) im.setColorAt(j, cLin.set(couleur(b.o))); }); } });
  });
  monde.bat.forEach((l, k) => l.forEach((im, q) => { im.count = n[k]; im.instanceMatrix.needsUpdate = true; if (q) im.instanceColor.needsUpdate = true; }));
  if (anime() && !document.hidden) { // apparitions et disparitions
    for (const [k, j, m, x, y, z, cb] of neufs) { if (geoChantier && k !== 6 && chantiers.size < MAXC) { const p = new V3(), q = new THREE.Quaternion(), e = new V3(); m.decompose(p, q, e); chantiers.set(cb, { t: 0, duree: st.players[vus.get(cb)[3]].bot ? COURT : CHANTIER, k, j, m, x, y, z, sol: new THREE.Matrix4().compose(p.set(x, y, z), q, e.setScalar(1.26 * monde.places[+cb.split(':')[0]].ech)) }); continue; } surgir(monde.bat[k], j, m); tweens[tweens.length - 1].surgir = true; poussiere(x, y, z, .8); }
    if (connus && connus.t0 === st.t0) for (const [c, q] of connus.l) if (!vus.has(c)) poussiere(q[0], q[1], q[2], .8);
  }
  for (const c of chantiers.keys()) if (!vus.has(c)) chantiers.delete(c);
  connus = { t0: st.t0, l: vus }; ecrireChantiers(); etendards(); if (petits) petits.maj(st);
  jetons(); marteaux(); ombres();
}
// un étendard au blason de son maître devant chaque bâtiment, plus grand à la capitale. Une seule forme et une image par joueur.
const GE = {}; let texE = [];
function geoEtendard() {
  if (GE.g) return GE.g; const t = new THREE.PlaneGeometry(.46, .62, 6, 5), p = t.attributes.position, u = t.attributes.uv; // la toile, à deux pointes
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .23, y = p.getY(i); if (y < -.3) p.setY(i, y + .11 * (1 - Math.abs(x))); p.setZ(i, .035 * Math.sin(x * 3.1 + 1)); u.setY(i, (p.getY(i) + .31) / .62); }
  t.computeVertexNormals(); t.translate(0, .80, .085);
  const bois = g => { const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, -1, -1); return g; }, n = g => { const k = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(a)) k.deleteAttribute(a); return k; };
  const l = [t, bois(new THREE.CylinderGeometry(.018, .024, 1.2, 7).translate(0, .6, 0)), bois(new THREE.CylinderGeometry(.015, .015, .56, 6).rotateZ(Math.PI / 2).translate(0, 1.11, .045)), bois(new THREE.SphereGeometry(.036, 8, 6).translate(0, 1.22, 0))].map(n), N = l.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry();
  for (const [a, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const T = new Float32Array(N * k); let o = 0; for (const q of l) { T.set(q.attributes[a].array, o); o += q.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(T, k)); }
  g.userData = { partage: true }; return GE.g = g;
}
function matEtendard(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide, map: tex });
  m.onBeforeCompile = s => { s.uniforms.uVent = U.uVent; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVent;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (uv.x > -.5) transformed.z += (1. - uv.y) * .06 * sin(uVent * 3. + position.x * 7. + position.y * 5. + instanceMatrix[3].x * 2.);');
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if (vMapUv.x < -.5) diffuseColor.rgb = vec3(.13, .055, .03); else diffuseColor.rgb = texture2D(map, vMapUv).rgb;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .22;'); };
  m.customProgramCacheKey = () => 'etendard'; return m;
}
function peindreEtendard(i) { const t = texE[i]; FOF.Blasons.etendard(t.image, i, couleurDe(i)); t.needsUpdate = true; t.cle = FOF.Blasons.pour(i) + couleurDe(i) + FOF.Blasons.pret; }
// la place du grand étendard : sur la terre de la case, à côté du pion et pas derrière lui. ecartRoyal : de combien les pions se rangent de l'autre côté
function lieuRoyal(t) {
  const pl = monde.places[t]; if (pl.royal && pl.royal.cap === capBase) return pl.royal; const pn = pl.pion, L = 't' + t; let m = null, bs = -1e9;
  for (const sg of [1, -1]) for (const U of [1.1, 1.4, 1.7, 2, 2.3, 2.6]) for (const v of [-1.5, -1.1, -.7, -.3, .1]) { const q = deca(pn, sg * U, v); let n = 0; for (const [a, b] of [[0, 0], [.6, 0], [-.6, 0], [0, .55], [0, -.55]]) { const k = deca(q, a, b); if (lieuEn(k.x, k.z) === L) n += a || b ? .5 : 3; }
    n -= 1.6 * Math.max(0, ...pl.bat.map(b => 1.25 - Math.hypot(b.x - q.x, b.z - q.z))); n -= .9 * Math.abs(U - 1.9) + .25 * Math.max(0, v + .7); if (n > bs) { bs = n; m = { x: q.x, z: q.z, u: sg * U, cap: capBase }; } }
  return pl.royal = m;
}
function ecartRoyal(t, n, E) { // n pions espacés de E
  const pl = monde.places[t], R = lieuRoyal(t), sg = -Math.sign(R.u), L = 't' + t; let s = 0, bs = -1e9;
  for (const d of [0, .3, .6, .9, 1.2, 1.5]) { let q = -.25 * d; for (let i = 0; i < n; i++) { const u = sg * d + (i - (n - 1) / 2) * E, k = deca(pl.pion, u, 0), k2 = deca(pl.pion, u + sg * .6, 0); if (lieuEn(k.x, k.z) !== L) q -= 4; if (lieuEn(k2.x, k2.z) !== L) q -= .6; q -= 1.3 * Math.max(0, 2.2 - Math.abs(u - R.u)); q -= .9 * Math.max(0, ...pl.bat.map(b => 1.1 - Math.hypot(b.x - k.x, b.z - k.z))); } if (q > bs) { bs = q; s = sg * d; } }
  return s;
}
function etendards() {
  if (!FOF.Blasons || !monde || !etat || !monde.bat) return; const st = etat, l = st.players.map(() => []);
  st.map.terr.forEach(t => { const pl = monde.places[t.id]; if (!pl) return; const cap = t.ctrl !== null && st.players[t.ctrl].capital === t.id; let grand = cap;
    t.blds.forEach((b, i) => { if (chantiers.has(t.id + ':' + i + ':' + b.t)) return; const dc = lieuBat(t.id, i, b), g = grand && b.o === t.ctrl ? 1.55 : 1.05; if (g > 1.5) grand = false; const c = Math.cos(capBase), s = Math.sin(capBase), [x, z] = lieuMat(t.id, dc); o3.position.set(x, piedSol(x, z, .05) - .05, z); o3.rotation.set(0, capBase + .12, 0); o3.scale.setScalar(g * pl.ech); o3.updateMatrix(); l[b.o].push(o3.matrix.clone()); }); });
  const royaux = [];
  if (repere === 'A') st.players.forEach(q => { const pl = q.alive && q.capital !== null && monde.places[q.capital]; if (!pl) return; // capitale A : un grand etendard plante a cote du pion, du cote ou il y a de la terre
    const m = lieuRoyal(q.capital);
    royaux.push({ i: q.id, t: q.capital, x: m.x, z: m.z }); });
  const e = monde.etend = monde.etend || [];
  l.forEach((ms, i) => { if (!texE[i]) { const c = document.createElement('canvas'); c.width = 192; c.height = 256; texE[i] = new THREE.CanvasTexture(c); texE[i].colorSpace = THREE.SRGBColorSpace; texE[i].anisotropy = 8; }
    if (texE[i].cle !== FOF.Blasons.pour(i) + couleurDe(i) + FOF.Blasons.pret) peindreEtendard(i);
    if (!e[i]) { e[i] = new THREE.InstancedMesh(geoEtendard(), matEtendard(texE[i]), MAXB); e[i].name = 'etendard' + i; e[i].castShadow = e[i].receiveShadow = true; e[i].frustumCulled = false; monde.racine.add(e[i]); }
    ms.slice(0, MAXB).forEach((m, k) => e[i].setMatrixAt(k, m)); e[i].count = Math.min(MAXB, ms.length); e[i].instanceMatrix.needsUpdate = true; }); dresser(royaux); ombres();
}
/* ---------- le signe de la capitale : une place de pierre cerclée d'or, et l'étendard de son maître sous une couronne. Rien d'autre sur la carte n'est aussi haut. ---------- */
function pierreRoyale() { // trois marches aux bords usés, chaque dalle d'un ton un peu différent
  if (GE.p) return GE.p; const g = new THREE.LatheGeometry([[0, .46], [.30, .46], [.335, .445], [.35, .41], [.35, .31], [.52, .30], [.555, .285], [.57, .25], [.57, .14], [.76, .13], [.80, .11], [.815, .07], [.84, -.7]].map(q => new THREE.Vector2(...q)), 64).toNonIndexed(), p = g.attributes.position, C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, r = Math.hypot(x, z), et = r < .36 ? 0 : r < .58 ? 1 : 2, a = (Math.atan2(z, x) / (Math.PI * 2) + .5) * [8, 12, 16][et], d = Math.floor(a), f = a - d, h = Math.abs(Math.sin(d * 12.9898 + et * 78.233) * 43758.5453) % 1, v = (.78 + .34 * h) * (f < .06 || f > .94 ? .62 : 1); for (let k = 0; k < 3; k++) { C[(i + k) * 3] = v; C[(i + k) * 3 + 1] = v * (.97 - .05 * h); C[(i + k) * 3 + 2] = v * (.92 - .1 * h); } }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.userData = { partage: true }; return GE.p = g;
}
const OR_L = 4.5, OR_H = .35; // taille de la toile, et de combien on la hisse
function dorures(haut) { // le cerclage des marches, ou la hampe et sa traverse
  const k = haut ? 'oh' : 'ob', a = Math.PI / 2, B = 1.11 * OR_L + OR_H; if (GE[k]) return GE[k];
  return GE[k] = souder(!haut ? [[new THREE.TorusGeometry(.345, .026, 8, 48).rotateX(a), 0, .43], [new THREE.TorusGeometry(.565, .03, 8, 56).rotateX(a), 0, .27], [new THREE.TorusGeometry(.808, .04, 8, 64).rotateX(a), 0, .095], [new THREE.TorusGeometry(.10, .035, 8, 20).rotateX(a), 0, .5]]
    : [[new THREE.CylinderGeometry(.062, .085, B - .1, 12), 0, B / 2 + .25], [new THREE.CylinderGeometry(.06, .06, 2.5, 10).rotateZ(a), 0, B, .13], [new THREE.SphereGeometry(.125, 12, 8), -1.27, B, .13], [new THREE.SphereGeometry(.125, 12, 8), 1.27, B, .13], [new THREE.SphereGeometry(.16, 14, 10), 0, B + 1.28]]);
}
function royal(i) {
  const g = new THREE.Group(), K = couronneOr(), col = couleurDe(i), or = matCT('lisC', { color: '#ffd277', roughness: .3, metalness: .25, emissive: '#7a4a12', emissiveIntensity: .8, vertexColors: false }), pose = (geo, m, y = 0, k = 1) => { const q = new THREE.Mesh(nuUV(geo), m); q.position.y = y; q.scale.setScalar(k); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  pose(pierreRoyale(), matCT('pRoy', { color: '#c9b596', roughness: .88 })); pose(dorures(false), or); const bas = g, h = new THREE.Group(), B = 1.11 * OR_L + OR_H, porter = (...a) => { const q = pose(...a); h.add(q); return q; }; bas.add(h); g.userData.haut = h; porter(dorures(true), or);
  const t = new THREE.InstancedMesh(geoToile(), matEtendard(texE[i]), 1); t.setMatrixAt(0, new THREE.Matrix4().makeScale(OR_L, OR_L, OR_L).setPosition(0, OR_H, 0)); t.castShadow = true; t.frustumCulled = false; h.add(t);
  // couronne fermée, coiffée à la couleur du joueur : celle des dirigeants, ouverte, ne lui ressemble pas
  porter(GE.b || (GE.b = Object.assign(new THREE.SphereGeometry(.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), { userData: { partage: true } })), matCT('b' + col, { color: col, roughness: .7, emissive: col, emissiveIntensity: .35, vertexColors: false }), B + .2, 1.6);
  for (const [geo, m] of [[K.g, matCT('orC', { color: '#e3ab45', roughness: .32, metalness: .3, emissive: '#6b3d0c', emissiveIntensity: .85, side: THREE.DoubleSide })], [K.lis, or], [K.gem, matCT('g' + col, { color: col, roughness: .12, emissive: col, emissiveIntensity: .7, vertexColors: false })]]) porter(geo, m, B + .12, 1.68);
  g.name = 'royal' + i; return g;
}
function geoToile() { if (GE.t) return GE.t; const g = geoEtendard().clone(), u = g.attributes.uv, n = [...Array(u.count).keys()].filter(i => u.getX(i) > -.5), h = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) { const q = g.attributes[a], T = new Float32Array(n.length * q.itemSize); n.forEach((i, k) => { for (let c = 0; c < q.itemSize; c++) T[k * q.itemSize + c] = q.array[i * q.itemSize + c]; }); h.setAttribute(a, new THREE.BufferAttribute(T, q.itemSize)); } h.userData = { partage: true }; return GE.t = h; }
let CAPS = {}; const capitales3D = () => CAPS[qualite] || (CAPS[qualite] = creerCapitales({ THREE, uVent: U.uVent, basse: qualite === 'basse', pret: () => ombres() })); // la bannière de toile, capitale3d.js
function dresser(l) {
  const R = monde.royaux = monde.royaux || {}; for (const i in R) if (!l.some(q => q.i === +i && R[i].userData.col === couleurDe(q.i))) { monde.racine.remove(R[i]); delete R[i]; }
  l.forEach(q => { const g = R[q.i] || (R[q.i] = capitales3D().royal(q.i, couleurDe(q.i))); if (!g.parent) monde.racine.add(g); g.userData.col = couleurDe(q.i); g.userData.loc = 't' + q.t; capitales3D().toile(q.i, couleurDe(q.i)); g.position.set(q.x, hauteur(q.x, q.z), q.z); }); grandirRoyaux();
}
// de loin, l'étendard se penche vers le joueur pour rester lisible
const TAILLE_BANNIERE = .5; let grosRoyal = 1; function grandirRoyaux() { const R = monde && monde.royaux; if (R) for (const i in R) { const g = R[i], loin = borne((grosRoyal - 1) / .5, 0, 1); let k = .62 * 1.25 * TAILLE_BANNIERE * (1 + (Math.min(grosRoyal, 1.6) - 1) * 1.35); g.rotation.y = vue.cap; g.userData.haut.rotation.x = -.34 * vue.inc * loin;
  if (loin > 0 && larg) { const p = g.position, a = projeter(p.x, p.y, p.z), inc = .34 * vue.inc * loin, H = 5.5 * k, h = projeter(p.x - Math.sin(vue.cap) * Math.sin(inc) * H, p.y + Math.cos(inc) * H, p.z - Math.cos(vue.cap) * Math.sin(inc) * H), lim = (FOF.reglesTel ? 64 : Math.min(hautBut, 88)) + 4; if (h.y < lim && a.y > lim + 20) k *= Math.max(.66, 1 - loin * (1 - (a.y - lim) / (a.y - h.y))); } // tout en haut de l'écran : il se tasse un peu plutôt que de passer sous les panneaux
  g.scale.setScalar(k); } }
let mMarteau = null; const lMarteaux = [];
function marteaux() {
  if (!mMarteau) { // le maillet de l'interface, en aplat au pinceau, sur un disque plat (choix du 01/01/2027)
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.scale(2.56, 2.56); const aplat = (d, col) => { x.fillStyle = col; x.fill(new Path2D(d), 'evenodd'); };
    const disque = (r, a, g, col) => { let s = ''; for (let i = 0; i < 120; i++) { const t = i / 120 * Math.PI * 2, k = r + a * (Math.sin(t * 3 + g) * .5 + Math.sin(t * 7 + g * 2.3) * .3 + Math.sin(t * 17 + g * 5) * .25); s += (i ? 'L' : 'M') + (50 + Math.cos(t) * k).toFixed(1) + ' ' + (50 + Math.sin(t) * k).toFixed(1); } aplat(s + 'Z', col); };
    disque(48.4, .7, 1, '#17102b'); disque(43, .8, 2.6, '#ffe9d2'); x.translate(50, 50); x.rotate(.55); x.scale(.68, .68); x.translate(-50.6, -45.6); FOF.PEINTES.dessins.marteau[1].forEach((l, i) => l.forEach(d => aplat(d, i ? '#e02234' : '#17102b')));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mMarteau = new THREE.SpriteMaterial({ map: t, depthTest: false }); }
  const l = monde.marteaux; while (lMarteaux.length < l.length) { const s = new THREE.Sprite(mMarteau); s.scale.setScalar(1.35); s.renderOrder = 5; scene.add(s); lMarteaux.push(s); }
  lMarteaux.forEach((s, i) => { s.visible = i < l.length; if (!s.visible) return; const a = monde.ancres['t' + l[i]], nb = etat.map.terr[l[i]].blds.length; s.userData.loc = 't' + l[i]; const dc = monde.places[l[i]].bat[Math.min(nb, 2)]; s.position.set(dc.x, hauteur(dc.x, dc.z) + .9, dc.z); s.userData.y = s.position.y; });
}
const ombres = () => { rendu.shadowMap.needsUpdate = true; sale = true; };

/* ---------- anneau d'événement (conquête, construction) ---------- */
function anneau(loc, col) {
  const a = monde && monde.ancres[loc]; if (!a || !anime()) return;
  for (const k of [0, .22]) { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthTest: false })); m.position.set(a.x, hauteur(a.x, a.z) + .12, a.z); m.renderOrder = 4; m.visible = false; scene.add(m); const o = {}; tween(o, 1.1 + k, t => { const u = (t * (1.1 + k) - k) / 1.1; m.visible = u > 0; if (u > 0) { m.scale.setScalar(.6 + 2.6 * Math.sqrt(u)); m.material.opacity = 1 - u; } if (t >= 1) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }); }
}

/* ---------- caméra ---------- */
const vis = () => ({ w: larg, h: Math.max(60, haut - basBut - hautBut) });
// plus petite distance qui garde les quatre coins du plateau dans la zone libre
function distanceEnsemble() {
  const m = 1, bw = monde.cadreW / 2 + m, bh = monde.cadreH / 2 + m, libre = (basBut + hautBut) / haut * 2 - 1 + .03, g = { ...but, cap: capBase }; let a = 10, b = 400, zc = 0;
  const bornesEcran = (d, z) => { g.d = d; Object.assign(g, deca({ x: 0, z: 0 }, 0, z)); placer(g, 0); let x = 0, h = -9, l = 9; for (const X of [-bw, bw]) for (const Z of [-bh, bh]) { const v = new V3(X, 0, Z).project(cam); x = Math.max(x, Math.abs(v.x)); h = Math.max(h, v.y); l = Math.min(l, v.y); } return { x, h, l }; };
  const M = (1 - libre) / 2 * .975; // demi-hauteur libre
  for (let k = 0; k < 20; k++) {
    const c = (a + b) / 2; let p = -bh, q = bh, e; for (let n = 0; n < 9; n++) { zc = (p + q) / 2; e = bornesEcran(c, zc); if (e.h + e.l > 0) q = zc; else p = zc; if (Math.abs(e.h + e.l) < .004) break; }
    if (e.x < .975 && e.h < M && e.l > -M) { b = c; decal = zc; } else a = c;
  }
  placer(); return b;
}
// quand le plateau est bien plus large que l'écran (téléphone tenu droit), on le regarde par le petit côté
let capBase = 0, decal = 0;
// une seule règle pour tout le monde : la vignette (moins de 320 px) garde le sens du plateau, le téléphone tenu droit le tourne toujours
const petit = () => FOF.Table && matchMedia('(max-width: 620px)').matches && innerHeight > innerWidth;
const sensPour = (W, H) => larg < 320 ? capBase : W > H * 1.15 && (petit() || larg / vis().h < .85) ? Math.PI / 2 : 0;
function orienter() { const n = sensPour(monde.W, monde.H); if (n === capBase) return; capBase = n; but.cap = vue.cap = n; const { st, rs } = monde; monde.cle = null; construire(st, rs); if (etat) { premier = true; maj(etat, derniereVue, couleurDe); } }
const deca = (a, droite, vers) => { const c = Math.cos(capBase), q = Math.sin(capBase); return { x: a.x + droite * c + vers * q, z: a.z - droite * q + vers * c }; };
function cadrer(tout) { if (!monde || !larg) return; orienter(); but.max = distanceEnsemble(); but.min = 12; if (tout) { but.cap = capBase; Object.assign(but, deca({ x: 0, z: 0 }, 0, decal), { d: but.max }); } else but.d = Math.min(but.d, but.max); limiter(); sale = true; }
function limiter() { but.d = borne(but.d, but.min || 12, but.max || 200); const k = 1 - but.d / (but.max || 200), lx = monde.W / 2 * Math.min(1, k * 1.5), lz = monde.H / 2 * Math.min(1, k * 1.5); const c0 = deca({ x: 0, z: 0 }, 0, decal * (1 - Math.min(1, k * 1.5))); but.x = borne(but.x, c0.x - lx, c0.x + lx); but.z = borne(but.z, c0.z - lz, c0.z + lz); but.inc = borne(but.inc, .5, 1.45); but.cap = borne(but.cap, capBase - .9, capBase + .9); }
function placer(c = vue, b = bas) { const hz = Math.cos(c.inc) * c.d; cam.position.set(c.x + Math.sin(c.cap) * hz, Math.sin(c.inc) * c.d, c.z + Math.cos(c.cap) * hz); cam.lookAt(c.x, .2, c.z); if (larg) cam.setViewOffset(larg, haut, 0, Math.round((b - hautBut) / 2), larg, haut); cam.updateMatrixWorld(); }
function taille() { const p = toile.parentElement; if (!p) return; const w = p.clientWidth, h = p.clientHeight; if (!w || !h || (w === larg && h === haut)) return; const premierFois = !larg; larg = w; haut = h; rendu.setPixelRatio(finesse(w, h)); rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const plein = premierFois || but.d >= (but.max || 0) * .97; cadrer(plein); if (premierFois) { Object.assign(vue, but); } sale = true; }
// sans choix du joueur : qualité légère sur téléphone et petites machines, puis ajustée d'après la vitesse réelle
let qualite = null; try { qualite = localStorage.getItem('fof-qualite'); } catch (e) {}
let auto = qualite !== 'haute' && qualite !== 'basse';
if (auto) qualite = FOF.lent || matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 'basse' : 'haute';
const durees = [];
// Normal garde lumiere, matieres, eau et brume, sans les rayons ni l'eclat des bougies sur le bois (Ultra seulement)
function regler() { LU.REGLAGES.rayons.value = qualite === 'basse' ? 0 : 1; LU.REGLAGES.mer.value = qualite === 'haute' ? 2 : 0; /* lMer */ }
regler();
// finesse de l'image : dessinee plus grande que l'ecran puis reduite, pour des bords lisses. 6 millions de points au plus ; ramenee a l'ecran si la machine peine
let fine = true;
function finesse(w, h) { const e = devicePixelRatio || 1; if (FOF.lent && qualite === 'basse') return .8; if (qualite === 'basse') return Math.min(e, fine ? 2 : 1.5); const n = Math.min(e, 2); return fine ? Math.max(n, Math.min(2, Math.sqrt(6e6 / (w * h)))) : n; }
function surveiller(ms) { if (ms > 400 || (!fine && (!auto || qualite === 'basse'))) return; durees.push(ms); if (durees.length < 60) return; const m = durees.sort((a, b) => a - b)[30]; durees.length = 0; if (fine) { if (m > 21) { fine = false; larg = 0; sale = true; } return; } if (m > 30) { auto = false; setTimeout(() => FOF.Plateau.qualite('basse')); } }
function coteDe(x, y, z) { return cam && larg ? borne(projeter(x, y, z).x / larg * 2 - 1, -1, 1) : 0; }
function projeter(x, y, z) { const v = new V3(x, y, z).project(cam); return { x: (v.x + 1) / 2 * larg, y: (1 - v.y) / 2 * haut }; }
function ecran(loc) { const a = monde && monde.ancres[loc]; return a ? projeter(a.x, hauteur(a.x, a.z) + .4, a.z) : null; }
function rayon(cx, cy) { const r = toile.getBoundingClientRect(), n = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), R = new THREE.Raycaster(); R.setFromCamera(n, cam); return R.ray; }
function auSol(ray) { // marche le long du rayon jusqu'au relief
  if (ray.direction.y >= 0) return null; const p = new V3(); let t = (4 - ray.origin.y) / ray.direction.y; const pas = .12;
  for (let i = 0; i < 400; i++, t += pas) { ray.at(t, p); if (p.y <= hauteur(p.x, p.z)) { let a = t - pas, b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; ray.at(m, p); if (p.y <= hauteur(p.x, p.z)) b = m; else a = m; } return ray.at(b, p); } if (p.y < 0) return p; } return null;
}
function surPlan(ray) { const t = -ray.origin.y / ray.direction.y; return t > 0 ? ray.at(t, new V3()) : null; }
const rayonPx = q => { const a = projeter(q.g.position.x, q.g.position.y + q.hTete, q.g.position.z), k = .84 * q.g.scale.x, b = projeter(q.g.position.x + Math.cos(vue.cap) * k, q.g.position.y + q.hTete, q.g.position.z - Math.sin(vue.cap) * k); return Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)); };
// doigt sur petit écran : si les cases sont serrées et que le doigt en couvre plusieurs, on s'approche d'abord au lieu de choisir au hasard
function serre() { const l = monde.st.map.terr.map(t => ecran('t' + t.id)).filter(Boolean), d = l.map(a => Math.min(...l.map(b => a === b ? 1e9 : Math.hypot(a.x - b.x, a.y - b.y)))).sort((a, b) => a - b); return d[d.length >> 1]; }
function approcher(cx, cy) {
  if (!monde || but.d < but.max * .7 || serre() > 40) return false; const ici = toucher(cx, cy); if (!ici || !ici.loc) return false; let autres = false;
  for (let i = 0; i < 8 && !autres; i++) { const a = i * Math.PI / 4, q = toucher(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); autres = !!(q && q.loc && q.loc !== ici.loc); }
  if (!autres) return false; const s = surPlan(rayon(cx, cy)); but.d = but.max * .5; garderSous(s, cx, cy); return true;
}
function toucher(cx, cy) { // ce qui est sous le pointeur : un jeton d'abord, sinon la case
  if (!monde) return null; const r = rayon(cx, cy); let best = null, bd = 1e9; const c = new V3();
  pions.forEach(p => { if (!p.g.visible) return; const e = p.g.scale.x; for (const [dy, R] of [[p.hTete, .84], [.15, .6]]) { c.copy(p.g.position); c.y += dy * e; if (r.distanceSqToPoint(c) < (R * e) ** 2) { const d = c.distanceTo(r.origin) - (p.avance || 0) * 4; if (d < bd) { bd = d; best = p; } } } });
  if (best !== devant) { devant = best; sale = true; }
  if (best) { const s = projeter(best.g.position.x, best.g.position.y + best.hTete, best.g.position.z); return { loc: best.loc, tk: { piece: best.piece, own: best.owner, x: s.x, y: s.y, r: larg ? rayonPx(best) : 20 } }; }
  for (const s of lMarteaux) if (s.visible && r.distanceSqToPoint(s.position) < .4) return { loc: s.userData.loc, marteau: true };
  if (monde.royaux) for (const i in monde.royaux) { const g = monde.royaux[i], e = g.scale.x; for (const [y, R] of [[.3, .7], [1.8, 1], [3.3, 1.25], [4.8, .9]]) { c.copy(g.position); c.y += y * e; if (r.distanceSqToPoint(c) < (R * e) ** 2) return { loc: g.userData.loc }; } } // le signe de la capitale désigne sa case
  const p = auSol(r); return { loc: p ? lieuEn(p.x, p.z) : null };
}
let survol = null;
function survoler(loc) { if (loc === survol || !monde) return; const E = monde.etat, m = (l, x) => { if (l) E[((l[0] === 't' ? 1 : 3) * 128 + +l.slice(1)) * 4 + 3] = x; }; m(survol, 0); m(loc, 1); survol = loc; U.tEtat.value.needsUpdate = true; sale = true; }

/* ---------- souris, doigts, molette ---------- */
const doigts = new Map(); let geste = null, aGlisse = false;
function gestes() {
  const debut = e => { if (e.button === 1) return; lacher(); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (doigts.size === 1) aGlisse = false; prendre(e); };
  const prendre = e => {
    const l = [...doigts.values()]; if (l.length === 1) { const p = surPlan(rayon(l[0].x, l[0].y)); geste = { t: e && (e.button === 2 || e.ctrlKey) ? 'tourne' : 'glisse', p, x0: l[0].x, y0: l[0].y, cap: but.cap, inc: but.inc }; }
    else if (l.length === 2) { aGlisse = true; lacher(); geste = { t: 'pince', e: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), d: but.d, a: Math.atan2(l[1].y - l[0].y, l[1].x - l[0].x), cap: but.cap, p: surPlan(rayon((l[0].x + l[1].x) / 2, (l[0].y + l[1].y) / 2)) }; } else geste = null;
  };
  toile.addEventListener('pointerdown', debut); toile.addEventListener('pointerdown', sauterChantiers); toile.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointermove', e => {
    if (!doigts.has(e.pointerId) || !geste) return; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const l = [...doigts.values()];
    if (geste.t === 'pince') { const m = { x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 }, n = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); but.d = geste.d * geste.e / Math.max(20, n); garderSous(geste.p, m.x, m.y); return; }
    const dx = e.clientX - geste.x0, dy = e.clientY - geste.y0; if (!aGlisse && Math.hypot(dx, dy) < 7) return; aGlisse = true; lacher(); toile.classList.add('glisse');
    if (geste.t === 'tourne') { but.cap = geste.cap - dx * .006; but.inc = geste.inc + dy * .005; but.max = distanceEnsemble(); limiter(); sale = true; } else garderSous(geste.p, e.clientX, e.clientY);
  });
  const fin = e => { if (!doigts.delete(e.pointerId)) return; toile.classList.remove('glisse'); if (doigts.size) prendre(e); else { geste = null; if (aGlisse) setTimeout(() => { if (!doigts.size) aGlisse = false; }, 30); } };
  addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  toile.addEventListener('wheel', e => { e.preventDefault(); lacher(); const p = surPlan(rayon(e.clientX, e.clientY)); but.d *= Math.exp(borne(e.deltaY, -160, 160) * .0016); garderSous(p, e.clientX, e.clientY); }, { passive: false });
}
// déplace la visée pour que le point p du plateau reste sous le pointeur
function garderSous(p, cx, cy) { limiter(); if (p) { placer(but, basBut); const q = surPlan(rayon(cx, cy)); if (q) { but.x += p.x - q.x; but.z += p.z - q.z; } limiter(); placer(); } sale = true; }

/* ---------- tour des autres : la caméra s'approche doucement de l'action, puis rend la vue du joueur ---------- */
let retourVue = null, lente = 0, laisse = false; // laisse : le joueur a pris la carte en main, on n'y touche plus jusqu'à son tour
function lacher() { if (lente) for (const c of ['x', 'z', 'd']) but[c] = vue[c]; retourVue = vueAvant = null; lente = 0; laisse = true; } // des que la carte est touchee, la camera s'arrete ou elle est
function visiter(locs) {
  if (!monde || !larg || laisse || !anime()) return false; const l = locs.map(q => (q[0] === 't' && monde.places[+q.slice(1)] || {}).pion || monde.ancres[q]).filter(Boolean); if (!l.length) return false;
  if (!retourVue) retourVue = { ...but, plein: but.d >= (but.max || 0) * .97 }; const r = retourVue, x = l.reduce((s, p) => s + p.x, 0) / l.length, z = l.reduce((s, p) => s + p.z, 0) / l.length;
  Object.assign(but, { d: Math.min(r.d, but.max * .8), x: r.x + (x - r.x) * .6, z: r.z + (z - r.z) * .6 }); limiter(); lente = 1; sale = true; return true;
}
function rentrer(fini) { if (fini) laisse = false; const r = retourVue; if (!r || !monde) return; retourVue = null; lente = fini ? 2 : 1; if (r.plein) cadrer(true); else { for (const c of ['x', 'z', 'd']) but[c] = r[c]; limiter(); } sale = true; }

// cadre des cases dans la partie libre de l'écran. garder : la vue d'avant revient avec rendreVue()
let vueAvant = null;
function montrer(locs, dmin = 26, garder = false) {
  if (!monde || !larg) return false; const l = locs.map(q => (q[0] === 't' && monde.places[+q.slice(1)] || {}).pion || monde.ancres[q]).filter(Boolean); if (!l.length) return false;
  if (garder && !vueAvant) vueAvant = { ...but, plein: but.d >= (but.max || 0) * .97 };
  const xs = l.map(p => p.x), zs = l.map(p => p.z), g = { ...but, x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
  for (let d = Math.min(dmin, but.max); ; d *= 1.06) { g.d = Math.min(d, but.max); placer(g, basBut); let ok = true; for (const p of l) for (const [u, v] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) { const s = projeter(p.x + u, 0, p.z + v); if (s.x < larg * .04 || s.x > larg * .96 || s.y < hautBut + 46 || s.y > haut - basBut - 16) ok = false; } if (ok || g.d >= but.max) break; }
  placer(); for (const c of ['x', 'z', 'd']) but[c] = g[c]; retourVue = null; lente = 2; limiter(); if (!anime()) { Object.assign(vue, but); lente = 0; } sale = true; return true;
}
function rendreVue() { const r = vueAvant; vueAvant = null; if (!r || !monde) return; lente = 2; if (r.plein) cadrer(true); else { for (const c of ['x', 'z', 'd']) but[c] = r[c]; limiter(); } if (!anime()) { Object.assign(vue, but); lente = 0; } sale = true; }

/* ---------- boucle : on ne dessine que si quelque chose change ---------- */
let suite = false;
function image3d(ts) {
  requestAnimationFrame(image3d); if (figee) return; const ec = ts - dernier, dt = Math.min(.05, ec / 1000 || 0), n = FOF.Plateau.images; dernier = ts; avancer(dt); if (FOF.Plateau.images > n && suite) surveiller(ec); suite = FOF.Plateau.images > n;
}
let soleilK = -1, eauT = 0; const NOM_MIN = 15;
function eclairage() {
  LU.habiller(scene); const Q = LU.P, b = monde.bougies, k = LU.REGLAGES.soleil.value; rendu.getDrawingBufferSize(Q.lEcran.value); const v = cam.getWorldDirection(new V3()); Q.lAvant.value.set(v.x, v.z).normalize(); Q.lDemi.value = Math.abs(Q.lAvant.value.x) * monde.W / 2 + Math.abs(Q.lAvant.value.y) * monde.H / 2; Q.lVersSoleil.value.copy(soleil.position).normalize();
  if (k !== soleilK) { soleilK = k; const r = Math.hypot(monde.W, monde.H) / 2 + 2; soleil.position.set(-r * (.80 + .06 * k), r * (.72 - .16 * k), -r * (.60 - .02 * k)); Q.lVersSoleil.value.copy(soleil.position).normalize(); rendu.shadowMap.needsUpdate = true; }
  soleil.color.set('#ffbf8a').lerp(new THREE.Color('#ffa75c'), k); soleil.intensity = 4.3 + 1.5 * k; ciel.color.set('#a9b0dc').lerp(new THREE.Color('#8b96e0'), k); ciel.groundColor.set('#6a4a62'); ciel.intensity = 1.55 - .25 * k;
  const parPoint = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, haut); scene.traverse(o => { if (o.name === 'nom de mer') o.scale.setScalar(borne(NOM_MIN * parPoint * cam.position.distanceTo(o.position) / (o.userData.haut * Math.max(.4, Math.sin(vue.inc))), 1, o.userData.max)); }); // un nom lointain grossit un peu, dans la place libre autour de lui
  b.visible = LU.REGLAGES.bougies.value > 0; b.userData.lum.forEach((l, i) => { l.intensity = b.userData.base[i] * LU.REGLAGES.bougies.value * (1 + .06 * Math.sin(horloge * 7 + i * 2) + .04 * Math.sin(horloge * 13.3 + i)); }); monde.rayons.visible = LU.REGLAGES.rayons.value > 0 && !LU.ALLEGE;
}
function avancer(dt) {
  if (!monde || !toile.isConnected || !toile.offsetParent) return; taille(); if (!larg) return; horloge += dt;
  const k = anime() ? 1 - Math.exp(-dt * (lente === 1 ? 2.4 : lente ? 4.5 : 13)) : 1; let bouge = false;
  for (const c of ['x', 'z', 'd', 'cap', 'inc']) { const e = but[c] - vue[c]; if (Math.abs(e) > .0008) { vue[c] += e * k; bouge = true; } else vue[c] = but[c]; }
  if (!bouge && lente && !retourVue) lente = 0;
  if (Math.abs(basBut - bas) > .5) { bas += (basBut - bas) * k; bouge = true; } else bas = basBut;
  if (tweens.length) { for (const t of tweens.slice()) { t.t += dt; const u = Math.min(1, t.t / t.d); t.f(u); if (u >= 1) { const i = tweens.indexOf(t); if (i >= 0) tweens.splice(i, 1); } } rendu.shadowMap.needsUpdate = true; bouge = true; }
  if (avancerChantiers(dt)) { rendu.shadowMap.needsUpdate = true; bouge = true; }
  const vent = effets.vie && effets.arbres && anime() && qualite !== 'basse' && !document.hidden; if (vent) { souffle += dt; if (souffle > .032) { U.uVent.value += souffle; const pasF = souffle; souffle = 0; sale = true; if (faune) faune.avancer(pasF, true); if (vaches) vaches.avancer(pasF, true); if (animaux) animaux.avancer(pasF, true); } } else if (faune && faune.avancer(dt, effets.vie && anime() && !document.hidden)) sale = true; if (!vent && vaches && vaches.avancer(dt, effets.vie, anime() && !document.hidden)) sale = true; if (!vent && animaux && animaux.avancer(dt, effets.vie && anime(), !document.hidden)) sale = true; // 30 images par seconde suffisent au vent
  if (petits && petits.avancer(dt, effets.vie && anime() && !document.hidden && !FOF.lent) && !LU.REGLAGES.eau.value) sale = true;
  if (anime() && effets.vie && !document.hidden && !FOF.lent && LU.REGLAGES.eau.value) { eauT += dt; if (eauT > (qualite === 'basse' ? .066 : .032)) { LU.P.lTemps.value += eauT; eauT = 0; sale = true; } } // l'eau et les nuages glissent : 15 images par seconde suffisent au telephone
  if (U.uGris.value !== monde.gris) { const e = (monde.gris || 0) - U.uGris.value; U.uGris.value = !anime() || Math.abs(e) < .01 ? monde.gris || 0 : U.uGris.value + e * (1 - Math.exp(-dt * 7)); sale = true; }
  if (derniereVue.agit && anime() && !document.hidden) { respT += dt; if (respT > .05) { respT = 0; for (const p of pions.values()) if (p.agit) { sale = true; break; } } }
  const vit = monde.pulse || monde.marteaux.length || choix !== null; if (!bouge && !sale && !vit) return;
  if (monde.pulse || choix !== null) U.uT.value = anime() ? horloge : .4;
  lMarteaux.forEach((s, i) => { if (s.visible) s.position.y = s.userData.y + (anime() ? Math.sin(horloge * 3.6 + i) * .07 : 0); });
  placer(); const inc = Math.max(.1, vue.inc * .62), grossir = FOF.reglesTel ? borne(vue.d / 30, 1.15, 1.75) : borne(vue.d / 42, 1, 1.6); const lum = souffleLueur(); grosRoyal = grossir; U.uLoin.value = borne((grossir - 1) / .5, 0, 1); grandirRoyaux(); pions.forEach(p => {
    const gr = Math.min(grossir, Math.max(FOF.reglesTel ? 1 : .9, p.voisin / (2.12 * p.ech))), serre = p.voisin < 2.1 * p.ech * gr; p.tete.rotation.set(-inc, 0, 0); p.g.rotation.y = vue.cap; p.g.scale.setScalar(p.ech * p.pop * gr); if (p.lu) p.lu.material.opacity = lum;
    // trop serrés : chaque médaillon avance d'un bloc vers la caméra, droit dans l'axe du regard. Ils ne se traversent plus : choisi ou survolé, puis le mien, puis les autres
    p.rang = p.choisi ? 3 : p === devant ? 2.5 : p.moi ? 2 : 1 - (p.owner % 8) * .12; const k = serre ? p.rang * .62 : 0; p.avance = k; p.tete.position.z = k * Math.cos(vue.inc); p.tete.position.y = p.hTete + k * Math.sin(vue.inc); }); ombrerPions();
  sale = false; if (!effets.ombres) rendu.shadowMap.needsUpdate = false; eclairage(); rendu.render(scene, cam); FOF.Plateau.images++;
  if (bouge && FOF.Plateau.surCamera) FOF.Plateau.surCamera();
}

/* ---------- ce que l'interface utilise ---------- */
const NOMS = {
  ensemble: () => cadrer(true), capitale: () => { const p = etat.players[etat.cur], a = monde.ancres['t' + p.capital]; Object.assign(but, { x: a.x, z: a.z, d: 24, cap: capBase, inc: INC }); },
  coin: () => { Object.assign(but, { x: monde.W * .26, z: -monde.H * .2, d: 26, cap: capBase - .3, inc: .72 }); }, rasante: () => { Object.assign(but, { x: 0, z: 0, d: 30, cap: capBase + .35, inc: .5 }); }, dessus: () => { but.inc = 1.45; cadrer(true); }
};
function versCam(nom, coupe) { if (!NOMS[nom]) throw new Error('Caméra inconnue : ' + Object.keys(NOMS).join(', ')); if (nom !== 'dessus') but.inc = INC; NOMS[nom](); limiter(); if (coupe) Object.assign(vue, but); sale = true; }
FOF.Plateau = {
  pret: true, images: 0,
  prepare(st, rs) { construire(st, rs); }, monter(wrap) { if (!rendu) creer(); if (toile.parentElement !== wrap) wrap.prepend(toile); taille(); },
  maj, blasons: etendards, toucher, approcher, serre, survoler, anneau, ecran, camera: versCam, get aGlisse() { return aGlisse; }, get vientDeBouger() { return vientDeBouger; },
  visiter, rentrer, montrer, rendreVue, zoom(f) { lacher(); but.d *= f; limiter(); sale = true; }, marge(px, hautPx = 0) { px = Math.min(px, haut * .72); hautPx = Math.min(hautPx, haut * .3); if (Math.abs(px - basBut) > 2 || Math.abs(hautPx - hautBut) > 2) { const plein = but.d >= (but.max || 0) * .97; basBut = px; hautBut = hautPx; cadrer(plein); } },
  vue(v) { if (!v) return { ...but, plein: but.d >= (but.max || 0) * .97 }; if (v.plein) versCam('ensemble', true); else { but.max = distanceEnsemble(); for (const c of ['x', 'z', 'd', 'cap', 'inc']) but[c] = v[c]; limiter(); Object.assign(vue, but); } sale = true; },
  qualite(q) { if (q && q !== qualite) { qualite = q; regler(); larg = 0; soleil.shadow.mapSize.setScalar(q === 'basse' ? (FOF.lent ? 1024 : 2048) : 4096); if (soleil.shadow.map) { soleil.shadow.map.dispose(); soleil.shadow.map = null; } if (monde) { const { st, rs } = monde; monde.cle = null; construire(st, rs); premier = true; maj(etat, derniereVue, couleurDe); } ombres(); } return qualite; },
  // le jeton lui-même, là où il est dessiné en ce moment : centre du portrait et rayon, en pixels (le didacticiel l'entoure)
  jeton(loc, own, piece) { const l = [...pions.values()].filter(p => p.g.visible && p.loc === loc && p.owner === own), q = l.find(p => String(p.piece) === String(piece)) || l[0]; if (!q || !larg) return null; const s = projeter(q.g.position.x, q.g.position.y + q.hTete * q.g.scale.x, q.g.position.z); return { x: s.x, y: s.y, r: rayonPx(q) }; },
  ecranPion(loc, devant = 0) { const q = monde && loc[0] === 't' && monde.places[+loc.slice(1)]; if (!q) return ecran(loc); const x = q.pion.x + Math.sin(vue.cap) * devant, z = q.pion.z + Math.cos(vue.cap) * devant; return projeter(x, hauteur(x, z) + (devant ? .1 : .4), z); },
  capitales(m) { repere = m; if (etat) FOF.Plateau.refaire(); }, // '' actuel, A etendard, B case aux couleurs (le ruban C vit dans capitales.js)
  effet(nom, actif) { if (!(nom in effets)) throw new Error('Effet inconnu : ' + Object.keys(effets).join(', ')); effets[nom] = actif; if (nom === 'ombres') soleil.castShadow = actif; if (nom === 'ombreDouce' && etat) jetons(); if (nom === 'fondu') U.uFondu.value = actif ? 1 : 0; if (nom === 'arbres') monde.vege.visible = actif; if (nom === 'vie') monde.brume.visible = actif; if (nom === 'pions') pions.forEach(p => { p.g.visible = actif; }); ombres(); },
  // sens du plateau, plus grand recul et plus grande hauteur permis à la caméra : la salle se construit autour
  portee() { const i = but.inc, r = { cap: capBase, loin: 60, haut: 60 }; if (monde && larg) { for (const n of [.5, .8, 1.06, 1.45]) { but.inc = n; const d = distanceEnsemble(); r.loin = Math.max(r.loin, d * Math.cos(n) + Math.abs(decal)); r.haut = Math.max(r.haut, d * Math.sin(n)); } but.inc = i; distanceEnsemble(); } return r; },
  debug: () => ({ vue: { ...vue }, but: { ...but }, monde, info: rendu.info.render, memoire: rendu.info.memory, pions, larg, haut, rendu, scene, cam }),
  chantierSonore: () => !!(monde && geoChantier && anime()), faune: t => { const F = monde.st.map.terr.map((q, i) => q.biome === 'F' ? i : -1).filter(i => i >= 0); return faune.partir(t === undefined ? F[0] : t); }, etatFaune: () => faune.etat(), vaches: () => vaches, animaux: () => animaux, refaire() { maj(etat, derniereVue, couleurDe); }, figer(on) { figee = on; }, avancer(ms) { for (let r = ms; r > 0; r -= 16) avancer(Math.min(r, 16) / 1000); }
};
requestAnimationFrame(image3d);

/* ---------- commandes de test ---------- */
window.__jeu = {
  lumiere: (n, x) => { if (n) LU.REGLAGES[n].value = x; sale = true; return Object.fromEntries(Object.entries(LU.REGLAGES).map(([k, q]) => [k, q.value])); },
  graine: null,
  partie({ graine = 7, joueurs = 4, bots = true, carte = null, dirigeants } = {}) {
    window.__jeu.graine = graine; const L = dirigeants || Object.keys(FOF.LEADERS);
    const cfg = { seed: graine, players: Array.from({ length: joueurs }, (_, i) => ({ name: i ? 'Bot ' + i : 'Joueur', color: FOF.PLAYER_COLORS[i].id, leader: L[i % L.length], bot: i > 0 && bots })) };
    if (carte) cfg.pregen = { carte, n: -1 }; const st = FOF.newGame(cfg); FOF.FX.reset(); FOF.startUI(st); return true;
  },
  avancer: ms => { FOF.Plateau.figer(true); FOF.Plateau.avancer(ms); FOF.Plateau.figer(false); }, camera: n => versCam(n, true), effet: (n, a) => FOF.Plateau.effet(n, a),
  etat: () => FOF.currentState(), racine: () => monde.racine,
  mesurer: (s = 4) => new Promise(ok => { const t = []; let a = performance.now(); const fin = a + s * 1000; const f = n => { t.push(n - a); a = n; sale = true; but.cap = capBase + Math.sin(n / 700) * .3; if (n < fin) requestAnimationFrame(f); else { but.cap = capBase; t.sort((x, y) => x - y); ok({ ips: Math.round(1000 / (t.reduce((x, y) => x + y) / t.length)), p95ms: +t[t.length * .95 | 0].toFixed(1), appels: rendu.info.render.calls, triangles: rendu.info.render.triangles, construction_ms: monde.duree, taille: [larg, haut, rendu.getPixelRatio()] }); } }; requestAnimationFrame(f); })
};
decorer({ THREE, LU, plateau: FOF.Plateau, redessiner: () => { sale = true; } });
if (FOF.surPlateauPret) FOF.surPlateauPret();
