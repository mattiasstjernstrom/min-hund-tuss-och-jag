// Världen: höjdkarta, sjöar, bäckar, stigar, placering av träd och saker, samt vägsökning.
export const SIZE = 220, HALF = SIZE / 2, SEG = 320, CELL = SIZE / SEG, N = SEG + 1;

let seed = 7;
export const setSeed = s => { seed = s; };
export const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return s / n; };

// ---------- Platser ----------
export const CAMP = { fire: [0, 0], hammock: [-6, -.5], cabin: [5.5, -7], stump: [3.6, 1.6] };
// Stora lyktan på Trollkullen och korpens gamla träd
export const TORN = { x: -73, z: -62, r: 4.5 }, BO = { x: 61, z: -67, r: 2.6 }, HAX = { x: -68, z: 46.6, r: 4.6 }, KOJA = { x: 46, z: 54, r: 3.6 }, RINGEN = { x: -62, z: -8 }; // HAX: häxans plats där bäcken börjar, ovanför vattenfallet
// id: platsens namn i manus.js och i sparfilen
export const LAKES = [
  { x: 6, z: -36, r: 14, y: 1.0, id: 'spegeltjarnen' },
  { x: 68, z: 14, r: 23, y: .2, id: 'storsjon' },
  { x: -14, z: 62, r: 16, y: .8, id: 'nackrosgolen' },
];
export const PLACES = [
  { x: HAX.x, z: HAX.z, r: 9, id: 'kallan' },
  { x: 0, z: 0, r: 13, id: 'glantan' },
  { ...RINGEN, r: 14, id: 'stenringen' },
  { x: 40, z: 52, r: 22, id: 'bjorkdungen' },
  { x: -70, z: -66, r: 24, id: 'trollkullen' },
  { x: 62, z: -70, r: 24, id: 'korpdungen' },
  ...LAKES.map(l => ({ x: l.x, z: l.z, r: l.r + 7, id: l.id })),
];
const HILLS = [[-72, -66, 11, 24], [-72, 48, 8, 20], [64, -72, 10, 23], [20, 32, 3.5, 11], [-34, -28, 4.5, 13], [38, -28, 4, 12]];
const catmull = (p, n = 9) => {
  const o = []; for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); }
  } o.push(p[p.length - 1]); return o;
};
export const STREAMS = [
  [[-70, -58], [-56, -50], [-46, -54], [-34, -46], [-22, -48], [-10, -40], [0, -37]],
  [[14, -32], [20, -22], [24, -12], [34, -6], [40, 4], [52, 8], [60, 12]],
  [[-70, 42], [-56, 40], [-46, 46], [-36, 48], [-28, 57], [-18, 61]],
].map(p => ({ p: catmull(p) }));
export const PATHS = [
  [[0, 2], [-3, -10], [2, -18], [-6, -26]],
  [[2, 2], [12, 6], [22, 2], [34, 10], [44, 22], [42, 40], [38, 52]],
  [[-2, 2], [-14, 6], [-28, 2], [-44, -6], [-60, -8]],
  [[0, 3], [-2, 16], [-8, 30], [-12, 43]],
  [[22, 2], [36, -18], [48, -40], [58, -62]],
].map(p => catmull(p));

