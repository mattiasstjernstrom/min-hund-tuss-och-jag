import * as THREE from 'three';
import * as W from './world.js';
import * as G from './gfx.js';
import * as St from './stad.js';
import { sfx, start as soundOn, mute, setNight } from './sound.js';
const { lerp, clamp, smooth, heightAt } = W, $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z), rand = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ================= Speldata: lätt att bygga ut =================
// vad tunga sysslor kostar i glimmer. Att gå, plocka och följa spår är gratis.
export const COST = { timmer: 8, naver: 5, dig: 8, kotte: 20, flinga: 12 };
export const ITEM = {
  ved: ['Ved', 'Ligger på marken i skogen'], sten: ['Sten', 'Finns lite överallt'], timmer: ['Timmer', `Hugg fallna stammar med yxan, ${COST.timmer} glimmer`], vass: ['Vass', 'Växer i strandkanten'], naver: ['Näver', `Lossnar från vissa björkar, ${COST.naver} glimmer`],
  kada: ['Kåda', 'Högt upp i granarna, bara den som klättrar når'], svamp: ['Lyktsvamp', 'Lyser under träden'], fjader: ['Silverfjäder', 'Högt upp i granarna, bara den som klättrar når'], stjarna: ['Stjärnskärva', `Nedgrävd, hunden kan gräva fram den, ${COST.dig} glimmer`],
};
// gor: [knapp, 'redo att ...', 'för att ...'] när det inte byggs
// knappens ord, två böjningar till meningar, och vad pojken säger när allt är samlat
const ORD = {
  brasa: ['Tänd elden', 'tändas', 'tända elden', 'Torra grenar och en gammal eldstad. Snart blir det varmt, Tuss.'],
  yxa: ['Gör yxan', 'göras', 'göra yxan', 'En rak gren och en vass sten. Det här kan bli en riktig yxa!'],
  grund: ['Laga grunden', 'lagas', 'laga grunden', 'Det räcker till hela grunden. Nu får ruinen stå stadigt igen.'],
  vaggar: ['Timra väggarna', 'timras', 'timra väggarna', 'Vilka stockar! Nu ska väggarna upp, Tuss.'],
  tak: ['Lägg taket', 'läggas', 'lägga taket', 'Vassen är torr och kådan klibbar. Dags att klättra upp på taket.'],
  skorsten: ['Mura klart', 'muras', 'mura klart skorstenen', 'De här stenarna passar precis ovanpå de gamla.'],
  dorr: ['Snickra', 'snickras', 'snickra dörr och fönster', 'Snart kan vi stänga om oss när det blåser.'],
  flojel: ['Sätt upp stjärnan', 'sättas upp', 'sätta upp stjärnan', 'En skärva och en fjäder. Tänk om Alva kunde se det här!'],
  lyktor: ['Häng upp lyktorna', 'hängas upp', 'hänga upp lyktorna', 'De lyser redan i händerna på mig. Nu ska gläntan få ljus.'],
  stora: ['Tänd', 'tändas', 'tända Stora lyktan', 'Det är allt som Stora lyktan behöver. Upp på Trollkullen!'],
  resa: ['Ge dig av', 'påbörjas', 'ge dig av', 'Vägen över bergen ligger öppen.'],
  packa: ['Packa', 'packas', 'packa ryggsäcken', 'Tre lyktsvampar. Bra att ha när man inte vet hur mörkt det blir.'],
  vaska: ['Sy', 'sys', 'sy', 'Näver och vass. Nu syr vi en ryggsäck som rymmer hela skogen.'] };
const PLAN1 = 'Alva hade en plan för den gamla ruinen: ett litet hus med skorsten, varmt i fönstret och en stjärna på taket. Längst ner står det: Bygg gärna vidare om jag inte hinner.';
const MEDD = 'Du som tänder den här lyktan: tack! Jag har följt vattnet över bergen, för jag vill se vart det tar vägen. Följ ljusen om du vill hälsa på, silverfågeln hittar. Leta efter stjärnan när du kommer fram. /Alva';
const gor = g => ORD[g.id] || g.gor || ['Bygg', 'byggas', 'bygga'];
// Saker som hör till ett uppdrag och inte tar plats i ryggsäcken
export const SAK = { boll: ['sin röda boll', 'boll'], brev: ['sidorna ur Alvas plan', 'brev'], lina: ['fiskelina', 'pappa'], planka: ['gamla plankor', 'stand'] };
const SAKTYP = id => id === 'pappa' ? 'lina' : id === 'stand' ? 'planka' : SAK[id] ? id : null; // vilken sak ett uppdrag samlar
/* Uppdrag. cost: det som går åt. req: måste vara klart först. after: uppdraget är okänt tills de här är klara. opt: vid sidan om berättelsen.
   steg: egna mål i stället för saker, [{ k: ikon, t: text, n, m, c: vad Tuss kan nosa efter, sil: siluett }]. gora: vad knappen gör i stället för att bygga.
   plats: var på kartan. gor: [knapp, 'redo att ...', 'för att ...'] när det inte byggs. */
const HEM = ['vaggar', 'tak', 'dorr', 'skorsten'];
export const GOALS = [
  { id: 'brasa', name: 'Eld i den gamla eldstaden', cost: { ved: 4 }, at: [0, 0, 1.35], txt: 'Eldstaden stod redan här bredvid ruinen. Den värmer, lyser och laddar din glimmer.' },
  { id: 'yxa', name: 'Yxa', cost: { ved: 2, sten: 2 }, at: [3.6, 1.6, 1.1], after: ['brasa'], txt: 'Behövs för att hugga timmer.' },
  { id: 'ruin', name: 'Den gamla ruinen', after: ['brasa'], gor: ['Undersök', 'undersökas', 'undersöka'], steg: () => [{ k: 'sten', t: 'Lyft på bråten', n: S.lyft.length, m: 3 }], gora: () => lyft(), plats: () => [[5.5, -7]], txt: 'Vem bodde här? Lyft på bråten och se vad som ligger under.' },
  { id: 'van', name: 'Någon som kan klättra', steg: () => [{ k: 'kotte', sil: 1, c: 'ekorre', t: 'Okänt spår', n: 0, m: 1 }], txt: 'Något glimmar högt uppe i granarna, dit du inte når. Låt Tuss följa det okända spåret.' },
  { id: 'grund', name: 'Laga grunden', cost: { sten: 6 }, req: ['ruin'], after: ['ruin'], at: [4.7, -4.1, .5], txt: 'Alvas plan visar ett hus precis på ruinens plats. Laga den gamla grunden och bygg vidare.' },
  { id: 'vaggar', name: 'Timmerväggar', cost: { timmer: 6 }, req: ['grund'], after: ['ruin'], at: [4.7, -4.1, .5], txt: 'Riktiga knutar i hörnen.' },
  { id: 'tak', name: 'Vasstak', cost: { vass: 6, kada: 2 }, req: ['vaggar'], after: ['ruin'], at: [4.7, -4.1, .5], txt: 'Kådan håller vassen tät.' },
  { id: 'skorsten', name: 'Skorsten', cost: { sten: 4 }, req: ['vaggar'], after: ['ruin'], at: [4.7, -4.1, .5], txt: 'Halva står kvar sedan förr. Mura upp resten så att röken hittar ut.' },
  { id: 'dorr', name: 'Dörr och fönster', cost: { timmer: 2, naver: 2 }, req: ['vaggar'], after: ['ruin'], at: [4.7, -4.1, .5], txt: 'Sedan kan du sova inne.' },
  { id: 'blick', name: 'Ett steg bakåt', req: HEM, after: HEM, gor: ['Titta', 'beundras', 'titta på huset'], steg: () => [{ k: 'jag', t: 'Titta på huset', n: 0, m: 1 }], gora: () => titta(), plats: () => [[5.5, -7]], txt: 'Huset är klart. Ställ dig en bit bort och titta på det.' },
  { id: 'flojel', name: 'Stjärnan på taket', cost: { stjarna: 1, fjader: 1 }, req: ['blick'], after: ['blick'], at: [4.7, -4.1, .5], txt: 'På Alvas ritning sitter en stjärna på taket. Tuss kan gräva fram en skärva och Kotte når fjädern.' },
  { id: 'lyktor', name: 'Svamplyktor', cost: { svamp: 3 }, after: ['blick'], at: [0, 0, 1.6], txt: 'Fyra lyktor runt gläntan. Sedan vet du hur man tänder stolparna längs stigarna också.' },
  { id: 'fagel', name: 'Ropet från Korpdungen', req: ['van'], after: ['flojel'], steg: () => S.fag ? [...slackt() ? [{ k: 'svamp', c: 'svamp', t: 'Lyktsvamp', n: Math.min(slackt(), have('svamp')), m: slackt() }] : [], { k: 'stolpe', t: 'Tända stolpar', n: nara().filter(i => S.posts.includes(i)).length, m: 3 }] : [{ k: 'flinga', sil: 1, t: 'Det som glimmar', n: 0, m: 1 }],
    plats: () => S.fag ? (l => l.length ? l.map(i => [POST[i].x, POST[i].z]) : [[W.BO.x, W.BO.z]])(nara().filter(i => !S.posts.includes(i))) : [[W.BO.x, W.BO.z]],
    txt: () => S.fag ? 'En silverkorp sitter i trädet men vågar inte flyga i mörkret. Plocka lyktsvampar, de lyser blått under träden. Sätt en på var och en av de tre stolparna vid trädet, så vågar hon.' : 'När stjärnan kom upp på taket svarade något långt borta. Låt Kotte klättra upp i det gamla trädet i Korpdungen.' },
  { id: 'stora', name: 'Stora lyktan', cost: { stjarna: 2, kada: 2, svamp: 4 }, req: ['fagel'], after: ['fagel'], at: [W.TORN.x, W.TORN.z, 2.7], gor: ['Tänd', 'tändas', 'tända Stora lyktan'], plats: () => [[W.TORN.x, W.TORN.z]], txt: 'På Trollkullen står lyktan som en gång lyste över hela skogen. En gräver, en klättrar och en flyger upp med elden.' },
  { id: 'packa', name: 'Packa för resan', cost: { svamp: 3 }, req: ['stora'], after: ['stora'], at: [2.9, -2.3, 1.2], gor: ['Packa', 'packas', 'packa ryggsäcken'], txt: 'Vägen över bergen är lång. Några lyktsvampar är bra att ha med. Packa dem vid kistan i gläntan.' },
  { id: 'resa', name: 'Över bergen', req: ['packa'], after: ['packa'], gor: ['Ge dig av', 'påbörjas', 'ge dig av'], steg: () => [{ k: 'karta', t: 'Staden bakom bergen', n: 0, m: 1 }], gora: () => res(true), txt: 'Alva följde vattnet över bergen. Ge dig av när du är redo. Du kan alltid gå hem till gläntan igen.' },
  // Kapitel två. ort: var uppdraget hör hemma, saknas den är det gläntan
  { id: 'omkring', ort: 'stad', name: 'Se dig omkring', after: ['resa'], steg: () => [{ k: 'jag', t: 'Hälsa på folket', n: Math.min(3, S.halsat.length), m: 3 }], plats: () => PRATARE.filter(id => !S.halsat.includes(id)).map(id => W.till(...standVid(id))), txt: 'Så mycket ljus och så många röster! Gå runt på marknaden och hälsa på folket.' },
  { id: 'tove', ort: 'stad', name: 'Det mörka ståndet', after: ['omkring'], steg: () => [{ k: 'tove', sil: 1, t: 'Någon sitter där', n: 0, m: 1 }], plats: () => [W.till(W.TOVE[0] + 1.9, -1.7)], txt: 'Alla stånd lyser utom ett, längst bort på gatan. Någon sitter där i mörkret.' },
  { id: 'pappa', ort: 'stad', name: 'Toves pappa', after: ['tove'], steg: () => linor() < 3 ? [{ k: 'lina', c: 'lina', sil: !linor(), t: linor() ? 'Fiskelina' : 'Ett spår', n: linor(), m: 3 }] : [{ k: 'pappa', sil: 1, t: 'Någon som snarkar', n: 0, m: 1 }], plats: () => linor() < 3 ? kvar('lina').slice(0, 1) : [W.till(W.EKA[0] + 1.5, W.EKA[1] + 2)], txt: () => linor() < 3 ? (linor() ? 'Någon har tappat fiskelina. Är det Toves pappa? Följ den, eller fråga folk på marknaden.' : 'Han skulle bara hämta plankor, men han är inte tillbaka. Någon på marknaden kanske har sett honom?') : 'Hör du? Någon snarkar på bakgården.' },
  { id: 'stand', ort: 'stad', name: 'Toves stånd', after: ['pappa'], gor: ['Laga', 'lagas', 'laga ståndet'], get gora() { return plankor() > 5 ? laga : null; }, steg: () => plankor() < 6 ? [{ k: 'planka', c: 'planka', t: 'Gamla plankor', n: plankor(), m: 6 }] : [{ k: 'planka', t: 'Laga ståndet', n: 0, m: 1 }], plats: () => plankor() < 6 ? [] : [W.till(W.TOVE[0], -1.7)], txt: () => plankor() < 6 ? 'Toves pappa somnade ifrån plankorna. Leta i hela staden, på gården, vid porten och nere i kanalen. Folk på gatan kan ha sett några.' : 'Nu räcker plankorna. Gå till Toves stånd och laga det.' },
  { id: 'lampa', ort: 'stad', name: 'Alvas lampa', after: ['stand'], gor: ['Tänd', 'tändas', 'tända lampan'], gora: () => tandLampan(), steg: () => [{ k: 'svamp', t: 'Packade lyktsvampar', n: 3, m: 3 }], plats: () => [W.till(W.TOVE[0], -1.7)], txt: 'Lampan på Toves disk var Alvas. Den lyser med lyktsvampar, och några sådana ligger ju längst ner i ryggsäcken.' },
  { id: 'vaska', opt: 1, name: 'Större ryggsäck', gor: ['Sy', 'sys', 'sy'], cost: { naver: 2, vass: 2 }, after: ['brasa'], at: [2.9, -2.3, 1.2], txt: 'Rymmer 16 i stället för 10.' },
  { id: 'brev', opt: 1, name: 'Alvas plan', after: ['ruin'], steg: () => [{ k: 'brev', c: 'brev', t: 'Sidor', n: lasta(), m: 3 }], plats: () => kvar('brev'), txt: 'Alva hade en plan för den gamla ruinen, men tre sidor har blåst i väg mot Stenringen, Björkdungen och Spegeltjärnen.', lon: 'Hela planen är samlad. Djuren känner sig hemma och stannar dubbelt så länge innan de tröttnar.' },
  { id: 'boll', opt: 1, name: 'Tuss röda boll', after: ['van'], steg: () => [{ k: 'boll', c: 'boll', t: 'Boll', n: 0, m: 1 }], plats: () => kvar('boll'), txt: 'Tuss tappade sin boll vid Näckrosgölen på vägen hit. Han tänker på den hela tiden.', lon: 'Tryck på Tuss, så kastar du bollen varannan gång.' },
  { id: 'haxa', opt: 1, name: 'Röken ovanför vattenfallet', after: ['brasa'], steg: () => [], txt: '', lon: 'Häxan Murkla lärde dig göra lyspulver av lyktsvamp och näver. Påsen syns ovanför glimmern när det är mörkt.' },
  { id: 'stigar', opt: 1, name: 'Ljus längs stigarna', after: ['lyktor'], steg: () => [{ k: 'svamp', c: 'svamp', t: 'Stolpar', n: S.posts.length, m: POST.length }], plats: () => POST.map((p, i) => [p.x, p.z, i]).filter(p => !S.posts.includes(p[2])).sort((a, b) => Math.hypot(a[0] - P.x, a[1] - P.z) - Math.hypot(b[0] - P.x, b[1] - P.z)).slice(0, 2), txt: 'Tryck på en stolpe vid stigen för att sätta dit en lyktsvamp. Ljuset skyddar din glimmer.', lon: 'Du går fortare på stigarna.' },
];
export const BREV = [ // sida 1 är ritningen i ruinen
  'Först huset. Den gamla ruinen ligger i lä och stenarna är bra än. Med en stjärna på taket hittar man hem även när det är mörkt.',
  'Sedan ljuset. En lyktsvamp på varje stolpe längs stigarna. Silverkorpen Flinga behöver dem. När hon inte hittar hem sover hon i granarna, och då blir en fjäder kvar.',
  'Sist Stora lyktan på Trollkullen. Den kräver en vän som gräver, en som klättrar och en som flyger. När den brinner är ruinen ett hem igen, och hela skogen med.',
];
// bored: sekunder som pojken kan stå still innan djuret tröttnar och springer i väg. Saknas den (Tuss) stannar djuret alltid.
export const ANIMALS = [
  { id: 'tuss', name: 'Tuss', kind: 'Hund', txt: 'Nosar efter det du valt. När bilden lyser har han fått upp ett spår: tryck så leder han dig dit. Gräver också.' },
  { id: 'kotte', name: 'Kotte', kind: 'Ekorre', cost: COST.kotte, bored: 35, txt: 'Klättrar dit du inte når. Bilden lyser när det du valt finns i en gran nära dig. Tröttnar om du står still länge, men kommer när du kallar.', lock: 'Någon rödbrun kilar runt mellan träden. Stå stilla när du är nära.' },
  { id: 'flinga', name: 'Flinga', kind: 'Silverkorp', cost: COST.flinga, bored: 45, txt: 'Flyger upp och ser långt. Kartan runt dig avslöjas, och det Tuss nosar efter märks ut. Hittar ni inget på en stund letar hon längre bort på egen hand.', lock: 'Någon har tappat silverfjädrar i granarna.' },
];
const START = () => ({ v: 1, bag: {}, store: {}, built: [], gone: [], friends: ['tuss'], away: [], paid: {}, t: 6.9, day: 1, glim: 60, track: 'brasa', sniff: 'ved', seen: [], fog: '', tips: [], van: 0, prev: null, ny: 0, lyft: [], posts: [], fag: 0, kand: [], when: {}, sok: 0, sokT: null, lys: 0, halsat: [], x: null, z: null });
let S = START(); const KEY = 'glantan1';
const save = () => { if (mode === 'title') return; S.x = P.x; S.z = P.z; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const VAN = { van: 'kotte', fagel: 'flinga' }, has = g => VAN[g] ? S.friends.includes(VAN[g]) : S.built.includes(g), goal = id => GOALS.find(g => g.id === id), open = g => (g.req || []).every(has), have = k => (S.bag[k] || 0) + (S.store[k] || 0), missing = g => g.steg ? (g.gora ? [] : ['steg']) : Object.entries(g.cost).filter(([k, n]) => have(k) < n).map(([k]) => k);
// häxan står inte i loggen förrän man har hittat henne
const known = g => has(g.id) || ((g.after || []).every(has) && (g.id !== 'van' || !!S.van) && g.id !== 'haxa' && (g.id !== 'packa' || S.tips.includes('medd'))), iStad = () => W.iStad(P.x), har = g => (g.ort === 'stad') === iStad(), kan = g => !has(g.id) && known(g) && open(g), txt = g => typeof g.txt === 'function' ? g.txt() : g.txt; // kan: går att göra nu
const plankor = () => W.items.filter(i => i.type === 'planka' && S.gone.includes(i.id)).length;
const linor = () => W.items.filter(i => i.type === 'lina' && S.gone.includes(i.id)).length, PRATARE = ['bim', 'alma', 'lovisa', 'gosta', 'frans'], standVid = id => id === 'frans' ? [W.FRANS[0] + .3, W.FRANS[1] - 1.3] : [W.STAND.find(s => s[0] === id)[1] + 1.8, -1.7];
const POST = W.props.post, lasta = () => W.items.filter(i => i.type === 'brev' && S.gone.includes(i.id)).length, kvar = t => W.items.filter(i => i.type === t && !S.gone.includes(i.id)).map(i => [i.x, i.z]);
const NARA = POST.map((p, i) => [Math.hypot(p.x - W.BO.x, p.z - W.BO.z), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(p => p[1]), nara = () => NARA, slackt = () => NARA.filter(i => !S.posts.includes(i)).length, kanTanda = () => has('lyktor') || S.fag > 0; // stolparna korpen behöver
const friend = a => S.friends.includes(a), out = a => friend(a) && !S.away.includes(a);

// Ryggsäcken: varje sak tar en plats, timmer tar två. Resten förvaras i kistan i lägret.
const size = k => k === 'timmer' ? 2 : 1, cap = () => has('vaska') ? 16 : 10, used = () => Object.entries(S.bag).reduce((a, [k, n]) => a + n * size(k), 0), room = (k, n = 1) => used() + size(k) * n <= cap();
let fullT = -99; function full(k) { if (T - fullT < 7) return; fullT = T; sfx.no(); say('', k === 'timmer' && used() < cap() ? 'Timret tar fyra platser i ryggsäcken. Töm den i kistan i lägret först.' : iStad() ? 'Ryggsäcken är full.' : 'Ryggsäcken är full. Gå hem till lägret och töm den i kistan.'); }
const CHEST = [2.9, -2.3];
function unload() { // sker av sig själv nära kistan
  if (!used()) return; const n = Object.values(S.bag).reduce((a, b) => a + b, 0); for (const k in S.bag) S.store[k] = (S.store[k] || 0) + S.bag[k]; S.bag = {}; chest.t = 1.4; sfx.chest();
  for (let i = 0; i < 16; i++) { const f = i / 16; fxA.emit(lerp(P.x, CHEST[0], f), P.pos.y + .7 + Math.sin(f * 3.14) * .9, lerp(P.z, CHEST[1], f), 0, .3, 0, .5 + f * .5, .17, 0xffd98a, 1); }
  const d = document.createElement('div'); d.className = 'gain'; d.innerHTML = `<img src="${icons.kista}" alt=""><b>${n} ${n === 1 ? 'sak' : 'saker'} i kistan</b>`; $('gains').append(d); setTimeout(() => d.remove(), 1900); tip('kista', 'Det du samlat ligger nu i kistan. Allt där räknas när du bygger.'); hud(); save();
}

// ================= Scen =================
const touch = matchMedia('(pointer:coarse)').matches, cv = $('c');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
G.antalLager(touch ? 6 : 8); G.kant(R.getContext().getParameter(0x80A9) > 1); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.62;
const icons = {};
function makeIcons(extra) { // 3D-modellerna blir ikoner
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, .1, 50); s.add(new THREE.HemisphereLight(0xcfe0ff, 0x6a5a40, 2.4)); const d = new THREE.DirectionalLight(0xffe2b0, 3.6); d.position.set(3, 5, 4); s.add(d);
  R.setPixelRatio(1); R.setSize(256, 256, false); R.setClearColor(0, 0); G.U.uDap.value = 0; const shot = (k, o, f = 1, ry = -.5) => { o.rotation.y = ry; s.add(o); const b = new THREE.Box3().setFromObject(o), m = b.getCenter(V()), z = b.getSize(V()).length() / f; c.position.set(m.x, m.y + z * .85, m.z + z * 2.1); c.lookAt(m); R.render(s, c); const q = document.createElement('canvas'); q.width = q.height = cv.width; q.getContext('2d').drawImage(cv, 0, 0); icons[k] = q.toDataURL(); s.remove(o); o.rotation.y = 0; };
  if (extra) { R.setSize(384, 384, false); for (const [k, o, f, ry] of extra()) shot(k, o, f, ry); R.setClearColor(0, 0); G.U.uDap.value = 1; return resize(); }
  for (const k in ITEM) shot(k, G.mesh(G.itemGeo[k]), 1.05, k === 'stjarna' || k === 'fjader' ? 0 : -.5); shot('yxa', G.mesh(G.geo.axe), 1, .9);
  R.setSize(384, 384, false); const a = G.dog(), b = G.squirrel(); // Tuss sitter för sitt porträtt
  a.lids.visible = false; a.body.position.y = .4; a.body.rotation.x = -.62; a.legs.forEach((l, i) => { if (i < 2) l.position.z = .2; else { l.rotation.x = -1.25; l.position.y = .2; l.position.z = -.16; l.f.rotation.x = .2; } }); a.head.rotation.set(.42, .12, 0); a.tail.rotation.set(.7, 0, -.45); shot('tuss', a.r, 1.36, .5); shot('kotte', b.r, 1.15, .6); shot('kista', G.chest().g, 1.1, .5); for (const k in SAK) shot(k, G.mesh(G.itemGeo[k]), 1.1); shot('stjarnplanka', G.mesh(G.geo.stjarnplanka), 1.1, .35);
  { const f = G.raven(); f.wing.forEach(w => f.body.remove(w)); f.body.rotation.x = -.25; f.head.rotation.x = .25; shot('flinga', f.r, 1.2, .7); const j = G.boy(); j.r.remove(j.lL, j.lR); j.body.remove(j.cape, j.aL, j.aR); j.lids.visible = false; shot('jag', j.r, 1.3, .4); const l = G.storaLyktan(); l.g.remove(l.lit, ...l.run); shot('stora', l.g, 1.05, .4); icons.ritning = G.ritning(); icons.karta = G.bergkarta(); const p = G.stolplykta(); p.remove(p.gl); p.add(G.mesh(G.geo.post)); shot('stolpe', p, 1.15); const x = G.haxa().head; x.parent.remove(x); x.position.set(0, 0, 0); { const g = new THREE.Group(); g.add(x); x.rotation.x = -.5; shot('murkla', g, 1.3, .3); } shot('pulver', G.mesh(G.geo.pulver), 1.1); } G.U.uDap.value = 1;
}
makeIcons();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .5, 130), fog = scene.fog = new THREE.Fog(0x445560, 24, 74); scene.background = fog.color; G.WU.fogC.value = fog.color;
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x333322, 1), fireL = new THREE.PointLight(0xff8b3a, 0, 15, 1.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 110 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.intensity = .86; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; fireL.position.set(0, heightAt(0, 0) + 1, 0); scene.add(sun, sun.target, hemi, fireL);
const natur = G.nature(), marker = [G.ground(), G.water()]; scene.add(...marker, natur); const grass = G.grass(touch ? 15000 : 25000); scene.add(grass);
const fxA = new G.Particles(420, true), fxN = new G.Particles(260, false); scene.add(fxA.o, fxN.o);
// läger
const hamC = V(W.CAMP.hammock[0], 0, W.CAMP.hammock[1]); hamC.y = heightAt(hamC.x, hamC.z); const ham = G.hammock(); ham.position.copy(hamC); ham.rotation.y = Math.PI / 4; scene.add(ham); [-.8, 0, .8].forEach(k => W.addCircle(hamC.x + k * .7, hamC.z - k * .7, .3));
const fire = G.campfire(); fire.g.position.y = heightAt(0, 0); scene.add(fire.g); W.addCircle(0, 0, .6);
const stump = G.mesh(G.geo.hill, G.M.trunk); stump.position.set(3.6, heightAt(3.6, 1.6), 1.6); scene.add(stump); W.addCircle(3.6, 1.6, .35); const axeProp = G.mesh(G.geo.axe); axeProp.position.set(3.62, stump.position.y + .78, 1.6); axeProp.rotation.set(2.6, .6, 0); axeProp.visible = false; scene.add(axeProp);
const chest = G.chest(); chest.g.position.set(CHEST[0], heightAt(...CHEST), CHEST[1]); chest.g.rotation.y = .55; chest.t = 0; scene.add(chest.g); W.addCircle(...CHEST, .45);
const ruin = G.ruin(); ruin.g.position.set(5.5, heightAt(5.5, -6), -7); scene.add(ruin.g); W.addRect(3.2, -8.8, 7.8, -5.2); W.addCircle(8.4, -7.5, .6);
const bo = G.gammaltTrad(); bo.g.position.set(W.BO.x, heightAt(W.BO.x, W.BO.z), W.BO.z); scene.add(bo.g); const torn = G.storaLyktan(); torn.g.position.set(W.TORN.x, heightAt(W.TORN.x, W.TORN.z), W.TORN.z); scene.add(torn.g); scene.add(G.kallor()); for (const q of W.STREAMS) W.addCircle(...q.p[0], .9);
// Häxan Murkla står bakom sin kittel vid bäckens källa och tittar ner mot dalen
const KI = V(W.HAX.x + .3, 0, W.HAX.z + .3), HX = V(KI.x - .98, 0, KI.z + .42), HA = Math.atan2(KI.x - HX.x, KI.z - HX.z), hax = G.haxa(), kit = G.kittel(); HX.y = heightAt(HX.x, HX.z); KI.y = heightAt(KI.x, KI.z); hax.r.position.copy(HX); hax.r.rotation.y = HA; kit.g.position.copy(KI); kit.orter.position.set(-1.9, heightAt(KI.x - 1.9, KI.z - 1.5) - KI.y, -1.5); kit.orter.rotation.y = Math.PI / 4 + .12; kit.lada.position.set(.5, heightAt(KI.x + .5, KI.z - 2.2) - KI.y, -2.2); kit.lada.rotation.y = Math.PI / 4 - .2; scene.add(hax.r, kit.g); W.addCircle(KI.x, KI.z, .62); W.addCircle(HX.x, HX.z, .4); W.addCircle(KI.x - 1.9, KI.z - 1.5, .5); W.addCircle(KI.x + .5, KI.z - 2.2, .5);
const lampor = new Map(); function lampa(i, on = true) { let l = lampor.get(i); if (!on) { if (l) scene.remove(l); lampor.delete(i); return; } if (l) return; const p = POST[i]; l = G.stolplykta(); l.position.set(p.x, p.y, p.z); l.scale.setScalar(p.s); scene.add(l); lampor.set(i, l); }
const cab = G.cabin(); cab.g.position.set(5.5, heightAt(5.5, -6), -7); scene.add(cab.g); const lant = G.lanterns(); scene.add(lant.g);
const rGlow = []; W.props.menhir.forEach((m, i) => { if (i % 2) return; const g = G.glow(0x66ffd9, 1.7, .4); g.position.set(m.x, m.y + 1.3 * m.s, m.z); scene.add(g); rGlow.push(g); });
// markeringar
const flat = (t, c, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 5; scene.add(m); return m; };
const ringT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); })(), ring = flat(ringT, 0xffe3a0, 1), trust = flat(ringT, 0x9dffb0, 1);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12, .5, 7, 14, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: G.U.uT }, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float t; void main(){ gl_FragColor=vec4(1.,.82,.42,pow(1.-h,1.7)*(.3+.07*sin(t*3.))); }' })); beam.visible = false; scene.add(beam);

