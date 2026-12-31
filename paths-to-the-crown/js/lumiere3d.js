/* Paths to the Crown - lumière et matière du plateau. Tout est calculé dans les matières : aucun filtre posé sur l'écran.
   Chaque effet a son interrupteur (0 à 1) dans REGLAGES. */
import * as THREE from '../lib/three/three.module.js';
const v = x => ({ value: x });
// sans carte graphique, seuls le soleil et les couleurs finales restent : le reste n'est meme pas calcule
export const ALLEGE = !!window.FOF.lent;
export const REGLAGES = { relief: v(1), creux: v(1), eau: v(1), nuages: v(1), brume: v(1), bougies: v(1), ton: v(1), soleil: v(1), rayons: v(1), mer: v(0) };
export const P = { lRelief: REGLAGES.relief, lCreux: REGLAGES.creux, lEau: REGLAGES.eau, lMer: REGLAGES.mer, lNuages: REGLAGES.nuages, lBrume: REGLAGES.brume, lBougies: REGLAGES.bougies, lTon: REGLAGES.ton,
  lTemps: v(0), lEcran: v(new THREE.Vector2(1, 1)), lAvant: v(new THREE.Vector2(0, -1)), lDemi: v(20), lVersSoleil: v(new THREE.Vector3(-.65, .58, -.48)), tNuages: v(null), tCreux: v(null), tTouches: v(null) };

