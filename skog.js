// Mörka skogen bortom brynet: höga granar, stora lyssvampar som lyktor, svampen som hjorten åt av, de blå spåren och hjorten själv.
// Ligger i stadens grupp, så x = u och z = v. Stigen och måtten finns i world.js (SKST, SKG, SKL …).
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
const { build, at, S, Cy, Co, warp } = G.verktyg, { rnd, lerp, smooth, clamp } = W, { M, mesh, glow, geo } = G, V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = 6.2832, basic = () => new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x8fa4b0 });

// ---------- Banan: stigens mittlinje med mjuka krökar. Spåren ligger längs den, och hjorten springer på den ----------
export const lagBana = P => { const l = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), g = i => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 10; k++) l.push([0, 1].map(n => cr(g(i - 1)[n], g(i)[n], g(i + 1)[n], g(i + 2)[n], k / 10))); l.push(P.at(-1).slice(0, 2)); let s = 0; return l.map((p, i) => [...p, s += i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0]); }, BAN = lagBana(W.SKST);
// meter längs banan till [u, v, riktning], och tvärtom
export const bana = (s, B = BAN) => { s = clamp(s, 0, B.at(-1)[2]); let i = 0; while (i < B.length - 2 && B[i + 1][2] < s) i++; const a = B[i], b = B[i + 1], k = (s - a[2]) / (b[2] - a[2] || 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])]; };
export const nast = (u, v) => BAN.reduce((m, p) => { const d = Math.hypot(p[0] - u, p[1] - v); return d < m[0] ? [d, p[2]] : m; }, [99, 0])[1];
const B0 = nast(W.SVAMP[0] + .3, W.SVAMP[1] - 1.2), B1 = nast(...W.VANTE), B2 = nast(...W.SKG[1]), B3 = nast(W.SKG[2][0] - 2.6, W.SKG[2][1] + 1);
export const HJP = { ater: [-57.55, -79.85, 1.45], vante: [...W.VANTE, 0], slut: [...W.SLUTG, 0], ban: [B0, B1, B2, B3] };

