/* Paths to the Crown - petites vies de la carte (v1.0) : fumee des cites et de la capitale, papillons des plaines, lucioles des marais.
   Tout bouge dans la carte graphique : trois dessins au plus, rien a calculer image par image. Aucune lumiere ajoutee, aucune regle touchee.
   Interrupteurs : FOF.vie3d = { fumee, papillons, lucioles } ; tout s'arrete avec les animations. */
import * as THREE from '../lib/three/three.module.js';
const F = window.FOF, REG = F.vie3d = F.vie3d || { fumee: true, papillons: true, lucioles: true };
function alea(g) { return () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const CENTRE = (corps, taille) => `
  vec3 cV = instanceMatrix[3].xyz; ${corps}
  vec4 mvPosition = modelViewMatrix * vec4(cV, 1.); mvPosition.xy += ${taille}; gl_Position = projectionMatrix * mvPosition;`;
function matiere(nom, o, tete, corps, alpha, T) { // aGr : graine, phase, taille, force
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o });
  m.onBeforeCompile = s => { s.uniforms.uT = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec4 aGr; varying float vF;\n' + tete).replace('#include <project_vertex>', corps);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;').replace('#include <map_fragment>', '#include <map_fragment>\n' + alpha); };
  m.customProgramCacheKey = () => 'vie-' + nom; return m;
}
export function creerVie(O) {
  const T = { value: 0 }; let G = null, fum = null, cle = '', moi = null;
  const o3 = new THREE.Object3D();
  function lot(nom, geo, mat, n, ordre) { const im = new THREE.InstancedMesh(geo, mat, n); im.name = nom; im.frustumCulled = false; im.renderOrder = ordre; im.count = 0; geo.setAttribute('aGr', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); G.add(im); return im; }
  function poser(im, l) { const a = im.geometry.attributes.aGr; im.count = Math.min(l.length, a.count); for (let i = 0; i < im.count; i++) { const q = l[i]; o3.position.set(q[0], q[1], q[2]); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); a.setXYZW(i, q[3], q[4], q[5], q[6]); } im.instanceMatrix.needsUpdate = a.needsUpdate = true; }
  function rond() { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.22, 'rgba(255,255,255,.85)'); g.addColorStop(.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
  function monter() {
    G = new THREE.Group(); G.name = 'vie'; moi = O.monde(); cle = ''; const R = alea((O.graine() | 0) + 77), leger = O.legere(), P = O.places();
    // fumee : chaque bouffee monte, s'elargit, derive avec le vent et s'efface
    fum = lot('fumee', new THREE.PlaneGeometry(1, 1), matiere('fumee', { map: O.nuee(), color: '#eadcd8' }, '', CENTRE('float u = fract(uT * .085 + aGr.y); vF = aGr.w * smoothstep(0., .12, u) * (1. - smoothstep(.35, 1., u)); cV += vec3(.55 * u * u + .07 * sin(u * 7. + aGr.x * 6.3), 1.25 * u, .22 * u * u);', 'mat2(cos(aGr.x * 6.3 + u), -sin(aGr.x * 6.3 + u), sin(aGr.x * 6.3 + u), cos(aGr.x * 6.3 + u)) * position.xy * aGr.z * (.35 + 1.25 * u)'), 'diffuseColor.a *= vF;', T), leger ? 48 : 120, 4);
    // papillons : deux ailes qui battent, un vol en boucles au-dessus des herbes
    const ail = new THREE.BufferGeometry(); ail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .5, 1, 0, .75, .8, 0, -.45, 0, 0, .5, .8, 0, -.45, 0, 0, -.35, 0, 0, .5, -.8, 0, -.45, -1, 0, .75, 0, 0, .5, 0, 0, -.35, -.8, 0, -.45], 3));
    const pap = lot('papillons', ail, matiere('papillons', { side: THREE.DoubleSide, color: '#fff' }, 'varying vec3 vC;', `
      float a = uT * (.34 + .2 * aGr.y) + aGr.x * 6.3, bat = .25 + 1.05 * abs(sin(uT * 8. + aGr.x * 40.)) * step(.12, fract(uT * .23 + aGr.y)); vF = 1.;
      vec3 cV = instanceMatrix[3].xyz + vec3(sin(a) * .7 + .25 * sin(a * 2.7), .12 * sin(a * 3.1) + .05 * sin(uT * 8. + aGr.x * 40.), cos(a * .8) * .6 + .2 * cos(a * 3.3));
      float c = a + 1.2 + .6 * sin(a * 2.7); vec3 p = vec3(position.x * cos(bat), abs(position.x) * sin(bat), position.z) * aGr.z; p.xz = mat2(cos(c), -sin(c), sin(c), cos(c)) * p.xz;
      vC = aGr.w < .34 ? vec3(.72, .40, .05) : aGr.w < .67 ? vec3(.58, .40, .22) : vec3(.62, .16, .03); vC *= .45 + .55 * (1. - abs(position.x));
      vec4 mvPosition = modelViewMatrix * vec4(cV + p, 1.); gl_Position = projectionMatrix * mvPosition;`, 'diffuseColor.rgb = vC;', T), leger ? 14 : 36, 3);
    const av = pap.material.onBeforeCompile; pap.material.onBeforeCompile = s => { av(s); s.fragmentShader = s.fragmentShader.replace('varying float vF;', 'varying float vF; varying vec3 vC;'); };
    const lp = []; O.par('P').forEach(t => { const q = P[t], n = leger ? 1 : 3; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = .8 + R() * 1.1, x = q.pion.x + Math.cos(a) * d, z = q.pion.z + Math.sin(a) * d, h = O.hauteur(x, z); if (h > .05) lp.push([x, h + .42 + R() * .25, z, R(), R(), .050 + .018 * R(), R()]); } }); poser(pap, lp);
    // lucioles : elles s'allument et s'eteignent doucement au-dessus des mares
    const luc = lot('lucioles', new THREE.PlaneGeometry(1, 1), matiere('lucioles', { map: rond(), color: '#ffb648', blending: THREE.AdditiveBlending }, '', CENTRE('float a = uT * .22 + aGr.x * 6.3; vF = pow(max(0., sin(uT * (.7 + .5 * aGr.y) + aGr.x * 30.)), 3.) * aGr.w; cV += vec3(.35 * sin(a * 1.7), .12 * sin(a * 2.9), .35 * cos(a * 1.3));', 'position.xy * aGr.z'), 'diffuseColor.a *= vF;', T), leger ? 24 : 80, 5);
    const ll = []; O.par('Ma').forEach(t => { const q = P[t], n = leger ? 4 : 9; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = .5 + R() * 1.7, x = q.pion.x + Math.cos(a) * d, z = q.pion.z + Math.sin(a) * d; ll.push([x, Math.max(0, O.hauteur(x, z)) + .25 + R() * .45, z, R(), R(), .13 + .08 * R(), .8 + .2 * R()]); } }); poser(luc, ll);
    moi.racine.add(G);
  }
  return {
    maj(st) { // la fumee suit les cites baties et les capitales habitees
      if (!O.monde()) return; if (moi !== O.monde()) monter(); const l = [], R = alea(5), add = (x, y, z, n, t, f) => { const r = R(); for (let i = 0; i < n; i++) l.push([x, y, z, (r + i * .37) % 1, (r + i / n) % 1, t, f]); };
      st.map.terr.forEach(t => { t.blds.forEach((b, i) => { if (b.t !== 'Ci') return; const q = O.lieuBat(t.id, i, b); add(q.x + .12, O.hauteur(q.x, q.z) + .75, q.z - .1, O.legere() ? 3 : 5, .7, .95); }); });
      st.players.forEach(p => { if (!p.alive || p.capital === null) return; const t = st.map.terr[p.capital]; if (t.ctrl !== p.id || t.blds.some(b => b.t === 'Ci')) return; const i = t.blds.findIndex(b => b.t !== 'P'); if (i < 0) return; const q = O.lieuBat(t.id, i, t.blds[i]); add(q.x, O.hauteur(q.x, q.z) + .6, q.z, O.legere() ? 3 : 4, .58, .75); });
      const c = l.map(q => q[0].toFixed(1) + q[2].toFixed(1)).join(); if (c !== cle) { cle = c; poser(fum, l); }
    },
    avancer(dt, actif) { if (!G) return false; for (const im of G.children) im.visible = actif && REG[im.name] && im.count > 0; if (actif) T.value += dt; return actif && G.children.some(x => x.visible); },
    finir() { if (!G) return; G.removeFromParent(); G.children.forEach(x => { x.geometry.dispose(); x.material.dispose(); x.dispose(); }); G = moi = null; }
  };
}
