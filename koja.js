// Trädkojan i Björkdungen: den gamla björken, golvet med stegen, nävertaket och de två bona. Framsidan mot +z, stammen i mitten.
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
const { build, at, S, Cy, B, Co, Lt, warp, trunk } = G.verktyg, { rnd } = W, { M, mesh, glow, geo, itemGeo } = G, V = (x, y, z) => new THREE.Vector3(x, y, z);

export const GOLV = 2.3, STAM = { h: 9.5, r: .55 }; // golvets höjd, stammens mått
export const BOET = { kotte: [.1, 3.16, .66], flinga: [1.62, 5.06, .5] }; // där djuren sitter när de är hemma
const tra = [0x5a4029, 0xa67f55], tra2 = [0x4e3825, 0x92704a], gren = [0x8d877c, 0xcfc8b8];
const stock = (p, q, r, c = tra, r2 = r) => { const a = V(...p), d = V(...q).sub(a), l = d.length(); return [Cy(r2, r, l, 7), ...c, o => { o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }]; };
const kotten = (x, y, z, s, rx = 0, rz = 0) => [[warp(new THREE.SphereGeometry(1, 9, 8), .16, 7), 0x4a2f1c, 0xa9754a, at(x, y, z, .07 * s, .1 * s, .07 * s, rx, 0, rz)]];