// ================= Saker i världen =================
const live = new Map(), loot = [];
function spawn(it) {
  let o; const y = it.y; if (it.kind === 'log') { o = G.mesh(G.geo.fallen, G.M.rock); } else if (it.kind === 'fynd') { o = G.mesh(it.grav ? G.geo.stjarnplanka : G.itemGeo[it.type]); o.scale.setScalar(it.type === 'planka' ? 1.15 : 1.3); const g = G.glow(0xffe2a0, 1.8, .45); g.position.y = .3; o.add(g); if (it.grav) { o.rotation.z = 1; o.position.y = .1; const q = new THREE.Group(); q.add(o, G.mesh(G.geo.mound, G.M.rock)); o = q; } } else if (it.kind === 'dig') o = G.mesh(G.geo.mound, G.M.rock); else if (it.kind === 'birch') { o = G.mesh(G.geo.barkpatch, G.M.prop); it.a = Math.PI / 4; o.scale.setScalar(it.s); } else if (it.kind === 'tree') { o = G.glow(it.type === 'fjader' ? 0xbfe6ff : 0xffb545, 1.5, .85); o.position.set(it.x + 1.1, y + 4.7 * it.s, it.z + 1.1); }
  else { o = G.mesh(G.itemGeo[it.type]); o.scale.setScalar(it.type === 'vass' ? 1.25 : 1.15); if (it.type === 'svamp') { const g = G.glow(0x4fffe0, 1.7, .4); g.position.y = .3; o.add(g); } }
  if (it.kind !== 'tree') { o.position.set(it.x, y, it.z); o.rotation.y = it.a; if (it.kl && !it.ner) { const [x, z] = W.till(W.BRYGGA[0] + .1, W.BRYGGA[2] - .5); o.position.set(x, 0, z); } } it.o = o; live.set(it.id, it); scene.add(o);
}
function drop(type, x, y, z, src, dx = 0, dz = 0) { const o = G.mesh(G.itemGeo[type]); o.position.set(x, y, z); scene.add(o); loot.push({ type, o, x, z, vy: 1.5, dx, dz, src, t: 0 }); }
function remove(it) { if (!live.has(it.id)) return; live.delete(it.id); borta(it.id); scene.remove(it.o); if (it.kind === 'log') W.removeSolid(it.x, it.z); if (Tuss.task?.it === it) Tuss.found(); }
// Skogen växer igen: timmar i spelet innan en sak är tillbaka på sin plats, när pojken inte ser på
const VAXER = { svamp: 14, ved: 20, vass: 22, sten: 26, naver: 34, timmer: 34, kada: 34, fjader: 44, stjarna: 52 }, nu = () => S.day * 24 + S.t, borta = id => { S.gone.push(id); S.when[id] = nu(); };
function vax() { S.gone = S.gone.filter(id => { const it = W.items[id], h = VAXER[it?.type]; if (!h) return true; if (S.when[id] == null) S.when[id] = nu(); if (nu() - S.when[id] < h || dist(it, P) < 32) return true; delete S.when[id]; if (!live.has(id)) { if (it.kind === 'log') W.addCircle(it.x, it.z, .55); spawn(it); } return false; }); }
function gain(type, n = 1, pos) {
  if (type === S.sokT) { S.sok = 0; S.sokSagt = 0; flNolla(); }
  S.bag[type] = (S.bag[type] || 0) + n; sfx.pick(); if (type === 'svamp') { S.glim = Math.min(100, S.glim + 12); glimFx(12, P); }
  const p = pos || P.pos; for (let i = 0; i < 9; i++) fxA.emit(p.x, p.y + .4, p.z, rand(-1, 1), rand(1, 2.6), rand(-1, 1), .8, .16, 0xffd98a, 1, -2);
  const d = document.createElement('div'); d.className = 'gain'; d.innerHTML = `<img src="${icons[type]}" alt=""><b>+${n} ${ITEM[type][0]}</b>`; $('gains').append(d); setTimeout(() => d.remove(), 1900);
  hud(); const g = goal(S.track); if (type === 'fjader' && !S.tips.includes('fjader')) { S.tips.push('fjader'); say('Jag', 'En fjäder av silver, och den klingar. Vem sover högst upp i granarna och tappar sådana?'); } else if (type === 'svamp' && S.fag === 1 && slackt() && have('svamp') >= slackt() && have('svamp') - n < slackt()) say('', 'Nu räcker lyktsvamparna. Gå till stolparna vid korpträdet och tryck på dem.'); else if (g?.cost && open(g) && !missing(g).length && g.cost[type] && have(type) - n < g.cost[type]) { fri('Allt är samlat', g.name, gor(g)[3] || '', 'redo'); sfx.magic(); }; save();
}

// ================= Rörelse =================
class Mover {
  constructor(x, z, v) { this.pos = V(x, heightAt(x, z), z); this.v = v; this.a = .8; this.sp = 0; this.ph = 0; this.path = null; this.r = .28; }
  get x() { return this.pos.x; } get z() { return this.pos.z; }
  go(x, z, range = .15, cb) { const p = W.findPath(this.x, this.z, x, z); if (!p) return false; this.path = p; this.goal = { x, z, range, cb }; this.stuck = 0; return true; }
  stop() { this.path = null; this.goal = null; }
  turn(x, z, dt, k = 10) { let d = Math.atan2(x - this.x, z - this.z) - this.a; d = Math.atan2(Math.sin(d), Math.cos(d)); this.a += d * Math.min(1, dt * k); }
  move(dx, dz, sp, dt) { const wet = W.depthAt(this.x, this.z), s = sp * (1 - Math.min(.4, wet * .9)); const [x, z] = W.slide(this.x, this.z, this.x + dx * s * dt, this.z + dz * s * dt, this.r); const m = Math.hypot(x - this.x, z - this.z) / dt; this.pos.x = x; this.pos.z = z; this.want = sp; return m; }
  step(dt) {
    let m = 0; if (this.path) {
      const g = this.goal; if (Math.hypot(g.x - this.x, g.z - this.z) < g.range) { this.stop(); g.cb?.(); }
      else { const [x, z] = this.path[0], d = Math.hypot(x - this.x, z - this.z); if (d < .22) { this.path.shift(); if (!this.path.length) { this.stop(); if (g.range < .3 || Math.hypot(g.x - this.x, g.z - this.z) < g.range + 1.3) g.cb?.(); } } else { this.turn(x, z, dt); m = this.move((x - this.x) / d, (z - this.z) / d, Math.min(this.v, d * 9), dt); if (m < .4) { if ((this.stuck += dt) > .7) { this.stop(); if (Math.hypot(g.x - this.x, g.z - this.z) < g.range + 1.3) g.cb?.(); } } else this.stuck = 0; } }
    }
    if (this.dir) { const [x, z, s] = this.dir; this.turn(this.x + x, this.z + z, dt, 12); m = this.move(x, z, this.v * s, dt); }
    this.sp += (m - this.sp) * Math.min(1, dt * 12); const o = this.ph; this.ph += this.sp * dt * (this.stride || 2.3); this.footfall = Math.floor(o / Math.PI) !== Math.floor(this.ph / Math.PI) && this.sp > .5;
    this.pos.y += (heightAt(this.x, this.z) - this.pos.y) * Math.min(1, dt * 18);
  }
}
// Räddning: vill pojken gå men kommer ingenstans i en grop, kliver han själv upp på fast mark
const radd = { t: 0, vill: 0, x: 0, z: 0, hopp: null };
function raddStep(dt) {
  if (P.path) radd.vill = 1.2; const h = radd.hopp; if (h) { h.t = Math.min(1, h.t + dt / .55); const k = h.t * h.t * (3 - 2 * h.t); P.pos.set(lerp(h.a.x, h.b[0], k), lerp(h.a.y, heightAt(...h.b), k) + Math.sin(k * 3.14) * .5, lerp(h.a.z, h.b[1], k)); P.sp = 2; if (h.t === 1) radd.hopp = null; return true; }
  if (mode !== 'play' || P.act || !(P.dir || P.path || radd.vill > 0)) { radd.t = 0; radd.x = P.x; radd.z = P.z; return; } radd.vill -= dt;
  if (Math.hypot(P.x - radd.x, P.z - radd.z) > .8) { radd.t = 0; radd.x = P.x; radd.z = P.z; } else if ((radd.t += dt) > .9) { radd.t = 0; const b = W.fast(P.x, P.z); if (b) { P.stop(); radd.hopp = { t: 0, a: P.pos.clone(), b }; } }
}
let tired = false, stro = 0; const front = [Math.SQRT1_2, Math.SQRT1_2]; let mode = 'title', tT = 0;
const P = new Mover(-4.6, .1, 4.3), B = G.boy(); scene.add(B.r);
P.act = null; P.still = 0; P.do = (type, dur, hits, onHit, done) => { P.stop(); P.act = { type, t: 0, dur, hits, n: 0, onHit, done }; };
// Sitta på stockarna vid brasan. P står på marken vid stocken, bara figuren sänks ner. Allt som får honom att röra sig reser honom upp
const SITS = [[0, 1.9, .25], [-1.75, .7, 1.3]].map(([x, z, r]) => { const s = x * Math.sin(r) + z * Math.cos(r) > 0 ? -1 : 1, n = [Math.sin(r) * s, Math.cos(r) * s]; return { x, z, n, u: [Math.cos(r), -Math.sin(r)], a: Math.atan2(...n) }; });
let satt = null, sattK = 0;
function sattDig(s) {
  if (satt === s) return; if (!P.go(s.x + s.n[0] * .5, s.z + s.n[1] * .5, .35, () => {
    satt = s; sfx.step(false); if (!Tuss.task && !Tuss.lek && dist(Tuss, P) < 9) Tuss.go(s.x + s.u[0] * 1.15 + s.n[0] * .35, s.z + s.u[1] * 1.15 + s.n[1] * .35, .25);
  })) sfx.no();
}
function sattPose(dt, t) {
  if (satt && (mode !== 'play' || P.path || P.dir || P.act || dist(P, satt) > 1.2)) satt = null;
  if (satt) { const m = Math.min(1, dt * 7); P.pos.x += (satt.x - P.x) * m; P.pos.z += (satt.z - P.z) * m; P.turn(P.x + satt.n[0], P.z + satt.n[1], dt, 9); }
  sattK += ((satt ? 1 : 0) - sattK) * Math.min(1, dt * (satt ? 6 : 10)); if (sattK < .01) return; const w = sattK, till = (o, x, z) => { o.rotation.x = lerp(o.rotation.x, x, w); if (z != null) o.rotation.z = lerp(o.rotation.z, z, w); };
  // ibland sträcker han händerna mot värmen
  const u = t % 15, v = has('brasa') ? smooth(4, 5, u) * smooth(11, 10, u) : 0, gn = Math.sin(t * 2.4) * .05;
  B.r.position.y = lerp(B.r.position.y, fire.g.position.y - .27, w); B.body.rotation.x = lerp(B.body.rotation.x, .05 + v * .14, w);
  till(B.lL, -1.42, .1); till(B.lR, -1.42, -.1); till(B.lL.f, 1.3 + gn); till(B.lR.f, 1.3 - gn);
  till(B.aL, lerp(-.5, -1.15 + gn, v), lerp(.02, -.08, v)); till(B.aR, lerp(-.5, -1.15 - gn, v), lerp(-.02, .08, v)); till(B.aL.f, lerp(-.75, -.3, v)); till(B.aR.f, lerp(-.75, -.3, v));
}
function boyAnim(dt, t) {
  const k = clamp(P.sp / 4.3), s = Math.sin(P.ph), c = Math.cos(P.ph), a = P.act; B.r.position.copy(P.pos); B.r.rotation.set(0, P.a, 0);
  B.lL.rotation.x = s * .95 * k; B.lR.rotation.x = -s * .95 * k; B.aL.rotation.set(-s * .85 * k + Math.sin(t * 1.6) * .03, 0, .13); B.aR.rotation.set(s * .85 * k - Math.sin(t * 1.6) * .03, 0, -.13); B.body.position.y = .62 + Math.abs(c) * .05 * k + Math.sin(t * 1.8) * .006; B.body.rotation.set(k * .16, s * .1 * k, 0); B.head.rotation.set(-.1 * k - .28 * (1 - k), Math.sin(t * .45) * .35 * (1 - k), 0); { const g = (Math.abs(c) - .5) * .05 * k + Math.sin(t * 1.8) * .006; B.body.scale.set(1 - g * .6, 1 + g, 1 - g * .6); } B.flow(t, k); const eb = .25 + k * 1.05; B.aL.f.rotation.set(-eb - Math.max(0, -s) * .3 * k, 0, 0); B.aR.f.rotation.set(-eb - Math.max(0, s) * .3 * k, 0, 0); B.lL.f.rotation.x = .06 + k * (.25 + Math.max(0, c) * 1.25); B.lR.f.rotation.x = .06 + k * (.25 + Math.max(0, -c) * 1.25); if (tired) { B.body.rotation.x += .22; B.head.rotation.x += .28; }
  sattPose(dt, t);
  if (whK > .01 && !a) { B.aR.rotation.x = lerp(B.aR.rotation.x, -1.15, whK); B.aR.rotation.z = lerp(B.aR.rotation.z, .38, whK); B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -1.75, whK); B.head.rotation.y *= 1 - whK; B.head.rotation.z = Math.sin(t * 4.4) * .07 * whK; } else B.head.rotation.z = 0;
  if (stro > 0 && !a) { const w = smooth(0, .18, .75 - stro) * smooth(0, .25, stro); B.aR.rotation.x = lerp(B.aR.rotation.x, -2.75, w); B.aR.rotation.z = lerp(B.aR.rotation.z, .2, w); B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -.15, w); B.head.rotation.x -= .25 * w; }
  const bl = t % 3.7 < .12; B.cape.visible = true; B.eyes.visible = !bl; B.lids.visible = bl; B.axe.visible = false; if (!a) return;
  a.t += dt; const n = Math.min(a.hits, Math.floor(a.t / a.dur * a.hits)), f = (a.t / a.dur * a.hits) % 1; if (n > a.n) { a.n = n; a.onHit?.(); }
  if (a.type === 'chop') { B.axe.visible = has('yxa'); B.aL.f.rotation.x = B.aR.f.rotation.x = -.35; const w = f < .62 ? smooth(0, .62, f) : 1 - smooth(.62, .8, f); B.aR.rotation.set(-.4 - w * 2.4, 0, .25); B.aL.rotation.set(-.4 - w * 2.3, 0, -.35); B.body.rotation.x = .42 - w * .55; } else if (a.type === 'lyft') { const w = smooth(.1, .4, f) * (1 - smooth(.85, 1, f)), u = smooth(.35, .8, f); B.body.rotation.x = w * lerp(1.05, .1, u); B.aL.rotation.x = B.aR.rotation.x = -w * lerp(1.1, 1.75, u); B.aL.rotation.z = -.05; B.aR.rotation.z = .05; B.lL.rotation.x = B.lR.rotation.x = -.5 * w * (1 - u); B.lL.f.rotation.x = B.lR.f.rotation.x = .9 * w * (1 - u); } else if (a.type === 'peka') { const w = smooth(0, .16, f) * (1 - smooth(.8, 1, f)); B.aR.rotation.set(lerp(B.aR.rotation.x, -1.95 + Math.sin(a.t * 9) * .05, w), 0, lerp(-.13, .06, w)); B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -.04, w); B.aL.rotation.z = lerp(.13, .3, w); B.body.rotation.x = -.09 * w; B.body.rotation.y = .16 * w; B.head.rotation.set(-.3 * w, 0, 0); } else if (a.type === 'titta') { const w = smooth(0, .25, f) * (1 - smooth(.85, 1, f)); B.head.rotation.set(-.16 * w, 0, .16 * w); B.aR.rotation.x = lerp(B.aR.rotation.x, -1.0, w); B.aR.rotation.z = .3 * w; B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -2.1, w); } else if (a.type === 'kast') { const w = clamp(a.t / a.dur); B.aR.rotation.x = w < .45 ? smooth(0, .45, w) * 1.1 : lerp(1.1, -2.4, smooth(.45, .62, w)) * (1 - smooth(.75, 1, w)); B.body.rotation.x = -.15 + smooth(.4, .65, w) * .5 * (1 - smooth(.75, 1, w)); B.body.rotation.y = (1 - w) * -.4; } else if (a.type === 'pet') { B.body.rotation.x = .75; B.aR.rotation.x = -1.4 + Math.sin(a.t * 9) * .2; B.lL.rotation.x = -.5; B.lR.rotation.x = .3; } else { B.body.rotation.x = Math.sin(f * Math.PI) * .9; B.aL.rotation.x = B.aR.rotation.x = -1 * Math.sin(f * Math.PI); }
  if (a.t >= a.dur) { P.act = null; a.done?.(); }
}
const qLie = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(front[0], 0, front[1]), V(front[0], .16, -front[1]).normalize(), V(0, 1, 0)));
// Höften vilar i tygets lägsta del, ryggen och benen följer bågen upp
const lieAt = V(hamC.x, hamC.y + .94, hamC.z).addScaledVector(V(front[0], 0, -front[1]), -.12).addScaledVector(V(front[0], .16, -front[1]).normalize(), -.73);
const zs = Array.from({ length: 6 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.tex.zz, transparent: true, depthWrite: false, fog: false })); s.visible = false; s.i = i; scene.add(s); return s; }), zp = V(0, 0, 0);
function zzz(t, boy, dog) { for (const s of zs) { const d = s.i > 2; s.visible = d ? dog : boy; if (!s.visible) continue; const k = (t * (d ? .24 : .28) + s.i / 3 + d * .15) % 1; (d ? D : B).head.getWorldPosition(zp); s.position.set(zp.x + k * .32 + Math.sin(k * 7) * .05, zp.y + (d ? .28 : .3) + k * .75, zp.z - k * .32); s.scale.setScalar((d ? .11 : .13) + k * .15); s.material.rotation = Math.sin(k * 5 + s.i) * .22; s.material.opacity = Math.min(1, k * 6, (1 - k) * 3); } }
// Hängmattan gungar kring repens fästen, 1,75 m upp
const fwd = V(front[0], 0, front[1]), HIP = .73, SIT = .42; let hamR = -1; ham.rotation.order = 'YXZ';
function swing(a) { ham.rotation.x = a; ham.position.copy(hamC).addScaledVector(fwd, -1.75 * Math.sin(a)); ham.position.y += 1.75 * (1 - Math.cos(a)); }
const qSit = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 4), lieHip = lieAt.clone().addScaledVector(V(front[0], .16, -front[1]).normalize(), HIP), sitHip = V(hamC.x, hamC.y + .99, hamC.z).addScaledVector(fwd, .1), landAt = hamC.clone().addScaledVector(fwd, .5), standAt = hamC.clone().addScaledVector(fwd, 1.25); landAt.y = heightAt(landAt.x, landAt.z); standAt.y = heightAt(standAt.x, standAt.z);
const WAKE = 5.9;
function boyWake(dt, t) { // sätter sig upp, svänger benen över kanten, glider ner, går två steg och sträcker på sig
  const up = smooth(.7, 1.45, tT), turn = smooth(1.35, 2.15, tT), off = smooth(4.4, 4.9, tT), walk = clamp((tT - 4.9) / .75), st = smooth(1.9, 2.8, tT) * (1 - smooth(3.65, 4.35, tT)), wob = Math.sin((tT - 2.6) * 3.2) * st, mid = Math.sin(off * Math.PI), dg = Math.sin((tT - 2) * 3) * .1 * turn * (1 - st);
  P.a = Math.PI / 4; P.pos.lerpVectors(landAt, standAt, walk); P.pos.y = heightAt(P.x, P.z); P.sp = 1.5 * smooth(0, .15, walk) * (1 - smooth(.75, 1, walk)); P.ph = walk * 5.5; boyAnim(dt, t);
  const L = (o, k, v) => { o.rotation[k] = lerp(v, o.rotation[k], off); };
  L(B.body, 'x', lerp(lerp(.12, 1.1, up), .1, turn)); B.body.rotation.x += mid * .45; L(B.lL, 'x', lerp(-.33, -1.38 + dg, turn)); L(B.lR, 'x', lerp(-.38, -1.38 - dg, turn)); L(B.lL.f, 'x', lerp(.16, 1.2 - dg, turn)); L(B.lR.f, 'x', lerp(.1, 1.2 + dg, turn)); B.lL.f.rotation.x += mid * .25; B.lR.f.rotation.x += mid * .25;
  for (const [a, q] of [[B.aL, 1], [B.aR, -1]]) { L(a, 'x', lerp(lerp(-.42, -.1, up), .22, turn)); L(a, 'z', lerp(q * .12, q * .3, up)); L(a.f, 'x', lerp(lerp(-.95, -.5, up), -.2, turn)); L(a.f, 'z', q * -1.25 * (1 - up)); a.rotation.x = lerp(a.rotation.x, q > 0 ? -2.95 : -2.6, st); a.rotation.z = lerp(a.rotation.z, q * (q > 0 ? .16 : .5) + wob * .07, st); a.f.rotation.x = lerp(a.f.rotation.x, q > 0 ? -.2 : -1.75, st); }
  B.body.rotation.x -= st * .24; B.body.rotation.z = st * -.1 + wob * .05; L(B.head, 'x', lerp(.12, -.05, up)); B.head.rotation.x -= st * .2; B.head.rotation.z = st * .2; L(B.head, 'y', .35 * (1 - up)); const bl = tT < .5 || st > .3 || (tT > .62 && tT < .74) || (tT > 4.5 && tT < 4.6); B.lids.visible = bl; B.eyes.visible = !bl;
  const cs = lerp(.4, 1, off); B.cape.visible = up > .6; B.cape.scale.y = cs; B.cape.position.y = .385 * (1 - cs);
  const hip = V(0, 0, 0).lerpVectors(lieHip, sitHip, turn); hip.y += Math.sin(turn * Math.PI) * .07; hip.lerp(V(P.x, P.pos.y + HIP, P.z), off); hip.y -= smooth(.6, .9, off) * (1 - smooth(4.85, 5.1, tT)) * .06;
  B.r.quaternion.copy(qLie).slerp(qSit, turn); B.r.position.copy(hip).sub(V(0, HIP, 0).applyQuaternion(B.r.quaternion));
  if (tT < 4.5) swing(SIT * turn + Math.sin(turn * Math.PI) * .05 + wob * .02); else if (hamR === -1) hamR = 0;
}
function boySleep(t) { const rk = .035 * Math.sin(t * .9) * (mode === 'title' ? 1 : 1 - smooth(0, .6, tT)); swing(rk); B.r.position.copy(lieAt).addScaledVector(fwd, -.86 * Math.sin(rk)); B.r.quaternion.copy(qLie); B.aL.f.rotation.set(-.9, 0, -1.25); B.aR.f.rotation.set(-1.05, 0, 1.2); B.lL.f.rotation.x = .16; B.lR.f.rotation.x = .1; B.lids.visible = true; B.eyes.visible = false; B.lL.rotation.set(-.33, 0, 0); B.lR.rotation.set(-.38, 0, 0); B.aL.rotation.set(-.42, 0, .12); B.aR.rotation.set(-.42, 0, -.12); B.body.scale.z = 1 + Math.sin(t * 1.5) * .035; B.head.rotation.set(.12, .35, 0); B.body.rotation.set(.12, 0, 0); B.cape.visible = false; }

// ---------- Tuss ----------
const D = G.dog(); scene.add(D.r); const Tuss = new Mover(-4.9, 1.5, 5.4); Tuss.stride = 2.6; Tuss.r = .2; Tuss.pose = 'lie'; Tuss.k = 1; Tuss.idle = 0;
Object.assign(Tuss, {
  seek(it, quiet) { this.task = { it, ph: 'go' }; this.stop(); if (!this.go(it.x, it.z, it.kind === 'tree' ? 1.6 : 1.1, () => this.arrive())) this.task = null; if (!quiet) { sfx.whistle(); setTimeout(sfx.bark, 420); } },
  arrive() { const T = this.task; if (!T) return; T.ph = 'wait'; T.t = 0; sfx.bark(); if (T.it.kind === 'dig' || T.it.grav) { if (poor(COST.dig, 'att Tuss ska gräva')) { this.task = null; cool = 8; } else T.ph = 'dig'; } },
  found() { this.task = null; this.stop(); scent = null; cool = 3.5; },
});
// När pojken stått still en stund leker Tuss ibland för sig själv innan han somnar: jagar svansen, kastar pinne åt sig själv eller jagar en glimmerfluga.
const fluga = G.glow(0xfff0a0, .42, 0), LEK = { svans: 5.4, pinne: 8, fluga: 8.1 }, lw = { svans: 0, pinne: 0, fluga: 0 }; scene.add(fluga); Tuss.lek = null; Tuss.kvar = 1; Tuss.gait = 0; let lekDir = 1, lekHop = 0, lekSist = '';
// lekplats: en bit från pojken men kvar i bild (på en smal skärm oftast ovanför eller nedanför honom)
const lekOk = (x, z) => { if (W.blocked(x, z)) return false; const [X, Y] = project(x, heightAt(x, z) + .3, z); return X > 45 && X < innerWidth - 45 && Y > 130 && Y < innerHeight - 150; };
const lekPlats = () => { for (const q of [3.1, 2.7, 2.3]) { let b = null, m = 99; for (let i = 0; i < 16; i++) { const a = i * .3927, x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q, d = dist(Tuss, { x, z }) + rand(0, 1.5); if (d < m && lekOk(x, z)) { m = d; b = { x, z }; } } if (b) return b; } return null; };
const pinne = new THREE.Mesh(new THREE.CylinderGeometry(.025, .034, .64, 7), new THREE.MeshLambertMaterial({ color: 0x9a6a3c })); pinne.castShadow = true; pinne.visible = false; pinne.k = 0; scene.add(pinne); const pq = new THREE.Quaternion(), pz = V(0, 0, 1);
const flyTo = () => { let b = null, m = -9; for (let i = 0; i < 14; i++) { const a = rand(0, 6.28), x = Tuss.x + Math.sin(a) * 1.25, z = Tuss.z + Math.cos(a) * 1.25, d = dist(P, { x, z }), v = -Math.abs(d - 2.9) - (lekOk(x, z) ? 0 : 3) + rand(0, .4); if (v > m) { m = v; b = V(x, 0, z); } } return b; };
function lek(k) { if (!k) { const v = Object.keys(LEK).filter(n => n !== lekSist); k = v[Math.random() * v.length | 0]; } lekSist = k; Tuss.lek = { k, t: 0, n: 0 }; lekDir = Math.random() < .5 ? 1 : -1; const p = Tuss.lek, s = lekPlats(); if (!s) { Tuss.lek = null; return; } if (dist(Tuss, s) > .4 && Tuss.go(s.x, s.z, .2, () => lekStart(p))) p.ut = Tuss.goal; else lekStart(p); }
function lekStart(p) { p.ut = null; if (p.k === 'fluga') { p.to = flyTo(); fluga.position.copy(p.to); fluga.position.y = Tuss.pos.y + 2; } }
function lekStep(dt, t) { if (!$('slut').hidden) { Tuss.lek = null; Tuss.idle = Math.min(Tuss.idle, 8); }
  Tuss.gait = 0; lekHop = 0; if (P.still < .1) { const x = Math.random(); Tuss.kvar = x < .25 ? 0 : x < .7 ? 1 : 2; }
  let p = Tuss.lek; if (p && (Tuss.task || (p.ut ? Tuss.goal !== p.ut : Tuss.path) || mode !== 'play' || P.act || P.sp > 1)) { if (p.ut && Tuss.goal === p.ut) Tuss.stop(); p = Tuss.lek = null; }
  if (!p && mode === 'play' && !Tuss.task && !Tuss.path && Tuss.idle > 6 && Tuss.idle < 9 && Tuss.kvar > 0) { Tuss.kvar--; lek(); p = Tuss.lek; }
  if (p?.ut) p = null; // på väg till lekplatsen
  if (p) {
    p.t += dt; const u = p.t;
    if (p.k === 'svans') { const h = u % 2.7, e = smooth(0, .35, h) * (1 - smooth(1.9, 2.4, h)); if (u - dt < 2.7 && u >= 2.7) lekDir *= -1; Tuss.a += lekDir * 7 * e * dt; Tuss.move(Math.sin(Tuss.a), Math.cos(Tuss.a), 1.3 * e, dt); Tuss.ph += dt * 15 * e; Tuss.gait = 2.6 * e; }
    else if (p.k === 'fluga') { const h = u % 2.7, n = u / 2.7 | 0; Tuss.turn(fluga.position.x, fluga.position.z, dt, 7);
      if (h > 1.5 && h < 2) { if (p.n === n) { p.n++; sfx.step(0); p.dx = Math.sin(Tuss.a); p.dz = Math.cos(Tuss.a); } const j = (h - 1.5) / .5; lekHop = Math.sin(j * Math.PI) * .42; Tuss.move(p.dx, p.dz, 2, dt); if (j > .45 && p.m !== n) { p.m = n; p.to = flyTo(); } } }
    if (u > LEK[p.k]) { Tuss.lek = null; Tuss.idle = 2.6; }
  }
  { const on = p?.k === 'fluga', o = fluga.material; o.opacity += ((on ? .95 : 0) - o.opacity) * Math.min(1, dt * 4); fluga.visible = o.opacity > .02; if (fluga.visible) { const f = fluga.position, y = Tuss.pos.y + (on ? .75 : 3), b = Math.min(1, dt * 5); if (on) { f.x += (p.to.x + Math.sin(t * 5) * .16 - f.x) * b; f.z += (p.to.z + Math.cos(t * 4.1) * .16 - f.z) * b; } f.y += (y + Math.sin(t * 7) * .12 - f.y) * Math.min(1, dt * (on ? 5 : 1.5)); if (Math.random() < dt * 12) fxA.emit(f.x, f.y, f.z, rand(-.1, .1), -.2, rand(-.1, .1), .7, .09, 0xffe08a, .8); } }
}
function lekPose(dt, t) {
  const p = Tuss.lek?.ut ? null : Tuss.lek; for (const n in lw) lw[n] += ((p?.k === n) - lw[n]) * Math.min(1, dt * 6);
  const sv = lw.svans * Math.min(1, Tuss.gait) * lekDir, h = p?.k === 'fluga' ? p.t % 2.7 : 9, bow = lw.fluga * smooth(.2, .6, h) * (1 - smooth(1.42, 1.56, h));
  // pinnen: ruska 0-1 s, ta sats, kasta vid 1,35 och fånga vid 2,3 med ett litet skutt
  const c = p?.k === 'pinne' ? p.t % 2.65 : 9, w = lw.pinne, rusk = w * smooth(.1, .25, c) * (1 - smooth(.85, 1, c)), sats = w * smooth(1, 1.2, c) * (1 - smooth(1.24, 1.34, c)), upp = w * smooth(1.26, 1.36, c) * (1 - smooth(2.28, 2.45, c)), hop = lekHop + (c > 2.05 && c < 2.5 ? Math.sin((c - 2.05) / .45 * Math.PI) * .2 * w : 0);
  D.head.rotation.y += sv * 1.05 + Math.sin(t * 24) * .5 * rusk; D.head.rotation.z = Math.sin(t * 24 + .7) * .2 * rusk; D.body.rotation.y = sv * .34 + bow * Math.sin(t * 15) * .13 - Math.sin(t * 24) * .07 * rusk; D.tail.rotation.y = -sv * .9;
  D.r.position.y += hop; D.body.rotation.x += bow * .42 - hop * .9 + sats * .2; D.body.position.y -= bow * .1 + sats * .05; D.head.rotation.x += sats * .5 - upp * .75 - bow * .5; if (bow > .2 || w > .5) D.tail.rotation.z = Math.sin(t * 20) * .7;
  D.legs.forEach((l, i) => { const f = i < 2; l.rotation.x += f ? -bow * .95 - hop * 2.2 : hop * 2.4; if (f) { l.position.y -= bow * .2; l.position.z += bow * .06; } });
  pinne.k += ((c < 9) - pinne.k) * Math.min(1, dt * 9); pinne.visible = pinne.k > .03; if (pinne.visible) {
    if (c < 9) { D.head.updateWorldMatrix(true, false); D.head.localToWorld(pinne.position.set(0, .02, .215)); D.head.getWorldQuaternion(pinne.quaternion); const u = clamp((c - 1.3) / .98), fly = u > 0 && u < 1; if (fly) pinne.position.y += 4 * u * (1 - u) * 1.15; pinne.quaternion.multiply(pq.setFromAxisAngle(pz, Math.PI / 2 + (fly ? u * Math.PI * 4 : 0))); D.tongue.visible = false; }
    else pinne.position.y = Math.max(Tuss.pos.y + .03, pinne.position.y - dt * 2.5); pinne.scale.setScalar(Math.max(.01, pinne.k)); }
}
function dogStep(dt, t) {
  const T = Tuss.task, d = dist(Tuss, P); Tuss.dir = null; Tuss.idle += dt; Tuss.v = mode === 'wake' ? 1.9 : 5.4;
  if (T) { if (T.ph === 'go' && d > 32) { Tuss.task = null; Tuss.stop(); cool = 2; } else if (T.ph === 'go' && !T.live && !Tuss.path) { T.f = (T.f || 0) + 1; if (T.f > 3 || !Tuss.go(T.it.x, T.it.z, T.it.kind === 'tree' ? 1.6 : 1.1, () => Tuss.arrive())) { Tuss.task = null; cool = 2; } }
    if (T.ph === 'go') { if (T.live && T.it.pos) { if ((T.re = (T.re || 0) - dt) < 0) { T.re = dist(Tuss, T.it) > 30 ? 4 : 1.2; Tuss.go(T.it.x, T.it.z, 4, () => { Tuss.task = null; sfx.bark(); say('Tuss', 'Voff! Något rödbrunt kilar runt här. Stå stilla när du är nära.'); }); } } if (d > LEASH) { Tuss.v = .001; Tuss.stuck = 0; Tuss.turn(P.x, P.z, dt, 6); if (Math.random() < dt * .4) sfx.bark(); } }
    if (T.ph === 'wait' && d > 20) { Tuss.task = null; cool = 5; } else if (T.ph === 'wait') { T.t += dt; Tuss.turn(P.x, P.z, dt, 5); if (T.t > 3.2) { T.t = 0; if (d < 26) sfx.bark(); } }
    if (T.ph === 'dig' && tired) { Tuss.task = null; weak(true); } else if (T.ph === 'dig') { T.t += dt; Tuss.turn(T.it.x, T.it.z, dt); if (Math.random() < dt * 22) fxN.emit(T.it.x, T.it.y + .1, T.it.z, -Math.sin(Tuss.a) * rand(1, 2.5) + rand(-.6, .6), rand(1.5, 3), -Math.cos(Tuss.a) * rand(1, 2.5) + rand(-.6, .6), .7, .22, 0x6b5138, .9, -8); if ((T.s = (T.s || 0) + dt) > .22) { T.s = 0; sfx.dig(); } if (T.t > 2.4) { const it = T.it; pay(COST.dig, Tuss); Tuss.task = null; if (it.grav) { sfx.magic(); burst(it.x, it.y, it.z, 0xffdf80); remove(it); return hittat(it); } live.delete(it.id); scene.remove(it.o); drop(it.type, it.x, it.y + .2, it.z, it.id, .8, .8); sfx.magic(); burst(it.x, it.y, it.z, 0xffdf80); say('Tuss', 'Voff! En stjärnskärva, djupt nere i jorden.'); } }
  } else if (mode === 'play') { if (d > 24) { const s = spot(P, 1.8); summon(Tuss, s); } else if (d > (Tuss.lek ? 5 : 3.4) && (roam -= dt) < 0 && (!Tuss.path || (Tuss.re = (Tuss.re || 0) - dt) < 0)) { Tuss.re = .5; const a = P.a + 2.5; Tuss.go(P.x + Math.sin(a) * 1.7, P.z + Math.cos(a) * 1.7, .5); Tuss.idle = 0; } if (d < 7) Tuss.v = Math.max(2.2, P.sp * 1.12); if (!Tuss.path && Tuss.idle > 1 && !Tuss.lek) Tuss.turn(P.x, P.z, dt, 3); }
  lekStep(dt, t); Tuss.step(dt); const pose = mode === 'title' ? 'lie' : Tuss.lek ? 'up' : Tuss.sp > .4 || (T && T.ph === 'dig') ? 'up' : T?.ph === 'wait' ? 'sit' : Tuss.idle > 14 ? 'lie' : Tuss.idle > 2.5 ? 'sit' : 'up'; if (Tuss.sp > .4) Tuss.idle = 0;
  const q = D.q ||= { sit: 0, lie: 1 }; for (const n of ['sit', 'lie']) q[n] += ((pose === n) - q[n]) * Math.min(1, dt * 5); const k = clamp(Math.max(Tuss.sp, Tuss.gait) / 4), s = Math.sin(Tuss.ph), dig = T?.ph === 'dig';
  D.r.position.copy(Tuss.pos); D.r.rotation.y = Tuss.a; D.body.position.set(0, .46 - q.lie * .25 - q.sit * .06 + Math.abs(Math.cos(Tuss.ph)) * .05 * k, 0); D.body.rotation.x = -q.sit * .62 + (dig ? .35 : 0) + Math.cos(Tuss.ph) * .08 * k; D.legs.forEach((l, i) => { const f = i < 2, ph = i === 0 || i === 3 ? s : -s; l.rotation.x = ph * .95 * k + (f ? -q.lie * 1.45 : q.lie * 1.5 - q.sit * 1.25) + (dig && f ? Math.sin(t * 24 + i * 3) * .8 - .4 : 0); l.position.y = .4 - q.lie * .27 - (f ? 0 : q.sit * .2); l.position.z = (f ? .2 : -.24) + (f ? 0 : q.sit * .08); });
  const asleep = mode === 'title'; D.head.rotation.set(q.sit * .5 + (asleep ? .45 : Math.sin(t * .9) * .06) + (dig ? .4 : 0), asleep ? .35 : Math.sin(t * .6) * .3 * (1 - k), 0); D.head.position.y = .2 - (asleep ? .13 : 0); D.tail.rotation.set(q.lie * .5 + q.sit * .7, 0, asleep ? 0 : Math.sin(t * (T || k > .3 ? 15 : 7)) * .5); D.tongue.visible = !asleep && k < .2 && t % 9 < 5; { const st = Math.sin(Tuss.ph * 2 + .8) * .34 * k, ry = t % 5.3 < .35 ? Math.sin(t % 5.3 / .35 * Math.PI * 2) * .22 * (1 - k) : 0; D.eL.rotation.x = -k * .35 + st + ry; D.eR.rotation.x = -k * .35 + st; const g = asleep ? 0 : (Math.abs(Math.cos(Tuss.ph)) - .5) * .07 * k; D.body.scale.set(1 - g * .6, 1 + g, 1 - g * .6); } { const bl = asleep || q.lie > .9 && Tuss.idle > 24 || t % 4.3 < .13; D.lids.visible = bl; D.eyes.visible = !bl; } D.legs.forEach((l, i) => { const c = Math.cos(Tuss.ph) * (i === 0 || i === 3 ? 1 : -1); l.f.rotation.x = Math.max(0, -c) * 1.1 * k + (i < 2 ? 0 : q.sit * .2); }); if (asleep) D.body.scale.y = 1 + Math.sin(t * 1.9) * .03; lekPose(dt, t); { const u = t % 8.7; D.head.rotation.z += asleep || T?.ph === 'dig' ? 0 : smooth(0, .3, u) * smooth(2.1, 1.7, u) * .34 * q.sit * (Math.sin(t / 8.7 | 0) > 0 ? 1 : -1); }
}
const spot = (p, r) => { for (let i = 0; i < 20; i++) { const a = p.a + 2 + i * .7, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!W.blocked(x, z)) return { x, z }; } return p; };

