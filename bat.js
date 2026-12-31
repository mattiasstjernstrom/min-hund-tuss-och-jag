// Ekan: båten i kanalen och på gölen, Toves pappa ombord, och lysgrottan man åker genom på vägen hem
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
import { eka, folk, FOLK } from './stad.js';
const { build, at, S, Cy, B, node, warp } = G.verktyg, { rnd, lerp, smooth, clamp } = W, { M, mesh, glow } = G, V = (x, y, z) => new THREE.Vector3(x, y, z), TRA = [0x4a3322, 0x9a7450];

// plats ombord: [åt sidan, höjd, framåt]
export const PLATS = { jag: [0, .1, .42], tuss: [0, .81, 1.42], kotte: [.42, .73, .4], pappa: [0, .16, -1.3], flinga: [0, 2.32, 2.34] }, SANK = .25;
export function bat(T) {
  const g = new THREE.Group(), e = eka(2); e.scale.setScalar(1.35); g.add(e); g.rotation.order = 'YXZ';
  // durk ovanför vattenytan, två tofter och en stolpe i fören med Alvas lykta
  const d = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const k = i < 21 ? 1 : -1, t = (i < 21 ? i / 20 : (40 - i) / 20) * 2 - 1; d[i ? 'lineTo' : 'moveTo'](k * .7 * (1 - Math.abs(t) ** 3), t * 1.78); }
  const l = [[new THREE.ShapeGeometry(d), 0x5a4028, 0x7a5a3c, at(0, .325, 0, 1, 1, 1, -1.5708)], ...[-.4, -.13, .14, .41].map(x => [B(.012, .004, 2.7), 0x3a2818, 0x3a2818, at(x, .328, 0)]), [B(1.5, .07, .36), ...TRA, at(0, .69, .42)], [B(1.1, .07, .42), ...TRA, at(0, .66, -1.38)], [B(.5, .24, .34), 0x6a4a2c, 0xb48a58, at(.3, .45, -.55)], [B(.52, .04, .36), 0x4a3322, 0x8a6442, at(.3, .58, -.55)],
    [Cy(.035, .045, 1.25, 8), ...TRA, at(0, 1.65, 2.28)], [Cy(.022, .022, .34, 6), 0x22242a, 0x565c66, at(0, 2.2, 2.42, 1, 1, 1, 1.5708)], [B(.24, .035, .2), ...TRA, at(0, 2.28, 2.3)], [Cy(.1, .1, .03, 12), 0x22242a, 0x565c66, at(0, 2.03, 2.56)], [Cy(.09, .11, .03, 12), 0x22242a, 0x565c66, at(0, 1.76, 2.56)], ...[0, 1, 2, 3].map(i => [Cy(.008, .008, .26, 4), 0x22242a, 0x565c66, at(Math.cos(i * 1.57 + .78) * .09, 1.9, 2.56 + Math.sin(i * 1.57 + .78) * .09)])];
  g.add(mesh(build(l), M.solid)); const q = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })), gl = glow(0xffb860, 1.5, .55); q.position.set(0, 1.89, 2.56); q.scale.y = 1.3; gl.position.copy(q.position); g.add(q, gl);
  const ar = new THREE.Group(); ar.add(mesh(build([[Cy(.028, .028, 2.7, 7), ...TRA, at(0, 0, -.55, 1, 1, 1, 1.5708)], [B(.05, .24, .7), 0x6b4a2c, 0xc49a68, at(0, 0, -2.05)]]), M.solid)); ar.position.set(.12, 1.2, -1.95); ar.rotation.set(-.42, 0, 0); g.add(ar);
  // pappan, samma figur som i staden
  const p = folk(FOLK.pappa), h = T.eka.hatt.clone(); h.position.set(0, .272, -.03); h.scale.setScalar(1.13); h.rotation.x = -.1; p.head.add(h);
  p.kna = node(p.r, 0, 0, 0, [-1, 1].flatMap(k => [[S(16, 12), 0x24405c, 0x55809c, at(k * .115, .4, .24, .105, .1, .2, .25), , 2], [S(14, 12), 0x24405c, 0x55809c, at(k * .115, .27, .37, .082, .16, .085, -.1), , 2], [S(16, 11), 0x3a2417, 0x7a5232, at(k * .12, .1, .43, .078, .065, .13)]]), M.tyg);
  p.spo = node(p.aR.f, 0, -.22, .03, [[Cy(.007, .016, 1.9, 6), 0x5a3a22, 0xc49a68, at(0, .12, .9, 1, 1, 1, 1.42)], [Cy(.003, .003, 1.5, 4), 0xcfd8d4, 0xf2fbf6, at(0, -.48, 1.84)], [S(10, 8), 0xc23a2a, 0xf0785a, at(0, -1.22, 1.84, .035, .045, .035)]], M.tyg); p.spo.visible = false;
  return { g, q, gl, ar, p };
}
// k: gar, sitter, styr, fiskar. h: huvudet åt sidan
export function pappaPose(p, k, t, h = 0, sp = 0) {
  const bl = (t + p.fas) % 3.7 < .13, sit = k !== 'gar'; p.lids.visible = bl; p.eyes.visible = !bl; p.kna.visible = sit; p.spo.visible = k === 'fiskar'; p.body.scale.set(1, 1, 1);
  if (!sit) { const s = Math.sin(p.ph || 0), m = Math.min(1, sp / 2); p.r.position.y += Math.abs(s) * .06 * m; p.body.rotation.set(.08 * m, 0, s * .06 * m); p.head.rotation.set(-.05, h || Math.sin(t * .8) * .3, 0); p.aL.rotation.set(-s * .7 * m - .1, 0, .2); p.aR.rotation.set(s * .7 * m - .1, 0, -.2); p.aL.f.rotation.x = p.aR.f.rotation.x = -.4; return; }
  p.body.rotation.set(.04, 0, Math.sin(t * .9) * .025); p.head.rotation.set(-.02, h || Math.sin(t * .5) * .35, Math.sin(t * .7) * .04); p.aL.rotation.set(-.62, 0, -.02); p.aL.f.rotation.x = -.75; p.aR.rotation.set(-.62, 0, .02); p.aR.f.rotation.x = -.75;
  if (k === 'styr') { const s = Math.sin(t * 1.1); p.aR.rotation.set(-.35 + s * .12, 0, -.5); p.aR.f.rotation.x = -.9; p.body.rotation.y = -.12 + s * .05; }
  if (k === 'fiskar') { const n = smooth(.93, .97, Math.sin(t * .37)) * Math.sin(t * 16) * .06; p.aR.rotation.set(-1.0 + n, 0, .12); p.aR.f.rotation.x = -.35; p.aL.rotation.set(-.95, 0, -.12); p.aL.f.rotation.x = -.7; }
}