function base(x, z) {
  let h = 1.9 + Math.pow(fbm(x * .02 + 40, z * .02 + 11, 4), 1.7) * 13;
  for (const [a, b, H, s] of HILLS) h += H * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * s * s));
  h = lerp(3, h, smooth(11, 30, Math.hypot(x, z)));
  h = lerp(8.2, h, smooth(9, 18, Math.hypot(x - RINGEN.x, z - RINGEN.z)));
  h += (fbm(x * .16, z * .16, 2) - .5) * .5;
  return h + smooth(94, 110, Math.max(Math.abs(x), Math.abs(z))) * 13;
}
// bäckarnas vattenyta rinner alltid nedåt
STREAMS.forEach((s, i) => {
  const end = [1.0, .2, .8][i]; let w = i === 1 ? 1.0 : 99;
  s.y = s.p.map(([x, z]) => w = Math.max(end, Math.min(w, base(x, z) - .35)));
  for (let k = 0; k < 6; k++) s.y = s.y.map((v, j, a) => j && j < a.length - 1 ? (a[j - 1] + v * 2 + a[j + 1]) / 4 : v);
  s.y[s.y.length - 1] = end;
});
function near(pts, x, z, ys) {
  let b = 1e9, y = 0; for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
    if (d < b) { b = d; if (ys) y = lerp(ys[i], ys[i + 1], t); }
  } return [Math.sqrt(b), y];
}
const narmast = (x, z) => { let b = 99, y = 0; for (const s of STREAMS) { const [d, h] = near(s.p, x, z, s.y); if (d < b) { b = d; y = h; } } return [b, y]; }; // avståndet till närmaste bäck, och hur högt dess vatten ligger
const lakeD = (l, x, z) => { const a = Math.atan2(z - l.z, x - l.x); return Math.hypot(x - l.x, z - l.z) - l.r * (1 + .16 * Math.sin(a * 2 + l.x) + .09 * Math.sin(a * 3 + l.z)); }; // meter till sjöns strand, under noll i vattnet
const strand = (l, d, h) => d < 0 ? l.y - Math.min(2.4, -d * .3) + .02 : lerp(lerp(l.y, l.y + .3, smooth(0, 1.5, d)), h, smooth(1, 13, d)), fara = (by, best) => lerp(by - .42, by + .22, smooth(.5, 2.1, best)); // marken runt en sjö, och i en bäck
export const H = new Float32Array(N * N), dWater = new Float32Array(N * N), dPath = new Float32Array(N * N), wLevel = new Float32Array(N * N).fill(-99);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * CELL - HALF, z = j * CELL - HALF, k = j * N + i;
  let h = base(x, z), dw = 99, lvl = -99;
  const [best, by] = narmast(x, z);
  if (best < 11) {
    h = lerp(by + .22, h, smooth(1.6, 11, best));
    if (best < 2.1) { h = Math.min(h, fara(by, best)); if (best < 1.6) lvl = by; }
    dw = best - 1.5;
  }
  for (const l of LAKES) {
    const d = lakeD(l, x, z); if (d >= 13) continue;
    if (best >= 2.1 || d < 0) h = strand(l, d, h);
    dw = Math.min(dw, d); if (d < .5) lvl = l.y;
  }
  let dp = 99; for (const p of PATHS) dp = Math.min(dp, near(p, x, z)[0]);
  if (dp < 3 && dw > 2) h -= .1 * (1 - smooth(.6, 2.4, dp));
  H[k] = h; dWater[k] = dw; dPath[k] = dp; wLevel[k] = lvl;
}
const samp = (A, x, z) => {
  const u = clamp((x + HALF) / CELL, 0, SEG - .001), v = clamp((z + HALF) / CELL, 0, SEG - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i;
  return lerp(lerp(A[k], A[k + 1], f), lerp(A[k + N], A[k + N + 1], f), g);
};
// ---------- Staden bakom bergen: en egen plats långt österut i samma värld ----------
// Allt i staden mäts i u (längs marknadsgatan, åt höger på skärmen) och v (mot kameran)
export const STAD = { x: 400, z: 0 }, iStad = x => x > 200, Q2 = Math.SQRT1_2;
export const till = (u, v) => [STAD.x + (u + v) * Q2, (v - u) * Q2], fran = (x, z) => [(x - STAD.x - z) * Q2, (x - STAD.x + z) * Q2];
export const TRAPPA = [21, -18]; // stentrapporna ner i kanalen
// allt man kan gå på: [u0, u1, v0, v1, smal]. Nya gator läggs bara till här. smal: en gång som får sticka in i ytorna den binder ihop
const YTOR = [[-27, 27, -4.7, 7], [4, 7.4, -21, -4.7, 1], [-13, 7.4, -27.5, -17.5], [-27, 27, 8.3, 14.4], ...TRAPPA.map(u => [u - 1.5, u + 1.5, 6.2, 9.4, 1])]; // gatan, gränden, bakgården, kanalen, trapporna
// Uppför kanalen: en krökt fåra i dalen utanför staden, upp till bävrarnas damm. s går från 0 vid staden till 1 vid dammen
const FP = [[-22, 11.35], [-31, 11.4], [-38, 11.7], [-45, 10.6], [-51, 7.4], [-55.5, 2.4], [-58.6, -3.6], [-60.4, -10], [-61, -16]];
// en mjuk linje genom punkterna i P, med n punkter på varje bit
export const mjuk = (P, n) => { const l = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const g = j => P[clamp(i + j, 0, P.length - 1)]; l.push([0, 1].map(q => cr(g(-1)[q], g(0)[q], g(1)[q], g(2)[q], k / n))); } l.push(P.at(-1).slice(0, 2)); return l; };
export const FARA = mjuk(FP, 6);
export const FB = 2.6, PLAN = [-61, -16, 4.6], DAMM = { u: -61, v: -21.7, y: .5, b: 6.8 }, TJARN = { u: -61.5, v: -32, a: 13.5, b: 11 };
// Förbi dammen: stigen uppför backen, med staden nedanför till höger, över bäcken och fram till den mörka skogen. [u, v, höjd]
export const STIG = [[-56.9, -15.5, -.85], [-55.5, -15.8, .05], [-53.8, -16.2, .3], [-51, -17.6, .7], [-48.4, -20.6, 1.4], [-46.6, -24.6, 2.15], [-45.8, -29, 2.55], [-45.6, -34, 2.6], [-46, -39, 2.6], [-47.4, -43.3, 2.6], [-50.6, -48.3, 2.7], [-53.6, -52.6, 2.9], [-56.6, -57.4, 3.1], [-58.4, -63, 3.2], [-59, -69, 3.2]];
export const NAVB = [[-51.7, -19.9, .9], [-47.95, -38.2, .85], [-50.1, -51.1, .95], [-55.4, -60.3, 1.05]], SVB = [[-45.9, -21.9], [-44.9, -37.6], [-53.4, -50.6], [-58.6, -58.6], [-57, -62.6], [-59.9, -65.2], [-57.8, -67.6]]; // björkar med näver [u, v, storlek] och lyktsvampar
// Mörka skogen bortom brynet: stigen [u, v, höjd], gläntorna [u, v, radie], de stora lyssvamparna som är skogens lyktor, svampen som hjorten åt av,
// ringen av svampar (den med en tugga är nummer BITEN), platsen där hjorten väntar, den sista gläntan och svamparna man kan plocka
export const SKST = [[-59, -69, 3.2], [-59.3, -74.4, 3.25], [-57, -79.8, 3.35], [-52.4, -84, 3.5], [-47.2, -88, 3.6], [-44.4, -93, 3.7], [-45.2, -98.2, 3.75], [-42.6, -102.8, 3.8], [-38, -106, 3.8]];
export const SKG = [[-59.3, -74.2, 2.9], [-47.2, -88.2, 3], [-38, -106, 4], [-56.9, -79.6, 2.5]], SVAMP = [-56.2, -79.5], RING = [0, 1, 2, 3, 4, 5].map(i => [-47.2 + Math.cos(i * 1.0472 + .3) * 1.65, -88.3 + Math.sin(i * 1.0472 + .3) * 1.5]), BITEN = 4, VANTE = [-49.9, -86], SLUTG = [-38.4, -106.8];
export const SKL = [[-61.6, -71.4], [-62.1, -75.6], [-55.3, -76.9], [-58.3, -82.4], [-52.6, -81.2], [-49.6, -91.1], [-43.6, -87], [-41.6, -94], [-48, -97.4], [-42.4, -99.2], [-45, -104.6], [-41.9, -108.4], [-33.9, -104.2], [-36.4, -110.2]], SKB = [[-60.5, -72], [-54.6, -82.9], [-45, -89.9], [-44.2, -96.8], [-36, -104.4]];
// Svarta skogen bortom den sista gläntan, där inget lyser: stigen [u, v, höjd], hur många bitar man vågar gå innan Skimmer är med (SVN), var blomstergläntan ligger (SVM, SVG) och Alvas lägerplats längst bort med lyktan
// [u, v, radie]
export const SVST = [[-38, -106, 3.8], [-33.2, -106.6, 3.8], [-28.4, -107.8, 3.75], [-24, -111, 3.7], [-21.6, -115.6, 3.7], [-17.4, -119, 3.75], [-11.8, -119.8, 3.8], [-6.6, -122, 3.9], [-3.4, -126.6, 4], [2.6, -127.6, 4.05], [8, -124.8, 4.1], [13.5, -123.3, 4.1], [19, -121.9, 4], [24.4, -119.2, 3.95], [28.2, -115.8, 3.9]], SVN = 4, SVM = 8, SVG = [-3.2, -127.2, 3.3], ALVG = [28.4, -115.6, 3], LYKTP = [28.9, -117.7];
// Bortom lyktan: stigen dit Alva går med sitt ljus [u, v, höjd], Stjärnkällan med sin vattenyta, hur stor gläntan runt den är, och var man står när man tittar ner i vattnet
export const KAST = [[28.2, -115.8, 3.9], [31.9, -117.3, 3.9], [33.3, -120.9, 3.95], [30.9, -124.6, 4], [26.7, -127.3, 4.1], [24.7, -131.6, 4.2], [26.7, -135.7, 4.3], [30.4, -138.4, 4.35]], KALLA = { u: 33.4, v: -143.4, r: 2.6, y: 4.24, glanta: 5.7 }, KALLV = [33.2, -139.5];
export const SB = 1.75, TERR = [-44.7, -31.6, 2.9], BACK = [[-37.5, -53.5, 2.5], [-41.5, -51, 2.25], [-45.5, -48.2, 1.95], [-49, -45.8, 1.6], [-53, -43.1, 1], [-57, -40.4, .55]]; // stigens halva bredd, platsen med utsikten, och bäcken med sin vattenyta
export const SNAR = [-54.3, -16], FALLT = { a: [-47.72, -43.8], b: [-51.05, -49], tr: [-45.95, -44.55], r: 1.2 }, broY = k => 2.76 + .3 * Math.sin(clamp(k) * Math.PI); // snåret som spärrar, bron från a till b, och björken den byggs av
const SPY = STIG.map(p => p[2]), BKY = BACK.map(p => p[2]); export const dStig = (u, v) => near(STIG, u, v)[0], dBack = (u, v) => near(BACK, u, v), murU = v => -42.7 - 1.7 * smooth(-27, -20, v) - .9 * smooth(-38, -43, v);
// hur långt man kommer: 0 snåret ligger i vägen, 1 fram till bäcken, 2 till brynet, 3 in i mörka skogen. SEG: [u, v, u, v, radie]
const kedja = (l, r) => l.slice(1).map((p, i) => [l[i][0], l[i][1], p[0], p[1], r]), rund = ([u, v, r]) => [u, v, u, v - .01, r]; // en stig av punkter och en rund glänta, som sträckor
const utanfor = (l, u, v) => { let m = 99; for (const [a, b, c, d, r] of l) { const x = c - a, y = d - b, k = clamp(((u - a) * x + (v - b) * y) / (x * x + y * y)); m = Math.min(m, Math.hypot(u - a - x * k, v - b - y * k) - r); } return m; }; // meter utanför närmaste sträcka, under noll inne på den
const BP = 9, ST = kedja(STIG, SB); ST[BP][4] = 1.2; const SEGL = [[], [...ST.slice(0, BP), rund(TERR)], [...ST, rund(TERR)]]; // BP: biten där bron ligger, lite smalare
const SKS = [...kedja(SKST, 1.6), ...SKG.map(rund)], SKY = SKST.map(p => p[2]); SEGL.push([...SEGL[2], ...SKS]); // 3: in i skogen
// den svarta tjärnen som delar stigen. dKarr: meter till stranden, under noll i vattnet
export const KARR = { u: 13.4, v: -122.9, a: 3.9, b: 7.6, y: 3.84 }, dKarr = (u, v) => { const x = (u - KARR.u) / KARR.a, y = (v - KARR.v) / KARR.b, r = Math.hypot(x, y), a = Math.atan2(y, x); return (r - 1 - .05 * Math.sin(a * 3 + 1) - .035 * Math.sin(a * 5)) * KARR.a; };
// flotten: a och b är stränderna där man kliver på, A och B var flotten ligger vid dem, d riktningen från a till b
export const FLOT = (() => { const p = SVST[10], q = SVST[12], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], vid = s => [p[0] + d[0] * s, p[1] + d[1] * s]; let i = 0, j = L; while (dKarr(...vid(i)) > 0) i += .02; while (dKarr(...vid(j)) > 0) j -= .02; return { d, a: vid(i - 1.35), b: vid(j + 1.35), A: vid(i + 1.2), B: vid(j - 1.2), L: j - i - 2.4 }; })();
const SVS = [...kedja(SVST, 1.6), ...[SVG, ALVG].map(rund)], SVY = SVST.map(p => p[2]); SEGL.push([...SEGL[3], ...SVS.slice(0, SVN)], [...SEGL[3], ...SVS.slice(0, SVM), SVS.at(-2)], [...SEGL[3], ...SVS.slice(0, SVM + 2), SVS.at(-2), [SVST[10][0], SVST[10][1], ...FLOT.a, 1.6], [...FLOT.b, SVST[12][0], SVST[12][1], 1.6], ...SVS.slice(12, 14), SVS.at(-1)]); // 4: in i mörkret, 5: till blommorna, 6: till Alvas lykta
export const dSvart = (u, v) => utanfor(SVS, u, v), dSkog = (u, v) => utanfor(SKS, u, v);
// 7: bort till Stjärnkällan, där man går runt vattnet. dKalla: meter till källans kant, under noll i vattnet
const KAS = kedja(KAST, 1.6), KAY = KAST.map(p => p[2]), runt = Array.from({ length: 13 }, (_, i) => [KALLA.u + Math.cos(i / 6 * Math.PI) * 4.4, KALLA.v + Math.sin(i / 6 * Math.PI) * 4.4]); SEGL.push([...SEGL[6], ...KAS, ...kedja(runt, KALLA.glanta - 4.4)]);
export const dKast = (u, v) => Math.min(utanfor(KAS, u, v), Math.hypot(u - KALLA.u, v - KALLA.v) - KALLA.glanta), dMork = (u, v) => Math.min(dSvart(u, v), dKast(u, v));
export const dKalla = (u, v) => { const x = u - KALLA.u, y = v - KALLA.v, a = Math.atan2(y, x); return Math.hypot(x, y) - KALLA.r * (1 + .05 * Math.sin(a * 3 + 2) + .03 * Math.sin(a * 5)); };
let bergN = 0; const dSeg = (u, v) => Math.max(utanfor(SEGL[bergN], u, v), .5 - Math.hypot(u - FALLT.tr[0], v - FALLT.tr[1]), v < -19 && v > -46 ? u - murU(v) + .15 : -99); // aldrig över muren mot staden
const paStock = (u, v) => { const [a, b] = FALLT.a, x = FALLT.b[0] - a, y = FALLT.b[1] - b, k = ((u - a) * x + (v - b) * y) / (x * x + y * y); return k > 0 && k < 1 && Math.hypot(u - a - x * k, v - b - y * k) < FALLT.r + .2 ? k : 0; };
// Alvas stjärnor längs vägen: [u, v] där stjärnan sitter, höjd över marken, och var man ställer sig
export const STJ = [{ u: -33.6, v: 7.86, h: 1.15, vid: [-33.6, 9.5] }, { u: -47.6, v: 7.75, h: .95, vid: [-47.2, 9.2], lov: 1 }, { u: -60.35, v: -1.1, h: .62, vid: [-59.5, -.2] }, { u: -57.3, v: -17.6, h: 1.75, vid: [-57.9, -16.6] }];
export const DSTEN = [[-47.6, 7.1, .85], [-40.6, 13.6, .5], [-53.2, 7.2, .45], [-57.6, -8.4, .5], [-62.6, -10.6, .45], [-57.3, -17.9, .14], [-60.9, -1.9, .5], [-61.9, -2.5, .5], [-62.9, -3.1, .5]], BAVER = [[-63.9, -18.2], [-59.2, -18.5]]; // stenar och stockar, och var bävrarna sitter
// trånga hål där det glittrar av lyspulver, dit bara Sill vågar sig: var hon ställer sig, öppningen, och längst in
export const HAL = [{ fram: [-30.6, 9.3], mun: [-30.6, 7.9], in: [-30.6, 6.2] }, { fram: [-55.7, -1.2], mun: [-54.6, -2.2], in: [-53.2, -4.1] }, { fram: [1.5, -18.2], mun: [1.9, -17.2], in: [2.2, -16.35], mur: 1.23 }]; // två hål i dalen, och bakom muren på bakgården
let upp = true; // vägen upp öppnas när man vet vart man ska
export const uppe = () => upp, dFara = (u, v) => near(FARA, u, v)[0], dUt = (u, v) => Math.min(dFara(u, v) - FB, Math.hypot(u - PLAN[0], v - PLAN[1]) - PLAN[2]), dTjarn = (u, v) => (Math.hypot((u - TJARN.u) / TJARN.a, (v - TJARN.v) / TJARN.b) - 1) * TJARN.b;
const FS = FARA.map((_, i) => i / (FARA.length - 1));
// Bryggan: spärrad av lådor tills Toves stånd är lagat, sedan går man ut på den från gatan. BRO: [u0, u1, v1]
export const BRO = [-15.1, -12.9, 11.3], LADOR = [[[-14.52, 7, .47], [-13.46, 7.02, .44]], [[-11.75, 6.68, .42], [-10.95, 6.72, .38]]]; let bro = false;
export const broFri = () => bro, paBro = (u, v, m = 0) => u > BRO[0] - m && u < BRO[1] + m && v > 7 && v < BRO[2] + m;
export const inne = (u, v, m = 0) => bro && v > 6.2 && paBro(u, Math.max(v, 7.01), m) ? v < 7 - m || (u > BRO[0] + m && u < BRO[1] - m && v < BRO[2] - m) : (upp && (u < -20 || v < -100) && (dUt(u, v) < -m || (bergN && v < -12 && dSeg(u, v) < -m))) || YTOR.some(([a, b, c, d, s]) => u > a + m && u < b - m && v > c + (s ? 0 : m) && v < d - (s ? -1 : m));
// stadens inredning i [u, v]
export const LYKTOR = [[25, -4.3], [18, 6.5], [15.4, -4.3], [9, 6.5], [3.4, -4.3], [-1, 6.5], [-6.2, -4.3], [-9.5, 6.5], [-13, -4.3]].sort((a, b) => b[0] - a[0]), SLACKTA = [[7, -9.5], [4.4, -15.5], [-2, -18], [-20.5, 6.4]];
export const BANK = [4.75, .9, .745, .667]; // bänken vid eldkorgen: u, v och vart den är vänd
export const SIDA = [1.95, -2.95]; // försäljaren står bredvid sitt stånd
export const STAND = [['bim', 20.2], ['alma', 11.6], ['lovisa', -1.4], ['gosta', -10]], TOVE = [-22, -3.35], EKA = [-9.4, -23.6], KORG = [6.2, 2.2], BRUNN = [-5.5, 4.4], VAGN = [13.5, 5.2], FRANS = [1.6, 4.6], LEK = [-12.2, 4.1], TORK = [-6.4, -22.6], GANG = [-14.78, -5.2], SITT = [-19.05, 7.62]; // SITT: översta trappsteget, där Toves pappa sätter sig.
// GANG: den smala gången mellan två hus, dit bara Sill kommer. TORK: ställningen med torkad fisk. LEK: där Pim leker med katten
export const BRATE = [[24, 6, 't', 1], [23.2, 6.3, 't', .9], [8.2, -4.1, 'l', .7, 0], [6.8, -7.2, 'l', .6, 0], [6.9, -13, 't', 1], [6.8, -13.8, 'l', .65, 0], [4.6, -11, 's'], [6.6, -26.6, 'l', .9, 0], [6.5, -26.6, 'l', .6, .9], [5.4, -26.8, 't', 1], [-12.3, -18.3, 'l', .8, 0], [-11.4, -18.2, 't', 1], [-12.2, -26.6, 't', .9], [-24.6, 6.2, 'l', .8, 0], [-25.5, 5.9, 't', 1], [-16, -4.1, 's'], [-15.5, 6.4, 's'], [18.2, -4.2, 's'], [13.6, -4.2, 't', .8]];
export const plats = (x, z) => { const [u, v] = fran(x, z); return u > 62 ? 'grottan' : Math.hypot(u - KALLA.u, v - KALLA.v) < 7 ? 'stjarnkallan' : v < -98 && dMork(u, v) < 3 && dSkog(u, v) > -.4 ? 'svarta' : u < -29 && v < -70.5 && dSkog(u, v) < 3 ? 'morka' : u < -29 && v < -50 && dStig(u, v) < 4 ? 'brynet' : u < -29 && v < -21 && dStig(u, v) < 4 ? 'ovanfor' : u < -29 && v < -12 ? 'dammen' : u < -29 ? 'uppstroms' : bro && paBro(u, v) ? 'bryggan' : v > 7.5 ? 'kanalen' : v < -17 ? 'garden' : v < -5.2 ? 'granden' : u < -17 ? 'hornet' : 'gatan'; };
export const inom = (x, z) => iStad(x) ? inne(...fran(x, z), .3) : Math.abs(x) < 98 && Math.abs(z) < 98;
// den torra ån söder om muren, och de flata stenarna man går över på
export const STENAR = [[14, 8.7], [14.5, 9.8], [13.8, 10.9], [14.4, 12], [13.9, 13.1], [14.3, 14.2]];
const dalen = (u, v) => {
  const [d, s] = near(FARA, u, v, FS), e = Math.min(d - FB, Math.hypot(u - PLAN[0], v - clamp(v, -22.6, PLAN[1])) - PLAN[2]), t = dTjarn(u, v), land = lerp(-.15, 1.3, smooth(8, -10, v)) + 3.4 * smooth(4, 24, Math.min(e, t + 3)) * (.25 + noise(u * .09 + 40, v * .09 + 40)) + (noise(u * .45, v * .45) - .5) * .3;
  return Math.min(lerp(lerp(-2.05, -1, s), land, smooth(.1, 3.3, e)), t < 5 ? lerp(-1.3, land, smooth(-4.5, 1.8, t)) : 99);
};
export const botten = (u, v) => { if (u > -28) return v < -62 ? lerp(0, skogsmark(u, v), smooth(-62, -72, v)) : stadsbotten(u, v); const k = v < 7.7 ? smooth(-35.5, -41, u) : smooth(-28, -36, u), h = k < 1 ? lerp(stadsbotten(u, v), dalen(u, v), k) : dalen(u, v); const b = v < -12 && u > -75 ? backen(u, v, h) : h; return v < -62 ? lerp(b, skogsmark(u, v), smooth(-62, -72, v)) : b; };
const skogsmark = (u, v) => { const a = dSkog(u, v), b = v < -92 && u > -50 ? dSvart(u, v) : 99, c = u > 14 && v < -110 ? dKast(u, v) : 99; let y = b > 40 ? near(SKST, u, v, SKY)[1] : lerp(near(SKST, u, v, SKY)[1], near(SVST, u, v, SVY)[1], smooth(-3, 3, a - b)); if (c < b) y = lerp(y, near(KAST, u, v, KAY)[1], smooth(0, 3, b - c)); const h = y + (noise(u * .11 + 7, v * .11 + 3) * 2.6 - .5) * smooth(1, 9, Math.min(a, b, c)) + (noise(u * .5, v * .5) - .5) * .14, q = c < 1 ? dKalla(u, v) : 99; if (q < 3) return lerp(lerp(KALLA.y + .12, h, smooth(.6, 3, q)), KALLA.y - 1.5, smooth(.3, -1.7, q)); const k = u > 4 && u < 24 && v < -108 ? dKarr(u, v) : 99; return k > 4 ? h : lerp(lerp(KARR.y + .17, h, smooth(.9, 4, k)), KARR.y - 1.15, smooth(.55, -1.7, k)); };
// backen förbi dammen: stigen ligger som en hylla ovanför staden, och bäcken skär genom den
const backen = (u, v, h) => { const [d, y] = near(STIG, u, v, SPY), t = Math.min(d, Math.hypot(u - TERR[0], v - TERR[1]) - TERR[2] + SB); h = lerp(h, y, smooth(SB + 2.4, SB - .5, t) * smooth(-.4, 1.4, dTjarn(u, v))); const s = smooth(-17, -21, v) * smooth(-48, -43, v); if (s > 0) h = lerp(h, 0, s * smooth(-.15, .35, u - murU(v))); const [b, w] = near(BACK, u, v, BKY); return b < 2.6 ? Math.min(h, lerp(w - .38, Math.max(h, w), smooth(.55, 2.4, b))) : h; };
const stadsbotten = (u, v) => { if (v < 7.7) return 0; const b = lerp(-1.75 - .3 * smooth(8, 10.6, v), -.35, smooth(12.4, 16, v)); return v < 10.6 && TRAPPA.some(t => Math.abs(u - t) < 1.5) ? Math.max(b, (7.75 - v) * .76) : b; };
export const TORRT = [-50.4, 4.7]; // det torra trädet i dalen
export const BRYGGA = [-14, 8.7, 11], EKOR = [[-9.6, 10.6, 1.2, .3], [9, 9.95, 2.2, -.26]], PALAR = [[3, 9.6, 2.1], [5.2, 9.9, 1.8], [17, 10.2, 2]];
export const heightAt = (x, z) => { if (!iStad(x)) return samp(H, x, z); const [u, v] = fran(x, z); if (bro && paBro(u, v)) return 0; const h = botten(u, v), k = bergN > 1 && v < -43 && u < -45 ? paStock(u, v) : 0; return k ? lerp(h, broY(k), smooth(0, .05, k) * smooth(1, .95, k)) : h; };
export const waterDist = (x, z) => iStad(x) ? 99 : samp(dWater, x, z);
export const pathDist = (x, z) => iStad(x) ? 99 : samp(dPath, x, z);
// Vattnet som kommer tillbaka: flod är hur långt det har hunnit från dammen, räknat längs fåran
const FL = FARA.map(() => 0); for (let i = FARA.length - 2; i >= 0; i--) FL[i] = FL[i + 1] + Math.hypot(FARA[i][0] - FARA[i + 1][0], FARA[i][1] - FARA[i + 1][1]);
export const LANGD = FL[0], SLUT = LANGD + 80, vag = (u, v) => u > -22 ? LANGD + u + 22 : near(FARA, u, v, FL)[1], niva = (u, v) => (u > -22 ? -2.05 : lerp(-2.05, -1, near(FARA, u, v, FS)[1])) + .37;
let hojd = 0; export const hoj = h => { hojd = h; }, stigit = u => hojd * smooth(-36, -24, u); // vattnet stiger lite när ekan ska i
let flod = -99; export const svamma = f => { flod = f; };
// punkten l meter nedströms från dammen
export const langs = l => { if (l > LANGD) return [l - LANGD - 22, 11.35]; let i = FARA.length - 1; while (i > 0 && FL[i - 1] < l) i--; if (!i) return FARA[0]; const k = clamp((l - FL[i]) / (FL[i - 1] - FL[i])); return [lerp(FARA[i][0], FARA[i - 1][0], k), lerp(FARA[i][1], FARA[i - 1][1], k)]; };
const stadsvatten = (u, v) => { if (flod < 0 || (u > -36 ? v < 7.7 : dUt(u, v) > 2)) return -99; const k = flod - vag(u, v); return k < 0 ? -99 : niva(u, v) + stigit(u) - .34 * (1 - smooth(0, 14, k)); };
export const VATTENY = .5;
export const waterAt = (x, z) => iStad(x) ? stadsvatten(...fran(x, z)) : wLevel[clamp(Math.round((z + HALF) / CELL), 0, SEG) * N + clamp(Math.round((x + HALF) / CELL), 0, SEG)] ?? -99;
export const depthAt = (x, z) => Math.max(0, waterAt(x, z) - heightAt(x, z));
export const slopeAt = (x, z) => Math.hypot(heightAt(x + .7, z) - heightAt(x - .7, z), heightAt(x, z + .7) - heightAt(x, z - .7)) / 1.4;
export const forest = (x, z) => smooth(.44, .6, fbm(x * .035 + 3, z * .035 + 8, 3) + smooth(85, 108, Math.max(Math.abs(x), Math.abs(z))) * .3);
export const meadow = (x, z) => smooth(.42, .62, fbm(x * .07 + 90, z * .07 + 31, 3)) * (1 - forest(x, z) * .7);
const birchy = (x, z) => smooth(26, 14, Math.hypot(x - 40, z - 52)) + smooth(.6, .7, fbm(x * .05 + 60, z * .05 + 77, 2));

