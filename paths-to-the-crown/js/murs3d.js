/* Les murs de la salle : arches ouvertes sur la mer, colonnes. Le plafond n'existe pas : aucun angle permis ne le montre (angles.mjs). Un seul dessin pour les quatre murs.
   L'épaisseur des arches, la mer et le ciel sont calculés dans la matière du mur : derrière un mur il ne peut donc jamais y avoir de vide.
   Mesures dans le repère de la pièce (voir salle3d.js) : sol à -16, dessus de table vers 0. */
export const E = 32, SOL = -16; // E : d'une arche à l'autre
const SOLEIL = [-.62, .50, -.60];
// forme d'une arche brisée : négatif dans l'ouverture
export const ARCHE = `
float dArche(vec2 p) { p.x = abs(p.x); float h = p.y > 14. ? length(vec2(p.x + 6., p.y - 14.)) - 15. : p.x - 9.; return max(h, -14.4 - p.y); }
float dTravee(float s) { return mod(s, ${E}.) - ${E / 2}.; }`;
// taches de soleil posées au sol par les arches des deux murs que le soleil traverse
export const SOLEIL_SOL = ARCHE + `
uniform vec4 dMurs; const vec3 dS = vec3(${SOLEIL.map(x => x.toFixed(3)).join(', ')});
float dUneTache(float recul, float s, float vs, float vq, float borne) { float t = recul / vq; if (recul < 0.) return 0.; float s1 = s + vs * t, t2 = t + 5. / vq, s2 = s + vs * t2; if (s1 < 0. || s1 > borne) return 0.;
  float a = max(dArche(vec2(dTravee(s1), -16. + dS.y * t)), dArche(vec2(dTravee(s2), -16. + dS.y * t2))), f = .35 + t * .018; return 1. - smoothstep(-f, f, a); }
float dTaches(vec2 p) { return max(dUneTache(p.y + dMurs.z, dMurs.y - p.x, -dS.x, -dS.z, dMurs.x + dMurs.y), dUneTache(p.x + dMurs.x, p.y + dMurs.z, dS.z, -dS.x, dMurs.z + dMurs.w)); }`;
// grain de la matière, en Ultra seulement : rouge pierre, vert bois, bleu tissu (assets/salle/grain.webp), autour de 1
export const GRAIN = `
#ifdef DETAIL
uniform sampler2D tGrain;
vec3 dGrain(vec2 u, float px) { return texture2D(tGrain, u).rgb * 2.; }
#endif`;
const MUR = ARCHE + GRAIN + `
varying vec2 vMur; varying vec3 vPos; varying vec2 vN; uniform vec3 dOeil, dPierre, dCiel, dFeu; uniform float dTemps, dLongs; uniform sampler2D tPierre, tMer;
vec3 dDehors(vec3 o, vec3 d, float px) { // o : point du mur (le long, hauteur, profondeur), d : regard
  vec3 p = o + d * (5. / d.z), R; if (dArche(p.xy) > 0.) { // épaisseur du mur : le soleil y accroche
    float a = 0., b = 1.; for (int i = 0; i < 7; i++) { float m = (a + b) * .5; if (dArche(mix(o, p, m).xy) > 0.) b = m; else a = m; }
    vec3 h = mix(o, p, b); float bas = step(h.y, -14.2), cote = step(0., h.x); vec3 c = textureLod(tPierre, vec2(h.z * .03, h.y * .016) + .2, max(0., log2(px * 12.))).rgb;
    float jour = mix(mix(.25, 1., cote), 1.15, bas) * smoothstep(-.5, 5., h.z); R = c * (dPierre * .8 + vec3(5.2, 2.5, 1.15) * jour); } else {
  // grand tableau de mer et de ciel (matieres/mer.py) posé loin derrière les arches : il glisse moins vite que le mur quand la caméra tourne
  const float Q = 58.; vec3 m = p + d * (Q / d.z); float prof = max(0., -24. - m.y), y = m.y > -24. ? (m.y + 24.) * 1.9 : -69. * (1. - exp(-prof / 52.)), vif = min(1., prof * .05), t = dTemps;
  vec2 u = vec2(m.x + dLongs + vif * (.55 * sin(y * 1.7 + t * .55) + .35 * sin(y * 3.9 - t * .8 + m.x * .06)), y + vif * .28 * sin(m.x * .11 + t * .45 + y * .3)); R = textureLod(tMer, vec2(u.x / 215. + .5, (u.y + 70.) / 130.), max(0., log2(px * 9.))).rgb;
  R *= 1. + vif * .16 * smoothstep(.25, .7, R.r) * sin(m.x * .9 + y * 2.3 + t * 1.3); R *= dCiel * vec3(1.22, 1.06, 1.16); }
  return R;
}
vec3 dPeindreMur() {
  vec2 S = vec2(-vN.y, vN.x); vec3 r = normalize(vPos - dOeil), d = vec3(dot(r.xz, S), r.y, max(.02, -dot(r.xz, vN))); float x = dTravee(vMur.x), y = vMur.y, px = max(length(dFdx(vMur)), length(dFdy(vMur))), a = dArche(vec2(x, y));
  vec3 c = texture2D(tPierre, vec2(vMur.x * .0105, y * .0166)).rgb; c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.92, .78, 1.05), .35);
  #ifdef DETAIL
  float gp = texture2D(tGrain, vMur * .052).r * 2. - 1., gl = texture2D(tGrain, vMur.yx * .019 + .3).r * 2. - 1.; c *= 1. + gp * .5 + gl * .45;
  #endif
  // claveaux autour de l'arche, appui, plinthe
  float ang = y > 14. ? atan(y - 14., abs(x) + 6.) * 6.4 : y * .27, an = smoothstep(3.1, 2.8, a) * step(-14.3, y), jo = smoothstep(.06, .0, abs(fract(ang) - .5) * 1. - .44 + .0) ; c *= mix(1., 1.32 * mix(.55, 1., jo), an);
  #ifdef DETAIL
  float bi = abs(fract(ang) - .5), ar = floor(ang); c *= 1. + an * (.28 * (fract(sin(ar * 12.99) * 437.5) - .5) + .45 * smoothstep(.16, .08, abs(fract(ang) - .12)) * step(.02, bi) * .5 + .5 * smoothstep(.30, .0, a)); // chaque claveau a son ton et une arête usée
  #endif
  c *= 1. - .5 * smoothstep(.35, .0, abs(a - 3.1)) * step(-14.3, y);
  float pl = step(3.1, a); c *= 1. + pl * (.35 * step(y, -12.4) - .5 * smoothstep(.35, 0., abs(y + 12.3))); c *= 1. + .9 * step(y, -14.4) * step(abs(x), 9.);
  // lumière : rebond du soleil au ras du sol, lueur des chandeliers, noir vers la voûte
  float sol = exp(-(y + 16.) / 9.), haut = 1. - smoothstep(6., 52., y); vec2 f = vec2(mod(vMur.x, ${2 * E}.) - ${E}., (y - 15.) * .8); float feu = 1. / (1. + dot(f, f) * .012);
  vec3 lum = dPierre * (.35 + .65 * haut) * (1. - .45 * exp(-(y + 16.) * .9)) + vec3(.85, .42, .26) * sol * .8 + dFeu * feu * feu + vec3(1.5, .62, .28) * exp(-max(0., a) * .9) * .5; c *= lum * mix(.10, 1., haut);
  #ifdef DETAIL
  c += dFeu * feu * feu * .10 * max(0., gp + .35 * gl) * mix(.1, 1., haut); // la lueur accroche le relief
  #endif
  float fl = max(px, .02) * .75; if (a < fl) c = mix(dDehors(vec3(x, y, 0.), d, px), c, smoothstep(-fl, fl, a)); return c;
}`;
export function murs({ THREE, v, image, grain }) {
  const V = THREE.Vector3, doses = { pierre: v(new V(.62, .55, .80)), ciel: v(new V(.80, .76, .84)), feu: v(new V(2.1, .98, .36)) };
  const U = { dOeil: v(new V()), dPierre: doses.pierre, dCiel: doses.ciel, dFeu: doses.feu, dTemps: v(0), dLongs: v(40), tPierre: v(null), tMer: v(null), tGrain: grain }, dMurs = v(new THREE.Vector4(96, 96, 64, 128));
  const G = new THREE.Group(); G.name = 'murs'; let quad = null, col = null, m = null, mc = null, piles = [];
  function matieres(q) {
    for (const k of ['tPierre', 'tMer']) { if (U[k].value) U[k].value.dispose(); const t = U[k].value = image({ tPierre: 'pierre', tMer: 'mer-ciel' }[k], true, q); t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = k === 'tMer' ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping; }
    if (m) { mc.map = U.tPierre.value; for (const x of [m, mc]) { x.defines = q ? {} : { DETAIL: '' }; x.needsUpdate = true; } return; }
    m = new THREE.MeshBasicMaterial(); m.defines = q ? {} : { DETAIL: '' }; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMur, aN; varying vec2 vMur, vN; varying vec3 vPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMur = aMur; vN = aN; vPos = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + MUR).replace('#include <map_fragment>', 'diffuseColor.rgb = dPeindreMur();'); }; m.customProgramCacheKey = () => 'salle-mur';
    mc = new THREE.MeshBasicMaterial({ map: U.tPierre.value, vertexColors: true }); mc.defines = { ...m.defines }; mc.onBeforeCompile = s => { s.uniforms.tGrain = grain; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GRAIN).replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef DETAIL\nvec3 dg = dGrain(vec2(vMapUv.x * 5.2, vMapUv.y * 3.1), 0.); diffuseColor.rgb *= mix(1., dg.r, .9);\n#endif'); }; mc.customProgramCacheKey = () => 'salle-colonne';
  }
  // colonne engagée dans le mur : socle, fût, bague. La lumière est peinte dans les sommets
  function colonne(h) {
    const P = [[4.7, SOL], [4.7, SOL + 3], [4.1, SOL + 3.6], [3.5, SOL + 4.6], [3.1, SOL + 5.6], [3.0, 4], [2.9, 13], [3.5, 14], [4.5, 15.6], [4.6, 17], [3.2, 18], [3.1, 40], [3.1, h]], g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 14), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), nx = n.getX(i), nz = n.getZ(i), haut = 1 - THREE.MathUtils.smoothstep(y, 6, 52), sol = Math.exp(-(y - SOL) / 9), f = .30 + .5 * Math.max(0, nz) ** 1.5, j = Math.max(0, Math.abs(nx)) ** 3; u.setXY(i, u.getX(i) * .22 + .1, y * .0166); c.set([(.66 * f + .55 * sol + .50 * j) * (.1 + .9 * haut), (.58 * f + .27 * sol + .22 * j) * (.1 + .9 * haut), (.86 * f + .18 * sol + .12 * j) * (.1 + .9 * haut)], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  // D : distance de chaque mur au centre (gauche, droite, fond, devant), H : hauteur de la voûte
  function batir(D, H) {
    for (const o of [quad, col]) if (o) { G.remove(o); o.geometry.dispose(); } if (col) col.dispose(); dMurs.value.set(...D); const [g, d, f, a] = D, pos = [], mur = [], nor = [], idx = [], bases = [], feux = []; piles = [];
    for (const [x, z, nx, nz, L] of [[d, -f, 0, 1, g + d], [-g, -f, 1, 0, f + a], [-g, a, 0, -1, g + d], [d, a, -1, 0, f + a]]) {
      const i = pos.length / 3, sx = -nz, sz = nx; for (const [s, y] of [[0, SOL], [L, SOL], [L, H], [0, H]]) { pos.push(x + sx * s, y, z + sz * s); mur.push(s, y); nor.push(nx, nz); } idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
      for (let s = 0, k = 0; s < L - 1; s += E, k++) { bases.push([x + sx * s, z + sz * s, Math.atan2(nx, nz)]); if (k % 2) feux.push([x + sx * s + nx * 8.5, z + sz * s + nz * 8.5, k]); else if (k) piles.push({ x: x + sx * s, z: z + sz * s, nx, nz, k }); }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('aMur', new THREE.Float32BufferAttribute(mur, 2)); b.setAttribute('aN', new THREE.Float32BufferAttribute(nor, 2)); b.setIndex(idx); quad = new THREE.Mesh(b, m); quad.frustumCulled = false; quad.name = 'mur';
    const o = new THREE.Object3D(); col = new THREE.InstancedMesh(colonne(H), mc, bases.length); bases.forEach(([x, z, r], i) => { o.position.set(x, 0, z); o.rotation.y = r; o.scale.setScalar(1); o.updateMatrix(); col.setMatrixAt(i, o.matrix); }); col.frustumCulled = false; col.name = 'colonnes';
    quad.renderOrder = col.renderOrder = 2; G.add(quad, col); return { feux, piles }; // dessinés après la carte et les meubles : ce qu'ils cachent n'est pas calculé
  }
  return { groupe: G, U, doses, dMurs, matieres, batir };
}
