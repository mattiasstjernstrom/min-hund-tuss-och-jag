// Svarta skogen bortom den sista gläntan. Här lyser ingenting av sig självt: blommorna sover tills Skimmer går förbi med lysande horn.
// Ligger i stadens grupp, så x = u och z = v. Stigen och måtten finns i world.js (SVST, SVG).
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
import { lagBana, bana, framfor } from './skog.js';
const { build, at, S, Cy } = G.verktyg, { rnd, lerp, smooth, clamp } = W, { M, glow, geo } = G, TAU = 6.2832;
const BAN = lagBana(W.SVST); export const LANGD = BAN.at(-1)[2], vid = s => bana(s, BAN), langs = (u, v) => BAN.reduce((m, p) => { const d = Math.hypot(p[0] - u, p[1] - v); return d < m[0] ? [d, p[2]] : m; }, [99, 0])[1]; // meter längs stigen, och tvärtom

// ---------- Blommorna ----------
const blad = (r, l, w, bojd, n) => Array.from({ length: n }, (_, i) => { // kronblad som böjer sig utåt, ett lager
  const g = new THREE.PlaneGeometry(w, l, 4, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), t = p.getY(k) / l + .5, b = Math.sin(Math.min(1, .1 + t * .86) * Math.PI) ** .6; p.setXYZ(k, x * b, t * l * Math.cos(bojd * t), r + t * l * Math.sin(bojd * t) - x * x * 3 * w); } g.rotateY(i / n * TAU); return g; });
function blomma(c0, c1, mitt) { // utslagen blomma, origo där stjälken slutar
  const l = [...blad(.02, .25, .2, 1.3, 6).map(g => [g, c0, c1]), ...blad(.015, .17, .14, .75, 5).map(g => [g.rotateY(.5), c0, c1]), [S(10, 7), mitt, 0xffffff, at(0, .035, 0, .05, .045, .05)]];
  for (let i = 0; i < 6; i++) { const a = i * 1.05; l.push([S(6, 5), 0xfff2b0, 0xffffff, at(Math.cos(a) * .045, .12, Math.sin(a) * .045, .013, .013, .013)], [Cy(.004, .004, .1, 4), mitt, 0xffffff, at(Math.cos(a) * .035, .07, Math.sin(a) * .035)]); } return build(l);
}
const STJ = .42, knopp = () => build([[S(12, 10), 0x3c4a5c, 0x7686a0, at(0, STJ + .085, 0, .058, .115, .058)], [S(10, 6), 0x24382c, 0x3c5a44, at(0, STJ + .02, 0, .05, .045, .05)]]), // sluten och grå
  stjalk = () => build([[Cy(.013, .02, STJ, 6), 0x24382c, 0x4a6a50, at(0, STJ / 2, 0)], ...[0, 2.2, 4.1].map((a, i) => [S(9, 6), 0x22362a, 0x4c6e54, at(Math.sin(a) * .13, .07 + i * .05, Math.cos(a) * .13, .05, .018, .15, -.45, a, 0)])]);
const FARG = [[0x1238c8, 0x4aa4f4, 0xffe09a], [0x4a1eb4, 0xa878f0, 0xffd0a0], [0x0a7a70, 0x48d8b8, 0xfff0a0]], SKEN = [0x3a9cff, 0x9a70ff, 0x36e0c0];