// ---------- Placering ----------
const solid = []; // {x,z,r}
export const props = { fir: [], birch: [], oak: [], rock: [], bush: [], fern: [], flower: [], pebble: [], post: [], stump: [], lily: [], reed: [], menhir: [] };
const clearCamp = (x, z, p = 0) => Math.hypot(x, z) < 11 + p || Math.hypot(x - CAMP.cabin[0], z - CAMP.cabin[1]) < 6 + p;
const free = (x, z, r) => { for (const s of solid) if (Math.hypot(s.x - x, s.z - z) < s.r + r) return false; return true; };
setSeed(20);
const T = (l, x, z, s, r) => { const o = { x, z, y: heightAt(x, z), s, a: rnd() * 6.283, c: rnd() }; props[l].push(o); if (r) solid.push({ x, z, r }); return o; };
// hängmattans två träd längs skärmens bredd
const HAM = [-1, 1].map(k => [CAMP.hammock[0] + k * 1.75, CAMP.hammock[1] - k * 1.75]);
HAM.forEach(([x, z]) => T('birch', x, z, 1.05, .3));
for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; T('menhir', RINGEN.x + Math.cos(a) * 6.5, RINGEN.z + Math.sin(a) * 6.5, .8 + rnd() * .5, .5); }
for (let i = 0; i < 7000; i++) {
  const x = (rnd() - .5) * 210, z = (rnd() - .5) * 210;
  if (clearCamp(x, z) || waterDist(x, z) < 1.8 || pathDist(x, z) < 2.6 || Math.hypot(x - RINGEN.x, z - RINGEN.z) < 10 || slopeAt(x, z) > 1.1) continue;
  const f = forest(x, z), b = birchy(x, z); if (rnd() > f * .5 + b * .3 + .03) continue;
  if (!free(x, z, lerp(4.2, 3.0, f))) continue;
  const q = rnd(); T(b > .4 && q < .85 ? 'birch' : q < .8 ? 'fir' : 'oak', x, z, .75 + rnd() * .5, .42);
}
for (let i = 0; i < 1100; i++) {
  const x = (rnd() - .5) * 206, z = (rnd() - .5) * 206, s = .35 + rnd() ** 3 * 2.1;
  if (clearCamp(x, z, 1) || pathDist(x, z) < 1.6 + s || !free(x, z, s + .5) || waterDist(x, z) < .6 || Math.hypot(x - RINGEN.x, z - RINGEN.z) < 9) continue;
  if (rnd() < .1 + slopeAt(x, z) * .5) T('rock', x, z, s, s * .85);
}
const strew = (l, n, ok, s0, s1) => { for (let i = 0; i < n; i++) { const x = (rnd() - .5) * 208, z = (rnd() - .5) * 208; if (clearCamp(x, z, -3) || waterDist(x, z) < .5 || pathDist(x, z) < 1.4 || !ok(x, z)) continue; T(l, x, z, s0 + rnd() * s1); } };
strew('bush', 900, (x, z) => rnd() < .35 && free(x, z, .7), .6, .7);
strew('fern', 2600, (x, z) => rnd() < .15 + forest(x, z) * .5, .6, .7);
strew('flower', 4200, (x, z) => rnd() < meadow(x, z) * .55 * (noise(x * .3, z * .3) > .5), .7, .6);
for (let i = 0; i < 1500; i++) { const x = (rnd() - .5) * 200, z = (rnd() - .5) * 200, p = pathDist(x, z), w = waterDist(x, z); if (p < 2.6 || (w > -1.5 && w < 1.6) || rnd() < .06) T('pebble', x, z, .06 + rnd() ** 2 * .22); }
PATHS.forEach(p => p.forEach(([x, z], i) => { if (i % 5 !== 2 || Math.hypot(x, z) < 9) return; const q = p[i + 1] || p[i - 1], dx = q[0] - x, dz = q[1] - z, l = Math.hypot(dx, dz), sd = i % 2 ? 1.9 : -1.9, X = x - dz / l * sd, Z = z + dx / l * sd; if (waterDist(X, Z) > 1 && free(X, Z, .3)) T('post', X, Z, .9 + rnd() * .3, .16); }));
for (const l of LAKES) for (let i = 0; i < l.r * 5; i++) { const a = rnd() * 6.283, r = l.r * (.55 + rnd() * .5), x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, w = waterDist(x, z); if (w < -2.2 && w > -7) { const o = T('lily', x, z, .35 + rnd() * .5); o.y = l.y + .03; } }
for (let i = 0; i < 9000; i++) { const x = (rnd() - .5) * 200, z = (rnd() - .5) * 200, w = waterDist(x, z); if (w > -1.7 && w < .5 && pathDist(x, z) > 3 && noise(x * .2, z * .2) > .42) T('reed', x, z, .7 + rnd() * .5); }

