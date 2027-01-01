/* Dés : la physique. Cubes aux coins ronds dans une assiette creuse, calculée d'avance, sans bibliothèque. Unité : l'arête d'un dé.
   Le jeu décide du résultat. On calcule d'abord une vraie chute, on regarde quelle face finit dessus, puis on choisit comment les points
   sont peints sur le cube pour que la bonne valeur soit là. Rien n'est corrigé pendant la chute.
   Seulement + - * / et racine carrée dans le calcul : mêmes nombres sur tous les navigateurs. */
export const ASSIETTE = { fond: 2.55, bord: 3.95, haut: 1.5 }; // fond plat, puis paroi en courbe
const DT = 1 / 480, PAS = 4, G = 68, D = .5, R = .13, IN = 6; // IN : inverse de l'inertie d'un cube de masse 1 (m·a²/6)
export const CADENCE = 1 / (DT * PAS); // images gardées par seconde
const COINS = [], BORDS = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) COINS.push([x * (D - R), y * (D - R), z * (D - R)]);
for (const t of [-.5, 0, .5]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = t * (D - R) * 1.4, v = a * (D - R), w = b * (D - R); BORDS.push([u, v, w], [v, u, w], [v, w, u]); } const TOUS = COINS.concat(BORDS);
export const hasard = g => { let a = g >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const graine = (...m) => { let h = 2166136261; for (const c of m.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const unite = q => { const n = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); return [q[0] * n, q[1] * n, q[2] * n, q[3] * n]; };
export const tourner = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const inverse = q => [-q[0], -q[1], -q[2], q[3]];
export const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], VALEURS = [2, 5, 1, 6, 3, 4]; // face peinte dans chaque direction ; deux faces opposées font 7
export const dessus = q => { let b = -2, f = 0; AXES.forEach((a, i) => { const y = tourner(q, a)[1]; if (y > b) { b = y; f = i; } }); return { face: f, droit: b }; };
// les 24 façons de poser un cube
const CUBE = (() => { const s = Math.SQRT1_2, g = [[0, 0, 0, 1]], vu = new Set(), cle = q => AXES.slice(0, 5).map(a => tourner(q, a).map(x => Math.round(x)).join()).join(';'); vu.add(cle(g[0])); for (let i = 0; i < g.length; i++) for (const r of [[s, 0, 0, s], [0, s, 0, s], [0, 0, s, s]]) { const q = unite(mul(r, g[i])), k = cle(q); if (!vu.has(k)) { vu.add(k); g.push(q); } } return g; })();
// peinture qui met `valeur` sur la face `face` du cube ; quatre choix, pour que le dé ne soit pas toujours tourné pareil
export const peindre = (face, valeur, n) => { const a = AXES[VALEURS.indexOf(valeur)], c = CUBE.filter(q => { const r = tourner(q, a), b = AXES[face]; return Math.abs(r[0] - b[0]) + Math.abs(r[1] - b[1]) + Math.abs(r[2] - b[2]) < .01; }); return c[n % c.length]; };

function choc(A, B, c, n, prof, sons, t) { // impulsion au point c, normale n vers A ; B absent : l'assiette
  const ra = [c[0] - A.p[0], c[1] - A.p[1], c[2] - A.p[2]], rb = B && [c[0] - B.p[0], c[1] - B.p[1], c[2] - B.p[2]], va = A.v, wa = A.w;
  let vx = va[0] + wa[1] * ra[2] - wa[2] * ra[1], vy = va[1] + wa[2] * ra[0] - wa[0] * ra[2], vz = va[2] + wa[0] * ra[1] - wa[1] * ra[0];
  if (B) { const v = B.v, w = B.w; vx -= v[0] + w[1] * rb[2] - w[2] * rb[1]; vy -= v[1] + w[2] * rb[0] - w[0] * rb[2]; vz -= v[2] + w[0] * rb[1] - w[1] * rb[0]; }
  const vn = vx * n[0] + vy * n[1] + vz * n[2], k = (r, d) => { const x = r[1] * d[2] - r[2] * d[1], y = r[2] * d[0] - r[0] * d[2], z = r[0] * d[1] - r[1] * d[0]; return 1 + IN * (x * x + y * y + z * z); }, kn = k(ra, n) + (B ? k(rb, n) : 0);
  const pousse = Math.min(3, Math.max(0, prof - .004) * 60), j = Math.max(0, (-vn * (vn < -2.2 ? 1 + (B ? .42 : .40) : 1) + pousse) / kn); if (j <= 0) return;
  const ap = (o, r, s, x, y, z) => { o.v[0] += s * x; o.v[1] += s * y; o.v[2] += s * z; o.w[0] += s * IN * (r[1] * z - r[2] * y); o.w[1] += s * IN * (r[2] * x - r[0] * z); o.w[2] += s * IN * (r[0] * y - r[1] * x); };
  let tx = vx - vn * n[0], ty = vy - vn * n[1], tz = vz - vn * n[2]; const vt = Math.sqrt(tx * tx + ty * ty + tz * tz); let f = 0;
  if (vt > 1e-5) { tx /= vt; ty /= vt; tz /= vt; const d = [tx, ty, tz]; f = -Math.min((B ? .25 : .34) * j, vt / (k(ra, d) + (B ? k(rb, d) : 0))); }
  const x = j * n[0] + f * tx, y = j * n[1] + f * ty, z = j * n[2] + f * tz; ap(A, ra, 1, x, y, z); if (B) ap(B, rb, -1, x, y, z);
  if (vn < -2.2) { const s = sons[sons.length - 1], g = B ? 'de' : 'bois'; if (s && s.g === g && t - s.t < .035) s.f = Math.max(s.f, -vn); else sons.push({ t, f: -vn, g, x: c[0] }); }
}
function assiette(o, sons, t) { const { fond, bord, haut } = ASSIETTE, L = bord - fond;
  for (const c of COINS) { const d = tourner(o.q, c), x = o.p[0] + d[0], y = o.p[1] + d[1], z = o.p[2] + d[2], r = Math.sqrt(x * x + z * z); let n = [0, 1, 0], e = y; if (r > fond) { const u = (r - fond) / L, h = haut * u * u, p = 2 * haut * u / L, m = 1 / Math.sqrt(1 + p * p); n = [-p * m * x / r, m, -p * m * z / r]; e = (y - h) * m; } if (e < R) choc(o, null, [x - n[0] * R, y - n[1] * R, z - n[2] * R], n, R - e, sons, t); } }
function entre(A, B, sons, t) { const dx = A.p[0] - B.p[0], dy = A.p[1] - B.p[1], dz = A.p[2] - B.p[2]; if (dx * dx + dy * dy + dz * dz > 2.6) return;
  for (const [P, Q] of [[A, B], [B, A]]) { const qi = inverse(Q.q), h = D - R; for (const c of TOUS) { const w = tourner(P.q, c), x = P.p[0] + w[0], y = P.p[1] + w[1], z = P.p[2] + w[2], l = tourner(qi, [x - Q.p[0], y - Q.p[1], z - Q.p[2]]), g = l.map(v => Math.max(-h, Math.min(h, v))), e = [l[0] - g[0], l[1] - g[1], l[2] - g[2]], m = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]); if (m >= 2 * R) continue; let n, p; if (m > 1e-6) { n = [e[0] / m, e[1] / m, e[2] / m]; p = 2 * R - m; } else { let i = 0; for (let k = 1; k < 3; k++) if (Math.abs(l[k]) > Math.abs(l[i])) i = k; n = [0, 0, 0]; n[i] = l[i] < 0 ? -1 : 1; p = 2 * R + h - Math.abs(l[i]); } n = tourner(Q.q, n); P.dort = Q.dort = false; choc(P, Q, [x - n[0] * R, y - n[1] * R, z - n[2] * R], n, p, sons, t); } } }