function platser() { // var blommorna står: två och två längs stigen och i en ring längst in
  W.setSeed(463); const l = [], lagg = (u, v, s) => { const d = W.dSvart(u, v); if (d > .12 && d < 2.2 && W.dSkog(u, v) > .9 && !l.some(q => Math.hypot(q.u - u, q.v - v) < .62)) l.push({ u, v, s, f: rnd() * 3 | 0, a: rnd() * TAU, y: W.botten(u, v), k: 0 }); };
  for (let s = 5; s < LANGD - 2; s += .75) { const [u, v, a] = vid(s + rnd() * .3); for (const e of [-1, 1]) { const o = e * (1.85 + rnd() * .9); if (rnd() < .82) lagg(u + Math.cos(a) * o, v - Math.sin(a) * o, .8 + rnd() * .55); } }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = W.SVG[2] + .3 + rnd() * .9; lagg(W.SVG[0] + Math.cos(a) * r, W.SVG[1] + Math.sin(a) * r, .9 + rnd() * .6); } return l;
}
export function svart(mark, granar) {
  const g = new THREE.Group(), T = { g }; g.add(mark(4, 26, -140, -140 + 45 * 78 / 98, 28, 45));
  { // granarna, tätt intill. De som står framför stigen är små
    W.setSeed(461); const L = { fir: [], fern: [], rock: [], bush: [] }, alla = granar.map(o => [o.x, o.z]), D = W.dSvart, add = (k, u, v, s) => L[k].push({ x: u, y: W.botten(u, v), z: v, a: rnd() * TAU, s, c: rnd() });
    for (let i = 0; i < 4200 && L.fir.length < 190; i++) { const u = lerp(-34, 20, rnd()), v = lerp(-144, -98, rnd()), d = D(u, v); if (d < 2.1 || d > 17 || W.dSkog(u, v) < 2) continue; const h = framfor(u, v, D) * .105 - .1; if (h < .22 || Math.hypot(u - W.SVG[0], v - W.SVG[1]) < 6 && v > W.SVG[1]) continue; if (alla.some(q => Math.hypot(q[0] - u, q[1] - v) < (h < .6 ? 1.3 : d < 7 ? 1.9 : 2.8))) continue; alla.push([u, v]); add('fir', u, v, Math.min(h, 1.15 + rnd() * .65, .45 + d * .3)); }
    for (let i = 0; i < 620; i++) { const u = lerp(-32, 6, rnd()), v = lerp(-134, -102, rnd()), d = D(u, v), r = rnd(); if (d < .9 || d > 7 || W.dSkog(u, v) < 1) continue; r < .6 ? add('fern', u, v, .8 + rnd() * .6) : r < .82 ? framfor(u, v, D) > 2 && add('bush', u, v, .5 + rnd() * .5) : framfor(u, v, D) > 1 && add('rock', u, v, .3 + rnd() * .5); }
    const I = G.instance; g.add(I(geo.firT, M.trunk, L.fir, { vy: .15 }), I(geo.firL, M.fir, L.fir, { vy: .15, tint: [.3, .48, .3] }), I(geo.rock, M.rock, L.rock, { sink: .12, tilt: .5 }), I(geo.bush, M.bush, L.bush, { tint: [.3, .45, .35] }), I(geo.fern, M.fern, L.fern, { ns: 1 })); }
  const B = T.blom = platser(), o = new THREE.Object3D(), inst = (ge, m, n) => { const q = new THREE.InstancedMesh(ge, m, n); q.frustumCulled = false; g.add(q); return q; };
  const stj = inst(stjalk(), M.solid, B.length), kn = inst(knopp(), M.solid, B.length), ljus = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x9aa6b4, side: THREE.DoubleSide, fog: false }), ut = FARG.map((f, i) => inst(blomma(...f), ljus, B.length)); ut.forEach(q => q.count = 0);
  B.forEach((b, i) => { o.position.set(b.u, b.y - .02, b.v); o.rotation.set(0, b.a, 0); o.scale.setScalar(b.s); o.updateMatrix(); stj.setMatrixAt(i, o.matrix); b.i = i; b.l = langs(b.u, b.v); b.q = glow(SKEN[b.f], 1, 0); b.q.position.set(b.u, b.y + .5 * b.s, b.v + .1); b.q.visible = false; g.add(b.q); });
  T.rita = () => { const n = [0, 0, 0]; for (const b of B) { const k = b.k, e = k * k * (3 - 2 * k), y = b.y - .02; o.rotation.set(0, b.a, 0); o.position.set(b.u, y, b.v); o.scale.setScalar(b.s * (1 - e) || .0001); if (e > 0) o.position.y += STJ * b.s * e; o.updateMatrix(); kn.setMatrixAt(b.i, o.matrix);
    if (e > .02) { const ov = 1 + .22 * Math.sin(k * Math.PI); o.position.set(b.u, y + STJ * b.s, b.v); o.rotation.set(.34, b.a * .2, .1 * Math.sin(b.a), 'XYZ'); o.scale.set(b.s * 1.15 * e * ov, b.s * 1.15 * lerp(1.25, 1, e) * e, b.s * 1.15 * e * ov); o.updateMatrix(); ut[b.f].setMatrixAt(n[b.f]++, o.matrix); } } ut.forEach((q, i) => { q.count = n[i]; q.instanceMatrix.needsUpdate = true; }); kn.instanceMatrix.needsUpdate = true; }; T.rita();
  // det blå skimret långt borta, innan man har kommit på vem som lyser
  T.hint = glow(0x2a78ff, 4.6, 0); T.hint.material.depthTest = false; T.hint2 = glow(0xa8dcff, 1.5, 0); g.add(T.hint, T.hint2); T.h = { k: 0, u: 0, v: 0 }; return T;
}
// o: oppna blommornas nummer som ska vara utslagna (Set)
export function levaSvart(T, dt, t, o) {
  let ny = false; for (const b of T.blom) { const m = o.oppna.has(b.i) ? 1 : 0; if (b.k !== m) { b.k = clamp(b.k + (m ? dt * 1.5 : -dt * 3)); ny = true; } b.q.visible = b.k > .01; if (b.q.visible) { b.q.scale.setScalar(2.3 * b.s * (1 + .07 * Math.sin(t * 1.4 + b.i))); b.q.material.opacity = b.k * (.24 + .05 * Math.sin(t * 1.1 + b.i * 2.3)); } } if (ny) T.rita();
  const h = T.h; for (const [q, a] of [[T.hint, .85], [T.hint2, .8]]) { q.visible = h.k > .01; if (q.visible) { q.position.set(h.u, W.botten(h.u, h.v) + 1.6 + .12 * Math.sin(t * 5), h.v); q.material.opacity = h.k * a * (.85 + .15 * Math.sin(t * 3.3)); } }
}