// ---------- Saker att hitta ----------
export const items = [];
const put = (type, kind, x, z, o = {}) => items.push({ id: items.length, type, kind, x, z, y: heightAt(x, z), a: rnd() * 6.283, ...o });
setSeed(99);
function seekSpots(n, r0, r1, gap, ok, fn) {
  const got = []; for (let i = 0; i < 6000 && got.length < n; i++) {
    const R = lerp(r0, r1, (got.length + rnd()) / n), a = rnd() * 6.283, x = Math.cos(a) * R, z = Math.sin(a) * R;
    if (Math.abs(x) > 90 || Math.abs(z) > 90 || !free(x, z, .7) || slopeAt(x, z) > .8 || !ok(x, z) || got.some(g => Math.hypot(g[0] - x, g[1] - z) < gap)) continue;
    got.push([x, z]); fn(x, z);
  }
}
const dry = (x, z) => waterDist(x, z) > 1.5 && Math.hypot(x - CAMP.cabin[0], z - CAMP.cabin[1]) > 6;
seekSpots(30, 12, 75, 4, dry, (x, z) => put('ved', 'pick', x, z));
seekSpots(36, 9, 80, 3, dry, (x, z) => put('sten', 'pick', x, z));
seekSpots(18, 14, 80, 6, (x, z) => dry(x, z) && forest(x, z) > .3, (x, z) => put('svamp', 'pick', x, z));
seekSpots(12, 15, 80, 9, (x, z) => dry(x, z) && pathDist(x, z) > 2 && free(x, z, 1.8), (x, z) => { put('timmer', 'log', x, z); solid.push({ x, z, r: .55 }); });
seekSpots(7, 20, 80, 14, dry, (x, z) => put('stjarna', 'dig', x, z));
{ let n = 0; for (const l of LAKES) for (let i = 0; i < 400 && n < 34; i++) { const a = rnd() * 6.283, r = l.r * (.8 + rnd() * .5), x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, w = waterDist(x, z); if (w > -.9 && w < .4 && slopeAt(x, z) < .8 && !items.some(q => q.type === 'vass' && Math.hypot(q.x - x, q.z - z) < 2.4)) { put('vass', 'pick', x, z); n++; } } }
{ const by = (l, d0) => props[l].filter(t => Math.hypot(t.x, t.z) > d0 && Math.max(Math.abs(t.x), Math.abs(t.z)) < 88).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  by('birch', 9).filter((t, i) => i % 4 === 0).slice(0, 14).forEach(t => put('naver', 'birch', t.x, t.z, { s: t.s }));
  by('fir', 9).filter((t, i) => i % 5 === 1).slice(0, 26).forEach((t, i) => put(i % 3 === 1 ? 'fjader' : 'kada', 'tree', t.x, t.z, { s: t.s })); }