// bruit doux qui se répète sans couture : sert aux ombres de nuages et à la brume
function nuages() {
  const n = 256, d = new Uint8Array(n * n), h = (x, y, s) => { let k = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; k = Math.imul(k ^ k >>> 13, 1274126177); return ((k ^ k >>> 16) >>> 0) / 4294967296; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let t = 0, a = .5, som = 0; for (let o = 0; o < 5; o++) { const p = 4 << o, fx = x / n * p, fy = y / n * p, xi = fx | 0, yi = fy | 0, u = fx - xi, w = fy - yi, i = u * u * (3 - 2 * u), j = w * w * (3 - 2 * w), g = (X, Y) => h(X % p, Y % p, o + 5); t += a * ((g(xi, yi) * (1 - i) + g(xi + 1, yi) * i) * (1 - j) + (g(xi, yi + 1) * (1 - i) + g(xi + 1, yi + 1) * i) * j); som += a; a *= .5; } d[y * n + x] = t / som * 255; }
  return pentes(d, n, 10);
}
// rouge et vert : la pente, bleu : la valeur. La carte graphique lit la pente toute faite, donc jamais de grain ni de carrés
function pentes(d, n, force) {
  const o = new Uint8Array(n * n * 4), e = x => Math.max(0, Math.min(255, 127.5 + x * force * .5)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; o[i] = e(d[y * n + (x + 1) % n] - d[y * n + (x + n - 1) % n]); o[i + 1] = e(d[(y + 1) % n * n + x] - d[(y + n - 1) % n * n + x]); o[i + 2] = d[y * n + x]; o[i + 3] = 255; }
  const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// larges touches : l'image de pinceau du jeu, adoucie pour ne garder que la forme de chaque coup
export function touches(url, fini) {
  P.tTouches.value = pentes(new Uint8Array(16).fill(128), 4, 8); const im = new Image(); im.onload = () => { const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n); const p = x.getImageData(0, 0, n, n).data; let a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = p[i * 4] * .6 + p[i * 4 + 2] * .4;
    for (let k = 0; k < 3; k++) for (const pas of [1, n]) { const b = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) { let t = 0; for (let j = -2; j <= 2; j++) t += pas === 1 ? a[y * n + (z + j + n) % n] : a[(y + j + n) % n * n + z]; b[y * n + z] = t / 5; } a = b; }
    let lo = 255, hi = 0; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo) * 255; P.tTouches.value.dispose(); P.tTouches.value = pentes(a, n, 8); fini(); }; im.src = url;
}
const TETE = `
uniform float lRelief, lCreux, lEau, lMer, lNuages, lBrume, lBougies, lTon, lTemps, lDemi; uniform vec2 lEcran, lAvant; uniform vec3 lVersSoleil; uniform sampler2D tNuages, tCreux, tTouches;
vec3 lMonde(vec3 vp) { return cameraPosition + (vec4(-vp, 0.) * viewMatrix).xyz; }
float lOmbreNuage(vec3 m) { vec2 p = m.xz - lVersSoleil.xz / lVersSoleil.y * m.y; float n = texture2D(tNuages, p * .0125 + vec2(.0035, .0016) * lTemps).b; return mix(1., mix(.30, 1.12, smoothstep(.40, .56, n)), lNuages); }
vec3 lPencher(vec3 N, vec2 g) { return normalize(N - (viewMatrix * vec4(g.x, 0., g.y, 0.)).xyz); }
vec3 lTouche(vec2 m, float e, float a) { vec3 t = texture2D(tTouches, m * e).rgb; return vec3((t.rg - .5) * 64. * e * a, t.b); } // pente et valeur d'un coup de pinceau
vec2 lHoule(vec2 uv, vec2 e, float a) { return (texture2D(tNuages, uv).rg - .5) * 25.6 * e * a; }
vec3 lEtalonner(vec3 c) {
  vec3 s = pow(max(c, 0.), vec3(.4545)); s = s / (1. + .16 * s * s) * 1.12; vec3 k = clamp(s, 0., 1.); s = mix(s, k * k * (3. - 2. * k), .34);
  float l = dot(s, vec3(.3, .59, .11)); s += mix(vec3(-.006, -.012, .034), vec3(.036, .012, -.030), smoothstep(.08, .72, l)); s = mix(vec3(dot(s, vec3(.3, .59, .11))), s, 1.10);
  vec2 e = gl_FragCoord.xy / lEcran - vec2(.46, .56); s *= 1. - .46 * smoothstep(.18, .78, length(e * vec2(1.05, 1.0)));
  s += (fract(sin(dot(floor(gl_FragCoord.xy * .5), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014; return mix(c, pow(max(s, 0.), vec3(2.2)), lTon);
}`;
const LUMIERE = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= lOmbreNuage(lM);');
if (!LUMIERE.includes('lOmbreNuage')) throw new Error('three.js a changé : lumière du plateau à revoir');
// brume : elle se pose au loin, sur l'eau et dans les creux ; les sommets en sortent
const BRUME = `
  { float loin = dot(lM.xz, lAvant) / lDemi, bn = texture2D(tNuages, lM.xz * .021 + vec2(-.0040, .0022) * lTemps).b * .6 + texture2D(tNuages, lM.zx * .05 + vec2(.006, .002) * lTemps).b * .4;
    float b = smoothstep(.10, 1.25, loin) * smoothstep(1.7, .1, lM.y) * smoothstep(.38, .66, bn + .14 * loin) * .38 * step(-1., lM.y); b *= lBrume;
    outgoingLight = mix(outgoingLight, vec3(.50, .33, .36) * (.55 + .5 * lOmbreNuage(lM)), b); }`;