const copie = o => ({ p: o.p.slice(), q: o.q.slice(), v: o.v.slice(), w: o.w.slice() });
// fait tomber les dés jusqu'à l'arrêt. Rend les images de chacun et les chocs, ou rien si la chute ne convient pas
export function tomber(dep, maxi) { const O = dep.map(copie); O.forEach((o, k) => { o.dort = k > 0 && o.v[0] * o.v[0] + o.v[1] * o.v[1] + o.v[2] * o.v[2] + o.w[0] * o.w[0] + o.w[1] * o.w[1] + o.w[2] * o.w[2] < .5; }); const im = O.map(o => [copie(o)]), sons = [], N = Math.round(maxi / DT); let calme = 0, i = 0;
  for (; i < N; i++) { const t = i * DT; for (const o of O) if (!o.dort) { o.v[1] -= G * DT; for (let c = 0; c < 3; c++) { o.w[c] *= .9985; o.v[c] *= .9997; } }
    for (let k = 0; k < 2; k++) { for (let a = 0; a < O.length; a++) for (let b = 0; b < a; b++) if (!O[a].dort || !O[b].dort) entre(O[a], O[b], sons, t); for (const o of O) if (!o.dort) assiette(o, sons, t); }
    let vit = 0; for (const o of O) if (!o.dort) { for (let c = 0; c < 3; c++) o.p[c] += o.v[c] * DT; const r = mul([o.w[0] * DT / 2, o.w[1] * DT / 2, o.w[2] * DT / 2, 0], o.q); o.q = unite([o.q[0] + r[0], o.q[1] + r[1], o.q[2] + r[2], o.q[3] + r[3]]); vit = Math.max(vit, o.v[0] * o.v[0] + o.v[1] * o.v[1] + o.v[2] * o.v[2] + .2 * (o.w[0] * o.w[0] + o.w[1] * o.w[1] + o.w[2] * o.w[2])); if (o.p[0] * o.p[0] + o.p[2] * o.p[2] > 14 && i > 90) return null; }
    if ((i + 1) % PAS === 0) im.forEach((l, k) => l.push(copie(O[k])));
    calme = vit < .35 ? calme + 1 : 0; if (calme > 24) break; }
  tomber.pas += i * O.length * O.length;
  if (i >= N) return null;
  for (const o of O) if (dessus(o.q).droit < .9985 || o.p[1] > .53 || o.p[1] < .46) return null; // à plat, sur le fond, jamais l'un sur l'autre
  for (let a = 0; a < O.length; a++) for (let b = 0; b < a; b++) { const x = O[a].p[0] - O[b].p[0], z = O[a].p[2] - O[b].p[2]; if (x * x + z * z < 2.05) return null; }
  return { im, sons, duree: (im[0].length - 1) / CADENCE }; }