// uppdragssaker: läggs sist så att alla andra saker behåller sina nummer i gamla sparfiler
const fynd = (type, q, x0, z0) => { for (let i = 0; i < 400; i++) { const R = Math.sqrt(i) * .5, a = i * 2.4, x = x0 + Math.cos(a) * R, z = z0 + Math.sin(a) * R; if (free(x, z, .9) && waterDist(x, z) > 1 && slopeAt(x, z) < .6 && !items.some(t => Math.hypot(t.x - x, t.z - z) < 1.6)) return put(type, 'fynd', x, z, { q }); } };
fynd('boll', 'boll', -4, 47); fynd('brev', 'brev', RINGEN.x, RINGEN.z + 3); fynd('brev', 'brev', 43, 56); fynd('brev', 'brev', -8, -24);
for (const [u, v] of [[-12, 4.6], [5.4, -12.5], [1.5, -20.5]]) put('lina', 'fynd', ...till(u, v), { q: 'pappa' });
// plankor till Toves stånd. grav: Tuss gräver fram den. kl: Kotte klättrar upp och knuffar ner den
for (const [u, v, o] of [[25.6, -2.5], [-12, -21.4], [-2.4, -25.2], [3.8, 12.9], [-4.6, 11.6, { grav: 1 }], [BRYGGA[0] + 1.15, BRYGGA[2], { kl: 1, s: .42 }]]) put('planka', 'fynd', ...till(u, v), { q: 'stand', ...o });
put('torkfisk', 'fynd', ...till(TORK[0], TORK[1] + .1), { q: 'fisk' });
// det som väcker Toves pappa: ett till varje djur. upp: [u, höjd, v] där saken hänger eller ligger, mal: dit den faller
put('tjara', 'fynd', ...till(-22.6, 11.7), { q: 'vacka', grav: 1 });
put('klocka', 'fynd', ...till(25, -4.3), { q: 'vacka', kl: 1, s: .5, topp: 2.75, upp: [25, 2.5, -4.02], mal: [24.1, -2.5] });
put('snacka', 'fynd', ...till(11.3, -1.7), { q: 'vacka', tak: 1, upp: [11.2, 2.42, -3.75], mal: [12.7, -1.5] });
// urholkade stockar till rännan genom dammen: en i leran, en uppe i det torra trädet och en på dammens krön
put('ranna', 'fynd', ...till(-56.6, 1.5), { q: 'ranna', grav: 1 });
put('ranna', 'fynd', ...till(...TORRT), { q: 'ranna', kl: 1, s: .6, topp: 2.5, upp: [TORRT[0] + .3, botten(...TORRT) + 2.75, TORRT[1] + .1], mal: [-50, 7] });
put('ranna', 'fynd', ...till(-62.6, -18.9), { q: 'ranna', tak: 1, upp: [-66, 1.12, -22.15], mal: [-62.3, -18.7] });
// Alvas ballongtyg ligger i vindskupan bakom bakgården
put('tyg', 'fynd', ...till(-3.2, -25.3), { q: 'tyg', tak: 1, upp: [-4.2, 6.35, -27.85], mal: [-3.2, -25.3] });
// Esters strumpor: en vid stigens början, en vid bäcken och en som flyter i bävrarnas sjö. sim: dit bara Pinne når
for (const [u, v, o] of [[-51.6, -16.6], [-45.9, -41.2], [-51.4, -30.6, { sim: 1 }]]) put('strumpa', 'fynd', ...till(u, v), { q: 'tvatt', ...o });
// lyktsvamp och näver längs stigen ovanför dammen, så att lyspulvret går att fylla på där också. Fasta mått, så att slumpen inte flyttar något annat
NAVB.forEach(([u, v, s]) => { const [x, z] = till(u, v); items.push({ id: items.length, type: 'naver', kind: 'birch', x, z, y: heightAt(x, z), a: 0, s }); });
[...SVB, ...SKB].forEach(([u, v], i) => { const [x, z] = till(u, v); items.push({ id: items.length, type: 'svamp', kind: 'pick', x, z, y: heightAt(x, z), a: i * 2.1 }); });
// röj runt de två stora platserna
for (const s of [TORN, BO, HAX, KOJA, { x: KOJA.x + 4.1, z: KOJA.z + 4.4, r: 1.5 }]) { const far = o => Math.hypot(o.x - s.x, o.z - s.z) > s.r; for (const k in props) if (k !== 'fern' && k !== 'flower' && k !== 'post') props[k] = props[k].filter(far); for (let i = solid.length; i--;) if (!far(solid[i])) solid.splice(i, 1); }
solid.push({ x: TORN.x, z: TORN.z, r: 1.55 }, { x: BO.x, z: BO.z, r: .5 }, { x: KOJA.x, z: KOJA.z, r: .6 });

