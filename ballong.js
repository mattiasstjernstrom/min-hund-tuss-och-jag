// Alvas ballong: korgen, tyget, elden, ringen vid Stora lyktan, vindskupan i staden och resan över bergen
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
const { build, at, S, Cy, B, Co, warp, mix } = G.verktyg, { rnd, lerp, smooth, clamp } = W, { M, mesh, glow } = G, V = (x, y, z) => new THREE.Vector3(x, y, z), VIDE = [0x7a5228, 0xc89a58], VIDE2 = [0x5c3a1c, 0xa87840], REP = [0x6a5636, 0xb89c68];

// plats ombord: [åt sidan, höjd, framåt]
export const OMBORD = { jag: [-.3, .14, -.05], tuss: [.42, .3, .12], kotte: [-.62, .84, .68], flinga: [.86, .84, -.42] };
export const BRANNARE = 2.25;
const stjarna = (R, r, d) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const b = i * .6283 + 1.5708, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(b) * q, Math.sin(b) * q); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };

// en flätad korg med plats för en pojke och hans hund
function korgL() {
  const l = [], r = y => lerp(.8, .97, y / .8) - .05 * Math.sin(y / .8 * 3.14); W.setSeed(710);
  l.push([Cy(.8, .78, .08, 24), 0x4a3018, 0x8a6236, at(0, .1, 0)]);
  for (let i = 0; i < 9; i++) { const y = .08 + i * .085; l.push([new THREE.TorusGeometry(r(y), .056, 6, 30), ...(i % 3 === 1 ? VIDE2 : VIDE), at(0, y, 0, 1, 1, .95, 1.5708)]); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; l.push([Cy(.028, .028, .84, 5), ...VIDE2, at(Math.cos(a) * .93, .44, Math.sin(a) * .93, 1, 1, 1, Math.sin(a) * .2, 0, -Math.cos(a) * .2)]); }
  l.push([new THREE.TorusGeometry(.98, .07, 8, 34), 0x6b4522, 0xd4a664, at(0, .84, 0, 1, 1, 1, 1.5708)]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; l.push([new THREE.TorusGeometry(.078, .02, 5, 9), ...REP, at(Math.cos(a) * .98, .84, Math.sin(a) * .98, 1, 1, 1, 0, -a, 0)]); }
  for (const [i, c] of [[0, 0x8a4a7a], [1, 0x3f7a78], [2, 0xb8703a]]) { const a = 1.05 + i * 2.1, x = Math.cos(a) * 1.08, z = Math.sin(a) * 1.08; l.push([S(12, 9), mix(c, 0x100808, .35), mix(c, 0xffffff, .3), at(x, .46, z, .13, .18, .13)], [Cy(.012, .012, .26, 4), ...REP, at(x * .97, .7, z * .97)]); }
  return l;
}
export const korg = () => { const g = new THREE.Group(); g.add(mesh(build(korgL()), M.solid)); return g; };