// ---------- Lysgrottan ----------
export const GROTTA = [82, 132], ALVA = 108;
export function grotta(tex) {
  W.setSeed(610); const g = new THREE.Group(), [u0, u1] = [66, 148], C = h => new THREE.Color(h), a = new THREE.Color(), mork = C(0x241f38), sten = C(0x5c5480), bla = C(0x3a6a88), lera = C(0x5a4e58), n1 = (u, v) => W.fbm(u * .22 + 3, v * .3 + 7, 3);
  // botten med stränder, och en skrovlig vägg som lutar inåt
  const duk = (nu, nv, f) => { const P = [], K = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, y, z] = f(i / nu, j / nv); P.push(x, y, z); K.push(a.r, a.g, a.b); if (i && j) { const q = i * (nv + 1) + j; I.push(q, q - 1, q - nv - 1, q - 1, q - nv - 2, q - nv - 1); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); b.setIndex(I); b.computeVertexNormals(); const m = new THREE.Mesh(b, G.mat({ vertexColors: true, side: THREE.DoubleSide }, { ground: 1, noflip: 1 })); m.receiveShadow = true; g.add(m); };
  const strand = u => 8.6 + (n1(u, 0) - .5) * 1.6, golv = (u, v) => { const s = strand(u), n = W.noise(u * .7, v * .7); return Math.max(-2.05 + 1.0 * smooth(s + 1.1, s - .3, v) + (n - .5) * .16, lerp(-2.1, .5, smooth(14.3, 17.5, v + (n - .5) * .8))); };
  duk(110, 26, (i, j) => { const u = lerp(u0, u1, i), v = lerp(5.5, 21, j), y = golv(u, v); a.copy(lera).lerp(mork, smooth(-1.3, -2, y) * .5).lerp(bla, W.noise(u * .4 + 9, v * .5) * .35).multiplyScalar(.7 + .5 * W.noise(u, v)); return [u, y, v]; });
  const vagg = (u, h) => { const r = n1(u, h) - .5, k = W.noise(u * .9, h * 1.1) - .5; return [r, k, strand(u) - .7 - h * .12 + r * 2.9 + k * .8 + smooth(4, 8.6, h) * 1.2]; };
  duk(150, 34, (i, j) => { const u = lerp(u0, u1, i), h = j * 8.6, [r, k, v] = vagg(u, h); a.copy(sten).lerp(mork, smooth(3.5, 8.6, h + r * 4)).lerp(bla, clamp(.5 + r * 2.4) * .5 * smooth(5, 0, h)).multiplyScalar(1.15 + k * 1.5 + r * .8); return [u, -1.5 + h, v]; });
  // stenar, droppstenar och svampar
  const l = [], ytor = []; for (let i = 0; i < 90; i++) { const u = lerp(u0, u1, rnd()), bak = i % 3 > 0, v = bak ? strand(u) + lerp(-.6, .5, rnd()) : lerp(14.9, 17, rnd()), r = lerp(.25, bak ? .75 : .95, rnd() ** 2); l.push([warp(new THREE.IcosahedronGeometry(1, 2), .4, 2), 0x2c2742, bak ? 0x7a70a0 : 0x544c74, at(u, golv(u, v) + r * .2, v, r, r * .7, r * .9, 0, rnd() * 6)]); if (r > .4) ytor.push([u, golv(u, v) + r * .82, v]); }
  for (let i = 0; i < 34; i++) { const u = lerp(u0, u1, rnd()), h = lerp(.5, 1.6, rnd()), v = strand(u) - .1; l.push([warp(new THREE.ConeGeometry(.12 + h * .13, h, 8, 3), .16, 3), 0x3a3454, 0x8a80b0, at(u, golv(u, v) + h * .42, v)]); }
  // Alvas stjärna på en slät häll
  l.push([warp(new THREE.IcosahedronGeometry(1, 3), .16, 1.5), 0x4a4468, 0x948ab8, at(ALVA, .1, 8.25, 1.15, 1.35, .42)], ...[[-1.25, -.75, .5], [1.2, -.8, .42], [.35, -1.0, .38]].map(([x, y, r]) => [warp(new THREE.IcosahedronGeometry(1, 2), .4, 2), 0x3a3454, 0x7a70a0, at(ALVA + x, .1 + y, 8.2, r, r * .8, r * .7)])); g.add(mesh(build(l), M.solid));
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const b = i * .6283 + 1.5708, r = i % 2 ? .17 : .4; s[i ? 'lineTo' : 'moveTo'](Math.cos(b) * r, Math.sin(b) * r); }
  const st = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0x8a6c38 })), sg = glow(0xffc860, 4.4, 0); st.position.set(ALVA, .3, 8.7); st.rotation.x = -.2; sg.position.set(ALVA, .3, 8.95); g.add(st, sg);
  const svamp = [], add = (u, y, v, k) => svamp.push({ u, y, v, s: k, a: rnd() * 6.28, k: 0, f: rnd() * 6 }); for (const [u, y, v] of ytor) if (rnd() < .62 && (v > 12 || Math.abs(u - ALVA) > 1.9)) add(u, y - .08, v, lerp(1.1, 2.6, rnd())); for (let i = 0; i < 46; i++) { const u = lerp(u0 + 4, u1 - 4, rnd()), v = strand(u) + lerp(-.35, .35, rnd()); if (Math.abs(u - ALVA) > 2) add(u, golv(u, v) - .03, v, lerp(.9, 3.4, rnd() ** 1.6)); }
  for (let i = 0; i < 64; i++) { const u = lerp(u0 + 3, u1 - 3, rnd()), h = lerp(1.2, 5.6, rnd()); if (Math.abs(u - ALVA) > 2.2 || h > 3.6) add(u, -1.5 + h, vagg(u, h)[2] + .02, lerp(.6, 2, rnd() ** 1.5)); } for (let i = 0; i < 22; i++) { const u = lerp(u0 + 3, u1 - 3, rnd()), v = lerp(15.2, 17.4, rnd()); add(u, golv(u, v) - .03, v, lerp(.7, 1.9, rnd())); }
  const im = new THREE.InstancedMesh(G.itemGeo.svamp, new THREE.MeshBasicMaterial({ vertexColors: true }), svamp.length), o = new THREE.Object3D(); svamp.forEach((q, i) => { o.position.set(q.u, q.y, q.v); o.rotation.y = q.a; o.scale.setScalar(q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q.s > 1.25) { q.g = glow(i % 4 ? 0x5fe8dc : 0x9a8cff, q.s * 1.9, .3); q.g.position.set(q.u, q.y + .25 * q.s, q.v + .1); g.add(q.g); } }); im.frustumCulled = false; g.add(im);
  const fisk = Array.from({ length: 7 }, (_, i) => { const q = glow(0x8dffe6, .5, .5); g.add(q); return { q, f: i * 1.7 }; }); g.visible = false;
  return { g, st, sg, svamp, fisk, k: 0 };
}
export function levaGrotta(R, dt, t, pu, on) {
  R.g.visible = pu > 62; if (!R.g.visible) return; R.k += (on - R.k) * Math.min(1, dt * 1.8); R.st.material.color.setHex(0x8a6c38).lerp(G.verktyg.hue(0xffe49a), R.k); R.sg.material.opacity = R.k * (.55 + .1 * Math.sin(t * 2.2));
  for (const q of R.svamp) { q.k = Math.max(0, q.k - dt * .55); if (q.g) { q.g.material.opacity = .24 + .08 * Math.sin(t * 1.4 + q.f) + q.k * .6; q.g.scale.setScalar(q.s * (1.9 + q.k * 1.6)); } }
  R.fisk.forEach(({ q, f }, i) => { q.position.set(pu + Math.sin(t * .4 + f) * 5 + 1, W.niva(90, 11.5) + .16 + Math.max(0, Math.sin(t * 1.3 + f * 3)) * .04, 11.4 + (i % 2 ? 1 : -1) * (1.4 + .7 * Math.sin(t * .6 + f))); q.material.opacity = .32 + .2 * Math.sin(t * 2 + f); });
}