/* lance le dé `i`. autres : dés déjà partis, dans leur état présent { p, q, v, w, face } (face : celle qui doit finir dessus, suite : ses images à venir). depuis : endroit d'où part la main */
export function lancer(g, depuis, autres) { const r = hasard(g), e = (a, b) => a + (b - a) * r(); let secours = null, seul = false; tomber.pas = 0;
  for (let n = 0, m0 = 0; m0 < 90; n++) { seul = seul || n >= 90 || tomber.pas > 90000; if (seul) m0++; // au-delà d'un certain travail, le dé tombe sans toucher les autres
     const L = Math.sqrt(depuis[0] * depuis[0] + depuis[2] * depuis[2]), ux = -depuis[0] / L, uz = -depuis[2] / L, d = e(-.55, .55), cx = ux - uz * d, cz = uz + ux * d, m = 1 / Math.sqrt(cx * cx + cz * cz), vit = e(9, 14.5);
    const dep = { p: [-ux * 2.9, e(2.4, 3.), -uz * 2.9], q: unite([e(-1, 1), e(-1, 1), e(-1, 1), e(-1, 1)]), v: [cx * m * vit, e(-3, 2), cz * m * vit], w: [cz * m * e(9, 22) + e(-6, 6), e(-9, 9), -cx * m * e(9, 22) + e(-6, 6)] };
    const s = tomber([dep, ...(seul ? [] : autres)], n < 60 ? 1.6 : 2.1); if (!s || s.duree < .75 || s.duree > (n < 60 ? 1.6 : 2.1)) continue; const fin = s.im.map(l => l[l.length - 1]);
    if (!seul) { if (autres.some((a, k) => dessus(fin[k + 1].q).face !== a.face)) continue; } else { const f = fin[0]; if (autres.some(a => { const x = (a.fin || a.p)[0] - f.p[0], z = (a.fin || a.p)[2] - f.p[2]; return x * x + z * z < 2.1; })) continue; s.seul = true; if (autres.some(a => s.im[0].some((f, i) => { const o = a.suite ? a.suite[Math.min(i, a.suite.length - 1)].p : a.p, x = o[0] - f.p[0], y = o[1] - f.p[1], z = o[2] - f.p[2]; return x * x + y * y + z * z < 1.7; }))) { secours = secours || { ...s, essais: n + 1, face: dessus(f.q).face }; continue; } }
    return { ...s, essais: n + 1, face: dessus(fin[0].q).face }; }
  return secours; }