const tygM = [{ rim: .5, fade: 1.4, noflip: 1 }, { rim: .5, noflip: 1 }].map(o => G.mat({ vertexColors: true, side: THREE.DoubleSide }, o)); // i luften ska inget tonas bort
const CY = 5.35, RB = 2.3, HY = 1.1, buk = f => [Math.cos(f) * RB, CY + Math.sin(f) * RB * HY];
function tygL() { // sexton våder, med Göstas lappar och Alvas stjärna
  const p = [[.62, 2.86], [.78, 3.0]], l = [], N = 16; for (let i = 0; i <= 15; i++) p.push(buk(lerp(-.86, 1.5708, i / 15))); const F = [[0x1c5054, 0x4fa89e], [0xb89c6c, 0xfff0cc], [0x8e2f22, 0xe06a48], [0xb89c6c, 0xfff0cc]];
  for (let i = 0; i < N; i++) { const a0 = (i - .5) / N * 6.283, w = 6.283 / N, g = new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(Math.max(.001, x), y)), 4, a0, w), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), z = q.getZ(k), a = Math.atan2(x, z), u = ((a - a0) % 6.283 + 6.283) % 6.283 / w, b = 1 + .045 * Math.sin(Math.min(1, u > 2 ? 0 : u) * 3.14); q.setX(k, x * b); q.setZ(k, z * b); } g.computeVertexNormals(); l.push([g, ...F[i % 4]]); }
  l.push([Cy(.34, .5, .1, 16), 0x7a4a20, 0xe0b45a, at(0, CY + RB * HY + .02, 0)], [new THREE.TorusGeometry(.66, .05, 6, 24), ...REP, at(0, 2.88, 0, 1, 1, 1, 1.5708)]);
  // lapparna: bitar av samma buk, strax utanför
  for (const [a, f, w, h, c] of [[.95, .1, .3, .22, 0x6a4a8a], [-.75, .42, .24, .26, 0xd8a030], [.42, -.42, .26, .2, 0xc86a8a], [-1.25, -.15, .28, .24, 0x4a7a3a], [1.7, .35, .3, .24, 0x3a5a9a], [-2.3, .2, .32, .26, 0xb8402c], [2.7, -.2, .3, .25, 0xd8a030], [-.42, -.55, .2, .16, 0x3a5a9a]]) {
    const g = new THREE.PlaneGeometry(1, 1, 5, 5), q = g.attributes.position, ut = (u, v, k) => { const [r, y] = buk(f + v * h * 2); return [Math.sin(a + u * w * 2) * r * k, y, Math.cos(a + u * w * 2) * r * k]; }; for (let k = 0; k < q.count; k++) q.setXYZ(k, ...ut(q.getX(k), q.getY(k), 1.055)); g.computeVertexNormals(); l.push([g, mix(c, 0x100808, .15), mix(c, 0xffffff, .3)]);
    for (let k = 0; k < 16; k++) { const e = (k % 4 + .5) / 4 - .5, s = k >> 2, [x, y, z] = ut(s < 2 ? e : s === 2 ? -.5 : .5, s < 2 ? s - .5 : e, 1.06); l.push([S(5, 4), 0xfff0cc, 0xfff0cc, at(x, y, z, .034)]); }
  }
  { const [r, y] = buk(.2); l.push([stjarna(.8, .37, .1), 0xe0a030, 0xfff0a0, at(0, y - .06, r * 1.07, 1, 1, 1, -.2)]); } return l;
}
export function ballong() {
  const g = new THREE.Group(), k = korg(), e = new THREE.Group(), l = []; g.rotation.order = 'YXZ'; g.add(k, e);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; l.push([Cy(.022, .03, 1.35, 6), 0x3a281c, 0x7c5838, at(Math.cos(a) * .72, 1.5, Math.sin(a) * .72, 1, 1, 1, -Math.sin(a) * .32, 0, Math.cos(a) * .32)]); }
  l.push([new THREE.TorusGeometry(.5, .035, 6, 20), 0x22242a, 0x565c66, at(0, 2.16, 0, 1, 1, 1, 1.5708)], [Cy(.3, .17, .2, 14), 0x4a2f1c, 0xb8743c, at(0, 2.12, 0)], [B(1.0, .03, .05), 0x22242a, 0x565c66, at(0, 2.05, 0)], [B(.05, .03, 1.0), 0x22242a, 0x565c66, at(0, 2.05, 0)]); const s = mesh(build(l), M.solid); g.add(s);
  const r = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, A = V(Math.cos(a) * .97, .86, Math.sin(a) * .97), C = V(Math.cos(a) * .66, 2.88, Math.sin(a) * .66), m = A.clone().lerp(C, .5), d = A.distanceTo(C); r.push([Cy(.012, .012, d, 4), ...REP, o => { o.position.copy(m); o.scale.set(1, 1, 1); o.quaternion.setFromUnitVectors(V(0, 1, 0), C.clone().sub(A).normalize()); }]); } const rep = mesh(build(r), M.solid); g.add(rep);
  const tyg = mesh(build(tygL()), tygM[0]); e.add(tyg);
  const filt = mesh(build([[Cy(.9, .88, .1, 22), 0x7a2c3a, 0xc86a5a, at(0, .56, 0)], [B(1.5, .02, .16), 0xf0dca8, 0xfff0cc, at(0, .615, .3)], [B(1.5, .02, .16), 0xf0dca8, 0xfff0cc, at(0, .615, -.3)], [B(.16, .022, 1.5), 0xd8a030, 0xf0c860, at(.3, .615, 0)], [B(.16, .022, 1.5), 0xd8a030, 0xf0c860, at(-.3, .615, 0)]]), M.solid); g.add(filt);
  const fl = []; for (let i = 0; i < 4; i++) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.tex.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); q.center.set(.5, .06); q.position.set(Math.cos(i * 1.6) * .08, BRANNARE - .04, Math.sin(i * 1.6) * .08); fl.push(q); g.add(q); }
  const gl = glow(0xffb84a, 3.4, .5), g2 = glow(0x66ffd9, 1.5, .4), g3 = glow(0xffa860, 6.5, .2); gl.position.y = BRANNARE + .3; g2.position.y = BRANNARE - .1; g3.position.y = CY - .4; g.add(gl, g2, g3);
  return { g, e, s, rep, fl, gl, g2, g3, filt, tyg, trad: [s, rep, k.children[0]] };
}
// k: hur fylld ballongen är, eld: hur hög lågan är
export function leva(A, t, k, eld, natt, has, flyger = 0) {
  if (A.f !== flyger) { A.f = flyger; A.filt.visible = !flyger; A.tyg.material = tygM[flyger]; A.trad.forEach(m => m.material = flyger ? M.prop : M.solid); }
  const u = smooth(0, 1, k), v = has && k > .01; A.e.visible = A.rep.visible = v; A.s.visible = has; if (v) { const w = 1 + Math.sin(t * 5) * .05 * (1 - u); A.e.scale.set(lerp(.62, 1, u) * w, lerp(.07, 1, u), lerp(.62, 1, u) / w); A.e.position.y = lerp(2.55, 0, u); A.rep.visible = u > .7; }
  A.fl.forEach((f, i) => { const s = 1 + .2 * Math.sin(t * (8 + i) + i * 2); f.visible = eld > .02; f.scale.set(.42 * (2 - s) * Math.min(1, eld * 1.6), .85 * s * eld, 1); }); A.gl.material.opacity = eld * (.35 + .25 * natt); A.g2.material.opacity = eld * .4; A.g3.material.opacity = v ? eld * u * (.08 + .3 * natt) : 0;
}