// ---------- Svampar ----------
// hatt med prickar. bit: hur stor tugga som saknas, mot kameran
function svampGeo({ r = .34, h = .5, top = 0x9ff6ff, ned = 0x2b6fd0, bit = 0, n = 13 }) {
  const hatt = new THREE.SphereGeometry(r, 48, 20, 0, TAU, 0, 1.62), p = hatt.attributes.position, K = [], a = new THREE.Color(ned), b = new THREE.Color(top), kott = new THREE.Color(0xffdca0), c = new THREE.Color();
  const kant = t => { if (!bit) return 9; let m = 9; for (const [o, w, d] of [[-.5, .42, .42], [0, .46, .3], [.5, .42, .44]]) { const e = Math.abs(Math.atan2(Math.sin(t - 1.75 - o), Math.cos(t - 1.75 - o))); if (e < w) m = Math.min(m, r * lerp(d, 1, (e / w) ** 2.4)); } return m; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z), m = kant(Math.atan2(z, x)), skar = q > m + .002, f = skar ? m / q : 1; p.setXYZ(i, x * f, y * .8 - smooth(.7, 1, q / r) * r * .1, z * f); c.copy(a).lerp(b, smooth(0, .95, y / r)); if (skar) c.copy(kott); K.push(c.r, c.g, c.b); }
  hatt.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const l = [[hatt, null, null, at(0, h, 0)], [new THREE.SphereGeometry(r * (bit ? .5 : .93), 30, 8, 0, TAU, 1.5708, .9), 0xd8f4ff, 0x6fb8e8, at(0, h + .012, 0, 1, .32, 1)], [Cy(r * .17, r * .3, h, 12, 4), 0xb8e4f4, 0xf2fdff, at(0, h / 2, 0)], [Cy(r * .34, r * .24, r * .1, 14), 0xd8f2fa, 0xf4feff, at(0, h * .72, 0)]];
  for (let i = 0; i < n; i++) { const t = i * 2.4, e = .28 + i / n * .95, q = Math.sin(e) * r, m = kant(t); if (q > m - .05 * r) continue; const s = r * lerp(.17, .09, i / n); l.push([S(9, 6), 0xf6feff, 0xffffff, at(Math.cos(t) * q * .985, h + Math.cos(e) * r * .8 - smooth(.7, 1, q / r) * r * .1, Math.sin(t) * q * .985, s, s * .42, s, e * Math.sin(t), 0, -e * Math.cos(t))]); }
  return build(l);
}
function lampor(g) { // skogens lyktor: en stor svamp med två små intill. Står utanför stigen
  W.setSeed(421); const ge = [[0x9a84f4, 0x2c2a98], [0x58c4f4, 0x143c9c], [0x5ce4cc, 0x0f5c70]].map(([top, ned]) => svampGeo({ r: .5, h: .92, top, ned })), m = basic(), L = [[], [], []], ljus = [];
  W.SKL.forEach(([u, v], i) => { const k = [1, 0, 1, 2, 1, 0][i % 6], s = .95 + rnd() * .45, c = [0x8a80ff, 0x4aa8ff, 0x4fe8d0][k], y = W.botten(u, v); L[k].push([u, y - .05, v, s, rnd() * TAU, (rnd() - .5) * .16]); const q = glow(c, 4.2 * s, .34); q.position.set(u, y + .95 * s + .8, v + .65); g.add(q); ljus.push({ q, s: 4.2 * s, f: rnd() * 6 }); for (const e of [-1, 1]) { const a = u + e * (.5 + rnd() * .35), b = v + .25 + rnd() * .5; L[(k + (e > 0)) % 3].push([a, W.botten(a, b) - .04, b, s * (.32 + rnd() * .22), rnd() * TAU, e * .14]); } });
  const o = new THREE.Object3D(); L.forEach((l, i) => { const im = new THREE.InstancedMesh(ge[i], m, l.length); l.forEach(([x, y, z, s, a, t], j) => { o.position.set(x, y, z); o.rotation.set(t * .5, a, t); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(j, o.matrix); }); im.frustumCulled = false; g.add(im); }); return ljus;
}
// ---------- Klövspåren: två små droppar per steg, som lyser blått ----------
function spar(g) {
  const s = new THREE.Shape(); s.moveTo(.018, -.1); s.bezierCurveTo(.12, -.1, .115, .05, .03, .15); s.bezierCurveTo(.012, .1, .014, 0, .018, -.1); const h = new THREE.ShapeGeometry(s, 8), b = h.clone(); b.scale(-1, 1, 1); b.index.array.reverse(); const P = [...h.attributes.position.array, ...b.attributes.position.array], n = h.attributes.position.count, ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex([...h.index.array, ...[...b.index.array].map(i => i + n)]); ge.rotateX(-Math.PI / 2); ge.rotateY(Math.PI);
  const m = new THREE.MeshBasicMaterial({ color: 0x1c86ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), steg = (a, b) => { const l = []; for (let s = a, i = 0; s < b; s += .62, i++) { const [u, v, r] = bana(s), o = i % 2 ? .17 : -.17; l.push([u + Math.cos(r) * o, v - Math.sin(r) * o, r, s]); } return l; };
  const ring = []; for (let i = 0; i < 17; i++) { const t = i / 17 * TAU + 2.2, o = i % 2 ? .14 : -.14, R = 2.45 + o; ring.push([W.SKG[1][0] + Math.cos(t) * R, W.SKG[1][1] - .1 + Math.sin(t) * R * .92, Math.atan2(-Math.sin(t), Math.cos(t)), B2 - 1.8 + i * .2]); }
  return [steg(B0, B1 - .4), [...steg(B1 + .5, B2 - 2.3), ...ring], steg(B2 + 2.7, B3)].map(l => { const im = new THREE.InstancedMesh(ge, m.clone(), l.length), o = new THREE.Object3D(); l.forEach(([u, v, r], i) => { o.position.set(u, W.botten(u, v) + .05, v); o.rotation.y = r; o.scale.setScalar(1.25); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; im.count = 0; im.visible = false; im.renderOrder = 1; im.l = l; im.k = 0; g.add(im); return im; });
}
// hur många meter framför stigen något står (99 om inte alls), så att granarna där kan göras lägre
export const framfor = (u, v, D) => { for (let k = 1; k < 15; k++) if (D(u, v - k) < -.2 || D(u - 1.2, v - k) < -.4 || D(u + 1.2, v - k) < -.4) return k; return 99; };
function vaxt(g) {
  W.setSeed(411); const L = { fir: [], bush: [], fern: [], rock: [], pebble: [], flower: [] }, add = (k, u, v, s) => L[k].push({ x: u, y: W.botten(u, v), z: v, a: rnd() * TAU, s, c: rnd() }), T = [], ut = (u, v) => { const a = Math.atan2(-.38, -.92), x = u + 58.9, z = v + 73.6, k = clamp(x * Math.sin(a) + z * Math.cos(a), 0, 9); return Math.hypot(x - Math.sin(a) * k, z - Math.cos(a) * k); }; // ut: där hjorten gick in
  const lampa = (u, v, r) => W.SKL.some(q => Math.hypot(q[0] - u, q[1] - v) < r || Math.abs(q[0] - u) < r * .8 && v > q[1] && v - q[1] < 3.4), skym = (u, v, n) => { for (let k = 1; k <= n; k++) if (W.dSkog(u, v - k) < -.3) return true; return false; };
  for (let i = 0; i < 5200 && T.length < 330; i++) { const u = lerp(-88, -12, rnd()), v = lerp(-132, -70, rnd()), d = W.dSkog(u, v); if (d < 1.35 || d > 24 || v > -72.5 && W.dStig(u, v) < 2.6 || lampa(u, v, 1.25) || ut(u, v) < .95 || Math.hypot(u + 40.8, v + 104) < 6.8) continue; let fr = 99; for (let k = 1; k < 15; k++) if (W.dSkog(u, v - k) < -.2 || W.dSkog(u - 1.2, v - k) < -.4 || W.dSkog(u + 1.2, v - k) < -.4) { fr = k; break; } const hog = fr * .105 - .1; if (hog < .22 || [[...HJP.ater, 7], [-60.9, -79.8, 0, 7], [...W.SVAMP, 0, 7], [...W.VANTE, 0, 5], [...W.SLUTG, 0, 6], [-41.6, -104, 0, 7], [W.SKG[1][0], W.SKG[1][1], 0, 7]].some(q => Math.abs(q[0] - u) < 4.6 && v - q[1] > -1.6 && v - q[1] < q[3])) continue; // granarna framför stigen är så små att de inte skymmer den
    const m = hog < .6 ? 1.3 : d < 7 ? 1.95 : 2.9; if (T.some(q => Math.hypot(q[0] - u, q[1] - v) < m)) continue; T.push([u, v]); add('fir', u, v, Math.min(hog, 1.1 + rnd() * .6 + smooth(5, 14, d) * .3)); }
  for (let i = 0; i < 1500; i++) { const u = lerp(-74, -24, rnd()), v = lerp(-120, -70, rnd()), d = W.dSkog(u, v), r = rnd(); if (d > 9 || v > -71 && W.dStig(u, v) < 2 || lampa(u, v, .7)) continue; if (d < .15) { if (d > -.9 && r < .1) add(r < .05 ? 'pebble' : 'fern', u, v, r < .05 ? .12 : .5); continue; } r < .56 ? add('fern', u, v, .85 + rnd() * .65) : r < .68 ? skym(u, v, 2) || add('bush', u, v, .55 + rnd() * .5) : r < .78 ? skym(u, v, 1) || add('rock', u, v, .3 + rnd() * .55) : r < .9 ? add('pebble', u, v, .1 + rnd() * .2) : add('flower', u, v, .7); }
  for (const k in L) if (k !== 'pebble') L[k] = L[k].filter(o => ![...W.RING, W.SVAMP, W.SLUTG].some(([u, v]) => Math.hypot(o.x - u, o.z - v) < .6) && Math.hypot(o.x - HJP.ater[0], o.z - HJP.ater[1]) > .8);
  // stigen in i den svarta skogen går här emellan (svart.js): det som står på den tas bort, och granarna framför görs lägre
  const S2 = W.dSvart; L.fir = L.fir.filter(o => { const d = S2(o.x, o.z); if (d > 16) return true; if (d < 1.9) return false; const h = framfor(o.x, o.z, S2) * .105 - .1; o.s = Math.min(o.s, h, .45 + d * .3); return h > .22; }); for (const k of ['bush', 'fern', 'rock', 'flower']) L[k] = L[k].filter(o => S2(o.x, o.z) > (k === 'fern' || k === 'flower' ? .1 : .7));
  const I = G.instance; g.add(I(geo.firT, M.trunk, L.fir, { vy: .15 }), I(geo.firL, M.fir, L.fir, { vy: .15, tint: [.3, .48, .3] }), I(geo.rock, M.rock, L.rock, { sink: .12, tilt: .5 }), I(geo.pebble, M.rock, L.pebble, { ns: 1 }), I(geo.bush, M.bush, L.bush, { tint: [.3, .45, .35] }), I(geo.fern, M.fern, L.fern, { ns: 1 }), I(geo.flower, M.flower, L.flower, { ns: 1 })); return L.fir;
}
// mossiga stammar med små lysande tickor på
function stammar(g) {
  W.setSeed(433); const l = [], ly = [], BARK = [0x2e261e, 0x6a5a44], MOSSA = [0x2f4a2c, 0x6c9450];
  for (const [u, v, a, L, r] of [[-63.4, -73.4, .35, 3.4, .36], [-52.9, -78.4, 1.1, 3, .32], [-55.6, -84.9, -.5, 3.6, .38], [-43, -90.3, .9, 3.2, .34], [-48.7, -100.6, -.3, 3.4, .36], [-34.2, -109.6, .6, 3.8, .4]]) { if (W.dSkog(u, v) < .5) continue; const y = W.botten(u, v) + r * .62, c = Math.cos(a), s = Math.sin(a); l.push([warp(Cy(r * .8, r, L, 12, 6), .1, 3), ...BARK, o => { o.position.set(u, y, v); o.rotation.set(0, -a, 1.5708); }], [Cy(r * .74, r * .74, .03, 14), 0x8a6a44, 0xd0a878, o => { o.position.set(u - c * (L / 2 + .01), y, v - s * (L / 2 + .01)); o.rotation.set(0, -a, 1.5708); }]);
    for (let i = 0; i < 9; i++) { const k = (rnd() - .5) * L * .9; l.push([S(9, 6), ...MOSSA, at(u + c * k, y + r * .7, v + s * k, .3 + rnd() * .16, .12, r * .75, 0, -a)]); } for (let i = 0; i < 5; i++) { const k = (i / 4 - .5) * L * .7 + rnd() * .2, q = .09 + rnd() * .07; ly.push([new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, 1.6), 0x2a86c8, 0xa8f4ff, at(u + c * k - s * r * .86, y + .05 + rnd() * .12, v + s * k + c * r * .86, q, q * .4, q)]); } }
  g.add(mesh(build(l), M.solid), new THREE.Mesh(build(ly), basic()));
}

// Ljusband som dröjer kvar där den blå hjorten har gått: tunna slöjor som böljar, skimrar och tonar bort. Ljusa i mitten, mjuka i kanten
function slinga(g) {
  const N = 72, B = 5, R = 5, p = new Float32Array(N * B * R * 3), c = new Float32Array(N * B * R * 3), ix = []; for (let b = 0; b < B; b++) for (let i = 0; i < N - 1; i++) for (let r = 0; r < R - 1; r++) { const k = (b * N + i) * R + r; ix.push(k, k + 1, k + R, k + 1, k + R + 1, k + R); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('color', new THREE.BufferAttribute(c, 3)); ge.setIndex(ix); const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; g.add(m);
  const l = [], LIV = 4.2, F = [[.06, .3, 1], [.08, .75, .95], [.4, .3, 1], [.1, .5, 1.1], [.3, .8, 1]], KANT = [0, .22, 1, .22, 0]; return { m, l, steg(dt, t, u, v, y, a, pa) {
    for (const q of l) q.t += dt; while (l.length && l.at(-1).t > LIV) l.pop(); const f = l[0]; if (f && Math.hypot(f.u - u, f.v - v) > 2.5) l.length = 0; if (pa && (!l[0] || Math.hypot(l[0].u - u, l[0].v - v) > .2)) { l.unshift({ u, v, y, a, t: 0, n: (f?.n || 0) + 1 }); if (l.length > N) l.pop(); }
    const M1 = l.length - 1; m.visible = M1 > 2; if (!m.visible) return;
    for (let b = 0; b < B; b++) for (let i = 0; i < N; i++) { const q = l[Math.min(i, M1)], e = q.t / LIV, w = (.07 + .03 * (b % 3) + .3 * e) * (.8 + .3 * Math.sin(q.n * .23 + b * 3)), z = Math.sin(q.n * .33 + b * 1.9 - t * 1.5) * (.08 + .5 * e) + (b - 2) * .11, ca = Math.cos(q.a), sa = Math.sin(q.a), x0 = q.u + ca * z - sa * .6, v0 = q.v - sa * z - ca * .6, h = q.y + .6 + b * .24 + e * .5 + Math.sin(q.n * .27 + t * 1.2 + b * 1.3) * (.06 + .16 * e);
      const s = (1 - e) ** 1.5 * smooth(0, 5, i) * smooth(0, 9, M1 - i) * (.12 + .5 * Math.max(0, Math.sin(q.n * .55 - t * 4.2 + b * 1.7)) ** 4 + .1 * Math.sin(q.n * 1.9 + t * 7 + b));
      for (let r = 0; r < R; r++) { const k = ((b * N + i) * R + r) * 3, d = r / (R - 1) * 2 - 1, K = Math.max(0, s) * KANT[r]; p[k] = x0 + ca * w * d; p[k + 1] = h + w * .7 * d; p[k + 2] = v0 - sa * w * d; for (let j = 0; j < 3; j++) c[k + j] = (F[b][j] + K * .25) * K; } }
    ge.attributes.position.needsUpdate = ge.attributes.color.needsUpdate = true; } };
}
// pulserande ringar på marken: här kan man trycka. Ett värde över 1 lyser starkare
function visare(g) {
  const ge = new THREE.RingGeometry(.48, .56, 40); ge.rotateX(-Math.PI / 2); const r = [W.SVAMP, ...W.RING].map(([u, v]) => { const o = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ color: 0xffdc8c, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.visible = false; o.k = 0; o.position.set(u, W.botten(u, v) + .07, v); g.add(o); return o; });
  return { r, steg(dt, t, pa) { r.forEach((o, i) => { o.k += (+(pa?.[i] || 0) - o.k) * Math.min(1, dt * 4); o.visible = o.k > .02; const f = (t * .75 + i * .13) % 1; o.scale.setScalar(.8 + f * .75); o.material.opacity = Math.min(1, o.k * Math.sin(f * 3.14) * .8); }); } };
}
export function skog(mark) {
  const g = new THREE.Group(), hg = new THREE.Group(), T = { g, hg }; // hg: hjorten för sig, så att Skimmer syns även när skogen är släckt
  g.add(mark(-100, 4, -140, -62, 130, 98)); T.granar = vaxt(g); stammar(g); T.ljus = lampor(g); T.spar = spar(g);
  // svampen som hjorten åt av, hel och tuggad, och ringen där en av sex är tuggad
  const stor = { r: .36, h: .62, top: 0x6ad8ff, ned: 0x1646b4 }, m = basic(), hel = new THREE.Mesh(svampGeo(stor), m), bit = new THREE.Mesh(svampGeo({ ...stor, bit: 1 }), m), y = W.botten(...W.SVAMP); T.hel = hel; T.bit = bit; for (const o of [hel, bit]) { o.position.set(W.SVAMP[0], y - .03, W.SVAMP[1]); g.add(o); } T.sq = glow(0x5ad0ff, 3, .45); T.sq.position.set(W.SVAMP[0], y + 1.1, W.SVAMP[1] + .35); g.add(T.sq);
  const liten = { r: .3, h: .5, top: 0x58c4f4, ned: 0x143c9c }, g1 = svampGeo(liten), g2 = svampGeo({ ...liten, bit: 1 }); T.ring = W.RING.map(([u, v], i) => { const o = new THREE.Mesh(i === W.BITEN ? g2 : g1, m), q = glow(0x4ab8ff, 1.7, .3), y = W.botten(u, v); o.position.set(u, y - .03, v); o.rotation.y = i === W.BITEN ? 0 : i * 1.3; q.position.set(u, y + .75, v + .2); g.add(o, q); return { o, q, s: 0 }; });
  // månljus i gläntorna och lite dis mellan stammarna
  T.stral = W.SKG.flatMap(([u, v], i) => [-1, 0, 1].map(k => { const q = glow(0x8fc4ff, 1, .1); q.scale.set(2 + Math.abs(k) * .4, 10, 1); q.position.set(u + k * 1.25 + .9, W.botten(u, v) + 4, v - .5 + k * .4); q.material.rotation = -.3; q.f = i * 2 + k; g.add(q); return q; }));
  W.setSeed(441); T.dis = Array.from({ length: 18 }, (_, i) => { const [u, v] = bana(i / 17 * BAN.at(-1)[2]), e = i % 2 ? 1 : -1, x = u + e * (3 + rnd() * 3), z = v - 1 - rnd() * 2, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.tex.glow, color: 0x5c8cae, transparent: true, depthWrite: false, opacity: .12, fog: false })); s.scale.set(8, 2.6, 1); s.position.set(x, W.botten(x, z) + 1.5, z); s.u = x; s.f = rnd() * 6; g.add(s); return s; });
  const h = T.hj = G.blahjort(); hg.add(h.r); h.r.visible = false; h.q = glow(0x1f6cff, 5, 0); h.hq = glow(0x58b4ff, 2.8, 0); hg.add(h.q, h.hq); T.slinga = slinga(hg); T.visare = visare(g); T.h = { u: HJP.ater[0], v: HJP.ater[1], a: 1.45, ner: 0, ser: 0, sp: 0, ton: 1.5, syn: 0, bla: 0, mal: 0, N: 0, W: 0, S: 0, ph: 0, dold: 1 }; return T;
}
// Språnget: bakbenen skjuter ifrån tätt ihop, ett långt svävande skutt, landning på frambenen och så samlas kroppen igen.
// Varje hov står stilla i marken medan den bär. NYCK: [tid, z, y] för foten i luften, mellan att den lyfter och sätts ner
const LAND = [.5, .6, 0, .07], BAR = .25, NYCK = [[[0, -.25, 0], [.18, -.36, .2], [.42, .0, .44], [.66, .46, .44], [.84, .56, .2], [1, .25, 0]], [[0, -.25, 0], [.2, -.58, .14], [.4, -.5, .28], [.64, .02, .32], [.86, .38, .14], [1, .25, 0]]];
const nyck = (l, q) => { let i = 0; while (i < l.length - 2 && l[i + 1][0] < q) i++; const a = l[i], b = l[i + 1], p = l[i - 1] || a, n = l[i + 2] || b, d = b[0] - a[0], k = (q - a[0]) / d, k2 = k * k, k3 = k2 * k; return [1, 2].map(j => { const m0 = (b[j] - p[j]) / (b[0] - p[0]) * d, m1 = (n[j] - a[j]) / (n[0] - a[0]) * d; return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * m1; }); };
const varv = x => x - Math.floor(x), puckel = (p, a, b) => { const k = varv(p - a) / (b - a); return k < 1 ? Math.sin(k * Math.PI) ** 2 : 0; };
function sprang(f) { // f: fas i radianer. Kroppens höjd och lutning, och fötterna därefter
  const p = varv(f / TAU), y = -.035 + .23 * puckel(p, .2, .64) + .05 * puckel(p, .8, 1.06), lut = -.23 * Math.cos(TAU * (p - .27)) - .05 * Math.cos(2 * TAU * (p - .3)), c = Math.cos(lut), s = Math.sin(lut);
  return { p, y, lut, ben: LAND.map((l, i) => { const fr = i < 2, q = varv(p - l) , st = q < BAR, [fz, fy] = st ? [.25 - .5 * q / BAR, 0] : nyck(NYCK[+!fr], (q - BAR) / (1 - BAR)), hz = fr ? .25 : -.3, hy = fr ? -.05 : -.03, z = fz - (hz * c - hy * s) + hz, Y = fy + (st ? 0 : y * .7 * Math.sin((q - BAR) / (1 - BAR) * Math.PI)) + .03 - (.95 + y + hy * c - hz * s); return G.hjFot(i, z * c - Y * s, Y * c + z * s); }) };
}
// hjorten springer längs banan från s0 till s1 och tonar bort på slutet
export const spring = (T, s0, s1, v = 4.7) => { T.h.lopp = { s: s0, till: s1, v, t: 0 }; T.h.dold = 0; };
export const stall = (T, [u, v, a], o = {}) => Object.assign(T.h, { u, v, a, lopp: null, ga: null, gar: 0, ton: 1.5, dold: 0, ...o });

