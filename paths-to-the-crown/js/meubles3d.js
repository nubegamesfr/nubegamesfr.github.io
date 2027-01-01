/* Les meubles et objets de la salle, réunis en UN seul dessin, et leurs ombres au sol en un second.
   Chaque point porte sa teinte, sa matière et le meuble qui peut s'effacer. Les objets ajoutés ici (écus, lances, tonneaux, chandeliers) sont construits en code, lumière peinte dans les points. */
import { SOL, GRAIN } from './murs3d.js?v=1.0.0';
const AUTO = 0, BOIS = 2, TISSU = 3, METAL = 4, FEU = 5;
export function meubles({ THREE, v, grain, doses }) {
  const V = THREE.Vector3, U = { tGrain: grain, dObjets: doses.objets, dFondu: v(new V(1, 1, 1)), dBougies: v([new V(), new V(), new V(), new V()]), dFlamme: v(new V(1.05, .46, .15)), tOmbres: v(null), tAtlas: v(null) };
  const TETE_V = '#include <common>\nattribute vec3 aTeinte; attribute vec2 aSorte; uniform vec3 dFondu; varying vec3 vTeinte, vP; varying vec2 vU; varying float vSorte, vFond;', FIN_V = '#include <project_vertex>\nvFond = aSorte.y < -.5 ? 1. : aSorte.y < .5 ? dFondu.x : aSorte.y < 1.5 ? dFondu.y : dFondu.z; if (vFond < .01) gl_Position = vec4(0., 0., 2., 1.); vTeinte = aTeinte; vSorte = aSorte.x; vP = position; vU = uv;';
  const mat = new THREE.MeshBasicMaterial(); mat.defines = {};
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', TETE_V).replace('#include <project_vertex>', FIN_V);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTeinte, vP; varying vec2 vU; varying float vSorte, vFond; uniform sampler2D tAtlas; uniform float dObjets; uniform vec3 dBougies[4], dFlamme;` + GRAIN).replace('#include <map_fragment>', `
if (vFond < .99 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > vFond) discard;
vec3 c = vU.x < -.5 ? vec3(1.) : texture2D(tAtlas, vU).rgb; c *= vTeinte;
#ifdef DETAIL
vec3 px = dFdx(vP), py = dFdy(vP), n = normalize(cross(px, py)), b = abs(n); float fin = max(length(px), length(py)), nv = max(0., log2(fin * 30.));
// le fil du bois suit la hauteur sur les montants, la largeur sur les plateaux
vec2 u = b.y > .62 ? vP.xz : b.x > b.z ? vP.yz : vP.yx; vec3 g = textureLod(tGrain, u * .036, nv - .7).rgb * 2., g2 = textureLod(tGrain, u.yx * .145 + .37, nv + 1.32).rgb * 2.;
float rouge = smoothstep(2.0, 3.2, c.r / max(c.g, .003)) * step(vSorte, .5), pale = smoothstep(.45, .8, c.b / max(c.r, .01)) * smoothstep(.16, .30, c.r) * step(vSorte, .5), or = smoothstep(.16, .34, c.r) * smoothstep(.30, .12, c.b / max(c.r, .01)) * step(vSorte, .5); int m = int(vSorte + .5);
float gr = m == 1 ? g.r * g2.r : m == 3 ? g2.b * g.b : m == 4 ? mix(1., g2.r, .35) : m == 5 ? 1. : m == 2 ? g.g * mix(1., g2.g, .4) : mix(mix(g.g * mix(1., g2.g, .4), g2.b * g.b, rouge), mix(1., g2.r, .35), or);
gr = mix(gr, mix(1., g.b, .5), pale); c *= mix(1., gr, .5);
if (m != 5) { vec3 l = vec3(0.); for (int i = 0; i < 4; i++) { vec3 L = dBougies[i] - vP; float d2 = dot(L, L); l += dFlamme * (.25 + .75 * max(0., dot(n, L) / sqrt(d2))) / (1. + d2 * .011); } float creux = smoothstep(.55, 1.5, gr); c += (c * 1.3 + .010 * vTeinte) * l * (.45 + 1.1 * creux); }
#endif
diffuseColor.rgb = c * (vSorte > 4.5 ? 1. : dObjets);`); };
  mat.customProgramCacheKey = () => 'salle-meubles';
  const ombre = new THREE.MeshBasicMaterial({ color: '#07040f', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  ombre.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', TETE_V).replace('#include <project_vertex>', FIN_V); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTeinte; varying vec2 vU; varying float vFond; uniform sampler2D tOmbres;').replace('#include <alphamap_fragment>', 'float ta = texture2D(tOmbres, vU).g, tr = 1. - smoothstep(.15, 1., length(vU + 3.)); diffuseColor.a *= (vU.x < -1. ? tr : ta) * vTeinte.x * vFond;'); }; ombre.customProgramCacheKey = () => 'salle-ombres';
  // ---------- assemblage ----------
  const SOLEIL = new V(-.62, .50, -.60).normalize(), n = new V(), p = new V(), N3 = new THREE.Matrix3(); let L = null, O = null;
  const vide = () => ({ pos: [], uv: [], tei: [], sor: [], idx: [] });
  const grille = T => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T.uv, 2)); g.setAttribute('aTeinte', new THREE.Float32BufferAttribute(T.tei, 3)); g.setAttribute('aSorte', new THREE.Float32BufferAttribute(T.sor, 2)); g.setIndex(T.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(T.idx, 1) : new THREE.Uint16BufferAttribute(T.idx, 1)); return g; };
  // un objet en code : couleur (fixe ou selon le point), matière, clarté ; la lumière de la salle est calculée une fois pour toutes
  function pose(g, m, couleur, sorte, clair = 1) {
    const P = g.attributes.position, N = g.attributes.normal, b = L.pos.length / 3, x = g.index; N3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const c = typeof couleur === 'function' ? couleur(p.x, p.y, p.z, i) : couleur; p.applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); L.pos.push(p.x, p.y, p.z); L.uv.push(-1, -1);
      const s = sorte === FEU ? 0 : Math.max(0, n.dot(SOLEIL)) ** .8, h = .5 + .5 * n.y, ecl = sorte === METAL ? .55 + .45 * Math.sin(n.y * 5 + 1.2 + n.x * 2.2) + 2.2 * Math.max(0, n.x * -.46 + n.y * .62 - n.z * -.63) ** 14 + 2.6 * Math.max(0, n.x * .78 + n.y * .33 + n.z * .53) ** 22 + 1.2 * Math.max(0, n.x * -.72 + n.y * .2 + n.z * .66) ** 16 : 1, pied = sorte === FEU ? 1 : .55 + .45 * Math.min(1, Math.max(0, (p.y - SOL) / 6)); L.tei.push(...(sorte === FEU ? c : [c[0] * clair * ecl * pied * (.30 + .22 * h + 1.15 * s), c[1] * clair * ecl * pied * (.27 + .20 * h + .72 * s), c[2] * clair * ecl * pied * (.40 + .30 * h + .42 * s)])); L.sor.push(sorte, -1); }
    if (x) for (let i = 0; i < x.count; i++) L.idx.push(b + x.getX(i)); else for (let i = 0; i < P.count; i++) L.idx.push(b + i); g.dispose();
  }
  const tour = (P, seg) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), seg), en = (x, y, z, ry = 0, e = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V(e, e, e));
  function rond(x, z, r, a, y = .12, et = 1) { const b = O.pos.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { O.pos.push(x + i * r * et, y, z + j * r); O.uv.push(-3 + i, -3 + j); O.tei.push(a, a, a); O.sor.push(0, -1); } O.idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  const doux = (P, n) => new THREE.SplineCurve(P.map(q => new THREE.Vector2(...q))).getPoints(n).map(q => [Math.max(0, q.x), q.y]); // profil arrondi
  const LAITON = [.34, .19, .065], FER = [.10, .095, .115], CHENE = [.20, .105, .055], ETAIN = [.115, .10, .095];
  function chandelier(x, z, e, ry) { // même profil que l'ancien modèle
    pose(tour([[2.72, 0], [2.75, .25], [2.1, .55], [.9, .8], [.56, 1], [.41, 4.25], [.38, 9], [.42, 12.5], [.55, 13.5], [.84, 13.75], [.56, 14.1], [.42, 15], [.32, 22.25], [.38, 25.25], [.61, 26.5], [1.18, 27], [1.33, 27.4], [.3, 27.5]], 12), en(x, SOL, z, ry, e), LAITON, METAL, .72);
    pose(tour([[.36, 27.5], [.37, 29.6], [.1, 29.7]], 8), en(x, SOL, z, ry, e), (a, y) => { const k = (y - 27.5) / 2.2; return [.55 + .6 * k, .30 + .34 * k, .12 + .12 * k]; }, FEU); pose(tour([[0, 29.7], [.24, 30.1], [.16, 30.6], [0, 31.2]], 6), en(x, SOL, z, 0, e), [2.4, 1.5, .55], FEU); rond(x, z, 4.6, .55, SOL + .12); }
  // écu : champ et meuble en couleurs pleines, bord de fer
  const bas = x => .6 - 4.8 * Math.sqrt(Math.max(0, 1 - (Math.abs(x) / 3) ** 1.8)), XS = [-3, -2.4, -1.6, -.75, 0, .75, 1.6, 2.4, 3], YS = [3.6, 1.7, .5, -5];
  function ecu(m, c1, c2, motif) {
    for (const bord of [1, 0]) { const P = [], C = [], e = bord ? 1.1 : 1, z = x => (bord ? .62 : .95) - .085 * x * x;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const a = XS[i], b = XS[i + 1], x = (a + b) / 2, y0 = YS[j], f = (q, y) => [q * e, Math.max(y, bas(q)) * e, z(q)], q = [f(a, y0), f(a, YS[j + 1]), f(b, YS[j + 1]), f(b, y0)], pal = Math.abs(x) < .75, fasce = j === 1, t = motif === 'croix' ? pal || fasce : motif === 'chef' ? j === 0 : motif === 'pal' ? pal : motif === 'parti' ? x > 0 : motif === 'ecartele' ? (x > 0) !== (j > 0) : fasce; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); C.push(bord ? FER : t ? c2 : c1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); pose(g, m, (x, y, zz, i) => C[i], bord ? METAL : BOIS, 1.25); }
  }
  const GUEULES = [.30, .022, .030], AZUR = [.030, .065, .26], SINOPLE = [.030, .15, .055], OR = [.46, .27, .055], ARGENT = [.42, .38, .36], SABLE = [.035, .028, .045];
  const BLASONS = [[GUEULES, OR, 'croix'], [AZUR, ARGENT, 'chef'], [OR, SABLE, 'pal'], [SINOPLE, ARGENT, 'fasce'], [ARGENT, GUEULES, 'parti'], [AZUR, OR, 'ecartele']];
  function trophee(q, i) { const ry = Math.atan2(q.nx, q.nz), base = en(q.x + q.nx * 3.5, -.6, q.z + q.nz * 3.5, ry); for (const s of [-1, 1]) { const m = base.clone().multiply(en(0, -.5, -.05 + s * .12, 0, 1, 0, s * .44)); pose(new THREE.CylinderGeometry(.17, .2, 19, 6, 1), m, CHENE, BOIS, 1.3); pose(new THREE.ConeGeometry(.5, 2.1, 4).translate(0, 10.4, 0), m, ETAIN, METAL, 1.2); } ecu(base, ...BLASONS[i % BLASONS.length]); }
  function tonneau(x, z, e, ry) { const P = []; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push([3.35 + .95 * Math.sin(Math.PI * t), t * 10.4]); } const g = tour([[3.1, 0], ...P, [3.05, 10.4], [3.0, 9.9], [0, 9.9]], 18), cercle = y => [.9, 2.6, 7.8, 9.5].some(c => Math.abs(y - c) < .01);
    pose(g, en(x, SOL, z, ry, e), (a, y, c) => { const k = Math.sin(Math.round(Math.atan2(a, c) * 2.86) * 7.3) * .5 + .5; return CHENE.map(w => w * (.72 + .5 * k)); }, BOIS, 1.1); for (const y of [.9, 2.7, 7.7, 9.5]) { const r = 3.35 + .95 * Math.sin(Math.PI * y / 10.4) + .09; pose(new THREE.CylinderGeometry(r, r, .55, 18, 1, true), en(x, SOL + y * e, z, ry, e), FER, METAL, 1.25); } rond(x + 1.6, z + 1.2, 6.6 * e, .8, SOL + .12); }
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat), sombre = new THREE.Mesh(new THREE.BufferGeometry(), ombre); mesh.name = 'meubles'; sombre.name = 'ombres'; mesh.frustumCulled = sombre.frustumCulled = false; sombre.renderOrder = -3; let places = [];
  return { mesh, sombre, U, places: () => places,
    matieres(atlas, ombres, q) { if (U.tAtlas.value) U.tAtlas.value.dispose(); U.tAtlas.value = atlas; if (!U.tOmbres.value) U.tOmbres.value = ombres; mat.defines = q ? {} : { DETAIL: '' }; mat.needsUpdate = true; },
    // tout est remis en place quand la table ou l'écran change de taille
    assembler(G, { k, dz, DZ, feux, piles, HAUTS, contacts, cadre }) {
      L = vide(); O = vide(); places = []; const dv = dz - DZ;
      for (const [nom, e] of Object.entries(G)) for (const [sx, sz] of nom === 'pied' ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[0, 0]]) {
        const [cx, cz] = e.centre, pied = nom === 'pied', x = pied ? sx * Math.abs(cx) : cx, y = SOL, z = pied ? sz * (dz - 3.8) : Math.abs(cz) > 20 ? cz + Math.sign(cz) * dv : cz * dz / DZ, ey = pied ? (-SOL - 2.4 / k) / e.haut : 1, h = HAUTS.indexOf(nom), b = L.pos.length / 3, t = e.teinte || [1, 1, 1], f = e.sombre * e.plein, N = e.pos.length / 3; places.push({ x, z, h });
        for (let i = 0; i < N; i++) { L.pos.push(x + e.pos[i * 3] * e.ech, y + e.pos[i * 3 + 1] * e.ech * ey, z + e.pos[i * 3 + 2] * e.ech); L.uv.push(e.uv[i * 2], e.uv[i * 2 + 1]); L.tei.push(t[0] * f, t[1] * f, t[2] * f); L.sor.push(AUTO, h); } for (const i of e.idx) L.idx.push(b + i);
        const [c, l] = e.case, [x0, x1, z0, z1] = e.o4, o = O.pos.length / 3, op = .72, yo = y + .12; for (const [i, j] of [[0, 1], [1, 1], [0, 0], [1, 0]]) { O.pos.push(x + (i ? x1 : x0), yo, z + (j ? z0 : z1)); O.uv.push((c + i) / 4, (1 - l + j) / 2); O.tei.push(op, op, op); O.sor.push(0, h); } O.idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      }
      const loin = (x, z, d) => places.every(q => Math.hypot(q.x - x, q.z - z) > d); chandelier(-47, -50 - dv, 1, 0); feux.forEach(([x, z, i]) => chandelier(x, z, .96 + .08 * (i * .618 % 1), i * 1.7)); for (const [x, z, r, a] of contacts) rond(x, z, r * 1.12, a, .768 / k);
      piles.forEach((q, i) => { trophee(q, i); if (i % 2) return; const a = (u, w) => [q.x + q.nz * u + q.nx * w, q.z - q.nx * u + q.nz * w], [x, z] = a(8.5, 7); if (!loin(x, z, 17)) return; tonneau(x, z, 1, i); const c = a(1.2, 10.5), d = a(12, 13.8); tonneau(...c, .84, i + 2); if (i % 4 === 0) tonneau(...d, .62, i + 4); });
      mesh.geometry.dispose(); sombre.geometry.dispose(); mesh.geometry = grille(L); sombre.geometry = grille(O); L = O = null;
      U.dBougies.value.forEach((b, i) => b.set((i % 2 ? 1 : -1) * (cadre[0] / 2 + 1 + 7.6 * k * .2) / k, 4.4 / k, (i < 2 ? -.41 : .19) * cadre[1] / k));
    } };
}