// ---------- Järnringen, repstumpen och Alvas ristning vid Stora lyktan ----------
export function ringen() { // framsidan mot +z
  W.setSeed(733); const g = new THREE.Group(), l = [[warp(new THREE.IcosahedronGeometry(1, 3), .16, 1.5), 0x55524c, 0xb0a99c, at(0, .5, 0, .78, .82, .26)], [Cy(.05, .05, .2, 8), 0x22242a, 0x565c66, at(.95, .42, .06, 1, 1, 1, 1.5708)], [new THREE.TorusGeometry(.19, .034, 7, 18), 0x2a2420, 0x8a6a50, at(.95, .27, .17, 1, 1, 1, .12)]];
  for (let i = 0; i < 9; i++) l.push([Cy(.04, .04, .14, 6), ...REP, at(.95 + Math.sin(i * .5) * .12, .12 - Math.min(.07, i * .02), .2 + i * .09, 1, 1, 1, 1.35, Math.cos(i * .5) * .5, 0)]); l.push([S(8, 6), 0xb89c68, 0xf0dca8, at(1.0, .06, 1.02, .07, .05, .1)]); g.add(mesh(build(l), M.solid));
  const m = new THREE.MeshBasicMaterial({ color: 0x8a6c38 }), s = new THREE.Mesh(stjarna(.19, .085, .03), m), b = new THREE.Mesh(new THREE.TorusGeometry(.12, .018, 5, 22), m), k = new THREE.Mesh(new THREE.BoxGeometry(.11, .075, .02), m), rep = [-1, 1].map(q => { const o = new THREE.Mesh(new THREE.BoxGeometry(.012, .12, .012), m); o.position.set(.24 + q * .055, .4, .285); o.rotation.z = q * -.35; return o; });
  s.position.set(-.22, .72, .22); s.rotation.x = -.1; b.position.set(.24, .56, .28); b.scale.y = 1.15; k.position.set(.24, .31, .29); const gl = glow(0xffc860, 2.2, 0); gl.position.set(0, .6, .4); g.add(s, b, k, ...rep, gl); return { g, m, gl };
}