// o: lage (S.sk), pu/pv pojken, tu/tv Tuss, film: scenen styr hjorten själv
export function levaSkog(T, dt, t, o) {
  const n = o.lage, h = T.h, d = T.hj; T.bit.visible = n > 0 || !!o.biten; T.hel.visible = !T.bit.visible; T.sq.material.opacity = .36 + .12 * Math.sin(t * 1.9);
  T.ljus.forEach(l => { const k = 1 + .06 * Math.sin(t * 1.3 + l.f); l.q.scale.setScalar(l.s * k); l.q.material.opacity = .3 + .07 * Math.sin(t * 1.1 + l.f); });
  T.ring.forEach((r, i) => { r.s = Math.max(0, r.s - dt); const w = r.s * Math.sin(t * 22) * .16; r.o.rotation.z = w; r.q.material.opacity = .28 + (n > 3 && i === W.BITEN ? .3 : 0); });
  T.stral.forEach(q => q.material.opacity = .085 + .035 * Math.sin(t * .5 + q.f)); T.dis.forEach(s => { s.position.x = s.u + Math.sin(t * .13 + s.f) * 1.4; s.material.opacity = .1 + .04 * Math.sin(t * .4 + s.f); });
  // spåren tänds ett i taget. De man redan följt falnar
  T.spar.forEach((m, i) => { const pa = [n > 0 || !!o.flykt, n > 2, n > 3][i], M2 = m.l.length; const fram = h.lopp && h.bla > .5 ? m.l.findIndex(q => q[3] > h.lopp.s - 2) : -1; m.k = pa ? Math.min(fram < 0 ? M2 : Math.max(m.k, fram), m.k + dt * (o.film || h.lopp ? 9 : 15)) : 0; // så länge hjorten springer läggs de bakom hovarna
    m.count = Math.floor(m.k); m.visible = m.count > 0; const nu = n < 5 && [n < 3, n === 3, n === 4][i]; m.ljus = (m.ljus ?? 0) + ((nu ? 1 : .32) - (m.ljus ?? 0)) * Math.min(1, dt * 2); m.material.opacity = m.ljus * (.82 + .18 * Math.sin(t * 2.6 + i)); });
  // hjorten
  let sp = 0; if (h.lopp) { const L = h.lopp; L.t += dt; sp = L.v * smooth(0, .5, L.t); L.s += sp * dt; const [u, v, a] = bana(L.s), k = Math.min(1, dt * 7); h.u += (u - h.u) * Math.min(1, dt * lerp(3, 12, smooth(.2, 1, L.t))); h.v += (v - h.v) * Math.min(1, dt * lerp(3, 12, smooth(.2, 1, L.t))); h.a += Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a)) * k; h.ner = 0; h.ser = 0; if (L.s > L.till - 3.5) { h.dold = 1; h.ton = .8; } if (h.syn < .02 && h.dold) h.lopp = null; }
  else if (h.folj != null) sp = h.folj; // Skimmer går med pojken, game.js flyttar
  else if (h.ga) { const [u, v] = h.ga, x = u - h.u, z = v - h.v, l = Math.hypot(x, z); if (l < .06) h.ga = null; else { sp = Math.min(1.05, l * 3); h.u += x / l * sp * dt; h.v += z / l * sp * dt; } }
  else if (h.gar) { sp = h.gar; h.u += Math.sin(h.a) * sp * dt; h.v += Math.cos(h.a) * sp * dt; }
  if (h.vand != null && !h.lopp) h.a += Math.atan2(Math.sin(h.vand - h.a), Math.cos(h.vand - h.a)) * Math.min(1, dt * 2.2);
  h.syn = clamp(h.syn + (h.dold ? -h.ton : 1.2) * dt); const K = (a, b, k) => a + (b - a) * Math.min(1, dt * k); h.N = K(h.N, h.ner, 2.6); h.S = K(h.S, h.ser, 3); h.W = K(h.W, clamp(sp / 1), 5); h.R = K(h.R || 0, smooth(2.2, 3.9, sp), 5); h.ph += dt * (sp > 2.5 ? TAU * sp / 2.72 : sp * 4.2); { const da = Math.atan2(Math.sin(h.a - (h.a0 ?? h.a)), Math.cos(h.a - (h.a0 ?? h.a))) / Math.max(dt, .001); h.a0 = h.a; h.L = K(h.L || 0, clamp(-da * .09, -.16, .16) * h.R, 5); }
  const syns = h.syn > .01; T.slinga.steg(dt, t, h.u, h.v, W.botten(h.u, h.v), h.a, syns && h.bla > .6 && sp > .3); T.visare.steg(dt, t, o.ringar); d.r.visible = syns; d.q.visible = d.hq.visible = syns && h.bla > .02; if (!syns) return; d.u.uBla.value = h.bla; d.u.uSyn.value = h.syn; for (const p of d.pals) { p.visible = h.bla < .98; p.material.depthWrite = h.bla < .01 && h.syn > .99; } d.eyes.visible = h.syn > .45;
  const f = h.ph, sv = Math.sin(f), g0 = h.R > .01 ? sprang(f) : null, sR = h.R, y = W.botten(h.u, h.v), w = h.W * (1 - h.R), yl = h.S * clamp(Math.atan2(Math.sin(Math.atan2(o.su - h.u, o.sv - h.v) - h.a), Math.cos(Math.atan2(o.su - h.u, o.sv - h.v) - h.a)), -1.1, 1.1); d.r.position.set(h.u, y, h.v); d.r.rotation.set(0, h.a, 0);
  const lut = g0 ? g0.lut * sR : 0, c7 = Math.cos(TAU * ((g0?.p || 0) - .3)) * sR; d.body.rotation.set(lut, 0, h.L); d.body.position.y = d.y0 + Math.abs(sv) * .02 * w + (g0 ? g0.y * sR : 0); d.hals.rotation.set(lerp(.34 - .24 * h.S, 1.72, h.N) + (.34 + .12 * c7) * sR - lut * .75 + Math.sin(f * 2) * .05 * w + h.N * Math.sin(t * 2.4) * .04, yl * .45, 0); d.head.rotation.set(lerp(-.12 + .22 * h.S, -.5, h.N) + h.N * Math.sin(t * 7) * .05 * (h.tugg || 0) - (.26 + .1 * c7) * sR - lut * .25, yl * .5 + Math.sin(t * .6) * .08 * (1 - h.N) * (1 - h.R), Math.sin(t * .9) * .05);
  d.legs.forEach((q, i) => { const g = f + [0, 3.14, 3.14, 0][i]; G.hjBen(d, i, Math.sin(g) * .4 * w, Math.max(0, -Math.cos(g)) * .6 * w); if (g0) { q.rotation.x = lerp(q.rotation.x, g0.ben[i][0], sR); q.k.rotation.x = lerp(q.k.rotation.x, g0.ben[i][1], sR); } }); d.tail.rotation.set(-sR * (1.5 + .25 * c7) + Math.sin(t * 1.7) * .1, 0, Math.sin(t * 9) * .3 * (Math.sin(t * .8) > .6)); d.lids.visible = t % 3.7 < .13 && h.syn > .45;
  const b = h.bla * h.syn, pu = 1 + .05 * Math.sin(t * 1.8); d.q.position.set(h.u, y + 1.95, h.v + .65); const ly = h.lys || 0; d.q.scale.setScalar((5.2 + 3 * ly) * pu); d.q.material.opacity = (.3 + .2 * ly) * b; d.hq.scale.setScalar(2.8 + 1.8 * ly); d.horn.getWorldPosition(d.hq.position); g2l(T.g, d.hq.position); d.hq.position.y += .3; d.hq.material.opacity = (.2 + .35 * ly) * b;
}
const g2l = (g, p) => g.worldToLocal(p);
