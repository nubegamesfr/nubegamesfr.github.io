// Toutes les betes au sol se connaissent : troupeaux, vaches, renard, oiseaux poses, grenouilles. Aucune ne fait un pas qui la ferait entrer dans une autre.
// Une bete = un segment epais, du museau a la queue (longueur et largeur du modele, en part de sa taille). Ceux qui sont en l'air ou sous l'eau ne comptent pas.
const FORME = { vache: [.95, .29], cheval: [.92, .24], mouton: [.95, .36], cerf: [.90, .20], bouquetin: [.92, .26], canard: [.95, .40], heron: [.5, .3], grenouille: [.8, .6], corbeau: [.8, .3], renard: [.9, .2] };
const MARGE = .015, groupes = {}; export const declarer = (nom, listes) => { groupes[nom] = listes; }; // listes() rend un tableau de tableaux de betes
const forme = o => FORME[o.nom || 'vache'], demi = o => forme(o)[1] * o.s / 2, moitie = o => (forme(o)[0] - forme(o)[1]) * o.s / 2, famille = o => o.mere || (o.trace ? o : null);
const but = o => o.clip === 'Saut' && o.vers ? [o.vers[0], o.vers[2]] : o.but ? [o.but[0] === undefined ? o.but.x : o.but[0], o.but[1] === undefined ? o.but.z : o.but[1]] : null;
const point = (x, z, o, ox, oz) => { const s = Math.sin(o.cap), c = Math.cos(o.cap), h = moitie(o), dx = x - ox, dz = z - oz, t = Math.max(-h, Math.min(h, dx * s + dz * c)); return Math.hypot(dx - s * t, dz - c * t); };
const segments = (x, z, cap, h, o, ox, oz) => { // distance entre deux betes, de ligne de dos a ligne de dos
  const s = Math.sin(cap), c = Math.cos(cap), S = Math.sin(o.cap), C = Math.cos(o.cap), H = moitie(o), dx = ox - x, dz = oz - z, det = C * s - S * c;
  if (Math.abs(det) > 1e-4) { const t = (dx * C - dz * S) / det, u = (dx * c - dz * s) / det; if (Math.abs(t) <= h && Math.abs(u) <= H) return 0; }
  let m = 9; for (const k of [-1, 1]) { m = Math.min(m, point(x + s * h * k, z + c * h * k, o, ox, oz)); const ax = ox + S * H * k - x, az = oz + C * H * k - z, t = Math.max(-h, Math.min(h, ax * s + az * c)); m = Math.min(m, Math.hypot(ax - s * t, az - c * t)); } return m; };
function pour(a, x, z, r, f) { // chaque bete a moins de r ; un oiseau sur le point de se poser compte deja la ou il arrive
  for (const k in groupes) for (const l of groupes[k]()) for (const o of l) { if (o === a || o.vu < .5 || !forme(o)) continue; let ox = o.x, oz = o.z; if (o.vol) { const p = o.vol.points; if (o.lg - o.d > 2.5) continue; ox = p[p.length - 1].x; oz = p[p.length - 1].z; } if (Math.abs(ox - x) > r || Math.abs(oz - z) > r) continue; f(o, ox, oz); } }
const profondeur = (a, x, z, cap, marge = MARGE) => { const h = moitie(a), w = demi(a), fa = famille(a); let m = 0; pour(a, x, z, 1.1, (o, ox, oz) => { if (fa && famille(o) === fa) return; m = Math.max(m, w + demi(o) + marge - segments(x, z, cap, h, o, ox, oz)); }); return m; };
// ce pas ou ce demi-tour la ferait-il entrer dans une autre ? S'eloigner reste toujours permis : aucune bete ne reste coincee
export const heurte = (a, x, z, cap = a.cap, cap0 = a.cap) => { const p = profondeur(a, x, z, cap); return p > 0 && p > profondeur(a, a.x, a.z, cap0) + 1e-6; };
// un rond libre de rayon r, et que personne d'autre ne vise
export const place = (a, x, z, r) => { let ok = true; pour(a, x, z, 9, (o, ox, oz) => { if (!ok || a && famille(a) && famille(o) === famille(a)) return; if (Math.abs(ox - x) < 1.1 && Math.abs(oz - z) < 1.1 && point(x, z, o, ox, oz) < r + demi(o)) ok = false; const b = but(o); if (b && Math.hypot(b[0] - x, b[1] - z) < r + moitie(o)) ok = false; }); return ok; };
// le chemin tout droit est-il libre ? ; sauf : son propre troupeau, qui se deplace avec elle
export const passage = (a, x, z, sauf) => { const d = Math.hypot(x - a.x, z - a.z), n = Math.ceil(d / .09), w = demi(a) + MARGE * 2; for (let k = 1; k <= n; k++) { const px = a.x + (x - a.x) * k / n, pz = a.z + (z - a.z) * k / n; let ok = true; pour(a, px, pz, 1.1, (o, ox, oz) => { if (!ok || sauf && sauf.includes(o)) return; const e = point(px, pz, o, ox, oz) - w - demi(o); if (e < 0 && point(a.x, a.z, o, ox, oz) - w - demi(o) > e) ok = false; }); if (!ok) return false; } return true; };
// la plus proche, si elle est a moins de d : pour s'en ecarter
export const voisine = (a, d, sauf) => { let m = null, e = d; pour(a, a.x, a.z, 1.1, (o, ox, oz) => { if (o.nom === sauf) return; const q = segments(a.x, a.z, a.cap, moitie(a), o, ox, oz) - demi(a) - demi(o); if (q < e) { e = q; m = { x: ox, z: oz }; } }); return m; };
export const autour = (a, r) => { const l = []; pour(a, a.x, a.z, r, o => l.push(o)); return l; };
export const libreEn = (x, z, r) => { let ok = true; pour(null, x, z, 1.1, (o, ox, oz) => { if (ok && point(x, z, o, ox, oz) < r + demi(o)) ok = false; }); return ok; };