// ---------- Bäckarnas väg ner till sjöarna ----------
// Marken sjunker mot sjöarna, så bäcken och dess stränder får sjunka i samma takt. Görs efter placeringen så att alla saker behåller sina platser och nummer.
const FALL = [12, 13, 8]; // meter från stranden där forsen börjar
for (const s of STREAMS) { let w = 99; s.y = s.y.map((y, i) => { LAKES.forEach((l, k) => { y = lerp(l.y, y, smooth(1, FALL[k], lakeD(l, ...s.p[i]))); }); return w = Math.min(w, y); }); }
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * CELL - HALF, z = j * CELL - HALF, k = j * N + i, L = LAKES.map(l => [l, lakeD(l, x, z)]).find(q => q[1] < 26); if (!L) continue;
  const [best, by] = narmast(x, z); if (best >= 11) continue;
  const [l, d] = L; let h = base(x, z); if (d < 13) h = strand(l, d, h);
  if (d >= 0) h = lerp(by + .22, h, Math.max(smooth(1.6, 11, best), smooth(1.5, 0, d))); if (best < 2.1) h = Math.min(h, fara(by, best));
  if (dPath[k] < 3 && dWater[k] > 2) h -= .1 * (1 - smooth(.6, 2.4, dPath[k])); H[k] = h; wLevel[k] = d < .5 ? l.y : best < 1.6 ? by : -99;
}
for (const k in props) if (k !== 'lily') for (const o of props[k]) o.y = heightAt(o.x, o.z); for (const o of items) o.y = heightAt(o.x, o.z);

