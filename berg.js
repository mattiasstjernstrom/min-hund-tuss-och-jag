// Förbi dammen: backen ovanför staden, muren och husen som sticker upp, Esters balkong, bäcken, det som Pinne gnager av, och den mörka skogens bryn.
// Ligger i stadens grupp, så x = u och z = v. Marken räknas i backen() i world.js.
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
import { kvarter } from './hus.js';
const { build, at, S, Cy, B, Co, warp, sten } = G.verktyg, { rnd, lerp, smooth, clamp } = W, { M, mesh, glow, geo, itemGeo } = G, V = (x, y, z) => new THREE.Vector3(x, y, z), pick = l => l[rnd() * l.length | 0];
const BARK = [0x3c2a1c, 0x7a5a3c], VED = [0xa87c4c, 0xecca94], STEN = [0x9d978d, 0x8a857c, 0xaba395, 0x7f8570], JARN = [0x22242a, 0x565c66], TRA = [0x4a3322, 0x8a6442];
const GREN = [0x5e4a36, 0xa88a66]; const stock = (p, q, r, c = BARK, r2 = r) => { const d = q.clone().sub(p), L = d.length(); return [warp(Cy(r2, r, L, 8, 2), .1, 2), ...c, o => { o.position.copy(p).lerp(q, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }]; };

export const ESTER = { u: -41.45, v: -30.2, y: 2.75, vid: [-44.1, -30.3] }; // balkongen och var man ställer sig
export const ESTERL = [-42, -31]; // mitt bland de små lyktorna som hon hänger ut
export const LYKTB = [[-42.75, -26.6], [-42.7, -35.2]]; // lyktorna på muren, [u, v]
export const ALVL = [[-45, -42.7], [-56.1, -65.15]]; // Alvas egna lyktor: vid bäcken och på vägvisaren
// det lutande trädet med mössan. Sill går från stigen till roten, uppför stammen och ut på grenen. [u, v, höjd]; de tre första är på marken
export const LUVA = { vid: [-54.5, -53.1], fram: [-55.9, -53.9], rot: 2, vag: [[-55.9, -53.9, 0], [-57.9, -53.75, 0], [-58.75, -54.35, .12], [-58.1, -54.6, .95], [-57.3, -54.7, 1.85], [-56.5, -54.7, 2.5], [-55.6, -54.6, 2.85], [-54.95, -54.5, 2.95]] };
const LR = [0, 0, .3, .27, .22, .17, .12, .085], ly = () => W.botten(-58.6, -54.6);
// var Sill är efter k av vägen: [u, v, y, lutning, riktning]
export function luvPlats(k) {
  const P = LUVA.vag, l = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1], p[2] - P[i][2])); let s = clamp(k) * l.reduce((a, b) => a + b), i = 0; while (i < l.length - 1 && s > l[i]) s -= l[i++]; const q = clamp(s / l[i]), p = P[i], n = P[i + 1], u = lerp(p[0], n[0], q), v = lerp(p[1], n[1], q), d = Math.hypot(n[0] - p[0], n[1] - p[1]);
  return [u, v, i < 2 ? lerp(W.botten(u, v), ly() + n[2] * (i > 0), i > 0 ? q : 0) : ly() + lerp(p[2], n[2], q) + lerp(LR[i], LR[i + 1], q) * .8, i < 2 ? 0 : Math.atan2(n[2] - p[2], d), Math.atan2(n[0] - p[0], n[1] - p[1])];
}
export const HJORT = [-58.9, -73.6];