const faits = new WeakSet();
export function habiller(racine) { // ajoute lumière, brume et étalonnage à toute matière du plateau, une seule fois
  if (!P.tNuages.value) P.tNuages.value = nuages();
  racine.traverse(o => { if (!o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    if (faits.has(m)) continue; faits.add(m); const std = m.isMeshStandardMaterial; if (!std && !m.isMeshBasicMaterial && !m.isSpriteMaterial) continue;
    const av = m.onBeforeCompile, cle = m.customProgramCacheKey.call(m) + (std ? m.userData.net ? '|net' : '|lum' : '|lumb');
    m.onBeforeCompile = function (s, r) {
      av.call(this, s, r); Object.assign(s.uniforms, P); let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TETE);
      if (std && !m.userData.net && !ALLEGE) f = f.replace('#include <lights_fragment_begin>', 'vec3 lM = lMonde(vViewPosition);\n' + LUMIERE).replace('#include <opaque_fragment>', BRUME + '\n#include <opaque_fragment>').replace('#include <aomap_fragment>', (m.userData.mer ? 'reflectedLight.directSpecular *= mix(vec3(1.), vec3(.34, .25, .14), lEau);\n' : '') + '#include <aomap_fragment>');
      s.fragmentShader = f.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = lEtalonner(gl_FragColor.rgb);');
    }; m.customProgramCacheKey = () => cle; m.needsUpdate = true;
  } });
}
/* ---------- matière du sol : une hauteur fine par terrain, transformée en relief ---------- */
export const SOL_HAUTEUR = '';
export const SOL_COULEUR = ALLEGE ? '' : `
  { vec2 mm = vMonde.xz, mt = mat2(.80, .60, -.60, .80) * mm; vec3 t1 = lTouche(mm, .13, 1.), t2 = lTouche(mt, .31, 1.); t2.xy = t2.xy * mat2(.80, .60, -.60, .80); // larges touches, puis touches moyennes
    float pente = 1. - clamp(dot(normalize(vNormal), (viewMatrix * vec4(0., 1., 0., 0.)).xyz), 0., 1.), v = t1.z * .6 + t2.z * .4, plage = 1. - smoothstep(.51, .60, q.g); vec3 g2; vec2 pt;
    if (b > 1.5 && b < 2.5) { // montagne : trois tons de roche poses au large pinceau, neige pleine aux ombres bleues
      g2 = mix(vec3(.105, .085, .165), vec3(.30, .245, .33), smoothstep(.30, .52, v)); g2 = mix(g2, vec3(.50, .41, .44), smoothstep(.56, .70, v) * .75); g2 = mix(g2, vec3(.24, .25, .15), smoothstep(.62, .42, vMonde.y) * smoothstep(.5, .65, t1.z) * .6);
      float neige = smoothstep(.86, 1.02, vMonde.y + (t1.z - .5) * .75 - pente * .30); g2 = mix(g2, mix(vec3(.66, .68, .86), vec3(.97, .94, .97), smoothstep(.34, .56, v)), neige); pt = t1.xy * mix(.20, .07, neige) + t2.xy * mix(.045, .018, neige);
      g2 = mix(g2, g, plage);
    } else {
      float simple = b < .5 ? .52 : .42; g2 = g * (b > .5 ? 1.30 : 1.06) * mix(1., .62 + .76 * v, simple * 1.3); g2 = mix(g2, g2 * vec3(1.18, .97, .76), smoothstep(.45, .75, t1.z) * .55); g2 = mix(g2, g2 * vec3(.80, .98, 1.12), smoothstep(.45, .22, t1.z) * .45);
      g2 = mix(g2, vec3(.30, .175, .10) * (.65 + .7 * t2.z), smoothstep(.16, .42, pente + (t1.z - .5) * .16) * .60); pt = t1.xy * .075 + t2.xy * .026;
      if (b < .5) { vec2 z = mat2(.89, -.45, .45, .89) * mm / 1.5, c = floor(z + .3 * (texture2D(tBrosse, mm.yx * .043 + .37).b - .5)); float n1 = fract(sin(dot(c, vec2(12.99, 78.23))) * 4375.5), se = n1 > .5 ? z.x : z.y, ne = 1. - smoothstep(.02, .06, fwidth(se)); vec2 dir = n1 > .5 ? vec2(.89, .45) : vec2(-.45, .89); pt += dir * cos(se * 34.) * .26 * step(.28, fract(n1 * 7.3)) * ne * (1. - plage); }
    }
    float rive = smoothstep(.535, .505, q.g); g2 = mix(g2, g2 * vec3(.52, .50, .56), rive * .8); // sable mouillé
    g = mix(g, g2, lRelief); lPente = pt * lRelief * (1. - .6 * plage); }
  { float cx = texture2D(tCreux, vCarte).r; g *= mix(1., mix(.40, 1.08, cx), lCreux); }`;
