/* Le repère de la capitale : une bannière de toile pendue à sa traverse, hampe de bois sombre, socle de pierre, petite couronne au sommet.
   Le tissu est une vraie simulation (Cloth de Blender) figée, voir capitale/blender/banniere.py. Formes communes à tous les joueurs, une image par joueur, aucune lumière.
   const C = creerCapitales({ THREE, uVent, basse, pret }); C.royal(i, couleur) rend un Group posé au sol ; userData.haut : ce qui se penche vers le joueur. */
const LARG = 2.42, LONG = 3.30, POINTE = .62, TW = 384, TH = 524;
const bas = u => 1 - POINTE / LONG * (1 - Math.pow(Math.abs(2 * u - 1), 1.15)); // le bord du bas, à deux pointes

/* ---------- la toile peinte : couleur du joueur, ourlet, filet d'or, frange, blason cousu ---------- */
const serge = {}; // la trame : fils croisés en diagonale, en clair et en sombre
function trame(g, k, broderie) { const n = k + (broderie ? 'b' : ''); if (!serge[n]) { const c = document.createElement('canvas'), q = broderie ? 9 : 6; c.width = c.height = q * 8; const x = c.getContext('2d'), N = q * 8; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = broderie ? (i * 2 + j) % (q * 2) / (q * 2) : ((i + Math.floor(j / 3) * 3) % q) / q, h = Math.abs(Math.sin(Math.floor(i / 3) * 12.9 + Math.floor(j / 3) * 78.2) * 43758.5) % 1, v = Math.sin(d * Math.PI) * .75 + h * .25; x.fillStyle = v > .5 ? 'rgba(255,236,205,' + (v - .5) * .26 + ')' : 'rgba(28,12,44,' + (.5 - v) * .46 + ')'; x.fillRect(i, j, 1, 1); } serge[n] = c; } const p = g.createPattern(serge[n], 'repeat'); p.setTransform(new DOMMatrix().scale(1 / k)); return p; }
// k : finesse de l'image, 2 pour Ultra et Normal, 1 pour Potato
export function peindreToile(c, pid, hex, k = 1) {
  const F = globalThis.FOF; c.width = TW * k; c.height = TH * k; const g = c.getContext('2d'), w = TW, h = TH; g.scale(k, k); let s = 7 + pid * 31; const al = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const H = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16)), ton = (k, q, a) => 'rgba(' + H.map((x, i) => Math.round(x * (1 - k) + q[i] * k)) + ',' + a + ')', NUIT = [44, 18, 58], MIEL = [255, 206, 140];
  const contour = e => { const p = new Path2D(), n = 40; p.moveTo(e, e * .9); p.lineTo(w - e, e * .9); for (let i = 0; i <= n; i++) { const u = 1 - i / n; p.lineTo(e + u * (w - 2 * e), bas(u) * h - e * 1.25 - 22); } p.closePath(); return p; };
  g.clearRect(0, 0, w, h); // la frange d'abord : des fils, du vide entre eux
  for (let x = 1; x < w; x += 5.2) { const u = x / w, y = bas(u) * h - 26, l = 20 + al() * 5; g.strokeStyle = ton(.15 + .4 * al(), NUIT, 1); g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (al() - .5) * 3, y + l); g.stroke(); }
  g.save(); g.clip(contour(0)); g.fillStyle = ton(.10, NUIT, 1); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 620; i++) { const x = al() * w, y = al() * h, l = 40 + al() * 110, k = al(); g.strokeStyle = k < .5 ? ton(.10 + .22 * al(), NUIT, .30) : ton(.06 + .20 * al(), MIEL, .26); g.lineWidth = 3 + al() * 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (al() - .5) * 9, y + l / 2, x + (al() - .5) * 7, y + l); g.stroke(); } // touches dans le sens de la chute
  for (let i = 0; i < 26; i++) { const x = al() * w, y = al() * h, r = 30 + al() * 80, q = g.createRadialGradient(x, y, 0, x, y, r), t = al() > .5 ? MIEL : NUIT; q.addColorStop(0, ton(.45, t, .17)); q.addColorStop(1, ton(.45, t, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } // teinture inégale, toile passée par endroits
  const o = g.createLinearGradient(0, 0, 0, h); o.addColorStop(0, 'rgba(30,14,50,.30)'); o.addColorStop(.22, 'rgba(30,14,50,0)'); o.addColorStop(.75, 'rgba(30,14,50,0)'); o.addColorStop(1, 'rgba(30,14,50,.28)'); g.fillStyle = o; g.fillRect(0, 0, w, h); g.restore();
  g.lineJoin = 'round'; g.strokeStyle = ton(.46, NUIT, .85); g.lineWidth = 17; g.stroke(contour(8)); g.strokeStyle = '#d9a748'; g.lineWidth = 3.6; g.stroke(contour(19)); // ourlet plus sombre, un seul filet d'or fin
  g.setLineDash([4, 3.4]); g.strokeStyle = ton(.62, NUIT, .8); g.lineWidth = 1.5; g.stroke(contour(12.5)); g.strokeStyle = 'rgba(92,48,16,.75)'; g.lineWidth = 1.3; g.setLineDash([1.6, 3]); g.stroke(contour(19)); g.setLineDash([]); // le fil de l'ourlet, et la torsade du filet
  if (k > 1) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = trame(g, k); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  const B = F && F.Blasons; if (!B || !B.pret) return; const e = document.createElement('canvas'); e.width = Math.round(w * .72 * k); e.height = Math.round(e.width * 131 / 116); F.Blason.rendre(e, F.Blason.lire(B.pour(pid)), '#ffe9d2', true); if (k > 1) { const b = e.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = .8; b.fillStyle = trame(b, 1, true); b.fillRect(0, 0, e.width, e.height); } // brodé : fils couchés en biais
  g.save(); g.shadowColor = 'rgba(23,16,43,.75)'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.drawImage(e, w * .14, h * .125, w * .72, w * .72 * 131 / 116); g.restore();
}

export function creerCapitales({ THREE, uVent, basse, pret }) {
  let G = null, M = {}; const attente = [], toiles = [];
  const promesse = fetch(new URL('../assets/capitale/banniere.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('banniere.bin ' + r.status); return r.arrayBuffer(); }).then(b => {
    const n = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), e = J[basse ? 'basse' : 'fine'], o = 4 + n, d = e.d.map(x => o + x), A = (T, i, k) => new T(b.slice(d[i], d[i] + e.n * k * T.BYTES_PER_ELEMENT));
    const p = A(Int16Array, 0, 3), P = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P[i] = p[i] / 32767 * e.ech; const u = A(Uint16Array, 2, 2), T = new Float32Array(u.length); for (let i = 0; i < u.length; i++) T[i] = u[i] / 65535 * 7;
    const idx = new Uint16Array(b.slice(d[4], d[4] + e.tri * 6)), at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(A(Int8Array, 1, 3), 3, true), uv: new THREE.BufferAttribute(T, 2), aInfo: new THREE.BufferAttribute(A(Uint8Array, 3, 4), 4, true) };
    const part = (a, z) => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(idx.slice(a * 3, z * 3), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.6, 0), 3.8); g.userData = { partage: true }; return g; };
    G = [part(0, e.socle), part(e.socle, e.tri)]; attente.splice(0).forEach(f => f()); if (pret) pret(); });
  promesse.catch(e => console.warn('Bannière de capitale : ' + e.message));
  const laine = { value: null }; if (!basse) { const t = laine.value = new THREE.TextureLoader().load(new URL('../assets/salle/laine.webp', import.meta.url).href, () => pret && pret()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } // la laine du drap du coffre : relief et grain, vus de près
  // bois, pierre, or : trois couches qui se répètent, puis leurs reliefs (pas de relief en Potato)
  const C0 = basse ? 128 : 512, NC = basse ? 3 : 6, vide = new Uint8Array(4 * NC).fill(128), mats = { value: new THREE.DataArrayTexture(vide, 1, 1, NC) }; mats.value.needsUpdate = true;
  { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = C0; c.height = C0 * NC; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, C0, C0 * NC).data.buffer), C0, C0, NC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = basse ? 2 : 8; t.needsUpdate = true; mats.value.dispose(); mats.value = t; if (pret) pret(); }; im.src = new URL('../assets/capitale/matieres' + (basse ? '-bas' : '') + '.webp', import.meta.url).href; }
  const DEPLIER = 'if (floor(aInfo.y * 6.4 + .5) < .5) { float ch = uv.y * uv.y; transformed.z += ch * (.10 * sin(uVent * 1.9 + position.x * 1.3 - uv.y * 3.4) + .035 * sin(uVent * 4.3 + position.x * 3.1 + uv.y * 5.)); transformed.x += ch * .05 * sin(uVent * 1.3 + 1.); }'; // la brise : rien en haut, un balancement lent vers les pointes
  function matiere(tex) {
    const m = new THREE.MeshStandardMaterial({ roughness: .86, side: THREE.DoubleSide, map: tex });
    m.onBeforeCompile = s => { s.uniforms.uVent = uVent; s.uniforms.tLaine = laine; s.uniforms.tMats = mats; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVent; attribute vec4 aInfo; varying vec4 vInfo; varying vec3 vLb, vNb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo = aInfo; vLb = position; vNb = normal; ' + DEPLIER);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vInfo; varying vec3 vLb, vNb; float cOr = 0., cRug = .86, hCo = 0.; vec2 cUv, cUx, cUy; uniform highp sampler2DArray tMats; ${basse ? '' : 'uniform sampler2D tLaine;'}
float cH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(cH(i), cH(i + vec2(1., 0.)), f.x), mix(cH(i + vec2(0., 1.)), cH(i + 1.), f.x), f.y); }`)
        .replace('#include <map_fragment>', `{ float m = floor(vInfo.y * 6.4 + .5), ao = vInfo.x; vec3 c;
  if (m < .5) { vec4 t = texture2D(map, vMapUv); if (t.a < .42) discard; c = t.rgb / max(t.a, .42); ${basse ? '' : 'c *= .62 + .76 * texture2D(tLaine, vMapUv * vec2(3.2, 4.37)).b;'} if (!gl_FrontFacing) c *= vec3(.50, .46, .56); }
  else if (m < 3.5) { // la même image que le relief : posée le long du fil pour le bois, sur la face la plus tournée vers nous pour la pierre et l'or
    vec3 px = dFdx(vLb), py = dFdy(vLb), an = abs(vNb); float us = vInfo.z, te = vInfo.w; bool tv = abs(vLb.y - 4.70) < .11 && vLb.z > .09;
    if (m < 1.5) { float a = abs(2. * vMapUv.x - 1.) * .40; cUv = vec2(vMapUv.y * .58, a + (tv ? .5 : 0.)); cUx = vec2((tv ? px.x : px.y) * .58, dFdx(a)); cUy = vec2((tv ? py.x : py.y) * .58, dFdy(a)); }
    else { float e = m < 2.5 ? 1.15 : 1.9; if (an.y > .62) { cUv = vLb.xz; cUx = px.xz; cUy = py.xz; } else if (an.x > an.z) { cUv = vLb.zy; cUx = px.zy; cUy = py.zy; } else { cUv = vLb.xy; cUx = px.xy; cUy = py.xy; } cUv = cUv * e + te * vec2(7.3, 3.9); cUx *= e; cUy *= e; }
    vec3 t = textureGrad(tMats, vec3(cUv, m - 1.), cUx, cUy).rgb; c = pow(t, vec3(2.2)); float vif = smoothstep(.54, .74, us), creux = smoothstep(.50, .34, us), gros = cN(vLb.xy * 3.1 + vLb.z * 2.7);
    if (m < 1.5) { c *= 1.15 + .5 * gros; c = mix(c, c * vec3(1.9, 1.75, 1.55) + .012, vif * (.35 + .5 * gros)); c *= 1. - .55 * creux; c *= mix(.55, 1., smoothstep(.30, .95, vLb.y)); cRug = .62 + .2 * gros; } // arêtes polies par les mains, pied noirci
    else if (m < 2.5) { c *= mix(vec3(.66, .62, .74), vec3(1.16, 1.04, .90), te); c = mix(c, c * 1.5 + vec3(.035, .028, .020), vif * smoothstep(.25, .6, gros + .3 * t.r)); float mo = smoothstep(.52, .72, cN(vLb.xz * 5.3 + 4.) * .65 + cN(vLb.xz * 15. + vLb.y * 9.) * .35 + .22 * (1. - ao)) * smoothstep(-.1, .5, vNb.y + .35); c = mix(c, vec3(.060, .085, .028) * (.6 + 1.1 * t.g), mo * .78); c = mix(c, vec3(.30, .21, .13) * (.5 + t.r), smoothstep(.14, .0, vLb.y) * .45); } // arêtes éclatées plus claires, mousse dans les joints, terre au pied
    else { c *= mix(vec3(.30, .22, .20), vec3(.78, .74, .66), smoothstep(.38, .60, us)) * mix(.55, 1.15, smoothstep(.25, .75, t.g)); c += vec3(.62, .42, .15) * vif * (.3 + t.r); c *= mix(.45, 1., smoothstep(.15, .7, ao)); cOr = 1.; cRug = .22 + .40 * (1. - t.r); } }
  else { // chanvre : trois brins tordus, leurs fibres, creux presque noirs, paille vieillie par endroits
    float p = vMapUv.x * 3. + vMapUv.y * 4.75, b = abs(fract(p) * 2. - 1.), id = floor(p), lw = fwidth(p), net = 1. - smoothstep(.35, .9, lw); hCo = mix(.6, sqrt(max(0., 1. - b * b)), net);
    float fi = cN(vec2(p * 9., vMapUv.y * 9. - vMapUv.x * 5.)) * .6 + cN(vec2(p * 21., vMapUv.y * 14.) + 7.) * .4, vi = cN(vLb.xz * 13. + vInfo.w * 9.); c = mix(vec3(.37, .225, .088), vec3(.76, .55, .27), fi * .75 + .25 * vi); c = mix(c, vec3(.27, .185, .12), smoothstep(.5, .8, vi) * .55); c *= mix(.16, 1.06, smoothstep(.10, .85, hCo)); c += vec3(.16, .12, .06) * smoothstep(.74, .9, fi) * hCo; cRug = .95; }
  c *= mix(vec3(.30, .24, .42), vec3(1.), smoothstep(.12, .78, ao)); diffuseColor.rgb = c; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${basse ? '' : `{ vec2 lu = vMapUv * vec2(3.2, 4.37), lx = dFdx(lu), ly = dFdy(lu), lg = (texture2D(tLaine, lu).rg - .5) * (1. - step(.05, vInfo.y)) * 1.1; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px), T = r1 * lx.x + r2 * ly.x, Bt = r1 * lx.y + r2 * ly.y; float mx = max(dot(T, T), dot(Bt, Bt)); if (mx > 0.) normal = normalize(normal - (T * lg.x + Bt * lg.y) * inversesqrt(mx)); }
if (vInfo.y > .55) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float de = dot(px, r1); vec3 gr = sign(de) * (dFdx(hCo) * r1 + dFdy(hCo) * r2) * .013; normal = normalize(abs(de) * normal - gr); }
if (vInfo.y > .1 && vInfo.y < .55) { float m = floor(vInfo.y * 6.4 + .5); vec2 lg = (textureGrad(tMats, vec3(cUv, m + 2.), cUx, cUy).rg - .5) * (m > 2.5 ? 2.6 : 1.3); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px), T = r1 * cUx.x + r2 * cUy.x, Bt = r1 * cUx.y + r2 * cUy.y; float mx = max(dot(T, T), dot(Bt, Bt)); if (mx > 0.) normal = normalize(normal - (T * lg.x + Bt * lg.y) * inversesqrt(mx)); }`}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = cRug;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = .55 * cOr;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vInfo.y < .05 ? .24 : .12 - .12 * cOr);
if (cOr > .5) { vec3 rf = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); float h = rf.y + .25 * rf.x * sign(-rf.x); totalEmissiveRadiance += diffuseColor.rgb * (vec3(2.3, 1.9, 1.35) * smoothstep(.42, .80, h) + vec3(.16, .11, .13) + vec3(1., .46, .18) * smoothstep(-.15, -.6, rf.y) * .55) * vInfo.x; } // le métal renvoie la pièce : fenêtre en haut, bois chaud en bas
`); };
    m.customProgramCacheKey = () => 'capitale-banniere' + (basse ? 'b' : ''); return m;
  }
  function toile(i, hex) { // repeinte seulement si le blason ou la couleur change
    const B = globalThis.FOF && globalThis.FOF.Blasons, cle = hex + (B ? B.pour(i) + B.pret : ''); let t = toiles[i]; if (!t) { t = toiles[i] = new THREE.CanvasTexture(document.createElement('canvas')); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = basse ? 2 : 8; t.cle = ''; }
    if (t.cle !== cle) { peindreToile(t.image, i, hex, basse ? 1 : 2); t.cle = cle; t.needsUpdate = true; } return t;
  }
  function royal(i, hex) {
    const g = new THREE.Group(), h = new THREE.Group(); g.add(h); g.userData.haut = h; g.name = 'royal' + i; const mat = M[i] || (M[i] = matiere(toile(i, hex))); toile(i, hex);
    const poser = () => { [[G[0], g], [G[1], h]].forEach(([geo, ou]) => { const q = new THREE.Mesh(geo, mat); q.castShadow = q.receiveShadow = true; ou.add(q); }); }; if (G) poser(); else attente.push(poser); return g;
  }
  return { royal, toile, promesse, get triangles() { return G ? (G[0].index.count + G[1].index.count) / 3 : 0; } };
}