// staden nedanför: tre hus tätt intill muren, med tvätt och gårdar emellan
function husen(g, rok) {
  const PU = [[0x9a7440, 0xe0bc80], [0x8a4634, 0xcc8264], [0x4a6c66, 0x92b8ac], [0x9c8a70, 0xe8dcc0], [0x6a7448, 0xb4bc84]], TA = [[0x5a2a20, 0xa85a40], [0x3a4450, 0x74848e], [0x6a3a24, 0xb8704a]];
  let k = kvarter(); const r = [k.hus(-38.1, -23.4, 0, 5.6, 4.4, 4.5, PU[0], TA[0], { fro: 61, sida: -1, kupor: 1, gron: -1 }), k.hus(-38.3, -33.6, 0, 5.8, 4.6, 5, PU[2], TA[2], { fro: 62, typ: 'gavel', sida: -1, gron: 1 })]; k.bygg(g);
  k = kvarter(); r.push(k.hus(-38.5, -42.4, 0, 5.6, 4.4, 4.9, PU[3], TA[1], { fro: 63, sida: -1, kupor: 1 }), k.hus(-31.4, -28.4, 0, 5.4, 4.4, 5.3, PU[1], TA[1], { fro: 64, typ: 'gavel', sida: -1 }), k.hus(-31.6, -38, 0, 5.4, 4.4, 5.6, PU[4], TA[0], { fro: 65, sida: -1, kupor: 2 })); k.bygg(g); for (const q of r) if (q) rok.push(q);
}
function muren(l) {
  W.setSeed(350); const n = 44, v0 = -20.2, v1 = -43.6; for (let i = 0; i < n; i++) { const v = lerp(v0, v1, (i + .5) / n), u = W.murU(v), a = Math.atan2(W.murU(v - .3) - W.murU(v + .3), -.6), top = W.botten(u - .8, v) + .62; for (let j = 0; j < 9; j++) { const y = top - .2 - j * .37; if (y < -.1) break; l.push([warp(new THREE.BoxGeometry(.5, .36, .56, 1, 1, 2), .18, 2), 0x4f4b46, pick(STEN), at(u + (rnd() - .5) * .04, y, v + (j % 2) * .26, 1, 1, 1, 0, a)]); } l.push([warp(new THREE.BoxGeometry(.66, .13, .6, 1, 1, 2), .07, 3), 0x5a564f, 0xb4aca0, at(u, top + .03, v, 1, 1, 1, 0, a)]); if (rnd() < .3) for (let j = 0; j < 3; j++) l.push([S(7, 5), 0x55643a, 0x94a25c, at(u - .28 + rnd() * .2, top + .06 - j * .03, v + (rnd() - .5) * .5, .1, .045, .12)]); }
}
// balkongen med räcke och blommor, tvättlinan och gården
function balkong(l, duk) {
  const { u, v, y } = ESTER, t = y - .06; for (let i = 0; i < 7; i++) l.push([warp(new THREE.BoxGeometry(.25, .09, 1.5, 1, 1, 3), .03, 3), ...TRA, at(u - .76 + i * .26, t, v - .1)]); for (const x of [-.8, .85]) for (const z of [-.7, .58]) l.push(stock(V(u + x, -.1, v + z), V(u + x, z > 0 ? y + .86 : t, v + z), .065, TRA)); for (const h of [.82, .42]) l.push(stock(V(u - .8, y + h, v + .58), V(u + .85, y + h, v + .58), .035, TRA)); l.push(stock(V(u - .8, y + .82, v + .58), V(u - .8, y + .82, v - .7), .035, TRA), stock(V(u - .8, y + .42, v + .58), V(u - .8, y + .42, v - .7), .03, TRA), stock(V(u - .8, t, v - .7), V(u - .8, y + .86, v - .7), .05, TRA));
  l.push([B(.95, .2, .22), ...TRA, at(u + .25, y + .74, v + .72)]); for (let i = 0; i < 12; i++) l.push([new THREE.IcosahedronGeometry(1, 0), ...(i % 2 ? [0x3f5a2c, 0x8aa84c] : pick([[0xd8644c, 0xf0846c], [0xf0c060, 0xffe08a], [0xe89ab0, 0xffd0dc]])), at(u - .18 + i * .08, y + .9 + rnd() * .08, v + .72 + (rnd() - .5) * .14, .075)]);
  // linan går över gården till en stolpe på andra sidan
  const a = V(u + .85, y + 1.75, v + .58), b = V(-36, 4.1, -28.6), n = 14, p = k => a.clone().lerp(b, k).add(V(0, -.35 * Math.sin(k * 3.1416), 0)); l.push(stock(V(u + .85, y + .8, v + .58), a.clone().add(V(0, .1, 0)), .05, TRA), stock(V(b.x, -.1, b.z), b.clone().add(V(0, .1, 0)), .07, TRA)); for (let i = 0; i < n; i++) l.push([...stock(p(i / n), p((i + 1) / n), .012, [0x9a8a68, 0xd8c8a0])]);
  [[.14, .5, .75, [0xb8c8d0, 0xf4f8fa]], [.3, .62, .62, [0x4a6c8a, 0x9cc0d8]], [.47, .4, .85, [0xc8a050, 0xf8dc98]], [.63, .66, .7, [0x9a4a3a, 0xe08a70]], [.8, .5, .62, [0xb0b8a0, 0xf0f2e0]]].forEach(([k, w, h, c]) => { const q = p(k); duk.push([warp(new THREE.BoxGeometry(w, h, .035, 5, 6, 1), .05, 3), ...c, at(q.x, q.y - h / 2, q.z, 1, 1, 1, .05, -.25)]); for (const s of [-.42, .42]) l.push([B(.03, .1, .05), 0x8a6a44, 0xd8b47c, at(q.x + s * w, q.y + .01, q.z)]); });
  // gården: tunna, lådor, en liten apel
  l.push([Cy(.34, .3, .8, 14), 0x5a3c22, 0xa8794c, at(-40.6, .4, -27.4)], ...[.2, .6].map(h => [new THREE.TorusGeometry(.345, .02, 5, 20), ...JARN, at(-40.6, h, -27.4, 1, 1, 1, 1.57)]), [B(.8, .5, .6), 0x4a3726, 0x94744e, at(-36.4, .25, -27.3, 1, 1, 1, 0, .3)]);
}
// bäcken: en smal remsa som rinner ner till bävrarnas sjö
function backen() {
  const P = [], A = [], I = [], F = W.BACK, n = 5; let L = 0, r = 0; for (let i = 0; i < F.length - 1; i++) for (let k = 0; k < (i === F.length - 2 ? 9 : 8); k++) { const t = k / 8, p = F[i], q = F[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l; for (let j = 0; j <= n; j++) { const o = (j / n - .5) * 3.2, U = lerp(p[0], q[0], t) - y * o, V2 = lerp(p[1], q[1], t) + x * o, h = lerp(p[2], q[2], t); P.push(U, h, V2); A.push(L + l * t, o, h - W.botten(U, V2)); if (r && j) { const e = r * (n + 1) + j; I.push(e, e - 1, e - n - 1, e - 1, e - n - 2, e - n - 1); } } r++; if (k === 7) L += l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: G.U.uT, uNoise: G.U.uNoise, fogC: G.WU.fogC, fogR: G.WU.fogR }, vertexShader: 'attribute vec3 a; varying vec3 A; varying float vD; void main(){ A=a; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 A; varying float vD; uniform sampler2D uNoise; uniform float uT; uniform vec3 fogC; uniform vec2 fogR; void main(){ if(A.z<-.02) discard; float a=texture2D(uNoise,A.xy*vec2(.1,.2)-vec2(uT*.26,0.)).g, b=texture2D(uNoise,A.xy*vec2(.17,.31)-vec2(uT*.44,uT*.01)).g; vec3 c=mix(vec3(.07,.15,.165),vec3(.02,.08,.11),smoothstep(0.,.36,A.z)); c+=vec3(.2,.3,.38)*smoothstep(.56,.72,a*.5+b*.5)*.6;
      float f=smoothstep(.11,.01,A.z+(b-.5)*.1)*.6+smoothstep(.6,.7,b)*.35; c=mix(c,vec3(.55,.7,.75),clamp(f,0.,.85)); gl_FragColor=vec4(mix(c,fogC,smoothstep(fogR.x,fogR.y,vD)),mix(.6,.9,smoothstep(0.,.3,A.z))*smoothstep(-.02,.05,A.z));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); q.renderOrder = -1; return q;
}
// snåret: en omkullfallen stam med grenar och ris. Två halvor som rullar åt var sitt håll när stammen är av
function snaret() {
  W.setSeed(366); const [u, v] = W.SNAR, g = new THREE.Group(); g.position.set(u, W.botten(u, v), v); g.rotation.y = .18; const halv = s => { const l = [stock(V(0, .42, 0), V(.15 * s, .62, s * 2.9), .34, [0x54402c, 0x9c7c58], .24), [Cy(.25, .3, .05, 14), VED[1], 0xf4dcae, at(0, .42, s * .01, 1, 1, 1, 1.5708)]]; for (let i = 0; i < 20; i++) { const z = s * (.25 + rnd() * 2.6), a = (rnd() - .5) * 2.6, L = .8 + rnd() * 1.1, p = V((rnd() - .5) * .3, .45 + rnd() * .2, z), q = p.clone().add(V(Math.sin(a) * L, .35 + rnd() * .8, (rnd() - .5) * .9)); l.push(stock(p, q, .05, GREN, .018)); for (let k = 0; k < 2; k++) { const m = p.clone().lerp(q, .45 + k * .25); l.push(stock(m, m.clone().add(V((rnd() - .5) * .8, .3 + rnd() * .3, (rnd() - .5) * .8)), .02, GREN, .008)); } } const o = new THREE.Group(); o.add(mesh(build(l), M.solid)); for (const [x, y, z, k] of [[.35, .05, .8, .62], [-.4, .1, 1.7, .7], [.2, .2, 2.5, .6]]) { const m = mesh(geo.bush, M.bush); m.position.set(x, y, z * s); m.scale.setScalar(k); m.rotation.y = z * 3; o.add(m); } o.s = s; g.add(o); return o; };
  return { g, h: [halv(-1), halv(1)], k: 0 };
}
// björken bredvid stigen. Den faller längs +z över bäcken, och av stammen bygger Pinne bron
function bjorken() {
  const { a, b, tr } = W.FALLT, g = new THREE.Group(), rot = new THREE.Group(), s = []; W.setSeed(371); g.position.set(tr[0], W.botten(...tr), tr[1]); g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
  s.push([Cy(.24, .33, .3, 14), 0x8d877c, 0xd6d0c2, at(0, .1, 0)], [warp(Co(.23, .26, 12), .08, 4), ...VED, at(0, .36, 0)]); for (let i = 0; i < 5; i++) { const d = i * 1.257 + rnd() * .5; s.push(stock(V(Math.cos(d) * .2, .1, Math.sin(d) * .2), V(Math.cos(d) * .7, -.14, Math.sin(d) * .7), .1, [0x6a645a, 0xb0a998], .035)); } for (let i = 0; i < 12; i++) { const d = rnd() * 6.28, r = .5 + rnd() * .6; s.push([B(.12, .03, .05), ...VED, at(Math.cos(d) * r, .03, Math.sin(d) * r, 1, 1, 1, 0, d)]); }
  g.add(mesh(build(s), M.solid)); const stam = mesh(geo.birchT, M.trunk), lov = mesh(geo.birchL, M.birch); stam.position.y = -.15; lov.position.y = -.15; rot.add(stam, lov); g.add(rot); return { g, rot, stam, lov, k: 0, b: 0, ...bron() };
}
// bron: två stockar över bäcken, runda björkpinnar tvärs över och räcke på båda sidor. Delarna kommer en i taget från andra sidan
function bron() {
  const { a, b } = W.FALLT, L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.Group(), N = 9, del = [], BJ = [0xa08c68, 0xfff0d0], Y = z => W.broY(clamp(z / L)); W.setSeed(372); g.position.set(a[0], 0, a[1]); g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const disk = (x, y, z, s, r) => [Cy(r, r, .012, 12), 0xb08a58, 0xf0d6a4, at(x + s * .006, y, z, 1, 1, 1, 0, 0, 1.5708)], ring = (x, y, z, r) => [new THREE.TorusGeometry(r, .016, 5, 14), 0x6a5534, 0xc4a468, at(x, y, z)], z0 = -.55, z1 = L + .55, add = l => { const o = new THREE.Group(); o.add(mesh(build(l), M.solid)); g.add(o); del.push(o); };
  { const l = []; for (const x of [-.72, .72]) for (let i = 0; i < 6; i++) { const p = lerp(z0, z1, i / 6), q = lerp(z0, z1, (i + 1) / 6); l.push(stock(V(x, Y(p) - .3, p), V(x, Y(q) - .3, q), .17, [0x54402c, 0x9c7c58])); } add(l); }
  const n = 34, rail = (x, h, p, q, r) => stock(V(x, Y(p) + h, p), V(x, Y(q) + h, q), r, [0x8a6238, 0xe2b47a]);
  for (let d = N - 1; d >= 0; d--) { const l = []; for (let i = 0; i < n; i++) { const k = (i + .5) / n; if ((k * N | 0) !== d) continue; const z = lerp(z0, z1, k), w = 1.14 + rnd() * .12, r = .088 + rnd() * .014, y = Y(z) - r, j = (rnd() - .5) * .05, vit = i % 3 === 1, o = (rnd() - .5) * .08; l.push(stock(V(o - w, y, z - j), V(o + w, y, z + j), r, vit ? BJ : i % 2 ? [0x8a5f34, 0xe6b678] : [0x7a522c, 0xd09c60]), disk(o - w, y, z - j, -1, r * .96), disk(o + w, y, z + j, 1, r * .96)); if (vit) for (let m = 0; m < 4; m++) l.push([Cy(r * 1.015, r * 1.015, .02 + rnd() * .03, 9), 0x2a2622, 0x4a443c, at(o + (rnd() - .5) * w * 1.8, y, z, 1, 1, 1, 0, 0, 1.5708)]); }
    for (const x of [-1.16, 1.16]) { for (const p of [0, 1 / 3, 2 / 3, 1]) { if (Math.min(N - 1, p * N | 0) !== d) continue; const z = lerp(.02, L - .02, p); l.push(stock(V(x, Y(z) - .42, z), V(x * 1.03, Y(z) + .8, z), .075, BJ, .062), [S(10, 7), 0xb08a58, 0xf0d6a4, at(x * 1.03, Y(z) + .8, z, .064, .03, .064)], ring(x * 1.02, Y(z) + .62, z, .075), ring(x, Y(z) + .3, z, .075)); } const p = d / N * L, q = (d + 1) / N * L; l.push(rail(x, .62, p, q, .046), rail(x, .3, p, q, .034)); }
    add(l); }
  return { bro: g, del };
}
function luvtrad() {
  W.setSeed(391); const g = new THREE.Group(), y = ly(), K = [[-59, -54.6, -.35, .42], ...LUVA.vag.slice(2).map((p, i) => [p[0], p[1], p[2], LR[i + 2]])], c = [0x6e5640, 0xc8a47a], l = [], p = k => V(k[0], y + k[2], k[1]);
  for (let i = 1; i < K.length; i++) { l.push(stock(p(K[i - 1]), p(K[i]), K[i - 1][3], c, K[i][3])); if (i < K.length - 1) l.push([S(12, 9), ...c, at(K[i][0], y + K[i][2], K[i][1], K[i][3] * 1.01)]); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 2, r = .8 + rnd() * .4; l.push(stock(V(-58.95, y + .12, -54.6), V(-58.95 + Math.cos(a) * r, y - .16, -54.6 + Math.sin(a) * r), .16, c, .05)); }
  for (const q of [3, 4, 5]) l.push([S(9, 6), 0x55643a, 0x94a25c, at(K[q][0] + .1, y + K[q][2] - K[q][3] * .35, K[q][1] + K[q][3] * .7, .2, .1, .1)]);
  // grenarna med löv växer bakåt och uppåt, så att stammen syns hela vägen
  const lov = [[3, -.9, 1.9, -1.1, 1.15], [4, -.3, 1.8, -1.5, 1.25], [5, .5, 1.25, -1.3, 1], [4, -1.4, 1.1, -.5, .85]]; for (const [i, a, b, d, s] of lov) { const q = p(K[i]), e = q.clone().add(V(a, b, d)), m = mesh(geo.bush, M.lov); l.push(stock(q, e, .1, c, .035)); m.position.copy(e).add(V(0, -.55 * s, 0)); m.scale.setScalar(s); m.rotation.y = i * 2.1 + a; g.add(m); }
  const e = p(K.at(-1)); l.push(stock(e, e.clone().add(V(.16, .24, .02)), .055, c, .035), stock(e, e.clone().add(V(.42, -.06, .2)), .04, c, .012), stock(p(K.at(-2)), p(K.at(-2)).add(V(.2, .42, -.3)), .035, c, .01)); g.add(mesh(build(l), M.solid));
  const h = new THREE.Group(), m = mesh(itemGeo.luva, M.prop), q = glow(0xffd070, 1.5, .42); m.scale.setScalar(1.9); h.position.copy(e).add(V(.15, .2, .02)); h.rotation.z = -.3; q.position.copy(h.position); q.position.y += .1; h.add(m); g.add(h, q); return { g, h, q, vagg: 0 };
}
function vaxt(g) {
  W.setSeed(352); const L = { fir: [], birch: [], bush: [], fern: [], flower: [], rock: [], pebble: [], reed: [] }, add = (k, u, v, s) => L[k].push({ x: u, y: W.botten(u, v), z: v, a: rnd() * 6.28, s, c: rnd() }), back = (u, v) => W.dBack(u, v)[0], skym = (u, v, n) => { for (let k = 1; k < n; k++) if (W.dStig(u, v - k) < 1.1) return true; return false; }, T = [];
  for (let i = 0; i < 1600 && T.length < 130; i++) { const u = lerp(-88, -38, rnd()), v = lerp(-98, -47, rnd()), m = v < -57 && Math.abs(u + 59) < 12, d = W.dStig(u, v); if (v > -70 && d < (m ? 2.5 : 2.9) || u > -41 && v > -54 || back(u, v) < 2.2 || W.dTjarn(u, v) < 2 || skym(u, v, v < -60 ? 4 : 8) || Math.abs(u - HJORT[0]) < (v > -75.5 ? 4 : 2.2) && v > -79 && v < -62 || T.some(q => Math.hypot(q[0] - u, q[1] - v) < (m ? 2 : 2.9))) continue; T.push([u, v]); add(v < -55 || rnd() < .45 ? 'fir' : 'birch', u, v, v < -58 ? 1 + rnd() * .45 : .75 + rnd() * .4); }
  for (let i = 0; i < 520; i++) { const u = lerp(-72, -42.6, rnd()), v = lerp(-80, -19, rnd()), d = W.dStig(u, v), t = Math.hypot(u - W.TERR[0], v - W.TERR[1]), b = back(u, v); if (d > 9 || W.dTjarn(u, v) < 1.2 || u > W.murU(v) - 1 && v > -46) continue; const r = rnd(); if (b < 1.7) { if (b > .9) add(r < .6 ? 'fern' : 'rock', u, v, r < .6 ? .8 : .25 + rnd() * .3); else add('pebble', u, v, .1 + rnd() * .15); continue; } if (Math.hypot(u - HJORT[0], v - HJORT[1]) < 3.4) { if (r < .5) add('flower', u, v, .8); continue; } if (d < 1.9 || t < 3) { if (d > 1.1 && t > 2.2 && r < .25) add(r < .12 ? 'pebble' : 'flower', u, v, r < .12 ? .1 : .7); continue; } r < .45 ? add('fern', u, v, .8 + rnd() * .5) : r < .7 && v > -56 ? add('flower', u, v, .8 + rnd() * .4) : r < .82 ? skym(u, v, 3) || add('bush', u, v, .6 + rnd() * .45) : add(r < .9 ? 'rock' : 'pebble', u, v, r < .9 ? .25 + rnd() * .4 : .1 + rnd() * .2); }
  for (let i = 0; i < 60; i++) { const u = lerp(-52, -46, rnd()), v = lerp(-42, -24, rnd()), t = W.dTjarn(u, v); if (t > -1 && t < .8 && Math.hypot(u + 51.4, v + 30.6) > 1.6) add('reed', u, v, .6 + rnd() * .4); }
  { const { a, b, tr } = W.FALLT, x = b[0] - a[0], y = b[1] - a[1], q = x * x + y * y, pa = (u, v) => { const k = clamp(((u - a[0]) * x + (v - a[1]) * y) / q); return Math.hypot(u - a[0] - x * k, v - a[1] - y * k); }; for (const k in L) L[k] = L[k].filter(o => pa(o.x, o.z) > 1.9 && Math.hypot(o.x - tr[0], o.z - tr[1]) > 1.1); } // inget växer genom bron
  for (const k of ['fir', 'birch']) L[k] = L[k].filter(o => !(o.x > -61 && o.x < -52.5 && o.z > -57.4 && o.z < -47)); for (const k of ['bush', 'fern', 'rock']) L[k] = L[k].filter(o => !(o.x > -59.6 && o.x < -55 && o.z > -55.2 && o.z < -52.8)); // fri sikt mot trädet med mössan
  for (const k in L) if (k !== 'pebble') L[k] = L[k].filter(o => !W.NAVB.some(([u, v]) => Math.hypot(o.x - u, o.z - v) < (k === 'fir' || k === 'birch' ? 2.6 : .9))); W.NAVB.forEach(([u, v, s], i) => L.birch.push({ x: u, y: W.botten(u, v), z: v, a: i * 1.7, s, c: .5 }));
  for (const k in L) L[k] = L[k].filter(o => o.z > -70); // längre in tar skog.js vid
  const I = G.instance; for (const k of ['fir', 'birch']) g.add(I(geo[k + 'T'], M.trunk, L[k], { vy: .15 }), I(geo[k + 'L'], M[k], L[k], { vy: .15, tint: k === 'birch' ? [.09, .2, .55] : [.12, .24, .2] }));
  g.add(I(geo.rock, M.rock, L.rock, { sink: .12, tilt: .5 }), I(geo.pebble, M.rock, L.pebble, { ns: 1 }), I(geo.bush, M.bush, L.bush, { tint: [.13, .26, .4] }), I(geo.fern, M.fern, L.fern, { ns: 1 }), I(geo.flower, M.flower, L.flower, { ns: 1 }), I(geo.reed, M.reed, L.reed, { ns: 1 }));
}