// Tuss nosar hela tiden efter det valda. Först när något finns i närheten får han upp ett spår.
const LEASH = 10; let scent = null, cool = 4, roam = 0, barkT = 0, high = null;
const NOSE = 12, NOSE2 = 7, NOSEQ = 16; // meter: från pojken, från Tuss själv, för ekorrar
const wanted = () => S.sniff === 'ekorre' && friend('kotte') ? null : S.sniff || null, nm = k => k === 'ekorre' ? 'något som kan klättra' : k === 'lina' && !linor() ? 'ett spår' : SAK[k]?.[0] || ITEM[k][0].toLowerCase(), pic = k => icons[k === 'ekorre' ? 'kotte' : k];
// Har man letat i två minuter utan att hitta kan Tuss leta upp saken själv, hur långt bort den än är
const SOKTID = 120; let langt = false;
function behov() { const w = wanted(), g = goal(S.track), m = g?.cost && har(g) && open(g) ? missing(g).filter(k => k !== 'timmer' || has('yxa')) : []; return w && !(g?.cost?.[w] && !missing(g).includes(w)) ? w : m[0] || w; }
// bilden lyser bara när djuret kan hjälpa till med det man valt. Kotte: rätt sak i granen, eller korpträdet när det är valt uppdrag
const lyser = id => id === 'tuss' ? scent || langt : id === 'kotte' && !!high && (high === BO ? S.track === 'fagel' : high.type === behov());
const allaAv = k => k === 'ekorre' ? iStad() ? [] : wild : [...live.values()].filter(i => i.type === k && W.iStad(i.x) === iStad());
function sokStep(dt) {
  const k = behov(); if (k !== S.sokT) { S.sokT = k; S.sok = 0; S.sokSagt = 0; } if (k && !Tuss.task && S.sok < SOKTID) S.sok += dt;
  const l = !!k && S.sok >= SOKTID && !Tuss.task && allaAv(k).length > 0; if (l === langt) return; langt = l; hud();
  if (l && !S.sokSagt) { S.sokSagt = 1; sfx.woof(); if (!scent) say('Tuss', `Tuss tror att han vet var han kan hitta ${nm(k)}. Tryck på hans bild så springer han före.`); } 
}
function sokLangt() {
  const k = behov(), w = k === 'ekorre'; let b = null, m = 1e9;
  for (const it of allaAv(k).sort((a, c) => dist(a, P) - dist(c, P)).slice(0, 3)) { const v = W.findPath(P.x, P.z, it.x, it.z); if (!v) continue; let l = 0, o = P; for (const [x, z] of v) { l += Math.hypot(x - o.x, z - o.z); o = { x, z }; } l += Math.hypot(it.x - o.x, it.z - o.z) * 6; if (l < m) { m = l; b = it; } }
  if (!b) return say('Tuss', 'Tuss hittar ingen väg härifrån. Gå en bit och försök igen.');
  scent = null; if (w) { Tuss.task = { it: b, ph: 'go', live: true }; sfx.whistle(); setTimeout(sfx.bark, 200); } else Tuss.seek(b); hud(); say('Tuss', `Voff! Tuss springer före för att hitta ${nm(k)}. Följ efter!`);
}
function choose(k) { if (iStad() && ITEM[k]) return say('Tuss', `Tuss känner ingen doft av ${nm(k)} här i staden.`); S.sniff = k; scent = null; cool = 1.5; hud(); save(); say('Tuss', `Tuss nosar nu efter ${nm(k)}.${k === 'timmer' && !has('yxa') ? ' Du behöver en yxa för att hugga det.' : ' Gå runt så säger han till när han är nära.'}`); }
function scentStep(dt) {
  const type = wanted(), gone = scent && (scent.type !== type || (scent.live ? !wild.includes(scent.it) : !live.has(scent.it.id)) || dist(scent.it, P) > (scent.live ? NOSEQ : NOSE) + 3);
  if (gone) { scent = null; cool = 2; hud(); }
  if (scent) { if ((barkT -= dt) < 0) { barkT = 5; sfx.woof(); } }
  else if (!Tuss.task && type && (cool -= dt) < 0) {
    cool = .8; const w = type === 'ekorre', it = (w ? wild : [...live.values()].filter(i => i.type === type)).filter(i => dist(i, P) < (w ? NOSEQ : NOSE) || dist(i, Tuss) < NOSE2).sort((a, b) => dist(a, P) - dist(b, P))[0];
    if (it) { scent = { it, type, live: w }; barkT = 5; sfx.woof(); hud(); tip('spar', 'Tuss har fått upp ett spår! Tryck på hans bild så visar han vägen.'); }
  }
  let t = null; if (friend('kotte') && !Kotte?.task) for (const i of live.values()) if ((i.kind === 'tree' || i.kl && !i.ner) && dist(i, P) < 9 && (!t || dist(i, P) < dist(t, P))) t = i; if (!t && boVantar() && !Kotte?.task && dist(BO, P) < 9) t = BO; if (t !== high) { high = t; hud(); }
}
function askDog() {
  if (mode !== 'play') return; if (Tuss.task) return say('Tuss', 'Tuss är redan på ett spår. Följ efter!'); const type = wanted();
  if (!scent && langt) return sokLangt();
  if (!scent) return say('Tuss', type ? `Tuss nosar efter ${nm(type)} men har inget spår än. Gå vidare så säger han till.` : 'Tuss vet inte vad han ska leta efter. Tryck på en sak uppe till vänster, eller välj i ryggsäcken.');
  const { it, live: w } = scent; scent = null; if (w) { Tuss.task = { it, ph: 'go', live: true }; setTimeout(sfx.bark, 200); } else Tuss.seek(it); hud(); say('Tuss', w ? 'Voff! Tuss har hittat spår av någon som kan klättra. Följ efter!' : `Voff! Följ efter, Tuss har vittring på ${nm(type)}.`);
}
function flick(dx, dz) { // svep: Tuss springer en bit åt det hållet och nosar där
  for (let i = 0; i < 12; i++) fxA.emit(P.x + dx * i * .4, P.pos.y + .5, P.z + dz * i * .4, dx * 5, .3, dz * 5, .6, .2, 0xffe0a0, .8);
  sfx.whistle(); if (Tuss.task) { Tuss.task = null; } Tuss.go(P.x + dx * LEASH, P.z + dz * LEASH); roam = 4.5; if (!scent) cool = 1.6; say('Tuss', 'Tuss springer i väg och nosar däråt.');
}
function pet() { if (has('boll') && !Tuss.task && ++kel % 2 && kasta()) return; P.go(Tuss.x, Tuss.z, 1.1, () => { P.do('pet', 1.3, 1); sfx.bark(); hearts(Tuss.pos); }); }
const hearts = p => { for (let i = 0; i < 10; i++) fxA.emit(p.x + rand(-.3, .3), p.y + .9, p.z + rand(-.3, .3), rand(-.5, .5), rand(.6, 1.6), rand(-.5, .5), 1.3, .24, 0xff7a6a, .9); };
const burst = (x, y, z, c) => { for (let i = 0; i < 34; i++) { const a = i * .37, s = rand(1, 3); fxA.emit(x, y + .3, z, Math.cos(a) * s, rand(1, 4), Math.sin(a) * s, rand(.7, 1.5), .22, c, 1, -2.5, 1.2); } };
function summon(m) { m.stop(); const s = pathSpot(null, 8, 11, 20) || spot(P, 1.8); m.pos.set(s.x, heightAt(s.x, s.z), s.z); m.pop = 1; leaf(m); } // djur långt borta kommer springande ur skogen

// ---------- Ekorrar ----------
const mkSq = (x, z) => { const q = G.squirrel(); scene.add(q.r); const m = new Mover(x, z, 3.4); m.stride = 3.4; m.r = .1; m.m = q; m.wait = 0; m.trust = 0; m.home = [x, z]; m.up = 0; m.pop = 1; return m; };
const wild = []; let Kotte = null;
function sqAnim(m, dt, t) { if (!m.task) { m.kl = null; m.duk = 0; m.climb = 0; } const q = m.m, k = m.kl ? .85 : clamp(m.sp / 2.5), h = Math.abs(Math.sin(m.ph)); if (m.pop < 1) m.pop = Math.min(1, m.pop + dt * 1.6); q.r.scale.setScalar(1.65 * Math.max(.01, m.pop * (1 + Math.sin(m.pop * Math.PI) * .35))); q.r.position.copy(m.pos); q.r.position.y += h * .22 * k; q.r.rotation.set(0, m.a, 0); q.r.position.y += h * k * (m.task ? .26 : 0) - (m.duk || 0) * .05; q.body.rotation.x = -.5 * (1 - k) * !m.climb + Math.cos(m.ph) * .25 * k; q.tail.rotation.x = Math.sin(t * 2.2 + m.a) * .13 + k * -.5; q.head.rotation.set(.4 * (1 - k), k < .1 ? Math.round(Math.sin(t * 1.7 + m.home[0])) * .6 : 0, 0); { const s = (1 - k) * !m.climb, bl = (t + m.home[0]) % 3.1 < .12; q.legs.forEach((l, i) => { l.rotation.x = Math.sin(m.ph + (i < 2 ? 0 : 1.6)) * k - (i < 2 ? s * .55 : 0); if (l.f) { l.f.rotation.x = -s * 1.35; l.rotation.z = (i ? 1 : -1) * s * .3; } }); q.lids.visible = bl; q.eyes.visible = !bl; } if (m.kl) { q.r.position.copy(m.kl.p); q.r.quaternion.copy(m.kl.q); } }
const ekorrar = () => { for (const m of wild.splice(0)) scene.remove(m.m.r); for (const [x, z] of [[-43,-18],[53,-19],[-50,22],[6,69],[-23,-58]]) wild.push(mkSq(x, z)); };
let near = null;
// Vissling: toner svävar från pojken mot ekorren, en ton per not
const noteS = G.tex.notes.flatMap(m => Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false })); s.visible = false; s.k = 9; scene.add(s); return s; }));
const TUNE = [0, 2, 4, 2, 5, 4, 2, null, 0, 2, 4, 5, 7, 5, 4, null], TON = [1047, 1175, 1319, 1397, 1568, 1760, 1976, 2093]; let whT = .3, whN = 0, whK = 0, whOn = false;
function note(from, to, spread = .25) { const s = noteS.filter(n => !n.visible); if (!s.length) return; const n = s[Math.random() * s.length | 0]; n.k = 0; n.a = from.clone(); n.b = to.clone().add(V(rand(-spread, spread), rand(0, spread), rand(-spread, spread))); n.w = rand(0, 6); n.visible = true; n.material.opacity = 0; }
function whistleStep(dt) {
  whK += ((whOn ? 1 : 0) - whK) * Math.min(1, dt * 7);
  if (whOn) { P.turn(near.x, near.z, dt, 4); if ((whT -= dt) < 0) { whT = .36; const n = TUNE[whN++ % TUNE.length]; if (n !== null) { sfx.tune(TON[n]); note(V(P.x + Math.sin(P.a) * .35, P.pos.y + 1.45, P.z + Math.cos(P.a) * .35), V(near.x, near.pos.y + .75, near.z)); } } } else { whT = .3; whN = 0; }
  for (const n of noteS) if (n.visible) { n.k += dt / 1.7; const k = n.k; if (k >= 1) { n.visible = false; continue; } n.position.lerpVectors(n.a, n.b, smooth(0, 1, k)); n.position.y += Math.sin(k * Math.PI) * .75 + Math.sin(k * 11 + n.w) * .07; n.material.rotation = Math.sin(k * 8 + n.w) * .25; n.scale.setScalar(.6 * Math.min(1, k * 6)); n.material.opacity = Math.min(1, k * 8, (1 - k) * 4); }
}
function wildStep(dt, t) {
  near = null; whOn = false; for (const m of wild) {
    const d = dist(m, P), calm = P.sp < .4 && mode === 'play'; m.wait -= dt; m.r = .1;
    if (friend('kotte')) { if (d < 6 && m.wait < 0) { m.wait = .6; m.v = 4.6; const a = Math.atan2(m.x - P.x, m.z - P.z) + rand(-.5, .5); m.go(m.x + Math.sin(a) * 5, m.z + Math.cos(a) * 5); } else if (m.wait < 0 && d < 45) { m.wait = rand(1.2, 3.5); m.v = 3; const x = m.home[0] + rand(-4, 4), z = m.home[1] + rand(-4, 4); if (!W.blocked(x, z)) m.go(x, z); } }
    else if (d < 5.5 && mode === 'play') { near = m; tip('ekorre', 'En ekorre! Stå alldeles stilla, så visslar du fram den.'); if (calm) { whOn = !P.path && !P.dir && !P.act; m.trust += dt / 6.5; m.v = 1.7; if (d > 1.3 && (!m.path || m.wait < 0)) { m.wait = .6; m.go(P.x, P.z, 1.15); } else if (d <= 1.3) m.turn(P.x, P.z, dt); } else { m.trust = Math.max(0, m.trust - dt * .35); if (d < 2.6 && m.wait < 0) { m.wait = .5; m.v = 4.4; const a = Math.atan2(m.x - P.x, m.z - P.z) + rand(-.6, .6); Math.hypot(m.x - m.home[0], m.z - m.home[1]) > 10 ? m.go(...m.home) : m.go(m.x + Math.sin(a) * 3, m.z + Math.cos(a) * 3); sfx.chirp(); } } if (m.trust >= 1) { befriend(m); near = null; whOn = false; break; } }
    else { m.trust = Math.max(0, m.trust - dt * .1); if (m.wait < 0 && d < 45) { m.wait = rand(1.2, 3.5); m.v = 3; const x = m.home[0] + rand(-4, 4), z = m.home[1] + rand(-4, 4); if (!W.blocked(x, z)) m.go(x, z); } }
    m.step(dt); m.m.r.visible = d < 50; sqAnim(m, dt, t);
  } whistleStep(dt); trust.visible = !!near && near.trust > .02; if (near) { trust.position.set(near.x, near.pos.y + .1, near.z); trust.scale.setScalar(2.6 - near.trust * 1.6); trust.material.opacity = .35 + near.trust * .65; }
}
function befriend(m) { if (friend('kotte')) return; wild.splice(wild.indexOf(m), 1); S.friends.push('kotte'); away('kotte', false); P.still = 0; if (S.sniff === 'ekorre') S.sniff = null; if (S.track === 'van') after(); nya(); S.glim = Math.min(100, S.glim + 20); Kotte = m; m.v = 5; sfx.fan(); burst(m.x, m.pos.y, m.z, 0x8dffd0); for (let i = 0; i < 8; i++) { const a = i * .785, p = V(m.x, m.pos.y + .6, m.z); note(p, V(m.x + Math.sin(a) * 1.5, m.pos.y + 1.7, m.z + Math.cos(a) * 1.5)); } hud(); card('kotte', S.van ? 'Uppdraget klart, en ny vän' : 'En ny vän', 'Kotte', 'Ekorren har hoppat ner i din djurbok. När du och Tuss hittar en gran som glimmar lyser Kottes bild. Tryck då, så klättrar Kotte upp.', () => newQuest('boll', false)); save(); }
function sendSq(it) {
  if (mode !== 'play') return; if (!friend('kotte')) return say('', 'Något glimmar högt upp bland grenarna. Dit når bara någon som kan klättra.'); if (Kotte?.task) return say('Kotte', 'Kotte är redan på väg upp.');
  it ||= high; if (!it && !out('kotte')) return call('kotte'); if (!it) { sfx.no(); return say('Kotte', 'Kotte klättrar när något sitter för högt för dig. Hitta först en gran som glimmar.'); }
  if (weak(true)) return; if (poor(COST.kotte, 'att Kotte ska klättra')) return; pay(COST.kotte);
  if (!out('kotte')) call('kotte'); else if (dist(Kotte, P) > 12) summon(Kotte);
  P.stop(); P.a = Math.atan2(it.x - P.x, it.z - P.z); P.do('peka', 1.7, 1); sfx.whistle(); Kotte.task = { it, ph: 'go', d: .55 }; Kotte.v = 6; Kotte.stop(); say('Kotte', it.kl ? 'Kotte klättrar upp på bryggan.' : 'Kotte kilar upp i granen.');
}
// ---------- Djur som tröttnar, springer i väg och går att kalla på (gäller alla vänner med 'bored') ----------
const PALS = { kotte: { get: () => Kotte, make: (x, z) => Kotte = mkSq(x, z), voice: () => sfx.chirp() }, flinga: { get: () => Flinga, make: (x, z) => Flinga = mkFl(x, z), voice: () => sfx.caw() } }; // nya djur läggs till här
const info = id => ANIMALS.find(a => a.id === id), away = (id, on) => { S.away = S.away.filter(a => a !== id); if (on) S.away.push(id); };
const leaf = m => { for (let i = 0; i < 12; i++) fxN.emit(m.x + rand(-.3, .3), m.pos.y + rand(.1, .6), m.z + rand(-.3, .3), rand(-.8, .8), rand(.4, 1.4), rand(-.8, .8), 1.1, .13, 0x6f8a3c, .9, -2); };
const vanish = m => { if (!m?.leave) return; m.leave = 0; m.stop(); m.up = 0; m.climb = 0; m.m.r.visible = false; };
function pathSpot(from, r0, r1, max) { const a0 = rand(0, 6.28); for (let i = 0; i < 14; i++) { const a = a0 + i * 2.4, q = rand(r0, r1), x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q; if (!W.inom(x, z) || W.blocked(x, z)) continue; const w = W.findPath(from ? from.x : x, from ? from.z : z, from ? x : P.x, from ? z : P.z); if (!w) continue; let l = 0, o = from ? from : { x, z }; for (const [X, Z] of w) { l += Math.hypot(X - o.x, Z - o.z); o = { x: X, z: Z }; } if (l < max) return { x, z }; } return null; }
function leave(id) { const m = PALS[id].get(); if (!m || m.leave) return; away(id, true); m.task = null; m.up = 0; m.climb = 0; m.stop(); m.leave = .01; m.v = 5; PALS[id].voice(); if (m.fly) { m.luft = 1; m.ut = rand(0, 6.28); hud(); save(); return; } const s = pathSpot(m, 13, 16, 26); if (!s || !m.go(s.x, s.z)) { leaf(m); vanish(m); } hud(); save(); }
function leaveStep(m, dt) { m.leave += dt; if (!m.path || m.leave > 7 || dist(m, P) > 16) { leaf(m); vanish(m); } }
function restless(id, m, dt) { // sant när djuret just sprang
  const b = info(id).bored * (has('brev') ? 2 : 1); if (!b) return false; if (P.still > b) { leave(id); tip('bort', `${info(id).name} tröttnade på att vänta och sprang i väg. Tryck på bilden när du vill kalla tillbaka din vän.`); return true; }
  if (P.still > b - 11 && (m.itch = (m.itch || 0) - dt) < 0) { m.itch = rand(1.8, 3); const a = rand(0, 6.28); m.fly || m.go(P.x + Math.sin(a) * 2, P.z + Math.cos(a) * 2); if (Math.random() < .6) PALS[id].voice(); } return false;
}
function call(id) { // pojken visslar och djuret kommer springande
  const p = PALS[id]; let m = p.get(); P.still = 0; if (m?.leave) { m.leave = 0; m.stop(); } else { const s = pathSpot(null, 8, 11, 20); if (s) { if (m) { m.stop(); m.pos.set(s.x, heightAt(s.x, s.z), s.z); m.pop = 1; } else m = p.make(s.x, s.z); leaf(m); } else { const n = spot(P, 1.6); m ||= p.make(n.x, n.z); summon(m, n); } }
  if (m.fly) { m.luft = 1; m.alt = 5; m.pop = 1; } m.task = null; m.re = 0; m.m.r.visible = true; away(id, false); sfx.whistle(); setTimeout(p.voice, 700); const f = V(P.x + Math.sin(P.a) * .35, P.pos.y + 1.45, P.z + Math.cos(P.a) * .35), d = V(m.x - P.x, 0, m.z - P.z).setLength(2.2).add(f); for (let i = 0; i < 3; i++) setTimeout(() => note(f, d, .5), i * 170); hud(); save();
}
// Kotte tar sats, hoppar upp på stammen, kilar uppåt i ryck runt trädet, vänder och springer ner med huvudet först
const kA = new THREE.Quaternion(), kB = new THREE.Quaternion(), kX = V(1, 0, 0), kY = V(0, 1, 0), stamR = (it, y) => { const h = it === BO ? 6.4 : 11.5, b = it === BO ? .46 : .36, q = y / it.s; return b * (1 - .85 * q / h) * (1 + Math.exp(-q * 2.4) * .7) * it.s; };
function stam(m, it, y, a, vand) { const R = stamR(it, y) + .03, k = m.kl ||= { p: V(0, 0, 0), q: new THREE.Quaternion() }; k.p.set(it.x + Math.sin(a) * R + Math.sin(y / it.s * .5) * .06, it.y + y, it.z + Math.cos(a) * R); k.q.setFromAxisAngle(kY, a + Math.PI).multiply(kA.setFromAxisAngle(kX, -1.5)).multiply(kA.setFromAxisAngle(kY, vand)); m.up = y; m.climb = 1; }
function klattra(m, T, dt) {
  const it = T.it, top = 4.4 * it.s, L = .75, sida = y => T.a + Math.sin((y - L) * 1.1) * .75; T.t += dt; T.a ??= Math.atan2(m.x - it.x, m.z - it.z);
  const mark = (k, y) => { const f = V(m.x, m.pos.y, m.z), g = kB.setFromAxisAngle(kY, m.a); stam(m, it, L, T.a, y); m.kl.p.lerpVectors(f, m.kl.p.clone(), k); m.kl.p.y += Math.sin(k * Math.PI) * .45; m.kl.q.copy(g.slerp(m.kl.q, smooth(.15, .95, k))); };
  if (T.ph === 'hopp') { m.turn(it.x, it.z, dt, 16); if (T.t < .22) { m.duk = smooth(0, .22, T.t); return; } m.duk = 0; const k = Math.min(1, (T.t - .22) / .4); mark(k, 0); m.ph += dt * 6; if (k === 1) { T.ph = 'up'; T.t = 0; T.y = L; sfx.dig(); for (let i = 0; i < 6; i++) fxN.emit(m.kl.p.x, m.kl.p.y, m.kl.p.z, rand(-.8, .8), rand(-.2, .8), rand(-.8, .8), .7, .08, 0x6b5138, 1, -5); } }
  else if (T.ph === 'up') { const v = 4.2 * Math.max(.06, Math.sin(T.t * 7.5)) ** .7; T.y = Math.min(top, T.y + v * dt); m.ph += v * dt * 6.5; stam(m, it, T.y, sida(T.y), 0); if (Math.random() < dt * 9) fxN.emit(m.kl.p.x, m.kl.p.y, m.kl.p.z, rand(-.4, .4), .1, rand(-.4, .4), .8, .06, 0x6b5138, .9, -4); if (T.y >= top) { T.ph = 'pick'; T.t = 0; sfx.chirp(); } }
  else if (T.ph === 'pick') { stam(m, it, top + Math.sin(T.t * 14) * .025, sida(top), Math.PI * smooth(1.2, 1.55, T.t)); if (Math.random() < dt * 14) fxN.emit(it.x + rand(-1, 1), m.pos.y + rand(3, 5), it.z + rand(-1, 1), rand(-.5, .5), -.4, rand(-.5, .5), 1.6, .12, 0x5f7a35, .9, -1.2);
    if (T.t > 1 && !T.tog) { T.tog = 1; if (it === BO) korpHittad(); else if (it.kl) { it.ner = 1; it.fall = 0; sfx.chop(); } else if (live.has(it.id)) { live.delete(it.id); scene.remove(it.o); drop(it.type, it.x + .7, it.y + top, it.z + .7, it.id, .7, .7); if (Tuss.task?.it === it) Tuss.found(); } } if (T.t > 1.6) { T.ph = 'ner'; T.t = 0; } }
  else if (T.ph === 'ner') { const v = 5 * Math.max(.1, Math.sin(T.t * 8 + .5)) ** .6; T.y = Math.max(L, T.y - v * dt); m.ph += v * dt * 6; stam(m, it, T.y, sida(T.y), Math.PI); if (T.y <= L) { T.ph = 'av'; T.t = 0; m.a = T.a; } }
  else { const k = Math.min(1, T.t / .34); m.a = T.a; mark(1 - k, Math.PI); if (k === 1) { m.kl = null; m.climb = 0; m.up = 0; m.task = null; sfx.step(0); } }
}
function kotteStep(dt, t) {
  if (!Kotte || !(out('kotte') || Kotte.leave)) return; const m = Kotte, T = m.task, d = dist(m, P); if (m.leave) { leaveStep(m, dt); if (!m.leave) return; } else if (!T && d < 6 && restless('kotte', m, dt)) return; else if (T && T.ph !== 'go') klattra(m, T, dt);
  else if (T) { if (T.d > 0) { if ((T.d -= dt) <= 0 && !m.go(T.it.x + Math.sin(yaw) * 1.5, T.it.z + Math.cos(yaw) * 1.5, .7, () => { T.ph = 'hopp'; T.t = 0; m.stop(); })) m.task = null; } else if (!m.path && (T.w = (T.w || 0) + dt) > 3) { m.task = null; } } else { if (d > 20) summon(m, spot(P, 1.6)); else if (d > 2.8 && (!m.path || (m.re = (m.re || 0) - dt) < 0)) { m.re = .5; const [x, z] = [-2.3, -1.5, -3, 2.4, 1.6, .8].map(k => [P.x + Math.sin(P.a + k) * 1.5, P.z + Math.cos(P.a + k) * 1.5]).sort((a, b) => W.blocked(...a) - W.blocked(...b))[0]; m.go(x, z, .4); } m.v = d < 6 ? Math.max(2.4, P.sp * 1.15) : 6.2; if (!m.path) m.turn(P.x, P.z, dt, 3); }
  m.step(dt); sqAnim(m, dt, t);
}
const toggle = id => out(id) ? leave(id) : call(id);