// ---------- Vindskupan på taket bakom bakgården. Tyget ligger i den öppna luckan ----------
export const KUPA = [-4.2, 6.15, -28.35];
export function kupa() {
  W.setSeed(751); const g = new THREE.Group(), TR = [0x3a281c, 0x7c5838]; g.position.set(...KUPA);
  g.add(mesh(build([[B(1.5, 1.15, 1.7), 0x6a5a48, 0xc8b490, at(0, .35, -.6)], [B(1.72, .1, 2), 0x6a2f24, 0xa8543c, at(-.42, 1.18, -.5, .62, 1, 1, 0, 0, .5)], [B(1.72, .1, 2), 0x6a2f24, 0xa8543c, at(.42, 1.18, -.5, .62, 1, 1, 0, 0, -.5)], [B(1.06, .1, .2), ...TR, at(0, -.12, .32)], [B(1.06, .1, .14), ...TR, at(0, .82, .3)], [B(.1, .95, .14), ...TR, at(-.5, .35, .3)], [B(.1, .95, .14), ...TR, at(.5, .35, .3)], ...[-1, 1].map(q => [B(.5, .84, .05), 0x2a4a4a, 0x5a8c86, at(q * .76, .35, .46, 1, 1, 1, 0, q * -.55)])]), M.solid));
  const q = new THREE.Mesh(new THREE.PlaneGeometry(.92, .84), new THREE.MeshBasicMaterial({ color: 0xffc070 })), gl = glow(0xffb860, 3, .4); q.position.set(0, .35, .27); gl.position.set(0, .35, .7); g.add(q, gl); return { g, gl };
}
G.itemGeo.tyg = build([[S(18, 12), 0x8e2f22, 0xe06a48, at(0, .13, 0, .34, .13, .25)], [S(18, 12), 0xb89c6c, 0xfff0cc, at(.02, .26, .01, .31, .1, .23)], [S(18, 12), 0x22585a, 0x5cb0a4, at(-.01, .37, 0, .28, .09, .21)], [new THREE.TorusGeometry(.245, .02, 5, 20), ...REP, at(0, .24, 0, .9, 1.02, 1, 0, 1.5708)], [stjarna(.12, .055, .02), 0xb87a20, 0xffe08a, at(.06, .43, .08, 1, 1, 1, -1.1)]]);