export function berg() {
  const g = new THREE.Group(), T = { g, rok: [] }, l = [], duk = []; husen(g, T.rok); muren(l); balkong(l, duk); g.add(backen()); vaxt(g);
  // stenar där bäcken korsar stigen
  W.setSeed(377); for (let i = 0; i < 16; i++) { const k = i / 15, p = W.BACK[2], q = W.BACK[4], s = i % 2 ? 1 : -1, u = lerp(p[0], q[0], k) - s * .8, v = lerp(p[1], q[1], k) - s * 1.05; l.push([sten(1, .7, 2), 0x57544c, i % 3 ? 0xa8a296 : 0x8a9468, at(u, W.botten(u, v), v, .24 + rnd() * .25, .2 + rnd() * .15, .24 + rnd() * .2, 0, rnd() * 6)]); }
  // lyktorna på muren
  T.lykt = LYKTB.map(([u, v]) => { const y = W.botten(u - .8, v) + .7; l.push(stock(V(u, y - .1, v), V(u, y + 1.15, v), .045, JARN), stock(V(u, y + 1.12, v), V(u - .42, y + 1.18, v), .025, JARN), [Co(.17, .15, 6), ...JARN, at(u - .42, y + 1.12, v)], [Cy(.1, .11, .04, 6), ...JARN, at(u - .42, y + .76, v)]); const m = new THREE.Mesh(Cy(.1, .075, .27, 6), new THREE.MeshBasicMaterial({ color: 0xffc878 })), q = glow(0xffa448, 3, .5); m.position.set(u - .42, y + .92, v); q.position.copy(m.position); g.add(m, q); return { m, q, u: u - .42, v, y: y + .92 }; });
  // ljusslingan som Ester tänder som tack
  T.sling = new THREE.Group(); { const a = T.lykt, P = [], ljus = []; for (let i = 0; i <= 22; i++) { const k = i / 22, v = lerp(a[0].v, a[1].v, k), y = lerp(a[0].y, a[1].y, k) + .1 - Math.abs(Math.sin(k * 9.425)) * .34; P.push(V(W.murU(v) - .05, y, v)); } const s = []; for (let i = 0; i < 22; i++) s.push(stock(P[i], P[i + 1], .01, [0x3a2c20, 0x6a5238])); for (const k of [7.33, 14.66]) { const v = lerp(a[0].v, a[1].v, k / 22), u = W.murU(v); s.push(stock(V(u, W.botten(u - .8, v) + .5, v), V(u, lerp(a[0].y, a[1].y, k / 22) + .14, v), .03, TRA)); } T.sling.add(mesh(build(s), M.solid)); P.forEach((p, i) => { if (i % 2) ljus.push([S(10, 8), ...[[0xffc060, 0xffe8a8], [0xff8a60, 0xffc0a0], [0x70ffe0, 0xc8fff4]][(i >> 1) % 3], at(p.x, p.y - .09, p.z, .065, .085, .065)]); }); T.sling.add(new THREE.Mesh(build(ljus), new THREE.MeshBasicMaterial({ vertexColors: true }))); T.sg = P.filter((_, i) => i % 4 === 1).map((p, i) => { const q = glow([0xffb050, 0xff8a60, 0x60ffe0][i % 3], 1.5, .4); q.position.copy(p); T.sling.add(q); return q; }); g.add(T.sling); }
  // stjärnan på muren vid utsikten: Alva har suttit här
  { const s = mesh(geo.alvstjarna, M.prop), v = -31.5, u = W.murU(v); s.position.set(u - .34, 2.72, v); s.rotation.y = -1.25; s.scale.setScalar(.62); g.add(s); T.stj = s; }
  { const [u, v] = ALVL[0], y = W.botten(u, v), h = u - .42; l.push(stock(V(u, y - .2, v), V(u, y + 1.75, v), .07, TRA), stock(V(u + .05, y + 1.66, v), V(h - .06, y + 1.74, v), .035, TRA), stock(V(u, y + 1.3, v), V(u - .28, y + 1.68, v), .025, TRA), [Co(.15, .13, 6), ...JARN, at(h, y + 1.58, v)], [Cy(.09, .1, .035, 6), ...JARN, at(h, y + 1.25, v)]); const m = new THREE.Mesh(Cy(.09, .07, .26, 6), new THREE.MeshBasicMaterial({ color: 0xffc878 })), q = glow(0xffa448, 2.6, .5), s = mesh(geo.alvstjarna, M.prop); m.position.set(h, y + 1.4, v); q.position.copy(m.position); s.position.set(u, y + .95, v + .09); s.scale.setScalar(.2); g.add(m, q, s); }
  // Alvas vägvisare där granarna tar vid
  { const u = -56.5, v = -65.2, y = W.botten(u, v), a = -.35; l.push(stock(V(u, y - .2, v), V(u + .06, y + 1.35, v), .075, TRA), [warp(new THREE.BoxGeometry(1, .3, .07, 5, 2, 1), .04, 3), 0x6b4c30, 0xb98f62, at(u - .12, y + 1.08, v + .08, 1, 1, 1, 0, a)], [Cy(.16, .16, .07, 3), 0x6b4c30, 0xb98f62, at(u - .7, y + 1.08, v - .12, 1.25, 1, 1, 1.5708, 0, 1.5708 + 0)]); const s = mesh(geo.alvstjarna, M.prop); s.position.set(u - .08, y + 1.08, v + .135); s.rotation.y = a; s.scale.setScalar(.34); g.add(s);
    l.push(stock(V(u + .05, y + 1.28, v), V(u + .42, y + 1.34, v + .05), .025, TRA), [Co(.13, .11, 6), ...JARN, at(u + .4, y + 1.2, v + .05)], [Cy(.08, .09, .03, 6), ...JARN, at(u + .4, y + .92, v + .05)]); const m = new THREE.Mesh(Cy(.08, .06, .22, 6), new THREE.MeshBasicMaterial({ color: 0xffc878 })), q = glow(0xffa448, 2.2, .5); m.position.set(u + .4, y + 1.05, v + .05); q.position.copy(m.position); g.add(m, q); }
  g.add(mesh(build(l), M.solid)); T.duk = mesh(build(duk), M.prop); g.add(T.duk); T.snar = snaret(); T.al = bjorken(); T.luv = luvtrad(); g.add(T.luv.g, T.snar.g, T.al.g, T.al.bro);
  return T;
}
// snar, al: 0 hel, 1 av. Animerar det som faller och tänder ljusen
export function levaBerg(T, dt, t, o) {
  const s = T.snar, a = T.al; s.k += Math.sign(o.snar - s.k) * Math.min(Math.abs(o.snar - s.k), dt * .9); { const e = smooth(0, 1, s.k); s.h.forEach(h => { h.position.set(-.25 * h.s * e, -.28 * e - Math.sin(e * 3.14) * -.12, h.s * 1.55 * e); h.rotation.set(h.s * .12 * e, h.s * .5 * e, 0); }); }
  // björken lutar ut över bäcken, faller, och blir till bron. live: någon ser på, annars står bron där direkt
  if (!o.al) { a.k = a.b = 0; a.live = 0; } else if (!a.live) a.k = a.b = 1; else if (a.k < 1) a.k = clamp(a.k + dt * (.18 + a.k * 2.1)); else if (o.bygg) a.b = clamp(a.b + dt / 3.4); else a.live = 0;
  { const e = a.k * a.k, kvar = 1 - a.b; a.rot.rotation.x = lerp(.09, 1.5, e) + (o.al ? 0 : o.skak * Math.sin(t * 31) * .012); a.rot.position.y = lerp(.28, .32, e); a.lov.visible = a.k < 1; a.rot.visible = kvar > .04; a.stam.scale.y = Math.max(.05, kvar);
    a.del.forEach((d, i) => { const q = clamp((a.b * 1.12 - i / a.del.length) * 7); d.visible = q > 0; d.position.y = (1 - q) * (1 - q) * .9; d.scale.setScalar(.6 + .4 * q); if (q < 1) d.scale.multiplyScalar(1 + Math.sin(q * 3.14) * .05); }); }
  T.lykt.forEach((l, i) => { l.q.material.opacity = .46 + .06 * Math.sin(t * 7 + i * 2) * Math.sin(t * 2.3); }); T.sling.visible = o.sling; if (o.sling) T.sg.forEach((q, i) => { q.material.opacity = .34 + .16 * Math.sin(t * 1.9 + i * 1.4); });
  T.duk.position.z = Math.sin(t * 1.1) * .02; { const l = T.luv; l.h.visible = l.q.visible = o.luva; l.vagg = Math.max(0, l.vagg - dt * .8); if (o.luva) { l.h.rotation.z = -.3 + Math.sin(t * 1.5) * .05 + Math.sin(t * 17) * .28 * l.vagg; l.q.material.opacity = .34 + .12 * Math.sin(t * 2.1); } }
  // Ester på balkongen vinkar när någon kommer
  { const e = o.ester; if (e) { const du = o.pu - e.r.position.x, dv = o.pv - e.r.position.z, d = Math.hypot(du, dv), n = d < 5.5, m = n ? clamp(Math.atan2(du, dv), -1.15, -.35) : -.75; e.r.rotation.y += (m - e.r.rotation.y) * Math.min(1, dt * 3); e.v = (e.v || 0) + ((n && Math.sin(t * .7) > -.2 ? 1 : 0) - (e.v || 0)) * Math.min(1, dt * 4); e.body.rotation.z = Math.sin(t * 1.3) * .015; e.head.rotation.set(.1, Math.sin(t * .5) * .2 * !n, Math.sin(t * .9) * .05); e.aR.rotation.set(-.15 - e.v * .2, 0, -.18 - e.v * (2.1 + Math.sin(t * 9) * .22)); e.aL.rotation.set(-.5, 0, .2); const b = t % 3.9 < .13; e.lids.visible = b; e.eyes.visible = !b; } }
}
// bävern: går upprätt och vaggande, gnager, simmar. gar 0-1, gnag 0-1, sim 0-1
export function bavPose(b, t, { ph = 0, gar = 0, gnag = 0, sim = 0, ser = 0, slag = 0 }) {
  const f = ph * 1.4, w = gar * (1 - sim); b.body.rotation.set(.05 + gnag * .2 + w * .12 + sim * 1.1 + Math.sin(t * 1.7) * .015, 0, Math.sin(f) * .13 * w); b.body.position.y = .27 + Math.abs(Math.sin(f)) * .035 * w - sim * .06; b.head.rotation.set((ser ? -.12 : .06) - sim * .95 + gnag * (.2 + Math.sin(t * 21) * .09), Math.sin(t * .7) * .22 * (1 - gnag) * (1 - sim) * (ser ? .3 : 1), ser * Math.sin(t * 1.3) * .14);
  b.legs.forEach((q, i) => { if (i < 2) q.rotation.set(-1.15 - gnag * .35 + Math.sin(t * 11 + i) * .1 * gnag + w * Math.sin(f + i * Math.PI) * .25, 0, (i ? 1 : -1) * .28); else { q.rotation.x = Math.sin((sim ? t * 9 : f) + i * Math.PI) * (.6 * w + sim * .7); q.position.y = .05 + Math.max(0, Math.sin(f + i * Math.PI)) * .06 * w; } });
  b.tail.rotation.x = slag > 0 ? Math.sin(Math.min(1, slag) * 3.14) * 1.1 : Math.sin(t * 1.2) * .06 + sim * .1; b.tail.rotation.y = sim * Math.sin(t * 7) * .3 + w * Math.sin(f) * .2; b.lids.visible = t % 4.1 < .13;
}