// Mörkret tär på glimmern. Ljuskällor skyddar.
const LAMPS = [[-2.8, -3.2], [2.2, 3.6], [-7.6, 3], [8.6, -3]], near3 = (x, z, d) => Math.hypot(P.x - x, P.z - z) < d;
const inLight = () => iStad() ? ljusK() > .35 || [...live.values()].some(i => i.type === 'svamp' && dist(i, P) < 3.5) : (has('brasa') && near3(0, 0, 8)) || (has('lyktor') && LAMPS.some(l => near3(...l, 5))) || (has('dorr') && near3(5.5, -5, 6)) || near3(-62, -8, 7) || near3(KI.x, KI.z, 7) || has('stora') || S.posts.some(i => near3(POST[i].x, POST[i].z, 5.5)) || [...live.values()].some(i => i.type === 'svamp' && dist(i, P) < 3.5);
const titt = { x: 0, y: 0, z: 0, k: 0 }; let lightT = 0, safe = true;
const TIRED = .5; // fart när glimmern är slut, tills den nått 8 igen
// ---------- Lyspulvret: stoppar mörkret från att tära på glimmern, men fyller inte på den ----------
const LYS = 45, RECEPT = ['svamp', 'naver'], doser = () => Math.min(...RECEPT.map(have)), lysG = [0xfff0b0, 0x9dffe0, 0xffe08a].map(c => { const g = G.glow(c, .7, 0); scene.add(g); return g; }), lysB = G.glow(0xf4ffc8, 5, 0); scene.add(lysB); let lysK = 0; const morkt = () => nightK > .05;
function tandLys() {
  if (mode !== 'play' || !has('haxa')) return; if (!morkt() && !S.lys) return say('', 'Det är ljust nog ändå. Spara pulvret till mörkret faller.'); if (S.lys > 10) return say('', `Pulvret lyser redan, ${Math.ceil(S.lys)} sekunder till.`);
  if (!doser()) { sfx.no(); return say('', `För mer lyspulver behövs ${RECEPT.filter(k => !have(k)).map(k => antal(k, 1)).join(' och ')}.`); }
  for (const k of RECEPT) (S.bag[k] ? S.bag : S.store)[k]--; S.lys = LYS; stro = .75; sfx.lys(); for (let i = 0; i < 34; i++) fxA.emit(P.x + rand(-.2, .2), P.pos.y + 1.9, P.z + rand(-.2, .2), rand(-1.6, 1.6), rand(.6, 2.6), rand(-1.6, 1.6), rand(.9, 1.7), .17, i % 3 ? 0xfff0a8 : 0x8dffe6, 1, -1.6); hud(); save();
}
function lysStep(dt) {
  if (S.lys > 0) { const f = S.lys; S.lys = Math.max(0, S.lys - dt); if (f > 8 && S.lys <= 8 && nightK > .05) say('', 'Lyspulvret börjar falna.'); if (!S.lys) { sfx.flap(); hud(); if (nightK > .05 && !safe) say('', doser() ? 'Pulvret har falnat. Tryck på påsen för att tända igen.' : 'Pulvret har falnat. En lyktsvamp och en bit näver räcker till en ny nypa.'); } }
}
function lysBild(dt, t) { // tre ljus som svävar runt pojken
  stro = Math.max(0, stro - dt); const on = S.lys > 0 && mode === 'play'; lysK += ((on ? S.lys < 8 ? .62 + .3 * Math.sin(t * 7) * Math.sin(t * 2.3) : 1 : 0) - lysK) * Math.min(1, dt * 5); const v = lysK > .01; lysB.visible = v; lysG.forEach((g, i) => { g.visible = v; if (!v) return; const a = t * 1.3 + i * 2.094; g.position.set(P.x + Math.sin(a) * .75, P.pos.y + 1.75 + Math.sin(t * 1.9 + i * 2) * .22, P.z + Math.cos(a) * .75); g.material.opacity = .95 * lysK; if (Math.random() < dt * 5) fxA.emit(g.position.x, g.position.y, g.position.z, rand(-.1, .1), -.35, rand(-.1, .1), 1.1, .08, i === 1 ? 0x9dffe0 : 0xffeaa0, .9 * lysK); });
  if (v) { lysB.position.set(P.x, P.pos.y + 1.1, P.z); lysB.material.opacity = lysK * (.05 + nightK * .1); }
}
// ---------- Häxan Murkla ----------
let bubT = 0; const PRAT = ['Den här brygden? Den botar hicka. Eller ger det. Jag minns aldrig vilket.', 'Lyktsvamp för ljuset och näver för lågan. Glöm inte det.', 'Tuss luktar blöt hund. Det är en mycket kraftfull ingrediens.', 'Jag har fler recept, men brygden måste koka klart först. Kom tillbaka en annan gång.', 'Alva brukade sitta här och rita. Hon tyckte om utsikten.']; let pratN = 0;
function haxan() {
  near2(KI, 1.9, () => { P.a = Math.atan2(HX.x - P.x, HX.z - P.z); if (has('haxa')) return say('Murkla', PRAT[pratN++ % PRAT.length]); sfx.magic();
    card('murkla', 'Ovanför vattenfallet', 'Häxan Murkla', 'Nämen, en pojke och en hund! Stå inte där och frys. Jag kokar trolldryck, men den är inte för dig. Du behöver något mot mörkret. Titta noga nu, så lär jag dig.', () => { finish(goal('haxa')); card('pulver', 'Nytt recept', 'Lyspulver', `En lyktsvamp och en bit näver, finrivet. Kasta upp en nypa, så lyser det runt dig i ${LYS} sekunder. Mörkret rör inte din glimmer så länge, men den fylls inte heller på.`, () => say('Murkla', `När mörkret faller hänger påsen ovanför din glimmer. ${doser() ? 'Tryck på den så lyser det.' : 'Plocka en lyktsvamp och en bit näver tills dess.'}`)); }); });
}
const GUMMA = ['Kra! Flinga såg en mystisk gumma som rörde i en gryta. Var då? Det vill hon inte säga.', 'Flinga luktar rök och örter. Hon har hälsat på gumman igen, men tiger om var.', 'Kra, kra! Gumman med den stora hatten frågade efter dig, säger Flinga.']; let gumT = 0;
function gumman() { if (!has('haxa') && S.gumDag !== S.day) { S.gumDag = S.day; gumT = 7; } } // högst en gång om dagen, efter att Flinga varit uppe
function haxStep(dt, t) {
  if (gumT > 0 && mode === 'play' && (gumT -= dt) <= 0) { if (!$('say').hidden || !$('card').hidden || !$('sheet').hidden) gumT = 1; else if (!has('haxa')) { sfx.caw(); say('Flinga', GUMMA[(S.gumN = (S.gumN || 0) + 1, S.gumN - 1) % GUMMA.length]); } }
  const d = dist(KI, P), v = d < 62; hax.r.visible = kit.g.visible = v; if (!v) return; const w = t * 1.7, H = hax, k = smooth(9, 5, d);
  H.slev.position.set(Math.sin(w) * .05, .95 + Math.sin(w * 2) * .01, .57 + Math.cos(w) * .03); H.slev.rotation.set(-.5 - Math.cos(w) * .12, 0, Math.sin(w) * .2); for (const [a, q] of [[H.aL, 1], [H.aR, -1]]) { a.rotation.set((q > 0 ? -1.3 : -1.05) - Math.cos(w) * .08, 0, q * -.42 + Math.sin(w) * .1); a.f.rotation.x = -.3 + Math.cos(w) * .1; }
  H.body.rotation.set(.07 + Math.cos(w) * .02, Math.sin(w) * .05, Math.sin(w) * .025); let a = Math.atan2(P.x - HX.x, P.z - HX.z) - HA; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1); H.head.rotation.set(lerp(.3, .04, k), lerp(Math.sin(t * .4) * .2, a, k), Math.sin(t * .7) * .04); const bl = t % 4.1 < .13; H.lids.visible = bl; H.eyes.visible = !bl;
  kit.bub.forEach((b, i) => { const u = (t * (.7 + i * .13) + i * .37) % 1, n = Math.floor(t * (.7 + i * .13) + i * .37) * 2.4 + i, q = .1 + (i * .37 % .2); b.position.set(Math.cos(n) * q, .87 + u * .02, Math.sin(n) * q); b.scale.setScalar(u < .85 ? .015 + u * .06 : .001); }); kit.fl.forEach((f, i) => { const s = 1 + .22 * Math.sin(t * (8 + i) + i * 2); f.scale.set(.34 * (2 - s), .5 * s, 1); }); kit.gl.material.opacity = (.12 + nightK * .2) * (.9 + .1 * Math.sin(t * 3)); kit.el.material.opacity = .18 + nightK * .35;
  if (Math.random() < dt * 7) fxA.emit(KI.x + rand(-.25, .25), KI.y + 1, KI.z + rand(-.25, .25), rand(-.1, .2), rand(.5, 1), rand(-.1, .1), 2.4, .16, Math.random() < .3 ? 0xd8ffb0 : 0x6dffa0, .8, .1); if (Math.random() < dt * 5) fxN.emit(KI.x, KI.y + 1.1, KI.z, .22, .85, .1, 4.5, 1, 0x86c79a, .2, .02, .1); if (d < 11 && (bubT -= dt) < 0) { bubT = rand(.25, .9); sfx.blubb(); }
}
function glimmer(dt) { // per sekund: brasa +1, Stenringen +9, natt i ljus -0,1, natt i mörker -0,6. Dagsljus ger inget, utom +0,35 när glimmern är slut så att man kommer på benen (8).
  if ((lightT -= dt) < 0) { lightT = .3; safe = inLight(); }
  lysStep(dt); const dark = nightK > .05, v = near3(-62, -8, 7) ? 9 : has('brasa') && near3(0, 0, 4) || iStad() && vidKorg() ? 1 : iStad() && safe ? .25 : dark ? S.lys > 0 ? 0 : -nightK * (safe ? .1 : .6) : tired ? .35 : 0;
  S.glim = clamp(S.glim + dt * v, 0, 100); if (!tired && S.glim <= 0) { tired = true; sfx.no(); say('', 'Glimmern är slut. Benen är tunga och ni orkar inte plocka något. Sök ljus eller sov.'); } else if (tired && S.glim >= 8) { tired = false; say('', 'Krafterna kommer tillbaka.'); } P.v += ((tired ? 4.3 * TIRED : has('stigar') && W.pathDist(P.x, P.z) < 2 ? 5.3 : 4.3) - P.v) * Math.min(1, dt * 3); const drain = dark && !safe && !(S.lys > 0) && S.glim > 0; $('lys').classList.toggle('nu', drain && doser() > 0); $('orb').classList.toggle('drain', drain); $('vig').style.boxShadow = dark && !safe && !(S.lys > 0) ? `inset 0 0 ${120 * nightK}px ${60 * nightK * (1 - S.glim / 100)}px #050a12` : '';
  if (drain) { tip('morker', 'Det mörknar, och mörkret tär på din glimmer. Håll dig nära en brasa, lyktor eller lyktsvampar.'); if (S.glim < 20 && S.warn !== S.day) { S.warn = S.day; sfx.no(); say('', 'Din glimmer är nästan slut. Sök dig till ljus, eller sov tills det blir morgon.'); } }
}

