// Limites entre deux mers : une vraie ligne tracee d'un bout a l'autre, de cote a cote ou jusqu'au cadre.
// style A : filet de laiton pose dans une rainure. style B : couture peinte entre des mers de bleus differents, nom ecrit sur l'eau, rose des vents.
import * as THREE from '../lib/three/three.module.js';
export function teintesDeMer(st, reg, w, h, px, flou) { // une valeur par mer, jamais la meme pour deux voisines ; le passage de l'une a l'autre est fondu sous la ligne
  const S = st.map.seas, c = []; S.forEach((s, i) => { const pris = (s.adjS || []).map(j => c[j]); let k = 0; while (pris.includes(k)) k++; c[i] = k % 4; });
  const v = new Float32Array(w * h).fill(-1), file = []; for (let i = 0; i < v.length; i++) if (reg[i] < 0) { v[i] = c[-reg[i] - 1] / 3; file.push(i); }
  for (let q = 0; q < file.length; q++) { const i = file[q], x = i % w; for (const k of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (k >= 0 && k < v.length && v[k] < 0) { v[k] = v[i]; file.push(k); } }
  return flou(v, w, h, Math.max(1, Math.round(.8 / px)));
}
function tracer(reg, w, h) { // suites de coins de pixels qui separent deux mers
  const L = w + 1, V = new Map(), lier = (a, b) => { (V.get(a) || V.set(a, []).get(a)).push(b); (V.get(b) || V.set(b, []).get(b)).push(a); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = reg[y * w + x]; if (r >= 0) continue; if (x < w - 1) { const s = reg[y * w + x + 1]; if (s < 0 && s !== r) lier(y * L + x + 1, (y + 1) * L + x + 1); } if (y < h - 1) { const s = reg[(y + 1) * w + x]; if (s < 0 && s !== r) lier((y + 1) * L + x, (y + 1) * L + x + 1); } }
  const vu = new Set(), cle = (a, b) => a < b ? a + ':' + b : b + ':' + a, l = [], suivre = (a, b) => { const c = [a]; let p = a, n = b; for (;;) { vu.add(cle(p, n)); c.push(n); const v = V.get(n); if (v.length !== 2 || n === a) break; const s = v[0] === p ? v[1] : v[0]; if (vu.has(cle(n, s))) break; p = n; n = s; } return c; };
  for (const [a, v] of V) if (v.length !== 2) for (const b of v) if (!vu.has(cle(a, b))) l.push(suivre(a, b));
  for (const [a, v] of V) for (const b of v) if (!vu.has(cle(a, b))) l.push(suivre(a, b)); // boucles fermees
  return { l, V, L };
}
export function creerLimites(M, style, O) { // M : monde (reg, w, h, px, W, H, st) ; O : tBrosse, nom(i), cap
  const { reg, w, h, px, W, H, st } = M, g = new THREE.Group(); g.name = 'limites'; if (!style) return g;
  const { l, V, L } = tracer(reg, w, h), larg = style === 'A' ? .24 : .13, P = [], UV = [], I = [], noeuds = [];
  for (const c of l) {
    if (c.length < 5) continue; const p = c.map(k => [(k % L) * px - W / 2, (k / L | 0) * px - H / 2]), n = p.length, ferme = c[0] === c[n - 1];
    for (let t = 0; t < 140; t++) { let av = p[0]; for (let i = 1; i < n - 1; i++) { const q = p[i], s = p[i + 1]; p[i] = [q[0] * .5 + (av[0] + s[0]) * .25, q[1] * .5 + (av[1] + s[1]) * .25]; av = q; } }
    const bout = (k, a, b) => { const x = k % L, y = k / L | 0, d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; if (V.get(k).length > 2) { noeuds.push(a); return null; } const cadre = x < 3 || y < 3 || x > w - 3 || y > h - 3, ux = (a[0] - b[0]) / d, uz = (a[1] - b[1]) / d; let e = 1.4; if (!cadre) { let mieux = null; for (let k = 0; k < 32; k++) { const t = k * Math.PI / 16, cx = Math.cos(t), cz = Math.sin(t), vers = 1.4 - .4 * (cx * ux + cz * uz); for (let r = .06; r < 1.3; r += .05) { const X = Math.round((a[0] + cx * r + W / 2) / px), Y = Math.round((a[1] + cz * r + H / 2) / px); if (X < 0 || Y < 0 || X >= w || Y >= h) break; if (M.cote[Y * w + X] > .12) { if (!mieux || r * vers < mieux[2]) mieux = [a[0] + cx * r, a[1] + cz * r, r * vers]; break; } } } return mieux; } // la ligne rejoint la terre la plus proche, dans son elan
      return [a[0] + (a[0] - b[0]) / d * e, a[1] + (a[1] - b[1]) / d * e]; };
    let q = p.filter((_, i) => i % 3 === 0 || i === n - 1); if (!ferme) { const m = Math.min(q.length - 1, 4), a = bout(c[0], q[0], q[m]), b = bout(c[n - 1], q[q.length - 1], q[q.length - 1 - m]); if (a) q.unshift(a); if (b) q.push(b); }
    let s = 0; const d0 = P.length / 3; q.forEach((a, i) => { const u = q[Math.max(0, i - 1)], v = q[Math.min(q.length - 1, i + 1)], tx = v[0] - u[0], tz = v[1] - u[1], k = Math.hypot(tx, tz) || 1; if (i) s += Math.hypot(a[0] - q[i - 1][0], a[1] - q[i - 1][1]);
      for (const c of [-1, 1]) { P.push(a[0] - tz / k * larg * c, .014, a[1] + tx / k * larg * c); UV.push(c, s); } if (i) { const j = d0 + i * 2; I.push(j - 2, j - 1, j, j, j - 1, j + 1); } });
  }
  if (!P.length) return g;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setIndex(I);
  const mat = (rond) => { const m = new THREE.MeshStandardMaterial({ roughness: .5, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = s => { s.uniforms.tBrosse = O.tBrosse; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = uv; vP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tBrosse; varying vec2 vL; varying vec3 vP;').replace('#include <color_fragment>', `#include <color_fragment>
        float x = ${rond ? 'length(vL) * 1.0' : 'abs(vL.x)'}, b = texture2D(tBrosse, vP.xz * .55).r, b2 = texture2D(tBrosse, vP.zx * 1.7).g, bord = fwidth(x) * 1.2 + .02;
        ${style === 'A' ? `float laiton = 1. - smoothstep(.40 - bord, .40 + bord, x), creux = 1. - smoothstep(.55, 1., x); float jour = ${rond ? '.5 - .5 * (vL.x + vL.y)' : '.5 - .5 * vL.x / .4'};
        vec3 or = mix(vec3(.50, .27, .05), vec3(1.25, .86, .26), smoothstep(.1, .9, b * .55 + jour * .45)); or += vec3(.95, .80, .45) * smoothstep(.55, .85, jour) * smoothstep(.35, .7, b2) * (1. - smoothstep(.2, .4, x));
        diffuseColor = vec4(mix(vec3(.006, .006, .016), or, laiton), max(laiton, creux * .95));` : `float f = 1. - smoothstep(.50 + .14 * b - bord - .10, .50 + .14 * b + bord + .10, x); diffuseColor = vec4(mix(vec3(.30, .42, .50), vec3(.58, .66, .66), b2), f * (.34 + .26 * b));`}`); };
    m.customProgramCacheKey = () => 'limite' + style + (rond ? 'r' : ''); return m; };
  const r = new THREE.Mesh(geo, mat(false)); r.receiveShadow = true; r.renderOrder = 1; g.add(r);
  if (style === 'A') { const fait = []; for (const a of noeuds) { if (fait.some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < .3)) continue; fait.push(a); const c = new THREE.CircleGeometry(.30, 28).rotateX(-Math.PI / 2), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 - 1, 1 - uv.getY(i) * 2); c.translate(a[0], .018, a[1]); const m = new THREE.Mesh(c, mat(true)); m.receiveShadow = true; m.renderOrder = 2; g.add(m); } }
  if (style === 'B') noms(M, g, O);
  return g;
}
// le nom de chaque mer, la ou il y a la place, hors du chemin des navires
function noms(M, g, O) {
  const { reg, w, h, px, W, H, st, ancres } = M, p = Math.max(1, Math.round(.22 / px)), co = Math.cos(O.cap), si = Math.sin(O.cap), libre = (n, X, Z, a, b) => { for (let v = -2; v <= 2; v++) for (let u = -6; u <= 6; u++) { const du = u / 6 * a, dv = v / 2 * b, x = Math.round((X + du * co + dv * si + W / 2) / px), y = Math.round((Z - du * si + dv * co + H / 2) / px); if (x < 0 || y < 0 || x >= w || y >= h || reg[y * w + x] !== n) return false; if (M.cadreW < W && (Math.abs(x * px - W / 2) > M.cadreW / 2 + .6 || Math.abs(y * px - H / 2) > M.cadreH / 2 + .1)) return false; } return true; };
  const carte = (dessin, L, l, x, z, nom) => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * l / L); dessin(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(L, l).rotateX(-Math.PI / 2), nom ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .8 })); if (nom) { m.name = 'nom de mer'; m.userData.haut = l * .42; m.renderOrder = 7; let k = 1.3; while (k < 2.4 && libre(nom, x, z, L / 1.5 * .8 * (k + .1), l * .5 * (k + .1))) k += .1; m.userData.max = k; }; m.material.userData.net = true; m.position.set(x, .02, z); m.rotation.y = O.cap; m.receiveShadow = true; if (!nom) m.renderOrder = 2; g.add(m); };
  let rose = null; const ecrits = [];
  st.map.seas.forEach((s, i) => { const a = ancres['s' + i]; let mieux = null;
    for (let y = 0; y < h; y += p) for (let x = 0; x < w; x += p) { if (reg[y * w + x] !== -i - 1) continue; const X = x * px - W / 2, Z = y * px - H / 2; for (const t of [4.2, 3.4, 2.7, 2.1]) { if (mieux && t < mieux[2]) break; if (!libre(-i - 1, X, Z, t, t * .2) || (a && Math.abs(a.x - X) < t + .8 && Math.abs(a.z - Z) < t * .2 + .9)) continue; const e = a ? Math.hypot(a.x - X, a.z - Z) : 0; if (!mieux || t > mieux[2] || e < mieux[3]) mieux = [X, Z, t, e]; break; }
}
    if (mieux) ecrits.push(mieux); if (mieux && !window.FOF.reglesTel) carte((c, L, l) => { let t = l * .62; do c.font = '600 ' + (t -= 4) + 'px "Grenze Gotisch", serif'; while (c.measureText(O.nom(i)).width > L * .94); c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(9,16,44,.8)'; c.shadowBlur = l * .16; c.fillStyle = 'rgba(9,16,44,.8)'; for (let q = 0; q < 3; q++) c.fillText(O.nom(i), L / 2, l * .5); c.shadowBlur = 0; c.shadowColor = 'transparent'; c.fillStyle = '#fff0dc'; c.fillText(O.nom(i), L / 2, l * .5); }, mieux[2] * 1.5, mieux[2] * .315, mieux[0], mieux[1], -i - 1); });
  st.map.seas.forEach((q, i) => { const a = ancres['s' + i]; for (let y = 0; y < h; y += p * 2) for (let x = 0; x < w; x += p * 2) { if (reg[y * w + x] !== -i - 1) continue; const X = x * px - W / 2, Z = y * px - H / 2; if (!libre(-i - 1, X, Z, 1.9, 1.9) || (a && Math.hypot(a.x - X, a.z - Z) < 3.2) || ecrits.some(n => Math.abs(n[0] - X) < n[2] + 2 && Math.abs(n[1] - Z) < 2.6)) continue; const e = Math.min(W / 2 - Math.abs(X), H / 2 - Math.abs(Z)) - (Z > 0 ? 1 : 0); if (!rose || e < rose[2]) rose = [X, Z, e]; } });
  if (rose) carte((c, L) => { c.translate(L / 2, L / 2); const R = L * .42; for (const [n, a0, r] of [[4, Math.PI / 4, .62], [4, 0, 1]]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { c.save(); c.rotate(a0 + i * Math.PI / 2); c.beginPath(); c.moveTo(0, -R * r); c.lineTo(s * R * .13, -R * .13); c.lineTo(0, 0); c.closePath(); c.fillStyle = s > 0 ? 'rgba(190,212,214,.46)' : 'rgba(16,26,58,.42)'; c.fill(); c.restore(); } c.strokeStyle = 'rgba(190,212,214,.40)'; c.lineWidth = 6; for (const k of [.46, .52]) { c.beginPath(); c.arc(0, 0, R * k, 0, 6.3); c.stroke(); } }, 2.7, 2.7, rose[0], rose[1]);
}
