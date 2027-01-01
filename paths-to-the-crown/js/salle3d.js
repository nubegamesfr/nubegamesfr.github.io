/* La salle du lobby autour de la table : sol en pierre, tapis, meubles, et les murs (murs3d.js).
   Tout est éclairé d'avance (voir salle/LISEZMOI.md) : aucune lumière ni ombre en plus à calculer. Réglages : FOF.Plateau.salle(true ou false), FOF.Plateau.salle.doses.
   Repère de la pièce : 1 unité = 1 unité de la table de référence (65,3 de large). La pièce suit la largeur de la table, et chaque objet suit le bord le plus proche. */
import { murs, E, SOLEIL_SOL, GRAIN } from './murs3d.js?v=1.0.0';
import { meubles } from './meubles3d.js?v=1.0.0';
import { table } from './table3d.js?v=1.0.0';
import { coffre } from './coffre3d.js?v=1.0.0';
const REF = 65.3, DX = 41.25, DZ = 24.4, SOL = -16, HAUTS = ['trone', 'chaise'];
const lisse = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function decorer({ THREE, LU, plateau, redessiner }) {
  if (!window.FOF.Table) return;
  let scene = null; try { scene = plateau.debug().scene; } catch (e) { /* la scène n'est créée qu'à la première carte */ } if (!scene) return void setTimeout(decorer, 60, { THREE, LU, plateau, redessiner });
  const url = n => new URL('../assets/salle/' + n, import.meta.url).href, v = x => ({ value: x }), V = THREE.Vector3, chargeur = new THREE.TextureLoader();
  const doses = { ombre: v(new V(.50, .46, .74)), soleil: v(new V(2.65, 1.48, .84)), objets: v(1.05), tapis: v(.48), fond: v(new V(.030, .022, .046)) };
  const U = { dDemi: v(new THREE.Vector2(DX, DZ)), dOmbre: doses.ombre, dSoleil: doses.soleil, dFond: doses.fond, dTapis: doses.tapis, dFeu: v(new V(.75, .33, .12)) };
  const grain = v(null), M = murs({ THREE, v, grain, image: (...a) => image(...a) }), B = meubles({ THREE, v, grain, doses }), T = table({ THREE, v, LU, image: (...a) => image(...a) }); Object.assign(doses, M.doses); U.dMurs = M.dMurs; const K = coffre({ THREE, v, image: (...a) => image(...a), meubles: B.U, bois: T.U, vaisselle: T.mat, dMurs: M.dMurs, doses }); U.tGrain = grain;
  const R = new THREE.Group(); R.name = 'piece'; R.visible = false; R.add(M.groupe, B.mesh, B.sombre, T.mesh, K.mesh); scene.add(R);
  let actif = true, monde = null, fine = '', G = null, objets = null, mats = [], tapis = null, sol = null, trav = null;
  const image = (n, couleur, q) => { const t = chargeur.load(url(n + q + '.webp'), redessiner); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = q ? 4 : 16; return t; };
  // lumière du sol et du tapis : ciel violet, soleil des arches, ombre douce de la table et du pied des murs
  const PIECE = `
uniform vec2 dDemi; uniform float dTapis; uniform vec3 dOmbre, dSoleil, dFond, dFeu; varying vec2 vPiece;${SOLEIL_SOL}${GRAIN}
float dLueur(float q, float s) { vec2 f = vec2(mod(s, ${2 * E}.) - ${E}., q - 8.5); float d = 1. / (1. + dot(f, f) * .016); return d * d; } // au pied des chandeliers des murs
float dBoite(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
vec3 dEclairer(vec3 c) { vec2 p = vPiece; float s = smoothstep(-2.6, 2.6, dBoite(p - vec2(18., 13.), dDemi)), creux = mix(.34, 1., smoothstep(-9., 15., dBoite(p, dDemi)));
  float jour = dTaches(p) * s, m = min(min(p.x + dMurs.x, dMurs.y - p.x), min(p.y + dMurs.z, dMurs.w - p.y)), loin = length(p / (dDemi + vec2(90., 88.)));
  #ifdef DETAIL
  vec2 e = vec2(p.x + dMurs.x, dMurs.y - p.x), h = vec2(p.y + dMurs.z, dMurs.w - p.y); vec3 g = texture2D(tGrain, p * .049).rgb * 2., g2 = texture2D(tGrain, p.yx * .017 + .4).rgb * 2.;
  #ifdef TAPIS
  float gr = mix(1., texture2D(tGrain, p * .11).b * 2., .5) * mix(1., g2.b, .5);
  #else
  float gr = mix(1., g.r, .7) * mix(1., g2.r, .6);
  #endif
  c *= gr; vec3 feu = dFeu * (dLueur(h.x, e.y) + dLueur(e.x, h.x) + dLueur(h.y, e.x) + dLueur(e.y, h.y)) * (.5 + .8 * smoothstep(.75, 1.35, gr)); c *= 1. + feu / (dOmbre * creux + .05);
  #endif
  return mix(c * (dOmbre * creux * (.45 + .55 * smoothstep(0., 7., m)) + dSoleil * jour), dFond * (.6 + c * 3.), .72 * smoothstep(.55, 1.5, loin) * (1. - jour)); }`;
  const plat = (o, cle) => { const m = new THREE.MeshBasicMaterial({ toneMapped: true, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPiece; uniform mat4 dPiece;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiece = (dPiece * modelMatrix * vec4(position, 1.)).xz;');
    s.uniforms.dPiece = { value: R.userData.inverse }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PIECE).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = dEclairer(diffuseColor.rgb' + (cle === 'tapis' ? ' * dTapis' : '') + ');'); }; m.defines = { ...(fine ? {} : { DETAIL: '' }), ...(cle === 'tapis' ? { TAPIS: '' } : {}) }; m.customProgramCacheKey = () => 'salle-' + cle; return m; };
  R.userData.inverse = new THREE.Matrix4();
  async function ouvrir(nom) { // rangé par matieres/serrer.cjs et matieres/ranger_tissus.py
    let f = await (await fetch(url(nom))).arrayBuffer(); const d0 = new Uint8Array(f, 0, 2); if (d0[0] === 31 && d0[1] === 139) f = await new Response(new Blob([f]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const o = new Uint8Array(f), n = new DataView(f).getUint32(0, true); return { o, n, J: JSON.parse(new TextDecoder().decode(o.subarray(4, 4 + n))) };
  }
  async function charger() {
    const [{ o, n, J }] = await Promise.all([ouvrir('objets.bin'), K.charger(ouvrir)]), lire = (d, N, pas, T) => { const r = new T(N); d += 4 + n; for (let c = 0, i = 0; c < pas; c++) for (let j = c, av = 0; j < N; j += pas, i++) r[j] = av = (av + o[d + i] + (o[d + N + i] << 8)) & 65535; return r; };
    G = {}; for (const [k, e] of Object.entries(J.g)) G[k] = { ...e, plein: J.ech, pos: Float32Array.from(lire(e.p, e.n * 3, 3, Int16Array), x => Math.max(-1, x / 32767)), uv: Float32Array.from(lire(e.u, e.n * 2, 2, Uint16Array), x => x / 65535), idx: lire(e.f, e.tri * 3, 3, Uint16Array) };
    objets = J;
  }
  function construire(q) { // q : '' en Ultra, '-bas' en Normal et sur téléphone
    for (const o of [sol, tapis, trav]) if (o) { R.remove(o); o.geometry.dispose(); } for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); } mats = []; if (!q && !grain.value) { const t = grain.value = image('grain', false, ''); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } M.matieres(q); T.matieres(q); K.matieres(q); poutres.map = T.U.tChene.value; poutres.needsUpdate = true; fine = q;
    const pierre = plat({ map: image('sol', true, q) }, 'sol'), laine = plat({ map: image('tapis', true, q), transparent: true, depthWrite: false }, 'tapis'); mats.push(pierre, laine); B.matieres(image('objets', true, q), B.U.tOmbres.value || image('ombres', false, ''), q);
    pierre.map.wrapS = pierre.map.wrapT = THREE.MirroredRepeatWrapping; sol = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pierre); sol.name = 'sol-salle'; sol.renderOrder = 1;
    tapis = new THREE.Mesh(new THREE.PlaneGeometry(124, 84).rotateX(-Math.PI / 2), laine); tapis.position.set(1.5, SOL + .07, -3); tapis.rotation.y = .028; tapis.renderOrder = -4; R.add(sol, tapis);
    trav = new THREE.InstancedMesh(poutre(), poutres, 3); trav.frustumCulled = false; trav.name = 'entretoises'; R.add(trav);
  }
  // bois en plus, dans le chêne de la table (table3d.js)
  const geo = (pos, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  const poutres = new THREE.MeshBasicMaterial({ color: new THREE.Color(.20, .17, .19), vertexColors: true }); // sous la table il ne fait jamais soleil : éclairage fixe, le même que les pieds
  // traverse aux arêtes abattues, longueur 1
  function poutre() { const c = .18, P = [[-1, -1 + c], [-1 + c, -1], [1 - c, -1], [1, -1 + c], [1, 1 - c], [1 - c, 1], [-1 + c, 1], [-1, 1 - c]], pos = [], uv = [], col = []; P.forEach((a, i) => { const b = P[(i + 1) % 8], l = .45 + .55 * Math.max(0, (a[1] + b[1]) / 2) + .15 * (i % 2); for (const [x, q] of [[-.5, a], [.5, b], [-.5, b], [-.5, a], [.5, a], [.5, b]]) { pos.push(x, q[1], q[0]); col.push(l, l, l); uv.push(x * 2, .1 + i * .09 + (q === a ? 0 : .09)); } }); const g = geo(pos, uv); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
  // les deux grands côtés de la table sont creux : un about de bois ferme chacune de leurs quatre extrémités, au profil exact du cadre
  function abouts(k) { const E = 7.6 * k, X = monde.cadreW / 2 + 1 + E, Z = monde.cadreH / 2 + 1, L = [[0, .65], [.1 * k, .75], [E - .3 * k, .75], [E - .08 * k, .63], [E, .35], [E, -2.6], [0, -2.6]], pos = [], uv = [];
    for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 1; i < 6; i++) { const t = [L[0], L[i], L[i + 1]]; if (sx * sz < 0) t.reverse(); for (const [e, y] of t) { pos.push(sx * X, y, sz * (Z + e)); uv.push(.16 + (y + 2.6) / 82.5, (.2 + .6 * e / E) / 3); } } return geo(pos, uv); }
  // accroche de plateau3d.js : une fois la salle chargée, la carte ne fabrique plus son sol uni
  window.FOF.decorTable = () => objets && actif ? new THREE.Group() : null;
  function placer() {
    const P = plateau.portee(), k = monde.cadreW / REF, dz = (monde.cadreH / 2 + 1) / k + 7.6, x = (monde.cadreW / 2 + 1) / k + 7.6, dv = dz - DZ; R.scale.setScalar(k); U.dDemi.value.set(x, dz); agrandir(P, k, x, dz); tapis.scale.z = Math.max(.8, dz / DZ);
    // entretoises : deux traverses entre les pieds, une longue au milieu
    const X = Math.abs(G.pied.centre[0]), Z = dz - 3.8, y = SOL + 3.4; const pose = new THREE.Object3D(), met = (i, x, y, l, r) => { pose.position.set(x, y, 0); pose.scale.set(l, 1.05, 1.15); pose.rotation.y = r; pose.updateMatrix(); trav.setMatrixAt(i, pose.matrix); }; met(0, X, y, 2 * Z, Math.PI / 2); met(1, -X, y, 2 * Z, Math.PI / 2); met(2, 0, y + .3, 2 * X, 0); trav.instanceMatrix.needsUpdate = true;
    B.assembler(G, { k, dz, DZ, ...poses, HAUTS, contacts: T.poser(k, dz), cadre: [monde.cadreW, monde.cadreH] });
    K.poser(dz, DZ); R.updateMatrixWorld(true); R.userData.inverse.copy(R.matrixWorld).invert(); const cadre = monde.racine.getObjectByName('cadre'); if (cadre) { T.habillerCadre(cadre, k, monde.cadreW, monde.cadreH); T.bougies(monde.bougies); if (!cadre.getObjectByName('abouts')) { const b = new THREE.Mesh(abouts(k), cadre.material); b.name = 'abouts'; b.castShadow = b.receiveShadow = true; cadre.add(b); b.updateMatrixWorld(true); } }
    const s = monde.racine.getObjectByName('salle'); if (s) s.visible = !actif;
  }
  // la salle contient toujours la caméra : le mur du fond est près de la table, les autres sont au-delà du plus grand recul permis
  let D4 = null, poses = null;
  function agrandir(P, k, x, dz) {
    const r = P.loin / k, c = P.cap, cote = Math.sin(.9) * r + 14, tour = n => Math.ceil(n / E) * E, pres = [x + 42, dz + 42]; let D;
    if (Math.abs(Math.sin(c)) < .5) { const l = tour(2 * Math.max(cote, x + 42)) / 2; D = [l, l, pres[1], tour(pres[1] + r + 14) - pres[1]]; } else { const l = tour(2 * Math.max(cote, dz + 42)) / 2; D = [pres[0], tour(pres[0] + r + 14) - pres[0], l, l]; }
    D4 = D; poses = M.batir(D, P.haut / k + 30); const [g, d, f, a] = D; sol.scale.set(g + d, 1, f + a); sol.position.set((d - g) / 2, SOL, (a - f) / 2);
    const u = sol.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (i % 2 ? d : -g) / 280 + .5, (i < 2 ? f : -a) / 210 + .38); u.needsUpdate = true; LU.habiller(M.groupe);
  }
  const suite = scene.onBeforeRender, oeil = new V(); let vueDe = '';
  scene.onBeforeRender = function (r, s, cam) {
    suite.apply(this, arguments); if (!objets) return; const D = plateau.debug(), q = plateau.qualite() === 'basse' ? '-bas' : ''; if (!D.monde) return;
    if (q !== fine || !sol) { construire(q); monde = null; LU.habiller(R); } const taille = D.larg + 'x' + D.haut; if (D.monde !== monde || taille !== vueDe) { monde = D.monde; vueDe = taille; placer(); LU.habiller(R); } R.visible = actif; if (!actif) return;
    oeil.copy(cam.position).applyMatrix4(R.userData.inverse); if (oeil.x < -D4[0] + 3 || oeil.x > D4[1] - 3 || oeil.z > D4[3] - 3 || oeil.z < -D4[2] + 3) { placer(); LU.habiller(R); } // le bandeau du marché a changé de hauteur
    M.U.dOeil.value.copy(oeil); M.U.dTemps.value = LU.P.lTemps.value;
    // un meuble haut qui se trouverait entre l'œil et la carte s'efface
    const x = cam.position.x - D.vue.x, z = cam.position.z - D.vue.z, l = Math.hypot(x, z) || 1;
    for (const P of B.places()) if (P.h >= 0) B.U.dFondu.value.setComponent(P.h, 1 - lisse(8, 22, (P.x * x + P.z * z) / l));
  };
  plateau.salle = on => { if (on !== undefined) { actif = !!on; monde = null; redessiner(); } return actif; }; plateau.salle.doses = doses; plateau.salle.groupe = R;
  charger().then(() => { for (const e of Object.values(G)) e.sombre = 1; G.pied.sombre = 1.1; G.pied.teinte = [1.7, .92, .55]; redessiner(); }, e => console.warn('Salle absente :', e.message));
}