// ================= Handlingar =================
const near2 = (it, r, cb) => { if (!P.go(it.x, it.z, r, () => { P.a = Math.atan2(it.x - P.x, it.z - P.z); cb?.(); })) say('', 'Dit går det inte att komma härifrån.'); };
const poor = (n, vad) => { if (S.glim >= n) return false; sfx.no(); say('', `Det krävs ${n} glimmer för ${vad}. ${iStad() ? 'Värm dig vid eldkorgen på gatan.' : has('brasa') ? 'Vila vid brasan, sov eller plocka lyktsvampar.' : 'Sov i hängmattan eller plocka lyktsvampar.'}`); return true; };
// Glimmer rinner från klotet till den som jobbar (eller tillbaka när man får glimmer), och talet stiger där det används
function glimFx(n, at) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, o = $('orb'), b = o.getBoundingClientRect(), O = [b.x + b.width / 2, b.y + b.height / 2], [px, py] = project(at.x, (at.pos?.y ?? heightAt(at.x, at.z)) + .7, at.z), C = [clamp(px, 50, innerWidth - 50), clamp(py, 120, innerHeight - 200)], [A, B] = n < 0 ? [O, C] : [C, O];
  if (!calm) for (let i = 0; i < 9; i++) { const e = document.createElement('div'), k = rand(-70, 70), mx = (A[0] + B[0]) / 2 + k, my = (A[1] + B[1]) / 2 - Math.abs(k) * .6, q = rand(.6, 1.25); e.className = 'gnista'; $('hud').append(e); const f = []; for (let j = 0; j <= 8; j++) { const t = j / 8, u = 1 - t; f.push({ transform: `translate(${u * u * A[0] + 2 * u * t * mx + t * t * B[0]}px,${u * u * A[1] + 2 * u * t * my + t * t * B[1]}px) scale(${q * (1 - t * .45)})`, opacity: j === 0 || j === 8 ? 0 : 1 }); } e.animate(f, { duration: 620, delay: i * 45, easing: 'ease-in-out', fill: 'backwards' }).onfinish = () => e.remove(); }
  const e = document.createElement('div'); e.className = 'glim'; e.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 1c1.300 6.500 4.500 9.700 11 11-6.500 1.300-9.700 4.500-11 11-1.300-6.500-4.500-9.700-11-11 6.500-1.300 9.700-4.500 11-11z" fill="#8dffe6" stroke="#0a3a3a"/><path d="M12 7c.6 3 2 4.400 5 5-3 .6-4.400 2-5 5-.6-3-2-4.400-5-5 3-.6 4.400-2 5-5z" fill="#fff"/></svg>${n < 0 ? '−' : '+'}${Math.abs(n)}`; $('hud').append(e);
  const p = (y, s) => `translate(${C[0]}px,${C[1] - 46 - y}px) translate(-50%,-50%) scale(${s})`; e.animate([{ transform: p(0, .4), opacity: 0 }, { transform: p(6, 1.25), opacity: 1, offset: .14 }, { transform: p(10, 1), opacity: 1, offset: .26 }, { transform: p(24, 1), opacity: 1, offset: .75 }, { transform: p(40, .9), opacity: 0 }], { duration: 1700, delay: calm || n > 0 ? 0 : 420, fill: 'backwards' }).onfinish = () => e.remove();
  o.classList.remove('puls'); o.offsetWidth; o.classList.add('puls');
}
function pay(n, at = P) { S.glim = Math.max(1, S.glim - n); glimFx(-n, at); tip('kraft', 'Tunga sysslor tar av din glimmer. Fyll på vid en brasa, med lyktsvampar eller genom att sova.'); hud(); }
let weakT = -99; function weak(now) { // tom på glimmer: ingen orkar plocka, hugga eller gräva
  if (!tired) return false; if (now || T - weakT > 7) { weakT = T; sfx.no(); say('', 'Glimmern är slut, så ni orkar inte plocka något. Sök ljus eller sov.'); } return true;
}
const grab = l => { if (tired) { near2(l.o.position, 1.6); return weak(true); } near2(l.o.position, .7, () => { if (!loot.includes(l) || weak()) return; if (!room(l.type)) return full(); scene.remove(l.o); loot.splice(loot.indexOf(l), 1); borta(l.src); gain(l.type); P.do('pick', .4, 1); }); };
function pickNear() { let b = null, m = 3.5; for (const l of loot) { const d = dist(l.o.position, P); if (d < m) { m = d; b = () => grab(l); } } for (const it of live.values()) { const d = dist(it, P); if (d < m) { m = d; b = () => act(it); } } if (!P.act) b ? b() : sfx.no(); }
function act(it) {
  if (tired) { near2(it, it.kind === 'tree' ? 3 : 1.6); return weak(true); }
  if (it.kl && it.ner === 1) return; if (it.kl && !it.ner) return near2(it, 1.9, () => live.has(it.id) && !it.ner && sendSq(it));
  if (it.grav) { near2(it, 1.8); Tuss.seek(it); return say('Jag', 'Något sticker upp ur leran. Gräv, Tuss!'); }
  if (it.kind === 'fynd') return near2(it, .9, () => live.has(it.id) && P.do('pick', .6, 1, null, () => { if (live.has(it.id)) { remove(it); hittat(it); } }));
  if (it.kind === 'pick') near2(it, .7, () => live.has(it.id) && !weak() && (room(it.type) ? (remove(it), gain(it.type), P.do('pick', .4, 1)) : full()));
  if (it.kind === 'log') { if (!has('yxa')) { near2(it, 1.5); return say('', 'Fint virke, men stammen är för stor att bära. Du behöver en yxa.'); } near2(it, 1.45, () => { if (weak()) return; if (!room('timmer', 2)) return full('timmer'); if (poor(COST.timmer, 'att hugga timmer')) return; if (live.has(it.id)) P.do('chop', 2.1, 3, () => { sfx.chop(); shake = .12; for (let i = 0; i < 9; i++) fxN.emit(it.x, it.y + .45, it.z, rand(-2, 2), rand(1, 3), rand(-2, 2), .7, .13, 0xd9b27c, 1, -8); }, () => { pay(COST.timmer); remove(it); gain('timmer', 2); }); }); }
  if (it.kind === 'birch') near2(it, 1.05, () => { if (weak()) return; if (!room('naver')) return full(); if (poor(COST.naver, 'att lossa näver')) return; if (live.has(it.id)) P.do('pick', 1, 2, () => sfx.dig(), () => { pay(COST.naver); remove(it); gain('naver'); }); });
  if (it.kind === 'dig') { near2(it, 1.8); Tuss.seek(it); say('', 'Jorden är nyss uppkrafsad. Tuss, gräv!'); }
  if (it.kind === 'tree') near2(it, 3, () => friend('kotte') ? (it === BO || live.has(it.id)) && sendSq(it) : highUp());
}
const nextGoal = not => { const l = GOALS.filter(q => !has(q.id) && known(q) && har(q) && q.id !== not); return (l.find(q => open(q) && !q.opt) || l.find(open) || l[0] || {}).id || null; };
// valt uppdrag och det man höll på med innan, båda syns uppe till vänster
const track = id => { if (id === S.track) return; S.prev = S.track; S.track = id; }, other = () => S.prev && S.prev !== S.track && !has(S.prev) && known(goal(S.prev)) && har(goal(S.prev)) ? S.prev : S.track === 'van' || goal(S.track)?.opt ? nextGoal(S.track) : S.van && !has('van') && !iStad() ? 'van' : null, after = () => { S.track = other() || nextGoal(); S.prev = null; };
// nya uppdrag som just blivit kända
function nya() { const l = GOALS.filter(g => !has(g.id) && known(g) && !S.kand.includes(g.id)).map(g => g.id); if (l.length) { S.kand.push(...l); S.ny = 1; } fynd(); return l; }
function fynd() { for (const it of W.items) if (it.kind === 'fynd') { const v = known(goal(it.q)) && !S.gone.includes(it.id); if (v && !live.has(it.id)) spawn(it); else if (!v && live.has(it.id)) { live.delete(it.id); scene.remove(it.o); } } }
const QI = { van: 'kotte', grund: 'ritning', blick: 'jag', flojel: 'stjarna', fagel: 'flinga', stora: 'stora', packa: 'svamp', boll: 'boll', resa: 'karta', omkring: 'karta', tove: 'tove', pappa: 'pappa', stand: 'planka', lampa: 'lampa' };
// Fri text över spelet, utan ruta: när allt är samlat och när ett uppdrag är klart
function fri(liten, stor, txt = '', typ = '') {
  document.querySelector('.fri')?.remove(); $('say').hidden = true; const e = document.createElement('div'); e.className = 'fri ' + typ; e.setAttribute('role', 'status'); e.innerHTML = `<span>${liten}</span><b>${stor}</b>${txt ? `<p>${txt}</p>` : ''}`; $('hud').append(e);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, ms = 2600 + txt.length * 45, a = 260 / ms, b = 1 - 500 / ms;
  e.animate([{ opacity: 0, transform: calm ? 'none' : 'scale(.8)' }, { opacity: 1, transform: calm ? 'none' : 'scale(1.04)', offset: a }, { opacity: 1, transform: 'none', offset: a * 1.7 }, { opacity: 1, transform: 'none', offset: b }, { opacity: 0, transform: calm ? 'none' : 'translateY(-16px)' }], { duration: ms, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove();
}
function klarText(g, txt = '') { // ett kort eller en skylt om nytt uppdrag går före, då sägs det viktiga i vanliga rutan
  setTimeout(() => { if (!has(g.id)) return; if (!$('card').hidden || mode !== 'play' || document.querySelector('.quest')) { if (txt) say('', txt); return; } fri(g.opt ? 'Sidouppdrag klart' : 'Uppdrag klart', g.name, txt, 'klar'); }, 350);
}
function newQuest(id = 'van', valj = true) { // skylten visas mitt på skärmen och flyger sedan upp till valt uppdrag
  if (has(id)) return; if (id === 'van') S.van = 1; nya(); if (!known(goal(id))) return; S.ny = 1; if (valj) track(id); const g = $('ginfo'), e = document.createElement('div'); sfx.magic(); hud(); save();
  document.querySelector('.fri')?.remove(); e.className = 'quest' + (['van', 'fagel', 'tove', 'pappa'].includes(id) ? ' sil' : ''); e.innerHTML = `<img src="${icons[QI[id]]}" alt=""><div><span>${goal(id).opt ? 'Nytt sidouppdrag' : 'Nytt uppdrag'}</span><b>${goal(id).name}</b></div>`; $('hud').append(e); const a = e.getBoundingClientRect(), b = (valj ? g : $('bag')).getBoundingClientRect(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (valj) g.animate([{ opacity: 0 }, { opacity: 0, offset: .82, transform: 'none' }, { opacity: 1, offset: .88, transform: calm ? 'none' : 'scale(1.09)' }, { opacity: 1, transform: 'none' }], { duration: 3100, easing: 'ease-out' });
  const to = calm ? 'none' : `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${valj ? .55 : .2})`; e.animate([{ opacity: 0, transform: calm ? 'none' : 'translateY(26px) scale(.8)' }, { opacity: 1, transform: 'none', offset: .13 }, { opacity: 1, transform: 'none', offset: .72, easing: 'cubic-bezier(.5,0,.3,1)' }, { opacity: 0, transform: to }], { duration: 2750, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove();
}
function highUp() { if (!has('brasa')) return say('Jag', 'Något glimmar högt där uppe. Det får vänta tills elden brinner.'); if (!S.van) newQuest(); say('', 'För högt upp för dig att klättra. Kanske finns det något djur i närheten som kan klättra? Tuss kanske kan spåra något. Tryck på Okänt spår uppe till vänster.'); }

// ---------- Ruinen och huset ----------
function lyft(i) { // lyft på bråten, i valfri ordning. Under den tredje högen ligger ritningen.
  if (has('ruin')) return; if (!has('brasa')) return P.go(4.7, -4.1, .6, () => say('Jag', 'Den gamla ruinen vi hittade i går kväll. Vi tittar närmare när elden brinner.')); track('ruin'); const H = ruin.hog, w = m => ({ x: ruin.g.position.x + m.b.x, z: ruin.g.position.z + m.b.z });
  if (i == null || S.lyft.includes(i)) i = [0, 1, 2].filter(k => !S.lyft.includes(k)).sort((a, b) => dist(w(H[a]), P) - dist(w(H[b]), P))[0]; if (i == null) return finish(goal('ruin')); const p = w(H[i]); hud();
  P.go(p.x, p.z + 1, .35, () => { P.a = Math.atan2(p.x - P.x, p.z - P.z); P.do('lyft', 1.7, 1, null, () => { if (S.lyft.includes(i) || has('ruin')) return; S.lyft.push(i); sfx.chop(); shake = .1; for (let k = 0; k < 14; k++) fxN.emit(p.x + rand(-.5, .5), P.pos.y + .2, p.z + rand(-.3, .3), rand(-1, 1), rand(.4, 1.3), rand(-.6, .9), 1.2, .55, 0xa8977a, .4); const n = S.lyft.length; hud(); save();
    if (n === 1) say('Jag', 'Bara sten och en mycket upprörd skalbagge.'); else if (n === 2) { sfx.paper(); say('Jag', 'En gammal pärm. Alvas plan för ruinen, står det. Men sidorna är borta.'); } else { sfx.paper(); finish(goal('ruin')); } }); });
}
function titta() { P.go(5.4, -2.7, .4, () => { P.a = Math.atan2(5.5 - P.x, -7 - P.z); if (has('blick')) return; if (!Tuss.task) Tuss.go(P.x + 1, P.z + .3, .3); visa(5.5, P.pos.y + 1.6, -6, 4.5, .22, .55); P.do('titta', 2.2, 1, null, () => { say('Jag', 'Hrm, Tussen, det saknas något för att vi ska kunna ha det här som hem.'); finish(goal('blick')); }); }); }

// ---------- Uppdragssaker: brev och boll ----------
function hittat(it) { S.sok = 0; flNolla(); S.sokSagt = 0;
  if (it.type === 'boll') { sfx.fan(); hearts(Tuss.pos); setTimeout(sfx.bark, 300); return card('boll', 'Sidouppdrag klart', 'Tuss röda boll', 'Svansen går som en propeller. Tryck på Tuss när du vill kasta, varannan gång blir det boll och varannan gång blir det kel.', () => {}, () => finish(goal('boll'))); }
  if (it.type === 'lina') { const n = linor(); sfx.pick(); hud(); save(); if (n > 2) { S.sniff = null; hud(); sfx.snark(1); setTimeout(() => say('Jag', 'Schh, Tuss. Hör du? Någon snarkar här på gården.'), 500); } else say('Jag', n < 2 ? 'Fiskelina? Men kanalen är ju alldeles torr. Vem har tappat den här?' : 'Mer lina! Jag tror att Toves pappa är fiskare, Tuss. Den här kan vi göra ett fiskespö av.'); return; }
  if (it.type === 'planka') {
    const n = plankor(), q = 6 - n, sist = () => { if (q > 0) return; S.sniff = null; hud(); save(); setTimeout(() => has('stand') || say('Jag', 'Det var den sista! Kom, så lagar vi Toves stånd.'), 300); }; sfx.pick(); hud(); save();
    if (it.grav) return card('stjarnplanka', 'Djupt nere i leran', 'En liten stjärna', 'Någon har ristat en stjärna i plankan. Den ser precis ut som stjärnan på Toves skylt.\n\nHar Alva varit här nere i kanalen?', sist);
    return q < 1 ? sist() : say('Jag', n === 1 ? 'En gammal planka! Den är torr och fin. Fem till, så kan vi laga ståndet.' : it.kl ? `Bra klättrat, Kotte! ${q} ${q === 1 ? 'planka' : 'plankor'} kvar.` : `En till! ${q} ${q === 1 ? 'planka' : 'plankor'} kvar.`);
  }
  const n = lasta(); sfx.paper(); hud(); save(); card('brev', `Sida ${n + 1} av 4`, 'Alvas plan', BREV[n - 1], () => { if (n > 2) say('', 'Hela planen är samlad. Djuren känner sig hemma och stannar dubbelt så länge innan de tröttnar.'); }, () => { if (n > 2) finish(goal('brev')); });
}
const boll = G.mesh(G.itemGeo.boll); boll.visible = false; scene.add(boll); let kast = null, kel = 0;
function kasta() { // Tuss hämtar bollen och kommer tillbaka
  let t = null; for (let i = 0; i < 14 && !t; i++) { const a = P.a + (i ? rand(-1.6, 1.6) : 0), q = rand(5, 7), x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q; if (!W.blocked(x, z) && W.depthAt(x, z) < .1) t = V(x, heightAt(x, z), z); } if (!t) return false;
  P.stop(); P.a = Math.atan2(t.x - P.x, t.z - P.z); P.do('kast', .7, 2, () => { if (kast) return; kast = { t: 0, a: V(P.x + Math.sin(P.a) * .3, P.pos.y + 1.2, P.z + Math.cos(P.a) * .3), b: t }; boll.visible = true; sfx.flap(); const T = Tuss.task = { it: { id: -1, kind: 'boll', x: t.x, z: t.z }, ph: 'boll', t: 0 }; Tuss.go(t.x, t.z, .5, () => { if (Tuss.task !== T) return; kast.mun = 1; sfx.woof(); Tuss.go(P.x, P.z, 1.3, () => { if (Tuss.task === T) slutKast(); }); }); }); return true;
}
function slutKast() { kast = null; boll.visible = false; if (Tuss.task?.ph === 'boll') Tuss.task = null; Tuss.stop(); sfx.bark(); hearts(Tuss.pos); }
function bollStep(dt) {
  if (!kast) return; const T = Tuss.task; if (T?.ph !== 'boll') { kast = null; boll.visible = false; return; } kast.t += dt; if (kast.t > 12) return slutKast(); if (kast.mun && !Tuss.path && dist(Tuss, P) > 1.6) Tuss.go(P.x, P.z, 1.3, slutKast);
  if (kast.mun) { D.head.updateWorldMatrix(true, false); D.head.localToWorld(boll.position.set(0, -.12, .23)); boll.scale.setScalar(.75); return; } boll.scale.setScalar(1); const u = Math.min(1, kast.t / 1.3), k = u < .6 ? u / .6 : u < .85 ? (u - .6) / .25 : (u - .85) / .15, h = u < .6 ? 1.6 : u < .85 ? .5 : .15; boll.position.lerpVectors(kast.a, kast.b, Math.min(1, u * 1.25) * (1.25 - .25 * u) / 1.25 * 1); boll.position.y = lerp(kast.a.y, kast.b.y, Math.min(1, u / .6)) + 4 * k * (1 - k) * h; boll.rotation.x += dt * 9 * (1 - u);
}

// ---------- Stolparna längs stigarna ----------
function tand(i) {
  const p = POST[i]; if (S.posts.includes(i)) return near2(p, 1.2); if (!kanTanda()) return near2(p, 1.2, () => say('', 'En gammal lyktstolpe. Någon tände den förr, men lyktan är borta.'));
  near2(p, 1.1, () => { if (S.posts.includes(i)) return; if (!have('svamp')) { sfx.no(); return say('', 'Här behövs en lyktsvamp. De lyser blått under träden och växer tillbaka efter ett tag.'); }
    P.do('pick', .8, 1, null, () => { if (S.posts.includes(i) || !have('svamp')) return; const b = S.bag.svamp ? S.bag : S.store; b.svamp--; S.posts.push(i); lampa(i); sfx.magic(); burst(p.x, p.y + 1.2, p.z, 0x7dffe4); const n = NARA.filter(k => S.posts.includes(k)).length, kor = S.fag === 1 && NARA.includes(i); if (S.posts.length === POST.length && !has('stigar')) { finish(goal('stigar')); card('svamp', 'Sidouppdrag klart', 'Ljus längs stigarna', 'Alla stolpar lyser, precis som i Alvas plan. Du går fortare på stigarna nu.'); } else say('', kor ? n > 2 ? 'Nu lyser det hela vägen till trädet. Gå dit och se om korpen vågar.' : `${n} av 3 stolpar lyser vid korpträdet.` : `Lyktan tänds. ${S.posts.length} av ${POST.length} stolpar lyser.`); hud(); save(); }); });
}

// ---------- Flinga, silverkorpen ----------
const BO = { id: 'bo', kind: 'tree', x: W.BO.x, z: W.BO.z, y: heightAt(W.BO.x, W.BO.z), s: 1.06, a: 0 }, boVantar = () => known(goal('fagel')) && !has('fagel') && !S.fag;
let Flinga = null, vild = null; // vild: korpen innan ni är vänner
const mkFl = (x, z) => { if (Flinga) scene.remove(Flinga.m.r); const q = G.raven(); scene.add(q.r); const m = new Mover(x, z, 7); Object.assign(m, { m: q, fly: 1, alt: 0, luft: 0, f: 0, pop: 1, lugn: 0, vx: 0, vz: 0 }); return m; };
function trad() { // var korpen är innan vänskapen: osynlig, i trädet eller borta
  const v = S.fag === 1 && !has('fagel'); if (v && !vild) { vild = mkFlVild(); } else if (!v && vild) { scene.remove(vild.m.r); vild = null; }
}
function mkFlVild() { const f = Flinga; Flinga = null; const m = mkFl(BO.x + .3, BO.z + .3); Flinga = f; m.pos.y = BO.y; m.alt = 5; m.a = Math.PI / 4; return m; }
function korpHittad() { S.fag = 1; trad(); vild.pop = 0; sfx.caw(); burst(BO.x, BO.y + 5, BO.z, 0xdcecff); visa(BO.x, BO.y + 3.5, BO.z, 5, .35, .6); say('Kotte', 'Kotte har hittat en silverkorp! Men hon vågar inte flyga ner i mörkret. Plocka lyktsvampar, de lyser blått under träden, och sätt en på varje stolpe här.'); if (slackt() && have('svamp') < slackt()) { S.sniff = 'svamp'; scent = null; } hud(); save(); }
function flAnim(m, dt, t) {
  const q = m.m, sp = Math.hypot(m.vx, m.vz), glid = m.luft && Math.sin(t * .9) > .45 && sp > 3 ? 1 : 0; m.f += ((m.luft ? 1 : 0) - m.f) * Math.min(1, dt * 7); m.gl = (m.gl || 0) + (glid - (m.gl || 0)) * Math.min(1, dt * 4); m.ph += dt * lerp(13, 10, clamp(sp / 6)); if (m.pop < 1) m.pop = Math.min(1, m.pop + dt * 1.5);
  const s = Math.sin(m.ph), c = Math.cos(m.ph), f = m.f, A = 1 - m.gl * .88; q.r.scale.setScalar(1.8 * Math.max(.01, m.pop)); q.r.position.set(m.x, m.pos.y + m.alt - s * .05 * f * A, m.z); q.r.rotation.y = m.a; q.body.rotation.x = lerp(-.32, .05, f); q.body.rotation.z = (m.bank || 0) * f;
  q.wing.forEach((w, i) => { const k = i ? 1 : -1; w.visible = f > .25; w.scale.setScalar(clamp((f - .15) / .6, .05, 1)); w.rotation.z = k * (s * .75 * A + .12); w.f.rotation.z = k * (Math.sin(m.ph - .9) * .6 * A + .05); w.rotation.x = c * .15 * A; }); q.fold.forEach(w => w.visible = f <= .5);
  const hack = !m.luft && (t + m.home) % 6.5 < .9 ? Math.max(0, Math.sin((t + m.home) % 6.5 / .9 * Math.PI * 2)) : 0; q.head.rotation.set(lerp(.3, .1, f) + hack * .8, m.luft ? 0 : Math.round(Math.sin(t * 1.3 + m.home) * 1.4) * .45, m.luft ? 0 : Math.round(Math.sin(t * .8)) * .2); q.body.rotation.x += hack * .5; q.legs.forEach(l => { l.rotation.x = f * 1.35; }); const bl = (t + m.home) % 3.4 < .12; q.lids.visible = bl; q.eyes.visible = !bl;
}
function flyg(m, x, z, alt, v, dt) { // mjuk styrning mot en punkt i luften, flyger över allt
  const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz) || 1, w = Math.min(v, d * 2.6), k = Math.min(1, dt * 3.2); m.vx += (dx / d * w - m.vx) * k; m.vz += (dz / d * w - m.vz) * k; m.pos.x += m.vx * dt; m.pos.z += m.vz * dt; m.alt += (alt - m.alt) * Math.min(1, dt * 2.2); const g = Math.max(heightAt(m.x, m.z), W.waterAt(m.x, m.z)); m.pos.y += (g - m.pos.y) * Math.min(1, dt * 6);
  if (Math.hypot(m.vx, m.vz) > .6) { const a = Math.atan2(m.vx, m.vz), e = Math.atan2(Math.sin(a - m.a), Math.cos(a - m.a)); m.a += e * Math.min(1, dt * 5); m.bank = (m.bank || 0) + (clamp(-e, -.5, .5) - (m.bank || 0)) * Math.min(1, dt * 5); } return d;
}
// Sittplatser: Flinga sätter sig helst på stenar, stolpar, stockar, kistan, taket och buskar. Höjden mäts mot det som syns
const pinnar = [...['rock', 'menhir', 'post', 'bush'].flatMap(k => W.props[k].map((o, i) => ({ x: o.x, z: o.z, k, i }))), { x: CHEST[0], z: CHEST[1], k: 'kista' }, { x: 3.6, z: 1.6, k: 'stubbe' }, ...[-1.3, 1.3].map(a => ({ x: 5.5 + a, z: -7, k: 'hus' }))], strale = new THREE.Raycaster();
for (const [u, v, h] of [...W.BRATE.filter(b => b[2] !== 's' && !b[4]).map(b => [b[0], b[1], b[2] === 't' ? .8 * b[3] : b[3]]), [W.BRUNN[0], W.BRUNN[1], 2.86], [W.VAGN[0] + .8, W.VAGN[1] + .5, 1.05], ...[-24, -13, -6, 3, 11, 16].map(u => [u, 7.35, .85])]) { const [x, z] = W.till(u, v); pinnar.push({ x, z, k: 'stad', h }); }
const topp = p => { if (p.k === 'stad') return { h: p.h, x: p.x, z: p.z }; // högsta punkten på just den saken, inte på trädet som hänger över
  const l = [], add = o => { if (o.visible) { if (o.isMesh && o.material.blending !== THREE.AdditiveBlending) l.push(o); o.children.forEach(add); } }, y = Math.max(heightAt(p.x, p.z), W.waterAt(p.x, p.z));
  if (W.props[p.k]) natur.traverse(o => { if (o.isMesh && o.geometry === G.geo[p.k]) l.push(o); }); if (lampor.has(p.i) && p.k === 'post') add(lampor.get(p.i)); if (p.k === 'kista') add(chest.g); if (p.k === 'stubbe') add(stump); if (p.k === 'hus') add(cab.g); if (p.k === 'log') add(live.get(p.i).o);
  let b = null; const e = p.k === 'post' ? .05 : p.k === 'bush' || p.k === 'rock' ? .14 : .02; strale.far = 6; for (const [u, v] of [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e], [e, e], [-e, e], [e, -e], [-e, -e]]) { strale.set(V(p.x + u, y + 6, p.z + v), V(0, -1, 0)); const h = strale.intersectObjects(l, false)[0]; if (h && (!b || h.point.y - y > b.h)) b = { h: h.point.y - y, x: p.x + u, z: p.z + v }; } return b;
};
const ledigPinne = p => p.k === 'log' ? live.has(p.i) : p.k === 'post' ? !kanTanda() || S.posts.includes(p.i) : p.k === 'stubbe' ? !axeProp.visible : p.k !== 'hus' || has('vaggar');
function sittplats() {
  const l = [...pinnar, ...[...live.values()].filter(i => i.kind === 'log').map(i => ({ x: i.x, z: i.z, k: 'log', i: i.id }))].filter(p => { const d = dist(p, P); if (d > 5.5 || d < .8 || dist(p, Tuss) < .7 || !ledigPinne(p)) return false; const [X, Y] = project(p.x, heightAt(p.x, p.z) + 1, p.z); return X > 40 && X < innerWidth - 40 && Y > 100 && Y < innerHeight - 140; });
  for (const p of l.map(p => [dist(p, P) + (p.k === 'bush' ? 3 : 0) + rand(0, 1.5), p]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1])) { const b = topp(p); if (!b) continue; b.h -= p.k === 'bush' ? .1 : .02; if (b.h > .2 && b.h < 5) return { ...p, ...b }; } return null;
}
function flingaStep(dt, t) {
  bo.gl.visible = !has('fagel') && known(goal('flojel')); bo.gl.material.opacity = (boVantar() ? .55 : .3) + .25 * Math.sin(t * 2.1); if (boVantar() && dist(P, BO) < 30 && Math.random() < dt * 4) fxA.emit(BO.x + rand(-.8, .8), BO.y + rand(4.8, 6), BO.z + rand(-.8, .8), 0, -.35, 0, 1.6, .15, 0xdcecff, 1);
  if (vild) { const m = vild; if (!m.glid) { m.turn(P.x, P.z, dt, 2); if (mode === 'play' && !P.act && dist(P, BO) < 10 && NARA.every(i => S.posts.includes(i))) { m.glid = .01; m.luft = 1; m.mal = spot(P, 1.5); sfx.caw(); P.stop(); } else if (dist(P, BO) < 14 && !NARA.every(i => S.posts.includes(i))) { m.rop = (m.rop || 0) - dt; if (m.rop < 0) { m.rop = 9; sfx.caw(); } } } else { m.glid += dt; const d = flyg(m, m.mal.x, m.mal.z, m.glid < .7 ? 5.4 : 0, 4.5, dt); if ((d < .4 && m.alt < .12) || m.glid > 7) return vanFlinga(m); } m.home = 1; flAnim(m, dt, t); return; }
  const m = Flinga; if (!m || !(out('flinga') || m.leave)) return; const d = dist(m, P), T = m.task; m.home = 1;
  if (m.leave) { m.leave += dt; flyg(m, m.x + Math.sin(m.ut) * 9, m.z + Math.cos(m.ut) * 9, 9, 7, dt); if (m.leave > 3) vanish(m); }
  else if (T?.ph === 'spana') { T.t += dt; m.luft = 1; const a = T.t * 1.7 + T.a, R = Math.min(5, T.t * 3); flyg(m, P.x + Math.sin(a) * R, P.z + Math.cos(a) * R, T.t < 4.6 ? 5.5 : 1.8, 9, dt); if (T.t > 2.6 && !T.n) { T.n = 1; spanat(); } if (T.t > 5.4) m.task = null; }
  else if (T?.ph === 'langt') { // ut ur bild, letar långt bort, kommer tillbaka och berättar
    T.t += dt; m.luft = 1; const ut = T.t < 3.4, a = P.a - 2; if (ut) flyg(m, P.x + Math.sin(T.a) * 34, P.z + Math.cos(T.a) * 34, 6.5, 11, dt); else flyg(m, P.x + Math.sin(a) * 1.7, P.z + Math.cos(a) * 1.7, d > 8 ? 5 : 2, 12, dt);
    if (!ut && (d < 5 || T.t > 9)) { m.task = null; hittatLangt(T); }
  }
  else if (T?.ph === 'eld') { T.t += dt; m.luft = 1; const u = clamp(T.t / 4), a = T.a + u * 7.5, R = lerp(3.2, .5, smooth(.55, 1, u)); flyg(m, W.TORN.x + Math.sin(a) * R, W.TORN.z + Math.cos(a) * R, lerp(1.2, 8.6, smooth(0, .8, u)), 9, dt); for (let i = 0; i < 2; i++) fxA.emit(m.x + rand(-.1, .1), m.pos.y + m.alt - .1, m.z + rand(-.1, .1), rand(-.3, .3), -.5, rand(-.3, .3), .9, .3, 0xffb84a, 1); if (T.t > 4.5) { m.task = null; tornTand(); } }
  else {
    if (d < 6 && !m.luft && restless('flinga', m, dt)) return; if (d > 28) { const a = rand(0, 6.28); m.pos.x = P.x + Math.sin(a) * 11; m.pos.z = P.z + Math.cos(a) * 11; m.alt = 5; m.luft = 1; }
    if (!m.luft) { m.vx = m.vz = 0; if (m.sitt && dist(m, m.sitt) > .5) m.sitt = null; const q = m.sitt, y = heightAt(m.x, m.z), v = W.waterAt(m.x, m.z); if (q) { const k = Math.min(1, dt * 8); m.pos.x += (q.x - m.x) * k; m.pos.z += (q.z - m.z) * k; m.alt += (q.h - m.alt) * k; } else m.alt = Math.max(0, m.alt - dt * 2); m.pos.y += ((q ? Math.max(y, v) : y) - m.pos.y) * Math.min(1, dt * 12); if (d < 7) m.turn(P.x, P.z, dt, 2);
      let upp = q ? d > 6.5 || !ledigPinne(q) || (P.act?.type === 'chop' && d < 2) : d > 3.6 || v > y; if (!q && !upp && P.sp < .5 && (m.sok = (m.sok || 0) + dt) > 2.5) { m.sok = 0; upp = !!sittplats(); }
      if (upp) { m.sitt = null; m.luft = 1; m.mal = null; sfx.flap(); } }
    else { m.lugn = P.sp < .5 ? m.lugn + dt : 0; if (m.lugn > 1) { m.mal ||= sittplats() || [2, 1.7, 2.4].map(r => spot({ x: P.x, z: P.z, a: P.a + rand(-2.6, -.6) }, r)).find(q => q.x !== P.x && W.depthAt(q.x, q.z) < .05 && dist(q, Tuss) > .8) || null; if (m.mal) { const h = m.mal.h || 0; if (dist(m.mal, P) > (h ? 6.3 : 5)) m.mal = null; else if (flyg(m, m.mal.x, m.mal.z, dist(m, m.mal) < (h ? .7 : 1.2) ? h : h + (h ? .7 : 1.6), 5, dt) < .3 && Math.abs(m.alt - h) < .1) { m.luft = 0; m.sitt = h ? m.mal : null; m.mal = null; m.lugn = 0; } } } else m.mal = null; if (!m.mal && m.luft) { const a = P.a - 2; flyg(m, P.x + Math.sin(a) * 1.7 + Math.sin(t * .7) * .5, P.z + Math.cos(a) * 1.7 + Math.cos(t * .9) * .5, 2.1 + Math.sin(t * 1.3) * .2, d > 7 ? 9 : 6.5, dt); } }
  }
  flAnim(m, dt, t);
}
function vanFlinga(m) { Flinga = m; vild = null; m.luft = 0; m.alt = 0; m.glid = 0; S.friends.push('flinga'); away('flinga', false); P.still = 0; S.fag = 2; if (S.track === 'fagel') after(); nya(); S.glim = Math.min(100, S.glim + 20); sfx.fan(); burst(m.x, m.pos.y, m.z, 0xdcecff); hud();
  card('flinga', 'En ny vän', 'Flinga', 'Det är Alvas silverkorp. Hon flög mellan lyktorna, och när de slocknade hittade hon inte hem, och i varje gran där hon sov blev en silverfjäder kvar. Tryck på hennes bild, så flyger hon upp och spanar.', () => newQuest('stora')); save(); }
let marken = [], markT = 0; // det Flinga sett, visas på kartorna
function sendFl() {
  if (mode !== 'play') return; if (!friend('flinga')) return say('', info('flinga').lock); if (!out('flinga')) return call('flinga'); if (Flinga.task) return say('Flinga', 'Flinga är redan i luften.'); if (weak(true) || poor(COST.flinga, 'att Flinga ska spana')) return; pay(COST.flinga, Flinga); Flinga.task = { ph: 'spana', t: 0, a: rand(0, 6) }; Flinga.mal = null; sfx.caw(); sfx.flap();
}
function spanat() { gumman(); reveal(P.x, P.z, 46); const k = behov(); marken = k && k !== 'ekorre' ? [...live.values()].filter(i => i.type === k && dist(i, P) < 60).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, 6) : k ? wild.filter(w => dist(w, P) < 60) : []; markT = 150; sfx.caw(); say('Flinga', marken.length ? `Kra! Flinga ser ${nm(k)} på ${marken.length} ${marken.length === 1 ? 'ställe' : 'ställen'}. Titta på kartan.` : k ? `Flinga ser långt, men hittar inte ${nm(k)} här omkring.` : 'Flinga ser långt. Kartan har fått mer mark.'); }
// Har inget hittats på 30 sekunder tröttnar Flinga på att vänta och letar själv, längre bort för varje gång
const FLTID = 30, FLR = [75, 110, 320]; let flT = 0, flN = 0, flK = null; const flNolla = () => { flT = 0; flN = 0; };
function flingaLetar(dt) {
  const k = behov(); if (k !== flK) { flK = k; flNolla(); marken = []; } if (!k || flN >= FLR.length && !marken.length || !Flinga || !friend('flinga') || !out('flinga') || Flinga.leave || Flinga.task || scent || Tuss.task || tired || P.act || P.still > 12 || !$('sheet').hidden || !$('card').hidden || synMark().length) return;
  if ((flT += dt) < FLTID) return; flT = 0; const R = FLR[Math.min(flN++, FLR.length - 1)], l = allaAv(k).filter(i => dist(i, P) < R).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, 6), n = l[0];
  Flinga.task = { ph: 'langt', t: 0, a: n ? Math.atan2(n.x - P.x, n.z - P.z) : rand(0, 6.28), k, l }; Flinga.mal = null; sfx.caw(); sfx.flap(); say('Flinga', 'Kra! Flinga tröttnar på att leta här och flyger längre bort.');
}
function hittatLangt(T) { gumman();
  if (T.k !== behov()) return; const l = T.l.filter(i => wild.includes(i) || live.has(i.id)); sfx.caw(); if (!l.length) return say('Flinga', `Flinga letade långt bort men såg inte ${nm(T.k)}.`);
  marken = l; markT = 150; for (const i of l) reveal(i.x, i.z, 12); const m = Math.round(dist(l[0], P) / 10) * 10; say('Flinga', `Kra! Flinga hittade ${nm(T.k)}${m > 9 ? `, ungefär ${m} meter bort` : ' alldeles nära'}. Titta på kartan.`); save();
}
function eld(g) { if (Flinga?.task?.ph === 'eld') return; if (!out('flinga')) call('flinga'); Flinga.leave = 0; Flinga.task = { ph: 'eld', t: 0, a: P.a + 3.1 }; Flinga.luft = 1; sfx.caw(); sfx.fire(); say('Flinga', 'Flinga tar elden och flyger.'); visa(W.TORN.x, torn.g.position.y + 4.5, W.TORN.z, 10, .75, .8); }
function tornTand() { const g = goal('stora'); if (has('stora') || missing(g).length) return; const { x, z } = W.TORN, y = torn.g.position.y; finish(g); shake = .35; sfx.fan(); for (let i = 0; i < 6; i++) setTimeout(() => burst(x + rand(-2, 2), y + rand(4, 7), z + rand(-2, 2), [0xffc86a, 0x7dffe4, 0xdcecff][i % 3]), i * 330); reveal(x, z, 75);
  setTimeout(() => card('stora', 'Uppdrag klart', 'Stora lyktan lyser', 'En grävde, en klättrade och en flög. Mörkret tar inte längre din glimmer här. Långt bortom bergen blinkar ett annat ljus till svar, och Tuss spetsar öronen. Och där, innanför luckan i lyktan, ligger något.', medd), 5200); }
function medd() { if (S.tips.includes('medd') && has('packa')) return; S.tips.includes('medd') || S.tips.push('medd'); sfx.magic(); card('karta', 'I lyktan låg ett brev', 'Från Alva', MEDD, () => newQuest('packa')); save(); }
// Slutet på kapitel ett: alla samlas vid brasan i skymningen, sedan får man stanna kvar i gläntan
function kapitelslut() {
  if (!has('packa') || mode !== 'play') return; S.tips.includes('slut') || S.tips.push('slut'); sheet(); $('big').hidden || openMap(false); const f = $('fade'); f.classList.add('on'); P.stop(); mode = 'rest'; setTimeout(() => {
    if (S.t > 5 && S.t < 20.4) S.t = 20.4; const s = SITS[1], stall = (m, u, n) => { m.stop?.(); m.task = null; m.pos.set(s.x + s.u[0] * u + s.n[0] * n, 0, s.z + s.u[1] * u + s.n[1] * n); m.pos.y = heightAt(m.x, m.z); m.a = s.a; };
    P.act = null; stall(P, 0, 0); satt = s; sattK = 1; Tuss.lek = null; stall(Tuss, -1.15, .3); Tuss.idle = 5; for (const n of S.friends) if (PALS[n]) { away(n, false); const m = PALS[n].get(); if (!m) continue; m.leave = 0; m.m.r.visible = true; if (n === 'kotte') { m.up = 0; m.climb = 0; } else { m.mal = m.sitt = null; m.luft = m.alt = 0; } stall(m, n === 'kotte' ? .95 : -1.5, n === 'kotte' ? -.15 : -.75); }
    S.glim = 100; tired = false; S.lys = 0; P.still = 0; look.copy(P.pos); kino.k = 1; visa(P.x + .7, P.pos.y + 1.5, P.z, 1e9, -.32, 1); $('say').hidden = true; document.querySelector('.fri')?.remove();
    document.body.classList.add('slutet'); $('slut').hidden = false; mode = 'play'; f.classList.remove('on'); sfx.fan(); hud(); save(); setTimeout(() => $('ga').focus({ preventScroll: true }), 900);
  }, 1300);
}
$('ga').onclick = () => { $('slut').hidden = true; document.body.classList.remove('slutet'); kino.t = 0; res(true); };
$('stanna').onclick = () => { $('slut').hidden = true; document.body.classList.remove('slutet'); kino.t = 0; P.still = 0; if (!has('resa')) { track('resa'); hud(); } say('Jag', 'I morgon, Tuss. I kväll sitter vi här.'); save(); };

