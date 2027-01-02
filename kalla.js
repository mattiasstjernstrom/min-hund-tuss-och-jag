// Stjärnkällan längst bort i den svarta skogen, och stigen dit bortom Alvas lykta. Här landar stjärnorna, och härifrån kommer vattnet och glimmern.
// Ligger i stadens grupp, så x = u och z = v. Stigen och måtten finns i world.js (KAST, KALLA, KALLV).
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
import { lagBana, bana, nast, framfor, MORK } from './skog.js';
import { rabatt, levaBlom } from './svart.js';
const { V, build, at, mellan, S, Cy, B, stjarna, warp, sten, BARK, VED, TRA } = G.verktyg, { rnd, lerp, smooth } = W, { M, mesh, glow, geo } = G, TAU = 6.2832, K = W.KALLA;

// ---------- Alvas väg: längs stigen och fram till hennes plats vid vattnet ----------
export const ALVP = [36.3, -140.1], BAN = lagBana([...W.KAST, [33, -139.1], ALVP]); export const LANGD = BAN.at(-1)[2], vid = s => bana(s, BAN), langs = (u, v) => nast(u, v, BAN);
// De tre stjärnorna som föll bredvid. u, v, h: var stjärnan ligger, fram: var djuret står, vid: var pojken står
export const STJ = [
  { u: 28.5, v: -140.9, h: .2, fram: [29.3, -140.2], vid: [30.4, -139.7] }, // i mossan
  { u: 38.5, v: -142.3, h: .34, fram: [37.3, -141.5], vid: [36.2, -141.2] }, // i den ihåliga stocken
  { u: 31.3, v: -146.6, h: 2.5, fram: [30.6, -145.7], vid: [29.5, -143.9] }, // på en gren
];
const TRAD = [29.3, -147.9]; // det gamla trädet
export const HINDER = [[38.5, -142.3, .8], [...TRAD, .7], [38, -139.6, .5]]; // där stocken, trädet och staffliet står går det inte att gå
export const MAL = [[K.u - .9, K.v + .5], [K.u + .8, K.v + .2], [K.u - .1, K.v - .7]]; // där stjärnorna hamnar i vattnet

const gren = (p, c = TRA) => { const l = []; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], q = V(...a), r = V(...b); l.push([warp(Cy(b[3], a[3], q.distanceTo(r), 10, 3), .09, 3), ...c, mellan(q, r)], [S(10, 8), ...c, at(...b.slice(0, 3), b[3] * 1.02)]); } return l; }; // en gren genom punkterna [x, y, z, tjocklek]
const guld = { slackt: new THREE.Color(0x4a4634), tant: new THREE.Color(0xffdc8a) };
const glasstjarna = s => { const m = new THREE.Mesh(stjarna(.15, .066, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }), new THREE.MeshBasicMaterial({ color: guld.slackt.clone(), fog: false })); m.scale.setScalar(s); return m; };