export function koja() {
  W.setSeed(83); const g = new THREE.Group(), part = {}, add = (k, l, m = M.solid) => { const p = part[k] ||= new THREE.Group(); p.visible = false; if (!p.parent) g.add(p); p.add(mesh(build(l), m)); return p; }, Y = GOLV;
  // den gamla björken står där från början
  const t = trunk(STAM.h, STAM.r, 0x8d877c, 0xd6d0c2, .7, 1); for (let i = 0; i < 9; i++) { const a = i * 2.4 + 2.2, y = 5.4 + i * .34, L = 2.1 - i * .1; t.push(stock([Math.cos(a) * .15, y, Math.sin(a) * .15], [Math.cos(a) * L, y + L * .62, Math.sin(a) * L - .3], .085 - i * .004, gren, .02)); }
  t.push(stock([.1, 4.45, .05], [1.05, 4.8, .36], .1, gren, .075), stock([1.05, 4.8, .36], [2.15, 5.35, .6], .075, gren, .03), stock([1.25, 4.87, .42], [1.5, 5.2, .95], .04, gren, .02)); g.add(mesh(build(t), M.trunk));
  const k = mesh(geo.birchL, M.birch); k.scale.set(1.5, 1.05, 1.5); k.position.set(-.1, 2.75, -1); g.add(k);
  // steg 1: stolpar, golv, räcke och stege
  const f = [], x0 = -2.75, x1 = .95, z0 = -2.3, z1 = .12; for (const [x, z] of [[x0 + .2, z0 + .2], [x0 + .2, z1 - .15], [x1 - .15, z0 + .2]]) { f.push(stock([x, -.7, z], [x, Y, z], .1, tra2, .085)); f.push(stock([x, 1.45, z], [x + (x < 0 ? .7 : -.7), Y - .06, z], .05, tra2)); }
  for (const z of [z0 + .2, z1 - .15]) f.push(stock([x0 - .12, Y - .04, z], [x1 + .12, Y - .04, z], .08, tra2)); f.push(stock([.3, 1.25, .3], [.9, Y - .06, .05], .055, tra2));
  for (let i = 0; i < 13; i++) { const x = x0 + .14 + i * .285, d = (rnd() - .5) * .14; f.push([warp(new THREE.BoxGeometry(.268, .075, z1 - z0 + .1 + d, 1, 1, 4), .03, 2), i % 2 ? 0x6b4c30 : 0x624529, i % 2 ? 0xb98f62 : 0xa67f55, at(x, Y + .05, (z0 + z1) / 2 + d / 2)]); }
  const rt = Y + .72, po = [[x0 + .08, z1 - .05], [-1.72, z1 - .05], [x0 + .08, -1.1], [x0 + .08, z0 + .08], [-.9, z0 + .08], [x1 - .08, z0 + .08], [x1 - .08, -1.05], [x1 - .08, z1 - .05]]; for (const [x, z] of po) f.push(stock([x, Y, z], [x, rt + .08, z], .045, tra2, .04));
  for (const [a, b] of [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]]) for (const y of [rt, Y + .4]) f.push(stock([po[a][0], y, po[a][1]], [po[b][0], y + (rnd() - .5) * .04, po[b][1]], y === rt ? .036 : .024, tra));
  for (const x of [-1.5, -.98]) f.push(stock([x, -.15, 1.02], [x, Y + .55, .12], .042, tra)); for (let i = 0; i < 7; i++) { const q = .1 + i * .128; f.push(stock([-1.56, -.15 + q * 3, 1.02 - q * .9], [-.92, -.15 + q * 3, 1.02 - q * .9], .034, tra2)); }
  add('koja', f);
  // steg 2: liten hydda med nävertak, varmt fönster och vimplar
  const h = [], a0 = -2.35, a1 = -.62, b0 = -2.02, b1 = -.42, mx = (a0 + a1) / 2, top = Y + 1.3, rise = .82; for (const x of [a0, a1]) for (const z of [b0, b1]) h.push(stock([x, Y, z], [x, top, z], .065, tra2));
  const bord = (x, y0, y1, z, ry, c) => h.push([warp(new THREE.BoxGeometry(.2, y1 - y0, .05, 1, 3, 1), .03, 3), c ? 0x6b4c30 : 0x5e4229, c ? 0xb0865a : 0x9c774e, at(x, (y0 + y1) / 2, z, 1, 1, 1, 0, ry)]);
  for (let i = 0; i < 9; i++) { const x = a0 + .07 + i * .2, up = top + rise * (1 - Math.abs(x - mx) / (a1 - mx)) - .06; bord(x, Y, up, b0, 0, i % 2); if (x < -2.05 || x > -.98) bord(x, Y, up, b1, 0, i % 2); else bord(x, Y + 1.02, up, b1, 0, i % 2); } for (let i = 0; i < 8; i++) for (const x of [a0, a1]) { const z = b0 + .1 + i * .2; bord(x, Y, top, z, 1.5708, i % 2); }
  const sl = Math.atan2(rise, a1 - mx), len = Math.hypot(rise, a1 - mx) + .32; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const d = len * (i + .55) / 4, z = b0 - .2 + (j + .5) * .52, v = rnd(); h.push([warp(new THREE.BoxGeometry(.5, .035, .56, 3, 1, 3), .04, 3), v < .5 ? 0xc4ab82 : 0xae9268, v < .35 ? 0xf8e8c8 : v < .7 ? 0xecd2a4 : 0xd8b584, at(mx + s * Math.cos(sl) * d, top + rise + .1 - Math.sin(sl) * d + .012 * (3 - i), z + (rnd() - .5) * .05, 1, 1, 1, 0, (rnd() - .5) * .1, -s * (sl - .07))]); for (let n = 0; n < 2; n++) { const q = d + (rnd() - .5) * .3; h.push([B(.018, .012, .1 + rnd() * .1), 0x3a322b, 0x3a322b, at(mx + s * Math.cos(sl) * q, top + rise + .142 - Math.sin(sl) * q + .012 * (3 - i), z + (rnd() - .5) * .3, 1, 1, 1, 0, 0, -s * (sl - .07))]); } } // näverflak med björkens mörka streck
  for (const s of [-1, 1]) for (const d of [.72]) h.push(stock([mx + s * Math.cos(sl) * d, top + rise + .17 - Math.sin(sl) * d, b0 - .3], [mx + s * Math.cos(sl) * d, top + rise + .17 - Math.sin(sl) * d, b1 + .36], .024, [0x8a6a48, 0xc9a272])); h.push(stock([mx, top + rise + .15, b0 - .34], [mx, top + rise + .15, b1 + .42], .05, tra));
  for (let i = 0; i < 6; i++) h.push([S(8, 6), 0x55652c, 0x8a9a4a, at(mx + (rnd() - .5) * 1.5, top + rise * .55 + rnd() * .1, b0 + rnd() * 1.6, .16, .05, .14)]);
  const fl = (p, q, n) => { const s = []; for (let i = 0; i <= n * 2; i++) { const u = i / n / 2; s.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * .22, p[2] + (q[2] - p[2]) * u]); } for (let i = 0; i < n * 2; i++) h.push(stock(s[i], s[i + 1], .01, [0xcdbb94, 0xe8dab8])); const r = Math.atan2(q[0] - p[0], q[2] - p[2]) - 1.5708; for (let i = 0; i < n; i++) { const c = [0xc0442e, 0xf0dcb0, 0x2f7f78, 0xe0a63c][i % 4], o = s[i * 2 + 1]; h.push([Co(.1, .24, 3), c, c, at(o[0], o[1] - .12, o[2], 1, 1, .12, Math.PI, r)]); } };
  fl([a1 + .1, top + .35, b1 + .3], [.05, Y + 2.1, .44], 4); fl([x0 + .08, rt + .05, z1], [a0 - .1, top + .1, b1 + .3], 3); fl([.25, Y + 2.1, .3], [x1 - .08, rt + .06, z1], 5);
  h.push(stock([a1 - .1, top + .02, b1 + .1], [a1 - .1, top + .02, b1 + .5], .025, tra2), [Cy(.1, .05, .07, 7), 0x3a2c20, 0x6a5238, at(a1 - .1, top - .1, b1 + .46)], [Cy(.08, .1, .035, 7), 0x3a2c20, 0x6a5238, at(a1 - .1, top - .42, b1 + .46)]);
  { const x = -1.515, y = Y + .56, z = b1 + .01, k = [0x5a3a22, 0xb0865a]; for (const [a, b, X, Yy, d] of [[.09, 1.06, -.51, 0, .11], [.09, 1.06, .51, 0, .11], [1.12, .1, 0, .5, .13], [.05, .95, 0, 0, .05], [1, .05, 0, .06, .05]]) h.push([B(a, b, d), ...k, at(x + X, y + Yy, z)]); h.push([warp(new THREE.BoxGeometry(1.16, .07, .24, 4, 1, 2), .03, 3), ...k, at(x, Y + .1, z + .08)]); for (let i = 0; i < 7; i++) h.push([S(8, 6), 0x55652c, i % 3 ? 0x8a9a4a : 0xe8dcc0, at(x - .45 + i * .15, Y + .19, z + .1, .07, .06, .06)]); // fönstret: karm, spröjs och mossa på brädan
    for (const s of [-1, 1]) h.push([warp(new THREE.BoxGeometry(.2, .92, .03, 2, 6, 1), .05, 5), 0x8a2a1c, 0xd05a40, at(x + s * .37, y, z - .05, 1, 1, 1, 0, 0, s * .06)]); }
  const tk = add('kojtak', h), gm = new THREE.MeshBasicMaterial({ color: 0xffb54d }), q = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1), gm); q.position.set(-1.515, Y + .56, b1 - .1); tk.add(q); const sv = new THREE.Mesh(itemGeo.svamp, new THREE.MeshBasicMaterial({ vertexColors: true })); sv.scale.setScalar(.55); sv.position.set(a1 - .1, top - .4, b1 + .46); tk.add(sv);
  const gl = [glow(0xffa040, 2.5, .35), glow(0x5fffe6, 1.9, .5)]; gl[0].position.set(-1.5, Y + .6, b1 + .25); gl[1].position.set(a1 - .1, top - .24, b1 + .5); tk.add(...gl);
  // steg 3: Kottes bo i stammen och Flingas högst upp
  const n = [], ky = Y + 1.02, kz = .4; n.push([new THREE.TorusGeometry(.2, .055, 8, 20), 0x6b4c30, 0xb98f62, at(.1, ky, kz)], [new THREE.CircleGeometry(.19, 20), 0x1b120c, 0x2e1d12, at(.1, ky, kz - .005)], [warp(new THREE.BoxGeometry(.72, .05, .5, 4, 1, 3), .04, 3), ...tra, at(.1, ky - .25, kz + .16)], stock([.1, ky - .62, kz - .02], [.1, ky - .27, kz + .3], .035, tra2));
  for (const s of [-1, 1]) n.push([warp(new THREE.BoxGeometry(.34, .03, .36, 2, 1, 2), .04, 3), 0xa3927a, 0xf0e4cc, at(.1 + s * .14, ky + .31, kz + .1, 1, 1, 1, 0, 0, -s * .62)]);
  for (const [x, y, z, s, a, b] of [[-.16, -.16, .3, .9, 1.4, .3], [-.19, -.16, .14, 1, 0, 0], [.4, -.16, .2, 1, .2, -.3], [.36, -.17, .36, .85, 1.5, 1]]) n.push(...kotten(x, ky + y + .03, kz + z - .05, s, a, b));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .09 * Math.sqrt(i % 7); n.push(...kotten(.56 + Math.cos(a) * r, Y + .18 + (i / 7 | 0) * .1, -.5 + Math.sin(a) * r, .95, rnd() * 3, rnd() * 3)); } n.push([new THREE.TorusGeometry(.27, .05, 6, 18), 0x7d6a3a, 0xd0b070, at(.56, Y + .15, -.5, 1, 1, 1, 1.5708)], [new THREE.TorusGeometry(.29, .045, 6, 18), 0x6e5f36, 0xc4a862, at(.56, Y + .25, -.5, 1, 1, 1, 1.5708)]); // kottförrådet i en vasskorg
  const [fx, fy, fz] = BOET.flinga; for (let i = 0; i < 64; i++) { const a = i * 2.4, r = .3 + (i % 4) * .045, y = fy - .1 + (i % 5) * .05; n.push([Cy(.011, .017, .5, 4), i % 3 ? 0x5a4630 : 0x8a7248, i % 3 ? 0x9a7e56 : 0xd0b070, at(fx + Math.cos(a) * r, y, fz + Math.sin(a) * r, 1, 1, 1, 1.5708 + (rnd() - .5) * .45, 0, a + (rnd() - .5) * .6)]); } n.push([S(14, 8), 0x8a7248, 0xd9c08a, at(fx, fy - .08, fz, .3, .1, .3)]);
  add('bon', n); for (const [a, l] of [[.4, .3], [2.3, .32], [3.9, .3], [5.3, .34]]) { const o = mesh(itemGeo.fjader, M.hero); o.scale.setScalar(.6); o.position.set(fx + Math.cos(a) * l, fy + .02, fz + Math.sin(a) * l); o.rotation.set(Math.sin(a) * .5, a, -Math.cos(a) * .5); part.bon.add(o); } { const q = glow(0xcfe6ff, 1.7, .25); q.position.set(fx, fy + .15, fz + .1); part.bon.add(q); gl.push(q); }
  const gk = gavokorg(); part.bon.add(gk.g); return { g, part, gl, gm, gk };
}
// korgen vid trädets fot, där Kotte och Flinga lägger sina gåvor
export const KORG = [1.5, .95], KORGMAX = 6;
function gavokorg() {
  const g = new THREE.Group(), l = [[Lt([[.004, .03], [.25, .03], [.3, .05], [.36, .3], [.385, .33], [.355, .335], [.325, .3], [.27, .09], [.004, .08]], 26), 0x6b4a2a, 0xc79a5e]];
  for (let j = 0; j < 5; j++) l.push([new THREE.TorusGeometry(.292 + j * .0165, .019, 6, 26), j % 2 ? 0x7d5a34 : 0x644524, j % 2 ? 0xd6ac70 : 0xb98a50, at(0, .07 + j * .055, 0, 1, 1, 1, 1.5708)]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; l.push(stock([Math.cos(a) * .3, .04, Math.sin(a) * .3], [Math.cos(a) * .375, .33, Math.sin(a) * .375], .013, [0x8a6238, 0xe0b87c])); }
  l.push([new THREE.TorusGeometry(.372, .03, 7, 28), 0x7d5a34, 0xd6ac70, at(0, .33, 0, 1, 1, 1, 1.5708)]); for (const s of [-1, 1]) l.push([new THREE.TorusGeometry(.1, .02, 6, 14, Math.PI), 0x7d5a34, 0xd6ac70, at(s * .385, .33, 0, 1, 1, 1, 0, 1.5708, 0)]);
  l.push([S(16, 8), 0x7a6a3a, 0xc9b26c, at(0, .15, 0, .29, .07, .29)]); g.add(mesh(build(l), M.solid));
  const i = []; for (let n = 0; n < KORGMAX; n++) { const a = n * 2.4 + .5, r = n ? .17 : .02, o = ['kada', 'fjader'].map(k => { const m = mesh(itemGeo[k], k === 'kada' ? M.prop : M.hero); m.scale.setScalar(k === 'kada' ? .72 : .8); m.position.set(Math.cos(a) * r, k === 'kada' ? .17 : .2, Math.sin(a) * r); m.rotation.set(k === 'kada' ? 0 : Math.sin(a) * .35, k === 'kada' ? a : .2, k === 'kada' ? 0 : -Math.cos(a) * .35); m.visible = false; g.add(m); return m; }); i.push(o); }
  const q = glow(0xffe0a0, 1.5, .3); q.position.y = .42; q.visible = false; g.add(q); g.position.set(KORG[0], 0, KORG[1]);
  return { g, q, visa: l => { i.forEach((o, n) => o.forEach((m, k) => m.visible = l[n] === k)); q.visible = l.length > 0; } }; // l: 0 för kåda och 1 för fjäder, i den ordning de lades dit
}
export function leva(K, t, natt) { K.gk.q.material.opacity = .24 + .1 * Math.sin(t * 2.2); K.gl.forEach((q, i) => q.material.opacity = [.1 + natt * .5, .22 + natt * .5, .12 + natt * .22][i] * (.92 + .08 * Math.sin(t * 2 + i * 2))); K.gm.color.setHex(0xffb54d).multiplyScalar(.5 + natt * .45); }