// ---------- Vägsökning (1 m rutnät) ----------
const G = SIZE, BL = [new Uint8Array(G * G), new Uint8Array(G * G)]; export { BL as rutnat }; let block = BL[0], ox = 0, oz = 0; export const STADZ = -40; // så långt är stadens rutnät skjutet, så att hela skogen bakom den får plats
const zon = x => { const s = iStad(x); block = BL[+s]; ox = s ? STAD.x : 0; oz = s ? STADZ : 0; }, iu = x => ix(x - ox), iv = z => ix(z - oz); // rutnätet för den plats där x ligger
const ix = v => clamp(Math.floor(v + HALF), 0, G - 1);
const mark = (x, z, r) => { zon(x); for (let j = iv(z - r); j <= iv(z + r); j++) for (let i = iu(x - r); i <= iu(x + r); i++) if (Math.hypot(i + .5 - HALF + ox - x, j + .5 - HALF + oz - z) < r) block[j * G + i] = 1; };
for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = i + .5 - HALF, z = j + .5 - HALF; if (Math.max(Math.abs(x), Math.abs(z)) > 101 || depthAt(x, z) > .62 || slopeAt(x, z) > 1.35) block[j * G + i] = 1; }
const hashG = new Map(), hk = (x, z) => (Math.floor(x / 4) + 50) * 200 + Math.floor(z / 4) + 50;
const addSolid = s => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = hk(s.x + a * 4, s.z + b * 4); (hashG.get(k) || hashG.set(k, []).get(k)).push(s); } };
solid.forEach(addSolid);
const taBort = f => { for (const l of hashG.values()) for (let i = l.length; i--;) if (f(l[i])) l.splice(i, 1); }, tackt = (x, z) => !!hashG.get(hk(x, z))?.some(s => Math.hypot(x - s.x, z - s.z) < s.r + .35); // står det något på rutan?
const stadsrutor = f => { for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = i + .5 - HALF + STAD.x, z = j + .5 - HALF + STADZ; f(j * G + i, x, z, ...fran(x, z)); } };
stadsrutor((k, x, z, u, v) => { if (!inne(u, v, .38)) BL[1][k] = 1; }); solid.forEach(s => mark(s.x, s.z, s.r + .35));
export const addRect = (x0, z0, x1, z1) => { for (let x = x0; x <= x1 + .01; x += .5) for (let z = z0; z <= z1 + .01; z += .5) { addSolid({ x, z, r: .4 }); mark(x, z, .8); } };
export const addCircle = (x, z, r) => { addSolid({ x, z, r }); mark(x, z, r + .35); };
export const removeSolid = (x, z) => { taBort(s => s.x === x && s.z === z); zon(x); for (let j = iv(z - 1); j <= iv(z + 1); j++) for (let i = iu(x - 1); i <= iu(x + 1); i++) { const a = i + .5 - HALF + ox, b = j + .5 - HALF + oz; if (depthAt(a, b) < .6 && !(ox && tackt(a, b))) block[j * G + i] = 0; } };
// trädkojan i Björkdungen. vidKojan: från kojans egna mått (a åt höger, b mot kameran) till världen. kojan: stolparna och stegen går att gå in i först när golvet är byggt
export const vidKojan = (a, b) => [KOJA.x + (a + b) * Math.SQRT1_2, KOJA.z + (b - a) * Math.SQRT1_2];
const KS = [...[-2.4, -1.6, -.8, 0, .6].flatMap(a => [-1.95, -1.15, -.35].map(b => [a, b, .5])), [-1.24, .75, .34]].map(([a, b, r]) => { const [x, z] = vidKojan(a, b); return { x, z, r }; }), KR = []; let kojaPa = false;
export const kojan = on => { if (on === kojaPa) return; kojaPa = on; if (on) { const f = BL[0].slice(); for (const s of KS) { addSolid(s); mark(s.x, s.z, s.r + .35); } BL[0].forEach((v, i) => { if (v && !f[i]) KR.push(i); }); } else { taBort(s => KS.includes(s)); for (const i of KR.splice(0)) BL[0][i] = 0; } };
export const blocked = (x, z) => { zon(x); return block[iv(z) * G + iu(x)] === 1; };
{ const c = (u, v, r) => addCircle(...till(u, v), r); for (const [, u] of [...STAND, ['tove', TOVE[0]]]) for (let i = -3; i < 4; i++) { c(u + i * .42, -3.2, .3); c(u + i * .42, -4.1, .4); if (!i) c(u + SIDA[0], SIDA[1], .32); } for (const [u, v] of [...LYKTOR, ...SLACKTA]) c(u, v, .14); for (const [u, v, k, s = .6] of BRATE) c(u, v, k === 'l' ? s * .6 : .32); c(...KORG, .55); { const [u, v, a, b] = BANK; for (const k of [-.6, 0, .6]) c(u - a * .3 - b * k, v - b * .3 + a * k, .16); for (const k of [-.84, .84]) c(u - b * k, v + a * k, .1); } c(...BRUNN, 1.05); c(...FRANS, .35); for (const i of [-.7, 0, .7]) c(VAGN[0] + i, VAGN[1], .65); for (let i = -2; i < 3; i++) c(EKA[0] + i * .52, EKA[1] + i * .3, .62); for (const u of [-6.4, -1]) c(u, -26.8, .12); for (const k of [-.95, .95]) c(TORK[0] + k, TORK[1], .14);
  for (const [u, v, r] of DSTEN) c(u, v, r); for (const [u, v] of BAVER) c(u, v, .36); c(...TORRT, .2);
  for (const t of TRAPPA) for (const k of [-1.5, 1.5]) for (let v = 8.2; v < 10.2; v += .35) c(t + k, v, .12); for (const [u, v] of PALAR) c(u, v, .1);
  for (const [u, v, r] of EKOR) for (let i = -2; i < 3; i++) c(u + Math.sin(r) * i * .55, v + Math.cos(r) * i * .55, .55); }
// spärra eller öppna bryggan. När den är öppen går man ovanpå, och kanalen under den stängs
const BROS = [[...LADOR[0], ...[BRYGGA[1], BRYGGA[2]].flatMap(v => [-1.15, 1.15].map(k => [BRYGGA[0] + k, v, .11]))], LADOR[1]].map(l => l.map(([u, v, r]) => { const [x, z] = till(u, v); return { x, z, r }; }));
export const bryggan = (on, tvinga) => { if (on === bro && !tvinga) return; bro = on; taBort(s => BROS[+!on].includes(s)); BROS[+on].forEach(addSolid);
  stadsrutor((k, x, z, u, v) => { if (u > -17 && u < -9 && v > 5 && v < 13) BL[1][k] = +(!inne(u, v, .38) || tackt(x, z)); }); }; bryggan(false, 1);
