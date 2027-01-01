// Svarta skogen bortom den sista gläntan. Här lyser ingenting av sig självt: blommorna sover tills Skimmer går förbi med lysande horn.
// Ligger i stadens grupp, så x = u och z = v. Stigen och måtten finns i world.js (SVST, SVG).
import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
import { lagBana, bana, framfor } from './skog.js';
const { build, at, S, Cy, B, warp, sten } = G.verktyg, { rnd, lerp, smooth, clamp } = W, { M, glow, geo } = G, TAU = 6.2832;
const BAN = lagBana(W.SVST); export const LANGD = BAN.at(-1)[2], vid = s => bana(s, BAN), langs = (u, v) => BAN.reduce((m, p) => { const d = Math.hypot(p[0] - u, p[1] - v); return d < m[0] ? [d, p[2]] : m; }, [99, 0])[1]; export const HALVA = langs(...W.SVST[W.SVM]); // så långt är det till blomstergläntan // meter längs stigen, och tvärtom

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
  W.setSeed(463); const l = [], lagg = (u, v, s) => { const d = W.dSvart(u, v); if (d > .12 && d < 2.2 && W.dKarr(u, v) > .4 && W.dSkog(u, v) > .9 && !l.some(q => Math.hypot(q.u - u, q.v - v) < .62)) l.push({ u, v, s, del: 1, f: rnd() * 3 | 0, a: rnd() * TAU, y: W.botten(u, v), k: 0 }); };
  const langsmed = (a0, b0, tat) => { for (let s = a0; s < b0; s += .75) { const [u, v, a] = vid(s + rnd() * .3); for (const e of [-1, 1]) { const o = e * (1.85 + rnd() * .9); if (rnd() < tat) lagg(u + Math.cos(a) * o, v - Math.sin(a) * o, .8 + rnd() * .55); } } }; langsmed(5, HALVA - 2, .82);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = W.SVG[2] + .3 + rnd() * .9; lagg(W.SVG[0] + Math.cos(a) * r, W.SVG[1] + Math.sin(a) * r, .9 + rnd() * .6); } const n = l.length; langsmed(HALVA + 4, LANGD - 3, .6); l.forEach((b, i) => { if (i >= n) b.del = 2; }); return l; // del 2: bort till Alvas lykta
}
// ---------- Alvas lägerplats: lyktan på sin krokiga käpp, en stock att sitta på, kåsan och stubben med teckningen ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z), TRA = [0x4a3322, 0x8a6442], BARK = [0x3c2a1c, 0x7a5a3c], JARN = [0x22242a, 0x565c66], VED = [0xa87c4c, 0xecca94];
const kapp = (p, q, r, c = TRA) => { const d = q.clone().sub(p), n = d.length(); return [warp(Cy(r * .85, r, n, 8, 2), .1, 2), ...c, o => { o.position.copy(p).lerp(q, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }]; };
// lyktan med käppen, origo vid foten. h: var glaset sitter
function lyktan() { const h = [-.5, 1.42, .04], l = [kapp(V(0, -.2, 0), V(.05, 1, 0), .065), kapp(V(.05, .96, 0), V(-.08, 1.66, .01), .055), kapp(V(-.08, 1.62, .01), V(h[0] - .08, 1.86, .04), .038), [new THREE.TorusGeometry(.05, .01, 5, 12), ...JARN, at(h[0], h[1] + .35, h[2])], [Cy(.045, .17, .14, 8), ...JARN, at(h[0], h[1] + .23, h[2])], [Cy(.14, .12, .05, 8), ...JARN, at(h[0], h[1] - .18, h[2])], ...[0, 1, 2, 3].map(i => [Cy(.011, .011, .36, 4), ...JARN, at(h[0] + Math.cos(i * 1.571 + .6) * .125, h[1], h[2] + Math.sin(i * 1.571 + .6) * .125)])]; return { l, h }; }
const glas = () => new THREE.Mesh(Cy(.115, .09, .3, 8), new THREE.MeshBasicMaterial({ color: 0xffc46c, fog: false }));
export function lyktBild() { const g = new THREE.Group(), { l, h } = lyktan(), m = glas(), s = new THREE.Mesh(geo.alvstjarna, M.prop); g.add(new THREE.Mesh(build(l), M.solid)); m.position.set(...h); s.position.set(.03, .78, .1); s.scale.setScalar(.3); g.add(m, s); return g; }
function lager(g) {
  const [u, v] = W.LYKTP, y = W.botten(u, v), { l, h } = lyktan(), o = new THREE.Group(), T = {}, m = glas(), stj = new THREE.Mesh(geo.alvstjarna, M.prop); o.add(new THREE.Mesh(build(l), M.solid)); m.position.set(...h); stj.position.set(.03, .78, .09); stj.scale.setScalar(.22); o.add(m, stj); o.position.set(u, y, v); g.add(o); T.l = [u + h[0], y + h[1], v + h[2]];
  const a = [], mk = (x, z) => W.botten(u + x, v + z), P = (x, dy, z) => [u + x, mk(x, z) + dy, v + z];
  { const [x, dy, z] = P(1.75, .2, .5); a.push([warp(Cy(.21, .24, 1.7, 12, 5), .1, 3), ...BARK, at(x, dy, z, 1, 1, 1, 1.5708, 0, .5)], ...[-1, 1].map(e => [Cy(.2, .2, .03, 14), ...VED, at(x - Math.sin(.5) * .86 * e, dy, z + Math.cos(.5) * .86 * e, 1, 1, 1, 1.5708, 0, .5)])); a.push([warp(new THREE.BoxGeometry(.5, .07, .62, 6, 2, 6), .05, 4), 0x7a2c34, 0xd07a6a, at(x + .1, dy + .25, z - .2, 1, 1, 1, 0, -.5, 0)], [warp(new THREE.BoxGeometry(.5, .05, .1, 6, 2, 2), .05, 4), 0xd8c090, 0xf4e6c0, at(x + .02, dy + .285, z - .06, 1, 1, 1, 0, -.5, 0)]); } // stocken med en filt
  { const [x, dy, z] = P(-1.6, .2, .4); a.push([warp(Cy(.3, .38, .46, 12, 3), .12, 3), ...BARK, at(x, dy, z)], [Cy(.285, .285, .02, 18), ...VED, at(x, dy + .235, z)], [Cy(.2, .2, .022, 18), 0x946a3e, 0xd8b078, at(x, dy + .237, z)]); // stubben
    a.push([new THREE.BoxGeometry(.3, .008, .24), 0xe4d2a4, 0xfbf0cf, at(x - .02, dy + .253, z + .02, 1, 1, 1, 0, .35, 0)], ...[[-.1, -.02, 0x2a2e5a], [-.01, .04, 0xb8342c], [.08, .01, 0x2f78d8]].map(([p, q, c]) => [B(.05, .004, .09), c, c, at(x - .02 + p, dy + .26, z + .02 + q, 1, 1, 1, 0, .35, 0)]), ...[[0xc8442c, .7], [0x3c78d0, 1.9]].map(([c, r], i) => [Cy(.011, .011, .12, 6), c, c, at(x + .19, dy + .262, z - .04 + i * .09, 1, 1, 1, 1.5708, 0, r)])); // teckningen och två kritor
    const [kx, ky, kz] = P(-.62, .0, 1.05); a.push([sten(1, .7, 2), 0x57544c, 0xa8a296, at(kx, ky + .05, kz, .26, .15, .24)], [Cy(.085, .06, .1, 12), 0x6a4a2a, 0xc89a5c, at(kx, ky + .235, kz)], [Cy(.07, .07, .012, 12), 0x3a2050, 0x5c3878, at(kx, ky + .284, kz)], [new THREE.TorusGeometry(.035, .011, 5, 10), 0x6a4a2a, 0xc89a5c, at(kx + .1, ky + .24, kz)]); T.kasa = [kx, ky + .3, kz]; }
  g.add(new THREE.Mesh(build(a), M.solid)); T.q = glow(0xff9c38, 4.4, .42); T.q.position.set(T.l[0], T.l[1], T.l[2] + .15); T.q2 = glow(0xffe0a0, 1.3, .5); T.q2.position.copy(T.q.position); g.add(T.q, T.q2); return T;
}
// ---------- Den svarta tjärnen: så stilla att stjärnorna ligger i vattnet, och Alvas flotte ----------
function tjarn() {
  const { u, v, a, b, y } = W.KARR, p = new THREE.PlaneGeometry(a * 2 + 2, b * 2 + 2, 32, 48), A = p.attributes.position, d = []; p.rotateX(-Math.PI / 2); p.translate(u, 0, v); for (let i = 0; i < A.count; i++) d.push(y - W.botten(A.getX(i), A.getZ(i))); p.setAttribute('dj', new THREE.Float32BufferAttribute(d, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: G.U.uT, uNoise: G.U.uNoise, fogC: G.WU.fogC, fogR: G.WU.fogR, uS: { value: new THREE.Vector3() }, uG: { value: new THREE.Vector3() }, uR: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, 9)) } },
    vertexShader: 'attribute float dj; varying float d,vD; varying vec2 w; void main(){ d=dj; w=position.xz; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying float d,vD; varying vec2 w; uniform sampler2D uNoise; uniform float uT; uniform vec3 fogC,uS,uG,uR[6]; uniform vec2 fogR; float ha(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85); }
      void main(){ if(d<0.) discard; float a=texture2D(uNoise,w*.10+uT*vec2(.007,.005)).g, b=texture2D(uNoise,w.yx*.17-uT*vec2(.006,.009)).g; vec2 p=w+(vec2(a,b)-.5)*.5;
      vec3 c=mix(vec3(.022,.046,.058),vec3(.004,.010,.022),smoothstep(0.,.9,d)); c+=vec3(.004,.010,.020)*smoothstep(.35,.85,a*.5+b*.5);
      for(int i=0;i<2;i++){ vec2 g=(w+(vec2(a,b)-.5)*.07)*(i==0?1.15:2.3)+float(i)*7.3, k=floor(g); float h=ha(k), h2=ha(k+3.7); vec2 f=fract(g)-.5-(vec2(h2,ha(k+9.1))-.5)*.6; float l=length(f); c+=mix(vec3(.5,.7,1.),vec3(1.,.9,.65),step(.9,h2))*(smoothstep(i==0?.055:.075,.01,l)*1.1+smoothstep(.34,.0,l)*.10)*step(i==0?.5:.74,h)*(.55+.45*sin(uT*(.7+h2)+h*40.))*smoothstep(.15,.5,d)*(i==0?1.:.5); }
      vec2 q=p-uS.xy; float bry=.45+1.1*smoothstep(.46,.66,b*.6+a*.4); c+=vec3(.08,.27,.5)*uS.z*(exp(-q.x*q.x*1.7-max(q.y,0.)*.42-max(-q.y,0.)*2.)*bry+.16*exp(-dot(q,q)*.07));
      q=p-uG.xy; c+=vec3(.85,.40,.08)*uG.z*exp(-q.x*q.x*5.-max(q.y,0.)*.55-max(-q.y,0.)*3.)*bry;
      for(int i=0;i<6;i++){ float t=uR[i].z; if(t<2.4){ float r=length(w-uR[i].xy); c+=vec3(.22,.46,.62)*(smoothstep(.10,.0,abs(r-.12-t*.8))+.5*smoothstep(.08,.0,abs(r-.02-t*.5)))*pow(1.-t/2.4,1.6)*.7; } }
      c=mix(c,vec3(.10,.17,.20),smoothstep(.10,.01,d+(a-.5)*.08)*.6);
      gl_FragColor=vec4(mix(c,fogC,smoothstep(fogR.x,fogR.y,vD)),mix(.7,.98,smoothstep(0.,.5,d))*smoothstep(0.,.05,d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const q = new THREE.Mesh(p, m); q.position.y = y; return q;
}
// flotten: fören åt +z, origo i vattenytan. SITS: var pojken och Tuss sitter
export const SITS2 = { jag: [0, .52, -.28], tuss: [.3, .16, .72] };
export function flotte() {
  const g = new THREE.Group(), l = [], rep = [0x8a744c, 0xd8c08c]; W.setSeed(483);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * .255, n = 2.5 + rnd() * .25, z = (rnd() - .5) * .14, r = .125 + rnd() * .02; l.push([warp(Cy(r, r, n, 12, 6), .05, 3), ...i % 3 === 1 ? [0x54402c, 0x9c7c54] : BARK, at(x, .03, z, 1, 1, 1, 1.5708)], ...[-1, 1].map(e => [Cy(r * .88, r * .88, .02, 14), ...VED, at(x, .03, z + e * (n / 2 + .002), 1, 1, 1, 1.5708)])); }
  for (const z of [-.95, .98]) { l.push([warp(Cy(.055, .06, 1.9, 9, 4), .03, 4), ...TRA, at(0, .19, z, 1, 1, 1, 0, 0, 1.5708)]); for (let i = 0; i < 7; i++) l.push([new THREE.TorusGeometry(.088, .018, 6, 12), ...rep, at((i - 3) * .255, .16, z, 1, 1, 1, 0, 1.5708 + (i % 2 ? .35 : -.35))]); }
  l.push([B(.58, .34, .4), 0x5a4028, 0xa88050, at(0, .34, -.3)], ...[-.1, .03, .14].map(y => [B(.6, .012, .42), 0x38281a, 0x38281a, at(0, .34 + y, -.3)]), [warp(new THREE.BoxGeometry(.62, .05, .44, 6, 2, 6), .03, 4), 0x24505a, 0x6aa8a0, at(0, .535, -.3)], [B(.62, .052, .07), 0xd8c090, 0xf4e6c0, at(0, .537, -.17)]);
  for (let i = 0; i < 3; i++) l.push([new THREE.TorusGeometry(.13 - i * .012, .022, 6, 18), ...rep, at(-.52, .19 + i * .035, .62, 1, 1, 1, 1.5708, 0, i)]);
  l.push(kapp(V(-.68, .05, -1.02), V(-.66, 1.5, -1.05), .035), kapp(V(-.66, 1.42, -1.05), V(-.42, 1.5, -1.02), .018)); g.add(new THREE.Mesh(build(l), M.solid)); const s = new THREE.Mesh(geo.alvstjarna, M.prop), b = new THREE.Mesh(new THREE.OctahedronGeometry(.075, 0), new THREE.MeshBasicMaterial({ color: 0xc8fff0, fog: false })); s.scale.setScalar(.36); s.position.set(-.66, 1.62, -1.02); b.position.set(-.42, 1.33, -1.01); b.scale.y = 1.35; const q = glow(0x5cf0d0, 1.9, .5); q.position.copy(b.position); g.add(s, b, q); g.q = q; g.b = b; g.rotation.order = 'YXZ'; return g;
}
// Alvas kritteckning av pojken, Tuss och Skimmer: konturer och snedstreck på gammalt papper, gjord av bilderna av dem själva
export async function teckning(bilder) {
  const I = await Promise.all(bilder.map(([src]) => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }))), N = 384, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, ut = mk(), g = ut.getContext('2d');
  g.fillStyle = '#ecdcb0'; g.fillRect(0, 0, N, N); W.setSeed(471); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < .5 ? '#d8c08c22' : '#fff6dc30'; g.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 14, 1 + rnd() * 2); } g.strokeStyle = '#6c8a4a'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = 70 + rnd() * 250, y = 296 + rnd() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + rnd() * 9, y - 6 - rnd() * 8); g.stroke(); }
  bilder.forEach(([, x, y, s, spegl], n) => { if (!I[n]) return; const c = mk(), q = c.getContext('2d', { willReadFrequently: true }); q.save(); if (spegl) { q.translate(x + s, y); q.scale(-1, 1); q.drawImage(I[n], 0, 0, s, s); } else q.drawImage(I[n], x, y, s, s); q.restore(); const d = q.getImageData(0, 0, N, N), e = d.data, L = new Float32Array(N * N), ny = q.createImageData(N, N), o = ny.data; for (let i = 0; i < N * N; i++) L[i] = e[i * 4 + 3] / 255 * (.25 + (e[i * 4] * .3 + e[i * 4 + 1] * .6 + e[i * 4 + 2] * .1) / 255);
    for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const k = j * N + i, a = e[k * 4 + 3] / 255, K = Math.min(1, Math.max(0, Math.hypot(L[k + 1] - L[k - 1] + L[k + 2] - L[k - 2], L[k + N] - L[k - N] + L[k + 2 * N] - L[k - 2 * N]) * 1.5 - .16)), streck = (i + j * 1.3 + Math.sin(i * .11) * 2) % 6 < 3.9 ? .82 : .38, f = a * streck * (1 - K * .5); const p = k * 4; for (let m = 0; m < 3; m++) o[p + m] = (Math.min(235, e[p + m] * 1.12 + 14) * f + [58, 42, 40][m] * K) / Math.max(.001, f + K); o[p + 3] = Math.min(255, (f + K) * 245); } q.putImageData(ny, 0, 0); g.drawImage(c, 0, 0); });
  g.save(); g.translate(192, 62); g.fillStyle = '#e8a82c'; g.strokeStyle = '#7a4a1c'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 23, a = i * .628 - 1.571; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.restore(); return ut.toDataURL();
}
export function svart(mark, granar) {
  const g = new THREE.Group(), T = { g }; g.add(mark(4, 54, -140, -140 + 56 * 78 / 98, 64, 56)); T.lager = lager(g); T.karr = tjarn(); T.F = flotte(); T.rep = new THREE.Mesh(build([[Cy(.02, .02, 1, 6), 0x8a744c, 0xd8c08c]]), M.solid); T.rep.visible = false; T.R = T.karr.material.uniforms; T.rn = 0; g.add(T.karr, T.F, T.rep);
  T.ring = (u, v) => T.R.uR.value[T.rn = (T.rn + 1) % 6].set(u, v, 0); // en ring på vattnet
  { // granarna, tätt intill. De som står framför stigen är små
    W.setSeed(461); const L = { fir: [], fern: [], rock: [], bush: [] }, alla = granar.map(o => [o.x, o.z]), D = W.dSvart, add = (k, u, v, s) => L[k].push({ x: u, y: W.botten(u, v), z: v, a: rnd() * TAU, s, c: rnd() });
    for (let i = 0; i < 8600 && L.fir.length < 320; i++) { const u = lerp(-34, 46, rnd()), v = lerp(-144, -98, rnd()), d = D(u, v); if (d < 2.1 || d > 17 || W.dKarr(u, v) < 1 || W.dSkog(u, v) < 2) continue; const h = framfor(u, v, D) * .105 - .1; if (h < .22 || [W.SVG, W.ALVG].some(q => Math.hypot(u - q[0], v - q[1]) < 6 && v > q[1]) || Math.hypot(u - W.LYKTP[0], v - W.LYKTP[1]) < 2.3) continue; if (alla.some(q => Math.hypot(q[0] - u, q[1] - v) < (h < .6 ? 1.3 : d < 7 ? 1.9 : 2.8))) continue; alla.push([u, v]); add('fir', u, v, Math.min(h, 1.15 + rnd() * .65, .45 + d * .3)); }
    for (let i = 0; i < 1100; i++) { const u = lerp(-32, 36, rnd()), v = lerp(-134, -102, rnd()), d = D(u, v), r = rnd(); if (d < .9 || d > 7 || W.dKarr(u, v) < .3 || W.dSkog(u, v) < 1) continue; r < .6 ? add('fern', u, v, .8 + rnd() * .6) : r < .82 ? framfor(u, v, D) > 2 && add('bush', u, v, .5 + rnd() * .5) : framfor(u, v, D) > 1 && add('rock', u, v, .3 + rnd() * .5); }
    const I = G.instance; const vass = [], U = W.KARR; for (let i = 0; i < 260; i++) { const a = rnd() * TAU, r = 1 + (rnd() - .35) * .16, u = U.u + Math.cos(a) * U.a * r, v = U.v + Math.sin(a) * U.b * r, d = W.dKarr(u, v); if (d > -.45 && d < .5 && D(u, v) > .7 && Math.sin(a * 4 + 1) > -.2 && v < U.v + 5) vass.push({ x: u, y: W.botten(u, v) - .05, z: v, a: rnd() * TAU, s: .55 + rnd() * .45, c: rnd() }); }
    const nackros = []; for (let i = 0; i < 40; i++) { const u = U.u + (rnd() - .5) * 7, v = U.v + (rnd() - .5) * 14; if (W.dKarr(u, v) < -.6 && D(u, v) > .5 && Math.abs((u - W.FLOT.A[0]) * -W.FLOT.d[1] + (v - W.FLOT.A[1]) * W.FLOT.d[0]) > 2.9) nackros.push({ x: u, y: U.y + .015, z: v, a: rnd() * TAU, s: .2 + rnd() * .22, c: rnd() }); }
    g.add(I(geo.reed, M.reed, vass, { ns: 1 }), I(geo.lily, M.prop, nackros, { ns: 1 })); g.add(I(geo.firT, M.trunk, L.fir, { vy: .15 }), I(geo.firL, M.fir, L.fir, { vy: .15, tint: [.3, .48, .3] }), I(geo.rock, M.rock, L.rock, { sink: .12, tilt: .5 }), I(geo.bush, M.bush, L.bush, { tint: [.3, .45, .35] }), I(geo.fern, M.fern, L.fern, { ns: 1 })); }
  const B = T.blom = platser(), o = new THREE.Object3D(), inst = (ge, m, n) => { const q = new THREE.InstancedMesh(ge, m, n); q.frustumCulled = false; g.add(q); return q; };
  const stj = inst(stjalk(), M.solid, B.length), kn = inst(knopp(), M.solid, B.length), ljus = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x9aa6b4, side: THREE.DoubleSide, fog: false }), ut = FARG.map((f, i) => inst(blomma(...f), ljus, B.length)); ut.forEach(q => q.count = 0);
  B.forEach((b, i) => { o.position.set(b.u, b.y - .02, b.v); o.rotation.set(0, b.a, 0); o.scale.setScalar(b.s); o.updateMatrix(); stj.setMatrixAt(i, o.matrix); b.i = i; b.l = langs(b.u, b.v); b.q = glow(SKEN[b.f], 1, 0); b.q.position.set(b.u, b.y + .5 * b.s, b.v + .1); b.q.visible = false; g.add(b.q); });
  T.rita = () => { const n = [0, 0, 0]; for (const b of B) { const k = b.k, e = k * k * (3 - 2 * k), y = b.y - .02; o.rotation.set(0, b.a, 0); o.position.set(b.u, y, b.v); o.scale.setScalar(b.s * (1 - e) || .0001); if (e > 0) o.position.y += STJ * b.s * e; o.updateMatrix(); kn.setMatrixAt(b.i, o.matrix);
    if (e > .02) { const ov = 1 + .22 * Math.sin(k * Math.PI); o.position.set(b.u, y + STJ * b.s, b.v); o.rotation.set(.34, b.a * .2, .1 * Math.sin(b.a), 'XYZ'); o.scale.set(b.s * 1.15 * e * ov, b.s * 1.15 * lerp(1.25, 1, e) * e, b.s * 1.15 * e * ov); o.updateMatrix(); ut[b.f].setMatrixAt(n[b.f]++, o.matrix); } } ut.forEach((q, i) => { q.count = n[i]; q.instanceMatrix.needsUpdate = true; }); kn.instanceMatrix.needsUpdate = true; }; T.rita();
  // det blå skimret långt borta, innan man har kommit på vem som lyser
  T.hint = glow(0x2a78ff, 4.6, 0); T.hint.material.depthTest = false; T.hint2 = glow(0xa8dcff, 1.5, 0); g.add(T.hint, T.hint2); T.h = { k: 0, u: 0, v: 0 };
  // det gula ljuset: först bara en prick mellan granarna långt borta. T.gar: ljuset som går vidare
  T.gul = glow(0xff7410, 1, 0); T.gul2 = glow(0xffb848, .4, 0); T.gar = glow(0xff7410, 1.7, 0); T.gar2 = glow(0xffb848, .55, 0); for (const q of [T.gul, T.gul2, T.gar, T.gar2]) { q.material.depthTest = false; q.visible = false; g.add(q); } T.G = { k: 0, u: 0, v: 0, y: 0, s: 1 }; T.A = { k: 0, u: 0, v: 0, y: 0 }; return T;
}
// o: oppna blommornas nummer som ska vara utslagna (Set)
export function levaSvart(T, dt, t, o) {
  let ny = false; for (const b of T.blom) { const m = o.oppna.has(b.i) ? 1 : 0; if (b.k !== m) { b.k = clamp(b.k + (m ? dt * 1.5 : -dt * 3)); ny = true; } b.q.visible = b.k > .01; if (b.q.visible) { b.q.scale.setScalar(2.3 * b.s * (1 + .07 * Math.sin(t * 1.4 + b.i))); b.q.material.opacity = b.k * (.24 + .05 * Math.sin(t * 1.1 + b.i * 2.3)); } } if (ny) T.rita();
  for (const r of T.R.uR.value) r.z = Math.min(9, r.z + dt); { const q = T.F.q; q.material.opacity = .45 + .08 * Math.sin(t * 1.7); T.F.b.rotation.y = t * .5; }
  const X = T.lager, fl = 1 + .05 * Math.sin(t * 9) * Math.sin(t * 3.7) + .04 * Math.sin(t * 2.1); X.q.scale.setScalar(4.4 * fl); X.q2.scale.setScalar(1.3 * fl); X.q.material.opacity = .4 * fl;
  for (const [s, a, b] of [[T.G, T.gul, T.gul2], [T.A, T.gar, T.gar2]]) { a.visible = b.visible = s.k > .01; if (!a.visible) continue; a.position.set(s.u, s.y, s.v); b.position.copy(a.position); if (s.s) { a.scale.setScalar(1.7 * s.s); b.scale.setScalar(.55 * s.s); } a.material.opacity = s.k * .75; b.material.opacity = s.k * .95; }
  const h = T.h; for (const [q, a] of [[T.hint, .85], [T.hint2, .8]]) { q.visible = h.k > .01; if (q.visible) { q.position.set(h.u, W.botten(h.u, h.v) + 1.6 + .12 * Math.sin(t * 5), h.v); q.material.opacity = h.k * a * (.85 + .15 * Math.sin(t * 3.3)); } }
}