// ---------- Resan över bergen och staden ----------
let T2 = null; const NAMN = { bim: 'Bim', alma: 'Alma', lovisa: 'Lovisa', gosta: 'Gösta', frans: 'Frans', tove: 'Tove', pappa: 'Pappa' };
const stadSyn = () => T2?.lag(has('lampa') ? 2 : has('stand') ? 1 : 0);
function byggStad() {
  if (T2) return; T2 = St.stad(); scene.add(T2.g);
  makeIcons(() => Object.entries(NAMN).map(([k, n]) => { const f = St.folk(St.FOLK[k]); f.r.remove(f.body); f.body.remove(f.aL, f.aR); f.lids.visible = k === 'pappa'; f.eyes.visible = k !== 'pappa'; const g = new THREE.Group(), h = f.head; h.position.set(0, 0, 0); h.scale.setScalar(1.2); h.rotation.x = -.3; g.add(h); return [k, g, 1.22, .35]; }).concat([['stand', new THREE.Group(), 1, 0]]).filter(q => q[0] !== 'stand').concat([['lampa', St.alvasLampa(), 1.15, .3]])); stadSyn(); icons['gösta'] = icons.gosta;
}
const stadUV = () => W.fran(P.x, P.z), vidKorg = () => { const [u, v] = stadUV(); return Math.hypot(u - W.KORG[0], v - W.KORG[1]) < 3.6; };
// hur ljust det är där pojken står: 1 på marknadsgatan, 0 i gränden, på gården och i det mörka hörnet
// nere i kanalen är det mörkt, men lyktorna längs muren lyser ner på sina ställen
const VIDMUR = W.LYKTOR.filter(l => l[1] > 0).map(l => l[0]);
function ljusK() {
  const [u, v] = stadUV(), g = smooth(-8.5, -4.2, v) * (has('lampa') ? 1 : smooth(-21, -16.5, u)); if (v < 6.8) return g;
  return lerp(g, .8 * smooth(13, 10, v) * Math.max(...[...VIDMUR, ...has('lampa') ? [-20.5] : []].map(l => smooth(4.6, 1.8, Math.abs(u - l)))), smooth(6.8, 9, v));
}
let stadK = 1; const sL = { x: 400, z: 0 };
function stadsljus() { // evig skymning: varm på gatan, blå och matt utanför
  const k = stadK; mixC(sun.color, 0x8fa6e0, 0xffa678, k); sun.intensity = lerp(1.9, 1.7, k); mixC(hemi.color, 0x5a74a4, 0x8f82ac, k); mixC(hemi.groundColor, 0x30384a, 0x5a4034, k); hemi.intensity = lerp(2.5, 2.3, k); mixC(fog.color, 0x1c2438, 0x3a2f48, k);
  sd.set(.62, .62, .48).normalize(); const tx = 46 / 2048, X = Math.round(look.x / tx / 8) * tx * 8, Z = Math.round(look.z / tx / 8) * tx * 8; sun.target.position.set(X, look.y, Z); sun.position.copy(sun.target.position).addScaledVector(sd, 55); nightK = .92; setNight(.3); G.U.uRim.value.copy(hemi.color).multiplyScalar(.75);
}
function stadsLampa(dt, fl) { // den närmaste lyktan får kasta riktigt ljus
  const [u, v] = stadUV(); let b = null, m = 1e9; for (const [a, c, h, s] of [...W.LYKTOR.map(l => [l[0], l[1] * .8, 3.6, 1]), ...has('lampa') ? [[W.TOVE[0], -1.8, 2.9, .95]] : [], [...W.KORG, 3.1, .9]]) { const d = Math.hypot(a - u, c - v) - (s > 1 ? 1.5 : 0); if (d < m) { m = d; b = [a, c, h, s]; } }
  const [x, z] = W.till(b[0], b[1]), byt = Math.hypot(x - sL.x, z - sL.z) > .3; sL.i = clamp((sL.i ?? 0) + (byt ? -dt * 5 : dt * 2.5)); if (byt && sL.i <= 0) { sL.x = x; sL.z = z; sL.y = b[2]; sL.s = b[3]; } fireL.color.setHex(0xff9c4c); fireL.position.set(sL.x, sL.y || 3.6, sL.z); fireL.distance = 15; fireL.intensity = 24 * sL.i * (sL.s || 1) * fl;
  if (lysK > .01 && !safe) { fireL.color.setHex(0xffe9b0); fireL.position.set(P.x + .5, 4.6, P.z + .5); fireL.distance = 21; fireL.intensity = 40 * lysK; }
}
const skog = () => [natur, grass, ...marker]; let varT = null, fioT = 0, fioN = 0, snT = 0;
const LAT = [0, 2, 4, 5, 7, 7, 5, 4, 2, 4, 5, 2, 0, null, 7, null, 9, 9, 7, 5, 4, 5, 7, 4, 2, 4, 2, -1, 0, null, null, null];
function stadStep(dt, t) {
  const s = iStad() && mode !== 'title'; if (varT !== s) { varT = s; for (const o of skog()) o.visible = !s; if (T2) T2.g.visible = s; } if (!s || !T2) return;
  stadK += (ljusK() - stadK) * Math.min(1, dt * 1.8); const [u, v] = stadUV(); St.leva(T2, dt, t, u, v);
  const df = Math.hypot(u - W.FRANS[0], v - W.FRANS[1]); if (mode === 'play' && df < 20 && (fioT -= dt) < 0) { fioT = .24; const n = LAT[fioN++ % LAT.length]; if (n !== null) sfx.fiol(392 * 2 ** (n / 12), smooth(20, 3, df)); }
  if (mode === 'play' && v > 4.4 && !S.tips.includes('kanal') && $('say').hidden && $('card').hidden && $('sheet').hidden && !document.querySelector('.fri,.quest')) { S.tips.push('kanal'); anN = 1; say('Jag', KANAL); }
  const de = Math.hypot(u - W.EKA[0], v - W.EKA[1]); if (mode === 'play' && de < 13 && (snT -= dt) < 0) { snT = 3.4; sfx.snark(smooth(13, 2, de)); }
  const K = W.till(...W.KORG); if (Math.random() < dt * 10) fxA.emit(K[0] + rand(-.2, .2), 1.3, K[1] + rand(-.2, .2), rand(-.3, .3), rand(1, 2.2), rand(-.3, .3), 1.7, .07, 0xffa040, 1, .3);
  for (const r of T2.rok) if (Math.random() < dt * 2.2) { const [x, z] = W.till(r.x, r.z); if (Math.hypot(x - P.x, z - P.z) < 26) fxN.emit(x, r.y, z, .3, .8, .1, 4.5, 1.1, 0x9a94a4, .18, .02, .1); }
  if (Math.random() < dt * 6) fxA.emit(look.x + rand(-8, 8), rand(.5, 3.5), look.z + rand(-8, 8), rand(-.1, .3), rand(.05, .2), rand(-.2, .2), 4, .05, stadK > .5 ? 0xffc27a : 0x9fb8e8, .6, 0, 0);
  if (known(goal('tove')) && !has('tove') && Math.random() < dt * 4) { const [x, z] = W.till(W.TOVE[0] + rand(-1, 1), -3); fxA.emit(x, rand(1.2, 2.2), z, 0, .3, 0, 1.5, .14, 0xcfe6ff, .9); }
}
// res: gå till staden eller hem. Alla vänner följer med
function res(stad) {
  if (mode !== 'play' || iStad() === stad) return; sheet(); $('big').hidden || openMap(false); const f = $('fade'); f.classList.add('on'); P.stop(); P.act = null; mode = 'rest';
  setTimeout(() => {
    const ny = stad && !has('resa'); if (stad) byggStad(); if (ny) { S.built.push('resa'); S.paid.resa = {}; } const [x, z] = stad ? W.till(24.4, 1.8) : [1.2, 3.4];
    satt = null; Tuss.task = null; Tuss.lek = null; scent = null; high = null; near = null; S.sniff = null; for (const l of loot.splice(0)) { scene.remove(l.o); S.when[l.src] = -999; S.gone.push(l.src); } S.gone = [...new Set(S.gone)]; if (kast) slutKast();
    P.pos.set(x, heightAt(x, z), z); P.a = stad ? -Math.PI / 4 : Math.PI / 4; const flytt = (m, r) => { if (!m) return; m.stop(); m.task = null; const s = spot(P, r); m.pos.set(s.x, heightAt(s.x, s.z), s.z); m.a = P.a; m.pop = 1; }; flytt(Tuss, 1.5); Tuss.idle = 0;
    for (const n of ['kotte', 'flinga']) if (friend(n)) { const m = PALS[n].get(); if (!m) continue; away(n, false); m.leave = 0; m.m.r.visible = true; flytt(m, n === 'kotte' ? 2.2 : 2); if (n === 'kotte') { m.up = 0; m.climb = 0; m.kl = null; } else { m.mal = m.sitt = null; m.luft = m.alt = 0; } }
    if (!stad) { S.day++; S.t = 16.5; } S.glim = Math.max(S.glim, 50); tired = false; S.lys = 0; P.still = 0; P.sp = 0; stadK = 1; lightT = 0; safe = true; S.prev = null; S.track = nextGoal(); look.copy(P.pos); kino.t = kino.k = 0; hamR = hamR >= 0 ? 7 : hamR; nya(); mode = 'play'; stadStep(0, T); camera(0, true); f.classList.remove('on'); hud(); save();
    if (ny) { sfx.fan(); fri('Kapitel två', 'Staden bakom bergen', 'Två dagar har ni gått. Så många ljus, Tuss!', 'klar'); setTimeout(() => iStad() && newQuest('omkring'), 5200); } else say('', stad ? 'Marknadsgatan lyser som förut.' : 'Hemma igen. Det luktar granskog och aska.');
  }, 1300);
}
const HEJ = {
  bim: ['Välkommen, välkommen! Bullarna är varma och hunden får smaka först.', 'Mitt bröd jäser bäst när Frans spelar. Han vet inte om det.', 'Ta en bulle till. Du ser ut att ha gått långt.'],
  alma: ['Nej men, ett nytt ansikte! Och en så fin hund. Mina äpplen kommer från andra sidan kanalen. Den är torr nu, så jag går rakt över.', 'Förr kom det folk ända från skogen hit. Sedan slocknade lyktan där hemma hos er.', 'Röda är sötast. Gröna är modigast.'],
  lovisa: ['Ser du alla lyktor? De flesta är mina. Men den finaste i hela gatan är någon annans, och den är släckt.', 'Håll dig där det lyser. Bortom gatan är det mörkt, och där har ingen tänt på länge.', 'Förr speglade sig alla lyktorna i kanalen. Det var fint det.', 'En riktig lampa behöver någon som bryr sig om den.'],
  gosta: ['Hm? Garn! Allt är garn, om man har tid. Den där halsduken är förresten mycket välgjord.', 'Ett stånd längre bort är det mörkt. Där sitter hon för sig själv, den lilla. Hon säger inte mycket.', 'Jag stickar en mössa till din ekorre. Det tar en stund.'],
  frans: ['Hör du? Den här låten handlar om en flicka som följde ett vatten. Hon lärde mig den själv.', 'Tuss håller takten med svansen! Det gör inte alla.', 'Jag spelar tills alla har gått hem. Ingen går någonsin hem.'],
};
// svaren när man letar efter Toves pappa: tillsammans leder de från gatan, in i gränden och till bakgården
const SETT = {
  gosta: 'Toves pappa? Han gick förbi här och nynnade, med hela famnen full av nät. Han tappade något borta vid muren.',
  lovisa: 'Han gick in i gränden, den mellan mitt stånd och Almas. Han ville inte låna någon lykta. Ta det försiktigt, det är mörkt där.',
  alma: 'Åh, han! Han köpte ett äpple och gäspade så stort att det nästan trillade i. Sedan svängde han in i gränden här bredvid.',
  bim: 'Han brukar vila sig på bakgården, längst in bakom gränden. Bara fem minuter, säger han alltid.',
  frans: 'Jag har inte sett honom, men jag hör honom. När jag tar en paus är det någon som snarkar bakom husen.',
  g1: 'Toves pappa? Ja, han hälsade så vänligt. Han gick åt gränden till.', g2: 'Han frågade mig efter plankor. Sedan såg han en eka och glömde visst bort plankorna.', g3: 'Farbrorn med nätet? Han gick och gäspade hela vägen in i gränden!',
};
// och när man letar plankor
const PLANK = {
  bim: 'Plankor? Det låg en alldeles vid porten när jag öppnade i morse. Jag höll på att snubbla på den.',
  alma: 'Det ligger bråte i hela kanalen. En sticker rakt upp ur leran, jag går alltid runt den.',
  lovisa: 'Han hade plankor under armen när han gick in i gränden. De ligger nog kvar på gården, där han somnade.',
  gosta: 'Kanalen är full av gammalt trä. Trappan ner ligger en bit bort längs muren, och det finns en till borta vid porten.',
  frans: 'Det ligger en lös bräda högst upp på bryggan. Den knarrar i fiss när det blåser. Men dit upp når nog bara någon som klättrar.',
};
const fragan = f => { const k = f.id === 'tove' ? null : has('tove') && !has('pappa') ? 'pappa' : has('pappa') && !has('stand') && plankor() < 6 && PLANK[f.id] ? 'stand' : null; return k && !(f.sagt === k && (f.vax = !f.vax)) ? k : null; };
let fragT = 0; function fraga(f, k) { // pojken frågar, och svaret kommer strax efter
  const vem = NAMN[f.id] || '', svar = () => { if (iStad() && $('card').hidden) say(vem, (k === 'stand' ? PLANK : SETT)[f.id]); }; f.hal = 7; clearTimeout(fragT); if (f.sagt === k) return svar(); f.sagt = k; sfx.pick(); say('Jag', k === 'stand' ? 'Ursäkta, har du sett några gamla plankor?' : 'Ursäkta, har du sett Toves pappa?'); fragT = setTimeout(svar, 2600);
}
function prata(f) {
  const [x, z] = f.id === 'tove' ? W.till(W.TOVE[0] + 1.9, -1.7) : f.salj || f.id === 'frans' ? W.till(...standVid(f.id)) : W.till(f.r.position.x, f.r.position.z);
  if (!P.go(x, z, f.a != null ? 1.5 : .5, () => {
    const [a, b] = W.till(f.r.position.x, f.r.position.z); P.a = Math.atan2(a - P.x, b - P.z); { const k = fragan(f); if (k) return fraga(f, k); } if (f.a != null) { f.hal = 4; return say('', ['God kväll! Akta fötterna, det är kullersten.', 'Vilken hund! Han ser klok ut.', 'Ursäkta, jag ska bara köpa bröd.'][+f.id[1] - 1]); } if (f.id === 'tove') return motTove();
    const l = HEJ[f.id], n = f.n || 0; f.n = n + 1; sfx.pick(); say(NAMN[f.id], l[n % l.length]); if (known(goal('omkring')) && !S.halsat.includes(f.id)) { S.halsat.push(f.id); hud(); save(); if (S.halsat.length > 2 && !has('omkring')) { finish(goal('omkring')); setTimeout(() => { if (!iStad() || has('tove')) return; sfx.caw(); newQuest('tove'); setTimeout(() => say('Flinga', 'Kra! Flinga stirrar mot det mörka ståndet längst bort på gatan. Hon känner igen något.'), 3000); }, 5200); } }
  })) sfx.no();
}
let toveN = 0;
function laga() { // sex plankor blir ett helt stånd
  const [x, z] = W.till(W.TOVE[0] - .3, -1.9); P.go(x, z, .5, () => { if (has('stand')) return; const [a, b] = W.till(W.TOVE[0] - .3, -3.3); P.a = Math.atan2(a - P.x, b - P.z); visa(a, 1.4, b, 6, -.1, .7);
    P.do('lyft', 3, 5, () => { sfx.chop(); shake = .08; for (let i = 0; i < 10; i++) fxN.emit(a + rand(-1.2, 1.2), rand(.2, 1.2), b + rand(-1, 1), rand(-1, 1), rand(.4, 1.4), rand(-1, 1), 1.1, .5, 0xa8977a, .4); }, () => { if (has('stand')) return; finish(goal('stand')); sfx.build(); shake = .2; burst(a, 1.5, b, 0xffc86a);
      setTimeout(() => { if (!iStad() || has('lampa')) return; card('tove', 'Uppdrag klart', 'Ståndet är helt!', 'Det står rakt! Det har det inte gjort på jättelänge. Tack, allihop!', () => card('lampa', 'På disken', 'Alvas lampa', 'Lampan är Alvas. Hon byggde den själv. Men den har varit släckt sedan hon gick, för här i staden växer inget som lyser.', () => { newQuest('lampa'); setTimeout(() => iStad() && !has('lampa') && say('Jag', 'Tuss! Lyktsvamparna som vi packade!'), 3000); })); }, 3400); }); });
}
function tandLampan() {
  const [x, z] = W.till(W.TOVE[0], -1.9); P.go(x, z, .5, () => { if (has('lampa')) return; const [a, b] = W.till(W.TOVE[0], -3.25); P.a = Math.atan2(a - P.x, b - P.z); visa(a, 1.4, b, 9, -.05, .7);
    P.do('pick', 1.8, 1, null, () => { if (has('lampa')) return; finish(goal('lampa')); sfx.fan(); shake = .1; for (let i = 0; i < 5; i++) setTimeout(() => burst(a + rand(-1.4, 1.4), rand(1.2, 3), b + rand(-.6, 1), [0xffc86a, 0x7dffe4, 0xffe9b0][i % 3]), i * 300);
      setTimeout(() => { if (iStad() && has('lampa')) card('tove', 'Alvas lampa lyser', 'Precis som förr', 'Den lyser precis som när Alva var här! Titta, folk kommer redan.', () => card('stjarnplanka', 'Tove tittar på plankan', 'Alvas stjärna', 'Var den i kanalen? Då är det hennes. Hon ristade en överallt där hon gick, så att hon skulle hitta hem igen.', () => setTimeout(() => iStad() && say('Jag', 'Då gick hon genom kanalen, Tuss. Vi får hålla utkik efter fler stjärnor.'), 400))); }, 4200); }); });
}
function motTove() {
  if (has('lampa')) return say('Tove', ['Titta vad många som kommer hit nu! Lampan syns ända till porten.', 'Fiskarna har pappa snidat. Han säger att han minns hur de ser ut.', 'Undrar om Alva ser ljuset, var hon än är.'][toveN++ % 3]);
  if (has('stand')) return buildGoal('lampa');
  if (has('pappa')) {
    const klart = () => plankor() > 5 ? buildGoal('stand') : say('Tove', plankor() ? `Åh, ${plankor()} ${plankor() === 1 ? 'planka' : 'plankor'} redan! Med sex blir ståndet som nytt.` : 'Sex plankor räcker. Pappa brukar lägga ifrån sig saker lite överallt.');
    if (S.tips.includes('berattat')) return klart(); S.tips.push('berattat'); save(); return card('tove', 'Du berättar om ekan', 'Igen!', 'I ekan? Igen! Han somnar så fort han sätter sig i en båt, även när den står på land.\n\nLåt honom sova. Ståndet kan vi väl laga själva?', klart);
  } if (has('tove')) return say('Tove', linor() ? 'Fiskelina? Den är pappas. Han har alltid fickorna fulla.' : 'Pappa hämtar plankor till mig. Han är visst inte tillbaka än.');
  if (!has('omkring')) return say('Tove', 'Hej. Jag har inget att sälja just nu.'); if (!out('flinga') && friend('flinga')) call('flinga'); sfx.magic();
  card('tove', 'Det mörka ståndet', 'Flickan i mörkret', 'Vänta. Den där fågeln … det är ju Flinga! Hon satt alltid på min systers axel. Känner du Alva?', () =>
    card('jag', 'Du berättar', 'Alvas ljus', 'Vi hittade hennes plan och byggde klart huset. När Stora lyktan tändes låg det ett brev där. Vi har följt hennes ljus hit, över bergen.', () =>
      card('tove', 'Alvas lillasyster', 'Tove', 'Alva är min storasyster! Hon bodde här medan det fanns vatten i kanalen. När den sinade gick hon för att se vart vattnet tog vägen. Hon mår bra, hon skriver ibland. Stjärnan på skylten har hon snidat.', () => card('tove', 'Alvas lillasyster', 'Ståndet är trasigt', 'Men mitt stånd är trasigt, så jag kan inte tända hennes lampa. Pappa hämtar plankor åt mig. Han gick i morse.', () => { finish(goal('tove')); setTimeout(() => { if (has('pappa')) return; newQuest('pappa'); S.sniff = 'lina'; hud(); save(); setTimeout(() => iStad() && !linor() && say('Jag', 'I morse? Så lång tid tar det väl inte att hämta plankor. Kom, Tuss, vi tar reda på vart han gick.'), 3000); }, 3600); }))));
}
const KANAL = 'Oj, Tuss, kolla! Inte ens en droppe vatten i kanalen.'; let anN = 0; const anTorr = () => say('Jag', [KANAL, 'Till och med båtarna ligger kvar där nere.', 'Undrar vart vattnet tog vägen.', 'Man ser på stenarna hur högt vattnet gick förr.'][anN++ % 4]);
function vidEkan() {
  const [x, z] = W.till(W.EKA[0] + 1.3, W.EKA[1] + 1.9); P.go(x, z, .7, () => {
    const [a, b] = W.till(...W.EKA); P.a = Math.atan2(a - P.x, b - P.z); if (has('pappa')) return say('Pappa', 'Zzz … bara fem minuter till … zzz.'); if (!has('tove')) return say('Jag', 'Någon sover i en eka, mitt på en gård. Vi ska inte väcka honom.');
    sfx.snark(1); card('pappa', 'I en eka på bakgården', 'Toves pappa', 'Zzz … det nappar, Tove … zzz … en stor en …\n\nHan sover med hatten över näsan och nätet som täcke. Han ser ut att ha det alldeles utmärkt.', () => { W.items.forEach(i => { if (i.type === 'lina' && !S.gone.includes(i.id)) S.gone.push(i.id); }); finish(goal('pappa')); fynd(); setTimeout(() => { if (!iStad() || has('stand')) return; newQuest('stand'); S.sniff = 'planka'; hud(); save(); setTimeout(() => iStad() && !plankor() && say('Jag', 'Vi låter honom sova, Tuss. Men plankorna har han tappat överallt. Vi hittar dem åt Tove!'), 3000); }, 4200); });
  });
}

const CAB = ['grund', 'vaggar', 'tak', 'skorsten', 'dorr', 'flojel'];
const redo = id => { const g = goal(id); return kan(g) && !missing(g).length; }, SAMMA = ['timmer', 'vass', 'kada', 'naver'], antal = (k, n) => `${n} ${n === 1 || SAMMA.includes(k) ? ITEM[k][0].toLowerCase() : { ved: 'ved', sten: 'stenar', svamp: 'lyktsvampar', fjader: 'silverfjädrar', stjarna: 'stjärnskärvor' }[k]}`;
function byggTap(ids) { // tryck på platsen: bygg om allt finns, säg annars vad som saknas
  const l = ids.filter(id => !has(id) && known(goal(id))), v = id => id === S.track, id = l.find(i => v(i) && redo(i)) || l.find(redo) || l.find(i => v(i) && kan(goal(i))) || l.find(i => kan(goal(i))) || l[0]; if (!id) return has('brasa') ? null : say('Jag', 'Först behöver vi eld.'); if (redo(id)) return buildGoal(id);
  const g = goal(id), m = open(g) ? missing(g).map(k => antal(k, g.cost[k] - have(k))) : null; track(id); hud(); save(); say('', m ? `${g.name}: det saknas ${m.length > 1 ? m.slice(0, -1).join(', ') + ' och ' : ''}${m.at(-1)}.` : `${g.name} kan byggas efter ${goal(g.req.find(x => !has(x))).name.toLowerCase()}.`);
}
function glittra(dt) { // guldstoft där något är redo att byggas
  if (mode !== 'play' || Math.random() > dt * 16) return; if (iStad()) return; const l = GOALS.filter(g => g.cost && redo(g.id)); if (!l.length) return; const g = l[Math.random() * l.length | 0]; let x, z, r = .6; if (CAB.includes(g.id)) { const a = rand(0, 6.28); x = 5.5 + Math.cos(a) * 2.8; z = -7 + Math.sin(a) * 2.3; r = .2; } else if (g.id === 'lyktor') [x, z] = LAMPS[Math.random() * 4 | 0]; else [x, z] = g.at;
  if (Math.hypot(x - P.x, z - P.z) < 26) fxA.emit(x + rand(-r, r), heightAt(x, z) + rand(.2, .9), z + rand(-r, r), 0, .55, 0, 1.6, .17, 0xffd06a, 1);
}
function buildGoal(id) {
  const g = goal(id); if (has(id) || !known(g) || !open(g) || missing(g).length) return; if (!har(g)) return say('', 'Det får vänta tills du är hemma i gläntan.'); sheet(); if (id === 'stora' && Flinga?.task?.ph === 'eld') return; track(id); hud(); if (g.gora) return g.gora();
  const [x, z, r] = g.at; P.go(x, z, r, () => { P.a = Math.atan2((CAB.includes(id) ? 5.5 : x) - P.x, (CAB.includes(id) ? -7 : z) - P.z); P.do(g.gor ? 'pick' : 'chop', 1.8, 3, () => { if (g.gor) return sfx.dig(); sfx.chop(); for (let i = 0; i < 10; i++) fxN.emit(P.x + Math.sin(P.a) * rand(.6, 2), P.pos.y + .2, P.z + Math.cos(P.a) * rand(.6, 2), rand(-1, 1), rand(.4, 1.4), rand(-1, 1), 1.1, .5, 0xa8977a, .4); }, () => id === 'stora' ? eld(g) : finish(g)); }); if (dist(P, { x, z }) > 6) say('', `Du går ${id === 'stora' ? 'upp på Trollkullen' : 'hem till gläntan'} för att ${gor(g)[2]}.`);
}
const pops = [];
// Vad varje bygge tänder i världen. Husets delar tänds via sitt id. Samma lista används för att göra och ångra.
const SYNS = { brasa: fire.lit, yxa: axeProp, stora: torn.lit };
function show(id, anim, on = true) {
  const o = SYNS[id] || (CAB.includes(id) ? cab.part[id] : null); if (o) o.visible = on; ruin.vagg.visible = !has('grund'); ruin.skorsten.visible = !has('skorsten'); ruin.hog.forEach(h => h.visible = !has('grund')); stadSyn(); if (on && anim && CAB.includes(id)) pops.push({ o, t: 0 });
}
function finish(g) {
  for (const k in g.cost) { const a = Math.min(S.store[k] || 0, g.cost[k]); S.store[k] = (S.store[k] || 0) - a; if (g.cost[k] > a) S.bag[k] -= g.cost[k] - a; } S.built.push(g.id); S.paid[g.id] = g.cost || {}; if (g.cost?.[S.sniff] || SAK[S.sniff]?.[1] === g.id) S.sniff = null; show(g.id, true); if (g.at) { sfx.build(); shake = .2; } const c = CAB.includes(g.id) ? { x: 5.5, z: -5.4 } : g.at ? { x: g.at[0], z: g.at[1] } : { x: P.x, z: P.z }; burst(c.x, heightAt(c.x, c.z), c.z, 0xffc86a); if (g.at) for (let i = 0; i < 26; i++) fxN.emit(c.x + rand(-2.5, 2.5), heightAt(c.x, c.z) + .2, c.z + rand(-.5, 1), rand(-1, 1), rand(.3, 1), rand(0, 1.2), 1.7, 1, 0xb5a588, .35);
  const L = { brasa: 'Elden sprakar i den gamla eldstaden. Nu behöver vi en yxa, eller så tittar vi närmare på ruinen. Du bestämmer.', yxa: 'Yxan ligger fint i handen. Nu går det att hugga fallna stammar.', lyktor: 'Lyktorna tänds, en efter en. Stolparna längs stigarna går också att tända, tryck på en så sätter du dit en lyktsvamp.', grund: 'Den gamla grunden bär igen. Nu kan väggarna resas.', vaggar: 'Väggarna står! Tak, skorsten och dörr kan komma i vilken ordning du vill.', tak: 'Nu regnar det inte in.', vaska: 'Näver och flätad vass. Nu ryms 16 saker på ryggen.', skorsten: 'Röken letar sig ut över trädtopparna.', tove: '', pappa: '', omkring: '', stand: 'Gamla plankor, men rakare än förr.', lampa: 'Det mörka hörnet är inte mörkt längre.', packa: 'Svamparna ligger längst ner i ryggsäcken och lyser. Nu är ni redo.', dorr: 'Ett varmt ljus i fönstret. Tryck på dörren när du vill sova.', flojel: 'Stjärnan snurrar i vinden. Nu är det ett hem. Men hör, något ropar långt borta!' };
  if (S.track === g.id || !S.track || has(S.track)) after(); if (g.id === 'brasa' && !has('ruin') && S.track !== 'ruin') S.prev = 'ruin'; nya(); hud(); klarText(g, L[g.id]);
  if (g.id === 'ruin') card('ritning', 'Alvas plan, sida 1 av 4', 'En gammal ritning', PLAN1, () => newQuest('grund'));
  if (g.id === 'packa') setTimeout(() => has('packa') && kapitelslut(), 5200);
  if (g.id === 'blick') setTimeout(() => newQuest('flojel'), 4200); if (g.id === 'flojel') { setTimeout(sfx.caw, 1500); setTimeout(() => newQuest('fagel'), 4600); }
  if (!S.fin && HEM.every(has)) { S.fin = 1; setTimeout(() => { document.querySelector('.fri')?.remove(); sfx.fan(); for (let i = 0; i < 5; i++) setTimeout(() => burst(5.5 + rand(-3, 3), heightAt(5, -5) + rand(3, 6), -6 + rand(-2, 2), [0xffc86a, 0x7dffe4, 0xff8a6a][i % 3]), i * 380); card('ritning', 'Huset är klart', 'Precis som på ritningen', 'Där det låg en ruin står det ett hus igen. Ta ett steg bakåt med Tuss och titta på det.', () => newQuest('blick')); }, 3600); } save();
}
function sleep(inne) { // hängmattan ger 50 glimmer, stugan fyller på helt
  const f = $('fade'); f.classList.add('on'); P.stop(); mode = 'rest'; setTimeout(() => { if (S.t > 5) S.day++; S.t = 6.6; S.glim = inne ? 100 : Math.min(100, S.glim + 50); tired = false; S.lys = 0; P.pos.set(...(inne ? [4.8, 0, -4] : [-4.6, 0, 1.1])); P.pos.y = heightAt(P.x, P.z); Tuss.task = null; const s = spot(P, 1.5); Tuss.pos.set(s.x, heightAt(s.x, s.z), s.z); Tuss.stop(); look.copy(P.pos); vanish(Kotte); P.still = 0; if (Kotte && out('kotte')) { const k = spot(P, 2.2); Kotte.task = null; Kotte.up = 0; Kotte.climb = 0; Kotte.stop(); Kotte.pos.set(k.x, heightAt(k.x, k.z), k.z); } vanish(Flinga); if (Flinga && out('flinga')) { const k = spot(P, 2); Flinga.task = null; Flinga.mal = null; Flinga.luft = 0; Flinga.alt = 0; Flinga.pos.set(k.x, heightAt(k.x, k.z), k.z); } mode = 'play'; f.classList.remove('on'); say('', `God morgon! Dag ${S.day}. ${inne ? 'Du sov gott i huset och din glimmer är full.' : 'Hängmattan gav dig 50 glimmer.'}`); hud(); save(); }, 1300); }

// ================= Kamera och pekskärm =================
let yaw = Math.PI / 4, zoom = 1.25, shake = 0; const look = V(0, 0, 0), tmp = V(0, 0, 0), ray = new THREE.Raycaster(), intro = { k: 0 };
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, touch ? 2.1 : 2) * q.res); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fxA.u.k.value = fxN.u.k.value = h * R.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); }
const q = { res: 1, t: 0, n: 0, lvl: 0 }; addEventListener('resize', resize); resize();
const kino = { t: 0, k: 0, x: 0, y: 0, z: 0, z0: .7, m: .5 }, visa = (x, y, z, t, z0 = .7, m = .5) => Object.assign(kino, { x, y, z, t, z0, m });
function camera(dt, first) {
  kino.t -= dt; kino.k += ((kino.t > 0 ? 1 : 0) - kino.k) * Math.min(1, dt * 1.6); const kk = kino.k * kino.k * (3 - 2 * kino.k);
  const port = clamp(1.25 - cam.aspect, 0, .75), D0 = (17 + port * 9) * zoom, k = intro.k, e = k * k * (3 - 2 * k), short = innerHeight < 480 ? .88 : 1;
  tmp.set(P.x, P.pos.y + 1, P.z); if (P.sp > 1) tmp.addScaledVector(V(Math.sin(P.a), 0, Math.cos(P.a)), .9); if (kk > .001) tmp.lerp(V(kino.x, kino.y, kino.z), kk * kino.m); const T0 = V(hamC.x + .35 + port * .1, hamC.y + .72, hamC.z + .35); tmp.lerpVectors(T0, tmp, e); first ? look.copy(tmp) : look.lerp(tmp, 1 - Math.exp(-dt * (k < 1 ? 9 : 4.5)));
  const d = lerp(6.4 + port * 5.5, D0 * short, e) * (1 + kino.z0 * kk), p = lerp(.56, .87 - (1 - zoom) * .25, e), y = lerp(Math.PI / 4 - .12, yaw, e); cam.position.set(look.x + Math.sin(y) * Math.cos(p) * d, look.y + Math.sin(p) * d, look.z + Math.cos(y) * Math.cos(p) * d); cam.position.y = Math.max(cam.position.y, heightAt(cam.position.x, cam.position.z) + 1.2); if (shake > .001) { cam.position.x += rand(-shake, shake) * .3; cam.position.y += rand(-shake, shake) * .3; shake *= Math.exp(-dt * 9); } cam.lookAt(look); cam.updateMatrixWorld(); fog.near = d + 9; fog.far = d + 62; G.WU.fogR.value.set(fog.near, fog.far);
}
const project = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight, tmp.z]; };
function groundAt(sx, sy) { ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2), cam); const { origin: o, direction: d } = ray.ray; const f = t => o.y + d.y * t - heightAt(o.x + d.x * t, o.z + d.z * t); let a = 0; for (let t = .5; t < 110; t += .5) { if (f(t) < 0) { let b = t; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; f(m) < 0 ? b = m : a = m; } return { x: o.x + d.x * b, z: o.z + d.z * b }; } a = t; } return null; }
function tap(sx, sy) {
  if (mode !== 'play') return; if (P.act) return; let best = null, bd = 1; const c = (x, y, z, r, fn) => { const [a, b, w] = project(x, y, z); if (w > 1) return; const d = Math.hypot(a - sx, b - sy) / r; if (d < bd) { bd = d; best = fn; } }, s = innerHeight / 700 / zoom;
  for (const it of live.values()) if (dist(it, P) < 34) { if (it.kind === 'tree') { c(it.o.position.x, it.o.position.y, it.o.position.z, 44, () => act(it)); c(it.x, it.y + 1, it.z, 30, () => act(it)); } else if (it.kl) c(it.o.position.x, it.o.position.y + .2, it.o.position.z, 44, () => act(it)); else c(it.x, it.y + (it.kind === 'birch' ? 1 : .3), it.z, it.kind === 'log' ? 46 : 34, () => act(it)); }
  for (const l of loot) if (l.t > .6) { const o = l.o.position; c(o.x, o.y + .25, o.z, 42, () => grab(l)); }
  c(Tuss.x, Tuss.pos.y + .5, Tuss.z, 32 * Math.max(1, s), pet); for (const w of wild) c(w.x, w.pos.y + .3, w.z, 36, () => { if (friend('kotte')) return say('', 'En vild ekorre. Den är skygg och har fullt upp med sitt. Kotte räcker gott som vän.'); P.go(w.x, w.z, 4); say('', 'Smyg dit och stå sedan alldeles stilla.'); }); if (Kotte?.leave) c(Kotte.x, Kotte.pos.y + .3, Kotte.z, 34, () => call('kotte')); else if (Kotte && out('kotte')) c(Kotte.x, Kotte.pos.y + .3, Kotte.z, 28, () => { P.go(Kotte.x, Kotte.z, 1.1, () => { P.do('pet', 1.2, 1); sfx.chirp(); hearts(Kotte.pos); }); });
  for (const s of SITS) for (const k of [-.5, 0, .5]) c(s.x + s.u[0] * k, fire.g.position.y + .25, s.z + s.u[1] * k, 26, () => sattDig(s));
  c(0, fire.g.position.y + .3, 0, 46, () => has('brasa') ? near2({ x: 0, z: 0 }, 1.8, () => say('', 'Värmen från elden fyller sakta på din glimmer.')) : byggTap(['brasa'])); c(hamC.x, hamC.y + .8, hamC.z, 60, () => near2(hamC, 1.5, () => ask('Sova i hängmattan till morgonen? Det ger 50 glimmer.', 'Sov', () => sleep(false)))); c(CHEST[0], chest.g.position.y + .3, CHEST[1], 38, () => near2({ x: CHEST[0], z: CHEST[1] }, 1.2, () => { chest.t = 1.4; redo('vaska') ? ask('Allt till den större ryggsäcken finns här. Ska du sy den nu?', 'Sy', () => buildGoal('vaska')) : sheet('vaska'); })); if (!has('yxa')) c(3.6, stump.position.y + .4, 1.6, 40, () => byggTap(['yxa'])); if (known(goal('lyktor')) && !has('lyktor')) for (const [x, z] of LAMPS) c(x, heightAt(x, z) + 1, z, 40, () => byggTap(['lyktor'])); { const y = cab.g.position.y; if (HEM.every(has) && !has('blick')) c(5.5, y + 1.2, -5.5, 95, titta); else if (has('dorr')) c(4.8, y + 1.2, -5, 60, () => P.go(4.8, -4.1, .5, () => ask('Sova i huset till morgonen? Det fyller på all glimmer.', 'Sov', () => sleep(true)))); else if (!has('ruin')) { ruin.hog.forEach((h, i) => S.lyft.includes(i) || c(5.5 + h.b.x, y + .3, -7 + h.b.z, 40, () => lyft(i))); c(5.5, y + .8, -6.8, 95, () => lyft()); } if (CAB.some(id => !has(id) && known(goal(id)))) { const f = () => byggTap(CAB); if (!has('dorr')) c(5.5, y + .6, -6.6, 95, f); if (has('vaggar')) c(5.5, y + 3.6, -7, 80, f); if (has('vaggar') && !has('skorsten')) c(8.4, y + 1.5, -7.5, 50, () => byggTap(['skorsten'])); } }
  if (!Flinga?.leave && Flinga && out('flinga')) c(Flinga.x, Flinga.pos.y + Flinga.alt + .3, Flinga.z, 28, () => { sfx.caw(); if (!Flinga.luft) P.go(Flinga.x, Flinga.z, 1, () => { P.do('pet', 1.2, 1); hearts(V(Flinga.x, Flinga.pos.y + Flinga.alt, Flinga.z)); }); }); else if (Flinga?.leave) c(Flinga.x, Flinga.pos.y + Flinga.alt, Flinga.z, 34, () => call('flinga'));
  if (kanTanda()) POST.forEach((p, i) => { if (!S.posts.includes(i) && dist(p, P) < 30) c(p.x, p.y + .8, p.z, 34, () => tand(i)); });
  if (known(goal('flojel')) && !has('fagel') && dist(BO, P) < 34) { const f = () => boVantar() ? act(BO) : near2(BO, 3, () => say('', S.fag ? 'Korpen tittar ner på dig. Hon vill se ljus hela vägen innan hon vågar flyga.' : 'Ett gammalt dött träd. Något silvrigt glimmar i toppen.')); c(BO.x, BO.y + 1, BO.z, 40, f); c(BO.x + .3, BO.y + 5.2, BO.z + .3, 48, f); }
  if (dist(W.TORN, P) < 34) { const g = goal('stora'), y = torn.g.position.y, f = () => near2(W.TORN, 2.7, () => { if (has('stora')) return say('', 'Stora lyktan brinner lugnt och lyser över hela skogen.'); if (known(g) && !missing(g).length) return buildGoal('stora'); say('', known(g) ? 'Lyktan är för slät att klättra på, men Flinga kan flyga upp med elden när vi har allt som behövs.' : 'En jättelik gammal lykta av sten. Den har varit släckt länge.'); }); c(W.TORN.x, y + 1.2, W.TORN.z, 60, f); c(W.TORN.x, y + 5.5, W.TORN.z, 60, f); }
  if (dist(KI, P) < 34) { c(HX.x, HX.y + 1.2, HX.z, 52, haxan); c(KI.x, KI.y + .6, KI.z, 46, haxan); }
  if (T2) for (const f of T2.folk) { const [x, z] = W.till(f.r.position.x, f.r.position.z); if (dist({ x, z }, P) < 34) c(x, 1.15 * f.r.scale.y / 1.3, z, 40, () => prata(f)); if (f.salj || f.id === 'tove') { const [X, Z] = W.till(f.u - W.SIDA[0], -3); c(X, 1.1, Z, 46, () => prata(f)); } }
  if (T2) { const [x, z] = W.till(...W.EKA), [a, b] = W.till(...W.KORG), [e, h] = W.till(...W.BRUNN), [i, j] = W.till(27, 1.8); c(x, .8, z, 60, vidEkan); for (const [m, n] of W.EKOR) { const [q, r] = W.till(m, n); if (dist({ x: q, z: r }, P) < 20) c(q, -1.4, r, 46, () => near2({ x: q, z: r }, 2.2, anTorr)); } { const [q, r] = W.till(W.TOVE[0], -3); if (known(goal('stand'))) c(q, 1.1, r, 54, () => prata(T2.tove)); } c(a, 1, b, 40, () => near2({ x: a, z: b }, 1.7, () => say('', 'Eldkorgen värmer och fyller sakta på din glimmer.'))); c(e, 1, h, 40, () => near2({ x: e, z: h }, 1.9, () => say('Jag', 'Långt där nere blänker det. Här finns lite vatten kvar i alla fall.'))); c(i, 1.6, j, 56, () => { const [u, v] = W.till(25.6, 1.8); P.go(u, v, .5, () => ask('Gå hem över bergen till gläntan?', 'Gå hem', () => res(false))); }); }
  if (best) return best(); const g = groundAt(sx, sy); if (!g) return; if (iStad()) { const [u, v] = W.fran(g.x, g.z); if (v > 14) [g.x, g.z] = W.till(u, 13.9); } if (P.go(g.x, g.z)) { const e = P.path.at(-1); ring.position.set(e[0], Math.max(heightAt(e[0], e[1]), W.waterAt(e[0], e[1])) + .12, e[1]); ring.t = .7; ring.visible = true; } else sfx.no();
}
const ptr = new Map(); let pin = null, dead = false;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp }); if (ptr.size === 2) { const [a, b] = ptr.values(); pin = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(a.y - b.y, a.x - b.x), z: zoom, y: yaw }; P.dir = null; dead = true; } });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; if (p.r && e.buttons) yaw -= (e.clientX - p.x) * .006; p.x = e.clientX; p.y = e.clientY; if (pin && ptr.size === 2) { const [a, b] = ptr.values(); let r = Math.atan2(a.y - b.y, a.x - b.x) - pin.a; r = Math.atan2(Math.sin(r), Math.cos(r)); yaw = pin.y + r; } });
const up = e => { const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); if (!ptr.size) { P.dir = null; pin = null; if (!dead && e.type === 'pointerup') { const dt = e.timeStamp - p.t, dx = e.clientX - p.x0, dy = e.clientY - p.y0, d = Math.hypot(dx, dy); if (d < 14 && dt < 400) tap(e.clientX, e.clientY); else if (d > 42 && dt < 300 && mode === 'play') { const [x, z] = toWorld(dx, dy); flick(x, z); S.tips.includes('svep') || S.tips.push('svep'); } } dead = false; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
const toWorld = (dx, dy) => { const l = Math.hypot(dx, dy) || 1, s = Math.sin(yaw), c = Math.cos(yaw); return [(c * dx + s * dy) / l, (-s * dx + c * dy) / l]; };
const keys = new Set(); addEventListener('keydown', e => { if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (e.code === 'Escape') { openMap(false); return sheet(); } if (e.code === 'KeyM' && !e.repeat && mode === 'play') return openMap($('big').hidden); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space' || e.code === 'Digit1') { e.preventDefault(); askDog(); } if (e.code === 'Digit2') sendSq(); if (e.code === 'KeyE' && mode === 'play') pickNear(); if (e.code === 'KeyB') book(); if (e.code === 'KeyL') tandLys(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function steer(dt) {
  if (keys.has('KeyQ')) yaw -= dt * 1.6; if (keys.has('KeyE')) yaw += dt * 1.6; P.dir = null; if (mode !== 'play' || P.act || !$('slut').hidden) return; const k = (a, b) => keys.has(a) || keys.has(b), kx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), ky = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); if (kx || ky) { P.stop(); P.dir = [...toWorld(kx, ky), 1]; return; }
  if (ptr.size === 1 && !dead) { const p = [...ptr.values()][0]; if (performance.now() - p.t > 300) { const [a, b] = project(P.x, P.pos.y + .6, P.z), dx = p.x - a, dy = (p.y - b) * 1.25, d = Math.hypot(dx, dy); P.stop(); if (d > 26) P.dir = [...toWorld(dx, dy), d > 95 ? 1 : .55]; } }
}