export const SOL_NORMALE = ALLEGE ? '' : `normal = lPencher(normal, lPente);`;
/* ---------- eau : reflets du ciel, éclats du soleil, hauts-fonds, écume ; les traits de peinture restent, plus calmes ---------- */
export const EAU_COULEUR = ALLEGE ? 'g *= vec3(.70, .95, 1.06);' : `
  float lCrete = 0., mOn = min(lMer, 1.), mV = max(0., lMer - 1.); if (!(c.r > .5 && q.g > .53)) { vec2 mm = vMonde.xz; float loinE = smoothstep(.030, .075, length(fwidth(mm))); vec3 tein = vec3(1.18, 1.34, 1.42), fin = diffuseColor.rgb * tein, calme = mix(texture2D(map, vMapUv, 4.6).rgb, texture2D(map, vMapUv, 5.5).rgb, loinE) * tein; // les traits s'effacent
    vec3 t1 = lTouche(mm * vec2(.55, 1.) + vec2(.05, .02) * lTemps, .12, 1.); vec3 g3 = mix(calme, fin, mix(.30, .24, loinE)) * vec3(.62, 1.0, 1.14) * (.80 + .42 * t1.z);
    float n1 = texture2D(tNuages, mm * .045 + vec2(.0030, .0018) * lTemps).b, n2 = texture2D(tNuages, mm.yx * .11 - vec2(.0020, .0035) * lTemps).b;
    g3 = mix(g3, vec3(.070, .250, .245), smoothstep(1.7, .05, large + (n1 - .5) * 1.1) * .74);                              // haut-fond turquoise
    float cr = texture2D(tCreux, vCarte).r; g3 *= mix(1., mix(.45, 1., cr), lCreux) * mix(.80, 1., smoothstep(0., .5, large));
    vec2 h1 = vec2(.82, .57), h2 = vec2(-.35, .94); float p1 = dot(mm, h1) * 2.6 + (n1 - .5) * 7. - lTemps * .80 * (1. + .45 * mV), p2 = dot(mm, h2) * 4.1 + (n2 - .5) * 5. - lTemps * 1.15 * (1. + .45 * mV), p3 = dot(mm, vec2(.98, -.20)) * 7.3 + (n2 - .5) * 11. - lTemps * 2.1 * (1. + .3 * mV), pr = 1. - .85 * loinE, hl = mOn * smoothstep(.15, 1.1, large); // houle lente : deux trains de vagues croises, tordus par le bruit
    lCrete = hl * (sin(p1) * .65 + sin(p2) * .35); g3 *= 1. + (.13 + .085 * mV) * lCrete + .06 * mV * pr * hl * sin(p3);
    float aa = fwidth(large) * .8 + .012, lg = .085 + .10 * smoothstep(.35, .65, n2) + mOn * (.07 + .035 * mV) * pow(.5 + .5 * sin(lTemps * (.55 + .30 * mV) + n1 * 10.), 2.), l1 = 1. - smoothstep(lg - aa, lg + aa * 2., large);  // lisere continu, plus ou moins charge
    float x2 = large - (.40 + .16 * (n1 - .5) + .05 * sin(lTemps * .35 + n1 * 9.)), e2 = .020 + .045 * smoothstep(.38, .62, n2), l2 = (1. - smoothstep(e2 * .4, e2 + aa, abs(x2))) * smoothstep(.36, .56, n2);
    float ec = max(l1 * .60, l2 * .30), vg = smoothstep(.30, .56, texture2D(tTouches, mm * .42).b);
    if (lMer > 0.) for (int i = 0; i < 2; i++) { float f = fract(lTemps * (.075 + .035 * mV) + n1 * 1.6 + float(i) * .5), dl = large - mix(.85 + .22 * mV, .06, 1. - pow(1. - f, 1.5)); ec = max(ec, mOn * smoothstep(-aa * 1.5, 0., dl) * (1. - smoothstep(.02, .17 + .05 * mV, dl)) * smoothstep(0., .3, f) * (1. - smoothstep(.72, 1., f)) * (.15 + .85 * vg) * (.52 + .09 * mV)); } /* vaguelettes qui viennent mourir au bord */
    if (mV > 0.) { vec2 mc = mm - h1 * lTemps * .31 * (1. + .45 * mV); float u = fract(p1 / 6.2832), br = texture2D(tTouches, mc * vec2(.42, .55)).b, ou = texture2D(tNuages, mc * .15 + .3).b; ec = max(ec, hl * smoothstep(-.02, .10, u) * (1. - smoothstep(.10, .125 + aa, u)) * smoothstep(.57 - .05 * mV, .66 - .05 * mV, ou) * smoothstep(.30, .55, br) * (.26 + .13 * mV) * mix(1., .6, loinE)); } /* moutons au large, sur les cretes seulement */ g3 = mix(g3, vec3(.90, .79, .72), ec); g = mix(g, g3, lEau); lOnde = 1.; lEcume = ec;
    lPenteE = lHoule(mm * vec2(.050, .085) + vec2(.006, .003) * lTemps, vec2(.050, .085), .46) + lHoule(mm.yx * vec2(.13, .19) - vec2(.007, .010) * lTemps, vec2(.13, .19), .085).yx + t1.xy * vec2(.55, 1.) * .030 + hl * ((h1 * cos(p1) * .060 + h2 * cos(p2) * .035) * (1. + .8 * mV) + vec2(.98, -.20) * cos(p3) * .040 * mV * pr); }`;