// Det gamla trädet, krokigt och mossigt, med en lång gren ut mot vattnet
function trad(g, T) {
  W.setSeed(497); const [u, v] = TRAD, y = W.botten(u, v), o = new THREE.Group(), l = [], lov = [], grenar = [
    [[0, -.25, 0, .5], [.12, 1.1, 0, .36], [-.05, 2.2, .1, .28], [.35, 3.3, .05, .2], [.2, 4.3, -.05, .12], [-.35, 5, .1, .05]],
    [[.05, 2.1, .1, .17], [1.0, 2.85, .5, .1], [2.0, 2.95, 1.2, .055], [2.55, 2.7, 1.6, .025]], [[-.05, 2.5, 0, .15], [-1.05, 3.2, .25, .09], [-1.9, 3.1, .6, .04]], [[.3, 3.2, 0, .13], [1.3, 4.0, -.1, .08], [2.2, 4.3, .3, .035]], [[.1, 3.9, 0, .08], [-.8, 4.5, .1, .04]], [[1.0, 2.85, .5, .06], [1.3, 3.5, .5, .03]],
    ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + .2, c = Math.cos(a), s = Math.sin(a); return [[c * .15, .4, s * .15, .17], [c * .55, .1, s * .55, .12], [c * 1.05, -.12, s * 1.05, .05]]; })];
  for (const p of grenar) l.push(...gren(p, [0x2c261f, 0x6e6250]));
  for (let i = 0; i < 16; i++) { const a = rnd() * TAU, h = rnd() * 1.7; l.push([S(8, 6), 0x2f4a2c, 0x6c9450, at(Math.cos(a) * (.44 - h * .1), h, Math.sin(a) * (.44 - h * .1), .16 + rnd() * .1, .14, .16 + rnd() * .1)]); }
  for (const [x, h, z, r] of [[-.35, 5.1, .1, .75], [.45, 4.75, -.2, .7], [-1.1, 4.5, .1, .6], [1.35, 4.4, -.2, .62], [2.25, 4.45, .3, .5], [-1.9, 3.3, .55, .52], [-1.2, 3.55, .2, .5], [1.35, 3.65, .5, .42], [2.5, 2.95, 1.55, .34], [1.9, 3.15, 1.1, .36], [.3, 3.9, .25, .5]]) for (let k = 0; k < 3; k++) { const q = r * (.62 + rnd() * .3); lov.push([warp(new THREE.IcosahedronGeometry(q, 2), .3, 3), 0x12303a, 0x4f8c86, at(x + (rnd() - .5) * r * 1.1, h + (rnd() - .4) * r * .5, z + (rnd() - .5) * r * 1.1, 1, .62, 1)]); }
  o.add(mesh(build(l), M.solid), mesh(build(lov), M.solid)); o.position.set(u, y, v); g.add(o); T.trad = o;
  for (const [x, h, z, n, s] of [[1.35, 2.8, .72, .5, .9], [-1.5, 3.0, .45, .6, 1], [1.75, 4.05, .1, .7, .85], [-.75, 4.35, .15, .9, .8], [2.45, 2.62, 1.55, .35, .7], [.55, 2.55, .32, .8, .75]]) hang(o, x, h, z, n, s, T); // Alvas glasstjärnor
}
function hang(o, x, h, z, n, s, T, tidigt) { // en stjärna i ett snöre. tidigt: tänds när man går förbi, de andra när källan vaknar
  const p = new THREE.Group(), tr = new THREE.Mesh(Cy(.006, .006, n, 4), new THREE.MeshBasicMaterial({ color: 0x8a744c })), m = glasstjarna(s), q = glow(0xffc86a, 1.5 * s, 0); tr.position.y = -n / 2; m.position.y = -n - .1 * s; q.position.set(0, -n - .1 * s, .08); p.add(tr, m, q); p.position.set(x, h, z); o.add(p); T.glas.push({ p, m, q, k: 0, pa: 0, s: 1.5 * s, tidigt, f: rnd() * 6, u: o.position.x + x, v: o.position.z + z });
}
function kappar(g, T) { // krokiga käppar med en stjärna i, som Alva har satt längs stigen
  W.setSeed(499); [4.5, 9.5, 14.5, 19.5, 24].forEach((s, i) => { const [a, b, r] = vid(s), e = i % 2 ? 1 : -1, u = a + Math.cos(r) * 1.75 * e, v = b - Math.sin(r) * 1.75 * e, o = new THREE.Group(), x = -e * (.35 + rnd() * .15); o.add(mesh(build(gren([[0, -.2, 0, .06], [x * -.25, .9, 0, .05], [x * -.1, 1.55, 0, .038], [x, 1.95, .05, .02]])), M.solid)); o.position.set(u, W.botten(u, v), v); g.add(o); hang(o, x, 1.94, .05, .3, 1, T, 1); });
}
// ---------- Källan ----------
function vatten() {
  return G.stillaVatten([K.r * 2 + 1.6, K.r * 2 + 1.6, 40, 40], [K.u, K.v], K.y - .1, (u, v) => K.y - .1 - W.botten(u, v), `uniform float uV; uniform vec2 uC; uniform vec3 uS[3],uR[8];
      void main(){ if(d<0.) discard; float a=texture2D(uNoise,w*.13+uT*vec2(.011,.008)).g, b=texture2D(uNoise,w.yx*.21-uT*vec2(.009,.013)).g, r=length(w-uC)/${K.r.toFixed(1)};
      vec3 c=mix(vec3(.030,.060,.066),vec3(.006,.014,.026),smoothstep(0.,.9,d)); c+=vec3(.030,.052,.050)*exp(-r*r*6.)*(.6+.4*sin(uT*.9))*(1.-uV);
      float n=pow(clamp(1.-abs(a-b)*3.4,0.,1.),5.), q=r+(a-.5)*.3; vec3 l=mix(vec3(.50,.42,.20),vec3(.07,.34,.33),smoothstep(0.,.55,q)); l=mix(l,vec3(.02,.13,.28),smoothstep(.45,1.05,q)); c=mix(c,l*(.62+.95*n)+vec3(.03,.05,.045)*sin(r*11.-uT*1.5)*(1.-r),clamp(uV*1.5-r*.5,0.,1.));
      for(int i=0;i<3;i++){ vec2 p=w-uS[i].xy; float e=length(p), m=.5+.5*cos(5.*(atan(p.x,p.y)+sin(uT*.3+float(i))*.2)); c+=vec3(1.,.82,.42)*uS[i].z*(smoothstep(.30,.0,e*(1.7-.9*m))*1.3+exp(-e*3.2)*.4); }
      for(int i=0;i<8;i++){ float t=uR[i].z; if(t<2.4){ float e=length(w-uR[i].xy); c+=mix(vec3(.22,.46,.62),vec3(.45,.48,.30),uV)*(smoothstep(.10,.0,abs(e-.12-t*.9))+.5*smoothstep(.08,.0,abs(e-.02-t*.55)))*pow(1.-t/2.4,1.6)*.8; } }
      c=mix(c,mix(vec3(.10,.17,.20),vec3(.22,.46,.44),uV),smoothstep(.12,.01,d+(a-.5)*.08)*.6);
      gl_FragColor=vec4(mix(c,fogC,smoothstep(fogR.x,fogR.y,vD)*(1.-uV*.7)),mix(.75,.98,smoothstep(0.,.5,d))*smoothstep(0.,.05,d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, { uV: { value: 0 }, uC: { value: new THREE.Vector2(K.u, K.v) }, uS: { value: MAL.map(([u, v]) => V(u, v, 0)) }, uR: { value: Array.from({ length: 8 }, () => V(0, 0, 9)) } });
}
function kanten(g) { // mossiga stenar runt vattnet, lägre där man står och tittar, och en med Alvas stjärna
  W.setSeed(501); const l = []; for (let i = 0; i < 19; i++) { const a = i / 19 * TAU + rnd() * .1, fram = smooth(.35, .95, Math.sin(a)), s = lerp(.36, .2, fram) * (.8 + rnd() * .5), r = K.r + .22 + s * .3, u = K.u + Math.cos(a) * r, v = K.v + Math.sin(a) * r, y = W.botten(u, v); l.push([sten(1, .5, 2), 0x3e3f42, 0x9aa09c, at(u, y + s * .2, v, s * 1.15, s * lerp(.85, .5, fram), s, 0, rnd() * TAU)]); if (rnd() < .7) l.push([S(10, 7), 0x2f4a2c, 0x6c9450, at(u + (rnd() - .5) * s, y + s * lerp(.72, .5, fram), v + (rnd() - .5) * s * .6, s * .7, s * .25, s * .6)]); }
  g.add(mesh(build(l), M.solid)); const m = new THREE.Mesh(geo.alvstjarna, M.prop), v = K.v - K.r - .55; m.position.set(K.u + .5, W.botten(K.u + .5, v) - .1, v); m.scale.setScalar(1.75); m.castShadow = true; g.add(m);
}
function staffli(g) { // Alva har suttit här och ritat källan
  const u = 38, v = -139.6, y = W.botten(u, v), p = (x, h, z) => V(u + x, y + h, v + z), l = []; for (const [a, b] of [[p(-.34, 0, .12), p(-.1, 1.4, -.05)], [p(.34, 0, .12), p(.1, 1.4, -.05)], [p(0, 0, -.5), p(0, 1.35, -.08)]]) l.push([Cy(.02, .028, a.distanceTo(b), 7), ...TRA, mellan(a, b)]);
  const a = -.2; l.push([B(.72, .05, .09), ...TRA, at(u, y + .62, v + .08)], [B(.62, .5, .03), ...VED, at(u, y + .92, v + .03, 1, 1, 1, a)], [B(.52, .4, .012), 0xe4d2a4, 0xfbf0cf, at(u, y + .92, v + .052, 1, 1, 1, a)], [Cy(.13, .13, .008, 22), 0x3c78d0, 0x3c78d0, at(u, y + .87, v + .068, 1, 1, .62, 1.5708 + a)], [stjarna(.055, .024, { depth: .008 }), 0xe0a020, 0xf0c040, at(u + .11, y + 1.03, v + .038, 1, 1, 1, a)], ...[-.06, .07].map(x => [B(.012, .1, .006), 0x3a5a3a, 0x3a5a3a, at(u + x * 3, y + .98, v + .045, 1, 1, 1, a)]));
  g.add(mesh(build(l), M.solid));
}
// en fallen stjärna. Samma geometri på alla ställen, och på bilden i uppdraget
const stjGeo = build([[stjarna(.27, .115, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .035, bevelSegments: 2 }), 0xe89a18, 0xffe27a, at(0, 0, -.035)]]);
export const stjBild = () => mesh(stjGeo, M.prop);
function fallna(g, T) {
  const ljus = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xc8b894, fog: false }), gropar = new THREE.Group(); g.add(gropar);
  T.st = STJ.map(({ u, v, h }, i) => { const o = new THREE.Group(), m = new THREE.Mesh(stjGeo, ljus), q = glow(0xffb43a, 2.1, .5), q2 = glow(0xfff0c0, .7, .5); o.add(m, q, q2); q.material.depthTest = false; q.position.z = q2.position.z = .12; o.position.set(u, W.botten(u, v) + h, v); m.rotation.set(-.15, .1, [.5, -.35, .2][i]); g.add(o); return { o, m, q, q2, h: o.position.clone() }; });
  W.setSeed(503); { const { u, v } = STJ[0], y = W.botten(u, v), l = []; for (let i = 0; i < 9; i++) { const a = i * .7, r = i ? .3 + rnd() * .2 : 0; l.push([warp(new THREE.IcosahedronGeometry(1, 3), .12, 2), 0x6f9a4c, 0xc4e88a, at(u + Math.cos(a) * r, y + .03, v + Math.sin(a) * r * .8 - .1, .36, i ? .18 : .22, .32)]); } T.mossa = mesh(build(l), M.solid); T.grop = mesh(build([[S(14, 8), 0x2c2016, 0x5a4630, at(u, y, v, .42, .1, .36)], ...Array.from({ length: 9 }, (_, i) => [sten(.13, .4, 1), i % 2 ? 0x6f9a4c : 0x5a4630, i % 2 ? 0xc4e88a : 0x9a7e5c, at(u + Math.cos(i * .7) * .55, y + .05, v + Math.sin(i * .7) * .45)])]), M.solid); gropar.add(T.mossa, T.grop); }
  { const { u, v } = STJ[1], y = W.botten(u, v), a = .55, L = 1.9, r = .34, sida = (x, w, skal = BARK) => { const c = new THREE.CylinderGeometry(r, r * 1.05, w, 18, 4, true); return [[warp(c, .07, 3), ...skal, at(x, r * .8, 0, 1, 1, 1, 0, 0, 1.5708)], ...[-1, 1].map(e => [new THREE.RingGeometry(r * .62, r * 1.02, 20), ...VED, at(x + e * (w / 2 - .01), r * .8, 0, 1, 1, 1, 0, e * 1.5708)]), ...[-1, 1].map(e => [new THREE.CircleGeometry(r * .66, 18), 0x120c08, 0x1c120c, at(x + e * (w / 2 - .03), r * .8, 0, 1, 1, 1, 0, e * 1.5708)]), ...[0, 1, 2].map(i => [S(9, 6), 0x2f4a2c, 0x6c9450, at(x + (i - 1) * w * .3, r * 1.66, (rnd() - .5) * .2, w * .17, .09, .2)])]; }, mk = l => { const m = mesh(build(l), M.solid); m.position.set(u, y, v); m.rotation.y = a; gropar.add(m); return m; };
    T.stock = mk([...sida(0, L), [B(.26, .1, .03), 0x120c08, 0x1c120c, at(.02, r * .95, r * .98)]]); T.stock2 = mk([...sida(-.72, .78), ...sida(.74, .74), ...Array.from({ length: 12 }, () => [new THREE.BoxGeometry(.12, .02, .06), ...VED, at((rnd() - .5) * .7, .03, (rnd() - .5) * .8, 1, 1, 1, 0, rnd() * 3)])]); T.st[1].h.set(u, y + .42, v + .36); }
}
function vaxt(g, granar) { // granar tätt runt gläntan, låga framför stigen
  W.setSeed(505); const [L, add] = G.plantor('fir', 'fern', 'rock', 'bush', 'pebble'), alla = [...granar], D = W.dKast, nara = (u, v, r) => [...STJ.map(s => [s.u, s.v]), TRAD, ALVP, [38, -139.6], W.KALLV].some(q => Math.hypot(q[0] - u, q[1] - v) < r);
  for (let i = 0; i < 9000 && L.fir.length < 260; i++) { const u = lerp(7, 53, rnd()), v = lerp(-172, -112, rnd()), d = D(u, v); if (d < 1.9 || d > 24 || W.dSvart(u, v) < 2.1 || W.dKarr(u, v) < 1 || nara(u, v, 1.7)) continue; const h = framfor(u, v, W.dMork) * .105 - .1; if (h < .22 || Math.hypot(u - K.u, v - K.v) < 9 && v > K.v + 3 && h < .5) continue; if (alla.some(q => Math.hypot(q[0] - u, q[1] - v) < (h < .6 ? 1.3 : d < 7 ? 1.8 : 2.7))) continue; alla.push([u, v]); add('fir', u, v, Math.min(h, 1.15 + rnd() * .65, .5 + d * .3)); }
  for (let i = 0; i < 1300; i++) { const u = lerp(16, 46, rnd()), v = lerp(-156, -114, rnd()), d = D(u, v), r = rnd(); if (d < .35 || d > 6 || W.dSvart(u, v) < .8 || nara(u, v, 1.1)) continue; r < .62 ? add('fern', u, v, .75 + rnd() * .6) : r < .8 ? framfor(u, v, D) > 2 && add('bush', u, v, .45 + rnd() * .5) : r < .9 ? framfor(u, v, D) > 1 && add('rock', u, v, .25 + rnd() * .5) : add('pebble', u, v, .1 + rnd() * .2); }
  G.vaxter(g, L, MORK);
}
function platser() { // blommorna: två och två längs stigen och i en krans runt källan
  W.setSeed(507); const l = [], lagg = (u, v, s, del) => { const d = W.dKast(u, v), q = W.dKalla(u, v); if (q > .75 && d > (del ? -1.6 : .1) && d < 2.2 && W.dSvart(u, v) > .6 && !l.some(p => Math.hypot(p.u - u, p.v - v) < .6) && ![...STJ.map(s => [s.u, s.v]), ALVP, W.KALLV, TRAD, [38, -139.6]].some(p => Math.hypot(p[0] - u, p[1] - v) < 1)) l.push({ u, v, s, del, f: rnd() * 3 | 0, a: rnd() * TAU, y: W.botten(u, v), k: 0 }); };
  for (let s = 3.5; s < LANGD - 7; s += .8) { const [u, v, a] = vid(s + rnd() * .3); for (const e of [-1, 1]) { const o = e * (1.75 + rnd() * .8); if (rnd() < .72) lagg(u + Math.cos(a) * o, v - Math.sin(a) * o, .8 + rnd() * .5, 0); } }
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, r = K.r + 1 + rnd() * 2.9; if (Math.sin(a) > .5 && r < K.r + 2.6) continue; lagg(K.u + Math.cos(a) * r, K.v + Math.sin(a) * r, .85 + rnd() * .6, 1); } return l;
}
export function kalla(mark, granar) {
  const g = new THREE.Group(), T = { g, glas: [], rn: 0 }; g.add(mark(4, 54, -176, -140, 64, 42)); kanten(g); staffli(g); trad(g, T); kappar(g, T); fallna(g, T); vaxt(g, granar); T.blom = platser(); T.rita = rabatt(g, T.blom);
  T.vatten = vatten(); g.add(T.vatten); T.U = T.vatten.material.uniforms; T.ring = (u, v) => T.U.uR.value[T.rn = (T.rn + 1) % 8].set(u, v, 0);
  // ljuset ur källan: ett stort blågrönt sken, ett varmt i mitten och några strimmor som står rakt upp
  T.sken = [[0x2ad0c8, 11, .22], [0xffc860, 4.6, .15], [0xffe8b0, 2, .08]].map(([c, s, a], i) => { const q = glow(c, s, 0); q.position.set(K.u, K.y + .5 + i * .2, K.v + .3); q.s = s; q.o = a; g.add(q); return q; });
  T.stral = [-1.2, -.5, .1, .7, 1.3].map((x, i) => { const q = glow(i % 2 ? 0xffe09a : 0x7ff0e0, 1, 0); q.scale.set(1.1 + i % 3 * .35, 7 + i % 2 * 2, 1); q.position.set(K.u + x, K.y + 2.6, K.v - .2 + (i % 2) * .4); q.f = i * 1.9; g.add(q); return q; });
  { const o = new THREE.Group(), m = new THREE.Mesh(stjGeo, T.st[0].m.material), q = glow(0xffb43a, 2.3, .6); q.position.z = .1; o.add(m, q); o.visible = false; g.add(o); T.kast = o; } // stjärnan som är i luften
  g.visible = false; T.fall = { t: -6, q: glow(0xfff2c0, .9, 0), h: glow(0xffc860, 2.2, 0) }; g.add(T.fall.q, T.fall.h); return T;
}
// o: vak hur vaken källan är (0-1), tagna stjärnor, lagda stjärnor, oppen(blomma), nara(u, v) om en stjärna längs stigen ska tändas, skak hur mycket trädet skakar. Ger plasket när en ny stjärna har fallit
export function levaKalla(T, dt, t, o) {
  T.g.visible = true; const v = o.vak; levaBlom(T.blom, T.rita, dt, t, o.oppen); for (const r of T.U.uR.value) r.z = Math.min(9, r.z + dt); T.U.uV.value = v; T.U.uS.value.forEach((s, i) => { s.z += ((o.lagda > i ? 1 - .45 * v : 0) - s.z) * Math.min(1, dt * 2); });
  T.sken.forEach((q, i) => { q.visible = v > .01; q.material.opacity = q.o * v * (.9 + .1 * Math.sin(t * 1.3 + i * 2)); q.scale.setScalar(q.s * (.6 + .4 * v) * (1 + .04 * Math.sin(t * 1.7 + i))); }); T.stral.forEach(q => { q.visible = v > .01; q.material.opacity = v * (.06 + .04 * Math.sin(t * .8 + q.f)); });
  for (const s of T.glas) { s.pa ||= +(s.tidigt ? v > .5 || o.nara(s.u, s.v) : v > .35); if (!o.vak && !s.tidigt) s.pa = 0; if (o.slackt) s.pa = 0; s.k += (s.pa - s.k) * Math.min(1, dt * 2.2); s.p.rotation.z = Math.sin(t * 1.1 + s.f) * .07 + (s.tidigt ? 0 : o.skak * Math.sin(t * 24 + s.f) * .3); s.m.rotation.y = Math.sin(t * .7 + s.f) * .6; s.m.material.color.copy(guld.slackt).lerp(guld.tant, s.k); s.q.visible = s.k > .01; s.q.material.opacity = s.k * (.5 + .1 * Math.sin(t * 2 + s.f)); }
  T.st.forEach((s, i) => { s.o.visible = !o.tagna.includes(i) && o.flyger !== i; const p = 1 + .1 * Math.sin(t * 2.4 + i * 2); s.q.material.opacity = (i ? .5 : .34) * p; s.q2.material.opacity = .45 * p; s.o.position.copy(s.h); if (i === 2) { s.o.position.x += o.skak * Math.sin(t * 24) * .06; s.m.rotation.z = .2 + o.skak * Math.sin(t * 24) * .3; } });
  T.trad.rotation.z = o.skak * Math.sin(t * 24) * .018; T.mossa.visible = !o.tagna.includes(0) && o.flyger !== 0; T.grop.visible = !T.mossa.visible; T.stock.visible = !o.tagna.includes(1) && o.flyger !== 1; T.stock2.visible = !T.stock.visible;
  // ibland faller en stjärna, och nu hamnar den rätt
  const F = T.fall; let plums = null; F.t += dt * (v > .9 ? 1 : 0); if (F.t > 0) { const k = F.t / .95, m = F.m ||= [K.u + (Math.random() - .5) * 2, K.v + (Math.random() - .5) * 1.6]; if (k >= 1) { plums = m; T.ring(...m); F.m = null; F.t = -7 - Math.random() * 8; } else { const e = k * k * .4 + k * .6; F.q.position.set(m[0] + (1 - e) * 5, K.y + (1 - e) * 12, m[1] - (1 - e) * 3); F.h.position.copy(F.q.position); } } F.q.visible = F.h.visible = F.t > 0; F.q.material.opacity = .95; F.h.material.opacity = .6; return plums;
}