// ================= Ljus och dygn =================
const KF = [[0, 0x8fb0ec, 1.7, 0x4a68a4, 0x222c38, 1.7, 0x15243a, 48], [4.6, 0x8fb0ec, 1.4, 0x4c669c, 0x242c34, 1.6, 0x18243a, 40], [5.6, 0xffa070, .9, 0x7a7fa0, 0x2a2824, 1, 0x57606f, 20], [7, 0xffcf92, 3.9, 0x8fa8c8, 0x3e3a26, 1.05, 0x4a5d68, 27], [10, 0xffe3b4, 4.5, 0x9ab4d0, 0x474430, 1.1, 0x4b626c, 40], [15, 0xffe0ac, 4.5, 0x9ab4d0, 0x474430, 1.1, 0x4e6269, 42], [18.5, 0xffb566, 3.9, 0x93a0c0, 0x40382a, 1, 0x5b5a5e, 25], [20.3, 0xff8450, 1.4, 0x6a6f9a, 0x2a2628, .95, 0x453f58, 14], [21.4, 0x8fb0ec, 1, 0x4a6298, 0x222a34, 1.5, 0x18233a, 30], [24, 0x8fb0ec, 1.7, 0x4a68a4, 0x222c38, 1.7, 0x15243a, 48]], ca = new THREE.Color(), cb = new THREE.Color(), mixC = (o, a, b, t) => o.copy(ca.setHex(a)).lerp(cb.setHex(b), t); let nightK = 0; const sd = V(0, 1, 0);
function daylight() {
  if (iStad() && mode !== 'title') return stadsljus(); const h = S.t; let i = 0; while (KF[i + 1][0] <= h) i++; const a = KF[i], b = KF[i + 1], t = (h - a[0]) / (b[0] - a[0]); mixC(sun.color, a[1], b[1], t); sun.intensity = lerp(a[2], b[2], t); mixC(hemi.color, a[3], b[3], t); mixC(hemi.groundColor, a[4], b[4], t); hemi.intensity = lerp(a[5], b[5], t) * 1.75; mixC(fog.color, a[6], b[6], t); const el = lerp(a[7], b[7], t) * Math.PI / 180, day = h > 5.1 && h < 21.2, az = day ? lerp(-2.5, -5.0, (h - 5.1) / 16.1) : -.9 - Math.PI / 1.4;
  sd.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); const tx = 46 / 2048, X = Math.round(look.x / tx / 8) * tx * 8, Z = Math.round(look.z / tx / 8) * tx * 8; sun.target.position.set(X, look.y, Z); sun.position.copy(sun.target.position).addScaledVector(sd, 55); nightK = h < 5 || h > 21 ? 1 : h < 6.2 ? smooth(6.2, 5, h) : smooth(19.4, 21, h); setNight(nightK); G.WU.uSun.value.copy(sd); G.WU.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity * .5); G.WU.uSky.value.copy(fog.color).multiplyScalar(1.5); G.WU.uAmb.value = lerp(1, .22, nightK); G.U.uRim.value.copy(hemi.color).multiplyScalar(lerp(.75, .9, nightK));
}

// ================= Gränssnitt =================
let sayT; const ord = t => t.split(' ').map((w, i) => `<span class="ord" style="animation-delay:${i * 45}ms">${w}</span>`).join(' ');
function ruta(who, txt, val, ms) { const e = $('say'); e.innerHTML = (who ? `<div class="namn">${who}</div>` : '') + `<div class="rad">${who ? `<div class="bild"><img src="${icons[who.toLowerCase()]}" alt=""></div>` : ''}<p>${ord(txt)}</p></div>${val}`; e.hidden = false; { const p = e.querySelector('p'); if (!val && p.offsetHeight < 40) p.style.paddingBottom = '1px'; } // en rad: mitt i, flera rader: lite mer luft under
  e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; clearTimeout(sayT); sayT = setTimeout(() => e.hidden = true, ms); }
function say(who, txt) { ruta(who, txt, '', 3600 + txt.length * 52); }
const tip = (k, t) => { if (S.tips.includes(k)) return; S.tips.push(k); say('', t); };
function ask(t, yes, fn) { ruta('', t, `<div class="val"><button id="yes">${yes}</button><button id="no">Inte nu</button></div>`, 12000); $('yes').onclick = () => { $('say').hidden = true; fn(); }; $('no').onclick = () => { $('say').hidden = true; }; }
const chip = (k, t, n, m, c, sil) => `<span${c ? ` data-c="${c}"` : ''} class="chip${n >= m ? ' ok' : ''}${c && wanted() === c ? ' nos' : ''}"><img src="${icons[k]}" alt=""${sil ? ' style="filter:brightness(0) invert(.75)"' : ''}>${t} <b>${n}/${m}</b></span>`;
const chips = g => g.steg ? g.steg().map(q => chip(q.k, q.t, q.n, q.m, q.c, q.sil)).join('') : Object.entries(g.cost).map(([k, n]) => chip(k, ITEM[k][0], Math.min(n, have(k)), n, k)).join('');
function hud() {
  lant.g.visible = known(goal('lyktor')); lant.on.forEach(o => o.visible = has('lyktor')); const g = goal(S.track); $('goal').hidden = !g; if (g) { const r = open(g) && !missing(g).length; $('gname').textContent = g.name; $('gchips').innerHTML = chips(g); $('gbuild').hidden = !r; $('gbuild').textContent = gor(g)[0]; $('gwait').textContent = open(g) ? '' : `Först: ${goal(g.req.find(x => !has(x))).name}`; }
  { const o = goal(other()), b = $('gother'); b.hidden = !o; if (o) b.innerHTML = `<b>${o.name}</b><small>${!open(o) ? 'Väntar' : o.steg ? o.steg().map(q => `${q.t} ${q.n}/${q.m}`).join(', ') : missing(o).length ? Object.entries(o.cost).map(([k, n]) => `${ITEM[k][0]} ${Math.min(n, have(k))}/${n}`).join(', ') : `Redo att ${gor(o)[1]}`}</small>`; }
  $('orbf').style.height = $('orbg').style.height = S.glim + '%'; $('orbn').textContent = Math.round(S.glim); $('orb').setAttribute('aria-label', `Glimmer ${Math.round(S.glim)} av 100`);
  lysHud(); $('bagn').textContent = `${used()}/${cap()}`; $('bag').classList.toggle('full', used() >= cap()); $('bag').classList.toggle('ny', !!S.ny || ready()); $('bag').style.setProperty('--f', Math.min(100, used() / cap() * 100) + '%'); $('bag').setAttribute('aria-label', `Dagbok: uppdrag, ryggsäck och djur. Ryggsäcken har ${used()} av ${cap()} platser fyllda`); $('pets').innerHTML = ANIMALS.map(a => friend(a.id) ? `<button data-a="${a.id}" aria-label="${a.name}, ${a.kind}${lyser(a.id) ? ', redo' : out(a.id) ? '' : ', borta. Tryck för att kalla'}" class="${lyser(a.id) ? 'lit' : !out(a.id) ? 'rest' : ''}"><img src="${icons[a.id]}" alt="">${a.id === 'tuss' && behov() ? `<i><img src="${pic(behov())}" alt=""${behov() === 'ekorre' || behov() === 'lina' && !linor() ? ' style="filter:brightness(0) invert(.8)"' : ''}></i>` : ''}<span>${out(a.id) || (a.id === 'kotte' && high) ? a.name : 'Kalla'}</span></button>` : `<button data-a="?${a.id}" class="lock" aria-label="Okänt djur"><img src="${icons[a.id]}" alt=""><span>Okänd</span></button>`).join('') ;
  if (!$('sheet').hidden && vy !== 'test') sheet(tab);
}
function lysHud() { const b = $('lys'), n = doser(), on = S.lys > 0; b.hidden = !has('haxa') || !(morkt() || on); if (b.hidden) return; b.firstChild.src !== icons.pulver && (b.firstChild.src = icons.pulver); b.lastChild.textContent = on ? Math.ceil(S.lys) : n; b.style.setProperty('--f', S.lys / LYS * 100 + '%'); b.classList.toggle('slut', !on && !n); b.classList.toggle('pa', on); b.setAttribute('aria-label', on ? `Lyspulvret lyser, ${Math.ceil(S.lys)} sekunder kvar` : `Tänd lyspulver, räcker ${n} gånger`); } $('lys').onclick = tandLys;
$('pets').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a === 'tuss') askDog(); else if (a === 'kotte') sendSq(); else if (a === 'flinga') sendFl(); else if (a) say('', info(a.slice(1)).lock); };
$('gother').onclick = () => { const o = other(); if (o) { track(o); sfx.pick(); hud(); save(); } }; $('gbuild').onclick = e => { e.stopPropagation(); buildGoal(S.track); }; $('ginfo').onclick = e => { const k = e.target.closest('.chip')?.dataset.c; k ? choose(k) : sheet('bygg'); }; const ready = () => GOALS.some(g => g.id !== 'resa' && har(g) && kan(g) && !missing(g).length), book = () => { if (!$('sheet').hidden) return sheet(); const t = S.ny || ready() ? 'bygg' : used() >= cap() ? 'vaska' : tab; S.ny = 0; sheet(t); hud(); }; $('bag').onclick = book; $('orb').onclick = () => say('', 'Glimmer är kraften till tunga sysslor och till djurens hjälp. Mörkret tär på den, mest långt från ljus. Brasan, Stenringen, lyktsvampar och sömn fyller på.');
const rad = g => { const o = open(g), r = o && !missing(g).length, las = g.id === 'brev' && lasta() ? '<button data-las="1">Läs</button>' : ''; return `<article class="${S.track === g.id ? 'cur' : ''}"><div><h3>${g.name}</h3><p>${o ? txt(g) : `Kräver ${goal(g.req.find(x => !has(x))).name.toLowerCase()} först.`}</p><div class="chips">${chips(g)}</div></div>${las}${r ? `<button class="go" data-b="${g.id}">${gor(g)[0]}</button>` : S.track === g.id ? '<em>Vald</em>' : `<button data-f="${g.id}">Välj</button>`}</article>`; };
// bara det som är kvar att göra, valt uppdrag först
const lista = () => { const k = GOALS.filter(known).sort((a, b) => (b.id === S.track) - (a.id === S.track)), del = (n, l) => l.length ? `<h4>${n}</h4>${l.map(rad).join('')}` : ''; const v = k.filter(g => !has(g.id)), n = v.filter(g => !har(g) && g.id !== 'resa').length; return del('Berättelsen', v.filter(g => !g.opt && har(g))) + del('Vid sidan om', v.filter(g => g.opt && har(g))) + (GOALS.every(g => has(g.id) || g.opt) ? '<p class="note">Härnäst ska Toves pappa få glimmer så att han vaknar. Den delen är inte byggd än.</p>' : '') + (n ? `<p class="note">${n === 1 ? 'Ett uppdrag' : `${n} uppdrag`} väntar ${iStad() ? 'hemma i gläntan' : 'i staden'}.</p>` : ''); };
let tab = 'bygg', vy = ''; function sheet(t = '') {
  const s = $('sheet'); s.hidden = !t; if (!t) return; vy = t; if (t !== 'test') tab = t; $('tabs').innerHTML = [['bygg', 'Uppdrag'], ['vaska', 'Ryggsäck'], ['djur', 'Djurbok']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${k === t}">${n}</button>`).join('');
  $('body').innerHTML = t === 'test' ? testMeny() : t === 'bygg' ? lista()
    : t === 'vaska' ? `<div class="load"><b>Ryggsäck ${used()} av ${cap()}</b><div><span style="width:${Math.min(100, used() / cap() * 100)}%"></span></div><p>Timmer tar två platser, allt annat en. Nära kistan i gläntan töms ryggsäcken av sig själv. Det du plockat växer tillbaka i skogen efter ett dygn eller två.</p></div>${has('resa') ? `<article class="pet"><img src="${icons.karta}" alt=""><div><h3>Vägen över bergen</h3><p>${iStad() ? 'Hem till gläntan.' : 'Till marknadsgatan i staden.'}</p></div><button data-res="1">Gå dit</button></article>` : ''}${has('haxa') ? `<article class="pet"><img src="${icons.pulver}" alt=""><div><h3>Lyspulver</h3><p>En lyktsvamp och en näver per nypa. Lyser i ${LYS} sekunder och håller mörkret borta från din glimmer. ${doser() ? `Räcker till ${doser()}.` : 'Ingredienserna är slut.'}</p></div>${doser() && morkt() ? '<button data-lys="1">Tänd</button>' : ''}</article>` : ''}${has('ruin') ? `<article class="pet"><img src="${icons.ritning}" alt=""><div><h3>Alvas plan</h3><p>${lasta() > 2 ? 'Alla fyra sidor är hittade.' : `${lasta() + 1} av 4 sidor hittade.`}</p></div><button data-las="1">Läs</button></article>` : ''}<div class="grid">${Object.entries(ITEM).map(([k, [n, i]]) => `<button data-s="${k}" class="${have(k) ? '' : 'none'}${wanted() === k ? ' sel' : ''}" aria-pressed="${wanted() === k}"><img src="${icons[k]}" alt=""><b>${n}<br><i>${S.bag[k] || 0}</i> + <i>${S.store[k] || 0}</i> i kistan</b><small>${i}</small></button>`).join('')}${S.van && !friend('kotte') ? `<button data-s="ekorre" class="${wanted() === 'ekorre' ? 'sel' : ''}"><img src="${icons.kotte}" alt="" style="filter:brightness(0) opacity(.65)"><b>Okänt spår</b><small>Något som kanske kan klättra</small></button>` : ''}</div><p class="note">Tryck på det Tuss ska nosa efter. Han säger till när han är nära något.</p>`
      : ANIMALS.map(a => `<article class="pet ${friend(a.id) ? '' : 'unk'}"><img src="${icons[a.id]}" alt=""><div><h3>${friend(a.id) ? `${a.name}, ${a.kind.toLowerCase()}` : 'Okänt djur'}</h3><p>${friend(a.id) ? a.txt + (a.cost ? ` Kostar ${a.cost} glimmer.` : '') : a.lock}</p></div>${a.bored && friend(a.id) ? `<button data-k="${a.id}">${out(a.id) ? 'Låt vila' : 'Kalla'}</button>` : ''}</article>`).join('') ;
}
// Endast för speltest: gör uppdrag klara utan att samla, eller börja om. Öppnas genom att hålla in "Speltest" en sekund.
const testMeny = () => { const st = iStad(), L = st ? GOALS.filter(g => g.ort === 'stad') : [...GOALS].sort((a, b) => has(a.id) - has(b.id) || (b.id === S.track) - (a.id === S.track)); return '<h3>Speltest</h3><p>Gör uppdrag klara utan att samla, eller ångra dem.' + (st ? ' Här visas bara stadens uppdrag. Gläntans finns i menyn när du är hemma.' : '') + '</p>' + L.map(g => { const d = has(g.id), b = d ? beror(g.id) : []; return `<article class="${d ? 'done' : ''}"><div><h3>${g.name}</h3><p>${d ? b.length ? `Ångrar även ${b.map(q => q.name.toLowerCase()).join(', ')}.` : 'Klart.' : g.id === S.track ? 'Valt uppdrag' : kan(g) ? '' : g.id === 'haxa' ? 'Syns i loggen först när häxan är hittad.' : g.id === 'van' && !S.van ? 'Dyker upp vid en gran som glimmar.' : g.id === 'packa' && has('stora') ? 'Dyker upp när brevet i lyktan är läst.' : `Dyker upp efter ${goal([...g.after || [], ...g.req || []].find(x => !has(x))).name.toLowerCase()}.`}</p></div>${d ? `<button data-angra="${g.id}">Ångra</button>` : kan(g) || g.id === 'van' || g.id === 'haxa' ? `<button data-klar="${g.id}">Gör klart</button>` : ''}</article>`; }).join('') + '<button id="tom">Töm ryggsäck och kista</button><button id="reset">Börja om från början</button>'; };
const beror = id => { const u = []; for (const g of GOALS) if ((g.req?.includes(id) || g.after?.includes(id)) && id !== 'brasa' && has(g.id)) for (const q of [...beror(g.id), g]) u.includes(q) || u.push(q); return u; }; // klara byggen som vilar på id, ytterst först
function angra(id) { // det som användes läggs tillbaka i kistan
  if (!has(id)) return; P.stop(); P.act = null; Tuss.task = null;
  for (const g of [...beror(id), goal(id)]) {
    if (VAN[g.id]) { const a = VAN[g.id], m = PALS[a].get(); S.friends = S.friends.filter(f => f !== a); away(a, false); if (m) scene.remove(m.m.r); high = null; if (a === 'kotte') { Kotte = null; ekorrar(); S.van = 1; } else { Flinga = null; S.fag = 0; } continue; }
    if (g.id === 'haxa') S.lys = 0; if (g.id === 'ruin') { S.lyft = []; } if (SAKTYP(g.id)) S.gone = S.gone.filter(i => W.items[i].type !== SAKTYP(g.id)); if (g.id === 'stand') { S.tips = S.tips.filter(x => x !== 'berattat'); for (const i of W.items) if (i.kl) { if (live.has(i.id)) { live.delete(i.id); scene.remove(i.o); } i.ner = 0; [i.x, i.z] = W.till(W.BRYGGA[0] + .8, W.BRYGGA[2]); i.y = heightAt(i.x, i.z); } } if (g.id === 'omkring') S.halsat = []; if (g.id === 'resa' && iStad()) res(false); if (g.id === 'stigar') { S.store.svamp = (S.store.svamp || 0) + S.posts.length; S.posts = []; for (const i of [...lampor.keys()]) lampa(i, false); }
    S.built = S.built.filter(b => b !== g.id); for (const [k, n] of Object.entries(S.paid[g.id] || g.cost || {})) S.store[k] = (S.store[k] || 0) + n; delete S.paid[g.id]; for (let i = pops.length; i--;) if (pops[i].o === cab.part[g.id]) { pops[i].o.scale.setScalar(1); pops.splice(i, 1); } show(g.id, false, false); }
  if (!has('stora')) S.tips = S.tips.filter(x => x !== 'medd'); S.kand = S.kand.filter(k => known(goal(k))); trad(); fynd(); if (!HEM.every(has)) S.fin = 0; S.prev = null; S.track = known(goal(id)) ? id : nextGoal(); hud(); save();
}
function tom() { // sakerna läggs tillbaka i skogen, annars kan de ta slut
  S.bag = {}; S.store = {}; P.stop(); P.act = null; Tuss.task = null; scent = null; for (const l of loot.splice(0)) scene.remove(l.o); if (Kotte?.task) { Kotte.task = null; Kotte.up = 0; Kotte.climb = 0; }
  S.gone = W.items.filter(it => { if (it.kind === 'fynd') return S.gone.includes(it.id); if (live.has(it.id)) return false; if (it.kind === 'log') { if (dist(it, P) < 1.5) return true; W.addCircle(it.x, it.z, .55); } spawn(it); return false; }).map(it => it.id); hud(); save();
}
function klar(id) {
  const g = goal(id); if (!g || has(id) || (id !== 'resa' && !har(g) && g.ort) || (id !== 'van' && id !== 'haxa' && !kan(g))) return; Tuss.task = null;
  if (id === 'fagel') { S.fag = 1; trad(); const m = vild, s = spot(P, 1.6); m.pos.set(s.x, heightAt(s.x, s.z), s.z); m.pop = 1; return vanFlinga(m); }
  if (id === 'resa') return res(true); if (id === 'omkring') S.halsat = PRATARE.slice(0, 3);
  if (id === 'stand') S.tips.push('berattat'); if (SAKTYP(id)) { W.items.forEach(i => { if (i.type === SAKTYP(id) && !S.gone.includes(i.id)) S.gone.push(i.id); }); fynd(); } if (id === 'ruin') S.lyft = [0, 1, 2]; if (id === 'stigar') POST.forEach((_, i) => { if (!S.posts.includes(i)) { S.posts.push(i); lampa(i); } });
  if (id === 'van') { const m = wild[0]; if (!m) return; const s = spot(P, 1.6); m.stop(); m.pos.set(s.x, heightAt(s.x, s.z), s.z); m.m.r.visible = true; S.van = 1; return befriend(m); }
  P.stop(); P.act = null; finish(g.cost ? { ...g, cost: {} } : g); if (id === 'stora') { S.tips.push('medd'); setTimeout(medd, 1200); }
}
{ const b = $('ptest'); let h = 0; const slut = () => { clearTimeout(h); h = 0; b.classList.remove('hall'); }; b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); clearTimeout(h); b.classList.add('hall'); b.textContent = 'Håll in …'; h = setTimeout(() => { slut(); b.textContent = 'Speltest'; sheet('test'); }, 1000); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (h) { slut(); setTimeout(() => b.textContent = 'Speltest', 1200); } }; b.oncontextmenu = e => e.preventDefault(); }
$('sheet').onclick = e => { const b = e.target.closest('button'); if (e.target.id === 'sheet' || b?.id === 'x') return sheet(); if (!b) return; const d = b.dataset; if (d.t) sheet(d.t); if (d.b) buildGoal(d.b); if (d.klar || d.angra) { const y = $('body').scrollTop; d.klar ? klar(d.klar) : angra(d.angra); sheet('test'); $('body').scrollTop = y; } if (d.las) { sheet(); card('ritning', `${lasta() + 1} av 4 sidor hittade`, 'Alvas plan', [PLAN1, ...BREV.slice(0, lasta()), ...S.tips.includes('medd') ? [MEDD] : []].join('\n\n')); } if (d.f) { track(d.f); hud(); save(); } if (d.s) { sheet(); choose(d.s); } if (d.lys) { sheet(); tandLys(); } if (d.res) { sheet(); res(!iStad()); } if ('k' in d) { sheet(); toggle(d.k); } if (b.id === 'snd') { mute(!(S.mute = !S.mute ? 1 : 0) ? false : true); b.textContent = S.mute ? 'Ljud av' : 'Ljud på'; } if (b.id === 'tom') { const y = $('body').scrollTop; tom(); sheet('test'); $('body').scrollTop = y; const k = $('tom'); k.textContent = 'Tömt. Sakerna finns i skogen igen'; setTimeout(() => k.textContent = 'Töm ryggsäck och kista', 2500); } if (b.id === 'reset') { if (b.dataset.sure) { try { localStorage.removeItem(KEY); } catch { } S = START(); S.x = undefined; window.claude?.hot?.snapshot(() => ({})); location.reload(); mode = 'title'; } else { b.dataset.sure = 1; b.textContent = 'Säker? Allt raderas. Tryck igen'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Börja om från början'; }, 3500); } } };
let kortSlut = null; const kort = []; function card(...a) { if (!$('card').hidden) return kort.push(a); const [ic, k, t, p, slut, nu] = a; $('cimg').hidden = !icons[ic]; $('cimg').src = icons[ic] || ''; $('ck').textContent = k; $('ct').textContent = t; $('cp').textContent = p; $('cp').classList.toggle('lang', p.length > 260); $('card').hidden = false; $('cp').scrollTop = 0; kortSlut = slut || null; $('cok').focus({ preventScroll: true }); nu?.(); } $('cok').onclick = () => { $('card').hidden = true; const f = kortSlut; kortSlut = null; f?.(); if (kort.length) card(...kort.shift()); };
const ptrs = ['tuss', 'kotte', 'flinga'].map(k => { const e = document.createElement('div'); e.className = 'ptr'; e.hidden = true; e.innerHTML = `<b></b><img src="${icons[k]}" alt="">`; $('hud').append(e); return e; });
function pointers() { // pil + bild i kanten för djur utanför skärmen
  const w = innerWidth, h = innerHeight, L = 38, Rr = w - 38, Tp = Math.min(200, h * .36), Bt = h - 124; [Tuss, out('kotte') ? Kotte : null, out('flinga') ? Flinga : null].forEach((m, i) => {
    const e = ptrs[i]; if (!m || mode !== 'play') { e.hidden = true; return; } const [x, y, z] = project(m.x, m.pos.y + .4 + (m.up || m.alt || 0), m.z), on = z < 1 && x > -8 && x < w + 8 && y > -8 && y < h + 8; e.hidden = on; if (on) return;
    const X = m.x - P.x, Z = m.z - P.z, c = Math.cos(yaw), s = Math.sin(yaw), dx = c * X - s * Z, dy = (s * X + c * Z) * .8, a = Math.atan2(dy, dx), ox = w / 2, oy = (Tp + Bt) / 2, k = Math.min((Rr - L) / 2 / Math.max(.001, Math.abs(Math.cos(a))), (Bt - Tp) / 2 / Math.max(.001, Math.abs(Math.sin(a))));
    e.style.transform = `translate(${ox + Math.cos(a) * k}px,${oy + Math.sin(a) * k}px)`; e.firstChild.style.transform = `rotate(${a}rad)`; });
}
// oupptäckt mark: rutnät om 4 m som avslöjas där pojken går
const FN = 55, FC = W.SIZE / FN, SEE = 17, fogA = new Uint8Array(FN * FN), fogCv = document.createElement('canvas'); fogCv.width = fogCv.height = FN; const fogX = fogCv.getContext('2d'); let fogAt = -1;
function reveal(x, z, rad = SEE) { if (W.iStad(x)) return; let ch = 0; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const k = j * FN + i; if (!fogA[k] && Math.hypot((i + .5) * FC - W.HALF - x, (j + .5) * FC - W.HALF - z) < rad) fogA[k] = ch = 1; } if (ch) fogDraw(); }
function fogDraw() { const im = fogX.createImageData(FN, FN); let n = 0, all = 0; for (let k = 0; k < FN * FN; k++) { im.data.set([29, 38, 34, fogA[k] ? 0 : 255], k * 4); const i = k % FN, j = k / FN | 0; if (i > 2 && j > 2 && i < FN - 3 && j < FN - 3) { all++; n += fogA[k]; } } fogX.putImageData(im, 0, 0); S.fog = fogA.join(''); $('mpct').textContent = `${Math.round(n / all * 100)} % upptäckt`; }
function fogLoad() { fogA.fill(0); if (S.fog?.length === FN * FN) for (let k = 0; k < fogA.length; k++) fogA[k] = +S.fog[k]; else { reveal(0, 0, 20); for (const p of W.PLACES) if (S.seen.includes(p.name)) reveal(p.x, p.z, p.r); } reveal(P.x, P.z); fogDraw(); }
function house(g, x, y, r) { g.lineJoin = 'round'; g.lineWidth = r * .5; g.strokeStyle = '#1d140b'; const roof = () => { g.beginPath(); g.moveTo(x - r * 1.25, y); g.lineTo(x, y - r * 1.15); g.lineTo(x + r * 1.25, y); g.closePath(); }; g.beginPath(); g.rect(x - r * .85, y - r * .1, r * 1.7, r * 1.1); g.stroke(); roof(); g.stroke(); g.fillStyle = '#f3dfb4'; g.fillRect(x - r * .85, y - r * .1, r * 1.7, r * 1.1); g.fillStyle = '#d4553a'; roof(); g.fill(); g.fillStyle = '#5a3820'; g.fillRect(x - r * .25, y + r * .3, r * .5, r * .7); }
// stora kartan: dra, nyp, tryck för att gå
const bc = $('bigc'), bg = bc.getContext('2d'), mv = { x: 0, z: 0, s: 3 }, mp = new Map(); let mpin = null, mmove = 0;
function openMap(on) { $('big').hidden = !on; if (!on) return; sheet(); P.dir = null; keys.clear(); const b = bc.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); bc.width = b.width * d; bc.height = b.height * d; mv.d = d; mv.x = P.x; mv.z = P.z; mv.s = Math.max(b.width, b.height) / (iStad() ? 62 : 175); $('mpct').hidden = iStad(); bigMap(); }
const toMap = (x, z) => { const c = Math.cos(yaw), s = Math.sin(yaw), X = x - mv.x, Z = z - mv.z; return [bc.width / 2 + (c * X - s * Z) * mv.s * mv.d, bc.height / 2 + (s * X + c * Z) * mv.s * mv.d]; }, unMap = (dx, dy) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [(c * dx + s * dy) / mv.s, (-s * dx + c * dy) / mv.s]; };
// det valda uppdragets platser och det Flinga sett
const mal = () => { const g = goal(S.track); return g && !has(g.id) && open(g) && g.plats ? g.plats() : []; }, synMark = () => markT > 0 ? marken.filter(m => wild.includes(m) || live.has(m.id)) : [];
function bigMap() {
  const g = bg, w = bc.width, h = bc.height, d = mv.d, k = mv.s * d; { const c = iStad() ? W.STAD.x : 0; mv.x = clamp(mv.x, c - 100, c + 100); } mv.z = clamp(mv.z, -100, 100); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1d2622'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(yaw); g.scale(k, k); g.translate(-mv.x, -mv.z); g.drawImage(G.mapCanvas, -W.HALF, -W.HALF, W.SIZE, W.SIZE); g.imageSmoothingQuality = 'high'; g.drawImage(fogCv, -W.HALF, -W.HALF, W.SIZE, W.SIZE); if (iStad()) St.karta(g); g.setTransform(1, 0, 0, 1, 0, 0);
  g.textAlign = 'center'; const label = (t, x, y, c = '#f8efd8', z = 22) => { g.font = `500 ${z * d}px 'Grenze Gotisch',Georgia,serif`; g.lineWidth = 5 * d; g.lineJoin = 'round'; g.strokeStyle = '#10170fd0'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  for (const p of W.PLACES) { const [x, y] = toMap(p.x, p.z); if (p.name === 'Gläntan') { house(g, x, y, 13 * d); label(p.name, x, y + 34 * d); } else if (S.seen.includes(p.name)) label(p.name, x, y); }
  if (iStad()) for (const [n, u, v] of [['Marknadsgatan', 6, 1.6], ['Gränden', 10.6, -13], ['Bakgården', -3, -22.5], ['Kanalen', -4, 12.6], ['Mörka hörnet', -22, 1.5]]) if (S.seen.includes(n)) label(n === 'Mörka hörnet' && has('lampa') ? 'Toves hörn' : n, ...toMap(...W.till(u, v)));
  for (const i of S.posts) { const [x, y] = toMap(POST[i].x, POST[i].z); g.fillStyle = '#0a3a3a'; g.beginPath(); g.arc(x, y, 4.5 * d, 0, 7); g.fill(); g.fillStyle = '#8dffe6'; g.beginPath(); g.arc(x, y, 3 * d, 0, 7); g.fill(); }
  const ruta = (x, y, r, c) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.closePath(); g.lineWidth = 3.5 * d; g.lineJoin = 'round'; g.strokeStyle = '#1d140b'; g.stroke(); g.fillStyle = c; g.fill(); };
  for (const m of synMark()) ruta(...toMap(m.x, m.z), 8 * d, '#dcecff'); for (const m of mal()) ruta(...toMap(m[0], m[1]), 12 * d, '#ffd76a');
  if (P.goal && P.path) { const [x, y] = toMap(P.goal.x, P.goal.z); g.strokeStyle = '#ffe3a0'; g.lineWidth = 3 * d; g.beginPath(); g.arc(x, y, 8 * d, 0, 7); g.stroke(); }
  [[Tuss, 'tuss'], [out('kotte') ? Kotte : null, 'kotte'], [out('flinga') ? Flinga : null, 'flinga']].forEach(([m, n]) => { if (!m || !mimg[n]) return; const [x, y] = toMap(m.x, m.z), r = 13 * d; g.fillStyle = '#161c1c'; g.strokeStyle = '#e0b75c'; g.lineWidth = 2 * d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); if (mimg[n].complete) g.drawImage(mimg[n], x - r, y - r, r * 2, r * 2); });
  const [x, y] = toMap(P.x, P.z); g.translate(x, y); g.rotate(yaw - P.a + Math.PI); g.scale(d, d); g.fillStyle = '#ffe2a0'; g.strokeStyle = '#2a1c0c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 13); g.lineTo(0, 7); g.lineTo(-11, 13); g.closePath(); g.stroke(); g.fill();
}
const mimg = {}; for (const k of ['tuss', 'kotte', 'flinga']) { mimg[k] = new Image(); mimg[k].src = icons[k]; }
const mzoom = f => { mv.s = clamp(mv.s * f, 1.6, 22); bigMap(); };
bc.addEventListener('pointerdown', e => { bc.setPointerCapture(e.pointerId); if (!mp.size) mmove = 0; mp.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (mp.size === 2) { const [a, b] = mp.values(); mpin = { d: Math.hypot(a.x - b.x, a.y - b.y), s: mv.s }; mmove = 99; } });
bc.addEventListener('pointermove', e => { const p = mp.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; mmove += Math.hypot(dx, dy); if (mp.size === 1 && mmove > 8) { const [a, b] = unMap(dx, dy); mv.x -= a; mv.z -= b; } else if (mp.size === 2) { const [a, b] = mp.values(); mv.s = clamp(mpin.s * Math.hypot(a.x - b.x, a.y - b.y) / mpin.d, 1.6, 14); } bigMap(); });
const mup = e => { if (!mp.delete(e.pointerId) || mp.size || e.type !== 'pointerup' || mmove > 8) return; const b = bc.getBoundingClientRect(), [x, z] = unMap(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2), X = mv.x + x, Z = mv.z + z; if (mode !== 'play' || P.act) return; if ((iStad() || Math.max(Math.abs(X), Math.abs(Z)) < 104) && P.go(X, Z)) { openMap(false); say('', 'Du ger dig i väg. Tryck på marken om du vill stanna eller byta riktning.'); } else sfx.no(); };
bc.addEventListener('pointerup', mup); bc.addEventListener('pointercancel', mup); bc.addEventListener('wheel', e => { e.preventDefault(); mzoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
$('mapb').onclick = () => mode === 'play' && openMap(true); $('mx').onclick = () => openMap(false); $('mplus').onclick = () => mzoom(1.4); $('mminus').onclick = () => mzoom(1 / 1.4); $('mme').onclick = () => { mv.x = P.x; mv.z = P.z; bigMap(); }; addEventListener('resize', () => $('big').hidden || openMap(true));
const mm = $('map'), mg = mm.getContext('2d'); let mmT = 0, placeN = '';
function minimap() {
  const s = mm.width, r = s / 2, sc = s / 76, px = W.SIZE / G.MAPN; mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#1d2622'; mg.fillRect(0, 0, s, s); mg.translate(r, r); mg.rotate(yaw); mg.scale(sc, sc); mg.translate(-P.x, -P.z); { const k = Math.round(P.x) * 999 + Math.round(P.z); if (k !== fogAt) { fogAt = k; reveal(P.x, P.z); } } mg.drawImage(G.mapCanvas, -W.HALF, -W.HALF, W.SIZE, W.SIZE); mg.drawImage(fogCv, -W.HALF, -W.HALF, W.SIZE, W.SIZE); if (iStad()) St.karta(mg);
  const dot = (x, z, c, q) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), k = d > 35 ? 35 / d : 1; mg.fillStyle = '#000a'; mg.beginPath(); mg.arc(P.x + dx * k, P.z + dz * k, q + .7, 0, 7); mg.fill(); mg.fillStyle = c; mg.beginPath(); mg.arc(P.x + dx * k, P.z + dz * k, q, 0, 7); mg.fill(); };
  if (Tuss.task?.ph === 'wait') dot(Tuss.x, Tuss.z, '#ffd76a', 2); else dot(Tuss.x, Tuss.z, '#e0954a', 1.3); if (near) dot(near.x, near.z, '#9dffb0', 1.5); for (const m of synMark()) dot(m.x, m.z, '#dcecff', 1.6); for (const m of mal()) if (Math.hypot(m[0] - P.x, m[1] - P.z) > 3) dot(m[0], m[1], '#ffd76a', 2.3);
  { const c = Math.cos(yaw), q = Math.sin(yaw), X = -P.x, Z = -P.z, d = Math.hypot(X, Z), k = d > 33 ? 33 / d : 1; mg.setTransform(1, 0, 0, 1, 0, 0); if (d > 5 && !iStad()) house(mg, r + (c * X - q * Z) * k * sc, r + (q * X + c * Z) * k * sc, s * .062); }
  if (!$('big').hidden) bigMap(); mg.setTransform(1, 0, 0, 1, r, r); mg.rotate(yaw - P.a + Math.PI); mg.fillStyle = '#ffe2a0'; mg.strokeStyle = '#2a1c0c'; mg.lineWidth = s * .012; mg.beginPath(); mg.moveTo(0, -s * .065); mg.lineTo(s * .042, s * .05); mg.lineTo(0, s * .025); mg.lineTo(-s * .042, s * .05); mg.closePath(); mg.fill(); mg.stroke();
  const pl = iStad() ? (n => n === 'Mörka hörnet' && has('lampa') ? 'Toves hörn' : n)(W.plats(P.x, P.z)) : W.PLACES.find(q => Math.hypot(q.x - P.x, q.z - P.z) < q.r)?.name || 'Viskande skogen'; if (pl !== placeN) { placeN = pl; $('place').textContent = pl; if (!S.seen.includes(pl) && mode === 'play') { S.seen.push(pl); if (S.seen.length > 1) { const e = $('disc'); e.textContent = pl; e.hidden = false; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; setTimeout(() => e.hidden = true, 3600); } } } const h = S.t | 0; $('time').textContent = iStad() ? 'Skymning' : `Dag ${S.day}, ${String(h).padStart(2, '0')}:${String((S.t % 1 * 6 | 0) * 10).padStart(2, '0')}`;
}