// ---------- Över bergen ----------
export const MOLN = [150, 70, -150], VAGL = 25; // egen plats högt upp, långt från skogen och staden
const molnT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); for (const [a, b, r, o] of [[64, 82, 38, .7], [100, 62, 46, .8], [146, 58, 50, .85], [188, 80, 40, .7], [126, 86, 40, .7]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,255,255,${o})`); g.addColorStop(.55, `rgba(255,255,255,${o * .5})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export function himmel() { // +x är vägen mot staden, +z mot kameran
  W.setSeed(777); const g = new THREE.Group(), l = [], ljus = [], moln = [], C = h => new THREE.Color(h), pick = a => a[rnd() * a.length | 0]; g.position.set(...MOLN); g.rotation.y = Math.PI / 4;
  const dom = new THREE.Mesh(new THREE.SphereGeometry(82, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } }, vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform vec3 a,b,c; void main(){ vec3 q=mix(a,c,smoothstep(-.3,.02,h)); gl_FragColor=vec4(mix(q,b,smoothstep(.0,.42,h)),1.);\n#include <colorspace_fragment>\n }' })); dom.renderOrder = -10; g.add(dom);
  { const p = []; for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, h = rnd() ** 1.3 * .95 + .02, r = Math.sqrt(1 - h * h) * 78; p.push(Math.cos(a) * r, h * 78, Math.sin(a) * r); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.star = new THREE.Points(b, new THREE.PointsMaterial({ color: 0xfff4d8, size: 2.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); g.add(g.star); }
  // bergen: ett landskap med åsar och snö, en dal åt var sida
  const STA = [21, -31], SKO = [-21, -31], dal = (x, z) => Math.max(...[STA, SKO].map(([a, b]) => smooth(16, 8, Math.hypot(x - a, (z - b) * 1.25)))), ny = (x, z) => { const a = 1 - Math.abs(2 * W.fbm(x * .05 + 11, z * .05 + 5, 4) - 1) * 1.9, b = W.fbm(x * .16, z * .16 + 40, 3) - .5, m = smooth(-26, -62, z), q = Math.max(0, a); return lerp(-27 + q * q * lerp(15, 27, m) + b * 5 + m * 9 - smooth(-4, 14, z) * 5, -8 + b * .8, dal(x, z)); };
  { const nx = 170, nz = 84, P = [], K = [], I = [], c = new THREE.Color(), H = (i, j) => [lerp(-72, 72, i / nx), lerp(-74, 20, j / nz)], sk = C(0x2c4038), be = C(0x5a5a7c), lj = C(0x8f8aa6), sn = C(0xf4f6ff);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const [x, z] = H(i, j), y = ny(x, z), b = Math.hypot(ny(x + .8, z) - y, ny(x, z + .8) - y) / .8, n = W.noise(x * .5, z * .5); P.push(x, y, z); c.copy(sk).lerp(be, smooth(-23, -17, y + n * 4) * (1 - dal(x, z))).lerp(lj, clamp(b * .35) * .6 * smooth(-22, -16, y)).lerp(sn, smooth(-11, -7, y + (n - .5) * 7 + (W.noise(x * 1.3 + 7, z * 1.3) - .5) * 5 - b * .55 - smooth(-30, -60, z) * 6) * (1 - dal(x, z))); K.push(c.r, c.g, c.b); if (i && j) { const q = i * (nz + 1) + j; I.push(q, q - 1, q - nz - 1, q - 1, q - nz - 2, q - nz - 1); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); b.setIndex(I); b.computeVertexNormals(); g.add(new THREE.Mesh(b, M.prop)); }
  // staden i dalen på ena sidan, granskogen och Stora lyktan på den andra
  for (let i = 0; i < 34; i++) { const x = STA[0] - 8 + (i % 9) * 2 + rnd() * .8, z = STA[1] + 6 - (i / 9 | 0) * 3.3 + rnd(), y = ny(x, z), h = lerp(1.6, 2.4, rnd()); l.push([B(1.7, h, 1.5), 0x5a463c, pick([0xa8866a, 0x9a5a48, 0x8c8470]), at(x, y + h / 2, z)], [Co(1.5, 1.3, 4), 0x5a2a24, 0xb0583e, at(x, y + h + .6, z, 1, 1, 1, 0, .785)]); const q = glow(0xffb85a, 2 + rnd() * 1.4, .75); q.position.set(x + .3, y + .9, z + .95); ljus.push(q); g.add(q); }
  for (let i = 0; i < 90; i++) { const x = SKO[0] - 13 + rnd() * 26, z = SKO[1] - 9 + rnd() * 17, h = 2.2 + rnd() * 2; if (Math.hypot(x - SKO[0], z - SKO[1] - 2) > 2.6) l.push([Co(1, h, 7), 0x1a3026, 0x4a7050, at(x, ny(x, z) + h / 2 - .1, z)]); } { const x = SKO[0], z = SKO[1] + 2, y = ny(x, z); l.push([Cy(.45, .8, 4, 9), 0x5a574f, 0xaaa498, at(x, y + 2, z)], [Co(1, .7, 8), 0x3c4a44, 0x7d9484, at(x, y + 5.4, z)]); const q = glow(0xffb84a, 9, .8), f = glow(0xfff0b8, 3.4, .9); q.position.set(x, y + 4.6, z + .4); f.position.copy(q.position); g.add(q, f); ljus.push(q, f); } g.add(mesh(build(l), M.prop));
  for (let i = 0; i < 44; i++) { const fram = i < 8, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: molnT, transparent: true, depthWrite: false, fog: false })), k = fram ? lerp(9, 14, rnd()) : lerp(12, 26, rnd()), x = lerp(-58, 58, rnd()), z = fram ? lerp(6, 10, rnd()) : lerp(-50, 2, rnd()), y = fram ? lerp(-8.5, -6, rnd()) : lerp(-15, -7, rnd()); if (!fram && dal(x, z + 6) > .02) continue; m.scale.set(k, k * .42, 1); m.position.set(x, y, z); m.o = fram ? .4 : .95; m.v = (rnd() - .3) * .5; moln.push(m); g.add(m); }
  g.visible = false; return { g, dom, ljus, moln };
}
const cA = new THREE.Color(), dag = [0x9fc4dc, 0x4a86b8, 0xf2e6cc], kvall = [0x4a4a74, 0x2c2f62, 0xe08a6a], natt = [0x1c2748, 0x0c1330, 0x3c4c7c], hex = G.verktyg.hue;
export function levaHimmel(H, dt, t, nk, sk) { // nk: natt, sk: skymning
  const u = H.dom.material.uniforms; ['a', 'b', 'c'].forEach((n, i) => u[n].value.set(dag[i]).lerp(cA.set(kvall[i]), sk).lerp(cA.set(natt[i]), nk)); H.g.star.material.opacity = clamp(nk + sk * .5) * .9; cA.set(0xffffff).lerp(u.c.value, .3 + .25 * nk);
  for (const m of H.moln) { m.position.x += m.v * dt; m.material.color.copy(cA); m.material.opacity = m.o * (1 - .35 * nk); } H.ljus.forEach((q, i) => q.material.opacity = (.35 + .5 * Math.max(nk, sk)) * (.9 + .1 * Math.sin(t * 3 + i * 2)));
}