export const EAU_NORMALE = ALLEGE ? '' : `if (lOnde > 0.) normal = mix(normal, lPencher(normalize(mix(normal, normalize(vNormal), .86)), lPenteE), lEau);`;
export const EAU_REFLET = ALLEGE ? '' : `
  { vec3 V = normalize(vViewPosition), Rw = (vec4(reflect(-V, normal), 0.) * viewMatrix).xyz; float fr = .05 + .80 * pow(1. - clamp(dot(V, normal), 0., 1.), 3.6), hh = clamp(Rw.y, 0., 1.);
    float versS = clamp(dot(normalize(Rw.xz + 1e-4), normalize(lVersSoleil.xz)) * .5 + .5, 0., 1.);
    vec3 cielR = mix(mix(vec3(.36, .17, .20), vec3(1.05, .50, .24), versS * versS), vec3(.13, .13, .32), smoothstep(.15, .95, hh));
    float so = max(dot(normalize(Rw), lVersSoleil), 0.), om = lOmbreNuage(vMonde), et = texture2D(tTouches, vMonde.xz * vec2(.35, .62) + lTemps * .012).b; et = mix(et, (texture2D(tTouches, vMonde.xz * vec2(.35, .62) + lTemps * (1. + .7 * mV) * vec2(.034, .014)).b + texture2D(tTouches, vMonde.zx * vec2(.50, .30) - lTemps * (1. + .7 * mV) * vec2(.012, .024)).b) * (.505 + .02 * mV), mOn);
    lueur += lEau * (1. - .9 * clamp(lEcume, 0., 1.)) * step(1e-5, lOnde) * (cielR * fr * .62 * (.4 + .6 * om) + vec3(1.0, .56, .24) * om * (pow(so, 16.) * .14 + smoothstep(.80, .95, pow(so, 11.) * .70 + et * .42) * .8 + smoothstep(.35, .95, lCrete) * smoothstep(.45, .75, et) * (.07 + .035 * mV))); }`;