// ================= Huvudloop =================
let last = 0, T = 0, vaxT = 6, sv = 0, sm = 0, hudT = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = clamp((now - last) / 1000, 0, .25), dt = Math.min(.05, raw); last = now; if (document.hidden) return; T += dt; step(dt); R.render(scene, cam);
  if (++q.n > 60) { q.t += raw; if (q.n > 150) { const f = q.t / 90; q.n = 30; q.t = 0; if (f > .026 && q.lvl < 5) { q.lvl++; if (q.lvl % 2) grass.geometry.instanceCount = Math.max(5000, grass.geometry.instanceCount * .7 | 0); else { q.res = Math.max(.5, q.res * .8); resize(); if (q.lvl === 2) G.antalLager(4); } } } }
}
// mjuk skugga på marken under var och en, så att de står stadigt
const skuggor = () => { let i = 0; const b = G.U.uBl.value, put = (o, w) => { if (i < 6 && o) b[i++].set(o.x, o.y, o.z, w); }; put(B.r.position, .62); put(D.r.position, .8); if (Kotte) put(Kotte.m.r.position, .46); const f = Flinga || vild; if (f && dist(f, P) < 40) put(f.m.r.position, .42); if (dist(HX, P) < 40) put(HX, .8); for (const m of wild) if (m !== Kotte && dist(m, P) < 30) put(m.m.r.position, .46); while (i < 6) b[i++].w = 0; };
function step(dt) {
  const t = T; G.U.uT.value = t; skuggor(); if (mode === 'play' && !iStad()) { S.t += dt / 25 * (S.t > 22 || S.t < 5 ? 2 : 1); if (S.t >= 24) { S.t -= 24; S.day++; } }
  if (hamR >= 0) { hamR += dt; swing(hamR > 6 ? 0 : SIT * Math.cos(hamR * 3.4) * Math.exp(-hamR * 1.25)); if (hamR > 6) hamR = -2; }
  if (mode === 'title') boySleep(t); else if (mode === 'wake') { tT += dt; intro.k = clamp((tT - 2.6) / 3.1); if (tT < .7) { boySleep(t); B.lids.visible = tT < .5; B.eyes.visible = !B.lids.visible; } else { B.body.scale.z = 1; if (tT - dt < .7) Tuss.go(hamC.x + 1.8, hamC.z - .1, .15); else if (!Tuss.path && tT > 1) Tuss.turn(P.x, P.z, dt, 4); boyWake(dt, t); } if (tT > WAKE) { mode = 'play'; P.sp = 0; begin(); } } else { steer(dt); raddStep(dt) || P.step(dt); if (P.footfall) { const w = W.depthAt(P.x, P.z); sfx.step(w > .05); if (w > .05) for (let i = 0; i < 7; i++) fxN.emit(P.x, P.pos.y + w, P.z, rand(-1, 1), rand(1, 2), rand(-1, 1), .5, .13, 0xdfeef0, .7, -7); else if (W.pathDist(P.x, P.z) < 2) fxN.emit(P.x, P.pos.y + .08, P.z, rand(-.3, .3), .3, rand(-.3, .3), .8, .4, 0xa8977a, .25); } boyAnim(dt, t); }
  P.still = mode === 'play' && P.sp < .4 && !P.act && !P.path && !P.dir ? P.still + ($('sheet').hidden && $('big').hidden && $('slut').hidden ? dt : 0) : 0;
  if (mode === 'play') { scentStep(dt); sokStep(dt); flingaLetar(dt); } dogStep(dt, t); zzz(t, mode === 'title' || (mode === 'wake' && tT < .4), mode === 'title' || (mode === 'wake' && tT < .15) || (mode === 'play' && D.lids.visible && Tuss.idle > 24)); wildStep(dt, t); kotteStep(dt, t); flingaStep(dt, t); bollStep(dt); stadStep(dt, t); glittra(dt); haxStep(dt, t); lysBild(dt, t); markT -= dt; if (mode === 'play' && !iStad() && (vaxT -= dt) < 0) { vaxT = 4; vax(); }
  ruin.hog.forEach((h, i) => { const on = S.lyft.includes(i); h.k = on ? Math.min(1, h.k + dt * 1.5) : 0; const e = smooth(0, 1, h.k), s = [-1, .55, 1][i]; h.position.set(h.b.x + s * e * .75, h.b.y + Math.sin(e * Math.PI) * .7 - e * .05, h.b.z + e * .1); h.rotation.set(0, e * .7 * s, e * -.5 * s); if (!on && mode === 'play' && has('brasa') && !has('ruin') && Math.random() < dt * 1.6) fxA.emit(5.5 + h.b.x + rand(-.5, .5), ruin.g.position.y + rand(.3, .8), -7 + h.b.z + rand(-.2, .3), 0, .4, 0, 1.3, .15, 0xfff0c0, .9); });
  lampor.forEach((l, i) => { l.visible = dist(l.position, P) < 55; l.gl.material.opacity = (.2 + nightK * .55) * (.9 + .1 * Math.sin(t * 2 + i)); }); if (S.fag === 1) for (const i of NARA) if (!S.posts.includes(i) && dist(POST[i], P) < 30 && Math.random() < dt * 3) fxA.emit(POST[i].x + rand(-.2, .2), POST[i].y + rand(.9, 1.5), POST[i].z + rand(-.2, .2), 0, .4, 0, 1.2, .14, 0x8dffe6, 1);
  torn.run.forEach((q, i) => q.material.opacity = has('stora') ? .5 : .16 + .14 * Math.sin(t * 1.2 - i)); if (has('stora') && dist(W.TORN, P) < 45) { const k = .85 + Math.sin(t * 9) * .08; torn.fl.forEach((f, i) => { const s = 1 + .2 * Math.sin(t * (7 + i) + i * 2); f.scale.set(1.15 * (2 - s), 2 * s, 1); }); torn.gl.material.opacity = (.35 + nightK * .3) * k; if (Math.random() < dt * 8) fxA.emit(W.TORN.x + rand(-.4, .4), torn.g.position.y + 6.5, W.TORN.z + rand(-.4, .4), rand(-.4, .4), rand(1, 2.5), rand(-.4, .4), 2, .1, 0xffc060, 1, .3); }
  if (Tuss.pop < 1) { Tuss.pop = Math.min(1, Tuss.pop + dt * 1.6); D.r.scale.setScalar(1.12 * Math.max(.01, Tuss.pop)); }
  // saker
  if (mode === 'play' && !P.act && Math.hypot(P.x - CHEST[0], P.z - CHEST[1]) < 4.2) unload(); chest.t -= dt; chest.lid.rotation.x += ((chest.t > 0 ? -1.15 : 0) - chest.lid.rotation.x) * Math.min(1, dt * 9);
  for (const it of live.values()) { const d = dist(it, P); it.o.visible = d < (it.kind === 'tree' ? 26 : 48); if (d > 48 || mode !== 'play') continue; if (it.kind === 'tree') { it.o.material.opacity = .55 + .35 * Math.sin(t * 2.3 + it.a); if (d < 20 && Math.random() < dt * 1.5) fxA.emit(it.o.position.x + rand(-.6, .6), it.o.position.y + rand(-.6, .6), it.o.position.z, 0, -.25, 0, 1.4, .13, it.type === 'fjader' ? 0xcfeeff : 0xffc860, 1); if (d < 7 && !friend('kotte') && !S.van && has('brasa')) tip('glim', 'Något glimmar högt uppe i granen. Tryck på det.'); } else if (it.kind === 'pick') { if (d < 2.2 && it.type === 'ved') tip('plocka', 'Tryck på det du vill plocka upp.'); if (d < 15 && Math.random() < dt * .9) fxA.emit(it.x + rand(-.3, .3), it.y + rand(.2, .6), it.z + rand(-.3, .3), 0, .35, 0, 1.2, .15, 0xfff0c0, .9); } else if (it.kind === 'dig' && d < 16 && Math.random() < dt * 2) fxA.emit(it.x + rand(-.4, .4), it.y + .1, it.z + rand(-.4, .4), 0, .6, 0, 1.3, .14, 0xffdf80, .9); }
  for (const it of live.values()) if (it.ner === 1) { const o = it.o, [x, z] = W.till(W.BRYGGA[0] + 1.9, W.BRYGGA[2] + .5), g = heightAt(x, z); it.fall += dt; o.position.x += (x - o.position.x) * Math.min(1, dt * 5); o.position.z += (z - o.position.z) * Math.min(1, dt * 5); o.position.y -= it.fall * 11 * dt; o.rotation.z = Math.sin(it.fall * 9) * .5; if (o.position.y < g) { o.position.set(x, g, z); o.rotation.z = 0; it.x = x; it.z = z; it.y = g; it.ner = 2; sfx.chop(); burst(x, g, z, 0xd9b27c); } }
  for (let i = loot.length; i--;) { const l = loot[i]; l.t += dt; l.vy -= 11 * dt; const o = l.o.position; if (l.t < .7) { o.x += l.dx * dt; o.z += l.dz * dt; } o.y += l.vy * dt; const g = heightAt(o.x, o.z) + .02; if (o.y < g) { o.y = g; l.vy = l.vy < -3 ? -l.vy * .35 : 0; } l.o.rotation.y += dt * 2; if (Math.random() < dt * 9) fxA.emit(o.x, o.y + .3, o.z, rand(-.3, .3), .5, rand(-.3, .3), .8, .16, 0xffe2a0, 1); const d = Math.hypot(o.x - P.x, o.z - P.z); if (l.t > 2 && d < 8) tip('byte', 'Tryck på det som föll ner för att plocka upp det.'); }
  { const w = Tuss.task; beam.visible = !!w && !w.live && w.it.kind !== 'tree' && live.has(w.it.id) && w.ph === 'wait'; if (beam.visible) beam.position.set(w.it.x, w.it.y + 3.4, w.it.z); }
  if (ring.visible) { ring.t -= dt; ring.scale.setScalar(.45 + ring.t * .8); ring.material.opacity = ring.t * 1.4; if (ring.t <= 0) ring.visible = false; }
  for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt * 1.5; const k = Math.min(1, p.t), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; p.o.scale.set(lerp(.9, 1, e), Math.max(.01, e), lerp(.9, 1, e)); if (k === 1) pops.splice(i, 1); }
  // eld, rök, stämning
  const lit = has('brasa'), fl = .85 + Math.sin(t * 11) * .08 + Math.sin(t * 23.7) * .07, cd = Math.hypot(P.x, P.z); if (lit) { fire.fl.forEach((f, i) => { const s = 1 + .22 * Math.sin(t * (8 + i) + i * 2); f.scale.set(.62 * (2 - s) * 1.05, 1.2 * s, 1); f.material.rotation = Math.sin(t * 5 + i) * .09; }); fire.gl.material.opacity = (.16 + nightK * .3) * fl; const y = fire.g.position.y; if (Math.random() < dt * 9) fxA.emit(rand(-.2, .2), y + .7, rand(-.2, .2), rand(-.3, .3), rand(1, 2.2), rand(-.3, .3), 1.6, .07, 0xffa040, 1, .3); if (Math.random() < dt * 5) fxN.emit(rand(-.1, .1), y + 1.2, rand(-.1, .1), .25, .9, .1, 3.2, .9, 0x8a8a88, .13, 0, .1); if (cd < 12 && Math.random() < dt * 7) sfx.fire(); } { const T = has('stora') && dist(W.TORN, P) < 32; fireL.position.set(T ? W.TORN.x + 1.4 : 0, T ? torn.g.position.y + 5.2 : heightAt(0, 0) + 1, T ? W.TORN.z + 1.4 : 0); fireL.distance = T ? 26 : 15; fireL.intensity = T ? (30 + nightK * 90) * fl : lit ? (9 + nightK * 34) * fl : 0; const L = !T && lysK > .01 && (!lit || cd > 16), H = !T && !L && dist(KI, P) < 24; if (L) { fireL.color.setHex(0xffe9b0); fireL.position.set(P.x + .5, P.pos.y + 4.6, P.z + .5); fireL.distance = 21; fireL.intensity = (2 + nightK * 40) * lysK; } else if (H) { fireL.color.setHex(0x9dffa0); fireL.position.set(KI.x + .9, KI.y + 1.9, KI.z + .9); fireL.distance = 13; fireL.intensity = (1.5 + nightK * 13) * fl; } else fireL.color.setHex(0xff8b3a); if (iStad() && mode !== 'title') stadsLampa(dt, fl); }
  if (has('skorsten') && has('brasa') && Math.random() < dt * 5) { const s = cab.part.smoke; fxN.emit(5.5 + s.x + rand(-.1, .1), cab.g.position.y + s.y, -7 + s.z, .3, .8, .1, 4.5, 1.2, 0xb0b0ac, .22, .02, .1); } if (has('flojel')) cab.part.vane.rotation.y = Math.sin(t * .5) * .9 + .6; cab.part.glas.forEach(g => g.material.opacity = .12 + nightK * .5); cab.part.gm.color.setHex(0xffb54d).multiplyScalar(.55 + nightK * 1.1); lant.gl.forEach((g, i) => g.material.opacity = (.22 + nightK * .55) * (.9 + .1 * Math.sin(t * 2 + i))); rGlow.forEach((g, i) => g.material.opacity = .25 + .25 * Math.sin(t * 1.3 + i));
  if (!iStad() && Math.random() < dt * (nightK > .4 ? 9 : 5)) { const x = look.x + rand(-9, 9), z = look.z + rand(-9, 9), y = heightAt(x, z); nightK > .4 ? fxA.emit(x, y + rand(.4, 1.8), z, rand(-.5, .5), rand(-.1, .3), rand(-.5, .5), 3.5, .15, 0xc8ff70, .95, 0, 0) : fxA.emit(x, y + rand(.5, 3), z, rand(.1, .5), rand(-.1, .1), rand(0, .3), 4, .055, 0xffe9b8, .55, 0, 0); }
  fxA.step(dt); fxN.step(dt); camera(dt); { const p = Kotte?.kl && Kotte.task?.ph !== 'av' ? Kotte.kl.p : null; if (p) { titt.x = p.x; titt.y = p.y; titt.z = p.z; } titt.k += ((p ? 1 : 0) - titt.k) * Math.min(1, dt * 7); } daylight(); G.U.uPl.value.copy(P.pos); G.U.uCen.value.set(look.x - Math.sin(yaw) * 5 * intro.k, look.z - Math.cos(yaw) * 5 * intro.k); pointers(); G.U.uPV.value.set(...(mode === 'title' ? [hamC.x, hamC.y + .8, hamC.z] : [P.x, P.pos.y + .7, P.z])).applyMatrix4(cam.matrixWorldInverse); tmp.set(titt.x, titt.y, titt.z).applyMatrix4(cam.matrixWorldInverse); G.U.uKV.value.set(tmp.x, tmp.y, tmp.z, titt.k);
  if (mode === 'play') glimmer(dt); if ((hudT += dt) > .5) { hudT = 0; $('orbf').style.height = $('orbg').style.height = S.glim + '%'; $('orbn').textContent = Math.round(S.glim); lysHud(); } if ((mmT += dt) > .1 && mode !== 'title') { mmT = 0; minimap(); } if ((sv += dt) > 8) { sv = 0; save(); }
  if (mode === 'play' && !iStad() && !S.fin) { sm += dt; if (sm > 9 && !S.tips.includes('spar')) tip('nos', 'Tuss nosar efter ved. När hans bild lyser har han fått upp ett spår. Tryck på en sak uppe till vänster för att byta.'); if (sm > 45) tip('svep', 'Svep snabbt åt ett håll så springer Tuss en bit dit och nosar.'); if (S.gone.length > 2) tip('hall', 'Håll fingret nere för att styra. Vrid vyn med två fingrar.'); }
}
function begin() { document.body.className = 'play'; if (has('stora') && !S.tips.includes('medd')) setTimeout(medd, 2200); else if (has('packa') && !S.tips.includes('slut')) setTimeout(kapitelslut, 1500); if (!S.tips.includes('start')) { S.tips.push('start'); say('Jag', 'Brr, Tuss! Vilken tur att det fanns en eldstad vid ruinen. Vi letar ved. Tryck på marken för att gå, och på det du vill plocka upp.'); } hud(); save(); }
function wake(fast) { soundOn(); mute(!!S.mute); $('title').classList.add('off'); setTimeout(() => $('title').hidden = true, 700); if (fast) { mode = 'play'; intro.k = 1; look.copy(P.pos); camera(0, true); B.body.scale.z = 1; B.r.quaternion.identity(); swing(0); B.cape.visible = true; begin(); } else { mode = 'wake'; tT = 0; P.a = .8; setTimeout(sfx.bark, 1100); } }
// äldre sparfiler: den som redan byggt på huset har varit i ruinen
function flytta() {
  if (CAB.some(c => c !== 'flojel' && S.built.includes(c)) && !has('ruin')) { S.built.push('ruin'); S.lyft = [0, 1, 2]; } if (S.built.includes('flojel') && !has('blick')) S.built.push('blick');
  S.friends = [...new Set(S.friends)]; S.seen = S.seen.map(n => ({ Lägret: 'Gläntan', Korpåsen: 'Korpdungen' })[n] || n); if (!S.track || !goal(S.track) || has(S.track) || !known(goal(S.track))) S.track = nextGoal(); if (S.prev && (!goal(S.prev) || !known(goal(S.prev)))) S.prev = null;
}
function boot(d) {
  let L = null; if (d?.v === 1) L = d; else try { L = JSON.parse(localStorage.getItem(KEY)); } catch { } const old = L?.v === 1 && L.x != null; if (old) { S = Object.assign(START(), L); if (S.out === false) S.away = ['kotte']; delete S.out; P.pos.x = S.x; flytta(); if (W.blocked(S.x, S.z) && Math.hypot(S.x - 5.5, S.z + 7) < 5) { S.x = 4.7; S.z = -3.8; } { const m = W.nabart(S.x), b = W.blocked(S.x, S.z) || !m[W.ruta(S.x, S.z)] ? W.ledig(S.x, S.z, 20, k => m[k]) : null; if (b) [S.x, S.z] = b; } P.pos.set(S.x, heightAt(S.x, S.z), S.z); const s = spot(P, 1.6); Tuss.pos.set(s.x, heightAt(s.x, s.z), s.z); }
  if (has('resa')) byggStad(); fogLoad(); W.items.forEach(it => { if (it.kind === 'fynd') return; if (!S.gone.includes(it.id)) spawn(it); else if (it.kind === 'log') W.removeSolid(it.x, it.z); }); S.built.forEach(b => show(b)); stadSyn(); S.posts.forEach(i => lampa(i)); ruin.hog.forEach((h, i) => { h.k = S.lyft.includes(i) ? 1 : 0; }); trad(); { const n = S.ny; nya(); if (!old) S.ny = n; } if (friend('flinga')) { const s = spot(P, 2.2); Flinga = mkFl(s.x, s.z); Flinga.m.r.visible = out('flinga'); } if (friend('kotte')) { const s = spot(P, 1.8); Kotte = mkSq(s.x, s.z); Kotte.m.r.visible = out('kotte'); } ekorrar();
  if (!old) Tuss.pos.set(hamC.x + .55, heightAt(-5, 1), hamC.z + 1.05), Tuss.a = 1.9; hud(); if (old && (!S.track || has(S.track))) { S.track = nextGoal(); if (S.track === 'stand' && plankor() < 6) S.sniff = 'planka'; hud(); } if (S.mute) $('snd').textContent = 'Ljud av'; $('wake').textContent = old ? 'Fortsätt' : 'Vakna'; $('wake').hidden = false; $('load').hidden = true; $('wake').onclick = () => wake(old); camera(0, true); R.compile(scene, cam); window.claude?.hot?.snapshot(() => mode === 'title' ? (old ? S : {}) : (S.x = P.x, S.z = P.z, S)); if (d?.v === 1) wake(true); last = performance.now(); requestAnimationFrame(frame);
}
// lyspåsen hänger ovanför glimmern och flyttar sig uppåt när en pratruta ligger i vägen
new ResizeObserver(() => { const r = $('say').getBoundingClientRect(); document.documentElement.style.setProperty('--sy', r.height && r.left < 90 ? r.height + 30 + 'px' : '0px'); }).observe($('say'), { box: 'border-box' });
addEventListener('pagehide', save); if (new URLSearchParams(location.search).has('test')) window.T_ = { plankor, laga, tandLampan, ljusK, res, prata, vidEkan, get T2() { return T2; }, linor, stadsljus, icons, choose, SITS, get satt() { return satt; }, sittplats, topp, pinnar, gain, icons, lyft, titta, tand, klar, angra, vax, trad, sendFl, kasta, finish, known, goal, GOALS, POST, NARA, BO, ruin, torn, bo, nya, get Flinga() { return Flinga; }, get vild() { return vild; }, say, ask, card, pay, newQuest, D, lek, call, leave, out, get S() { return S; }, P, Tuss, wild, live, W, G, R, scene, cam, step, get marken() { return synMark(); }, haxan, tandLys, HX, KI, get lysK() { return lysK; }, askDog, wanted, behov, choose, get langt() { return langt; }, get scent() { return scent; }, get high() { return high; }, B, sleep, get safe() { return safe; }, have, room, used, loot, grab, openMap, reveal, bagcap: cap, sendSq, buildGoal, tap, flick, gain, hud, project, act, get mode() { return mode; }, get Kotte() { return Kotte; }, sheet, setYaw: v => yaw = v, setZoom: v => zoom = v };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