// stäng eller öppna vägen uppför kanalen
const KORR = []; stadsrutor((k, x, z, u) => { if (!BL[1][k] && u < -26.6) KORR.push(k); });
export const oppna = on => { if (on === upp) return; upp = on; for (const k of KORR) BL[1][k] = on ? 0 : 1; berg(bergN, 1); };
export const berg = (n, tvinga) => { if (n === bergN && !tvinga) return; bergN = n; stadsrutor((k, x, z, u, v) => { if (v < -12 && u < -38 || v < -62) BL[1][k] = +(!upp || !inne(u, v, .38) || tackt(x, z)); }); }, bergat = () => bergN; for (const [u, v, r] of [[...SVAMP, .3], ...RING.map(p => [...p, .14])]) addCircle(...till(u, v), r); oppna(false);
// närmaste punkt innanför fårans kant, så att man glider längs krökarna
function kant(u, v) {
  let b = 1e9, q = null; const t = (x, y, r) => { const d = Math.hypot(u - x, v - y), o = d - r; if (o < b) { b = o; q = [x, y, r, d]; } }; t(...PLAN); if (bergN && v < -12) for (const [a, c, e, f, r] of SEGL[bergN]) { const dx = e - a, dy = f - c, k = clamp(((u - a) * dx + (v - c) * dy) / (dx * dx + dy * dy)); t(a + dx * k, c + dy * k, r); }
  for (let i = 0; i < FARA.length - 1; i++) { const [a, c] = FARA[i], dx = FARA[i + 1][0] - a, dy = FARA[i + 1][1] - c, k = clamp(((u - a) * dx + (v - c) * dy) / (dx * dx + dy * dy)); t(a + dx * k, c + dy * k, FB); }
  const k = Math.min(1, (q[2] - .31) / q[3]), U = q[0] + (u - q[0]) * k, V = q[1] + (v - q[1]) * k; return till(bergN && V < -19 && V > -46 ? Math.min(U, murU(V) - .46) : U, V);
}
// flytta med kollision; ger tillbaka ny punkt
export function slide(x, z, nx, nz, r = .28) {
  for (const s of hashG.get(hk(nx, nz)) || []) { const dx = nx - s.x, dz = nz - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > 1e-4) { nx = s.x + dx / d * m; nz = s.z + dz / d * m; } }
  if (iStad(x)) { const [u, v] = fran(nx, nz), [a, b] = fran(x, z); if (inne(u, v, .3)) return [nx, nz]; if (upp && (u < -26 || v < -100) && (b > 7.7 || a < -27.5)) return kant(u, v); return inne(u, b, .3) ? till(u, b) : inne(a, v, .3) ? till(a, v) : [x, z]; }
  const bad = (a, b) => depthAt(a, b) > .72 || Math.max(Math.abs(a), Math.abs(b)) > 102 || (slopeAt(a, b) > 1.5 && heightAt(a, b) > heightAt(x, z));
  if (bad(nx, nz)) { if (!bad(nx, z)) nz = z; else if (!bad(x, nz)) nx = x; else return [x, z]; }
  return [nx, nz];
}
const gS = new Float32Array(G * G), from = new Int32Array(G * G), st = new Uint32Array(G * G); let run = 0;
const los = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .35); for (let i = 1; i < n; i++) if (blocked(lerp(x0, x1, i / n), lerp(z0, z1, i / n))) return false; return true; };
// närmaste fria ruta. fri: extra villkor
export function ledig(x, z, R = 8, fri = () => true) { zon(x); const a = iu(x), c = iv(z); let b = 1e9, q = null; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = a + i, v = c + j; if (u < 0 || v < 0 || u >= G || v >= G || block[v * G + u] || !fri(v * G + u)) continue; const X = u + .5 - HALF + ox, Z = v + .5 - HALF + oz, d = Math.hypot(X - x, Z - z); if (d < b) { b = d; q = [X, Z]; } } return q; }
// alla rutor som går att nå från gläntan, eller från stadsporten
export function nabart(x = 0) { const s = iStad(x) ? till(24, 2) : [0, 3]; zon(s[0]); const m = new Uint8Array(G * G), q = [iv(s[1]) * G + iu(s[0])]; if (iStad(x) && bergN > 5) { const [a, b] = till(...ALVG); q.push(iv(b) * G + iu(a)); } for (const i of q) m[i] = 1; while (q.length) { const c = q.pop(), i = c % G, j = c / G | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, n = v * G + u; if (u < 0 || v < 0 || u >= G || v >= G || m[n] || block[n]) continue; m[n] = 1; q.push(n); } } return m; }
// sitter man fast? null = nej, annars närmaste ruta med väg hem. Den som står intill ett träd kan gå runt och räknas inte
export function fast(x, z) {
  if (!blocked(x, z)) return null; const m = nabart(x); zon(x);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const u = iu(x) + i, v = iv(z) + j; if (u < 0 || v < 0 || u >= G || v >= G || !m[v * G + u]) continue; const X = u + .5 - HALF + ox, Z = v + .5 - HALF + oz; let a = x, b = z; for (let k = 0; k < 60; k++) { const d = Math.hypot(X - a, Z - b); if (d < .4) return null; [a, b] = slide(a, b, a + (X - a) / d * .12, b + (Z - b) / d * .12); } }
  return ledig(x, z, 14, k => m[k]);
}
export const ruta = (x, z) => { zon(x); return iv(z) * G + iu(x); };
export function findPath(x0, z0, x1, z1) {
  if (iStad(x0) !== iStad(x1)) return null; zon(x0); // olika platser: ingen väg till fots
  let gi = iu(x1), gj = iv(z1);
  if (block[gj * G + gi]) { let b = 1e9, q = null; for (let r = 1; r < 14 && !q; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = gi + i, c = gj + j; if (a < 0 || c < 0 || a >= G || c >= G || block[c * G + a]) continue; const d = Math.hypot(a + .5 - HALF + ox - x1, c + .5 - HALF + oz - z1) + .02 * Math.hypot(a + .5 - HALF + ox - x0, c + .5 - HALF + oz - z0); if (d < b) { b = d; q = [a, c]; } } if (!q) return null; [gi, gj] = q; x1 = gi + .5 - HALF + ox; z1 = gj + .5 - HALF + oz; }
  if (los(x0, z0, x1, z1)) return [[x1, z1]];
  if (blocked(x0, z0)) { const f = ledig(x0, z0, 5); if (f) [x0, z0] = f; } const s = iv(z0) * G + iu(x0), e = gj * G + gi, heap = [[0, s]]; run++; gS[s] = 0; st[s] = run; from[s] = -1; let best = s, bh = 1e9, cnt = 0;
  const push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= n[0]) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return t; };
  while (heap.length && cnt++ < 45000) {
    const c = pop()[1]; if (c === e) { best = e; break; } const ci = c % G, cj = c / G | 0;
    for (let k = 0; k < 8; k++) {
      const di = [1, -1, 0, 0, 1, 1, -1, -1][k], dj = [0, 0, 1, -1, 1, -1, 1, -1][k], i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= G || j >= G) continue;
      const n = j * G + i; if (block[n] || (k > 3 && (block[cj * G + i] || block[j * G + ci]))) continue;
      const g = gS[c] + (k > 3 ? 1.414 : 1); if (st[n] === run && gS[n] <= g) continue;
      st[n] = run; gS[n] = g; from[n] = c; const h = Math.hypot(i - gi, j - gj); if (h < bh) { bh = h; best = n; } push([g + h, n]);
    }
  }
  const pts = []; for (let c = best; c !== -1; c = from[c]) pts.push([c % G + .5 - HALF + ox, (c / G | 0) + .5 - HALF + oz]); pts.reverse(); if (best === e) pts.push([x1, z1]);
  const out = []; let a = [x0, z0], i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 24); while (j > i && !los(a[0], a[1], pts[j][0], pts[j][1])) j--; out.push(a = pts[j]); i = j + 1; } return out;
}