/* ---------- creux : obscurité douce dans les vallons, sous les arbres et au pied des îles ---------- */
export function creux(monde, flou) {
  const { w, h, px, W, H, relief } = monde, N = w * h, a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = Math.max(0, relief[i]);
  const g1 = flou(a, w, h, Math.max(1, Math.round(.35 / px))), g2 = flou(a, w, h, Math.max(2, Math.round(1.1 / px))), ombre = new Float32Array(N);
  for (const t of monde.arbres) { if (t.ble) continue; const r = (t.gros ? .42 : .26) * t.s / px, x0 = (t.x + W / 2) / px, y0 = (t.z + H / 2) / px, R = Math.ceil(r); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = x0 + x | 0, Y = y0 + y | 0, d = Math.hypot(x, y) / r; if (d < 1 && X >= 0 && Y >= 0 && X < w && Y < h) ombre[Y * w + X] = Math.max(ombre[Y * w + X], (t.gros ? .85 : .6) * (1 - d * d)); } }
  const o2 = flou(ombre, w, h, Math.max(1, Math.round(.10 / px))), d = new Uint8Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, c = Math.max(0, g1[i] - a[i]) * 1.5 + Math.max(0, g2[i] - a[i]) * .85, k = Math.max(0, 1 - c) * (1 - .62 * o2[i]); d[(h - 1 - y) * w + x] = 255 * Math.min(1, k + Math.max(0, a[i] - g2[i]) * .25); }
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; if (P.tCreux.value) P.tCreux.value.dispose(); P.tCreux.value = t;
}
/* ---------- bougies posées sur le cadre, et rayons ---------- */
export function bougies(W, H, E, leger) {
  const G = new THREE.Group(); G.name = 'bougies'; const cire = new THREE.MeshStandardMaterial({ color: '#e8d2a8', roughness: .55, emissive: '#7a3410', emissiveIntensity: .55 }), laiton = new THREE.MeshStandardMaterial({ color: '#a87430', roughness: .38, metalness: .55 });
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(.12, 'rgba(255,170,80,.55)'); g.addColorStop(.4, 'rgba(255,120,40,.14)'); g.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const halo = new THREE.CanvasTexture(c); halo.colorSpace = THREE.SRGBColorSpace;
  const profil = [[0, 0], [.95, 0], [1.0, .10], [.82, .16], [.42, .22], [.40, .40], [.58, .46], [.58, .54], [0, .54]].map(p => new THREE.Vector2(...p)), pl = [[-1, .18, 1.7, .48], [-1, .255, 1.0, .38], [-1, .115, .75, .34], [1, .20, 1.4, .44], [1, .125, .85, .36], [-1, -.40, 1.5, .44], [1, -.42, 1.6, .46]], lum = [];
  pl.forEach(([sx, sz, ht, r], i) => { const b = new THREE.Group(); b.position.set(sx * (W / 2 + 1 + E * [.30, .36, .42, .32, .40, .4, .4][i]), .75, sz * H); const pied = new THREE.Mesh(new THREE.LatheGeometry(profil, 28), laiton); pied.scale.setScalar(r * 2); 
    const s = new THREE.Shape(); const f = new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, ht, 20, 5).translate(0, ht / 2 + r, 0), cire), q = f.geometry.attributes.position; for (let k = 0; k < q.count; k++) { const an = Math.atan2(q.getZ(k), q.getX(k)), t = 1 + .07 * Math.sin(an * 3 + i) + .05 * Math.sin(an * 7 + q.getY(k) * 3); if (Math.hypot(q.getX(k), q.getZ(k)) > .01) { q.setX(k, q.getX(k) * t); q.setZ(k, q.getZ(k) * t); } } f.geometry.computeVertexNormals();
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 10).scale(1, 2.3, 1).translate(0, ht + r + .34, 0), new THREE.MeshBasicMaterial({ color: '#fff0c0' })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); h.position.y = ht + r + .35; h.scale.setScalar(5.5); h.renderOrder = 6; pied.castShadow = f.castShadow = pied.receiveShadow = f.receiveShadow = true; b.add(pied, f, fl, h); G.add(b); });
  for (const [x1, z1, f] of [[-1, -.40, 120], [1, -.42, 130], [1, .19, 150], [-1, .19, 175]]) { const l = new THREE.PointLight('#ff8a38', f, 24, 1.9); l.position.set(x1 * (W / 2 + 1 + E * .2), 4.4, z1 * H); G.add(l); lum.push(l); }
  if (ALLEGE || leger) { lum.forEach(l => G.remove(l)); lum.length = 0; }
  G.userData = { lum, base: lum.map(l => l.intensity) }; return G;
}
export function rayons(ray, cap) {
  const G = new THREE.Group(); G.name = 'rayons'; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'), im = x.createImageData(256, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const u = i / 255, w = j / 255, k = Math.sin(u * Math.PI) ** 2 * (.55 + .45 * Math.sin(u * 23 + 1.3) * Math.sin(u * 9.1)) * (1 - w) ** 1.3 * Math.min(1, w * 8); im.data.set([255, 186, 110, 255 * k], (j * 256 + i) * 4); } x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  G.userData.m = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, opacity: .46 });
  [[-.62, 7, 0], [-.30, 10, .05], [.12, 8, .1]].forEach(([p, l, a]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, ray * 1.5), G.userData.m); m.position.set(p * ray, 7, -ray * .12); m.rotation.set(-.9, 0, .62 + a, 'YXZ'); m.renderOrder = 7; G.add(m); }); G.rotation.y = cap; return G;
}
