import * as THREE from 'three';
import * as W from './world.js';
import * as M from './manus.js';
import * as G from './gfx.js';
import * as St from './stad.js';
import * as Bt from './bat.js';
import * as Ba from './ballong.js';
import * as Kj from './koja.js';
import { levaDal } from './dalen.js';
import { levaBerg, bavPose, ESTER, ESTERL, HJORT, LYKTB, ALVL, LUVA, luvPlats } from './berg.js';
import { levaSvart, vid as svVid, langs, LANGD as SVL, HALVA, lyktBild, teckning, flotte, SITS2 } from './svart.js';
import { levaKalla, vid as klVid, langs as klLangs, LANGD as KLL, STJ as KSTJ, MAL as KMAL, ALVP, HINDER } from './kalla.js';
import { bana as hjBana, levaSkog, HJP, spring as hjSpring, stall as hjStall, nast } from './skog.js';
import { sfx, start as soundOn, mute, setNight } from './sound.js';
const { lerp, clamp, smooth, heightAt } = W, $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z), rand = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// de fasta texterna i index.html: data-text syns, data-lage läses upp av skärmläsare och data-titel visas när man pekar
for (const [k, f] of [['text', (e, t) => e.textContent = t], ['lage', (e, t) => e.setAttribute('aria-label', t)], ['titel', (e, t) => e.title = t]]) document.querySelectorAll(`[data-${k}]`).forEach(e => f(e, M.sidan[e.dataset[k]]));

// ================= Speldata: lätt att bygga ut =================
// Här står hur spelet fungerar. Alla texter ligger i manus.js, under samma namn.
const COST = { timmer: 8, naver: 5, dig: 8, kotte: 20, flinga: 12, vacka: 24 }; // vad tunga sysslor kostar i glimmer. Att gå, plocka och följa spår är gratis
const VILA = 50, RYGG = [10, 16]; // vad en natt i hängmattan ger i glimmer, och platserna i den lilla och den stora ryggsäcken
// Sakerna i ryggsäcken. vax: timmar i spelet innan en plockad sak är tillbaka i skogen. plats: hur många platser den tar, om det inte är en
const ITEM = { ved: { vax: 20 }, sten: { vax: 26 }, timmer: { vax: 34, plats: 2 }, vass: { vax: 22 }, naver: { vax: 34 }, kada: { vax: 34 }, svamp: { vax: 14 }, fjader: { vax: 44 }, stjarna: { vax: 52 } };
// Saker som hör till ett uppdrag och inte tar plats i ryggsäcken: vilket uppdrag det är och hur många som finns. De läggs ut i world.js
const SAK = {}, FINNS = {}; for (const i of W.items) if (i.q) { SAK[i.type] = i.q; FINNS[i.type] = (FINNS[i.type] || 0) + 1; }
const hittade = k => W.items.filter(i => i.type === k && S.gone.includes(i.id)).length, alla = k => hittade(k) === FINNS[k], sakerTill = id => Object.keys(SAK).filter(k => SAK[k] === id);
// Platser som flera uppdrag delar
const HUSET = W.CAMP.cabin, STUBBEN = W.CAMP.stump, TROSKEL = [4.7, -4.1, .5], CHEST = [2.9, -2.3], KOJAT = W.vidKojan(-.3, 2), KOJAN = [W.KOJA.x, W.KOJA.z]; // KOJAT: där man står och bygger
const TOVES = W.till(W.TOVE[0] + 1.9, -1.7), STANDET = W.till(W.TOVE[0], -1.7), EKAN = W.till(W.EKA[0] + 1.5, W.EKA[1] + 2), TRAPPAN = W.till(W.SITT[0] + .9, W.SITT[1] - 1), STRANDEN = W.till(-46.6, -30.8); // STRANDEN: där Pinne simmar ut efter strumpan
const CAB = ['grund', 'vaggar', 'tak', 'skorsten', 'dorr', 'flojel'], HEM = ['vaggar', 'tak', 'dorr', 'skorsten'], KOJOR = ['koja', 'kojtak', 'bon']; // husets delar, de som behövs för att det ska vara klart, och trädkojans delar
/* Uppdrag. Ett nytt uppdrag är en rad här och en text i manus.js.
   cost: det som går åt. req: måste vara klart först. after: uppdraget är okänt tills de här är klara. syns: och tills det här stämmer. tyst: knappen på väskan lyser inte för det.
   ort: 'stad' om det hör hemma där, annars gläntan. opt: vid sidan om berättelsen. igen: kan göras om och om igen. vann: djuret som blir en vän. ik: bilden på skylten, sil: som siluett.
   lage: hur långt det har kommit, väljer bland texterna i manuset. ord: det som texterna behöver veta.
   steg: egna mål i stället för saker, { k: ikon, n, m, c: vad Tuss kan nosa efter, sil: siluett, t: text, annars den i manuset }.
   ute: sakerna som hör till det ligger bara framme när det här stämmer. las: när det finns något att läsa.
   gora: vad knappen gör i stället för att bygga, redo: när den går att trycka på. at: [x, z, hur nära] där man bygger, mjukt: utan att hugga. plats: var på kartan.
   sen: vad som händer när det är klart. fore: vad man ser fram emot när det här är valt.
   I speltestet: prov: kan göras klart fast det inte syns, fusk: det som annars hänt på vägen, ogjort: det som ska bli som förut igen.
   fusk kan ge sant, om det sköter allt själv, eller en funktion som körs när uppdraget är klart. */
const GOALS = [
  // ---------- Kapitel ett, del ett: gläntan ----------
  { id: 'brasa', cost: { ved: 4 }, at: [...W.CAMP.fire, 1.35], sen: () => { if (!has('ruin') && S.track !== 'ruin') { S.prev = 'ruin'; hud(); } } },
  { id: 'yxa', cost: { ved: 2, sten: 2 }, after: ['brasa'], at: [...STUBBEN, 1.1] },
  { id: 'ruin', after: ['brasa'], steg: () => ({ k: 'sten', n: S.lyft.length, m: ruin.hog.length }), gora: () => lyft(), plats: () => [HUSET], sen: () => card('ritning', M.alva.ritning, () => newQuest('grund')), fusk: () => { S.lyft = allaHogar(); }, ogjort: () => { S.lyft = []; } },
  { id: 'van', vann: 'kotte', ik: 'kotte', sil: 1, syns: () => S.van, steg: { k: 'kotte', sil: 1, c: 'ekorre' }, prov: () => true, fusk: () => fuskKotte(), ogjort: () => { Kotte = null; ekorrar(); S.van = 1; } },
  { id: 'grund', ik: 'ritning', cost: { sten: 6 }, req: ['ruin'], after: ['ruin'], at: TROSKEL },
  { id: 'vaggar', cost: { timmer: 6 }, req: ['grund'], after: ['ruin'], at: TROSKEL },
  { id: 'tak', cost: { vass: 6, kada: 2 }, req: ['vaggar'], after: ['ruin'], at: TROSKEL },
  { id: 'skorsten', cost: { sten: 4 }, req: ['vaggar'], after: ['ruin'], at: TROSKEL },
  { id: 'dorr', cost: { timmer: 2, naver: 2 }, req: ['vaggar'], after: ['ruin'], at: TROSKEL },
  { id: 'blick', ik: 'jag', req: HEM, after: HEM, steg: { k: 'jag' }, gora: () => titta(), plats: () => [HUSET], sen: () => nasta('flojel', 4200) },
  { id: 'flojel', ik: 'stjarna', cost: { stjarna: 1, fjader: 1 }, req: ['blick'], after: ['blick'], at: TROSKEL, sen: () => { setTimeout(sfx.caw, 1500); nasta('fagel', 4600); } },
  { id: 'lyktor', cost: { svamp: 3 }, after: ['blick'], at: [...W.CAMP.fire, 1.6] },
  { id: 'fagel', vann: 'flinga', ik: 'flinga', sil: 1, tyst: 1, req: ['van'], after: ['flojel'], lage: () => +!!S.fag, redo: () => S.fag && slackt() && S.bag.svamp, gora: () => tandNasta(NARA),
    steg: t => !S.fag ? { k: 'flinga', sil: 1, t: t.glimmar } : !slackt() ? { k: 'flinga', t: t.tradet } : [{ k: 'svamp', c: 'svamp', t: S.bag.svamp ? t.satt : t.plocka, n: Math.min(1, S.bag.svamp || 0) }, { k: 'stolpe', t: t.stolpar, n: NARA.length - slackt(), m: NARA.length }],
    plats: () => { const l = S.fag ? NARA.filter(i => !S.posts.includes(i)) : []; return l.length ? l.map(i => [POST[i].x, POST[i].z]) : [[W.BO.x, W.BO.z]]; }, fusk: () => fuskFlinga(), ogjort: () => { Flinga = null; S.fag = 0; slack(i => NARA.includes(i)); } },
  { id: 'stora', ik: 'stora', cost: { stjarna: 2, kada: 2, svamp: 4 }, req: ['fagel'], after: ['fagel'], at: [W.TORN.x, W.TORN.z, 2.7], mjukt: 1, gora: () => Flinga?.task?.ph !== 'eld' && byggPa(goal('stora'), eld), plats: () => [[W.TORN.x, W.TORN.z]], fusk: () => () => { S.tips.push('medd'); setTimeout(medd, 1200); }, ogjort: () => glom('medd') },
  { id: 'packa', ik: 'svamp', cost: { svamp: 3 }, req: ['stora'], after: ['stora'], syns: () => S.tips.includes('medd'), at: [...CHEST, 1.2], mjukt: 1, sen: () => setTimeout(() => has('packa') && kapitelslut(), 5200) },
  { id: 'resa', ik: 'karta', tyst: 1, req: ['packa'], after: ['packa'], steg: { k: 'karta' }, gora: () => res(true), fusk: () => { res(true); return true; }, ogjort: () => { if (iStad()) res(false); } },

  // ---------- Kapitel ett, del två: staden ----------
  { id: 'omkring', ort: 'stad', ik: 'karta', after: ['resa'], steg: () => ({ k: 'jag', n: Math.min(HALSA, S.halsat.length), m: HALSA }), plats: () => T2 && iStad() ? T2.folk.filter(f => f.r.visible && f.id !== 'pappa' && !S.halsat.includes(f.id)).map(f => W.till(f.r.position.x, f.r.position.z)) : PRATARE.map(id => W.till(...standVid(id))),
    fusk: () => { S.halsat = PRATARE.slice(0, HALSA); }, ogjort: () => { S.halsat = []; } },
  { id: 'tove', ort: 'stad', ik: 'tove', sil: 1, after: ['omkring'], steg: { k: 'tove', sil: 1 }, plats: () => [TOVES] },
  { id: 'pappa', ort: 'stad', ik: 'pappa', sil: 1, after: ['tove'], lage: () => alla('lina') ? 2 : +!!linor(), steg: () => alla('lina') ? { k: 'pappa', sil: 1 } : { k: 'lina', c: 'lina', sil: !linor(), n: linor(), m: FINNS.lina }, plats: () => alla('lina') ? [EKAN] : kvar('lina').slice(0, 1),
    ogjort: () => { S.hal = halN().filter(i => !W.HAL[i].mur); } },
  { id: 'stand', ort: 'stad', ik: 'planka', after: ['pappa'], lage: () => +alla('planka'), steg: () => alla('planka') ? { k: 'planka' } : { k: 'planka', c: 'planka', n: plankor(), m: FINNS.planka }, redo: () => alla('planka'), gora: () => laga(), plats: () => alla('planka') ? [STANDET] : [],
    fusk: () => { S.tips.push('berattat'); }, ogjort: () => glom('berattat', 'bryggan') },
  { id: 'lampa', ort: 'stad', ik: 'lampa', after: ['stand'], steg: { k: 'svamp', n: 3, m: 3 }, gora: () => tandLampan(), plats: () => [STANDET] },
  { id: 'vacka', ort: 'stad', ik: 'pappa', after: ['lampa'], ute: () => S.vack && !has('vacka'), lage: () => !S.vack ? 0 : vaktOk() ? 2 : 1, steg: t => !S.vack || vaktOk() ? { k: 'pappa', t: t.ekan } : sakerTill('vacka').map(k => ({ k, c: k, sil: !hittade(k), t: t[k][hittade(k)], n: hittade(k) })), redo: () => !S.vack || vaktOk(), gora: () => vidEkan(), plats: () => !S.vack || vaktOk() ? [EKAN] : [],
    fusk: () => { S.vack = 1; }, ogjort: () => { S.vack = 0; Pa = null; } },
  { id: 'kanal', ort: 'stad', ik: 'pappa', after: ['vacka'], steg: { k: 'pappa' }, plats: () => [TRAPPAN], sen: () => nasta('spar', 4200) },
  { id: 'spar', ort: 'stad', ik: 'alvstjarna', after: ['kanal'], steg: () => ({ k: 'alvstjarna', n: stjN().length, m: W.STJ.length }), plats: () => { const s = W.STJ.find((_, i) => !stjN().includes(i)); return s ? [W.till(...s.vid)] : []; }, sen: () => nasta('bavrar', 4200),
    fusk: () => { S.stj = W.STJ.map((_, i) => i); }, ogjort: () => { S.stj = []; S.hal = halN().filter(i => W.HAL[i].mur); } },
  { id: 'bavrar', ort: 'stad', ik: 'bavre', sil: 1, after: ['spar'], steg: { k: 'bavre', sil: 1 }, plats: () => [W.till(-61, -17.2)], sen: () => setTimeout(() => iStad() && !has('ranna') && card('bavre', M.dammen.urholkadStock, () => newQuest('ranna')), 4600) },
  { id: 'ranna', ort: 'stad', ik: 'ranna', after: ['bavrar'], lage: () => +alla('ranna'), steg: () => alla('ranna') ? { k: 'ranna' } : { k: 'ranna', c: 'ranna', n: rannor(), m: FINNS.ranna }, redo: () => alla('ranna'), gora: () => byggRanna(), plats: () => alla('ranna') ? [W.till(-61, -18.6)] : [], ogjort: () => { flo = null; } },
  { id: 'vatten', ort: 'stad', ik: 'pappav', after: ['ranna'], steg: { k: 'pappav' }, plats: () => [TRAPPAN] },
  { id: 'eka', ort: 'stad', ik: 'eka', after: ['vatten'], steg: { k: 'eka' }, gora: () => vidEkan(), plats: () => [EKAN] },
  { id: 'hem', ort: 'stad', ik: 'eka', after: ['eka'], steg: { k: 'eka' }, gora: () => ombord(), plats: () => [W.till(MOOR[0], MOOR[1] - 1.3)] },
  { id: 'visa', ik: 'pappav', after: ['hem'], steg: { k: 'pappav' }, plats: () => [[1.2, 3.4]] },

  // ---------- Hem igen: ballongen och trädkojan ----------
  { id: 'ringen', ik: 'stora', after: ['visa'], steg: { k: 'stora' }, gora: () => vidRingen(), plats: () => [[W.TORN.x + 2, W.TORN.z + 2]] },
  { id: 'korg', ik: 'korg', cost: { vass: 6, naver: 2 }, after: ['ringen'], gora: () => flataKorg(), plats: () => { const p = pappaVid(); return [[p.x, p.z]]; } },
  { id: 'tyg', ort: 'stad', ik: 'tyg', after: ['ringen'], lage: () => tygLage(), steg: () => ({ k: ['tove', 'flinga', 'tyg', 'gosta'][tygLage()] }), gora: () => tygSteg(), plats: () => [[TOVES, W.till(-3.6, -25), W.till(-3.2, -25.3), W.till(...standVid('gosta'))][tygLage()]], ogjort: () => { flo = null; S.tyg = 0; } },
  { id: 'ballong', ik: 'ballong', cost: { svamp: 3, kada: 2 }, after: ['korg', 'tyg'], gora: () => tandBallong(), plats: () => [BTORN], ogjort: () => { fyllT = 0; } },
  { id: 'flyg', ik: 'ballong', after: ['ballong'], steg: { k: 'ballong' }, gora: () => stigOmbord(), plats: () => [BTORN], ogjort: () => glom('langtan') },
  { id: 'koja', ik: 'koja', cost: { timmer: 3, ved: 4 }, after: ['flyg'], syns: () => S.tips.includes('langtan'), at: [...KOJAT, .5], plats: () => [KOJAN], fore: 'kojtak' },
  { id: 'kojtak', ik: 'koja', cost: { naver: 3, vass: 3 }, req: ['koja'], after: ['koja'], at: [...KOJAT, .5], plats: () => [KOJAN], fore: 'bon' },
  { id: 'bon', ik: 'koja', cost: { fjader: 2, vass: 2, svamp: 1 }, req: ['kojtak'], after: ['kojtak'], at: [...KOJAT, .5], plats: () => [KOJAN], sen: () => inflyttning(), ogjort: () => tomBona() },

  // ---------- Vid sidan om ----------
  { id: 'vaska', opt: 1, cost: { naver: 2, vass: 2 }, after: ['brasa'], at: [...CHEST, 1.2], mjukt: 1, ord: () => [RYGG[1], RYGG[0]] },
  { id: 'brev', opt: 1, las: () => lasta() > 0, after: ['ruin'], steg: () => ({ k: 'brev', c: 'brev', n: lasta(), m: FINNS.brev }), plats: () => kvar('brev') },
  { id: 'boll', opt: 1, ik: 'boll', after: ['van'], steg: { k: 'boll', c: 'boll' }, plats: () => kvar('boll') },
  { id: 'fisk', opt: 1, ort: 'stad', ik: 'torkfisk', after: ['pappa'], syns: () => S.fisk, lage: () => +torkad(), steg: () => torkad() ? { k: 'torkfisk' } : { k: 'torkfisk', c: 'torkfisk' }, redo: () => torkad(), gora: () => geFisk(), plats: () => torkad() ? [W.till(...W.LEK)] : kvar('torkfisk'),
    prov: () => has('pappa'), fusk: () => { S.fisk = 1; }, ogjort: () => hungrigIgen() },
  { id: 'garn', opt: 1, ort: 'stad', ik: 'garn', after: ['fisk'], syns: () => S.garn, lage: () => S.gang > 1 ? 2 : S.katt ? 1 : 0, steg: { k: 'garn' }, redo: () => S.gang > 1, gora: () => prata(stadsbo('gosta')), plats: () => [S.gang > 1 ? W.till(...standVid('gosta')) : W.till(W.GANG[0], W.GANG[1] + 1)],
    prov: () => has('fisk'), fusk: () => { S.garn = 1; }, ogjort: () => { S.gang = S.katt = 0; } },

  // ---------- Stigen förbi dammen, och kapitel ett, del tre: Mörka skogen ----------
  { id: 'pil', ort: 'stad', ik: 'stjarnplanka', after: ['bon'], steg: { k: 'stjarnplanka' }, plats: () => [W.till(-60.6, -16.6)], ogjort: () => { slappPinne(); motet = null; glom('pil'); if (kvist) kvist.visible = false; stangStigen(); S.tvatt = 0; laggTillbaka('tvatt'); } },
  { id: 'forbi', ort: 'stad', ik: 'pinne', tyst: 1, after: ['pil'], syns: () => S.strom || S.gnag > 1, lage: () => gnag(), steg: () => ({ k: gnag() < 2 ? 'pinne' : 'stjarnplanka' }), redo: () => gnag() < 2, gora: () => sendPinne(), plats: () => [W.till(...[[-57.4, -15.8], [-46.4, -41.6], [-58.8, -65.8]][gnag()])],
    prov: () => has('pil'), fusk: () => { S.gnag = 2; S.strom = 1; }, ogjort: () => { ljustIgen(); glomHjorten(); stangStigen(); } },
  { id: 'bla', ort: 'stad', ik: 'hjort', tyst: 1, after: ['forbi'], lage: () => Math.min(4, sk()), steg: () => [{ k: 'hjort', sil: 1 }, { k: 'tuss' }, { k: 'klov' }, { k: 'tuggad' }, { k: 'klov' }][Math.min(4, sk())], plats: () => [W.till(...[[-58.8, -66.4], W.SVAMP, W.VANTE, W.RING[W.BITEN], W.SLUTG][Math.min(4, sk())])],
    fusk: () => { S.sk = 5; if (smyg) slutSmyg(); }, ogjort: () => { ljustIgen(); glomHjorten(); } },
  { id: 'svart', ort: 'stad', ik: 'hjort', tyst: 1, after: ['bla'], lage: () => svOk() ? 2 : Sv.steg > 1 ? 1 : 0, steg: () => svOk() ? { k: 'skimmer' } : Sv.steg > 1 ? { k: 'hjort', sil: 1 } : { k: 'tuss' }, plats: () => [W.till(...svOk() ? W.SVG : W.SVST[2])], fusk: () => { S.sv = 1; }, ogjort: () => ljustIgen() },
  { id: 'ljuset', ort: 'stad', ik: 'alvlykta', sil: 1, tyst: 1, after: ['svart'], lage: () => flot() === 1 ? 1 : flot() === 2 && !over() ? 2 : 0, steg: () => flot() === 1 ? { k: 'pinne' } : flot() === 2 && !over() ? { k: 'flotte' } : { k: 'alvlykta', sil: 1 }, plats: () => [W.till(...flot() && !over() ? W.FLOT.a : W.ALVG)], ogjort: () => ljustIgen() },
  { id: 'alva', ort: 'stad', ik: 'alva', sil: 1, after: ['ljuset'], steg: { k: 'alva', sil: 1 }, plats: () => { const [u, v] = klVid(Math.max(9, Kl.s)); return [W.till(u, v)]; }, sen: () => nasta('stjarnor', 4200), ogjort: () => kallBort() },
  { id: 'stjarnor', ort: 'stad', ik: 'stjarna', after: ['alva'], lage: () => +!kstKvar().length, steg: t => kstKvar().length ? KDJUR.map((a, i) => ({ k: a, t: t.djur[i], n: +kst().includes(i) })) : { k: 'stjarna', t: t.vattnet }, redo: () => !kstKvar().length, gora: () => laggStj(), plats: () => kstKvar().length ? kstKvar().map(i => W.till(...KSTJ[i].vid)) : [W.till(...W.KALLV)], sen: () => nasta('aterse', 4600),
    fusk: () => { S.kst = [0, 1, 2]; }, ogjort: () => { S.kst = []; kallBort(); } },
  { id: 'aterse', ort: 'stad', ik: 'alva', after: ['stjarnor'], steg: { k: 'alva' }, gora: () => gaMedAlva(), plats: () => [TOVES], sen: () => setTimeout(() => goalNu('alvahem') && mode === 'play' && newQuest('alvahem'), 4600), ogjort: () => kallBort() },
  { id: 'alvahem', ik: 'alva', after: ['aterse'], steg: { k: 'alva' }, plats: () => [[1.2, 3.4]], sen: () => setTimeout(() => has('alvahem') && kapitelslut(3), 5200), ogjort: () => { glom('slut3', 'alvluft'); kallBort(); } },
  { id: 'tvatt', opt: 1, ort: 'stad', ik: 'strumpa', after: ['pil'], syns: () => S.tvatt, lage: () => alla('strumpa') ? 2 : baraSim() ? 1 : 0, steg: () => alla('strumpa') ? { k: 'ester' } : baraSim() ? { k: 'strumpa', n: strumpor(), m: FINNS.strumpa } : { k: 'strumpa', c: 'strumpa', n: strumpor(), m: FINNS.strumpa }, redo: () => alla('strumpa') || !!baraSim(), gora: () => alla('strumpa') ? lamnaStrumpor() : skickaSim(baraSim()),
    plats: () => alla('strumpa') ? [W.till(...ESTER.vid)] : baraSim() ? [STRANDEN] : [], ogjort: () => { S.tvatt = 0; } },

  // ---------- Kommer tillbaka när det behövs, och sidouppdragen som aldrig tar slut ----------
  { id: 'mys', opt: 1, igen: 1, ort: 'stad', ik: 'tuss', tyst: 1, after: ['pil'], syns: () => S.mys, steg: { k: 'tuss' }, gora: () => mysNu(), plats: () => [] },
  { id: 'vila', opt: 1, igen: 1, ort: 'stad', ik: 'bank', tyst: 1, after: ['resa'], syns: () => S.vila, lage: () => +(satt === BANK), steg: { k: 'bank' }, gora: () => sattDig(BANK), plats: () => [[BANK.x, BANK.z]] },
  { id: 'haxa', opt: 1, syns: () => false, steg: [], prov: () => true, ogjort: () => { S.lys = 0; } }, // står inte i loggen förrän man har hittat häxan
  { id: 'stigar', opt: 1, ik: 'stolpe', tyst: 1, after: ['fagel'], ord: () => [stigNu() < 0 ? '' : stigNamn(stigNu())], steg: () => { const l = stolpar(Math.max(0, stigNu())); return { k: 'stolpe', n: l.filter(i => S.posts.includes(i)).length, m: l.length }; }, redo: () => stigNu() >= 0 && Flinga?.task?.ph !== 'stig', gora: () => skickaLjus(), plats: () => { const i = nastaPost(stigNu()); return i == null ? [] : [[POST[i].x, POST[i].z]]; },
    fusk: () => POST.forEach((_, i) => { if (!S.posts.includes(i)) { S.posts.push(i); lampa(i); } }), ogjort: () => { S.stig = null; if (Flinga?.task?.ph === 'stig') Flinga.task = null; slack(i => !NARA.includes(i)); } },
];
// Uppdragens texter hämtas ur manuset när de ska visas, så att de följer med när uppdraget kommer vidare
const iSkede = (t, n) => { while (n && t[n] == null) n--; return t[n]; }, MAL = {};
for (const g of GOALS) {
  const m = M.uppdrag[g.id], steg = g.steg, text = t => typeof t === 'function' ? t(...g.ord()) : Array.isArray(t) ? iSkede(t, g.lage()) : t; MAL[g.id] = g;
  for (const [k, f] of Object.entries({ name: () => text(m.namn), txt: () => text(m.txt) || '', klar: () => text(m.klar) || '', samlat: () => m.samlat || '', dyker: () => m.dyker || '', dit: () => m.dit || M.hud.hem, gor: () => Array.isArray(m.gor?.at(-1)) ? iSkede(m.gor, g.lage()) : m.gor || M.hud.bygg })) Object.defineProperty(g, k, { get: f, enumerable: true });
  if (steg) g.steg = () => { const t = text(m.steg); return [typeof steg === 'function' ? steg(t) : steg].flat().map(q => ({ t, n: 0, m: 1, ...q })); };
}
/* Djuren. via: uppdraget som gör er till vänner. cost: glimmer när man skickar dem. bored: sekunder som pojken kan stå still innan de tröttnar och springer i väg, saknas den stannar de. avstand: hur nära de ställer sig.
   folj: hur de går med pojken. slapp: så långt efter får de komma, runt: åt vilka håll om pojken de helst ställer sig, bredvid: hur nära, nog: hur noga, nara: inom så många meter går de i hans takt, minst i farten lunk, annars i farten spring.
   ort: de bor i staden eller uppe vid dammen, och syns bland djuren längst ner bara där (vid). m: figuren, ny: när den måste skapas. skicka: vad ett tryck på bilden gör. lyser: när bilden lyser, för att djuret kan hjälpa till med det man valt. */
const ANIMALS = [
  { id: 'tuss', m: () => Tuss, skicka: () => askDog(), lyser: () => scent || langt || blaNu() && !Tuss.task || S.mys && !mysT || kstMal('tuss') },
  { id: 'kotte', via: 'van', cost: COST.kotte, bored: 35, avstand: 2.2, folj: { slapp: 2.8, runt: [-2.3, -1.5, -3, 2.4, 1.6, .8], bredvid: 1.5, nog: .4, nara: 6, takt: 1.15, lunk: 2.4, spring: 6.2 }, m: () => Kotte, ny: (x, z) => Kotte = mkSq(x, z), lat: () => sfx.chirp(), skicka: () => sendSq(), ropa: () => call('kotte'), hem: () => leave('kotte'),
    lyser: () => !!high && (high === BO ? S.track === 'fagel' : high.type === behov() || (S.track === 'vacka' || S.track === 'ranna') && high.q === S.track) }, // rätt sak i granen, eller korpträdet när det är valt uppdrag
  { id: 'flinga', via: 'fagel', cost: COST.flinga, bored: 45, avstand: 2, m: () => Flinga, ny: (x, z) => Flinga = mkFl(x, z), lat: () => sfx.caw(), skicka: () => sendFl(), ropa: () => call('flinga'), hem: () => leave('flinga'), lyser: () => !!tak && S.track === tak.q },
  { id: 'sill', via: 'fisk', ort: 'stad', bored: 22, folj: { slapp: 2.4, runt: [2, -2.6, 2.7, -1.8, 1.2, -.8], bredvid: 1.3, nog: .35, nara: 5, takt: 1.1, lunk: 1.9, spring: 5.6 }, vid: () => iStad() && !sillBorta(), m: () => Sm, skicka: () => sendSill(), ropa: () => ropaSill(), hem: () => sillHem(), lyser: () => vidGang() || vidHal() >= 0 || vidLuva() },
  { id: 'pinne', via: 'pil', ort: 'dammen', folj: { slapp: 2.7, runt: [-2, 2.4, -2.8, 1.6], bredvid: 1.7, nog: .35, nara: 4.5, takt: 1.08, lunk: 1.8, spring: 5.2 }, vid: () => iDalen(), m: () => Pm, skicka: () => sendPinne(), ropa: () => ropaPinne(), hem: () => pinneHem(), lyser: () => !!pinJobb() },
  { id: 'skimmer', via: 'bla', ort: 'skogen', vid: () => iDalen(), m: () => Hm, skicka: () => sendSkimmer(), ropa: () => ropaSkimmer(), hem: () => skimmerHem(), lyser: () => kstMal('skimmer') || !has('stjarnor') && Sv.k > .3 && !out('skimmer') && Sv.varm < .3 && (Sv.steg > 1 || svOk() && !has('ljuset') && Sv.blom < .4) },
], DJUR = Object.fromEntries(ANIMALS.map(a => [a.id, a])), KOJDJUR = Object.keys(Kj.BOET); // KOJDJUR: de två som får var sitt bo i trädkojan
const START = () => ({ v: 1, bag: {}, store: {}, built: [], gone: [], friends: ['tuss'], away: [], paid: {}, t: 6.9, day: 1, glim: 60, track: 'brasa', sniff: null, seen: [], fog: '', tips: [], van: 0, prev: null, ny: 0, lyft: [], posts: [], fag: 0, kand: [], when: {}, sok: 0, sokT: null, lys: 0, halsat: [], zoom: 1.25, x: null, z: null });
let S = START(); const KEY = 'glantan1';
let flLand = null; // åker man flotte sparas stranden man är på väg till
const save = () => { if (mode === 'title') return; if (mode !== 'aker') { S.x = flLand ? flLand[0] : P.x; S.z = flLand ? flLand[1] : P.z; } try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }, glom = (...l) => { S.tips = S.tips.filter(x => !l.includes(x)); }; // glom: det man redan har sagt får sägas igen
// has: klart. known: syns i loggen. open: inget annat måste göras först. har: hör hemma där man är. kan: går att göra nu
const goal = id => MAL[id], has = id => { const g = MAL[id]; return !!g && !g.igen && (g.vann ? S.friends.includes(g.vann) : S.built.includes(id)); }, open = g => (g.req || []).every(has), known = g => has(g.id) || (g.after || []).every(has) && (!g.syns || !!g.syns());
const have = k => (S.bag[k] || 0) + (S.store[k] || 0), missing = g => g.steg ? g.gora && (!g.redo || g.redo()) ? [] : ['steg'] : Object.entries(g.cost).filter(([k, n]) => have(k) < n).map(([k]) => k);
const iStad = () => W.iStad(P.x), har = g => (g.ort === 'stad') === iStad(), kan = g => !has(g.id) && known(g) && open(g);
const HALSA = 3, PRATARE = ['bim', 'alma', 'lovisa', 'gosta', 'frans'], standVid = id => id === 'frans' ? [W.FRANS[0] + .3, W.FRANS[1] - 1.3] : [W.STAND.find(s => s[0] === id)[1] + 1.8, -1.7]; // hur många man hälsar på, vilka som pratar, och var man står då
const linor = () => hittade('lina'), plankor = () => hittade('planka'), rannor = () => hittade('ranna'), strumpor = () => hittade('strumpa'), lasta = () => hittade('brev'), torkad = () => alla('torkfisk'), vsaker = () => sakerTill('vacka').filter(hittade).length, vaktOk = () => sakerTill('vacka').every(hittade);
const POST = W.props.post, kvar = t => W.items.filter(i => i.type === t && !S.gone.includes(i.id)).map(i => [i.x, i.z]);
const NARA = POST.map((p, i) => [Math.hypot(p.x - W.BO.x, p.z - W.BO.z), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(p => p[1]), slackt = () => NARA.filter(i => !S.posts.includes(i)).length, kanTanda = () => has('lyktor') || S.fag > 0; // stolparna korpen behöver
// Stigarna, med första och sista stolpen räknat från gläntan. Flinga tänder dem en i taget, Korpdungen först
const STIG = [['spegeltjarnen', 0, 4], ['bjorkdungen', 4, 14], ['stenringen', 14, 20], ['nackrosgolen', 20, 24], ['korpdungen', 24, 30]], stigNamn = k => M.platser[STIG[k][0]], stolpar = k => POST.map((_, i) => i).slice(STIG[k][1], STIG[k][2]), lyserStig = k => stolpar(k).every(i => S.posts.includes(i)), stigAv = i => STIG.findIndex(q => i < q[2]);
const stigNu = () => S.stig != null && !lyserStig(S.stig) ? S.stig : [4, 0, 3, 2, 1].find(k => !lyserStig(k)) ?? -1; // -1: alla lyser
const nastaPost = k => { if (k < 0) return null; const l = stolpar(k), t = i => l.includes(i) && S.posts.includes(i), m = l.filter(i => !t(i)); return m.filter(i => t(i - 1) || t(i + 1)).sort((a, b) => dist(POST[a], P) - dist(POST[b], P))[0] ?? m[0] ?? null; };
const snabbStig = () => { if (W.pathDist(P.x, P.z) > 2) return false; let b = 0; POST.forEach((p, i) => { if (dist(p, P) < dist(POST[b], P)) b = i; }); return lyserStig(stigAv(b)); };
let Sm = null, Pm = null, Hm = null, hjL = 0, hjT = 0; // Sill, Pinne och Skimmer när de är ute med pojken, och hur starkt Skimmers horn lyser
const iDalen = () => { if (!iStad()) return false; const [u, v] = W.fran(P.x, P.z); return u < -29 || v < -95; }, vilaHur = () => M.glimmer.rad[iDalen() && has('pil') ? 'mys' : 'bank'];
const sillBorta = () => !Sm && iDalen() && W.fran(P.x, P.z)[1] < -59.5; // så långt hemifrån går inte Sill, och då syns hon inte bland djuren
let sillDold = false;
const baraSim = () => { const l = W.items.filter(i => i.type === 'strumpa' && !S.gone.includes(i.id)); return l.length === 1 && l[0].sim ? l[0] : null; }; // bara den i sjön är kvar
// flyttat: Kotte och Flinga bor i trädkojan. med: djuret följer med på resor. vanner: vänner var de än är. friend: och kan vara med här. out: är ute just nu
const flyttat = () => has('bon'), med = a => S.friends.includes(a) && !flyttat(), vanner = a => a === 'tuss' || has(DJUR[a].via), friend = a => vanner(a) && !(KOJDJUR.includes(a) && iStad() && flyttat());
const out = a => { if (!DJUR[a].ort) return friend(a) && !S.away.includes(a); const m = DJUR[a].m(); return !!m && !m.hem; };
// stilla: ingen text är uppe på skärmen. lugnt: och pojken håller inte på med något
const stilla = () => ['say', 'card', 'sheet'].every(i => $(i).hidden) && !document.querySelector('.fri,.quest'), lugnt = () => mode === 'play' && !P.act && stilla();

// Ryggsäcken. Det som inte får plats förvaras i kistan i gläntan
const size = k => ITEM[k]?.plats || 1, cap = () => RYGG[+has('vaska')], used = () => Object.entries(S.bag).reduce((a, [k, n]) => a + n * size(k), 0), room = (k, n = 1) => used() + size(k) * n <= cap();
let fullT = -99; function full(k) { if (T - fullT < 7) return; fullT = T; sfx.no(); say(size(k) > 1 && used() < cap() ? M.ryggsack.helStock : iStad() ? M.ryggsack.full : M.ryggsack.fullHem); }
function unload() { // sker av sig själv nära kistan, men korpens svampar stannar i ryggsäcken
  const kvarS = S.fag === 1 && slackt() ? S.bag.svamp || 0 : 0; if (kvarS) delete S.bag.svamp; const n = Object.values(S.bag).reduce((a, b) => a + b, 0); if (!n) { if (kvarS) S.bag.svamp = kvarS; return; } for (const k in S.bag) S.store[k] = (S.store[k] || 0) + S.bag[k]; S.bag = {}; if (kvarS) S.bag.svamp = kvarS; chest.t = 1.4; sfx.chest();
  for (let i = 0; i < 16; i++) { const f = i / 16; fxA.emit(lerp(P.x, CHEST[0], f), P.pos.y + .7 + Math.sin(f * 3.14) * .9, lerp(P.z, CHEST[1], f), 0, .3, 0, .5 + f * .5, .17, 0xffd98a, 1); }
  plus('kista', M.hud.iKistan(n)); tip('kista'); hud(); save();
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
  a.lids.visible = false; a.body.position.y = .4; a.body.rotation.x = -.62; a.legs.forEach((l, i) => { if (i < 2) l.position.z = .2; else { l.rotation.x = -1.25; l.position.y = .2; l.position.z = -.16; l.f.rotation.x = .2; } }); a.head.rotation.set(.42, .12, 0); a.tail.rotation.set(.7, 0, -.45); shot('tuss', a.r, 1.36, .5); shot('kotte', b.r, 1.15, .6); shot('kista', G.chest().g, 1.1, .5); for (const k in SAK) shot(k, G.mesh(G.itemGeo[k]), 1.1); shot('eka', St.eka(2), 1.35, .9); shot('bank', St.bank(), 1.2, .5); { const k = Kj.koja(); for (const n in k.part) k.part[n].visible = true; k.gl.forEach(q => q.parent.remove(q)); shot('koja', k.g, 1.35, .25); } shot('stjarnplanka', G.mesh(G.geo.stjarnplanka), 1.1, .35); { shot('korg', Ba.korg(), 1.2, .4); const b = Ba.ballong(); b.g.remove(...b.fl, b.gl, b.g2, b.g3); shot('ballong', b.g, 1.02, .35); } shot('alvstjarna', G.mesh(G.geo.alvstjarna), 1.45, .15);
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
const stump = G.mesh(G.geo.hill, G.M.trunk); stump.position.set(STUBBEN[0], heightAt(...STUBBEN), STUBBEN[1]); scene.add(stump); W.addCircle(...STUBBEN, .35); const axeProp = G.mesh(G.geo.axe); axeProp.position.set(STUBBEN[0] + .02, stump.position.y + .78, STUBBEN[1]); axeProp.rotation.set(2.6, .6, 0); axeProp.visible = false; scene.add(axeProp);
const chest = G.chest(); chest.g.position.set(CHEST[0], heightAt(...CHEST), CHEST[1]); chest.g.rotation.y = .55; chest.t = 0; scene.add(chest.g); W.addCircle(...CHEST, .45);
const ruin = G.ruin(), HUSP = V(HUSET[0], heightAt(HUSET[0], HUSET[1] + 1), HUSET[1]); ruin.g.position.copy(HUSP); scene.add(ruin.g); W.addRect(HUSP.x - 2.3, HUSP.z - 1.8, HUSP.x + 2.3, HUSP.z + 1.8); W.addCircle(HUSP.x + 2.9, HUSP.z - .5, .6); // HUSP: där ruinen och sedan huset står, skorstenen till höger
const bo = G.gammaltTrad(); bo.g.position.set(W.BO.x, heightAt(W.BO.x, W.BO.z), W.BO.z); scene.add(bo.g); const torn = G.storaLyktan(); torn.g.position.set(W.TORN.x, heightAt(W.TORN.x, W.TORN.z), W.TORN.z); scene.add(torn.g); scene.add(G.kallor()); for (const q of W.STREAMS) W.addCircle(...q.p[0], .9);
// Häxan Murkla står bakom sin kittel vid bäckens källa och tittar ner mot dalen
const KI = V(W.HAX.x + .3, 0, W.HAX.z + .3), HX = V(KI.x - .98, 0, KI.z + .42), HA = Math.atan2(KI.x - HX.x, KI.z - HX.z), hax = G.haxa(), kit = G.kittel(); HX.y = heightAt(HX.x, HX.z); KI.y = heightAt(KI.x, KI.z); hax.r.position.copy(HX); hax.r.rotation.y = HA; kit.g.position.copy(KI); kit.orter.position.set(-1.9, heightAt(KI.x - 1.9, KI.z - 1.5) - KI.y, -1.5); kit.orter.rotation.y = Math.PI / 4 + .12; kit.lada.position.set(.5, heightAt(KI.x + .5, KI.z - 2.2) - KI.y, -2.2); kit.lada.rotation.y = Math.PI / 4 - .2; scene.add(hax.r, kit.g); W.addCircle(KI.x, KI.z, .62); W.addCircle(HX.x, HX.z, .4); W.addCircle(KI.x - 1.9, KI.z - 1.5, .5); W.addCircle(KI.x + .5, KI.z - 2.2, .5);
const lampor = new Map(); function lampa(i, on = true) { let l = lampor.get(i); if (!on) { if (l) scene.remove(l); lampor.delete(i); return; } if (l) return; const p = POST[i]; l = G.stolplykta(); l.position.set(p.x, p.y, p.z); l.scale.setScalar(p.s); scene.add(l); lampor.set(i, l); }
const KO = V(W.KOJA.x, heightAt(W.KOJA.x, W.KOJA.z), W.KOJA.z), Ko = Kj.koja(), KT = { x: KO.x, z: KO.z, y: KO.y, s: 1, topp: Kj.BOET.kotte[1] - .1, koja: 1 }; Ko.g.position.copy(KO); Ko.g.rotation.y = Math.PI / 4; scene.add(Ko.g); Ko.g.updateMatrixWorld(true);
const cab = G.cabin(); cab.g.position.copy(HUSP); scene.add(cab.g); const lant = G.lanterns(); scene.add(lant.g);
const rGlow = []; W.props.menhir.forEach((m, i) => { if (i % 2) return; const g = G.glow(0x66ffd9, 1.7, .4); g.position.set(m.x, m.y + 1.3 * m.s, m.z); scene.add(g); rGlow.push(g); });
// markeringar
const flat = (t, c, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 5; scene.add(m); return m; };
const ringT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); })(), ring = flat(ringT, 0xffe3a0, 1), trust = flat(ringT, 0x9dffb0, 1);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12, .5, 7, 14, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: G.U.uT }, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float t; void main(){ gl_FragColor=vec4(1.,.82,.42,pow(1.-h,1.7)*(.3+.07*sin(t*3.))); }' })); beam.visible = false; scene.add(beam);

// ================= Saker i världen =================
const live = new Map(), loot = [];
function spawn(it) {
  let o; const y = it.y; if (it.kind === 'log') { o = G.mesh(G.geo.fallen, G.M.rock); } else if (it.kind === 'fynd') { o = G.mesh(it.grav && it.type === 'planka' ? G.geo.stjarnplanka : G.itemGeo[it.type]); o.scale.setScalar(it.type === 'planka' ? 1.15 : 1.3); const g = G.glow(0xffe2a0, 1.8, .45); g.position.y = .3; o.add(g); if (it.grav) { o.rotation.z = 1; o.position.y = .1; const q = new THREE.Group(); q.add(o, G.mesh(G.geo.mound, G.M.rock)); o = q; } } else if (it.kind === 'dig') o = G.mesh(G.geo.mound, G.M.rock); else if (it.kind === 'birch') { o = G.mesh(G.geo.barkpatch, G.M.prop); it.a = Math.PI / 4; o.scale.setScalar(it.s); } else if (it.kind === 'tree') { o = G.glow(it.type === 'fjader' ? 0xbfe6ff : 0xffb545, 1.5, .85); o.position.set(it.x + 1.1, y + 4.7 * it.s, it.z + 1.1); }
  else { o = G.mesh(G.itemGeo[it.type]); o.scale.setScalar(it.type === 'vass' ? 1.25 : 1.15); if (it.type === 'svamp') { const g = G.glow(0x4fffe0, 1.7, .4); g.position.y = .3; o.add(g); } }
  if (it.kind !== 'tree') { o.position.set(it.x, y, it.z); o.rotation.y = it.a; if (it.upp && !it.ner) { const [x, z] = W.till(it.upp[0], it.upp[2]); o.position.set(x, it.upp[1], z); } else if (it.kl && !it.ner) { const [x, z] = W.till(W.BRYGGA[0] + .4, W.BRYGGA[2] - .5); o.position.set(x, 0, z); } if (it.sim) o.position.y = W.VATTENY + .02; if (it.type === 'torkfisk') { o.position.y = 1.2; o.rotation.y = Math.PI / 4; o.scale.setScalar(1.1); } } it.o = o; live.set(it.id, it); scene.add(o);
}
function drop(type, x, y, z, src, dx = 0, dz = 0) { const o = G.mesh(G.itemGeo[type]); o.position.set(x, y, z); scene.add(o); loot.push({ type, o, x, z, vy: 1.5, dx, dz, src, t: 0 }); }
function remove(it) { if (!live.has(it.id)) return; live.delete(it.id); borta(it.id); scene.remove(it.o); if (it.kind === 'log') W.removeSolid(it.x, it.z); if (Tuss.task?.it === it) Tuss.found(); }
// Skogen växer igen: timmar i spelet innan en sak är tillbaka på sin plats, när pojken inte ser på
const nu = () => S.day * 24 + S.t, borta = id => { S.gone.push(id); S.when[id] = nu(); };
function vax() { S.gone = S.gone.filter(id => { const it = W.items[id], h = ITEM[it?.type]?.vax; if (!h) return true; if (S.when[id] == null) S.when[id] = nu(); if (nu() - S.when[id] < h || dist(it, P) < 32) return true; delete S.when[id]; if (!live.has(id)) { if (it.kind === 'log') W.addCircle(it.x, it.z, .55); spawn(it); } return false; }); }
const plus = (ic, text) => { const d = document.createElement('div'); d.className = 'gain'; d.innerHTML = `<img src="${icons[ic]}" alt=""><b>${text}</b>`; $('gains').append(d); setTimeout(() => d.remove(), 1900); }; // det man just har fått, kort över pojken
function gain(type, n = 1, pos) {
  if (type === S.sokT) { S.sok = 0; S.sokSagt = 0; flNolla(); }
  S.bag[type] = (S.bag[type] || 0) + n; sfx.pick(); if (type === 'svamp') { S.glim = Math.min(100, S.glim + 12); glimFx(12, P); }
  const p = pos || P.pos; for (let i = 0; i < 9; i++) fxA.emit(p.x, p.y + .4, p.z, rand(-1, 1), rand(1, 2.6), rand(-1, 1), .8, .16, 0xffd98a, 1, -2);
  plus(type, `+${n} ${M.saker[type].namn}`);
  hud(); const g = goal(S.track); if (type === 'fjader' && enGang('fjader', M.fynd.fjader)) return save();
  if (type === 'svamp' && S.fag === 1 && slackt() && S.bag.svamp) { S.sniff = null; scent = null; hud(); if (S.bag.svamp === n) say(M.korpen.enSvamp); } else if (g?.cost && open(g) && !missing(g).length && g.cost[type] && have(type) - n < g.cost[type]) { fri([M.hud.samlat, g.name, g.samlat], 'redo'); sfx.magic(); } save();
}

// ================= Rörelse =================
class Mover {
  constructor(x, z, v) { this.pos = V(x, heightAt(x, z), z); this.v = v; this.a = .8; this.sp = 0; this.ph = 0; this.path = null; this.r = .28; }
  get x() { return this.pos.x; } get z() { return this.pos.z; }
  go(x, z, range = .15, cb) { const p = W.findPath(this.x, this.z, x, z); if (!p) return false; this.path = p; this.goal = { x, z, range, cb }; this.stuck = 0; this.om = 0; return true; }
  // kilat i ett hörn: kliv till närmaste fria ruta och ta om vägen därifrån, en gång per promenad
  runtom() { if (this.om) return false; const f = W.ledig(this.x, this.z, 3), g = this.goal, p = f && W.findPath(f[0], f[1], g.x, g.z); if (!p) return false; this.om = 1; this.stuck = 0; this.path = [f, ...p]; return true; }
  stop() { this.path = null; this.goal = null; }
  stall(p) { const [x, z] = p.length ? p : [p.x, p.z]; this.stop(); this.pos.set(x, heightAt(x, z), z); } // flytta direkt till en plats på marken: [x, z] eller något med x och z
  seMot(p) { const [x, z] = p.length ? p : [p.x, p.z]; this.a = Math.atan2(x - this.x, z - this.z); } // vänd dig direkt mot en plats
  turn(x, z, dt, k = 10) { let d = Math.atan2(x - this.x, z - this.z) - this.a; d = Math.atan2(Math.sin(d), Math.cos(d)); this.a += d * Math.min(1, dt * k); }
  move(dx, dz, sp, dt) { const wet = W.depthAt(this.x, this.z), s = sp * (1 - Math.min(.4, wet * (iStad() ? .4 : .9))); const nx = this.x + dx * s * dt, nz = this.z + dz * s * dt, [x, z] = this.fri ? [nx, nz] : W.slide(this.x, this.z, nx, nz, this.r); const m = Math.hypot(x - this.x, z - this.z) / dt; this.pos.x = x; this.pos.z = z; this.want = sp; return m; }
  step(dt) {
    let m = 0; if (this.path) {
      const g = this.goal; if (Math.hypot(g.x - this.x, g.z - this.z) < g.range) { this.stop(); g.cb?.(); }
      else { if (this.runt) while (this.path.length > 1 && Math.hypot(this.path[0][0] - P.x, this.path[0][1] - P.z) < .85) this.path.shift(); const [x, z] = this.path[0], d = Math.hypot(x - this.x, z - this.z); if (d < .22) { this.path.shift(); if (!this.path.length) { this.stop(); if (g.range < .3 || Math.hypot(g.x - this.x, g.z - this.z) < g.range + 1.3) g.cb?.(); } } else { const [dx, dz] = this.runt?.(x, z, (x - this.x) / d, (z - this.z) / d) || [(x - this.x) / d, (z - this.z) / d]; this.turn(this.x + dx, this.z + dz, dt); m = this.move(dx, dz, Math.min(this.v, d * 9), dt); if (m < .4) { if ((this.stuck += dt) > (this.om ? .7 : .35) && !this.runtom()) { this.stop(); if (Math.hypot(g.x - this.x, g.z - this.z) < g.range + 1.3) g.cb?.(); } } else this.stuck = 0; } }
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
const framfor = (r, h) => V(P.x + Math.sin(P.a) * r, P.pos.y + h, P.z + Math.cos(P.a) * r), handen = () => framfor(.3, 1.2), munnen = () => framfor(.35, 1.45); // där pojken släpper det han kastar, och där tonerna kommer ut när han visslar
P.act = null; P.still = 0; P.do = (type, dur, hits, onHit, done) => { P.stop(); P.act = { type, t: 0, dur, hits, n: 0, onHit, done }; };
// Sitta på stockarna vid brasan. P står på marken vid stocken, bara figuren sänks ner. Allt som får honom att röra sig reser honom upp
const SITS = [[0, 1.9, .25], [-1.75, .7, 1.3]].map(([x, z, r]) => { const s = x * Math.sin(r) + z * Math.cos(r) > 0 ? -1 : 1, n = [Math.sin(r) * s, Math.cos(r) * s]; return { x, z, n, u: [Math.cos(r), -Math.sin(r)], a: Math.atan2(...n) }; });
const BANK = (() => { const [u, v, a, b] = W.BANK, [x, z] = W.till(u, v), d = (p, q) => { const [X, Z] = W.till(u + p, v + q); return [X - x, Z - z]; }, n = d(a, b); return { x, z, n, u: d(-b, a), a: Math.atan2(...n) }; })();
let satt = null, sattK = 0, sitsY = 0, slum = false, slumK = 0, slumT = 0;
// Bänken vid eldkorgen i staden: där slumrar man till och vaknar med full glimmer. Uppdraget kommer tillbaka varje gång glimmern är låg
const vilaBort = () => { S.vila = 0; if (S.track === 'vila') after(); if (S.prev === 'vila') S.prev = null; hud(); save(); }, vilolage = () => lugnt() && $('big').hidden;
function vilaNu(valj) { if (Sv.k > .05) return; if (iDalen() && has('pil')) return mysFram(valj); if (S.vila || !iStad()) return; S.vila = 1; S.warn = S.day; newQuest('vila', valj); if (!S.tips.includes('vila')) { S.tips.push('vila'); setTimeout(() => S.vila && iStad() && mode === 'play' && !satt && say(M.glimmer.tillBanken), 2900); } }
function vilaStep(dt) {
  const b = satt === BANK && mode === 'play'; mysStep(dt); if (S.vila && (!iStad() || iDalen() && has('pil') || S.glim >= 99.5 && !b)) vilaBort(); else if (!S.vila && !b && iStad() && S.glim < 25 && vilolage()) vilaNu();
  slumT = b ? slumT + dt : 0; if (!b) { if (slum) { kino.t = 0; slum = false; hud(); } } else if (!slum && slumT > 1.1 && S.glim < 90) { slum = true; $('say').hidden = true; hud(); }
  slumK += ((slum ? 1 : 0) - slumK) * Math.min(1, dt * (slum ? 2.2 : 6)); if (!slum) return;
  P.still = Math.min(P.still, 5); if (!Tuss.path && !Tuss.task && dist(Tuss, P) < 3) Tuss.idle = Math.max(Tuss.idle, 26); const [x, z] = W.till(...W.KORG); visa((P.x * 2 + x) / 3, .7, (P.z * 2 + z) / 3, .5, .04, .8);
  if (slumT > 2) { S.glim = Math.min(100, S.glim + dt * 9); if (Math.random() < dt * 9) { const k = Math.random(); fxA.emit(lerp(x, P.x, k), .9 + Math.sin(k * 3.1) * .5, lerp(z, P.z, k), (P.x - x) * .18, .12, (P.z - z) * .18, 1.5, .1, 0x7dffe4, .9); } }
  if (S.glim >= 100) { slum = false; kino.t = 0; tired = false; Tuss.idle = 3; sfx.fan(); hearts(Tuss.pos); setTimeout(sfx.bark, 500); burst(P.x, 1, P.z, 0x7dffe4); const q = S.vila; if (q) vilaBort(); else { hud(); save(); } fri(q ? M.glimmer.vilat : M.glimmer.full, 'klar'); }
}
// En stund med Tuss: uppe i dalen finns ingen bänk, så där är det Tuss som fyller på glimmern
let mysT = null; const mysBort = () => { S.mys = 0; if (S.track === 'mys') after(); if (S.prev === 'mys') S.prev = null; hud(); save(); };
function mysFram(valj) { if (S.mys || Sv.k > .05) return; S.mys = 1; S.warn = S.day; newQuest('mys', valj); if (!S.tips.includes('mys')) { S.tips.push('mys'); setTimeout(() => S.mys && iDalen() && mode === 'play' && !mysT && $('card').hidden && say(M.glimmer.liteTrott), 2900); } }
function mysNu() {
  if (mysT || mode !== 'play' || !S.mys) return; P.stop(); if (kast) slutKast(); $('say').hidden = true; if (dist(Tuss, P) > 9) summon(Tuss); Tuss.stop(); Tuss.lek = null; Tuss.idle = 0; mysT = { t: 0, k: 0 }; Tuss.task = { ph: 'mys', it: { id: -2, kind: 'mys', x: P.x, z: P.z } }; vissla(Tuss, sfx.bark, 450); hud();
  Tuss.go(P.x, P.z, 1.05);
}
function mysStep(dt) {
  const m = mysT, slut = () => { mysT = null; kino.t = 0; if (Tuss.task?.ph === 'mys') Tuss.task = null; }; if (!m) { if (S.mys && (!iDalen() || S.glim >= 99.5)) mysBort(); else if (!S.mys && iDalen() && has('pil') && S.glim < 25 && vilolage() && !motet && !Pm?.task) mysFram(); return; }
  m.t += dt; if (m.t > 14 || !iDalen() || Tuss.task?.ph !== 'mys') return slut(); if (!m.k) { if (P.path || P.dir) return slut(); P.turn(Tuss.x, Tuss.z, dt, 6); if (Tuss.path && m.t < 4) return; m.k = .01; Tuss.stop(); P.seMot(Tuss); visa((P.x + Tuss.x) / 2, P.pos.y + .6, (P.z + Tuss.z) / 2, 6.5, -.12, .8); P.do('pet', 5.6, 5, () => hearts(Tuss.pos), () => { m.klar = 1; }); return; }
  m.k += dt; P.still = Math.min(P.still, 2); Tuss.turn(P.x, P.z, dt, 6); Tuss.idle = 3; S.glim = Math.min(100, S.glim + dt * 16); if (Math.random() < dt * 9) fxA.emit(Tuss.x + rand(-.5, .5), Tuss.pos.y + rand(.2, .9), Tuss.z + rand(-.5, .5), (P.x - Tuss.x) * .4, .5, (P.z - Tuss.z) * .4, 1.3, .1, 0x7dffe4, .9);
  if (m.klar) { slut(); S.glim = 100; tired = false; sfx.fan(); setTimeout(sfx.bark, 400); burst(P.x, P.pos.y + .7, P.z, 0x7dffe4); mysBort(); fri(M.glimmer.myst, 'klar'); } else if (P.act?.type !== 'pet') slut();
}
function sattDig(s) {
  if (satt === s) return; if (!P.go(s.x + s.n[0] * .5, s.z + s.n[1] * .5, .35, () => {
    satt = s; sitsY = s === BANK ? -.22 : fire.g.position.y - .27; sfx.step(false); if (!Tuss.task && !Tuss.lek && dist(Tuss, P) < 9) { const k = s === BANK ? 1.45 : 1.15; Tuss.go(s.x + s.u[0] * k + s.n[0] * .35, s.z + s.u[1] * k + s.n[1] * .35, .25); }
  })) sfx.no();
}
function sattPose(dt, t) {
  if (satt && (mode !== 'play' || P.path || P.dir || P.act && !Fl.t || dist(P, satt) > 1.2)) satt = null;
  if (satt) { const m = Math.min(1, dt * 7); P.pos.x += (satt.x - P.x) * m; P.pos.z += (satt.z - P.z) * m; P.turn(P.x + satt.n[0], P.z + satt.n[1], dt, 9); }
  sattK += ((satt ? 1 : 0) - sattK) * Math.min(1, dt * (satt ? 6 : 10)); if (sattK < .01) return; const w = sattK, till = (o, x, z) => { o.rotation.x = lerp(o.rotation.x, x, w); if (z != null) o.rotation.z = lerp(o.rotation.z, z, w); };
  // ibland sträcker han händerna mot värmen
  const u = t % 15, v = has('brasa') ? smooth(4, 5, u) * smooth(11, 10, u) * (1 - slumK) : 0, gn = Math.sin(t * 2.4) * .05;
  B.r.position.y = lerp(B.r.position.y, sitsY, w); B.body.rotation.x = lerp(B.body.rotation.x, .05 + v * .14, w); if (slumK > .01) { const k = slumK * w; B.head.rotation.set(lerp(B.head.rotation.x, .42 + Math.sin(t * 1.5) * .05, k), lerp(B.head.rotation.y, .12, k), .16 * k); B.body.rotation.z = .05 * k; }
  till(B.lL, -1.42, .1); till(B.lR, -1.42, -.1); till(B.lL.f, 1.3 + gn); till(B.lR.f, 1.3 - gn);
  till(B.aL, lerp(-.5, -1.15 + gn, v), lerp(.02, -.08, v)); till(B.aR, lerp(-.5, -1.15 - gn, v), lerp(-.02, .08, v)); till(B.aL.f, lerp(-.75, -.3, v)); till(B.aR.f, lerp(-.75, -.3, v));
}
const hall = { x: 0, y: 0, z: 0, w: 0, pa: 0 }; // Pinne som håller i halsduken
function boyAnim(dt, t) {
  const k = clamp(P.sp / 4.3), s = Math.sin(P.ph), c = Math.cos(P.ph), a = P.act; B.r.position.copy(P.pos); B.r.rotation.set(0, P.a, 0);
  B.lL.rotation.x = s * .95 * k; B.lR.rotation.x = -s * .95 * k; B.aL.rotation.set(-s * .85 * k + Math.sin(t * 1.6) * .03, 0, .13); B.aR.rotation.set(s * .85 * k - Math.sin(t * 1.6) * .03, 0, -.13); B.body.position.y = .62 + Math.abs(c) * .05 * k + Math.sin(t * 1.8) * .006; B.body.rotation.set(k * .16, s * .1 * k, 0); B.head.rotation.set(-.1 * k - .28 * (1 - k), Math.sin(t * .45) * .35 * (1 - k), 0); { const g = (Math.abs(c) - .5) * .05 * k + Math.sin(t * 1.8) * .006; B.body.scale.set(1 - g * .6, 1 + g, 1 - g * .6); } hall.w += ((hall.pa ? 1 : 0) - hall.w) * Math.min(1, dt * 6); B.flow(t, k, hall); const eb = .25 + k * 1.05; B.aL.f.rotation.set(-eb - Math.max(0, -s) * .3 * k, 0, 0); B.aR.f.rotation.set(-eb - Math.max(0, s) * .3 * k, 0, 0); B.lL.f.rotation.x = .06 + k * (.25 + Math.max(0, c) * 1.25); B.lR.f.rotation.x = .06 + k * (.25 + Math.max(0, -c) * 1.25); if (tired) { B.body.rotation.x += .22; B.head.rotation.x += .28; }
  sattPose(dt, t);
  if (whK > .01 && !a) { B.aR.rotation.x = lerp(B.aR.rotation.x, -1.15, whK); B.aR.rotation.z = lerp(B.aR.rotation.z, .38, whK); B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -1.75, whK); B.head.rotation.y *= 1 - whK; B.head.rotation.z = Math.sin(t * 4.4) * .07 * whK; } else if (slumK < .01) B.head.rotation.z = 0;
  if (stro > 0 && !a) { const w = smooth(0, .18, .75 - stro) * smooth(0, .25, stro); B.aR.rotation.x = lerp(B.aR.rotation.x, -2.75, w); B.aR.rotation.z = lerp(B.aR.rotation.z, .2, w); B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -.15, w); B.head.rotation.x -= .25 * w; }
  const bl = t % 3.7 < .12 || slumK > .55; B.cape.visible = true; B.eyes.visible = !bl; B.lids.visible = bl; B.axe.visible = false; if (!a) return;
  a.t += dt; const n = Math.min(a.hits, Math.floor(a.t / a.dur * a.hits)), f = (a.t / a.dur * a.hits) % 1; if (n > a.n) { a.n = n; a.onHit?.(); }
  if (a.type === 'vanta') { } else if (a.type === 'hapna') { const w = smooth(0, .05, f) * (1 - smooth(.86, 1, f)), d = Math.sin(a.t * 15) * .05 * (1 - smooth(.2, .5, f)); B.aL.rotation.set(-.75 * w + d, 0, lerp(.13, .95, w)); B.aR.rotation.set(-.75 * w - d, 0, lerp(-.13, -.95, w)); B.aL.f.rotation.x = B.aR.f.rotation.x = -.7 * w; B.body.rotation.x = -.14 * w; B.head.rotation.set(-.14 * w, 0, 0); } else if (a.type === 'chop') { B.axe.visible = has('yxa'); B.aL.f.rotation.x = B.aR.f.rotation.x = -.35; const w = f < .62 ? smooth(0, .62, f) : 1 - smooth(.62, .8, f); B.aR.rotation.set(-.4 - w * 2.4, 0, .25); B.aL.rotation.set(-.4 - w * 2.3, 0, -.35); B.body.rotation.x = .42 - w * .55; } else if (a.type === 'lyft') { const w = smooth(.1, .4, f) * (1 - smooth(.85, 1, f)), u = smooth(.35, .8, f); B.body.rotation.x = w * lerp(1.05, .1, u); B.aL.rotation.x = B.aR.rotation.x = -w * lerp(1.1, 1.75, u); B.aL.rotation.z = -.05; B.aR.rotation.z = .05; B.lL.rotation.x = B.lR.rotation.x = -.5 * w * (1 - u); B.lL.f.rotation.x = B.lR.f.rotation.x = .9 * w * (1 - u); } else if (a.type === 'peka') { const w = smooth(0, .16, f) * (1 - smooth(.8, 1, f)); B.aR.rotation.set(lerp(B.aR.rotation.x, -1.95 + Math.sin(a.t * 9) * .05, w), 0, lerp(-.13, .06, w)); B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -.04, w); B.aL.rotation.z = lerp(.13, .3, w); B.body.rotation.x = -.09 * w; B.body.rotation.y = .16 * w; B.head.rotation.set(-.3 * w, 0, 0); } else if (a.type === 'titta') { const w = smooth(0, .25, f) * (1 - smooth(.85, 1, f)); B.head.rotation.set(-.16 * w, 0, .16 * w); B.aR.rotation.x = lerp(B.aR.rotation.x, -1.0, w); B.aR.rotation.z = .3 * w; B.aR.f.rotation.x = lerp(B.aR.f.rotation.x, -2.1, w); } else if (a.type === 'kast') { const w = clamp(a.t / a.dur); B.aR.rotation.x = w < .45 ? smooth(0, .45, w) * 1.1 : lerp(1.1, -2.4, smooth(.45, .62, w)) * (1 - smooth(.75, 1, w)); B.body.rotation.x = -.15 + smooth(.4, .65, w) * .5 * (1 - smooth(.75, 1, w)); B.body.rotation.y = (1 - w) * -.4; } else if (a.type === 'pet') { B.body.rotation.x = .75; B.aR.rotation.x = -1.4 + Math.sin(a.t * 9) * .2; B.lL.rotation.x = -.5; B.lR.rotation.x = .3; } else { B.body.rotation.x = Math.sin(f * Math.PI) * .9; B.aL.rotation.x = B.aR.rotation.x = -1 * Math.sin(f * Math.PI); }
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
  runt(x, z, dx, dz) { // svänger runt pojken, om han står i vägen
    const a = P.x - this.x, b = P.z - this.z, d = Math.hypot(a, b) || .01; if (d > 1.35 || Math.hypot(x - P.x, z - P.z) < .8) return null; const fram = (dx * a + dz * b) / d; if (fram < 0 && d > .6) return null;
    const s = (this.sida = d > 1.2 || !this.sida ? dx * b - dz * a > 0 ? -1 : 1 : this.sida), k = clamp((1.3 - d) / .5), ut = clamp((.8 - d) / .4), tx = b / d * s, tz = -a / d * s, nx = lerp(dx, tx, k) - a / d * ut, nz = lerp(dz, tz, k) - b / d * ut, l = Math.hypot(nx, nz) || 1; return [nx / l, nz / l]; },
  arrive() { const T = this.task; if (!T) return; T.ph = 'wait'; T.t = 0; sfx.bark(); if (T.it.kind === 'dig' || T.it.grav) { if (poor(COST.dig, M.kostar.grava)) { this.task = null; cool = 8; } else T.ph = 'dig'; } },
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
  Tuss.gait = 0; lekHop = 0; { const K = Tuss.task; if (K?.h > 0) { K.h -= dt; lekHop = Math.sin(clamp(K.h / .22) * Math.PI) * .13; } } if (P.still < .1) { const x = Math.random(); Tuss.kvar = x < .25 ? 0 : x < .7 ? 1 : 2; }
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
  const T = Tuss.task, d = dist(Tuss, P); Tuss.dir = null; Tuss.idle += dt; Tuss.v = mode === 'wake' ? 1.9 : T?.ph === 'smyg' ? T.v : T?.it?.id === -9 ? 6.4 : 5.4; Tuss.lag = (Tuss.lag || 0) + ((T?.lag || 0) - (Tuss.lag || 0)) * Math.min(1, dt * 5);
  if (T?.ph === 'kalla') gravStj(T, dt); else if (T?.ph === 'lov') lovStep(T, dt); else if (T?.ph === 'katt') { T.t += dt; if (!T2 || T.t > 5) Tuss.task = null; else if (!Tuss.path) { const c = kattXZ(); Tuss.turn(c.x, c.z, dt, 9); if (T.t > .5 + T.n * .75 && T.n < 4) { T.n++; sfx.bark(); T.h = .22; } } }
  else if (T) { if (T.ph === 'go' && d > 32) { Tuss.task = null; Tuss.stop(); cool = 2; } else if (T.ph === 'go' && !T.live && !Tuss.path) { T.f = (T.f || 0) + 1; if (T.f > 3 || !Tuss.go(T.it.x, T.it.z, T.it.kind === 'tree' ? 1.6 : 1.1, () => Tuss.arrive())) { Tuss.task = null; cool = 2; } }
    if (T.ph === 'go') { if (T.live && T.it.pos) { if ((T.re = (T.re || 0) - dt) < 0) { T.re = dist(Tuss, T.it) > 30 ? 4 : 1.2; Tuss.go(T.it.x, T.it.z, 4, () => { Tuss.task = null; sfx.bark(); say(M.tuss.nagotRodbrunt); }); } } if (d > LEASH) { Tuss.v = .001; Tuss.stuck = 0; Tuss.turn(P.x, P.z, dt, 6); if (Math.random() < dt * .4) sfx.bark(); } }
    if (T.ph === 'wait' && d > 20) { Tuss.task = null; cool = 5; } else if (T.ph === 'wait') { T.t += dt; Tuss.turn(P.x, P.z, dt, 5); if (T.t > 3.2) { T.t = 0; if (d < 26) sfx.bark(); } }
    if (T.ph === 'dig' && tired) { Tuss.task = null; weak(true); } else if (T.ph === 'dig') { T.t += dt; Tuss.turn(T.it.x, T.it.z, dt); if (Math.random() < dt * 22) fxN.emit(T.it.x, T.it.y + .1, T.it.z, -Math.sin(Tuss.a) * rand(1, 2.5) + rand(-.6, .6), rand(1.5, 3), -Math.cos(Tuss.a) * rand(1, 2.5) + rand(-.6, .6), .7, .22, 0x6b5138, .9, -8); if ((T.s = (T.s || 0) + dt) > .22) { T.s = 0; sfx.dig(); } if (T.t > 2.4) { const it = T.it; pay(COST.dig, Tuss); Tuss.task = null; if (it.grav) { sfx.magic(); burst(it.x, it.y, it.z, 0xffdf80); remove(it); return hittat(it); } live.delete(it.id); scene.remove(it.o); drop(it.type, it.x, it.y + .2, it.z, it.id, .8, .8); sfx.magic(); burst(it.x, it.y, it.z, 0xffdf80); say(M.tuss.stjarnskarva); } }
  } else if (mode === 'play') { if (d > 24) summon(Tuss); else if (d > (Tuss.lek ? 5 : 3.4) && (roam -= dt) < 0 && (!Tuss.path || (Tuss.re = (Tuss.re || 0) - dt) < 0)) { Tuss.re = .5; const a = P.a + 2.5; Tuss.go(P.x + Math.sin(a) * 1.7, P.z + Math.cos(a) * 1.7, .5); Tuss.idle = 0; } if (d < 7) Tuss.v = Math.max(2.2, P.sp * 1.12); if (!Tuss.path && Tuss.idle > 1 && !Tuss.lek) Tuss.turn(P.x, P.z, dt, 3); }
  lekStep(dt, t); Tuss.step(dt); const pose = mode === 'title' ? 'lie' : Tuss.lek ? 'up' : Tuss.sp > .4 || (T && ['dig', 'lov', 'kalla'].includes(T.ph)) ? 'up' : T?.ph === 'wait' ? 'sit' : Tuss.idle > 14 ? 'lie' : Tuss.idle > 2.5 ? 'sit' : 'up'; if (Tuss.sp > .4) Tuss.idle = 0;
  const q = D.q ||= { sit: 0, lie: 1 }; for (const n of ['sit', 'lie']) q[n] += ((pose === n) - q[n]) * Math.min(1, dt * 5); Tuss.stride = Tuss.sp < .2 ? 7 : Math.min(7, (9 + Tuss.sp * .65) / Tuss.sp); const gf = Math.max(Tuss.sp, Tuss.gait), k = gf < .12 ? 0 : clamp((1 - Math.exp(-gf * .85)) * 1.03), s = Math.sin(Tuss.ph), dig = T?.ph === 'dig' || (T?.ph === 'lov' || T?.ph === 'kalla') && T.g;
  D.r.position.copy(Tuss.pos); D.r.rotation.y = Tuss.a; D.body.position.set(0, .46 - q.lie * .25 - q.sit * .06 + Math.abs(Math.cos(Tuss.ph)) * .05 * k, 0); D.body.rotation.x = -q.sit * .62 + (dig ? .35 : 0) + Math.cos(Tuss.ph) * .08 * k; D.legs.forEach((l, i) => { const f = i < 2, ph = i === 0 || i === 3 ? s : -s; l.rotation.x = ph * .95 * k + (f ? -q.lie * 1.45 : q.lie * 1.5 - q.sit * 1.25) + (dig && f ? Math.sin(t * 24 + i * 3) * .8 - .4 : 0); l.position.y = .4 - q.lie * .27 - (f ? 0 : q.sit * .2); l.position.z = (f ? .2 : -.24) + (f ? 0 : q.sit * .08); });
  if (Tuss.lag > .01) { D.body.position.y -= .12 * Tuss.lag; D.body.rotation.x += .1 * Tuss.lag; D.legs.forEach((l, i) => l.position.y -= (i < 2 ? .1 : .05) * Tuss.lag); }
  const asleep = mode === 'title'; D.head.rotation.set(q.sit * .5 + (asleep ? .45 : Math.sin(t * .9) * .06) + (dig ? .4 : 0) + (D.nos = (D.nos || 0) + ((T?.nos ? 1 : 0) - (D.nos || 0)) * Math.min(1, dt * 6)) * (.62 + Math.sin(t * 13) * .05), asleep ? .35 : Math.sin(t * .6) * .3 * (1 - k), 0); D.head.position.y = .2 - (asleep ? .13 : 0); { const l = Math.min(1, Tuss.lag); D.tail.rotation.set(q.lie * .5 + q.sit * .7 - l * .95, 0, asleep ? 0 : Math.sin(t * (l > .5 ? 4 : T || k > .3 ? 15 : 7)) * (.5 - .38 * l)); } D.tongue.visible = !asleep && k < .2 && t % 9 < 5; { const st = Math.sin(Tuss.ph * 2 + .8) * .34 * k, ry = t % 5.3 < .35 ? Math.sin(t % 5.3 / .35 * Math.PI * 2) * .22 * (1 - k) : 0; D.eL.rotation.x = -k * .35 + st + ry; D.eR.rotation.x = -k * .35 + st; const g = asleep ? 0 : (Math.abs(Math.cos(Tuss.ph)) - .5) * .07 * k; D.body.scale.set(1 - g * .6, 1 + g, 1 - g * .6); } { const bl = asleep || q.lie > .9 && Tuss.idle > 24 || t % 4.3 < .13; D.lids.visible = bl; D.eyes.visible = !bl; } D.legs.forEach((l, i) => { const c = Math.cos(Tuss.ph) * (i === 0 || i === 3 ? 1 : -1); l.f.rotation.x = Math.max(0, -c) * 1.1 * k + (i < 2 ? 0 : q.sit * .2); }); if (asleep) D.body.scale.y = 1 + Math.sin(t * 1.9) * .03; lekPose(dt, t); { const u = t % 8.7; D.head.rotation.z += asleep || T?.ph === 'dig' ? 0 : smooth(0, .3, u) * smooth(2.1, 1.7, u) * .34 * q.sit * (Math.sin(t / 8.7 | 0) > 0 ? 1 : -1); }
}
const spot = (p, r) => { for (let i = 0; i < 20; i++) { const a = p.a + 2 + i * .7, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!W.blocked(x, z)) return { x, z }; } return p; };

// Tuss nosar hela tiden efter det valda. Först när något finns i närheten får han upp ett spår.
const LEASH = 10; let scent = null, cool = 4, roam = 0, barkT = 0, high = null, tak = null; // tak: något på ett tak nära pojken, dit bara Flinga når
const NOSE = 12, NOSE2 = 7, NOSEQ = 16; // meter: från pojken, från Tuss själv, för ekorrar
const wanted = () => S.sniff === 'ekorre' && friend('kotte') ? null : S.sniff || null, nm = k => M.sokt(k === 'lina' && !linor() ? 'spar' : k), pic = k => icons[k === 'ekorre' ? 'kotte' : k];
// Har man letat i två minuter utan att hitta kan Tuss leta upp saken själv, hur långt bort den än är
const SOKTID = 120; let langt = false;
function behov() { const w = wanted(), g = goal(S.track), m = g?.cost && har(g) && open(g) ? missing(g).filter(k => k !== 'timmer' || has('yxa')) : []; return w && !(g?.cost?.[w] && !missing(g).includes(w)) ? w : m[0] || w; }
// svamp och näver ovanför staden: bara när stigen dit är öppen, och inte när man går nere på marknaden
const nabar = i => { if (!ITEM[i.type] || !W.iStad(i.x)) return true; const v = W.fran(i.x, i.z)[1]; return iDalen() && W.bergat() > (v > -45 ? 0 : v > -69 ? 1 : 2); };
const allaAv = k => k === 'ekorre' ? iStad() ? [] : wild : [...live.values()].filter(i => i.type === k && !i.sim && W.iStad(i.x) === iStad() && nabar(i));
function sokStep(dt) {
  const k = behov(); if (k !== S.sokT) { S.sokT = k; S.sok = 0; S.sokSagt = 0; } if (k && !Tuss.task && S.sok < SOKTID) S.sok += dt;
  const l = !!k && S.sok >= SOKTID && !Tuss.task && allaAv(k).length > 0; if (l === langt) return; langt = l; hud();
  if (l && !S.sokSagt) { S.sokSagt = 1; sfx.woof(); if (!scent) say(M.tuss.tror(nm(k))); } 
}
function sokLangt() {
  const k = behov(), w = k === 'ekorre'; let b = null, m = 1e9;
  for (const it of allaAv(k).sort((a, c) => dist(a, P) - dist(c, P)).slice(0, 3)) { const v = W.findPath(P.x, P.z, it.x, it.z); if (!v) continue; let l = 0, o = P; for (const [x, z] of v) { l += Math.hypot(x - o.x, z - o.z); o = { x, z }; } l += Math.hypot(it.x - o.x, it.z - o.z) * 6; if (l < m) { m = l; b = it; } }
  if (!b) return say(M.tuss.ingenVag);
  scent = null; if (w) { Tuss.task = { it: b, ph: 'go', live: true }; sfx.whistle(); setTimeout(sfx.bark, 200); } else Tuss.seek(b); hud(); say(M.tuss.springerFore(nm(k)));
}
function choose(k) { if (iStad() && ITEM[k] && !allaAv(k).length) return say(M.tuss.ingenDoft(nm(k))); S.sniff = k; scent = null; cool = 1.5; hud(); save(); if (!S.tips.includes('valt')) { S.tips.push('valt'); if (k === 'ved') return say(M.tuss.forstaGangen); } say((k === 'timmer' && !has('yxa') ? M.tuss.nosarTimmer : M.tuss.nosar)(nm(k))); }
function scentStep(dt) {
  const type = wanted(), gone = scent && (scent.type !== type || (scent.live ? !wild.includes(scent.it) : !live.has(scent.it.id)) || dist(scent.it, P) > (scent.live ? NOSEQ : NOSE) + 3);
  if (gone) { scent = null; cool = 2; hud(); }
  if (scent) { if ((barkT -= dt) < 0) { barkT = 5; sfx.woof(); } }
  else if (!Tuss.task && type && (cool -= dt) < 0) {
    cool = .8; const w = type === 'ekorre', it = (w ? wild : [...live.values()].filter(i => i.type === type && !i.sim && nabar(i))).filter(i => dist(i, P) < (w ? NOSEQ : NOSE) || dist(i, Tuss) < NOSE2).sort((a, b) => dist(a, P) - dist(b, P))[0];
    if (it) { scent = { it, type, live: w }; barkT = 5; sfx.woof(); hud(); tip('spar'); }
  }
  let t = null; if (friend('kotte') && !Kotte?.task) for (const i of live.values()) if ((i.kind === 'tree' || i.kl && !i.ner) && dist(i, P) < 9 && (!t || dist(i, P) < dist(t, P))) t = i; if (!t && boVantar() && !Kotte?.task && dist(BO, P) < 9) t = BO; if (t !== high) { high = t; hud(); } { const k = friend('flinga') && iStad() ? [...live.values()].find(i => i.tak && !i.ner && dist(i, P) < 9) || null : null; if (k !== tak) { tak = k; hud(); } }
}
function askDog() {
  if (mode !== 'play') return; if (kstMal('tuss')) return hamtaStj(0); if (S.mys) return mysNu(); if (blaNu() && (!Tuss.task || Tuss.task.ph === 'wait')) return foljTuss(); if (Tuss.task) return say(M.tuss.redan); const type = wanted();
  if (!scent && langt) return sokLangt();
  if (!scent && valj()) return say(M.tuss.vetInte);
  if (!scent) return say(type ? M.tuss.ingetSpar(nm(type)) : M.tuss.vetInteVad);
  const { it, live: w } = scent; scent = null; if (w) { Tuss.task = { it, ph: 'go', live: true }; setTimeout(sfx.bark, 200); } else Tuss.seek(it); hud(); say(w ? M.tuss.sparKlattrare : M.tuss.vittring(nm(type)));
}
function flick(dx, dz) { // svep: Tuss springer en bit åt det hållet och nosar där
  for (let i = 0; i < 12; i++) fxA.emit(P.x + dx * i * .4, P.pos.y + .5, P.z + dz * i * .4, dx * 5, .3, dz * 5, .6, .2, 0xffe0a0, .8);
  sfx.whistle(); if (Tuss.task) { Tuss.task = null; } Tuss.go(P.x + dx * LEASH, P.z + dz * LEASH); roam = 4.5; if (!scent) cool = 1.6; say(M.tuss.ivag);
}
function pet() { if (S.mys) return mysNu(); if (has('boll') && !Tuss.task && ++kel % 2 && kasta()) return; P.go(Tuss.x, Tuss.z, 1.1, () => { P.do('pet', 1.3, 1); sfx.bark(); hearts(Tuss.pos); }); }
const hearts = p => { for (let i = 0; i < 10; i++) fxA.emit(p.x + rand(-.3, .3), p.y + .9, p.z + rand(-.3, .3), rand(-.5, .5), rand(.6, 1.6), rand(-.5, .5), 1.3, .24, 0xff7a6a, .9); };
const burst = (x, y, z, c) => { for (let i = 0; i < 34; i++) { const a = i * .37, s = rand(1, 3); fxA.emit(x, y + .3, z, Math.cos(a) * s, rand(1, 4), Math.sin(a) * s, rand(.7, 1.5), .22, c, 1, -2.5, 1.2); } };
function folj(m, f, dt, d) { // gå med pojken, med måtten f ur tabellen över djuren. d: meter till pojken
  if (d > f.slapp && (!m.path || (m.re = (m.re || 0) - dt) < 0)) { m.re = .5; const [plats] = f.runt.map(k => [P.x + Math.sin(P.a + k) * f.bredvid, P.z + Math.cos(P.a + k) * f.bredvid]).sort((a, b) => W.blocked(...a) - W.blocked(...b)); m.go(...plats, f.nog); }
  m.v = d < f.nara ? Math.max(f.lunk, P.sp * f.takt) : f.spring; if (!m.path) m.turn(P.x, P.z, dt, 3);
}
function summon(m) { m.stall(pathSpot(null, 8, 11, 20) || spot(P, 1.8)); m.pop = 1; leaf(m); } // djur långt borta kommer springande ur skogen

// ---------- Ekorrar ----------
const mkSq = (x, z) => { const q = G.squirrel(); scene.add(q.r); const m = new Mover(x, z, 3.4); m.stride = 3.4; m.r = .1; m.m = q; m.wait = 0; m.trust = 0; m.home = [x, z]; m.up = 0; m.pop = 1; return m; };
const wild = []; let Kotte = null;
function sqAnim(m, dt, t) { if (!m.task) { m.kl = null; m.duk = 0; m.climb = 0; } const q = m.m, k = m.kl ? .85 : clamp(m.sp / 2.5), h = Math.abs(Math.sin(m.ph)); if (m.pop < 1) m.pop = Math.min(1, m.pop + dt * 1.6); q.r.scale.setScalar(1.65 * Math.max(.01, m.pop * (1 + Math.sin(m.pop * Math.PI) * .35))); q.r.position.copy(m.pos); q.r.position.y += h * .22 * k; q.r.rotation.set(0, m.a, 0); q.r.position.y += h * k * (m.task ? .26 : 0) - (m.duk || 0) * .05; q.body.rotation.x = -.5 * (1 - k) * !m.climb + Math.cos(m.ph) * .25 * k; q.tail.rotation.x = Math.sin(t * 2.2 + m.a) * .13 + k * -.5; q.head.rotation.set(.4 * (1 - k), k < .1 ? Math.round(Math.sin(t * 1.7 + m.home[0])) * .6 : 0, 0); { const s = (1 - k) * !m.climb, bl = (t + m.home[0]) % 3.1 < .12; q.legs.forEach((l, i) => { l.rotation.x = Math.sin(m.ph + (i < 2 ? 0 : 1.6)) * k - (i < 2 ? s * .55 : 0); if (l.f) { l.f.rotation.x = -s * 1.35; l.rotation.z = (i ? 1 : -1) * s * .3; } }); q.lids.visible = bl; q.eyes.visible = !bl; } if (m.kl) { q.r.position.copy(m.kl.p); q.r.quaternion.copy(m.kl.q); } }
const ekorrar = () => { for (const m of wild.splice(0)) scene.remove(m.m.r); for (const [x, z] of [[-43,-18],[53,-19],[-50,22],[6,69],[-23,-58]]) wild.push(mkSq(x, z)); };
let near = null;
// Vissling: toner svävar från pojken mot ekorren, en ton per not
const noteS = G.tex.notes.flatMap(m => Array.from({ length: 9 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, depthWrite: false, fog: false })); s.visible = false; s.k = 9; scene.add(s); return s; }));
const TUNE = [0, 2, 4, 2, 5, 4, 2, null, 0, 2, 4, 5, 7, 5, 4, null], TON = [1047, 1175, 1319, 1397, 1568, 1760, 1976, 2093]; let whT = .3, whN = 0, whK = 0, whOn = false;
function note(from, to, spread = .25) { const s = noteS.filter(n => !n.visible); if (!s.length) return; const n = s[Math.random() * s.length | 0]; n.k = 0; n.a = from.clone(); n.b = to.clone().add(V(rand(-spread, spread), rand(0, spread), rand(-spread, spread))); n.w = rand(0, 6); n.visible = true; n.material.opacity = 0; }
function whistleStep(dt) {
  whK += ((whOn ? 1 : 0) - whK) * Math.min(1, dt * 7);
  if (whOn) { P.turn(near.x, near.z, dt, 4); if ((whT -= dt) < 0) { whT = .36; const n = TUNE[whN++ % TUNE.length]; if (n !== null) { sfx.tune(TON[n]); note(munnen(), V(near.x, near.pos.y + .75, near.z)); } } } else { whT = .3; whN = 0; }
  for (const n of noteS) if (n.visible) { n.k += dt / 1.7; const k = n.k; if (k >= 1) { n.visible = false; continue; } n.position.lerpVectors(n.a, n.b, smooth(0, 1, k)); n.position.y += Math.sin(k * Math.PI) * .75 + Math.sin(k * 11 + n.w) * .07; n.material.rotation = Math.sin(k * 8 + n.w) * .25; n.scale.setScalar(.6 * Math.min(1, k * 6)); n.material.opacity = Math.min(1, k * 8, (1 - k) * 4); }
}
function strosa(m, d) { if (m.wait >= 0 || d >= 45) return; m.wait = rand(1.2, 3.5); m.v = 3; const x = m.home[0] + rand(-4, 4), z = m.home[1] + rand(-4, 4); if (!W.blocked(x, z)) m.go(x, z); } // kilar runt hemma vid sitt träd
function wildStep(dt, t) {
  near = null; whOn = false; for (const m of wild) {
    const d = dist(m, P), calm = P.sp < .4 && mode === 'play'; m.wait -= dt; m.r = .1;
    if (friend('kotte')) { if (d < 6 && m.wait < 0) { m.wait = .6; m.v = 4.6; const a = Math.atan2(m.x - P.x, m.z - P.z) + rand(-.5, .5); m.go(m.x + Math.sin(a) * 5, m.z + Math.cos(a) * 5); } else strosa(m, d); }
    else if (d < 5.5 && mode === 'play') { near = m; tip('ekorre'); if (calm) { whOn = !P.path && !P.dir && !P.act; m.trust += dt / 6.5; m.v = 1.7; if (d > 1.3 && (!m.path || m.wait < 0)) { m.wait = .6; m.go(P.x, P.z, 1.15); } else if (d <= 1.3) m.turn(P.x, P.z, dt); } else { m.trust = Math.max(0, m.trust - dt * .35); if (d < 2.6 && m.wait < 0) { m.wait = .5; m.v = 4.4; const a = Math.atan2(m.x - P.x, m.z - P.z) + rand(-.6, .6); Math.hypot(m.x - m.home[0], m.z - m.home[1]) > 10 ? m.go(...m.home) : m.go(m.x + Math.sin(a) * 3, m.z + Math.cos(a) * 3); sfx.chirp(); } } if (m.trust >= 1) { befriend(m); near = null; whOn = false; break; } }
    else { m.trust = Math.max(0, m.trust - dt * .1); strosa(m, d); }
    m.step(dt); m.m.r.visible = d < 50; sqAnim(m, dt, t);
  } whistleStep(dt); trust.visible = !!near && near.trust > .02; if (near) { trust.position.set(near.x, near.pos.y + .1, near.z); trust.scale.setScalar(2.6 - near.trust * 1.6); trust.material.opacity = .35 + near.trust * .65; }
}
function befriend(m) { if (friend('kotte')) return; wild.splice(wild.indexOf(m), 1); S.friends.push('kotte'); away('kotte', false); P.still = 0; if (S.sniff === 'ekorre') S.sniff = null; if (S.track === 'van') after(); nya(); S.glim = Math.min(100, S.glim + 20); Kotte = m; m.v = 5; sfx.fan(); burst(m.x, m.pos.y, m.z, 0x8dffd0); for (let i = 0; i < 8; i++) { const a = i * .785, p = V(m.x, m.pos.y + .6, m.z); note(p, V(m.x + Math.sin(a) * 1.5, m.pos.y + 1.7, m.z + Math.cos(a) * 1.5)); } hud(); card('kotte', M.kotte.nyVan(S.van), () => newQuest('boll', false)); save(); }
function sendSq(it) {
  if (mode !== 'play') return; if (!friend('kotte')) return say(M.kotte.glimmar); if (Kotte?.task) return say(M.kotte.redan);
  it ||= high; if (!it && !out('kotte')) return call('kotte'); if (!it) { sfx.no(); return say(M.kotte.klattrarNar); }
  if (weak(true)) return; if (poor(COST.kotte, M.kostar.klattra)) return; pay(COST.kotte);
  if (!out('kotte')) call('kotte'); else if (dist(Kotte, P) > 12) summon(Kotte);
  P.stop(); P.seMot(it); P.do('peka', 1.7, 1); sfx.whistle(); Kotte.task = { it, ph: 'go', d: .55 }; Kotte.v = 6; Kotte.stop(); say(it.type === 'ranna' ? M.kotte.uppTradet : it.upp ? M.kotte.uppStolpen : it.kl ? M.kotte.uppBryggan : M.kotte.uppGranen);
}
// ---------- Kotte och Flinga tröttnar, springer i väg och går att kalla på. Sill, Pinne och Skimmer har egna avsnitt ----------
const talamod = id => DJUR[id].bored * (has('brev') ? 2 : 1); // så många sekunder kan man stå still. Med hela Alvas plan stannar de dubbelt så länge
// pojken visslar på ett djur, och tre toner svävar åt det hållet
function vissla(m, svar, vanta) { sfx.whistle(); if (svar) setTimeout(svar, vanta); const f = munnen(), d = V(m.x - P.x, 0, m.z - P.z).setLength(2.2).add(f); for (let i = 0; i < 3; i++) setTimeout(() => note(f, d, .5), i * 170); }
const lyfta = m => { m.sitt = m.mal = null; m.luft = 1; }, paMarken = m => { m.task = m.sitt = m.mal = m.kl = null; m.up = m.climb = m.luft = m.alt = 0; }; // upp i luften, och ner på marken utan något att göra
function skickaFlinga(task) { if (!out('flinga')) call('flinga'); Flinga.leave = 0; lyfta(Flinga); Flinga.task = { t: 0, ...task }; } // Flinga får något att göra. Är Flinga inte med visslar pojken först
const away = (id, on) => { S.away = S.away.filter(a => a !== id); if (on) S.away.push(id); };
const leaf = m => { for (let i = 0; i < 12; i++) fxN.emit(m.x + rand(-.3, .3), m.pos.y + rand(.1, .6), m.z + rand(-.3, .3), rand(-.8, .8), rand(.4, 1.4), rand(-.8, .8), 1.1, .13, 0x6f8a3c, .9, -2); };
const vanish = m => { if (!m?.leave) return; m.leave = 0; m.stop(); m.up = 0; m.climb = 0; m.m.r.visible = false; };
function pathSpot(from, r0, r1, max) { const a0 = rand(0, 6.28); for (let i = 0; i < 14; i++) { const a = a0 + i * 2.4, q = rand(r0, r1), x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q; if (!W.inom(x, z) || W.blocked(x, z)) continue; const w = W.findPath(from ? from.x : x, from ? from.z : z, from ? x : P.x, from ? z : P.z); if (!w) continue; let l = 0, o = from ? from : { x, z }; for (const [X, Z] of w) { l += Math.hypot(X - o.x, Z - o.z); o = { x: X, z: Z }; } if (l < max && Math.hypot(o.x - (from ? x : P.x), o.z - (from ? z : P.z)) < 1.5) return { x, z }; } return null; }
function leave(id) { const m = DJUR[id].m(); if (!m || m.leave) return; if (flyttat() && !iStad() && dist(m, KO) < 18) return gaHem(id); away(id, true); m.task = null; m.up = 0; m.climb = 0; m.stop(); m.leave = .01; m.v = 5; DJUR[id].lat(); if (m.fly) { m.luft = 1; m.ut = rand(0, 6.28); hud(); save(); return; } const s = pathSpot(m, 13, 16, 26); if (!s || !m.go(s.x, s.z)) { leaf(m); vanish(m); } hud(); save(); }
function leaveStep(m, dt) { m.leave += dt; if (!m.path || m.leave > 7 || dist(m, P) > 16) { leaf(m); vanish(m); } }
function restless(id, m, dt) { // sant när djuret just sprang
  const b = talamod(id); if (P.still > b) { leave(id); tip('bort', M.personer[id]); return true; }
  if (P.still > b - 11 && (m.itch = (m.itch || 0) - dt) < 0) { m.itch = rand(1.8, 3); const a = rand(0, 6.28); m.fly || m.go(P.x + Math.sin(a) * 2, P.z + Math.cos(a) * 2); if (Math.random() < .6) DJUR[id].lat(); } return false;
}
function call(id) { // pojken visslar och djuret kommer springande
  const a = DJUR[id]; let m = a.m(); const hem0 = m?.hemma; P.still = 0; if (m?.leave) { m.leave = 0; m.stop(); } else if (m?.hemma) { m.hemma = 0; if (m.fly) { m.vx = m.vz = 0; } else { m.stall(W.vidKojan(.3, 1.5)); m.a = Math.PI / 4; } } else { const s = pathSpot(null, 8, 11, 20); if (s) { if (m) { m.stall(s); m.pop = 1; } else m = a.ny(s.x, s.z); leaf(m); } else { const n = spot(P, 1.6); m ||= a.ny(n.x, n.z); summon(m); } }
  if (m.fly) { lyfta(m); m.alt = hem0 ? Kj.BOET.flinga[1] : 5; m.pop = 1; } m.task = hem0 && !m.fly ? { it: KT, ph: 'ner', t: 0, y: KT.topp, a: Math.PI / 4 } : null; m.re = 0; m.m.r.visible = true; away(id, false); vissla(m, a.lat, 700); hud(); save();
}
// Kotte tar sats, hoppar upp på stammen, kilar uppåt i ryck runt trädet, vänder och springer ner med huvudet först
const kA = new THREE.Quaternion(), kB = new THREE.Quaternion(), kX = V(1, 0, 0), kY = V(0, 1, 0), stamR = (it, y) => { const h = it === KT ? Kj.STAM.h : it === BO ? 6.4 : 11.5, b = it === KT ? Kj.STAM.r : it === BO ? .46 : .36, q = y / it.s; return b * (1 - .85 * q / h) * (1 + Math.exp(-q * 2.4) * .7) * it.s; };
function stam(m, it, y, a, vand) { const R = stamR(it, y) + .03, k = m.kl ||= { p: V(0, 0, 0), q: new THREE.Quaternion() }; k.p.set(it.x + Math.sin(a) * R + Math.sin(y / it.s * .5) * .06, it.y + y, it.z + Math.cos(a) * R); k.q.setFromAxisAngle(kY, a + Math.PI).multiply(kA.setFromAxisAngle(kX, -1.5)).multiply(kA.setFromAxisAngle(kY, vand)); m.up = y; m.climb = 1; }
function klattra(m, T, dt) {
  const it = T.it, top = it.topp || 4.4 * it.s, L = .75, sida = y => T.a + Math.sin((y - L) * 1.1) * (it === KT ? .3 : .75); T.t += dt; T.a ??= it === KT ? Math.PI / 4 : Math.atan2(m.x - it.x, m.z - it.z);
  const mark = (k, y) => { const f = V(m.x, m.pos.y, m.z), g = kB.setFromAxisAngle(kY, m.a); stam(m, it, L, T.a, y); m.kl.p.lerpVectors(f, m.kl.p.clone(), k); m.kl.p.y += Math.sin(k * Math.PI) * .45; m.kl.q.copy(g.slerp(m.kl.q, smooth(.15, .95, k))); };
  if (T.ph === 'hopp') { m.turn(it.x, it.z, dt, 16); if (T.t < .22) { m.duk = smooth(0, .22, T.t); return; } m.duk = 0; const k = Math.min(1, (T.t - .22) / .4); mark(k, 0); m.ph += dt * 6; if (k === 1) { T.ph = 'up'; T.t = 0; T.y = L; sfx.dig(); for (let i = 0; i < 6; i++) fxN.emit(m.kl.p.x, m.kl.p.y, m.kl.p.z, rand(-.8, .8), rand(-.2, .8), rand(-.8, .8), .7, .08, 0x6b5138, 1, -5); } }
  else if (T.ph === 'up') { const v = 4.2 * Math.max(.06, Math.sin(T.t * 7.5)) ** .7; T.y = Math.min(top, T.y + v * dt); m.ph += v * dt * 6.5; stam(m, it, T.y, sida(T.y), 0); if (Math.random() < dt * 9) fxN.emit(m.kl.p.x, m.kl.p.y, m.kl.p.z, rand(-.4, .4), .1, rand(-.4, .4), .8, .06, 0x6b5138, .9, -4); if (T.y >= top) { sfx.chirp(); if (it === KT) { m.task = m.kl = null; m.climb = m.up = 0; away('kotte', true); hud(); save(); return; } T.ph = 'pick'; T.t = 0; } }
  else if (T.ph === 'pick') { stam(m, it, top + Math.sin(T.t * 14) * .025, sida(top), Math.PI * smooth(1.2, 1.55, T.t)); if (Math.random() < dt * 14) fxN.emit(it.x + rand(-1, 1), m.pos.y + rand(3, 5), it.z + rand(-1, 1), rand(-.5, .5), -.4, rand(-.5, .5), 1.6, .12, 0x5f7a35, .9, -1.2);
    if (T.t > 1 && !T.tog) { T.tog = 1; if (it === BO) korpHittad(); else if (it.kl) { it.ner = 1; it.fall = 0; sfx.chop(); } else if (live.has(it.id)) { live.delete(it.id); scene.remove(it.o); drop(it.type, it.x + .7, it.y + top, it.z + .7, it.id, .7, .7); if (Tuss.task?.it === it) Tuss.found(); } } if (T.t > 1.6) { T.ph = 'ner'; T.t = 0; } }
  else if (T.ph === 'ner') { const v = 5 * Math.max(.1, Math.sin(T.t * 8 + .5)) ** .6; T.y = Math.max(L, T.y - v * dt); m.ph += v * dt * 6; stam(m, it, T.y, sida(T.y), Math.PI); if (T.y <= L) { T.ph = 'av'; T.t = 0; m.a = T.a; } }
  else { const k = Math.min(1, T.t / .34); m.a = T.a; mark(1 - k, Math.PI); if (k === 1) { m.kl = null; m.climb = 0; m.up = 0; m.task = null; sfx.step(0); } }
}
function kotteStep(dt, t) {
  if (!Kotte || !(out('kotte') || Kotte.leave)) return; const m = Kotte, T = m.task, d = dist(m, P); if (m.leave) { leaveStep(m, dt); if (!m.leave) return; } else if (!T && d < 6 && restless('kotte', m, dt)) return; else if (T && T.ph !== 'go') klattra(m, T, dt);
  else if (T) { if (T.d > 0) { if ((T.d -= dt) <= 0 && !m.go(...T.it === KT ? W.vidKojan(.15, 1.5) : [T.it.x + Math.sin(yaw) * 1.5, T.it.z + Math.cos(yaw) * 1.5], .7, () => { T.ph = 'hopp'; T.t = 0; m.stop(); })) m.task = null; } else if (!m.path && (T.w = (T.w || 0) + dt) > 3) { m.task = null; } } else if (d > 20) summon(m); else folj(m, DJUR.kotte.folj, dt, d);
  m.step(dt); sqAnim(m, dt, t);
}
// ---------- Trädkojan i Björkdungen: Kottes och Flingas hem ----------
const boPlats = id => { const [a, y, b] = Kj.BOET[id], [x, z] = W.vidKojan(a, b); return { x, z, y: KO.y + y }; };
function gaHem(id) { // in i boet, om djuret är i närheten
  const m = DJUR[id].m(); if (!m) return away(id, true); m.leave = 0; m.stop(); if (m.fly) { lyfta(m); m.task = { ph: 'hem', t: 0 }; sfx.flap(); } else { m.up = m.climb = 0; m.kl = null; m.v = 6; m.task = { it: KT, ph: 'go', d: .05 }; } DJUR[id].lat(); hud();
}
function hemmaStep(dt, t) { // de som är hemma syns i sina bon
  const nara = !iStad() && mode !== 'aker' && dist(P, KO) < 46; Ko.g.visible = !iStad() && dist(P, KO) < 75; if (nara) Kj.leva(Ko, t, nightK);
  for (const id of KOJDJUR) {
    let m = DJUR[id].m(); const h = flyttat() && friend(id) && !out(id) && !m?.leave && nara; if (!h) { if (m?.hemma) { m.hemma = 0; if (!out(id)) m.m.r.visible = false; } continue; }
    const b = boPlats(id); m ||= DJUR[id].ny(b.x, b.z); if (!m.hemma) { m.hemma = 1; m.pop = dist(m, KO) < 2.5 ? 1 : 0; m.m.r.visible = true; m.task = m.kl = null; m.climb = m.up = 0; m.sp = 0; m.stop(); m.a = Math.PI / 4; } if (m.fly) { m.luft = 0; m.vx = m.vz = 0; m.alt = b.y - heightAt(b.x, b.z); m.pos.set(b.x, heightAt(b.x, b.z), b.z); m.home = 1; if (dist(P, KO) < 9) m.turn(P.x, P.z, dt, 2); flAnim(m, dt, t); } else { m.pos.set(b.x, b.y, b.z); if (dist(P, KO) < 9) m.turn(P.x, P.z, dt, 2); sqAnim(m, dt, t); }
  }
  korgStep(dt, nara);
}
// Efter ballongresan: staden blev lite för spännande för de två som hör hemma i skogen
let langT = 0; function langtanStep(dt) {
  if (!has('flyg') || has('koja') || S.tips.includes('langtan') || mode !== 'play' || F || P.act || !lugnt() || !KOJDJUR.every(a => S.friends.includes(a))) { langT = 0; return; } if ((langT += dt) < 6 || P.path || P.dir) return; langT = 0;
  for (const a of KOJDJUR) if (!out(a)) call(a); P.stop(); S.tips.push('langtan'); sfx.chirp();
  card('kotte', M.kojan.kotteKikar, () => card('flinga', M.kojan.langtarHem, () => { newQuest('koja'); save(); }));
}
// Korgen vid trädets fot: en gåva om dagen, varannan dag kåda från Kotte och varannan en silverfjäder från Flinga. När den är full väntar de
const KGP = (([x, z]) => ({ x, z, y: heightAt(x, z) }))(W.vidKojan(...Kj.KORG)); Ko.gk.g.position.y = KGP.y - KO.y; let korgVisad = '', korgSol = 0, korgHej = 0;
const korgen = () => S.korg ||= [];
const KORGTID = 480; // i staden står dygnet stilla, så där räknas sekunder i stället: ungefär ett dygn i gläntan
const iKorgen = () => { const l = korgen(); if (l.length < Kj.KORGMAX) l.push(l.length ? 1 - l.at(-1) : S.gava % 2 ? 0 : 1); };
function korgFyll(dt) {
  if (!flyttat()) return; S.gava ??= S.day; if (S.gava > S.day) S.gava = S.day; while (S.gava < S.day) { S.gava++; iKorgen(); }
  if (iStad() && mode === 'play' && (S.korgT = (S.korgT || 0) + dt) > KORGTID) { S.korgT = 0; iKorgen(); }
}
function korgStep(dt, nara) {
  const on = +flyttat(); korgFyll(dt); const k = on ? korgen().join('') : ''; if (k !== korgVisad) { korgVisad = k; Ko.gk.visa(on ? S.korg : []); }
  if (on !== korgSol) { korgSol = on; if (!on) W.removeSolid(KGP.x, KGP.z); else { W.addCircle(KGP.x, KGP.z, .36); for (const m of [Tuss, Kotte, Flinga]) if (m && !m.task && !m.hemma && dist(m, KGP) < 1) m.stall(W.ledig(m.x, m.z) || KOJAT); } }
  const d = dist(P, KGP); if (d > 20) korgHej = 0; if (!on || !nara || korgHej || d > 8 || !S.korg.length || tired || !lugnt()) return; korgHej = 1;
  for (const a of KOJDJUR) if (!out(a)) { DJUR[a].lat(); break; } const full = S.korg.length >= Kj.KORGMAX; if (S.tips.includes('korg') && !full) return; S.tips.includes('korg') || S.tips.push('korg');
  say(full ? M.kojan.korgenFull : M.kojan.korgen); save();
}
function korgTap() {
  const [x, z] = W.vidKojan(Kj.KORG[0] + .1, Kj.KORG[1] + .85); if (!P.go(x, z, .4, () => {
    P.seMot(KGP); if (!korgen().length) return say(M.kojan.korgenTom); if (!room('kada')) { fullT = T; sfx.no(); return say(M.kojan.ryggsackenFull); }
    P.do('pick', .7, 1, null, () => { const n = [0, 0]; while (S.korg.length && used() + n[0] + n[1] < cap()) n[S.korg.pop()]++; if (!n[0] && !n[1]) return; S.tips.includes('fjader') || S.tips.push('fjader'); n.forEach((q, i) => q && gain(['kada', 'fjader'][i], q, V(KGP.x, KGP.y + .2, KGP.z))); hearts(P.pos); for (const a of KOJDJUR) if (!out(a)) { const b = boPlats(a); hearts(V(b.x, b.y, b.z)); }
      say(M.kojan.tackForGavor([n[0] && M.antal('kada', n[0]), n[1] && M.antal('fjader', n[1])].filter(Boolean), S.korg.length)); save(); }); })) sfx.no();
}
function inflyttning() { // Kotte kilar upp för stammen och Flinga landar i boet
  S.gava = S.day; S.korg = []; const nara = !iStad() && dist(P, KO) < 20; for (const a of KOJDJUR) { if (!S.friends.includes(a)) continue; if (!nara) { const m = DJUR[a].m(); if (m) { m.task = m.kl = null; m.leave = 0; m.m.r.visible = false; } away(a, true); continue; } if (!out(a)) call(a); const m = DJUR[a].m(); m.task = null; if (dist(m, P) > 9) m.stall(spot(P, 1.6)); }
  if (nara) { setTimeout(() => flyttat() && !iStad() && out('kotte') && gaHem('kotte'), 1100); setTimeout(() => flyttat() && !iStad() && out('flinga') && gaHem('flinga'), 2000); visa(KO.x, KO.y + 2.6, KO.z, 7.5, -.12, .8); for (let i = 0; i < 5; i++) setTimeout(() => burst(KO.x + rand(-2, 2), KO.y + rand(3, 6), KO.z + rand(-1, 2), [0xffc86a, 0x7dffe4, 0xff8a6a][i % 3]), 1500 + i * 420); }
  setTimeout(() => flyttat() && card('kotte', M.kojan.inflyttade, () => { hearts(P.pos); setTimeout(() => flyttat() && !iStad() && mode === 'play' && say(M.kojan.vantarPaNagon), 1600); }), nara ? 8200 : 1500);
}
function kojaTap() { // tryck på björken eller kojan
  if (!S.tips.includes('langtan')) return say(M.kojan.bjorken); if (!flyttat()) return byggTap(KOJOR);
  P.go(...KOJAT, .5, () => { P.a = Math.PI * 1.25; const h = KOJDJUR.filter(a => !out(a)); P.do('pet', 1.1, 1); if (!h.length) return say(M.kojan.tom); DJUR[h[0]].lat(); for (const a of h) { const b = boPlats(a); hearts(V(b.x, b.y, b.z)); } say(h.length > 1 ? M.kojan.hejBada : M.kojan.hej(M.personer[h[0]])); });
}
const toggle = id => out(id) ? DJUR[id].hem() : DJUR[id].ropa(); // knappen i djurboken

// Mörkret tär på glimmern. Ljuskällor skyddar.
const LAMPS = [[-2.8, -3.2], [2.2, 3.6], [-7.6, 3], [8.6, -3]], near3 = (x, z, d) => Math.hypot(P.x - x, P.z - z) < d;
const vidMuren = () => { if (!gnag() || !iDalen()) return false; const [u, v] = stadUV(); return [...LYKTB, ...ALVL, ...has('tvatt') ? [ESTERL] : []].some(l => Math.hypot(l[0] - u, l[1] - v) < 5); };
const inLight = () => [...live.values()].some(i => i.type === 'svamp' && dist(i, P) < 3.5) || (iStad() ? ljusK() > .35 || vidMuren() || iSkogen() || Sv.blom > .5 || Sv.varm > .4 || Fl.ljus > .4 || vidStj()
  : has('stora') || has('brasa') && near3(...W.CAMP.fire, 8) || has('lyktor') && LAMPS.some(l => near3(...l, 5)) || has('dorr') && near3(HUSET[0], HUSET[1] + 2, 6) || near3(W.RINGEN.x, W.RINGEN.z, 7) || near3(KI.x, KI.z, 7) || S.posts.some(i => near3(POST[i].x, POST[i].z, 5.5)));
const titt = { x: 0, y: 0, z: 0, k: 0 }; let lightT = 0, safe = true;
const TIRED = .5; // fart när glimmern är slut, tills den nått 8 igen
// ---------- Lyspulvret: stoppar mörkret från att tära på glimmern, men fyller inte på den ----------
const LYS = 45, RECEPT = ['svamp', 'naver'], doser = () => (S.pase || 0) + (has('haxa') ? Math.min(...RECEPT.map(have)) : 0), harPulver = () => has('haxa') || S.pase != null, lysG = [0xfff0b0, 0x9dffe0, 0xffe08a].map(c => { const g = G.glow(c, .7, 0); scene.add(g); return g; }), lysB = G.glow(0xf4ffc8, 5, 0); scene.add(lysB); let lysK = 0; const morkt = () => nightK > .05;
function tandLys() {
  if (mode !== 'play' || !harPulver()) return; if (Sv.k > .3) return pulverBlink(); if (!morkt() && !S.lys) return say(M.pulver.ljustNog); if (S.lys > 10) return say(M.pulver.lyserRedan(Math.ceil(S.lys)));
  if (!doser()) { sfx.no(); return say(!has('haxa') ? M.pulver.slut : M.pulver.behovs(RECEPT.filter(k => !have(k)).map(k => M.antal(k, 1)))); }
  if (S.pase) S.pase--; else for (const k of RECEPT) (S.bag[k] ? S.bag : S.store)[k]--; S.lys = LYS; stro = .75; sfx.lys(); for (let i = 0; i < 34; i++) fxA.emit(P.x + rand(-.2, .2), P.pos.y + 1.9, P.z + rand(-.2, .2), rand(-1.6, 1.6), rand(.6, 2.6), rand(-1.6, 1.6), rand(.9, 1.7), .17, i % 3 ? 0xfff0a8 : 0x8dffe6, 1, -1.6); hud(); save();
}
function lysStep(dt) {
  if (S.lys > 0) { const f = S.lys; S.lys = Math.max(0, S.lys - dt); if (f > 8 && S.lys <= 8 && nightK > .05) say(M.pulver.falnar); if (!S.lys) { sfx.flap(); hud(); if (nightK > .05 && !safe) say(doser() ? M.pulver.falnatTand : !has('haxa') ? M.pulver.falnat : M.pulver.falnatSamla); } }
}
function lysBild(dt, t) { // tre ljus som svävar runt pojken
  stro = Math.max(0, stro - dt); const on = S.lys > 0 && mode === 'play'; lysK += ((on ? S.lys < 8 ? .62 + .3 * Math.sin(t * 7) * Math.sin(t * 2.3) : 1 : 0) - lysK) * Math.min(1, dt * 5); if (Sv.blink > 0) { const f = Sv.blink = Math.max(0, Sv.blink - dt); lysK = f > .62 ? 1 : f > .48 ? .12 : f > .3 ? .7 : lysK; } const v = lysK > .01; lysB.visible = v; lysG.forEach((g, i) => { g.visible = v; if (!v) return; const a = t * 1.3 + i * 2.094; g.position.set(P.x + Math.sin(a) * .75, P.pos.y + 1.75 + Math.sin(t * 1.9 + i * 2) * .22, P.z + Math.cos(a) * .75); g.material.opacity = .95 * lysK; if (Math.random() < dt * 5) fxA.emit(g.position.x, g.position.y, g.position.z, rand(-.1, .1), -.35, rand(-.1, .1), 1.1, .08, i === 1 ? 0x9dffe0 : 0xffeaa0, .9 * lysK); });
  if (v) { lysB.position.set(P.x, P.pos.y + 1.1, P.z); lysB.material.opacity = lysK * (.05 + nightK * .1); }
}
// ---------- Häxan Murkla ----------
let bubT = 0, pratN = 0, gumT = 0, stoN = 0, stoT = 0;
function haxan() {
  near2(KI, 1.9, () => { P.seMot(HX); if (has('haxa')) return say(tur(M.murkla.prat, pratN++)); sfx.magic();
    card('murkla', M.murkla.mote(S.pase != null), () => { finish(goal('haxa')); card('pulver', M.murkla.recept(LYS), () => say(doser() ? M.murkla.pasen : M.murkla.pasenTom)); }); });
}
function gumman() { if (!has('haxa') && S.gumDag !== S.day) { S.gumDag = S.day; gumT = 7; } } // högst en gång om dagen, efter att Flinga varit uppe
// Tunneln till staden: bäcken rinner ut ur den. Det är för farligt att gå in, och Murkla håller ett öga på den
const BV = W.STREAMS.find(q => Math.hypot(q.p[0][0] - KI.x, q.p[0][1] - KI.z) < 12), tun = G.tunnel(), TU = (() => { // valvet står över källan
  const [x, z] = BV.p[0], r = Math.PI / 4 + .45, k = .92, o = tun.g; o.position.set(x + Math.sin(r) * .25, BV.y[0] - .3, z + Math.cos(r) * .25); o.rotation.y = r; o.scale.setScalar(k); o.updateMatrixWorld(true); scene.add(o);
  const p = (a, b) => { const q = o.localToWorld(V(a, 0, b)); return [q.x, q.z]; }; for (const a of [-2.3, -1.2, 0, 1.2, 2.3]) W.addCircle(...p(a, -.3), .8); for (const a of [-1.8, 0, 1.8]) W.addCircle(...p(a, -2), 1.15); W.addCircle(...p(2.35, 1.05), .15);
  const [mx, mz] = p(0, .5), f = [[-1.4, 2.1], [-1.2, 2.5], [-1.7, 2.3], [-.8, 2.8], [0, 3]].map(q => p(...q)).find(q => !W.blocked(...q)) || p(0, 3); return { x: mx, z: mz, fx: f[0], fz: f[1] };
})();
function stopp() { stoT = 1; P.stop(); P.seMot(HX); visa(lerp(TU.x, HX.x, .6), HX.y + 1, lerp(TU.z, HX.z, .6), 2.6, 0, .6); sfx.pick(); has('haxa') ? say(has('hem') && stoN % 2 === 0 ? (stoN++, M.murkla.medBat) : tur(M.murkla.stopp, stoN++)) : say(stoN++ % 2 ? M.murkla.bort : M.murkla.ropar); }
function vidTunnel() { if (!P.go(TU.fx, TU.fz, .6, stopp)) sfx.no(); }
function tunnelStep(dt, t) {
  const d = Math.hypot(P.x - TU.x, P.z - TU.z); tun.g.visible = d < 62; if (!tun.g.visible) return; const f = .85 + .15 * Math.sin(t * 9) * Math.sin(t * 3.7); tun.q.material.opacity = .75 * f; tun.p.material.opacity = .3 * f; tun.sv.forEach((q, i) => { q.material.opacity = .26 + .1 * Math.sin(t * 1.4 + i * 2); }); if (d > 5) stoT = 0; else if (!stoT && (d < 1.9 || Math.hypot(P.x - TU.fx, P.z - TU.fz) < .8) && lugnt()) stopp();
}
function haxStep(dt, t) {
  tunnelStep(dt, t);
  if (gumT > 0 && mode === 'play' && (gumT -= dt) <= 0) { if (!$('say').hidden || !$('card').hidden || !$('sheet').hidden) gumT = 1; else if (!has('haxa')) { sfx.caw(); say(tur(M.flinga.gumman, (S.gumN = (S.gumN || 0) + 1) - 1)); } }
  const d = dist(KI, P), v = d < 62; hax.r.visible = kit.g.visible = v; if (!v) return; const w = t * 1.7, H = hax, k = smooth(9, 5, d);
  H.slev.position.set(Math.sin(w) * .05, .95 + Math.sin(w * 2) * .01, .57 + Math.cos(w) * .03); H.slev.rotation.set(-.5 - Math.cos(w) * .12, 0, Math.sin(w) * .2); for (const [a, q] of [[H.aL, 1], [H.aR, -1]]) { a.rotation.set((q > 0 ? -1.3 : -1.05) - Math.cos(w) * .08, 0, q * -.42 + Math.sin(w) * .1); a.f.rotation.x = -.3 + Math.cos(w) * .1; }
  H.body.rotation.set(.07 + Math.cos(w) * .02, Math.sin(w) * .05, Math.sin(w) * .025); let a = Math.atan2(P.x - HX.x, P.z - HX.z) - HA; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1); H.head.rotation.set(lerp(.3, .04, k), lerp(Math.sin(t * .4) * .2, a, k), Math.sin(t * .7) * .04); const bl = t % 4.1 < .13; H.lids.visible = bl; H.eyes.visible = !bl;
  kit.bub.forEach((b, i) => { const u = (t * (.7 + i * .13) + i * .37) % 1, n = Math.floor(t * (.7 + i * .13) + i * .37) * 2.4 + i, q = .1 + (i * .37 % .2); b.position.set(Math.cos(n) * q, .87 + u * .02, Math.sin(n) * q); b.scale.setScalar(u < .85 ? .015 + u * .06 : .001); }); G.fladdra(kit.fl, t, .34, .5); kit.gl.material.opacity = (.12 + nightK * .2) * (.9 + .1 * Math.sin(t * 3)); kit.el.material.opacity = .18 + nightK * .35;
  if (Math.random() < dt * 7) fxA.emit(KI.x + rand(-.25, .25), KI.y + 1, KI.z + rand(-.25, .25), rand(-.1, .2), rand(.5, 1), rand(-.1, .1), 2.4, .16, Math.random() < .3 ? 0xd8ffb0 : 0x6dffa0, .8, .1); if (Math.random() < dt * 5) fxN.emit(KI.x, KI.y + 1.1, KI.z, .22, .85, .1, 4.5, 1, 0x86c79a, .2, .02, .1); if (d < 11 && (bubT -= dt) < 0) { bubT = rand(.25, .9); sfx.blubb(); }
}
// glimmer per sekund där pojken står. Dagsljus ger ingenting, utom lite när den är slut så att man kommer på benen
function takt(dark) {
  if (Sv.varm > .4 || Av.nara > .4 || has('stjarnor') && vidKallan()) return 6; // vid Alvas lykta och vid källan
  if (has('stjarnor') && Sv.k > .01) return .5; // när källan lyser är skogen inte svart längre
  if (Sv.k > .3) return hjL > .4 && vidSkimmer() ? 8 : safe ? .5 : -9 * Sv.k; // i den svarta skogen
  if (near3(W.RINGEN.x, W.RINGEN.z, 7)) return 9; // Stenringen
  if (iStad() ? vidKorg() : has('brasa') && near3(...W.CAMP.fire, 4)) return 1; // vid en eld
  if (iStad() && safe) return tired && iSkogen() ? 2 : .25; // ljuset på gatan och svamparna i skogen
  if (!dark) return tired ? .35 : 0;
  return S.lys > 0 || vidSkimmer() ? 0 : -nightK * (safe ? .1 : .6);
}
function glimmer(dt) {
  if ((lightT -= dt) < 0) { lightT = .3; safe = inLight(); }
  lysStep(dt); const dark = morkt();
  S.glim = clamp(S.glim + dt * takt(dark), 0, 100); if (!tired && S.glim <= 0) { tired = true; sfx.no(); if (Sv.k > .3) say(M.glimmer.serInget); else say(M.glimmer.slut(iStad() ? vilaHur() : M.glimmer.rad.ljus)); } else if (tired && S.glim >= 8) { tired = false; if (Sv.k < .3) say(M.glimmer.krafterna); } P.v += ((tired ? 4.3 * TIRED : snabbStig() ? 5.3 : 4.3) - P.v) * Math.min(1, dt * 3); const skydd = S.lys > 0 || vidSkimmer(), drain = dark && !safe && !skydd && S.glim > 0; $('lys').classList.toggle('nu', drain && doser() > 0 && Sv.k < .3); $('orb').classList.toggle('drain', drain); $('vig').style.boxShadow = dark && !safe && !skydd ? `inset 0 0 ${120 * nightK}px ${60 * nightK * (1 - S.glim / 100)}px #050a12` : '';
  if (drain && Sv.k < .05) { tip('morker'); if (S.glim < 20 && S.warn !== S.day) { S.warn = S.day; sfx.no(); say(M.glimmer.nastanSlut); } }
}

// ================= Handlingar =================
const near2 = (it, r, cb) => { if (!P.go(it.x, it.z, r, () => { P.seMot(it); cb?.(); })) say(M.hud.ingenVag); };
const poor = (n, vad) => { if (S.glim >= n) return false; sfx.no(); say(M.glimmer.kravs(n, vad, iStad() ? (vilaNu(), vilaHur()) : has('brasa') ? M.glimmer.rad.brasa : M.glimmer.rad.hangmatta)); return true; };
// Glimmer rinner från klotet till den som jobbar (eller tillbaka när man får glimmer), och talet stiger där det används
function glimFx(n, at) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, o = $('orb'), b = o.getBoundingClientRect(), O = [b.x + b.width / 2, b.y + b.height / 2], [px, py] = project(at.x, (at.pos?.y ?? heightAt(at.x, at.z)) + .7, at.z), C = [clamp(px, 50, innerWidth - 50), clamp(py, 120, innerHeight - 200)], [A, B] = n < 0 ? [O, C] : [C, O];
  if (!calm) for (let i = 0; i < 9; i++) { const e = document.createElement('div'), k = rand(-70, 70), mx = (A[0] + B[0]) / 2 + k, my = (A[1] + B[1]) / 2 - Math.abs(k) * .6, q = rand(.6, 1.25); e.className = 'gnista'; $('hud').append(e); const f = []; for (let j = 0; j <= 8; j++) { const t = j / 8, u = 1 - t; f.push({ transform: `translate(${u * u * A[0] + 2 * u * t * mx + t * t * B[0]}px,${u * u * A[1] + 2 * u * t * my + t * t * B[1]}px) scale(${q * (1 - t * .45)})`, opacity: j === 0 || j === 8 ? 0 : 1 }); } e.animate(f, { duration: 620, delay: i * 45, easing: 'ease-in-out', fill: 'backwards' }).onfinish = () => e.remove(); }
  const e = document.createElement('div'); e.className = 'glim'; e.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 1c1.300 6.500 4.500 9.700 11 11-6.500 1.300-9.700 4.500-11 11-1.300-6.500-4.500-9.700-11-11 6.500-1.300 9.700-4.500 11-11z" fill="#8dffe6" stroke="#0a3a3a"/><path d="M12 7c.6 3 2 4.400 5 5-3 .6-4.400 2-5 5-.6-3-2-4.400-5-5 3-.6 4.400-2 5-5z" fill="#fff"/></svg>${n < 0 ? '−' : '+'}${Math.abs(n)}`; $('hud').append(e);
  const p = (y, s) => `translate(${C[0]}px,${C[1] - 46 - y}px) translate(-50%,-50%) scale(${s})`; e.animate([{ transform: p(0, .4), opacity: 0 }, { transform: p(6, 1.25), opacity: 1, offset: .14 }, { transform: p(10, 1), opacity: 1, offset: .26 }, { transform: p(24, 1), opacity: 1, offset: .75 }, { transform: p(40, .9), opacity: 0 }], { duration: 1700, delay: calm || n > 0 ? 0 : 420, fill: 'backwards' }).onfinish = () => e.remove();
  o.classList.remove('puls'); o.offsetWidth; o.classList.add('puls');
}
function pay(n, at = P) { S.glim = Math.max(1, S.glim - n); glimFx(-n, at); tip('kraft'); hud(); }
let weakT = -99; function weak(now) { // tom på glimmer: ingen orkar plocka, hugga eller gräva
  if (!tired) return false; if (now || T - weakT > 7) { weakT = T; sfx.no(); say(M.glimmer.orkarInte(iStad() ? vilaHur() : M.glimmer.rad.ljus)); } return true;
}
const grab = l => { if (tired) { near2(l.o.position, 1.6); return weak(true); } near2(l.o.position, .7, () => { if (!loot.includes(l) || weak()) return; if (!room(l.type)) return full(); scene.remove(l.o); loot.splice(loot.indexOf(l), 1); borta(l.src); gain(l.type); P.do('pick', .4, 1); }); };
function pickNear() { let b = null, m = 3.5; for (const l of loot) { const d = dist(l.o.position, P); if (d < m) { m = d; b = () => grab(l); } } for (const it of live.values()) { const d = dist(it, P); if (d < m) { m = d; b = () => act(it); } } if (!P.act) b ? b() : sfx.no(); }
function act(it) {
  if (tired) { near2(it, it.kind === 'tree' ? 3 : 1.6); return weak(true); }
  if (it.ner === 1) return; if (it.tak && !it.ner) return near2(it, 1.4, () => live.has(it.id) && !it.ner && sendTak(it)); if (it.kl && !it.ner) return near2(it, 1.9, () => live.has(it.id) && !it.ner && sendSq(it));
  if (it.sim) return skickaSim(it);
  if (it.grav) { near2(it, 1.8); Tuss.seek(it); return say(M.fynd.underLeran); }
  if (it.kind === 'fynd') return near2(it, .9, () => live.has(it.id) && P.do('pick', .6, 1, null, () => { if (live.has(it.id)) { remove(it); hittat(it); } }));
  if (it.kind === 'pick') near2(it, .7, () => live.has(it.id) && !weak() && (room(it.type) ? (remove(it), gain(it.type), P.do('pick', .4, 1)) : full()));
  if (it.kind === 'log') { if (!has('yxa')) { near2(it, 1.5); return say(M.fynd.stammen); } near2(it, 1.45, () => { if (weak()) return; if (!room('timmer', 2)) return full('timmer'); if (poor(COST.timmer, M.kostar.timmer)) return; if (live.has(it.id)) P.do('chop', 2.1, 3, () => { sfx.chop(); shake = .12; for (let i = 0; i < 9; i++) fxN.emit(it.x, it.y + .45, it.z, rand(-2, 2), rand(1, 3), rand(-2, 2), .7, .13, 0xd9b27c, 1, -8); }, () => { pay(COST.timmer); remove(it); gain('timmer', 2); }); }); }
  if (it.kind === 'birch') near2(it, 1.05, () => { if (weak()) return; if (!room('naver')) return full(); if (poor(COST.naver, M.kostar.naver)) return; if (live.has(it.id)) P.do('pick', 1, 2, () => sfx.dig(), () => { pay(COST.naver); remove(it); gain('naver'); }); });
  if (it.kind === 'dig') { near2(it, 1.8); Tuss.seek(it); say(M.fynd.jorden); }
  if (it.kind === 'tree') near2(it, 3, () => friend('kotte') ? (it === BO || live.has(it.id)) && sendSq(it) : highUp());
}
const nextGoal = not => { const l = GOALS.filter(q => !has(q.id) && known(q) && har(q) && q.id !== not); return (l.find(q => open(q) && !q.opt) || l.find(open) || l[0] || {}).id || null; };
// valt uppdrag och det man höll på med innan, båda syns uppe till vänster
const track = id => { if (id === S.track) return; S.prev = S.track; S.track = id; }, other = () => S.prev && S.prev !== S.track && !has(S.prev) && known(goal(S.prev)) && har(goal(S.prev)) ? S.prev : S.track === 'van' || goal(S.track)?.opt ? nextGoal(S.track) : S.van && !has('van') && !iStad() ? 'van' : null, after = () => { S.track = other() || nextGoal(); S.prev = null; };
// nya uppdrag som just blivit kända
function nya() { const l = GOALS.filter(g => !has(g.id) && known(g) && !S.kand.includes(g.id)).map(g => g.id); if (l.length) { S.kand.push(...l); S.ny = 1; } fynd(); return l; }
function fynd() { for (const it of W.items) if (it.kind === 'fynd') { const q = goal(it.q), v = known(q) && !S.gone.includes(it.id) && (!q.ute || q.ute()); if (v && !live.has(it.id)) spawn(it); else if (!v && live.has(it.id)) { live.delete(it.id); scene.remove(it.o); } } }
// Fri text över spelet, utan ruta: när allt är samlat och när ett uppdrag är klart
// en skylt mitt på skärmen går före namnet på en ny plats. Namnet väntar tills skylten är borta, så att de inte hamnar på varandra
let platsT, platsVid = 0;
function skylt(e) { document.querySelector('.fri')?.remove(); $('hud').append(e); const d = $('disc'); if (!d.hidden) { d.hidden = true; if (T - platsVid < 1.5) platsnamn(d.dataset.plats); } }
function platsnamn(pl, lugn = 2) { // lugn räknar halvsekunder utan skylt
  clearTimeout(platsT); if (placeN !== pl) return; lugn = document.querySelector('.fri,.quest') ? 0 : lugn + 1; if (lugn < 3) { platsT = setTimeout(platsnamn, 500, pl, lugn); return; }
  const e = $('disc'); e.textContent = M.platser[e.dataset.plats = pl]; e.hidden = false; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; platsVid = T; platsT = setTimeout(() => e.hidden = true, 3600);
}
function fri([liten, stor, txt = ''], typ = '') {
  $('say').hidden = true; const e = document.createElement('div'); e.className = 'fri ' + typ; e.setAttribute('role', 'status'); e.innerHTML = `<span>${liten}</span><b>${stor}</b>${txt ? `<p>${txt}</p>` : ''}`; skylt(e);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, ms = 2600 + txt.length * 45, a = 260 / ms, b = 1 - 500 / ms;
  e.animate([{ opacity: 0, transform: calm ? 'none' : 'scale(.8)' }, { opacity: 1, transform: calm ? 'none' : 'scale(1.04)', offset: a }, { opacity: 1, transform: 'none', offset: a * 1.7 }, { opacity: 1, transform: 'none', offset: b }, { opacity: 0, transform: calm ? 'none' : 'translateY(-16px)' }], { duration: ms, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove();
}
function klarText(g, txt = '') { // ett kort eller en skylt om nytt uppdrag går före, då sägs det viktiga i vanliga rutan
  setTimeout(() => { if (!has(g.id)) return; if (!$('card').hidden || mode !== 'play' || document.querySelector('.quest')) { if (txt) say(['', txt]); return; } fri([g.opt ? M.hud.sidoklart : M.hud.klart, g.name, txt], 'klar'); }, 350);
}
function newQuest(id = 'van', valj = true) { // skylten visas mitt på skärmen och flyger sedan upp till valt uppdrag
  if (has(id)) return; if (id === 'van') S.van = 1; nya(); if (!known(goal(id))) return; S.ny = 1; if (valj) track(id); const g = $('ginfo'), e = document.createElement('div'); sfx.magic(); hud(); save();
  const q = goal(id); e.className = 'quest' + (q.sil ? ' sil' : ''); e.innerHTML = `<img src="${icons[q.ik]}" alt=""><div><span>${q.opt ? M.hud.nyttSido : M.hud.nytt}</span><b>${q.name}</b></div>`; skylt(e); const a = e.getBoundingClientRect(), b = (valj ? g : $('bag')).getBoundingClientRect(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (valj) g.animate([{ opacity: 0 }, { opacity: 0, offset: .82, transform: 'none' }, { opacity: 1, offset: .88, transform: calm ? 'none' : 'scale(1.09)' }, { opacity: 1, transform: 'none' }], { duration: 3100, easing: 'ease-out' });
  const to = calm ? 'none' : `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${valj ? .55 : .2})`; e.animate([{ opacity: 0, transform: calm ? 'none' : 'translateY(26px) scale(.8)' }, { opacity: 1, transform: 'none', offset: .13 }, { opacity: 1, transform: 'none', offset: .72, easing: 'cubic-bezier(.5,0,.3,1)' }, { opacity: 0, transform: to }], { duration: 2750, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove();
}
function highUp() { if (!has('brasa')) return say(M.ruinen.glimmar); if (!S.van) newQuest(); say(M.ruinen.forHogt); }

// ---------- Ruinen och huset ----------
const allaHogar = () => ruin.hog.map((_, i) => i);
function lyft(i) { // lyft på bråten, i valfri ordning. Under den tredje högen ligger ritningen.
  if (has('ruin')) return; if (!has('brasa')) return P.go(TROSKEL[0], TROSKEL[1], .6, () => say(M.ruinen.iGarKvall)); track('ruin'); const H = ruin.hog, w = m => ({ x: ruin.g.position.x + m.b.x, z: ruin.g.position.z + m.b.z });
  if (i == null || S.lyft.includes(i)) i = allaHogar().filter(k => !S.lyft.includes(k)).sort((a, b) => dist(w(H[a]), P) - dist(w(H[b]), P))[0]; if (i == null) return finish(goal('ruin')); const p = w(H[i]); hud();
  P.go(p.x, p.z + 1, .35, () => { P.seMot(p); P.do('lyft', 1.7, 1, null, () => { if (S.lyft.includes(i) || has('ruin')) return; S.lyft.push(i); sfx.chop(); shake = .1; for (let k = 0; k < 14; k++) fxN.emit(p.x + rand(-.5, .5), P.pos.y + .2, p.z + rand(-.3, .3), rand(-1, 1), rand(.4, 1.3), rand(-.6, .9), 1.2, .55, 0xa8977a, .4); const n = S.lyft.length; hud(); save();
    if (n === 1) say(M.ruinen.baraSten); else if (n === 2) { sfx.paper(); say(M.ruinen.parmen); } else { sfx.paper(); finish(goal('ruin')); } }); });
}
function titta() { P.go(5.4, -2.7, .4, () => { P.seMot([HUSET[0], HUSET[1]]); if (has('blick')) return; if (!Tuss.task) Tuss.go(P.x + 1, P.z + .3, .3); visa(HUSET[0], P.pos.y + 1.6, HUSET[1] + 1, 4.5, .22, .55); P.do('titta', 2.2, 1, null, () => { say(M.ruinen.nagotSaknas); finish(goal('blick')); }); }); }

// ---------- Uppdragssaker: brev och boll ----------
function hittat(it) { S.sok = 0; flNolla(); S.sokSagt = 0;
  if (it.type === 'boll') { sfx.fan(); hearts(Tuss.pos); setTimeout(sfx.bark, 300); return card('boll', M.fynd.boll, () => {}, () => finish(goal('boll'))); }
  if (it.type === 'lina') { sfx.pick(); hud(); save(); if (alla('lina')) { S.sniff = null; hud(); sfx.snark(1); setTimeout(() => say(M.fynd.snarkning), 500); } else say(linor() < 2 ? M.fynd.lina : M.fynd.merLina); return; }
  if (it.q === 'vacka') {
    S.sniff = null; const t = it.type; t === 'klocka' ? sfx.klocka() : t === 'snacka' ? sfx.brus() : sfx.pick(); hud(); save();
    return card(t, M.fynd.vacksak(t, vsaker(), sakerTill('vacka').length));
  }
  if (it.type === 'ranna') { const sist = alla('ranna'); sfx.pick(); if (sist) S.sniff = null; hud(); save(); return say(sist ? M.fynd.tredjeStocken : it.grav ? M.fynd.stocken : it.kl ? M.fynd.braKnuffat : M.fynd.tackFlinga); }
  if (it.type === 'tyg') { sfx.paper(); hud(); save(); return card('tyg', M.fynd.ballongtyget); }
  if (it.type === 'strumpa') { const sist = alla('strumpa'); sfx.pick(); if (sist || baraSim()) S.sniff = null; hud(); save(); return say(sist ? M.fynd.strumporna : it.sim ? M.fynd.strumpaIsjon : M.fynd.strumpa(strumpor(), !!baraSim())); }
  if (it.type === 'torkfisk') { sfx.pick(); S.sniff = null; hud(); save(); return say(M.fynd.lappen); }
  if (it.type === 'planka') {
    const n = plankor(), q = FINNS.planka - n, sist = () => { if (q > 0) return; S.sniff = null; hud(); save(); setTimeout(() => has('stand') || say(M.fynd.sistaPlankan), 300); }; sfx.pick(); hud(); save();
    if (it.grav) return card('stjarnplanka', M.fynd.stjarnplankan, sist);
    return q < 1 ? sist() : say((n === 1 ? M.fynd.planka : it.kl ? M.fynd.plankaKotte : M.fynd.plankaTill)(q));
  }
  const n = lasta(); sfx.paper(); hud(); save(); card('brev', [...M.alva.sida(n + 1, M.alva.plan.length), M.alva.plan[n]], () => { if (n > 2) say(M.fynd.helaPlanen); }, () => { if (n > 2) finish(goal('brev')); });
}
const boll = G.mesh(G.itemGeo.boll); boll.visible = false; scene.add(boll); let kast = null, kel = 0;
function kasta() { // Tuss hämtar bollen och kommer tillbaka
  let t = null; for (let i = 0; i < 14 && !t; i++) { const a = P.a + (i ? rand(-1.6, 1.6) : 0), q = rand(5, 7), x = P.x + Math.sin(a) * q, z = P.z + Math.cos(a) * q; if (!W.blocked(x, z) && W.depthAt(x, z) < .1) t = V(x, heightAt(x, z), z); } if (!t) return false;
  P.stop(); P.seMot(t); P.do('kast', .7, 2, () => { if (kast) return; kast = { t: 0, a: handen(), b: t }; boll.visible = true; sfx.flap(); const T = Tuss.task = { it: { id: -1, kind: 'boll', x: t.x, z: t.z }, ph: 'boll', t: 0 }; Tuss.go(t.x, t.z, .5, () => { if (Tuss.task !== T) return; kast.mun = 1; sfx.woof(); Tuss.go(P.x, P.z, 1.3, () => { if (Tuss.task === T) slutKast(); }); }); }); return true;
}
function slutKast() { kast = null; boll.visible = false; if (Tuss.task?.ph === 'boll') Tuss.task = null; Tuss.stop(); sfx.bark(); hearts(Tuss.pos); }
function bollStep(dt) {
  if (!kast) return; const T = Tuss.task; if (T?.ph !== 'boll') { kast = null; boll.visible = false; return; } kast.t += dt; if (kast.t > 12) return slutKast(); if (kast.mun && !Tuss.path && dist(Tuss, P) > 1.6) Tuss.go(P.x, P.z, 1.3, slutKast);
  if (kast.mun) { D.head.updateWorldMatrix(true, false); D.head.localToWorld(boll.position.set(0, -.12, .23)); boll.scale.setScalar(.75); return; } boll.scale.setScalar(1); const u = Math.min(1, kast.t / 1.3), k = u < .6 ? u / .6 : u < .85 ? (u - .6) / .25 : (u - .85) / .15, h = u < .6 ? 1.6 : u < .85 ? .5 : .15; boll.position.lerpVectors(kast.a, kast.b, Math.min(1, u * 1.25) * (1.25 - .25 * u) / 1.25 * 1); boll.position.y = lerp(kast.a.y, kast.b.y, Math.min(1, u / .6)) + 4 * k * (1 - k) * h; boll.rotation.x += dt * 9 * (1 - u);
}

// ---------- Stolparna längs stigarna ----------
function slack(vilka) { S.posts = S.posts.filter(i => !vilka(i)); for (const i of [...lampor.keys()]) if (vilka(i)) lampa(i, false); }
function tandNasta(l) { const i = l.filter(k => !S.posts.includes(k)).sort((a, b) => dist(POST[a], P) - dist(POST[b], P))[0]; if (i != null) tand(i); }
const svav = POST.map(() => null); // ett gyllene sken, som prickarna på kartan, visar vilken stolpe som är på tur
function villStep(t) {
  const on = mode === 'play' && !iStad(), kor = S.fag === 1 && !has('fagel'), nu = goalNu('stigar') && S.track === 'stigar' ? nastaPost(stigNu()) : null;
  POST.forEach((p, i) => {
    const v = on && !S.posts.includes(i) && dist(p, P) < 30 && (kor && NARA.includes(i) || i === nu); let o = svav[i]; if (!v) { if (o) o.visible = false; return; }
    if (!o) { o = svav[i] = G.glow(0xffc84a, 1.5, .7); o.ute = G.glow(0xffc84a, 3.6, .3); o.add(o.ute); scene.add(o); }
    o.visible = true; o.position.set(p.x, p.y + 1.45 * p.s + Math.abs(Math.sin(t * 2.2 + i)) * .22, p.z); o.material.opacity = .6 + .3 * Math.sin(t * 4); if (Math.random() < .05) fxA.emit(p.x + rand(-.2, .2), p.y + rand(1, 1.7), p.z + rand(-.2, .2), 0, .4, 0, 1.2, .14, 0xffd76a, 1);
  });
  if (on && goalNu('stigar') && !S.tips.includes('bar') && lugnt() && !Flinga?.task) { const i = POST.findIndex((p, i) => !S.posts.includes(i) && dist(p, P) < 6); if (i >= 0) { S.tips.push('bar'); say(M.flinga.kanBara); } }
}
// Flinga tar ljus från närmaste lykta som brinner, bär det till nästa och väntar tills pojken är med
const kallan = i => [...S.posts.map(k => POST[k]), ...(has('lyktor') ? LAMPS.map(([x, z]) => ({ x, z })) : []), { x: 0, z: 0 }].sort((a, b) => dist(a, POST[i]) - dist(b, POST[i]))[0];
function skickaLjus() {
  const k = stigNu(), i = nastaPost(k); if (i == null || !Flinga) return; const p = POST[i], ge = () => { if (mode !== 'play' || Flinga.task) return Flinga.task?.ph === 'stig' ? null : say(M.flinga.luften); skickaFlinga({ ph: 'stig', k, i, s: 'hamta', q: kallan(i) }); P.seMot(p); P.do('peka', 1.2, 1); sfx.whistle(); sfx.flap(); say(M.flinga.hamtarLjus); hud(); };
  if (dist(p, P) < 9) { P.stop(); return ge(); } say(M.flinga.garTill(stigNamn(k))); if (!P.go(p.x, p.z, 4, ge)) sfx.no();
}
function stigStep(m, T, dt) {
  T.t += dt; m.luft = 1; const p = POST[T.i], bar = () => { for (let n = 0; n < 2; n++) fxA.emit(m.x + rand(-.12, .12), m.pos.y + m.alt - .12, m.z + rand(-.12, .12), rand(-.2, .2), -.35, rand(-.2, .2), .9, .26, 0x8dffe6, 1); };
  if (mode !== 'play' || iStad() || S.posts.includes(T.i) && T.s !== 'vanta' || dist(P, T.s === 'vanta' ? T.q : p) > 42) { m.task = null; return hud(); }
  if (T.s === 'hamta') { if (flyg(m, T.q.x, T.q.z, 1.7, 11, dt) < .6 && T.t > .5) { T.s = 'bar'; T.t = 0; sfx.magic(); burst(T.q.x, heightAt(T.q.x, T.q.z) + 1.4, T.q.z, 0x7dffe4); } }
  else if (T.s === 'bar') { bar(); if (flyg(m, p.x, p.z, 1.6, 7.5, dt) < .4 || T.t > 9) lysUpp(m, T); }
  else { const n = POST[T.n]; flyg(m, T.q.x + Math.sin(T.t * 1.6) * .8, T.q.z + Math.cos(T.t * 1.6) * .8, 2.3, 4, dt); bar(); if (T.t > .5 && dist(P, n) < 6.5) { T.i = T.n; T.s = 'bar'; T.t = 0; sfx.flap(); } else if (T.t > 9 && !T.ropat) { T.ropat = 1; sfx.caw(); say(M.flinga.vantar); } }
}
function lysUpp(m, T) {
  const i = T.i, p = POST[i], k = T.k; if (!S.posts.includes(i)) S.posts.push(i); lampa(i); sfx.magic(); burst(p.x, p.y + 1.2, p.z, 0x7dffe4); lightT = 0; S.stig = k; const n = nastaPost(k);
  if (n != null) { Object.assign(T, { s: 'vanta', t: 0, q: p, n, ropat: 0 }); hud(); return save(); }
  m.task = null; S.stig = null; sfx.fan(); stolpar(k).forEach((q, j) => setTimeout(() => burst(POST[q].x, POST[q].y + 1.3, POST[q].z, [0x7dffe4, 0xffc86a][j % 2]), j * 160));
  if (stigNu() < 0 && !has('stigar')) { finish(goal('stigar')); card('stolpe', M.flinga.allaStigar); }
  else { if (S.track === 'stigar') S.track = nextGoal('stigar'); fri(M.flinga.stigenLyser(stigNamn(k)), 'klar'); } hud(); save();
}
function tand(i) { // korpens tre stolpar tänds med svamp, resten med Flingas hjälp
  const p = POST[i]; if (S.posts.includes(i)) return near2(p, 1.2);
  if (friend('flinga')) { S.stig = stigAv(i); if (S.track !== 'stigar') track('stigar'); hud(); return Flinga?.task?.ph === 'stig' ? null : skickaLjus(); }
  if (S.fag !== 1 || !NARA.includes(i)) return near2(p, 1.2, () => say(M.korpen.stolpen));
  near2(p, 1.1, () => { if (S.posts.includes(i)) return; if (!S.bag.svamp) { sfx.no(); S.sniff = 'svamp'; scent = null; hud(); return say(M.korpen.tomStolpe); }
    P.do('pick', .8, 1, null, () => { if (S.posts.includes(i) || !S.bag.svamp) return; S.bag.svamp--; S.posts.push(i); lampa(i); sfx.magic(); burst(p.x, p.y + 1.2, p.z, 0x7dffe4); const n = NARA.length - slackt(); S.sniff = slackt() && !S.bag.svamp ? 'svamp' : null; scent = null;
      say(n > 2 ? M.korpen.allaLyser : M.korpen.stolpe(n, S.bag.svamp)); hud(); save(); }); });
}

// ---------- Flinga, silverkorpen ----------
const BO = { id: 'bo', kind: 'tree', x: W.BO.x, z: W.BO.z, y: heightAt(W.BO.x, W.BO.z), s: 1.06, a: 0 }, boVantar = () => known(goal('fagel')) && !has('fagel') && !S.fag;
let Flinga = null, vild = null; // vild: korpen innan ni är vänner
const mkFl = (x, z) => { if (Flinga) scene.remove(Flinga.m.r); const q = G.raven(); scene.add(q.r); const m = new Mover(x, z, 7); Object.assign(m, { m: q, fly: 1, alt: 0, luft: 0, f: 0, pop: 1, lugn: 0, vx: 0, vz: 0 }); return m; };
function trad() { // var korpen är innan vänskapen: osynlig, i trädet eller borta
  const v = S.fag === 1 && !has('fagel'); if (v && !vild) { vild = mkFlVild(); } else if (!v && vild) { scene.remove(vild.m.r); vild = null; }
}
function mkFlVild() { const f = Flinga; Flinga = null; const m = mkFl(BO.x + .3, BO.z + .3); Flinga = f; m.pos.y = BO.y; m.alt = 5; m.a = Math.PI / 4; return m; }
function korpHittad() { S.fag = 1; trad(); vild.pop = 0; sfx.caw(); burst(BO.x, BO.y + 5, BO.z, 0xdcecff); visa(BO.x, BO.y + 3.5, BO.z, 5, .35, .6); say(M.korpen.hittad); if (slackt() && !S.bag.svamp) { S.sniff = 'svamp'; scent = null; } hud(); save(); }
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
const pinnar = [...['rock', 'menhir', 'post', 'bush'].flatMap(k => W.props[k].map((o, i) => ({ x: o.x, z: o.z, k, i }))), { x: CHEST[0], z: CHEST[1], k: 'kista' }, { x: STUBBEN[0], z: STUBBEN[1], k: 'stubbe' }, ...[-1.3, 1.3].map(a => ({ x: HUSP.x + a, z: HUSP.z, k: 'hus' }))], strale = new THREE.Raycaster();
const stadPinne = (u, v, h, fin, tove) => { const [x, z] = W.till(u, v); pinnar.push({ x, z, k: 'stad', h, fin, tove }); };
for (const [u, v, h] of [...W.BRATE.filter(b => b[2] !== 's' && !b[4]).map(b => [b[0], b[1], b[2] === 't' ? .8 * b[3] : b[3]]), [W.BRUNN[0], W.BRUNN[1], 2.86], [W.VAGN[0] + .8, W.VAGN[1] + .5, 1.05], ...[-24, -13, -6, 3, 11, 16].map(u => [u, 7.35, .85])]) stadPinne(u, v, h);
const topp = p => { if (p.k === 'stad') return { h: p.h, x: p.x, z: p.z }; // högsta punkten på just den saken, inte på trädet som hänger över
  const l = [], add = o => { if (o.visible) { if (o.isMesh && o.material.blending !== THREE.AdditiveBlending) l.push(o); o.children.forEach(add); } }, y = Math.max(heightAt(p.x, p.z), W.waterAt(p.x, p.z));
  if (W.props[p.k]) natur.traverse(o => { if (o.isMesh && o.geometry === G.geo[p.k]) l.push(o); }); if (lampor.has(p.i) && p.k === 'post') add(lampor.get(p.i)); if (p.k === 'kista') add(chest.g); if (p.k === 'stubbe') add(stump); if (p.k === 'hus') add(cab.g); if (p.k === 'log') add(live.get(p.i).o);
  let b = null; const e = p.k === 'post' ? .05 : p.k === 'bush' || p.k === 'rock' ? .14 : .02; strale.far = 6; for (const [u, v] of [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e], [e, e], [-e, e], [e, -e], [-e, -e]]) { strale.set(V(p.x + u, y + 6, p.z + v), V(0, -1, 0)); const h = strale.intersectObjects(l, false)[0]; if (h && (!b || h.point.y - y > b.h)) b = { h: h.point.y - y, x: p.x + u, z: p.z + v }; } return b;
};
// lyktstolpar och stånd är hennes favoriter: fin: 1 väljs före allt annat och får vara lite längre bort
for (const [u, v, h] of [...W.LYKTOR.map(l => [...l, 3.9]), ...W.SLACKTA.map(l => [...l, 2.93]), ...[...W.STAND.map(s => s[1]), W.TOVE[0]].flatMap(u => [-.95, .95].map(k => [u + k, -3.75, 2.29]))]) stadPinne(u, v, h, 1, u < W.TOVE[0] + 1 && v < -3 && h < 2.5);
for (const p of [[-57.3, -17.9, 2.2, 1], [-47.6, 7.1, .8], [-62.4, -2.8, .95]]) stadPinne(...p);
for (const p of pinnar) if (p.k === 'post') p.fin = 1;
const ledigPinne = p => p.tove ? has('stand') : p.k === 'log' ? live.has(p.i) : p.k === 'post' ? !kanTanda() || S.posts.includes(p.i) : p.k === 'stubbe' ? !axeProp.visible : p.k !== 'hus' || has('vaggar');
function sittplats() { // synlig i bild, inte bakom kartan och inte framför pojken
  const [bx, by] = project(P.x, P.pos.y + .8, P.z);
  const l = [...pinnar, ...[...live.values()].filter(i => i.kind === 'log').map(i => ({ x: i.x, z: i.z, k: 'log', i: i.id }))].filter(p => { const d = dist(p, P); if (d > (p.fin ? 7 : 5.5) || d < .8 || dist(p, Tuss) < .7 || !ledigPinne(p)) return false; const [X, Y] = project(p.x, heightAt(p.x, p.z) + (p.fin && p.h || 1), p.z); return X > 40 && X < innerWidth - 40 && Y > (p.fin ? 45 : 100) && Y < innerHeight - (p.fin ? 110 : 140) && !(p.fin && (X > innerWidth - 135 && Y < 190 || Math.abs(X - bx) < 55 && Math.abs(Y - by) < 95)); });
  for (const p of l.map(p => [dist(p, P) + (p.k === 'bush' ? 3 : 0) - (p.fin ? 9 : 0) + rand(0, p.fin ? 3 : 1.5), p]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1])) { const b = topp(p); if (!b) continue; b.h -= p.k === 'bush' ? .1 : .02; if (b.h > .2 && b.h < 5) return { ...p, ...b }; } return null;
}
const eldspar = m => fxA.emit(m.x + rand(-.1, .1), m.pos.y + m.alt - .1, m.z + rand(-.1, .1), rand(-.3, .3), -.5, rand(-.3, .3), .9, .3, 0xffb84a, 1); // gnistorna efter Flinga när hon bär eld
function flingaStep(dt, t) {
  bo.gl.visible = !has('fagel') && known(goal('flojel')); bo.gl.material.opacity = (boVantar() ? .55 : .3) + .25 * Math.sin(t * 2.1); if (boVantar() && dist(P, BO) < 30 && Math.random() < dt * 4) fxA.emit(BO.x + rand(-.8, .8), BO.y + rand(4.8, 6), BO.z + rand(-.8, .8), 0, -.35, 0, 1.6, .15, 0xdcecff, 1);
  if (vild) { const m = vild; if (!m.glid) { m.turn(P.x, P.z, dt, 2); if (mode === 'play' && !P.act && dist(P, BO) < 10 && NARA.every(i => S.posts.includes(i))) { m.glid = .01; m.luft = 1; m.mal = spot(P, 1.5); sfx.caw(); P.stop(); } else if (dist(P, BO) < 14 && !NARA.every(i => S.posts.includes(i))) { m.rop = (m.rop || 0) - dt; if (m.rop < 0) { m.rop = 9; sfx.caw(); } } } else { m.glid += dt; const d = flyg(m, m.mal.x, m.mal.z, m.glid < .7 ? 5.4 : 0, 4.5, dt); if ((d < .4 && m.alt < .12) || m.glid > 7) return vanFlinga(m); } m.home = 1; flAnim(m, dt, t); return; }
  const m = Flinga; if (!m || !(out('flinga') || m.leave)) return; const d = dist(m, P), T = m.task; m.home = 1;
  if (m.leave) { m.leave += dt; flyg(m, m.x + Math.sin(m.ut) * 9, m.z + Math.cos(m.ut) * 9, 9, 7, dt); if (m.leave > 3) vanish(m); }
  else if (T?.ph === 'spana') { T.t += dt; m.luft = 1; const a = T.t * 1.7 + T.a, R = Math.min(5, T.t * 3); flyg(m, P.x + Math.sin(a) * R, P.z + Math.cos(a) * R, T.t < 4.6 ? 5.5 : 1.8, 9, dt); if (T.t > 2.6 && !T.n) { T.n = 1; spanat(); } if (T.t > 5.4) m.task = null; }
  else if (T?.ph === 'tak') { // landar på taket, pickar och puttar ner saken
    T.t += dt; const h = T.it.upp[1] - .05, d2 = Math.hypot(T.x - m.x, T.z - m.z); if (!T.n) { m.luft = 1; flyg(m, T.x, T.z + .05, d2 > 1.5 ? h + 1.4 : h, 7, dt); if (T.t > 7 || d2 < .4 && Math.abs(m.alt - h) < .25) T.n = .01; }
    else { T.n += dt; m.luft = 0; m.vx = m.vz = 0; const k = Math.min(1, dt * 7); m.pos.x += (T.x - .3 - m.x) * k; m.pos.z += (T.z - m.z) * k; m.alt += (h - m.alt) * k; m.turn(T.x + .3, T.z + .3, dt, 6); if (T.n > 1 && !T.p) { T.p = 1; sfx.caw(); if (live.has(T.it.id)) { T.it.ner = 1; T.it.fall = 0; } tak = null; hud(); } if (T.n > 1.8) { m.task = null; m.luft = 1; m.mal = null; sfx.flap(); } }
  }
  else if (T?.ph === 'langt') { // ut ur bild, letar långt bort, kommer tillbaka och berättar
    T.t += dt; m.luft = 1; const ut = T.t < 3.4, a = P.a - 2; if (ut) flyg(m, P.x + Math.sin(T.a) * 34, P.z + Math.cos(T.a) * 34, 6.5, 11, dt); else flyg(m, P.x + Math.sin(a) * 1.7, P.z + Math.cos(a) * 1.7, d > 8 ? 5 : 2, 12, dt);
    if (!ut && (d < 5 || T.t > 9)) { m.task = null; hittatLangt(T); }
  }
  else if (T?.ph === 'hem') { T.t += dt; const b = boPlats('flinga'), h = b.y - heightAt(b.x, b.z), d2 = Math.hypot(b.x - m.x, b.z - m.z); m.luft = 1; flyg(m, b.x, b.z, d2 > 1.2 ? h + 1.3 : h, 6, dt); if (d2 < .35 && Math.abs(m.alt - h) < .2 || T.t > 7) { m.task = null; m.luft = 0; away('flinga', true); sfx.caw(); hud(); save(); return; } }
  else if (T?.ph === 'axel') axelStep(m, T, dt);
  else if (T?.ph === 'stig') stigStep(m, T, dt);
  else if (T?.ph === 'glod') { // från Stora lyktan till ballongens brännare
    T.t += dt; m.luft = 1; const [x, z] = BTORN; if (T.t < 2.2) flyg(m, W.TORN.x + Math.sin(T.t * 2.4) * .7, W.TORN.z + Math.cos(T.t * 2.4) * .7, 6.6, 9, dt); else { flyg(m, x, z, lerp(6.6, 3, smooth(2.2, 3.8, T.t)), 6, dt); eldspar(m); }
    if (T.t > 2.2 && !T.g) { T.g = 1; sfx.fire(); burst(W.TORN.x, torn.g.position.y + 6, W.TORN.z, 0xffc86a); } if (T.t > 4.4) { m.task = null; ballongTand(); }
  }
  else if (T?.ph === 'eld') { T.t += dt; m.luft = 1; const u = clamp(T.t / 4), a = T.a + u * 7.5, R = lerp(3.2, .5, smooth(.55, 1, u)); flyg(m, W.TORN.x + Math.sin(a) * R, W.TORN.z + Math.cos(a) * R, lerp(1.2, 8.6, smooth(0, .8, u)), 9, dt); for (let i = 0; i < 2; i++) eldspar(m); if (T.t > 4.5) { m.task = null; tornTand(); } }
  else {
    if (d < 6 && !m.luft && restless('flinga', m, dt)) return; if (d > 28) { const a = rand(0, 6.28); m.pos.x = P.x + Math.sin(a) * 11; m.pos.z = P.z + Math.cos(a) * 11; m.alt = 5; m.luft = 1; }
    if (!m.luft) { m.vx = m.vz = 0; if (m.sitt && dist(m, m.sitt) > .5) m.sitt = null; const q = m.sitt, y = heightAt(m.x, m.z), v = W.waterAt(m.x, m.z); if (q) { const k = Math.min(1, dt * 8); m.pos.x += (q.x - m.x) * k; m.pos.z += (q.z - m.z) * k; m.alt += (q.h - m.alt) * k; } else m.alt = Math.max(0, m.alt - dt * 2); m.pos.y += ((q ? Math.max(y, v) : y) - m.pos.y) * Math.min(1, dt * 12); if (d < 7) m.turn(P.x, P.z, dt, 2);
      let upp = q ? d > (q.fin ? 8 : 6.5) || !ledigPinne(q) || (P.act?.type === 'chop' && d < 2) : d > 3.6 || v > y; if (!q && !upp && P.sp < .5 && (m.sok = (m.sok || 0) + dt) > 2.5) { m.sok = 0; upp = !!sittplats(); }
      if (upp) { m.sitt = null; m.luft = 1; m.mal = null; sfx.flap(); } }
    else { m.lugn = P.sp < .5 ? m.lugn + dt : 0; if (m.lugn > 1) { m.mal ||= sittplats() || [2, 1.7, 2.4].map(r => spot({ x: P.x, z: P.z, a: P.a + rand(-2.6, -.6) }, r)).find(q => q.x !== P.x && W.depthAt(q.x, q.z) < .05 && dist(q, Tuss) > .8 && !(iStad() && Math.hypot(q.x - W.till(...W.KORG)[0], q.z - W.till(...W.KORG)[1]) < 1.6)) || null; if (m.mal) { const h = m.mal.h || 0; if (dist(m.mal, P) > (m.mal.fin ? 7.8 : h ? 6.3 : 5)) m.mal = null; else if (flyg(m, m.mal.x, m.mal.z, dist(m, m.mal) < (h ? .7 : 1.2) ? h : h + (h ? .7 : 1.6), 5, dt) < .3 && Math.abs(m.alt - h) < .1) { m.luft = 0; m.sitt = h ? m.mal : null; m.mal = null; m.lugn = 0; } } } else m.mal = null; if (!m.mal && m.luft) { const a = P.a - 2; flyg(m, P.x + Math.sin(a) * 1.7 + Math.sin(t * .7) * .5, P.z + Math.cos(a) * 1.7 + Math.cos(t * .9) * .5, 2.1 + Math.sin(t * 1.3) * .2, d > 7 ? 9 : 6.5, dt); } }
  }
  flAnim(m, dt, t);
}
function vanFlinga(m) { Flinga = m; vild = null; m.luft = 0; m.alt = 0; m.glid = 0; S.friends.push('flinga'); away('flinga', false); P.still = 0; S.fag = 2; if (S.track === 'fagel') after(); nya(); S.glim = Math.min(100, S.glim + 20); sfx.fan(); burst(m.x, m.pos.y, m.z, 0xdcecff); hud();
  card('flinga', M.korpen.nyVan, () => newQuest('stora')); save(); }
let marken = [], markT = 0; // det Flinga sett, visas på kartorna
function sendTak(it) { // Flinga flyger upp på ett tak och puttar ner det som ligger där
  if (mode !== 'play' || Flinga?.task?.ph === 'tak') return; if (!friend('flinga')) return say(it.type === 'ranna' ? M.flinga.paDammen : M.flinga.paTaket); if (weak(true) || poor(COST.flinga, M.kostar.flyga)) return; pay(COST.flinga);
  const [x, z] = W.till(it.upp[0], it.upp[2]); skickaFlinga({ ph: 'tak', it, n: 0, x, z }); P.stop(); P.seMot([x, z]); P.do('peka', 1.7, 1); sfx.whistle(); sfx.flap(); if (it.type === 'tyg') visa(x, it.upp[1] - 1.6, z, 4.6, -.1, .8); say(it.type === 'tyg' ? M.flinga.takfonstret : it.type === 'ranna' ? M.flinga.gungar : M.flinga.latt);
}
function sendFl() {
  if (mode !== 'play') return; if (!friend('flinga')) return say(['', M.djur.flinga.okand]); if (!out('flinga')) { call('flinga'); if (!tak) return; } if (tak && !Flinga.task) return sendTak(tak); if (Flinga.task) return say(M.flinga.luften); if (weak(true) || poor(COST.flinga, M.kostar.spana)) return; pay(COST.flinga, Flinga); skickaFlinga({ ph: 'spana', a: rand(0, 6) }); sfx.caw(); sfx.flap();
}
function spanat() { gumman(); reveal(P.x, P.z, 46); const k = behov(); marken = k && k !== 'ekorre' ? [...live.values()].filter(i => i.type === k && nabar(i) && dist(i, P) < 60).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, 6) : k ? wild.filter(w => dist(w, P) < 60) : []; markT = 150; sfx.caw(); say(marken.length ? M.flinga.ser(nm(k), marken.length) : k ? M.flinga.serInte(nm(k)) : M.flinga.serLangt); }
// Har inget hittats på 30 sekunder tröttnar Flinga på att vänta och letar själv, längre bort för varje gång
const FLTID = 30, FLR = [75, 110, 320]; let flT = 0, flN = 0, flK = null; const flNolla = () => { flT = 0; flN = 0; };
function flingaLetar(dt) {
  const k = behov(); if (k !== flK) { flK = k; flNolla(); marken = []; } if (!k || flN >= FLR.length && !marken.length || !Flinga || !friend('flinga') || !out('flinga') || Flinga.leave || Flinga.task || scent || Tuss.task || tired || P.act || P.still > 12 || !$('sheet').hidden || !$('card').hidden || synMark().length) return;
  if ((flT += dt) < FLTID) return; flT = 0; const R = FLR[Math.min(flN++, FLR.length - 1)], l = allaAv(k).filter(i => dist(i, P) < R).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, 6), n = l[0];
  skickaFlinga({ ph: 'langt', a: n ? Math.atan2(n.x - P.x, n.z - P.z) : rand(0, 6.28), k, l }); sfx.caw(); sfx.flap(); say(M.flinga.trottnar);
}
function hittatLangt(T) { gumman();
  if (T.k !== behov()) return; const l = T.l.filter(i => wild.includes(i) || live.has(i.id)); sfx.caw(); if (!l.length) return say(M.flinga.sagInte(nm(T.k)));
  marken = l; markT = 150; for (const i of l) reveal(i.x, i.z, 12); const m = Math.round(dist(l[0], P) / 10) * 10; say(M.flinga.hittade(nm(T.k), m)); save();
}
function eld() { if (Flinga?.task?.ph === 'eld') return; skickaFlinga({ ph: 'eld', a: P.a + 3.1 }); sfx.caw(); sfx.fire(); say(M.lyktan.tarElden); visa(W.TORN.x, torn.g.position.y + 4.5, W.TORN.z, 10, .75, .8); }
function tornTand() { const g = goal('stora'); if (has('stora') || missing(g).length) return; const { x, z } = W.TORN, y = torn.g.position.y; finish(g); shake = .35; sfx.fan(); for (let i = 0; i < 6; i++) setTimeout(() => burst(x + rand(-2, 2), y + rand(4, 7), z + rand(-2, 2), [0xffc86a, 0x7dffe4, 0xdcecff][i % 3]), i * 330); reveal(x, z, 75);
  setTimeout(() => card('stora', M.lyktan.lyser, medd), 5200); }
function medd() { if (S.tips.includes('medd') && has('packa')) return; S.tips.includes('medd') || S.tips.push('medd'); sfx.magic(); card('karta', M.alva.brev, () => newQuest('packa')); save(); }
// När en del av kapitel ett är klar: alla samlas vid brasan i skymningen, sedan får man stanna kvar i gläntan
const DELAR = { 1: ['packa', 'slut'], 2: ['visa', 'slut2'], 3: ['alvahem', 'slut3'] }; // delarna av kapitel ett: uppdraget som avslutar dem, och att man har sett skylten
function kapitelslut(n = 1) {
  const [sista, kn] = DELAR[n]; if (!has(sista) || mode !== 'play' || iStad()) return; S.tips.includes(kn) || S.tips.push(kn); ['skap', 'srub', 'stxt'].forEach((i, k) => $(i).textContent = M.kapitelslut[n][k]); $('ga').hidden = n > 1; if (n > 1) paLogg = 1; sheet(); $('big').hidden || openMap(false); const f = $('fade'); f.classList.add('on'); P.stop(); mode = 'rest'; setTimeout(() => {
    if (S.t > 5 && S.t < 20.4) S.t = 20.4; const s = SITS[1], stall = (m, u, n) => { m.task = null; m.stall([s.x + s.u[0] * u + s.n[0] * n, s.z + s.u[1] * u + s.n[1] * n]); m.a = s.a; };
    P.act = null; stall(P, 0, 0); satt = s; sitsY = fire.g.position.y - .27; sattK = 1; Tuss.lek = null; stall(Tuss, n > 2 ? 1.25 : -1.15, .3); Tuss.idle = 5; for (const d of KOJDJUR) if (S.friends.includes(d)) { away(d, false); const m = DJUR[d].m() || n > 2 && DJUR[d].ny(s.x, s.z); if (!m) continue; m.leave = 0; m.m.r.visible = true; paMarken(m); stall(m, d !== 'kotte' ? -1.5 : n > 2 ? -.55 : .95, d !== 'kotte' ? -.75 : n > 2 ? .75 : -.15); } if (n > 2 && Flinga && S.friends.includes('flinga')) Flinga.task = { ph: 'axel', t: 0, n: .01 };
    S.glim = 100; tired = false; S.lys = 0; P.still = 0; look.copy(P.pos); kino.k = 1; if (n > 2) { const k = innerHeight < 480 ? 1 : 0; visa(.1 + k * .1, P.pos.y + 1.1 + k * .3, 1 + k * .45, 1e9, -.3, 1, kino.vn = 2.6); } else visa(P.x + .7, P.pos.y + 1.5, P.z, 1e9, -.32, 1); $('say').hidden = true; document.querySelector('.fri')?.remove();
    document.body.classList.add('slutet'); $('slut').hidden = false; mode = 'play'; f.classList.remove('on'); sfx.fan(); hud(); save(); setTimeout(() => $(n > 1 ? 'stanna' : 'ga').focus({ preventScroll: true }), 900);
  }, 1300);
}
$('ga').onclick = () => { $('slut').hidden = true; document.body.classList.remove('slutet'); kino.t = 0; res(true); };
$('stanna').onclick = () => { $('slut').hidden = true; document.body.classList.remove('slutet'); kino.t = 0; P.still = 0; if (!has('resa')) { track('resa'); hud(); } say(has('alvahem') ? M.stjarnkallan.vidBrasan : has('visa') ? M.lyktan.vilkenResa : M.lyktan.iMorgon); save(); };

// ---------- Resan över bergen och staden ----------
let T2 = null; const stadsbo = id => T2.folk.find(f => f.id === id);
const stadSyn = () => T2?.lag(has('lampa') ? 2 : has('stand') ? 1 : 0);
const hjBla = () => { const h = G.hjort(), m = new Map(); h.r.traverse(o => { if (!o.isMesh || o === h.eyes) return; let g = m.get(o.geometry); if (!g) { m.set(o.geometry, g = o.geometry.clone()); const c = g.attributes.color, k = new THREE.Color(), a = new THREE.Color(0x0c3aa8), b = new THREE.Color(0x5cb4f4); if (c) { for (let i = 0; i < c.count; i++) { k.fromBufferAttribute(c, i); const l = Math.sqrt(k.r * .3 + k.g * .6 + k.b * .1); k.copy(a).lerp(b, smooth(.2, 1.05, l)); c.setXYZ(i, k.r, k.g, k.b); } } } o.geometry = g; }); return h; };
const hjBild = (h = G.hjort()) => { const g = new THREE.Group(), q = h.hals; h.lids.visible = false; h.body.remove(q); q.position.set(0, 0, 0); q.rotation.x = -.1; h.head.rotation.x = .2; g.add(q); return g; }, klovBild = () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x7fdcff, side: THREE.DoubleSide }); for (const [x, y] of [[-.13, -.17], [.13, .17]]) { const q = new THREE.Mesh(T2.skog.spar[0].geometry, m); q.position.set(x, y, 0); q.rotation.x = Math.PI / 2; g.add(q); } return g; };
const sittKatt = () => { const c = G.cat(); c.body.position.set(0, .175, -.02); c.body.rotation.x = -.72; c.head.rotation.set(.6, .1, 0); c.legs.forEach((l, i) => { if (i > 1) { l.rotation.x = -1.35; l.position.y = .06; } }); c.tail.rotation.set(.5, .5, 0); return c.r; };
function ansikte(id, hatt) { // huvudet till bilden bredvid det någon säger. Toves pappa sover tills han har fått på sig hatten
  const f = id === 'alva' ? St.byggAlva(1) : St.folk(St.FOLK[id]), g = new THREE.Group(), h = f.head, sover = id === 'pappa' && !hatt; f.lids.visible = sover; f.eyes.visible = !sover;
  if (hatt) { const w = hatt.clone(); w.position.set(0, .272, -.03); w.scale.setScalar(1.13); w.rotation.x = -.1; h.add(w); }
  h.position.set(0, 0, 0); h.scale.setScalar(1.2); h.rotation.x = -.3; g.add(h); return g;
}
function byggStad() {
  if (T2) return; T2 = St.stad(); scene.add(T2.g); for (const [u, v, r] of HINDER) W.addCircle(...W.till(u, v), r);
  makeIcons(() => [...[...PRATARE, 'tove', 'pappa', 'pim', 'ester', 'alva'].map(k => [k, ansikte(k), 1.22, .35]), ['pappav', ansikte('pappa', T2.eka.hatt), 1.22, .35],
    ['lampa', St.alvasLampa(), 1.15, .3], ['bavre', G.beaver().r, 1.25, .5], ['pinne0', pinBild(), 1.42, .42], ['pinne1', pinBild(1), 1.42, .42], ['luva', G.mesh(G.itemGeo.luva), 1.1, .3], ['hjort', hjBild(), 1.25, .5], ['skimmer', hjBild(hjBla()), 1.5, .5], ['tuggad', G.mesh(T2.skog.bit.geometry, T2.skog.bit.material), 1.1, 0], ['klov', klovBild(), 1.15, 0], ['garn', G.mesh(G.verktyg.build(G.nystan()), G.M.prop), 1, .3], ['sill', sittKatt(), 1.3, .45]]);
  makeIcons(() => { const j = G.boy(), h = hjBla(); j.lids.visible = h.lids.visible = false; const d = G.dog(); d.lids.visible = false; return [['alvlykta', lyktBild(), 1.12, .25], ['flotte', (() => { const f = flotte(); f.remove(f.q); return f; })(), 1.3, .7], ['rit4', pinBild(), 1.25, .2], ['rit1', j.r, 1.25, .25], ['rit2', d.r, 1.25, .8], ['rit3', h.r, 1.2, -.75]]; }); teckning([[icons.rit3, 130, 78, 236, 0], [icons.rit1, 62, 118, 200, 0], [icons.rit2, 24, 196, 130, 0], [icons.rit4, 222, 222, 104, 0]]).then(b => { icons.teckning = b; });
  luvBild(); for (const a of ANIMALS) if (a.ort) djurBild(a.id); stadSyn();
}
const stadUV = () => W.fran(P.x, P.z), vidKorg = () => { const [u, v] = stadUV(); return Math.hypot(u - W.KORG[0], v - W.KORG[1]) < 3.6; };
// hur ljust det är där pojken står: 1 på marknadsgatan, 0 i gränden, på gården och i det mörka hörnet
// nere i kanalen är det mörkt, men lyktorna längs muren lyser ner på sina ställen
const VIDMUR = W.LYKTOR.filter(l => l[1] > 0).map(l => l[0]);
function ljusK() {
  const [u, v] = stadUV(), g = smooth(-8.5, -4.2, v) * (has('lampa') ? 1 : smooth(-21, -16.5, u)); if (v < 6.8) return g;
  return lerp(g, .8 * smooth(13, 10, v) * Math.max(...[...VIDMUR, ...has('lampa') ? [-20.5] : []].map(l => smooth(4.6, 1.8, Math.abs(u - l)))), smooth(6.8, 9, v));
}
let skogK = 0; const skogC = new THREE.Color(); let stadK = 1; const sL = { x: 400, z: 0 };
function stadsljus() { // evig skymning: varm på gatan, blå och matt utanför
  const k = stadK; mixC(sun.color, 0x8fa6e0, 0xffa678, k); sun.intensity = lerp(1.9, 1.7, k); mixC(hemi.color, 0x5a74a4, 0x8f82ac, k); mixC(hemi.groundColor, 0x30384a, 0x5a4034, k); hemi.intensity = lerp(2.5, 2.3, k); mixC(fog.color, 0x1c2438, 0x3a2f48, k);
  if (skogK > .001) { const c = (o, h) => o.lerp(skogC.setHex(h), skogK); c(sun.color, 0x8ab8ff); c(hemi.color, 0x4f86b4); c(hemi.groundColor, 0x24504c); c(fog.color, 0x12283a); sun.intensity = lerp(sun.intensity, 1.75, skogK); hemi.intensity = lerp(hemi.intensity, 2.3, skogK); }
  if (Sv.k > .001) { const c = (o, h) => o.lerp(skogC.setHex(h), Sv.k), l = Sv.l; c(sun.color, 0x7fb0ff); c(hemi.color, 0x4a78b0); c(hemi.groundColor, 0x1c3038); { const w = Math.max(Sv.varm, Av.nara) * .8; if (w > .01) { hemi.color.lerp(skogC.setHex(0xb07c48), w); hemi.groundColor.lerp(skogC.setHex(0x4a3420), w); } } c(fog.color, 0x020407); sun.intensity = lerp(sun.intensity, .02 + .5 * l, Sv.k); hemi.intensity = lerp(hemi.intensity, .07 + .75 * l, Sv.k); } // i den svarta skogen lyser bara det man har med sig
  sd.set(.62, .62, .48).normalize(); riktaSol(); nightK = .92; setNight(.3); G.U.uRim.value.copy(hemi.color).multiplyScalar(.75);
}
let murK = 0; const murBild = t => { const [x, z] = W.till(1.9, -16.9); visa(x, .7, z, t, -.16, .85); };
function stadsLampa(dt, fl) { // den närmaste lyktan får kasta riktigt ljus
  const [u, v] = stadUV(); let b = null, m = 1e9; for (const [a, c, h, s, f] of [...W.LYKTOR.map(l => [l[0], l[1] * .8, 3.6, 1]), ...has('lampa') ? [[W.TOVE[0], -1.8, 2.9, .95]] : [], ...stjN().map(i => [...W.STJ[i].vid, .9, .75]), [...W.KORG, 3.1, .9], ...gnag() ? [...LYKTB.map(l => [l[0] - .6, l[1], 4.6, 1]), [ALVL[0][0] - .7, ALVL[0][1] + .1, 4.4, .95], [-56.3, -64.9, 5, .5]] : [], ...v < -64 ? skogsLyktor() : []]) { const d = Math.hypot(a - u, c - v) - (s > 1 ? 1.5 : 0); if (d < m) { m = d; b = [a, c, h, s, f]; } }
  const [x, z] = W.till(b[0], b[1]), byt = Math.hypot(x - sL.x, z - sL.z) > .3; sL.i = clamp((sL.i ?? 0) + (byt ? -dt * 5 : dt * 2.5)); if (byt && sL.i <= 0) { sL.x = x; sL.z = z; sL.y = b[2]; sL.s = b[3]; sL.f = b[4]; } fireL.color.setHex(sL.f || 0xff9c4c); fireL.position.set(sL.x, sL.y || 3.6, sL.z); fireL.distance = 15; fireL.intensity = 24 * sL.i * (sL.s || 1) * fl;
  if (Sv.k > .01) { const k = smooth(.15, .6, Sv.k); if (k <= 0) fireL.intensity *= 1 - Sv.k / .15; else { fireL.color.setHex(Sv.blom > .3 ? 0x7cc8ff : 0xa8bce0); fireL.position.set(P.x + .35, P.pos.y + 2.3, P.z + .35); fireL.distance = 5.5 + 5 * Sv.blom; fireL.intensity = k * (1.6 + 7 * S.glim / 100 + 9 * Sv.blom); } }
  if (lysK > .01 && !safe) { fireL.color.setHex(0xffe9b0); fireL.position.set(P.x + .5, 4.6, P.z + .5); fireL.distance = 21; fireL.intensity = 40 * lysK; }
  if (Hm && hjL > .01 && lysK < .01) { fireL.color.setHex(0x6ab8ff); fireL.position.set(Hm.x, heightAt(Hm.x, Hm.z) + lerp(2.7, 3.3, Sv.k), Hm.z); fireL.distance = 19; fireL.intensity = lerp(24, 13, Sv.k) * hjL * (.95 + .05 * Math.sin(T * 2.2)); }
  if (Fl.lampa > .01 && T2) { const w = Fl.lampa; if (w < .35) fireL.intensity *= 1 - w / .35; else { const p = Fl.bog || !Pm?.task?.flott ? null : W.fran(Pm.x, Pm.z), f = T2.svart.F.position, [x, z] = W.till(p ? p[0] : f.x, (p ? p[1] : f.z) + .5); fireL.color.setHex(0xd8e6ff); fireL.position.set(x, W.KARR.y + 2.8, z); fireL.distance = 11; fireL.intensity = 11 * (w - .35) / .65; } } // flotten och Pinne syns på tjärnen
  if (Sv.varm > .01 && T2) { const w = Sv.varm, [a, y, b] = T2.svart.lager.l; if (w < .4) fireL.intensity *= 1 - w / .4; else { const [x, z] = W.till(a + .1, b + .5); fireL.color.setHex(0xffa552); fireL.position.set(x, y + .5, z); fireL.distance = 15; fireL.intensity = 30 * (w - .4) / .6 * fl; } } // vid Alvas lykta tar det varma ljuset över
  if (Av.nara > .01) { const w = Av.nara; if (w < .4) fireL.intensity *= 1 - w / .4; else { const p = Av.f.lykta.getWorldPosition(tmp); fireL.color.setHex(0xffa552); fireL.position.set(p.x + .3, p.y + 1.1, p.z + .3); fireL.distance = 14; fireL.intensity = 20 * (w - .4) / .6 * fl; } } // Alva med lyktan i handen
  if (Kl.ljus > .01) { const w = Kl.ljus, [x, z] = W.till(W.KALLA.u, W.KALLA.v + 1); if (w < .3) fireL.intensity *= 1 - w / .3; else { fireL.color.setHex(0xa4f2e0); fireL.position.set(x, W.KALLA.y + 2.9, z); fireL.distance = 24; fireL.intensity = 40 * (w - .3) / .7 * (.96 + .04 * Math.sin(T * 1.3)); } } // källan när den är vaken
  { const h = W.HAL[2], [u, v] = stadUV(), on = Sm?.task?.hal === 2 || !halUt(2) && Math.hypot(h.in[0] - u, h.in[1] - v) < 9; murK = clamp(murK + (on ? dt : -dt) * 1.4); if (murK > .01 && lysK < .01) { const [x, z] = W.till(h.in[0] + .2, h.in[1] + .9); fireL.color.setHex(0x7dffe0); fireL.position.set(x, 1.7, z); fireL.distance = 6; fireL.intensity = 17 * murK * (.92 + .08 * Math.sin(T * 2.6)); } } // pulvret bakom muren lyser upp hela plätten
}
const skog = () => [natur, grass, ...marker]; let varT = null, fioT = 0, fioN = 0, snT = 0, spT = 0;
const LAT = [0, 2, 4, 5, 7, 7, 5, 4, 2, 4, 5, 2, 0, null, 7, null, 9, 9, 7, 5, 4, 5, 7, 4, 2, 4, 2, -1, 0, null, null, null];
let klT = 0; function vackLjud(dt) { // klockan plingar i lyktstolpen, och snäckan glittrar på taket
  if (mode !== 'play' || !S.vack || has('vacka')) return; for (const i of live.values()) if (i.upp && !i.ner) { const p = i.o.position; if (i.type === 'klocka') { i.o.rotation.z = Math.sin(T * 2.1) * .16; if (dist(i, P) < 15 && (klT -= dt) < 0) { klT = 3.6; sfx.klocka(.35 * smooth(15, 3, dist(i, P))); note(p.clone(), V(p.x, p.y + 1.1, p.z), .3); } } else if (Math.random() < dt * 5) fxA.emit(p.x + rand(-.3, .3), p.y + rand(0, .5), p.z + rand(-.3, .3), 0, .3, 0, 1.2, .16, 0xffd8c0, 1); }
}
function stadStep(dt, t) {
  const s = iStad() && mode !== 'title'; { const m = F?.seg === 1 ? 2 : +s; if (varT !== m) { varT = m; for (const o of skog()) o.visible = !m; if (T2) T2.g.visible = m === 1; } } if (!s || !T2) { if (Sm) slappSill(); if (smyg) slutSmyg(); slappSkimmer(); Sv.k = Sv.scen = Sv.slut = Sv.varm = Sv.fynd = Sv.gar = Sv.pin = hall.pa = Kl.mote = Kl.vack = Kl.ater = Kl.ljus = 0; Kl.flyg = Kl.hj = null; flSlut(); ogon.forEach(q => q.visible = false); return; } sillStep(dt); paStep(dt); vackLjud(dt); dalStep(dt, t); if (has('vacka')) icons.pappa = icons.pappav;
  if (S.garn && !S.katt && !has('garn') && mode === 'play' && !tipsar) { const [a, b] = stadUV(); vidG = P.sp < .4 && Math.hypot(a - W.GANG[0], b - W.GANG[1]) < 3 && stilla() ? vidG + dt : 0; if (vidG > 2) { vidG = 0; tussTipsar(); } } T2.sill.duk.visible = has('garn');
  if (S.garn && !has('garn') && (S.gang || 0) < 2 && Math.random() < dt * 5) { const [x, z] = W.till(W.GANG[0] + rand(-.2, .2), W.GANG[1] - rand(0, .8)); fxA.emit(x, rand(.15, .7), z, 0, .15, 0, 1.4, .1, 0xff8a6a, .9); }
  if (mode === 'play' && has('fisk') && !S.garn && !Sm?.task) { const [a, b] = stadUV(); if (Math.hypot(a + 8, b + 1.5) < 5.5 && stilla()) enGang('ojda', M.staden.nystanet); }
  stadK += (ljusK() - stadK) * Math.min(1, dt * 1.8); const [u, v] = stadUV(); T2.tuss = W.fran(Tuss.pos.x, Tuss.pos.z); if (!(T2.ater > 0)) T2.matt = has('fisk'); if (T2.kel > 0 && !(T2.matt || T2.ater)) T2.kel = 0; if (T2.pim.lage === 3 && mode === 'play') S.glim = Math.min(100, S.glim + dt * 2); St.leva(T2, dt, t, u, v);
  if (mode === 'play' && has('stand') && T2.kund.some(f => f.s === 'tove' && f.framme) && u < -12 && u > -28 && stilla()) enGang('kund', M.staden.toveHarOppet);
  if (mode === 'play' && (T2.pim.lage === 2 || T2.pim.lage === 3) && (spT -= dt) < 0) { spT = 1; const d = Math.hypot(u - W.LEK[0], v - W.LEK[1]); if (d < 6) sfx.spinn(smooth(6, 1.5, d)); }
  const df = Math.hypot(u - W.FRANS[0], v - W.FRANS[1]); if (mode === 'play' && df < 20 && (fioT -= dt) < 0) { fioT = .24; const n = LAT[fioN++ % LAT.length]; if (n !== null) { sfx.fiol(392 * 2 ** (n / 12), smooth(20, 3, df)); if (fioN % 2) { const p = T2.fiol.getWorldPosition(V()); note(p, V(p.x + rand(-.5, .5), p.y + 1.5 + n * .04, p.z + rand(-.5, .5)), .35); } } }
  if (mode === 'play' && v > 4.4 && stilla() && enGang('kanal', tur(M.staden.torrKanal, 0))) anN = 1;
  const de = Math.hypot(u - W.EKA[0], v - W.EKA[1]); if (mode === 'play' && !has('vacka') && de < 13 && (snT -= dt) < 0) { snT = 3.4; sfx.snark(smooth(13, 2, de)); }
  const K = W.till(...W.KORG); if (Math.random() < dt * 10) fxA.emit(K[0] + rand(-.2, .2), 1.3, K[1] + rand(-.2, .2), rand(-.3, .3), rand(1, 2.2), rand(-.3, .3), 1.7, .07, 0xffa040, 1, .3);
  for (const r of T2.rok) if (Math.random() < dt * 2.2) { const [x, z] = W.till(r.x, r.z); if (Math.hypot(x - P.x, z - P.z) < 26) fxN.emit(x, r.y, z, .3, .8, .1, 4.5, 1.1, 0x9a94a4, .18, .02, .1); }
  if (Math.random() < dt * 6) fxA.emit(look.x + rand(-8, 8), rand(.5, 3.5), look.z + rand(-8, 8), rand(-.1, .3), rand(.05, .2), rand(-.2, .2), 4, .05, stadK > .5 ? 0xffc27a : 0x9fb8e8, .6, 0, 0);
  if (known(goal('tove')) && !has('tove') && Math.random() < dt * 4) { const [x, z] = W.till(W.TOVE[0] + rand(-1, 1), -3); fxA.emit(x, rand(1.2, 2.2), z, 0, .3, 0, 1.5, .14, 0xcfe6ff, .9); }
}
// res: gå till staden eller hem. Alla vänner följer med
function uppbrott() { satt = null; Tuss.task = null; Tuss.lek = null; scent = null; high = null; near = null; S.sniff = null; for (const l of loot.splice(0)) { scene.remove(l.o); S.when[l.src] = -999; S.gone.push(l.src); } S.gone = [...new Set(S.gone)]; if (kast) slutKast(); }
// uppdraget som väntar i den andra världen, om det inte finns något kvar här
const bortaMal = () => has('visa') && GOALS.find(g => !has(g.id) && !g.opt && known(g) && open(g))?.id || null, ak = () => has('flyg') ? stigOmbord() : res(!iStad());
// Kotte och Flinga är med på resan, och slutar med det de höll på med. Den som bor i trädkojan följer inte med över bergen
function foljMed(n) { away(n, false); const m = DJUR[n].m(); if (m) { m.leave = 0; m.task = null; m.up = m.climb = 0; m.kl = null; m.pop = 1; m.m.r.visible = true; } }
function stannaHemma() { if (flyttat()) for (const n of KOJDJUR) { const m = DJUR[n].m(); away(n, true); if (m) { m.leave = m.hemma = 0; m.task = m.kl = null; m.up = m.climb = 0; m.stop(); m.m.r.visible = false; } } }
function res(stad) {
  if (mode !== 'play' || iStad() === stad) return; sheet(); $('big').hidden || openMap(false); const f = $('fade'); f.classList.add('on'); P.stop(); P.act = null; mode = 'rest';
  setTimeout(() => {
    const ny = stad && !has('resa'); if (stad) byggStad(); if (ny) { S.built.push('resa'); S.paid.resa = {}; } uppbrott(); P.stall(stad ? W.till(24.4, 1.8) : [1.2, 3.4]); P.a = stad ? -Math.PI / 4 : Math.PI / 4; const flytt = (m, r) => { if (!m) return; m.task = null; m.stall(spot(P, r)); m.a = P.a; m.pop = 1; }; flytt(Tuss, 1.5); Tuss.idle = 0;
    stannaHemma(); for (const n of KOJDJUR) if (med(n)) { foljMed(n); const m = DJUR[n].m(); flytt(m, DJUR[n].avstand); if (m) paMarken(m); }
    if (!stad) { S.day++; S.t = 16.5; } S.glim = Math.max(S.glim, 50); tired = false; S.lys = 0; P.still = 0; P.sp = 0; stadK = 1; lightT = 0; safe = true; S.prev = null; S.track = nextGoal() || bortaMal(); look.copy(P.pos); kino.t = kino.k = 0; hamR = hamR >= 0 ? 7 : hamR; nya(); mode = 'play'; stadStep(0, T); camera(0, true); f.classList.remove('on'); hud(); save();
    if (ny) { sfx.fan(); fri(M.staden.framme, 'klar'); setTimeout(() => iStad() && newQuest('omkring'), 5200); } else say(stad ? M.staden.tillbaka : M.staden.hemmaIgen);
  }, 1300);
}
// en replik med ett ord efter sig sägs bara så länge det stämmer. torr: kanalen är torr, slackt: Alvas lampa är släckt
const torrt = () => !(has('ranna') && T2?.porlar), galler = q => typeof q === 'string' || (q[1] === 'torr' ? torrt() : !has('lampa'));
// pojken frågar efter Toves pappa, plankorna eller det som ska väcka pappa, beroende på vad ni letar efter
const vackHint = f => S.vack && !has('vacka') ? Object.keys(M.folk.svar.vacka[f.id] || {}).find(k => !hittade(k)) : null;
const fragan = f => {
  const k = vackHint(f) ? 'vacka' : has('tove') && !has('pappa') && M.folk.svar.pappa[f.id] ? 'pappa' : has('pappa') && !has('stand') && !alla('planka') && M.folk.svar.stand[f.id] ? 'stand' : null;
  return k && !(f.sagt === k && (f.vax = !f.vax)) ? k : null;
};
let fragT = 0; function fraga(f, k) { // svaret kommer strax efter
  const l = M.folk.svar[k], svar = () => { if (iStad() && $('card').hidden) say([f.id, k === 'vacka' ? l[f.id][vackHint(f)] || l.alla : l[f.id]]); };
  f.hal = 7; clearTimeout(fragT); if (f.sagt === k) return svar(); f.sagt = k; sfx.pick(); say(M.folk.fraga[k]); fragT = setTimeout(svar, 2600);
}
// ---------- Sill följer med i staden ----------
const LEKV = () => W.till(W.LEK[0] + .5, W.LEK[1] + 1.3), vidGang = () => { if (!S.garn || !S.katt || has('garn') || S.gang > 1 || !iStad() || Sm?.task) return false; const [x, z] = W.till(...W.GANG); return Math.hypot(x - P.x, z - P.z) < 5; };
function slappSill() { if (!Sm) return; Sm = null; if (T2) { T2.folj = null; T2.sill.mun.forEach(m => m.visible = false); T2.sill.r.position.set(W.LEK[0] + .5, 0, W.LEK[1] + 1.3); T2.lek = 21; T2.vila = 12; } hud(); }
// en punkt på vägen från pojken till (x, z), strax utanför bild. Så kommer Sill alltid springande från rätt håll
function langsVag(x, z) {
  const w = W.findPath(P.x, P.z, x, z); if (!w) return null; let l = 0, o = [P.x, P.z];
  for (const q of w) { const d = Math.hypot(q[0] - o[0], q[1] - o[1]), n = Math.max(1, Math.ceil(d / .5)); for (let i = 1; i <= n; i++) { const a = o[0] + (q[0] - o[0]) * i / n, b = o[1] + (q[1] - o[1]) * i / n, m = l + d * i / n; if (m < 7 || W.blocked(a, b)) continue; const [X, Y] = project(a, heightAt(a, b) + .3, b); if (m > 24 || X < -30 || X > innerWidth + 30 || Y < -30 || Y > innerHeight + 30) return { x: a, z: b }; } l += d; o = q; }
  return null;
}
function ropaSill() {
  if (!friend('sill')) return; if (!iStad()) return say(M.sill.borIStaden); if (T2.ater > 0) return; if (forLangt()) return say(M.sill.forLangt); P.still = 0; T2.kel = 0;
  if (!Sm) { const q = T2.sill.r.position, [x, z] = W.till(q.x, q.z); Sm = new Mover(x, z, 5); Sm.a = T2.sill.r.rotation.y + Math.PI / 4; Sm.r = .2; } Sm.hem = 0; Sm.vant = 0; Sm.stop(); if (dist(Sm, P) > 14) Sm.stall(langsVag(Sm.x, Sm.z) || langsVag(...LEKV()) || pathSpot(null, 7, 10, 18) || spot(P, 1.8));
  vissla(Sm, sfx.mjau, 600); hud();
}
function sillHem() { if (!Sm || Sm.hem || Sm.task) return; Sm.hem = 1; Sm.v = 4; sfx.mjau(); if (!Sm.go(...LEKV(), .2)) return slappSill(); hud(); }
function sendSill() { if (mode !== 'play') return; const h = vidHal(), l = vidLuva(); if (!out('sill')) { ropaSill(); if (!vidGang() && h < 0 && !l) return; } if (Sm?.task) return say(Sm.task.luva ? M.sill.upptagen : M.sill.rasslar); if (l) return skickaLuva(); if (h >= 0) return skickaHal(h); if (vidGang()) return skickaSill(); if (dist(Sm, P) > 5) return ropaSill(); sfx.mjau(); say(M.sill.stryker); }
// Ingen vet hur man kommer in, förrän Tuss skäller mot katten
let tipsar = false, vidG = 0;
function tussTipsar() {
  if (tipsar) return; tipsar = true; const ok = () => iStad() && mode === 'play' && S.garn && !S.katt || (tipsar = false); say(M.sill.smalt);
  setTimeout(() => { if (!ok()) return; if (kast) slutKast(); const c = kattXZ(), a = Math.atan2(c.x - P.x, c.z - P.z), x = P.x + Math.sin(a) * 1.7, z = P.z + Math.cos(a) * 1.7; Tuss.stop(); Tuss.lek = null; Tuss.idle = 0; Tuss.task = { it: c, ph: 'katt', t: 0, n: 0 }; if (!W.blocked(x, z)) Tuss.go(x, z, .3); say(M.sill.tussVoff); }, 2800);
  setTimeout(() => { if (!ok()) return; tipsar = false; S.katt = 1; P.seMot(Tuss); say(M.sill.katten); hud(); save(); }, 5600);
}
const kattXZ = () => { const p = T2.sill.r.position, [x, z] = W.till(p.x, p.z); return { x, z }; };
function vidGangen() { // man trycker på gången
  const [x, z] = W.till(W.GANG[0] + .55, W.GANG[1] + 1.25), [a, b] = W.till(...W.GANG); P.go(x, z, .5, () => { P.seMot([a, b]); if (Sm?.task) return;
    if (!S.garn || has('garn') || S.gang > 1) return say(has('garn') || S.gang > 1 ? M.sill.baraDamm : M.sill.gangen);
    if (!S.katt) return tussTipsar(); if (!out('sill')) return say(M.sill.provaKatten); skickaSill(); });
}
function skickaSill() { if (!Sm || Sm.task || !vidGang()) return; const [x, z] = W.till(W.GANG[0], -4.35); Sm.hem = 0; Sm.v = 4; P.still = 0; if (!Sm.go(x, z, .12, () => { Sm.task = { ph: 'in', v: -4.35, t: 0 }; })) return sfx.no(); Sm.task = { ph: 'dit', t: 0 }; sfx.mjau(); say(S.gang ? M.sill.enGangTill : M.sill.kommerDuIn); hud(); }
// Med Sill i sällskap går letandet lättare: hon hör var sakerna finns, springer en bit åt rätt håll och väntar
function sillVisar(m, dt) {
  if (!S.vack || has('vacka') || S.track !== 'vacka') return false; const V2 = m.visar; if (V2) { V2.t += dt; m.v = 5; m.vant = 0; if (!m.path) { m.turn(V2.it.x, V2.it.z, dt, 8); V2.s = (V2.s || 0) + dt; if (V2.s > .3 && !V2.m) { V2.m = 1; sfx.mjau(); } if (Math.random() < dt * 9) { const a = Math.atan2(V2.it.x - m.x, V2.it.z - m.z), r = rand(.3, 1.6); fxA.emit(m.x + Math.sin(a) * r, .5, m.z + Math.cos(a) * r, Math.sin(a) * 1.4, .1, Math.cos(a) * 1.4, .9, .13, 0xffe6a0, 1); } } if (V2.t > 14 || V2.s > 5 || (V2.s > .8 && dist(m, P) < 2) || dist(m, P) > 11 || !live.has(V2.it.id)) { m.visar = null; m.visT = 5; } return true; }
  if ((m.visT = (m.visT ?? 1.5) - dt) > 0 || dist(m, P) > 5) return false; m.visT = 3; let b = null, bl = 1e9; for (const i of live.values()) if (i.q === 'vacka' && i.ner !== 1 && (SAK[S.sniff] !== 'vacka' || hittade(S.sniff) || i.type === S.sniff)) { const w = W.findPath(P.x, P.z, i.x, i.z); if (!w) continue; let l = 0, o = P; for (const [x, z] of w) { l += Math.hypot(x - o.x, z - o.z); o = { x, z }; } if (l < bl) { bl = l; b = { it: i, w }; } } if (!b || bl < 5) return false;
  let l = 0, o = P, q = b.w.at(-1); for (const [x, z] of b.w) { const s = Math.hypot(x - o.x, z - o.z); if (l + s > 4.6) { const k = (4.6 - l) / s; q = [lerp(o.x, x, k), lerp(o.z, z, k)]; break; } l += s; o = { x, z }; } if (W.blocked(...q) || !m.go(q[0], q[1], .25)) return false; m.visar = { it: b.it, t: 0 }; sfx.mjau(); if (!S.tips.includes('oron')) { S.tips.push('oron'); say(M.sill.spetsar); } return true;
}
function sillStep(dt) {
  const m = Sm; if (!m) return; const T = m.task, c = T2.sill; m.duk = m.lut = 0;
  if (T?.ph === 'mage') { P.still = 0; T.t += dt; if (T.t > 12) m.task = null; const [x, z] = W.till(W.EKA[0] + .05, W.EKA[1] + .15); m.pos.set(x, 1.12, z); m.sp = 0; m.a = Math.PI / 4 + .5; if (Math.random() < dt * 3) fxA.emit(x, 1.6, z, rand(-.2, .2), .4, rand(-.2, .2), 1, .13, 0xffb8c8, .9); }
  else if (T?.luva) luvStep(m, T, c, dt);
  else if (T?.hal != null) halStep(m, T, c, dt);
  else if (T) { P.still = Math.min(P.still, 5); T.t += dt; if (T.ph === 'dit') { if (T.t > 8 || !m.path) m.task = null; } else { m.stop();
    if (T.ph === 'in') { T.v = Math.max(-8.4, T.v - dt * (T.v > -5 ? .8 : 2)); m.a = Math.PI * 1.25; m.sp = T.v > -5 ? .8 : 2; m.duk = T.v > -5.4 ? .6 : 0; if (T.v <= -8.4) { T.ph = 'letar'; T.t = 0; } }
    else if (T.ph === 'letar') { m.sp = 0; if ((T.r = (T.r || 0) - dt) < 0) { T.r = .55; sfx.dig(); const [x, z] = W.till(W.GANG[0], W.GANG[1] - .2); for (let i = 0; i < 5; i++) fxN.emit(x + rand(-.2, .2), rand(.1, .5), z, rand(-.3, .5), rand(.2, .7), rand(-.1, .6), 1.2, .4, 0x9a9088, .35); } if (T.t > 2.4) { T.ph = 'ut'; T.t = 0; c.mun[S.gang ? 1 : 0].visible = true; sfx.mjau(); } }
    else if (T.ph === 'ut') { T.v = Math.min(-3.7, T.v + dt * 2); m.a = Math.PI / 4; m.sp = 2; if (T.v >= -3.7) { T.ph = 'visar'; T.t = 0; m.sp = 0; S.gang = (S.gang || 0) + 1; sfx.pick(); hearts(m.pos); hud(); save(); say(S.gang > 1 ? M.sill.nystanet : M.sill.vanten); } }
    else if (T.ph === 'visar') { m.sp = 0; m.turn(P.x, P.z, dt, 5); if (T.t > 3.2) { c.mun.forEach(q => q.visible = false); m.task = null; m.vant = 0; hud(); } }
    if (T.ph !== 'visar') { const [x, z] = W.till(W.GANG[0], T.v ?? -4.35); m.pos.set(x, 0, z); } } }
  else if (m.hem) { const [x, z] = LEKV(); if (!m.path || dist(m, P) > 14 && Math.hypot(x - P.x, z - P.z) > 14) return slappSill(); }
  else if (sillVisar(m, dt)) { }
  else if (forLangt() && !luvG) { if (lugnt()) say(M.sill.satterSig); sillHem(); if (!Sm) return; }
  else { const d = dist(m, P); if (P.sp > .4) m.vant = Math.max(0, (m.vant || 0) - dt * 3); else if ($('sheet').hidden && $('big').hidden && $('card').hidden) m.vant = (m.vant || 0) + dt; if (m.vant > DJUR.sill.bored) { sillHem(); tip('sillhem'); if (!Sm) return; } else if (d > 26) m.stall(langsVag(m.x, m.z) || pathSpot(null, 7, 10, 18) || spot(P, 1.6)); else folj(m, DJUR.sill.folj, dt, d); }
  if (!m.task || m.task.ph === 'dit') m.step(dt); m.vilat = m.sp > .3 ? 0 : (m.vilat || 0) + dt; const [u, v] = W.fran(m.x, m.z); T2.folj = { u, v, y: m.pos.y, a: m.a - Math.PI / 4, sp: m.sp, still: m.vilat, duk: m.duk, lut: m.lut };
}
// ---------- Uppför kanalen: Alvas stjärnor, trånga hål med lyspulver, och bävrarna vid dammen ----------
const stjN = () => S.stj || [], halN = () => S.hal || [], LOVST = W.STJ.findIndex(s => s.lov), SISTST = W.STJ.length - 1; // stjärnan under löven, och den vid dammen
const vidStj = () => { if (!stjN().length) return false; const [u, v] = stadUV(); return stjN().some(i => Math.hypot(W.STJ[i].vid[0] - u, W.STJ[i].vid[1] - v) < (i === SISTST ? 8 : 4.5)); };
const HALP = 2, halUt = i => halN().includes(i) || !has(W.HAL[i].mur ? 'pappa' : 'kanal'), vidHal = () => { if (!iStad() || Sm?.task) return -1; const [u, v] = stadUV(); return W.HAL.findIndex((h, i) => !halUt(i) && Math.hypot(h.fram[0] - u, h.fram[1] - v) < 4.5); };
// lådorna framför bryggan: någon flyttar undan dem när Toves stånd är lagat, men aldrig mitt framför ögonen på en
function broStep() {
  const o = has('stand'), figurer = [P, Tuss, Kotte, Flinga, Sm, Pm].filter(m => m?.pos), pa = m => W.paBro(...W.fran(m.pos.x, m.pos.z), .5);
  if (o !== W.broFri()) { const [x, z] = W.till(-14, 7), [a, b] = project(x, .5, z), syns = mode === 'play' && a > -70 && b > -70 && a < innerWidth + 70 && b < innerHeight + 70;
    if (!o) { W.bryggan(false); for (const m of figurer) if (pa(m)) m.stall(W.till(-14 + (m === P ? 0 : 1), 5.2)); } else if (!syns && !figurer.some(pa)) W.bryggan(true); }
  T2.hinder.visible = !W.broFri(); T2.undan.visible = W.broFri(); const [u, v] = stadUV();
  if (W.broFri() && mode === 'play' && Math.hypot(u + 14, v - 6) < 4 && stilla()) enGang('bryggan', M.sill.ladornaFlyttade);
}
const ladTap = () => { const [x, z] = W.till(-14, 6.2); near2({ x, z }, 1.3, () => say([...live.values()].some(i => i.kl && !i.ner && i.type === 'planka') ? M.sill.ladornaNagon : M.sill.ladorna)); };
let dalT = 0, lovT = 0, alSkak = 0;
// ---------- Pinne: den minsta bävern ----------
const huvudbonad = b => { const m = G.mesh(G.itemGeo.luva); m.position.set(0, .135, -.012); m.rotation.x = -.14; m.scale.setScalar(1.16); b.head.add(m); return m; };
let pinM = null, motet = null; const pinModell = () => { if (!pinM) { pinM = G.beaver(); pinM.r.scale.multiplyScalar(.66); pinM.strumpa = G.mesh(G.itemGeo.strumpa); pinM.strumpa.scale.setScalar(.8); pinM.strumpa.position.set(.05, -.02, .3); pinM.strumpa.rotation.set(.3, .2, 1.5); pinM.strumpa.visible = false; pinM.head.add(pinM.strumpa); pinM.luva = huvudbonad(pinM); scene.add(pinM.r); } return pinM; };
const pinBild = luva => { const b = G.beaver(); if (luva) huvudbonad(b); b.lids.visible = false; b.legs.forEach((q, i) => { if (i < 2) q.rotation.set(-1.35, 0, (i ? 1 : -1) * .3); }); b.head.rotation.set(-.05, -.1, .08); const k = G.mesh(St.kvist()); k.position.set(0, .3, .34); k.rotation.set(0, 0, 1.45); b.body.add(k); return b.r; };
const pinHemma = () => W.till(-59.4, -17.3), liten = () => T2?.dal.bav.find(b => b.liten), simVid = () => [...live.values()].find(i => i.sim && dist(i, P) < 10);
// det Pinne kan hjälpa till med just här
function pinJobb() { if (!friend('pinne') || Pm?.task || !iDalen()) return null; const [u, v] = stadUV(), g = gnag(); if (g === 0 && Math.hypot(u - W.SNAR[0], v - W.SNAR[1]) < 8) return 'ris'; if (g === 1 && S.strom && Math.hypot(u - W.FALLT.a[0], v - W.FALLT.a[1]) < 7) return 'al'; if (flot() === 1 && vidTjarn()) return 'flotte'; if (kstMal('pinne')) return 'stjarna'; return simVid() || null; }
function slappPinne() { if (!Pm) return; Pm = null; if (pinM) { pinM.r.visible = false; pinM.strumpa.visible = false; } const l = liten(); if (l) l.r.visible = true; hud(); }
function skapaPinne() { const [x, z] = pinHemma(); Pm = new Mover(x, z, 4.4); Pm.r = .2; Pm.stride = 4.6; Pm.sl = 0; pinModell().r.visible = true; return Pm; }
function ropaPinne(tyst) {
  if (!friend('pinne')) return; if (!iDalen()) return say(M.pinne.bor); P.still = 0; if (!Pm) skapaPinne(); if (Pm.task) return; Pm.hem = 0; Pm.stop(); if (dist(Pm, P) > 13 || delad(Pm)) { Pm.stall(pathSpot(null, 6, 9, 15) || spot(P, 1.9)); leaf(Pm); }
  if (!tyst) vissla(Pm); hud();
}
function pinneHem() { if (!Pm || Pm.hem || Pm.task) return; Pm.hem = 1; if (!Pm.go(...pinHemma(), .4)) return slappPinne(); hud(); }
// knappen och bilden gör samma sak: ropa om Pinne inte är med, gå fram och låt Pinne arbeta om det finns något att göra
function sendPinne() {
  if (mode !== 'play' || motet) return; if (!iDalen()) return ropaPinne(); if (Fl.t) return; if (Pm?.task) return say(Pm.task.flott ? M.pinne.simmar : M.pinne.gnager); if (Pm && !Pm.hem && dist(Pm, P) > 12) ropaPinne(true); if (!out('pinne')) { ropaPinne(); if (!pinJobb() && S.track !== 'forbi') return; }
  if (pinJobb() === 'flotte') return vidFlotten(); if (pinJobb() === 'stjarna') return hamtaStj(1); if (flot() === 2 && vidTjarn() && !has('ljuset') && !over()) return akFlotten(); const s = simVid(); if (s) return skickaSim(s); if (strT) return; if (gnag() === 1 && !S.strom && Math.hypot(stadUV()[0] - W.FALLT.a[0], stadUV()[1] - W.FALLT.a[1]) < 7) return vidAlen(); const j = pinJobb(); if (j === 'ris' || S.track === 'forbi' && gnag() === 0) return vidRiset(); if (j === 'al' || S.track === 'forbi' && gnag() === 1) return vidAlen();
  if (dist(Pm, P) > 4) return ropaPinne(); sfx.plask(.4); hearts(Pm.pos); say(M.pinne.trummar);
}
// uppgift: gå till start, sedan utanför stigen längs way, arbeta dur sekunder mot mot, och tillbaka samma väg
function pinUppgift(o) { if (!Pm) ropaPinne(true); if (dist(Pm, P) > 9) { Pm.stall(spot(P, 1.9)); leaf(Pm); } Pm.hem = 0; Pm.stop(); const mal = W.till(...o.start); Pm.task = { ...o, ph: 'dit', t: 0, i: 0 }; if (!Pm.go(...mal, .25)) Pm.stall(mal); hud(); }
const peka = (u, v) => { const [x, z] = W.till(u, v); P.seMot([x, z]); P.do('peka', 1.4, 1); sfx.whistle(); }, flisor = (u, v, c = 0xd9b27c, n = 3) => { const [x, z] = W.till(u, v), y = W.botten(u, v); for (let i = 0; i < n; i++) fxN.emit(x + rand(-.2, .2), y + rand(.2, .6), z + rand(-.2, .2), rand(-1.6, 1.6), rand(.8, 2.4), rand(-1.6, 1.6), .9, .1, c, 1, -7); };
const valjForbi = () => { if (S.track !== 'tvatt' && known(goal('forbi'))) track('forbi'); }; // Esters uppdrag får ligga kvar överst
function vidRiset() {
  const [x, z] = W.till(-58.6, -14.4); if (!P.go(x, z, .6, () => { if (gnag() || Pm?.task) return; valjForbi(); peka(...W.SNAR); say(M.pinne.kanDuGnaga); if (!Tuss.task) Tuss.go(...W.till(-60, -14), .4);
    pinUppgift({ start: [-57.1, -15.7], way: [[-55.4, -16]], se: [-55.6, -15.6, .8], dur: 3.6, mot: W.SNAR, gnag: 1, klar: () => { S.gnag = 1; shake = .12; sfx.build(); hud(); save(); for (let i = 0; i < 6; i++) flisor(W.SNAR[0] + rand(-.5, .5), W.SNAR[1] + rand(-2, 2), 0x6f8a3c, 5); setTimeout(() => say(M.pinne.riset), 500); } }); })) sfx.no();
}
function vidAlen() {
  const [x, z] = W.till(-46, -40.6); if (!P.go(x, z, .6, () => { if (gnag() !== 1 || Pm?.task || strT) return; if (!S.strom) return stromma(); valjForbi(); peka(...W.FALLT.tr); say(M.pinne.bjorken); if (!Tuss.task) Tuss.go(...W.till(-45, -39.8), .4);
    pinUppgift({ start: [-46.3, -42.3], way: [[-45.95, -43.6]], dur: 4, mot: W.FALLT.tr, gnag: 1, se: [-48.8, -46.6, .8], bygg: [-47.5, -43.3], klar: () => { T2.berg.al.live = 1; S.gnag = 2; hud(); save(); sfx.chop(); }, broKlar: () => { sfx.fan(); hearts(Pm.pos); for (const q of [0, .5, 1]) { const [x, z] = W.till(lerp(W.FALLT.a[0], W.FALLT.b[0], q), lerp(W.FALLT.a[1], W.FALLT.b[1], q)); burst(x, 2.9, z, 0xffd98a); } say(M.pinne.vilkenBro); } }); })) sfx.no();
}
function broFall() { const { a, b, tr } = W.FALLT, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; shake = .2; sfx.build(); sfx.plask(.9); for (let i = 0; i < 46; i++) { const k = rand(3.2, 7.6), [x, z] = W.till(tr[0] + d[0] * k + rand(-1.6, 1.6), tr[1] + d[1] * k + rand(-1.6, 1.6)); fxN.emit(x, rand(2.6, 4), z, rand(-.9, .9), rand(.4, 2), rand(-.9, .9), 2.2, .17, [0x8aa84c, 0xc8b850, 0x6f8a3c][i % 3], .95, -1.3, .6); } }
function skickaSim(it) {
  const [x, z] = STRANDEN; if (!friend('pinne')) return say(M.pinne.mittISjon); if (Pm?.task) return; if (!P.go(x, z, .6, () => { if (!live.has(it.id) || Pm?.task) return; if (weak(true)) return; const [u, v] = W.fran(it.x, it.z); peka(u, v); say(M.pinne.simma);
    pinUppgift({ start: [-47, -31.2], way: [[-48.6, -31], [u + .5, v]], sim: 1, se: [-49.4, -30.8, .85], dur: .7, mot: [u, v], klar: () => { if (!live.has(it.id)) return; pinM.strumpa.visible = true; remove(it); }, hemma: () => { pinM.strumpa.visible = false; hearts(Pm.pos); hittat(it); } }); })) sfx.no();
}
function pinneStep(dt, t) {
  motStep(dt); const m = Pm, l = liten(); if (!m) return; if (!motet && (!iDalen() || !friend('pinne'))) return slappPinne(); l.r.visible = false; const q = pinModell(), T = m.task; let gn = 0, sim = 0;
  if (T) { T.t += dt; P.still = Math.min(P.still, 5); if (T.se && T.ph !== 'till' && (T.ph !== 'dit' || !T.sim)) { const [x, z] = W.till(T.se[0], T.se[1]); visa(x, T.se[3] ?? .8, z, .6, T.se[4] ?? -.04, T.se[2]); } const ga = ([a, b], v) => { const [x, z] = W.till(a, b), d = Math.hypot(x - m.x, z - m.z), [u0, v0] = W.fran(m.x, m.z), w = W.dTjarn(u0, v0) < 0 ? W.VATTENY : u0 > 0 && W.dKarr(u0, v0) < .4 ? W.KARR.y : -99, h = W.botten(u0, v0), blot = h < w - .18; sim = +blot; const s = Math.min(d, dt * (blot ? T.flott ? Fl.bog ? 1.45 : 1.9 : 2.3 : v)); if (d > .01) { m.turn(x, z, dt, 8); m.pos.x += (x - m.x) / d * s; m.pos.z += (z - m.z) / d * s; } m.pos.y += (Math.max(h, w - .2) - m.pos.y) * Math.min(1, dt * 9); m.sp = s / dt; m.ph += m.sp * dt * m.stride; if (blot && (T.pl = (T.pl || 0) - dt) < 0) { T.pl = .5; sfx.plask(.15); if (T.flott) T2.svart.ring(u0, v0); fxA.emit(m.x, w + .05, m.z, 0, .1, 0, .9, .3, 0x9fd0e0, .4); } return d < .12; };
    if (T.ph === 'dit') { m.v = 4; if (!m.path || T.t > 7) { m.stop(); T.ph = 'ut'; } }
    else if (T.ph === 'ut') { if (ga(T.way[T.i], 2.2) && ++T.i >= T.way.length) { T.ph = 'gor'; T.t = 0; T.i = T.way.length - 1; } }
    else if (T.ph === 'gor') { const [a, b] = W.till(...T.mot); m.turn(a, b, dt, 9); m.sp *= .8; sim = +(!T.gnag); if (T.gnag) { gn = 1; alSkak = gnag() === 1 ? 1 : 0; if ((T.s = (T.s || 0) - dt) < 0) { T.s = .24; sfx.dig(); flisor(...T.mot); } } if (T.t > T.dur) { alSkak = 0; T.klar(); T.ph = T.bygg ? 'bygg' : 'in'; T.t = 0; if (!T.bygg) T.i--; } }
    else if (T.ph === 'bygg') { const a = T2.berg.al; if (a.k >= 1 && !T.ned) { T.ned = 1; T.t = 0; broFall(); } if (T.ned) { if (!T.fram) { if (ga(T.bygg, 2.6)) T.fram = 1; } else { const [x, z] = W.till(...W.FALLT.b); m.turn(x, z, dt, 8); gn = 1; m.sp *= .8; } const d = Math.floor(a.b * 10); if (d !== T.d) { T.d = d; sfx.chop(); const k = 1 - a.b; flisor(lerp(W.FALLT.a[0], W.FALLT.b[0], k), lerp(W.FALLT.a[1], W.FALLT.b[1], k), 0xf0e4cc, 7); } if (a.b >= 1) { T.ph = 'in'; T.way = [T.way[0]]; T.i = 0; T.broKlar(); } } }
    else if (T.ph === 'in') { if (ga(T.i >= 0 ? T.way[T.i] : T.start, 2.4) && --T.i < -1) { T.ph = 'till'; T.t = 0; if (!T.hemma) { m.task = null; hearts(m.pos); hud(); } else m.go(P.x, P.z, 1.1); } }
    else if (T.ph === 'till') { m.v = 4; if (!m.path || T.t > 5) { m.task = null; T.hemma(); hud(); } } }
  else if (Fl.t) sim = Fl.pin; else if (m.mot) { }
  else if (m.hem) { if (!m.path) return slappPinne(); }
  else if (iMork()) { const d = dist(m, P), x = P.x - Math.sin(P.a) * .95, z = P.z - Math.cos(P.a) * .95, e = Math.hypot(m.x - x, m.z - z); // i mörkret går Pinne tätt bakom och håller i halsduken
    if (d > 13 || delad(m)) m.stall(pathSpot(null, 5, 8, 14) || spot(P, 1.6)); else if (e > .34 && (!m.path || (m.re = (m.re || 0) - dt) < 0) && (P.sp > .3 || e > .9)) { m.re = .16; m.go(W.blocked(x, z) ? P.x - Math.sin(P.a) * .6 : x, W.blocked(x, z) ? P.z - Math.cos(P.a) * .6 : z, .2); } m.v = d > 3 ? 5.2 : Math.max(1.5, P.sp * 1.06); if (!m.path) m.turn(P.x, P.z, dt, 5); }
  else { const d = dist(m, P); if (d > 17 || delad(m)) m.stall(pathSpot(null, 6, 9, 15) || spot(P, 1.8)); else folj(m, DJUR.pinne.folj, dt, d); }
  if (!Fl.t && (!m.task || ['dit', 'till'].includes(m.task.ph))) m.step(dt); m.gn = (m.gn || 0) + (gn - (m.gn || 0)) * Math.min(1, dt * 6); m.si = (m.si || 0) + (sim - (m.si || 0)) * Math.min(1, dt * 6); m.ga = (m.ga || 0) + (Math.min(1, m.sp / 1.4) - (m.ga || 0)) * Math.min(1, dt * 8);
  q.r.position.copy(m.pos); q.r.rotation.y = m.a; q.r.visible = true; q.luva.visible = luvPa(); bavPose(q, t, { ph: m.ph, gar: m.ga, gnag: m.gn, sim: m.si, ser: !m.task && dist(m, P) < 5 ? 1 : 0 });
  hall.pa = 0; if (!m.task && !m.hem && !m.mot && !Fl.t && !satt && iMork() && dist(m, P) < 1.5) { const p = B.cape.worldToLocal(q.head.localToWorld(V(0, .015, .17))); if (p.z < -.3) { hall.pa = 1; hall.x = p.x; hall.y = p.y; hall.z = p.z; } }
}
// Mötet: pojken kastar en pinne, och Tuss och den lilla bävern springer efter den båda två
let kvist = null; const skapaKvist = () => kvist ||= (() => { const k = G.mesh(St.kvist()); scene.add(k); return k; })();
function traffPinne() {
  const [x, z] = W.till(-61.6, -16.2), [a, b] = W.till(...W.BAVER[1]); if (motet || !P.go(x, z, .5, () => { if (!goalNu('pil') || motet) return; P.seMot([a, b]); sfx.plask(.6);
    card('bavre', M.pinne.harVantat, () => {
      if (!goalNu('pil')) return; const [p, q] = W.till(-57.9, -13.9), mal = V(p, heightAt(p, q), q); skapaKvist(); const m = skapaPinne(); m.mot = 1; if (Tuss.task) Tuss.task = null; Tuss.stop(); Tuss.lek = null; Tuss.task = { ph: 'mote', it: { id: -3, kind: 'mote', x: p, z: q } }; motet = { ph: 'sikta', t: 0, mal };
      P.seMot([p, q]); P.do('kast', .8, 2, () => { if (motet?.ph !== 'sikta') return; motet.ph = 'flyg'; motet.t = 0; motet.fran = handen(); kvist.visible = true; sfx.flap(); Tuss.go(p, q, .55); m.v = 4.9; m.go(p, q, .5); sfx.bark(); }); }); })) sfx.no();
}
function motStep(dt) {
  const k = motet; if (!k) return; const m = Pm, slut = ok => { motet = null; if (kvist) kvist.visible = false; if (Tuss.task?.ph === 'mote') Tuss.task = null; if (m) m.mot = 0; kino.t = 0; if (!ok) slappPinne(); }; k.t += dt; if (!m || !iDalen() || !goalNu('pil')) return slut(false); P.still = Math.min(P.still, 2);
  if (k.ph === 'sikta') { if (k.t > 3) slut(false); return; }
  if (k.ph === 'flyg') { const q = Math.min(1, k.t / .85); kvist.position.lerpVectors(k.fran, k.mal, q); kvist.position.y += Math.sin(q * 3.14) * 1.7 + .06; kvist.rotation.set(0, k.t * 3, k.t * 11 * (q < 1) + (q === 1) * 1.57); visa(k.mal.x, k.mal.y + .5, k.mal.z, .6, 0, .5); if (k.t > 1 && (!Tuss.path && !m.path || k.t > 4.5)) { k.ph = 'bar'; k.t = 0; sfx.woof(); Tuss.stop(); m.stop(); const s = P.a + 1.57; Tuss.go(P.x + Math.sin(P.a) * 1.3 + Math.sin(s) * .5, P.z + Math.cos(P.a) * 1.3 + Math.cos(s) * .5, .2); m.go(P.x + Math.sin(P.a) * 1.3 - Math.sin(s) * .5, P.z + Math.cos(P.a) * 1.3 - Math.cos(s) * .5, .2); } return; }
  Tuss.v = m.v = 2; const a = V(Tuss.x + Math.sin(Tuss.a) * .62, Tuss.pos.y + .55, Tuss.z + Math.cos(Tuss.a) * .62), b = V(m.x + Math.sin(m.a) * .3, m.pos.y + .42, m.z + Math.cos(m.a) * .3); kvist.position.lerpVectors(a, b, .5); { const d = b.clone().sub(a); kvist.rotation.set(0, 0, 0); kvist.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
  if (k.t > .8 && (!Tuss.path && !m.path || k.t > 5)) { Tuss.turn(P.x, P.z, dt); m.turn(P.x, P.z, dt); if ((k.v = (k.v || 0) + dt) < .7) return; slut(true); hearts(m.pos); hearts(Tuss.pos); S.glim = Math.min(100, S.glim + 20); finish(goal('pil'));
    card('pinne', M.pinne.nyVan, () => { setTimeout(() => iDalen() && !has('forbi') && gnag() === 0 && $('card').hidden && say(M.pinne.pilen), 3300); }); }
}
// ---------- Stigen ovanför staden: Ester, strumporna och hjorten i skogsbrynet ----------
function bergHint(u, v) {
  if (strT) return stromStep(); if (gnag() === 1 && !S.strom && mode === 'play' && !P.act && !Pm?.task && !mysT && !(P.path && P.goal?.cb) && $('card').hidden && $('sheet').hidden && Math.hypot(u - W.FALLT.a[0], v - W.FALLT.a[1]) < 2.2) return stromma(); if (!iDalen() || v > -14 || !has('pil') || !lugnt() || Pm?.task || motet || mysT) return; const nara = (a, b, r) => Math.hypot(u - a, v - b) < r;
  if (gnag() > 0 && nara(-46.6, -24.5, 3) && enGang('utsikt', M.pinne.utsikt)) return;
  if (gnag() > 0 && !S.tvatt && nara(...ESTER.vid, 3.6)) return motEster(); if (has('bla') && S.tvatt && nara(...ESTER.vid, 3.6) && enGang('estskim', estSkim())) return; if (gnag() === 1 && !S.strom && nara(...W.FALLT.a, 4.2) && !P.path && !P.dir) return stromma();
  if (gnag() === 0 && nara(...W.SNAR, 8) && (risT += stegDt) > 16 && enGang('ris', M.pinne.vassaTander)) return;
  if (S.tvatt && !has('tvatt') && simVid() && enGang('flyter', M.ester.flyter)) { const [x, z] = W.till(-49.6, -30.7); return visa(x, .8, z, 4, -.04, .85); } if (gnag() > 1 && v < -57 && !luvG && enGang('granar', M.pinne.granar)) return;
  if (luvKvar() && !S.tips.includes('luva') && !Sm?.task && nara(...LUVA.vid, 4)) { S.tips.push('luva'); return luvHint(); }
  if (gnag() > 1 && !has('forbi') && !luvG && v < -64.6 && lugnt()) { valjForbi(); finish(goal('forbi')); track('bla'); hud(); }
}
// ---------- Mörka skogen: Tuss smyger efter hjorten, hämtar pojken, och så följer de de blå spåren ----------
// S.sk: 0 inget har hänt, 1 Tuss vill visa något, 2 spår till hjorten, 3 ringen av svampar, 4 spår till sista gläntan
let smyg = null, owlT = 9; const blaNu = () => goalNu('bla') && sk() > 0 && !smyg && iDalen() && stadUV()[1] < -55;
const skogsLyktor = () => [...W.SKL.map(([u, v]) => [u + .5, v + .9, W.botten(u, v) + 2.3, .42, 0x4aa8ff]), ...sk() > 3 ? [[W.SLUTG[0] + .4, W.SLUTG[1] + 1.6, W.botten(...W.SLUTG) + 2.7, .8, 0x5aa4ff]] : []], iSkogen = () => { const [u, v] = stadUV(); return v < -68 && [...W.SKL, W.SVAMP, ...W.RING, ...sk() > 3 ? [W.SLUTG] : []].some(l => Math.hypot(l[0] - u, l[1] - v) < 4.6); };
const TUSSVID = () => [0, [-57.9, -79.9], [-52, -84.2], [W.RING[W.BITEN][0] + .1, W.RING[W.BITEN][1] + .9], [-40.7, -104.2]][sk()];
const slappSpar = () => { if (Tuss.task?.it.id !== -9) return; Tuss.task = null; Tuss.stop(); };
let ledT = 0, svT = 0, ringFel = [];
function foljTuss(sjalv) { if (!blaNu()) return; if (Tuss.task?.ph === 'wait') slappSpar(); if (Tuss.task) return say(M.skogen.redan); const [x, z] = W.till(...TUSSVID()); Tuss.seek({ id: -9, kind: 'spar', x, z, y: heightAt(x, z) }); hud(); const rep = tur(M.skogen.tussFore, sk()); if (!enGang('led' + sk(), rep) && sjalv !== 1) say(rep); }
const kamera = (u, v, h, t, m = .9, z = -.16) => { const [x, y] = W.till(u, v); visa(x, W.botten(u, v) + h, y, t, z, m); };
function borjaSmyg(ph) { P.stop(); P.do('vanta', 40, 1); smyg = { ph, t: 0 }; Tuss.stop(); Tuss.lek = null; Tuss.task = { ph: 'smyg', v: 1.5, lag: 0, it: { id: -7, kind: 'smyg', x: 0, z: 0 } }; if (!$('sheet').hidden) sheet(); }
function slutSmyg() { smyg = null; Tuss.fri = 0; kino.t = 0; if (P.act?.type === 'vanta') P.act = null; if (Tuss.task?.ph === 'smyg') Tuss.task = null; }
const blatt = (n = 1) => { const h = T2.skog.h, [x, z] = W.till(h.u, h.v), y = W.botten(h.u, h.v); for (let i = 0; i < n; i++) fxA.emit(x + rand(-.7, .7), y + rand(.3, 2.2), z + rand(-.7, .7), rand(-.2, .2), rand(.1, .7), rand(-.2, .2), rand(.9, 1.8), rand(.08, .17), i % 3 ? 0x6fd0ff : 0xc8f4ff, .95, -.1); };
function smygStep(dt) {
  const s = smyg, K = T2.skog, h = K.h, T = Tuss.task, byt = ph => { s.ph = ph; s.t = 0; }; s.t += dt; if (!iDalen() || !goalNu('bla') || T?.ph !== 'smyg') return slutSmyg(); P.still = 0; Tuss.idle = 0; if (!P.act) P.do('vanta', 40, 1); const [tu, tv] = W.fran(Tuss.x, Tuss.z), ljud = (n, f) => { if (s.t > n && !s[n + s.ph]) { s[n + s.ph] = 1; f(); } };
  if (s.ph !== 'mote' && s.ph !== 'nos') P.turn(Tuss.x, Tuss.z, dt, 3);
  // 1. hjorten tittar upp, tar ett skutt och springer in mellan granarna
  if (s.ph === 'syn') {
    T.lag = .3; Tuss.turn(...W.till(h.u, h.v), dt, 5); if (s.t < 4.2) P.turn(...W.till(h.u, h.v), dt, 4); kamera(lerp(-58.9, h.u, .5), lerp(-71.6, h.v, .5), 1, .5, .8, -.1); ljud(.5, () => say(M.skogen.enHjort)); if (s.t > .9) { h.ner = 0; h.ser = s.t < 3 ? 1 : 0; }
    if (s.t > 3) { const q = -2.75 - h.a, e = Math.atan2(Math.sin(q), Math.cos(q)); h.a += clamp(e, -4.2 * dt, 4.2 * dt); h.gar = (h.gar || 0) + (6 * Math.max(.12, Math.cos(e)) - (h.gar || 0)) * Math.min(1, dt * 3.4); if (!h.dold && (s.k = (s.k || 0) - dt) < 0) { s.k = .22; sfx.klov(.8); } if (h.v < -80) { h.dold = 1; h.ton = 1.8; } } ljud(3.3, () => { $('say').hidden = true; }); ljud(3.7, sfx.bark); ljud(4.1, sfx.bark);
    if (s.t > 4.2) { byt('jaga'); T.lag = 0; T.v = 5.8; Tuss.fri = 1; Tuss.path = [[-59, -69.5], [-59.2, -73.4], [-60.5, -77], [-62.2, -81], [-63.8, -84]].map(q => W.till(...q)).filter(([x, z]) => W.fran(x, z)[1] < tv - .5); const [x, z] = Tuss.path.at(-1); Tuss.goal = { x, z, range: .2 }; } return; }
  // och Tuss springer efter, rakt in bland träden
  if (s.ph === 'jaga') { T.v = 5.8; Tuss.stuck = 0; kamera(lerp(-59.2, tu, .5), lerp(-71, tv, .6), 1, .5, .86, -.14); ljud(.35, () => say(M.skogen.tussVanta)); if (!h.dold && h.v < -80) { h.dold = 1; h.ton = 1.8; } if (!Tuss.path || s.t > 7) { s.u = (s.u || 0) + dt; Tuss.stop(); if (s.u > .9) { $('say').hidden = true; byt('leta'); Tuss.stall(W.till(-65.4, -82)); hjStall(K, [-62, -83, .95], { ner: 0, ser: 0, syn: 0, bla: 0, plats: 0, vand: null, ga: HJP.ater.slice(0, 2) }); } } return; }
  // 2. längre in kommer hjorten ensam fram ur granarna till svampen. Först då smyger Tuss ut efter, tätt mot marken, och stelnar till när hjorten tittar upp
  if (s.ph === 'leta') {
    const fram = !h.ga; if (fram) { h.vand = HJP.ater[2]; s.f = (s.f || 0) + dt; } const vakt = fram && s.f > 1.6 && s.f < 3.4; h.ner = fram && !vakt ? .9 : 0; h.ser = vakt ? .7 : 0;
    if (s.t > 3.6 && !s.ut) { s.ut = 1; Tuss.path = [[-63.2, -80.5], [-60.7, -79.4], [-59.6, -78.3], [-58.8, -76.9]].map(q => W.till(...q)); const [x, z] = Tuss.path.at(-1); Tuss.goal = { x, z, range: .2 }; }
    const gar = !vakt && Math.sin(s.t * 2.3) > -.55; T.nos = 0; T.lag = 1.1; T.v = gar ? 1.5 : .04; Tuss.stuck = 0; if (!gar) Tuss.sp *= .9; if (!Tuss.path) Tuss.turn(...W.till(h.u, h.v), dt, 4);
    innerHeight < 480 ? kamera(-59.3, -78.6, 1, .5, .97, -.25) : kamera(-59.5, -81, 1, .5, .84, -.2); if (fram && s.ut && !Tuss.path && s.f > 3.9 || s.t > 20) { Tuss.stop(); Tuss.fri = 0; h.vand = null; byt('ater'); } return; }
  // 3. hjorten äter av svampen och blir blå
  if (s.ph === 'ater') {
    T.lag = 1.1; Tuss.turn(...W.till(h.u + .6, h.v), dt, 4); innerHeight < 480 ? kamera(-57.3, -78, 1, .5, .97, -.2) : kamera(-57.1, -79.1, 1.1, .5, .97, -.44); h.tugg = s.t > .9 && s.t < 2.3 ? 1 : 0; ljud(1.1, sfx.knapr); ljud(1.7, () => { sfx.knapr(); s.biten = 1; const [x, z] = W.till(...W.SVAMP); burst(x, W.botten(...W.SVAMP) + .5, z, 0x8fe8ff); });
    ljud(2.8, () => { sfx.magic(); h.ner = 0; }); if (s.t > 2.9) { h.bla = smooth(2.9, 5.2, s.t); if (Math.random() < dt * 40 * (s.t < 5.6)) blatt(2); } ljud(4.1, sfx.magic); if (s.t > 5.3) { h.ser = 1; Tuss.task.lag = .5; } ljud(6.2, () => blatt(16)); ljud(8.6, () => { sfx.magic(); blatt(10); });
    if (s.t > 9.8) { s.flykt = 1; hjSpring(K, nast(h.u, h.v) + 1.5, HJP.ban[2] + 2.5, 4.2); sfx.lys(); byt('flykt'); } return; }
  if (s.ph === 'flykt') { T.lag = .2; if (!h.dold) { Tuss.turn(...W.till(h.u, h.v), dt, 6); if (Math.random() < dt * 30) blatt(1); if ((s.k = (s.k || 0) - dt) < 0) { s.k = .24; sfx.klov(.8); } } kamera(lerp(-57.3, h.u, .7), lerp(-79, h.v, .7), 1.2, .5, .97, -.16); if (!h.lopp) s.d = (s.d || 0) + dt; if (s.d > 1 || s.t > 8) { byt('hem'); T.v = 5.4; T.lag = 0; sfx.woof(); const [pu, pv] = stadUV(), rum = (x, z) => [0, 1, 2, 3, 4, 5, 6, 7].every(i => !W.blocked(x + Math.sin(i * .785) * .4, z + Math.cos(i * .785) * .4)), pl = [[-1.05, -1.25], [1.05, -1.25], [-1.4, -.5], [1.4, -.5]].map(([a, b]) => W.till(pu + a, pv + b)), m = pl.find(q => rum(...q)) || pl.find(q => !W.blocked(...q)) || W.till(pu, pv - 1.3); s.m = m; Tuss.go(...m, .2); } return; }
  // 4. Tuss kommer tillbaka och vill visa
  if (s.ph === 'hem') { kamera(tu, tv, .8, .5, .7, -.14); if (!Tuss.path || s.t > 6) { Tuss.stop(); byt('visar'); sfx.bark(); } return; }
  if (s.ph === 'visar') { kamera(...stadUV(), .9, .4, .5, -.2); Tuss.turn(P.x, P.z, dt, 9); P.turn(Tuss.x, Tuss.z, dt, 8); Tuss.pos.y += Math.abs(Math.sin(s.t * 7.5)) * .26 * (s.t < 2.5); ljud(.65, sfx.bark); ljud(1.3, sfx.bark); ljud(1.9, sfx.bark); if (s.t > 2.7) { S.sk = 1; slutSmyg(); hud(); save(); foljTuss(); say(M.skogen.tussVisar); } return; }
  // pojken får syn på den blå hjorten och tappar nästan hakan
  if (s.ph === 'chock') {
    { const [a, b] = W.fran(P.x, P.z); innerHeight < 480 ? kamera(lerp(h.u, a, -.33), lerp(h.v, b, .62), 1.1, .5, .97, -.26) : kamera(lerp(h.u, a, .36), lerp(h.v, b, .62), .9, .5, .84, -.2); } P.turn(...W.till(h.u, h.v), dt, 9); Tuss.turn(...W.till(h.u, h.v), dt, 6); T.lag = .3; h.ner = s.t < .5 ? h.ner : 0; h.ser = s.t > .5 ? 1 : 0;
    ljud(.45, () => { if (P.act?.type === 'vanta') P.act = null; P.do('hapna', 4.6, 1); say(M.skogen.va); }); if (s.t > .45 && s.t < .85) P.pos.y += Math.sin((s.t - .45) / .4 * Math.PI) * .22; ljud(1.5, sfx.bark); ljud(1.9, () => say(M.skogen.serDu)); if (s.t > 2 && Math.random() < dt * 14) blatt(1);
    if (s.t > 5.6) { slutSmyg(); if (P.act?.type === 'hapna') P.act = null; S.sk = 3; hjSpring(K, HJP.ban[1], HJP.ban[2] + 5); h.plats = 3; kamera(-48.2, -87.4, 1.2, 4, .85, -.12); sfx.lys(); for (let i = 0; i < 9; i++) setTimeout(() => sfx.klov(.7), i * 190); sfx.woof(); say(M.skogen.vantaHej); hud(); save(); } return; }
  // sist: hjorten springer inte mer
  if (s.ph === 'mote') {
    kamera(lerp(h.u, tu, .4), lerp(h.v, tv, .4), 1.1, .5, .95, -.3); P.turn(...W.till(h.u, h.v), dt, 4); h.ser = s.t > .8 ? 1 : 0; h.ner = s.t > .8 ? 0 : h.ner; T.lag = .55; T.v = 1.15; ljud(.5, () => say(M.skogen.sakta)); const a = h.a = h.a + Math.atan2(Math.sin(Math.atan2(tu - h.u, tv - h.v) - h.a), Math.cos(Math.atan2(tu - h.u, tv - h.v) - h.a)) * Math.min(1, dt * 1.6), m = [h.u + Math.sin(a) * 1.95, h.v + Math.cos(a) * 1.95];
    ljud(2.6, () => { Tuss.go(...W.till(...m), .2); }); if (s.t > 3.2 && (!Tuss.path || s.t > 9)) { Tuss.stop(); $('say').hidden = true; byt('nos'); } return; }
  if (s.ph === 'nos') { kamera(lerp(h.u, tu, .5), lerp(h.v, tv, .5), .9, .5, .97, -.42); Tuss.turn(...W.till(h.u, h.v), dt, 5); T.lag = .1; h.ser = 0; h.ner = s.t > .4 ? .78 : 0; if (s.t > 1.5 && Math.random() < dt * 26) blatt(1); ljud(1.9, () => { sfx.magic(); hearts(Tuss.pos); const [x, z] = W.till(lerp(h.u, tu, .55), lerp(h.v, tv, .55)); burst(x, W.botten(h.u, h.v) + .6, z, 0x8fe0ff); }); ljud(3, () => hearts(Tuss.pos));
    if (s.t > 4.6) { slutSmyg(); h.ner = 0; h.ser = 1; card('skimmer', M.skimmer.nyVan, () => { finish(goal('bla')); S.glim = 100; tired = false; h.plats = 4; hud(); save(); setTimeout(() => iDalen() && newQuest('svart'), 3600); }); } }
}
// När Tuss visar vägen går pojken inte förbi: han saktar in och väntar tills Tuss har sprungit före. Bakåt får han alltid gå
let hallT = 0, slappT = 0; const stegVid = (u, v) => v > -69 ? -69 - v : nast(u, v);
function ledK(dt) {
  const n = sk(), l = P.dir || P.path && [P.path[0][0] - P.x, P.path[0][1] - P.z]; slappT = Math.max(0, slappT - dt); if (!l || !T2 || mode !== 'play' || slappT || !blaNu()) { hallT = 0; return 1; } const [u, v] = stadUV(), [a, b] = W.fran(P.x + l[0], P.z + l[1]), q = stegVid(u, v), r = hjBana(q)[2], m = Math.hypot(a - u, b - v) || 1;
  const fram = ((a - u) * Math.sin(r) + (b - v) * Math.cos(r)) / m, kvar = n === 3 ? HJP.ban[2] + 3.6 - q : stegVid(...W.fran(Tuss.x, Tuss.z)) - q - .7; if (fram < .15 || kvar > 1.3) { hallT = 0; return 1; }
  if ((hallT += dt) > (Tuss.path ? 9 : 5) && n !== 3) { slappT = 6; hallT = 0; } if (hallT > 1.1 && lugnt()) enGang(n === 3 ? 'led3v' : 'ledv', n === 3 ? M.skogen.letaForst : M.skogen.vantaPaTuss); return clamp(kvar / 1.3);
}
const gaBakom = dt => { const k = ledK(dt), v = P.v; P.v *= k; if (k < .5) P.stuck = radd.t = 0; P.step(dt); P.v = v; };
function visaSvamp() { $('say').hidden = true; const [x, z] = W.till(...W.SVAMP); if (P.path || P.dir) { P.stop(); } P.seMot([x, z]); kamera(...W.SVAMP, .6, 3, .95, -.45); return P.do('pick', 1.2, 1, null, () => { if (sk() !== 1) return; card('tuggad', M.skogen.nagonAtit, () => { S.sk = 2; slappSpar(); hud(); save(); newQuest('bla'); kamera(-54, -82, .8, 3.6, .8, -.1); setTimeout(() => sk() === 2 && mode === 'play' && $('card').hidden && say(M.skogen.foljSparen), 3100); }); }); }
function skogStep(dt, t, u, v) {
  const K = T2.skog, h = K.h, g = K.g.visible = (u < -8 || v < -95) && v < -34; K.hg.visible = g || !!Hm; { const m = smooth(-64, -73, v); skogK += (m - skogK) * Math.min(1, dt * 2); } svartStep(dt, t, u, v); T2.berg.g.visible &&= v > -92; if (!g) { if (smyg) slutSmyg(); if (!Hm) return; }
  if (smyg) smygStep(dt); const n = sk(), film = !!smyg, d = (a, b) => Math.hypot(a - u, b - v);
  skimmerStep(dt, t);
  if (!film && !h.lopp && !Hm) { // var hjorten är när ingen scen pågår
    if (!n) { if (h.plats !== -2) { hjStall(K, [...HJORT, .9], { ner: 1, ser: 0, syn: 1, bla: 0, plats: -2, vand: null }); h.N = 1; h.S = 0; } h.ser = v < -58 && Math.sin(t * .5) > .2 ? 1 : 0; h.ner = 1 - h.ser; }
    else if (n === 1 || n === 2) { if (h.plats !== 2) { hjStall(K, W.VANTE, { ner: 0, syn: 0, bla: 1, plats: 2 }); h.a = 2.6; } h.ser = d(h.u, h.v) < 13 ? 1 : 0; h.ner = h.ser ? 0 : .9; }
    else if (n > 3) { if (h.plats !== 4) { hjStall(K, W.SLUTG, { syn: 0, bla: 1, plats: 4 }); h.a = -.5; } const nara = d(h.u, h.v) < 8; h.ser = nara && Math.sin(t * .37) > -.5 ? 1 : 0; h.ner = !nara && Math.sin(t * .23) > 0 ? 1 : 0; }
    else { h.dold = 1; h.plats = n; if (h.syn < .02) h.bla = 0; } }
  if (h.syn > .5 && h.bla > .5 && Math.random() < dt * (h.lopp ? 34 : 6)) blatt(1);
  levaSkog(K, dt, t, { lage: n, film, ringar: !goalNu('bla') || film || mode !== 'play' ? null : n === 1 ? [1] : n === 3 && svT > 0 ? [0, ...W.RING.map((_, i) => i === W.BITEN ? svT > 9 || ringFel.length ? 1.6 : 1.1 : 0)] : null, flykt: smyg?.flykt, biten: smyg?.biten, su: smyg && smyg.ph !== 'visar' ? W.fran(Tuss.x, Tuss.z)[0] : u, sv: smyg && smyg.ph !== 'visar' ? W.fran(Tuss.x, Tuss.z)[1] : v });
  if (!g) return;
  if (v < -70 && Math.random() < dt * 7 * (1 - Sv.k * (1 - .6 * Sv.l))) { const [x, z] = W.till(u + rand(-9, 9), v + rand(-10, 6)), [a, b] = W.fran(x, z); fxA.emit(x, W.botten(a, b) + rand(.3, 2.2), z, rand(-.3, .3), rand(-.05, .2), rand(-.3, .3), 3.6, .13, Math.random() < .5 ? 0x8fe8ff : 0xb8a8ff, .9, 0, 0); } if (v < -72 && mode === 'play' && !film && (owlT -= dt) < 0) { owlT = rand(16, 30); sfx.uggla(.8); }
  if (film || mode !== 'play' || !has('forbi') || luvG || Pm?.task || motet || mysT) return;
  if (!n && v < -64.2 && lugnt() && !Tuss.task) { h.plats = 0; track('bla'); hud(); return borjaSmyg('syn'); }
  if (n > 1 && v < -71 && lugnt() && out('pinne') && enGang('pinskog', M.skogen.pinneTatt(S.luva))) return;
  if (n === 1 && d(...W.SVAMP) < 3.7 && !P.act && $('card').hidden && $('sheet').hidden && !document.querySelector('.fri')) return visaSvamp();
  if (n !== 3) { svT = 0; ringFel = []; } else if (d(...W.SKG[1]) < 5.5) svT += dt;
  if (n === 3 && !P.act && !h.lopp && svT > 1 && d(...W.RING[W.BITEN]) < 1.25) return hittaTuggan();
  if (blaNu() && v < -63 && !Tuss.task && (lugnt() || hallT > 0 && !P.act && $('card').hidden && $('sheet').hidden) && (n !== 3 || svT > 9 || d(...W.SKG[1]) > 6) && !h.lopp) { if ((ledT += hallT > 0 && n !== 3 ? 9 : dt) > 1.6) { ledT = 0; foljTuss(1); } } else ledT = 0;
  if (n === 2 && d(h.u, h.v) < 5.6 && h.syn > .8 && !P.act && $('card').hidden && $('sheet').hidden) { slappSpar(); track('bla'); $('say').hidden = true; return borjaSmyg('chock'); }
  if (n === 3 && d(...W.SKG[1]) < 4.4 && !h.lopp && lugnt()) { if (enGang('ringen2', M.skogen.ringen)) kamera(W.SKG[1][0], W.SKG[1][1], .8, 4.5, .9, -.3); return; }
  if (n === 4 && goalNu('bla') && d(h.u, h.v) < 6.3 && lugnt()) { Tuss.task = null; if (dist(Tuss, P) > 4) Tuss.stall(W.till(u - .9, v - .2)); h.ser = 1; return borjaSmyg('mote'); }
}
// ---------- Skimmer: den blå hjorten följer med uppe vid dammen och i skogen, och lyser i mörkret ----------
const skimBla = (v, nu) => hjT > 0 || v < (nu ? -63 : -66), vidStan = (u, v) => u > -34 && v > -24; // blå i mörkret och när hornen lyser, annars en vanlig brun hjort
const estSkim = () => out('skimmer') && vidSkimmer() ? M.ester.enHjort : M.ester.iSyne;
const vidSkimmer = () => !!Hm && T2.skog.h.syn > .5 && dist(Hm, P) < 7;
function slappSkimmer(hemma) { hjL = hjT = 0; if (!Hm) return; Hm = null; if (T2) { const h = T2.skog.h; h.folj = null; h.lys = 0; if (hemma) h.plats = 4; else Object.assign(h, { dold: 1, syn: 0, plats: -1 }); } hud(); }
function skimFlytt() { Hm.stall(pathSpot(null, 7, 10, 18) || spot(P, 2.4)); Hm.turn(P.x, P.z, 1, 1); T2.skog.h.syn = 0; Hm.bl = skimBla(W.fran(Hm.x, Hm.z)[1]); T2.skog.h.bla = +Hm.bl; }
function ropaSkimmer(tyst) {
  if (!friend('skimmer')) return; if (!svOk() && Sv.k > .05) return vackSkimmer(); if (!iDalen()) return say(M.skimmer.borISkogen); if (vidStan(...stadUV())) return say(M.skimmer.saNaraStaden); P.still = 0; const h = T2.skog.h;
  if (!Hm) { Hm = new Mover(...W.till(h.u, h.v), 4.6); Hm.a = h.a + Math.PI / 4; Object.assign(h, { lopp: null, ga: null, gar: 0, vand: null, ton: 1.5 }); Hm.bl = h.bla > .5; } Hm.hem = Hm.vant = 0; Hm.stop(); if (dist(Hm, P) > 14 || delad(Hm) || h.syn < .1) skimFlytt();
  if (!tyst) vissla(Hm); hud();
}
function skimmerHem() { if (!Hm || Hm.hem) return; const [x, z] = W.till(...W.SLUTG); hjT = 0; if (Math.hypot(Hm.x - x, Hm.z - z) < 22 && Hm.go(x, z, .5)) Hm.hem = 1; else { Hm.hem = 2; const s = pathSpot(Hm, 11, 14, 22); if (s) Hm.go(s.x, s.z, .5); } hud(); }
function sendSkimmer() {
  if (mode !== 'play' || motet || smyg) return; if (kstMal('skimmer')) return hamtaStj(2); if (!iDalen() || !out('skimmer')) return ropaSkimmer(); if (dist(Hm, P) > 12) ropaSkimmer(true); Hm.stop(); if (!svOk()) { Hm.turn(P.x, P.z, 1, 1); sfx.klov(); return say(M.skimmer.spetsar); } hjT = 25; sfx.magic(); blatt(18);
  say(tur(M.skimmer.hornen, S.skn = (S.skn ?? -1) + 1));
}
function skimmerStep(dt, t) {
  const m = Hm, h = T2.skog.h; if (!m) return; if (!friend('skimmer')) return slappSkimmer(); hjT = Math.max(0, hjT - dt); hjL += (+(hjT > 0) - hjL) * Math.min(1, dt * 2.5); const d = dist(m, P); h.dold = 0;
  if (Sv.k > .1 && !m.hem) { if (svOk()) hjT = Math.max(hjT, 1.5); else { skimmerHem(); enGang('skimkant', M.skimmer.tittarEfter); } }
  if (!m.hem && (!iDalen() || vidStan(...stadUV()) || vidStan(h.u, h.v))) { m.hem = 3; m.nej = 0; m.stop(); hjT = 0; sfx.klov(); hud(); if (enGang('skimstad', M.skimmer.stannar)) { save(); if (iDalen() && !P.act) { P.stop(); P.seMot(m); P.do('vanta', 3.6, 1); const [a, b] = stadUV(); kamera(lerp(a, h.u, innerHeight < 480 ? .5 : .78), (b + h.v) / 2 + (innerHeight < 480 ? 1.6 : 0), 1, 3.6, .84, -.12); } } }
  { const nu = m.hem === 1 || skimBla(h.v, m.bl); if (nu !== m.bl) { m.bl = nu; if (h.syn > .5) { sfx.magic(); blatt(8); if (!nu && !m.hem && lugnt()) enGang('skimbrun', M.skimmer.vanligHjort); } } h.bla = clamp(h.bla + (nu ? dt : -dt) * .8); }
  if (m.hem === 3) { // vid staden: stannar, tittar efter pojken, vänder och går hemåt
    m.v = 2.6; if ((m.nej += dt) < 1.7) m.turn(P.x, P.z, dt, 4); else if (!m.vant) { m.vant = 1; m.go(...W.till(-57.6, -17.6), .5) || m.go(...pinHemma(), .6); } else if (!m.path || d > 15 || m.nej > 14) { h.dold = 1; if (h.syn < .02) return slappSkimmer(); } }
  else if (m.hem) { m.v = 2.4; if (m.hem === 1 && !m.path) return slappSkimmer(1); if (m.hem === 2 && (!m.path || d > 11)) { h.dold = 1; if (h.syn < .02) return slappSkimmer(); } }
  else if (Sv.scen && Sv.scen < .9) m.turn(P.x, P.z, dt, 4); // kommer snart springande ur mörkret
  else if (Fl.t) { }
  else if (Kl.hj) hjStj(m, dt);
  else { if (d > 17 || delad(m)) skimFlytt(); else if (d > 3.7 && (!m.path || (m.re = (m.re || 0) - dt) < 0)) { // helst bredvid eller bakom pojken, aldrig mellan honom och kameran
      m.re = .5; const [pu, pv] = W.fran(P.x, P.z), q = P.a - Math.PI / 4, k = [[2.3, -.7], [-2.3, -.7], [1.5, -1.9], [-1.5, -1.9], [2.5, .5], [-2.5, .5]].map(([a, b]) => { const [x, z] = W.till(pu + a, pv + b); return [x, z, W.blocked(x, z) * 50 + Math.hypot(x - m.x, z - m.z) * .5 + Math.max(0, a * Math.sin(q) + b * Math.cos(q)) * 1.5]; }).sort((a, b) => a[2] - b[2])[0]; m.go(k[0], k[1], .4); }
    m.v = d < 5 ? Math.max(1.5, P.sp * 1.05) : 5.3; if (!m.path) m.turn(P.x, P.z, dt, 2); if (d < 1.5 && !m.path) { const e = (1.5 - d) * 3 * dt / (d || 1); [m.pos.x, m.pos.z] = W.slide(m.x, m.z, m.x + (m.x - P.x) * e, m.z + (m.z - P.z) * e, m.r); } }
  Fl.t && !m.hem || m.step(dt); [h.u, h.v] = W.fran(m.x, m.z); m.lugn = m.path || P.sp > .3 ? 0 : (m.lugn || 0) + dt; const bet = !Kl.hj && m.lugn > 7 && Math.sin(t * .35) > 0 && !hjT; Object.assign(h, { a: m.a - Math.PI / 4, folj: m.sp, plats: 5, lys: hjL, ner: bet ? .95 : 0, ser: !m.path && !bet ? 1 : 0, tugg: +bet });
}
function hittaTuggan() { const [u, v] = W.RING[W.BITEN], [p, q] = W.till(u, v); P.stop(); P.seMot([p, q]); T2.skog.ring[W.BITEN].s = .8; S.sk = 4; slappSpar(); P.do('pick', .8, 1); sfx.magic(); burst(p, W.botten(u, v) + .5, q, 0x8fe8ff); hud(); save(); kamera(-45, -94.5, .8, 4, .85, 0); say(M.skogen.harArTuggan); }
function ringTap(i) { const [u, v] = W.RING[i], a = Math.atan2(u - W.SKG[1][0], v - W.SKG[1][1]), [x, z] = W.till(u + Math.sin(a) * .85, v + Math.cos(a) * .85), [p, q] = W.till(u, v); if (!P.go(x, z, .35, () => { P.seMot([p, q]); const r = T2.skog.ring[i]; r.s = .8; if (i !== W.BITEN) { ringFel.includes(i) || ringFel.push(i); sfx.blubb(); return say(sk() > 3 ? M.skogen.lyser : tur(M.skogen.helSvamp, i)); }
  if (sk() !== 3) return say(M.skogen.harAtHjorten); hittaTuggan(); })) sfx.no(); }
function skogTap(c) { if (sk() < 1) return; kallTap(c); if (has('svart')) { const [a, y, b] = T2.svart.lager.l, [x, z] = W.till(a, b); if (dist({ x, z }, P) < 16) c(x, y - .2, z, 48, vidLyktan); if (vidTjarn() && !Fl.t && flot()) { const f = T2.svart.F.position, [p, q] = W.till(f.x, f.z); for (const h of [.2, 1]) c(p, f.y + h, q, 56, () => flot() === 2 ? akFlotten() : vidFlotten()); } } if (!svOk() && T2.svart.h.k > .1) { const { u, v } = T2.svart.h, [x, z] = W.till(u, v); c(x, W.botten(u, v) + 1.6, z, 64, vackSkimmer); } const nar = (u, v) => { const [x, z] = W.till(u, v); return dist({ x, z }, P) < 24 ? [x, W.botten(u, v), z] : null; }; let q; if (q = nar(...W.SVAMP)) c(q[0], q[1] + .5, q[2], 42, () => near2({ x: q[0], z: q[2] }, 1.5, () => sk() === 1 ? P.act || visaSvamp() : say(M.skogen.storTugga))); W.RING.forEach((r, i) => { if (sk() > 1 && (q = nar(...r))) { const [x, y, z] = q; c(x, y + .45, z, 30, () => ringTap(i)); } });
  const h = T2.skog.h; if (has('bla') && (q = nar(h.u, h.v))) { const [x, y, z] = q; c(x, y + 1.3, z, Hm ? 34 : 54, () => near2({ x, z }, 1.7, () => { P.do('pet', 1.2, 1); sfx.klov(); blatt(12); hearts(V(x, y + 1.2, z)); say(Hm ? Hm.bl ? M.skimmer.varm : M.skimmer.mjuk : M.skimmer.hej); if (!Hm) ropaSkimmer(true); })); } }
// ---------- Den svarta skogen: glimmern tar slut, pulvret blinkar bara till, och man får komma på själv vem som lyser i mörkret ----------
// k: hur mörkt, l: hur mycket Skimmer och blommorna lyser upp, blom: ljus från utslagna blommor intill, s: meter längs stigen, t: tid i mörkret, steg: hur mycket hjälp man har fått
const Sv = { k: 0, l: 0, blom: 0, s: 0, t: 0, steg: 0, hint: -1, n: 0, blink: 0, bl: 0, scen: 0, slut: 0, vag: 99, pl: 0, varm: 0, fynd: 0, gar: 0, oppna: new Set() }, svOk = () => has('svart') || S.sv > 0, SVTIPS = ['skimkant', 'sv1', 'sv2', 'sv3', 'sv4', 'sv5', 'sv6', 'svstopp', 'svslut', 'gul1', 'gul2', 'gul3', 'gul4', 'pinskarf', 'flott1', 'flott2', 'flott3', 'flott4'], SVSTOPP = langs(...W.SVST[W.SVN]);
const ogon = [-1, 1, -1, 1].map(() => { const q = G.glow(0xffb44a, .3, 0); q.visible = false; scene.add(q); return q; });
function svBort() { S.sv = 0; S.blom = []; glom(...SVTIPS); Object.assign(Sv, { t: 0, steg: 0, hint: -1, n: 0, scen: 0, slut: 0, vag: 99, bl: 0, fynd: 0, gar: 0 }); S.flotte = Sv.pin = 0; flSlut(); Sv.oppna.clear(); slappSpar(); }
function pulverBlink() { // mörkret är för tjockt. Nypan räknas inte
  if (Sv.blink > 0 || Sv.scen || P.act) return; if (hjL > .4 || Sv.blom > .5) return say(M.svarta.ljustHar); if (!doser()) return say(M.svarta.pasenTom);
  Sv.blink = .95; stro = .75; sfx.lys(); setTimeout(sfx.flap, 620); for (let i = 0; i < 20; i++) fxA.emit(P.x + rand(-.2, .2), P.pos.y + 1.8, P.z + rand(-.2, .2), rand(-1.1, 1.1), rand(.4, 1.8), rand(-1.1, 1.1), rand(.3, .7), .15, i % 3 ? 0xfff0a8 : 0x8dffe6, 1, -1.6);
  const n = Sv.bl++; setTimeout(() => { if (Sv.k > .3 && !Sv.scen) say(n % 2 ? M.svarta.baraEttBlink : M.svarta.slocknade); }, 900);
}
function vackSkimmer() { // man kom på det: Skimmer kommer springande ur mörkret med lysande horn
  if (mode !== 'play' || Sv.scen || svOk() || P.act && P.act.type !== 'vanta') return; S.sv = 1; W.berg(stigOppen()); const h = T2.skog.h, [a, b] = svVid(Math.min(SVL - 1, Sv.s + 12)), dit = W.till(a, b); if (!Hm) Hm = new Mover(...dit, 4.6); Hm.stall(dit); Hm.turn(P.x, P.z, 1, 1); Object.assign(Hm, { hem: 0, vant: 0, bl: true, re: 0 });
  Object.assign(h, { u: a, v: b, a: Hm.a - Math.PI / 4, lopp: null, ga: null, gar: 0, vand: null, ton: 1.5, dold: 0, syn: 0, bla: 1, plats: 5 }); hjT = 4; hjL = 0; P.stop(); P.seMot(dit); P.do('vanta', 9, 1); Sv.scen = .01; Sv.fram = 0; $('say').hidden = true; vissla(Hm); setTimeout(() => sfx.hov(.8), 500); setTimeout(() => sfx.hov(1), 1400);
  hud(); save();
}
// ---------- Det gula ljuset: Alvas lykta ----------
function gulaLjuset(K, dt, t, u, v, L) { // långt borta är det bara en prick i bildens kant, åt rätt håll. Den växer när man närmar sig
  const G2 = K.G, fore = Av.lage === 'fore' && !Kl.mote && W.fran(Av.m.x, Av.m.z), [a, y, b] = fore ? [fore[0], Av.m.pos.y + 1, fore[1]] : K.lager.l, x = a - u, z = b - v, hx = innerWidth > innerHeight ? 7.4 : 3.1, f = Math.min(1, hx / Math.max(.01, Math.abs(x)), 5 / Math.max(.01, Math.abs(z))), mal = fore ? f < 1 ? .8 * Sv.k : 0 : has('svart') && !has('ljuset') && f < 1 && !Fl.syn && !Pm?.task?.flott ? smooth(HALVA - 9, HALVA - 3, L) * Sv.k : 0; G2.k += (mal * (.72 + .28 * Math.sin(t * 2.3) * Math.sin(t * .9 + 1)) - G2.k) * Math.min(1, dt * 3);
  G2.s = lerp(.75, 2.2, f ** 1.5); G2.u = u + x * f; G2.v = v + z * f - 2.6 * (1 - f); G2.y = lerp(P.pos.y + 1.3, y, f);
}
function motLjuset(K, u, v, L) {
  if (Math.hypot(u - K.lager.l[0], v - K.lager.l[2]) < 6 && Math.random() < stegDt * 5) { const [x, z] = W.till(K.lager.kasa[0], K.lager.kasa[2]); fxN.emit(x, K.lager.kasa[1], z, rand(-.03, .03), rand(.2, .35), rand(-.03, .03), 1.7, .16, 0xe8e0d8, .3, .02, .1); }
  if (has('ljuset')) return; const d = Math.hypot(u - W.ALVG[0], v - W.ALVG[1]);
  if (d < 2.3 && mode === 'play' && !P.act && $('card').hidden && $('sheet').hidden) { $('say').hidden = true; slappSpar(); P.stop(); P.do('vanta', 30, 1); Sv.fynd = .01; return; } if (!flot() && S.tips.includes('gul1') && mode === 'play' && !P.act && $('card').hidden && $('sheet').hidden && flottTal(u, v)) return; if (!lugnt()) return;
  if (L > HALVA - 4 && enGang('gul1', M.ljuset.gultLjus)) { kamera(u + 2.4, v - .6, 1, 3.4, .9, 0); const [x, z] = W.till(...W.ALVG); P.seMot([x, z]); return setTimeout(() => goalNu('ljuset') && iDalen() && mode === 'play' && newQuest('ljuset'), 3600); }
  if (S.tips.includes('gul1') && flottTal(u, v)) return;
  if (over() && S.tips.includes('gul1') && !Tuss.task && enGang('gul2', M.ljuset.blabarssoppa)) { const [x, z] = W.till(W.ALVG[0] - .5, W.ALVG[1] + .2); return Tuss.seek({ id: -9, kind: 'spar', x, z, y: heightAt(x, z) }); }
  if (L > HALVA + 26) enGang('gul3', M.ljuset.vemsLykta);
}
function lyktScen(K, dt) { // först lyktan och teckningen, sedan ljuset som går vidare
  const [a, , b] = K.lager.l, A2 = K.A; P.still = 0; if (!P.act) P.do('vanta', 30, 1);
  if (Sv.fynd) { const o = Sv.fynd, s = Sv.fynd += dt, [x, z] = W.till(a + .5, b); P.turn(x, z, dt, 4); kamera(a + .4, b + .9, .7, .6, .95, -.3); if (o < .8 && s >= .8) sfx.magic(); if (s < 2.6 || Sv.kort) return; Sv.kort = 1;
    return card('alvlykta', M.ljuset.alvasLykta, () => card('teckning', M.ljuset.teckningen, () => { Sv.fynd = Sv.kort = 0; Sv.gar = .01; finish(goal('ljuset')); S.glim = 100; tired = false; for (const q of K.blom) Sv.oppna.add(q.i); hud(); save(); })); }
  const o = Sv.gar, s = Sv.gar += dt, f = clamp((s - 3.1) / 6.2), nar = q => o < q && s >= q; A2.k = s > 3.1 ? smooth(0, .12, f) * smooth(1, .8, f) * (.45 + .55 * (Math.sin(f * 17) > -.55)) : 0; [A2.u, A2.v] = klVid(1.2 + f * 8.8); A2.y = W.botten(a, b) + 1.2 + Math.abs(Math.sin(s * 4.2)) * .12;
  kamera(a + 2.4, b - 1.6, 1, .6, .95, -.05); { const [x, z] = W.till(A2.u, A2.v); P.turn(x, z, dt, 3); if (!Tuss.path) Tuss.turn(x, z, dt, 4); }
  if (nar(3.4)) { document.querySelector('.fri')?.remove(); say(M.ljuset.ettTill); } if (nar(5.2)) sfx.woof();
  if (nar(9.6)) { A2.k = 0; say(M.ljuset.vantaAlva); } if (s > 10.4) { Sv.gar = 0; Kl.s = 10; P.act = null; kino.t = 0; hud(); save(); nasta('alva', 300); }
}
// ---------- Den svarta tjärnen: Pinne simmar efter Alvas flotte, och alla åker över tillsammans ----------
// flot: 0 inte sedd, 1 på andra sidan, 2 hämtad. Fl.t: tid ombord, bog: flotten är på släp, syn: första gången man ser den, k: var på vägen den är (0 hitom, 1 bortom)
const Fl = { lampa: 0, t: 0, bog: 0, syn: 0, k: 1, ljus: 0, pin: 0, still: 0, sen: null }, over = () => stadUV()[0] > W.KARR.u, flot = () => has('ljuset') || iDalen() && over() ? 2 : S.flotte || 0;
const flPa = () => !!(Fl.t || Fl.syn || Pm?.task?.flott && Pm.task.ph !== 'dit' && Pm.task.ph !== 'till'); // det händer något på tjärnen
const vidTjarn = () => { if (!iDalen() || !has('svart')) return false; const [u, v] = stadUV(); return u > 2 && W.dKarr(u, v) < 5; }, iMork = () => Sv.k > .1 && !Sv.scen, delad = m => { if (!vidTjarn() && !(has('svart') && iDalen() && over())) return false; return W.fran(m.x, m.z)[0] > W.KARR.u !== over(); };
function flSlut() { if (Fl.t) { satt = null; if (P.act?.type === 'vanta') P.act = null; } flLand = null; Fl.t = Fl.bog = Fl.syn = 0; if (T2) T2.svart.rep.visible = false; }
function flottTal(u, v) {
  if (over()) return false; const nara = Math.hypot(u - W.FLOT.a[0], v - W.FLOT.a[1]) < 2.6, n = flot(); if (!nara) { Fl.still = 0; return false; }
  if (!n) { S.flotte = 1; Fl.syn = .01; slappSpar(); P.stop(); P.do('vanta', 20, 1); track('ljuset'); hud(); save(); sfx.blubb(); say(M.ljuset.tjarnen); return true; }
  Fl.still += stegDt; if (n === 1 && !Pm?.task && Fl.still > 7) return enGang('flott1', M.ljuset.tryckPinne); if (n === 2 && Fl.still > 8) return enGang('flott2', M.ljuset.tryckFlotten); return false;
}
function vidFlotten() { // Pinne simmar över, tar repet och drar hem flotten
  if (!P.go(...W.till(...W.FLOT.a), .7, () => { if (flot() !== 1 || Pm?.task || Fl.t) return; const { a, A, B, d } = W.FLOT, m = (s, [u, v]) => [u + d[0] * s, v + d[1] * s]; track('ljuset'); peka(...B); say(M.ljuset.simmaPinne); if (!Tuss.task) Tuss.go(...W.till(a[0] - .6, a[1] + .8), .3);
    pinUppgift({ flott: 1, start: m(.6, a), way: [A, m(-1.95, B)], sim: 1, se: [W.KARR.u - .2, W.KARR.v, .8, W.KARR.y + .4, -.12], dur: 1.1, mot: B, klar: () => { Fl.bog = 1; sfx.plask(.5); }, hemma: () => { Fl.bog = 0; S.flotte = 2; sfx.fan(); hearts(Pm.pos); hud(); save(); say(S.luva ? M.ljuset.mossanTorr : M.ljuset.braSimmat); } }); })) sfx.no();
}
function akFlotten(sen) { // sen: det man skulle göra på andra sidan
  if (Fl.t || Fl.syn || P.act || Pm?.task || flot() !== 2) return; const s = over() ? 1 : 0; if (!P.go(...W.till(...(s ? W.FLOT.b : W.FLOT.a)), .6, () => {
    if (Fl.t || P.act || Pm?.task) return; slappSpar(); Tuss.stop(); Tuss.lek = Tuss.task = null; $('say').hidden = true; if (friend('pinne')) { if (!Pm) ropaPinne(true); Pm.hem = 0; Pm.stop(); } if (Hm && !Hm.hem) Hm.stop();
    P.do('vanta', 60, 1); const f = m => m && [...W.fran(m.x, m.z), m.pos.y]; Object.assign(Fl, { t: .01, s, sen, p0: f(P), t0: f(Tuss), q0: f(Pm), h0: Hm && !Hm.hem ? f(Hm) : null, pin: 0, rt: 0, ht: 0 }); flLand = W.till(...(s ? W.FLOT.a : W.FLOT.b)); sfx.step(false); })) sfx.no();
}
function flottStep(dt, t, u, v) {
  const K = T2.svart, F = K.F, { A, B: BB, a, b, d, L } = W.FLOT, y0 = W.KARR.y, ry = Math.atan2(d[0], d[1]); if (Fl.bog && !Pm?.task?.flott) Fl.bog = 0; Fl.ljus += ((has('svart') ? smooth(4.6, 2, u > 2 ? W.dKarr(u, v) : 99) : 0) * Math.min(1, Sv.k * 2) - Fl.ljus) * Math.min(1, dt * 1.8); if (Fl.ljus < .004) Fl.ljus = 0; Fl.lampa += ((flPa() ? 1 : 0) - Fl.lampa) * Math.min(1, dt * 2.6); if (Fl.lampa < .004) Fl.lampa = 0;
  if (!Fl.t && u > 4 && W.dKarr(u, v) < -.25) { const l = over() ? b : a; for (const [m, q] of [[P, 0], [Tuss, over() ? .8 : -.8]]) m.stall(W.till(l[0] + d[0] * q, l[1] + d[1] * q)); return; } // sparat där vattnet numera ligger: upp på stranden
  // stjärnorna i vattnet, hornens ljus och den gula lyktan speglar sig
  { const h = T2.skog.h, x = clamp(h.u, W.KARR.u - 3.6, W.KARR.u + 3.6); K.R.uS.value.set(x, h.v + 1.2, Hm && !Hm.hem ? hjL * h.syn * smooth(6, 1.5, W.dKarr(h.u, h.v)) : 0); K.R.uG.value.set(BB[0] + .5, BB[1] - 2.6, Sv.k * (.8 + .2 * Math.sin(t * 2.1))); }
  if (Fl.syn) { const o = Fl.syn, s = Fl.syn += dt; if (!P.act) return void (Fl.syn = 0); { const [x, z] = W.till(...BB); P.turn(x, z, dt, 4); } kamera(W.KARR.u + .3, W.KARR.v, .9, .6, .92, 0); if (o < 1 && s >= 1 && friend('pinne') && !out('pinne')) ropaPinne(true);
    if (o < 4.9 && s >= 4.9) say(M.ljuset.kanDuHamta); if (s > 7.6) { Fl.syn = 0; P.act = null; kino.t = 0; hud(); } }
  const TID = 7.4, s = Fl.t, e = clamp((s - 1.15) / TID), g = e * e * (3 - 2 * e);
  if (s) Fl.k = Fl.s ? 1 - g : g; else if (Fl.bog) { const [pu, pv] = W.fran(Pm.x, Pm.z); Fl.k = Math.min(Fl.k, clamp(((pu - A[0]) * d[0] + (pv - A[1]) * d[1] + 1.95) / L)); } else Fl.k = flot() < 2 ? 1 : +(u > W.KARR.u && v < -105);
  const k = Fl.k, fu = lerp(A[0], BB[0], k), fv = lerp(A[1], BB[1], k), rorlig = s || Fl.bog ? 1 : .5, fy = y0 + Math.sin(t * 1.3) * .018 * rorlig; F.position.set(fu, fy, fv); F.rotation.set(Math.sin(t * 1.1) * .014 * rorlig, ry, Math.sin(t * .83 + 1) * .02 * rorlig);
  K.rep.visible = !!Fl.bog && Pm?.task?.ph !== 'till'; if (K.rep.visible) { const p = V(fu - d[0] * 1.3, fy + .14, fv - d[1] * 1.3), h = pinM.head.getWorldPosition(V(0, 0, 0)), [hu, hv] = W.fran(h.x, h.z), q = V(hu, h.y - .02, hv), r = q.clone().sub(p), l = r.length(); K.rep.position.copy(p).lerp(q, .5); K.rep.scale.set(1, l, 1); K.rep.quaternion.setFromUnitVectors(V(0, 1, 0), r.normalize()); }
  if (!s) return; if (!P.act || mode !== 'play') return flSlut();
  // ---- ombord
  Fl.t += dt; const nar = q => s < q && s + dt >= q, ned = 1.15 + TID + .1, slut = ned + 1, rk = Fl.s ? -1 : 1, rikt = [d[0] * rk, d[1] * rk], land = Fl.s ? a : b, sida = [d[1], -d[0]], va = Math.atan2(rikt[0], rikt[1]) + Math.PI / 4, iv = (p, q, k2) => p + (q - p) * k2; P.still = 0; P.stop();
  const ryt = (p0, sits, dr, a0, mal) => { const c = Math.cos(ry), n = Math.sin(ry), zz = sits[2] * rk, xx = sits[0] * rk, su = fu + xx * c + zz * n, sv2 = fv - xx * n + zz * c, sy = fy + sits[1], q = smooth(a0, a0 + .7, s), r = smooth(ned + a0 * .6, ned + a0 * .6 + .65, s), hb = Math.sin(q * Math.PI) * .45 + Math.sin(r * Math.PI) * .45, x = iv(iv(p0[0], su, q), mal[0], r), z = iv(iv(p0[1], sv2, q), mal[1], r), gy = W.botten(mal[0], mal[1]); return [x, z, iv(iv(p0[2], sy, q), gy, r) + hb, q * (1 - r)]; };
  { const [x, z, y, w] = ryt(Fl.p0, [SITS2.jag[0], .16, SITS2.jag[2]], 0, .1, land), [X, Z] = W.till(x, z); P.pos.set(X, y, Z); P.turn(X + Math.sin(va), Z + Math.cos(va), dt, 6); satt = w > .7 ? { x: X, z: Z, n: [Math.sin(va), Math.cos(va)], u: [1, 0] } : null; sitsY = fy + SITS2.jag[1] - .7; if (!satt) B.r.position.copy(P.pos); else B.r.position.set(X, iv(y, sitsY, sattK), Z); }
  { const [x, z, y] = ryt(Fl.t0, SITS2.tuss, 0, .45, [land[0] + rikt[0] * .5 + sida[0] * -.8, land[1] + rikt[1] * .5 + sida[1] * -.8]), [X, Z] = W.till(x, z); Tuss.stop(); Tuss.task = Tuss.lek = null; Tuss.pos.set(X, y, Z); Tuss.idle = 5; Tuss.turn(X + Math.sin(va), Z + Math.cos(va), dt, 7); D.r.position.copy(Tuss.pos); D.r.rotation.y = Tuss.a; }
  const gaTill = (m, x, z, y, vv) => { const [X, Z] = W.till(x, z), l = Math.hypot(X - m.x, Z - m.z), sp = l / Math.max(dt, .001); if (l > .002) m.turn(X, Z, dt, 7); m.pos.set(X, y, Z); m.sp += (Math.min(vv, sp) - m.sp) * Math.min(1, dt * 6); m.ph += m.sp * dt * (m.stride || 2.3); };
  if (Pm && Fl.q0) { const q = smooth(.5, 1.7, s), r = smooth(ned - .2, slut, s), bak = [fu - rikt[0] * 1.72, fv - rikt[1] * 1.72], x = iv(iv(Fl.q0[0], bak[0], q), land[0] - rikt[0] * .1 + sida[0] * .9, r), z = iv(iv(Fl.q0[1], bak[1], q), land[1] - rikt[1] * .1 + sida[1] * .9, r), h = W.botten(x, z), blot = h < y0 - .18; Fl.pin = +blot; gaTill(Pm, x, z, Math.max(h, blot ? y0 - .2 : h), 3); if (q > .9 && r < .1) Pm.turn(Pm.x + Math.sin(va), Pm.z + Math.cos(va), dt, 20); }
  if (Hm && Fl.h0) { const q = smooth(.2, 2.6, s), r = smooth(ned - 1.4, slut - .1, s), f = clamp(g + .1), n = Fl.s ? 1 - f : f, vx = iv(a[0], b[0], n) + sida[0] * 2.5, vz = iv(a[1], b[1], n) + sida[1] * 2.5, x = iv(iv(Fl.h0[0], vx, q), land[0] + rikt[0] * 1.5 + sida[0] * 1, r), z = iv(iv(Fl.h0[1], vz, q), land[1] + rikt[1] * 1.5 + sida[1] * 1, r), vatt = W.dKarr(x, z) < .1; gaTill(Hm, x, z, vatt ? y0 : W.botten(x, z), 2); hjT = Math.max(hjT, 2); if (vatt && (Fl.ht -= dt) < 0) { Fl.ht = .42; K.ring(x + rand(-.2, .2), z + rand(-.2, .2)); sfx.klov(.5); for (let i = 0; i < 3; i++) { const [X, Z] = W.till(x, z); fxA.emit(X + rand(-.3, .3), y0 + .05, Z + rand(-.3, .3), rand(-.3, .3), rand(.3, .8), rand(-.3, .3), .9, .09, 0x8fd8ff, .8, -.6); } } }
  if (e > 0 && e < 1 && (Fl.rt -= dt) < 0) { Fl.rt = .8; K.ring(fu - rikt[0] * 1.6, fv - rikt[1] * 1.6); sfx.plask(.13); } kamera(fu + sida[0] * .7, fv + sida[1] * .7, .9, .5, .9, -.02);
  if (nar(2.4)) { const f = Hm && Fl.h0 && enGang('flott3', M.ljuset.paVattnet); if (!f && !enGang('flott4', M.ljuset.stjarnorna) && Math.random() < .5) say(M.ljuset.knuffaPa); } if (nar(5.9)) enGang('flott4', M.ljuset.ochStjarnorna);
  if (nar(ned)) sfx.plask(.3); if (s > slut) { satt = null; sattK = Math.min(sattK, .3); P.act = null; flLand = null; kino.t = 0; Fl.t = 0; P.pos.y = heightAt(P.x, P.z); if (Hm && Fl.h0) Hm.stop(); Tuss.idle = 0; sfx.bark(); hud(); save(); const f = Fl.sen; Fl.sen = null; f?.(); }
}
// tryck på marken eller vattnet på andra sidan: då är det flotten man vill åka med
function flottTap(x, z) { if (!vidTjarn()) return false; const [u, v] = W.fran(x, z), vatten = W.dKarr(u, v) < .1, n = flot(); if (u < 2 || v > -105 || !vatten && u > W.KARR.u === over()) return false; if (n === 2) akFlotten(); else if (n === 1 && !Pm?.task) vidFlotten(); else return false; return true; }
function vidLyktan() { const [u, v] = W.ALVG, [x, z] = W.till(u, v); near2({ x, z }, .8, () => { const [a, b] = W.till(T2.svart.lager.l[0], T2.svart.lager.l[2]); P.seMot([a, b]); if (!has('ljuset')) return; say(tur(M.ljuset.vidLyktan, Sv.ln = (Sv.ln ?? -1) + 1)); }); }
function svartStep(dt, t, u, v) {
  const K = T2.svart, L = (Sv.s = langs(u, v)), inne = has('bla') && v < -98 && W.dSkog(u, v) > -1.5, mal = inne ? smooth(4.8, 11, L) * (1 - Kl.vak * lerp(.5, .94, smooth(24, 9, W.dKalla(u, v)))) : 0, spel = mode === 'play'; K.g.visible = v < -84; Sv.k += (mal - Sv.k) * Math.min(1, dt * 2.4); if (Sv.k < .001) Sv.k = 0; if (!K.g.visible) { Sv.k = Sv.varm = Kl.ljus = 0; T2.kalla.g.visible = false; ogon.forEach(q => q.visible = false); return; }
  const O = Sv.oppna; if (!O.size) { const d = has('ljuset') ? 2 : has('svart') ? 1 : 0; for (const b of K.blom) if (b.del <= d) O.add(b.i); S.blom?.forEach(i => K.blom[i] && O.add(i)); }
  const h = T2.skog.h, lys = Hm && !Hm.hem && hjL > .3 && h.syn > .4; // där Skimmer går med lysande horn slår blommorna ut
  if (lys && Sv.k > .05 || Sv.vag < 99) { let n = 0; if (Sv.vag < 99) Sv.vag -= dt * 15; for (const b of K.blom) if (!O.has(b.i) && (lys && Math.hypot(b.u - h.u, b.v - h.v) < 3.5 || b.del === 1 && b.l > Sv.vag)) { O.add(b.i); n++; const [x, z] = W.till(b.u, b.v); for (let i = 0; i < 4; i++) fxA.emit(x, b.y + .5, z, rand(-.3, .3), rand(.2, .8), rand(-.3, .3), rand(.8, 1.5), .1, [0x8fd8ff, 0xc8a8ff, 0x8fffe0][b.f], .9, -.1); } if (n) { if ((Sv.pl -= dt) < 0 || n > 1) { Sv.pl = .12; sfx.klov(.9); } S.blom = [...O]; Sv.spara = 1; } } if (Sv.spara && (Sv.spara -= dt) <= 0) { Sv.spara = 0; save(); }
  let nb = 99; if (Sv.k > .01) for (const b of K.blom) if (b.k > .5) nb = Math.min(nb, Math.hypot(b.u - u, b.v - v)); Sv.blom += (smooth(4.4, 2.2, nb) - Sv.blom) * Math.min(1, dt * 2.5); { const q = smooth(8, 4, Math.hypot(K.lager.l[0] - u, K.lager.l[2] - v)); Sv.varm += (q - Sv.varm) * Math.min(1, dt * 2); if (Sv.varm < .005) Sv.varm = 0; const m = Math.max(.62 * Sv.blom, .8 * Sv.varm, .8 * Av.nara, .9 * Kl.ljus, .5 * Fl.ljus, lys ? hjL * smooth(11, 5, Math.hypot(h.u - u, h.v - v)) : 0); Sv.l += (m - Sv.l) * Math.min(1, dt * 2.2); }
  // bara ögonen syns på Tuss, som håller sig vaken och tittar ditåt pojken står
  if (spel && Sv.k > .4 && Sv.l < .3 && !Tuss.path && !Tuss.task) { Tuss.idle = Math.min(Tuss.idle, 12); const [a, b] = W.fran(Tuss.x, Tuss.z); Tuss.turn(...W.till(a + clamp(u - a, -1, 1) * 1.4, b + 2.4), dt, 3); }
  { const a = Sv.k * (1 - Sv.l); ogon.forEach((q, i) => { const p = i > 1; q.visible = a > .05 && (p ? !!Pm && !Pm.hem && t % 4.3 > .14 : !D.lids.visible); if (!q.visible) return; q.position.set((i % 2 ? 1 : -1) * .067, p ? .07 : .11, p ? .12 : .15); if (p) q.scale.setScalar(.2); (p ? pinM : D).head.localToWorld(q.position); q.material.opacity = a * .95; }); }
  const H = K.h; if (Sv.hint >= 0) { const f = (Sv.hint += dt) / 4.2, [, , r] = svVid(L); H.k = Sv.scen ? 0 : Math.sin(Math.min(1, f) * Math.PI) ** .7; H.u = u + Math.sin(r) * 1.5 - .6 + f * 3.4; H.v = v - 4.5 - Math.sin(f * 3) * .7; if (f >= 1 || svOk()) { Sv.hint = -1; H.k = 0; } } gulaLjuset(K, dt, t, u, v, L); levaSvart(K, dt, t, { oppna: O }); kallStep(dt, t, u, v);
  flottStep(dt, t, u, v); if (!spel) return; if (Fl.t || Fl.syn) return; if (Sv.k < .02) Sv.pin = 0; else if (Sv.k > .1 && !Sv.pin && friend('pinne') && !Sv.scen) { Sv.pin = 1; if (!out('pinne')) ropaPinne(true); }
  if (Sv.k > .1 && hall.pa && lugnt() && enGang('pinskarf', M.svarta.halsduken)) return; if (Sv.k > .3 && S.mys && !mysT) mysBort();
  if (Sv.scen) { const s = Sv.scen += dt, d = Hm ? dist(Hm, P) : 0; if (!Hm) { Sv.scen = 0; P.act = null; return; } P.turn(Hm.x, Hm.z, dt, 5); kamera(lerp(u, h.u, .42), lerp(v, h.v, .42), 1.1, .6, .9, 0); if (!Sv.fram && (d < 4.4 || s > 6.5)) { Sv.fram = s; sfx.magic(); blatt(26); hearts(Tuss.pos); say(M.svarta.skimmer); } if (Sv.fram && s > Sv.fram + 2.4) { Sv.scen = 0; P.act = null; hud(); } return; }
  if (Sv.fynd || Sv.gar) return lyktScen(K, dt);
  if (Sv.slut) { const s = Sv.slut += dt; kamera(W.SVG[0], W.SVG[1], 1, .6, .7, .15); if (s > 1 && Sv.vag === 99) { Sv.vag = HALVA + 2; sfx.magic(); } if (s > 4.6) { Sv.slut = 0; Sv.vag = 99; P.act = null; card('skimmer', M.svarta.skogenVaknar, () => { finish(goal('svart')); S.glim = 100; tired = false; hud(); save(); }); } return; }
  if (Sv.k < .05) { if (Sv.t) { Sv.t = Math.min(Sv.t, 9); if (Sv.steg && !svOk()) { Sv.steg = 0; hud(); } } return; }
  if (S.lys > 0 && Sv.k > .4 && !lys) { S.lys = 0; sfx.flap(); hud(); say(M.svarta.pulvretSlocknade); return; }
  if (svOk()) {
    if (lys && lugnt() && Sv.k > .3 && O.size > 2 && enGang('sv6', M.svarta.blommorna)) return;
    if (!has('svart') && lys && lugnt() && Math.hypot(u - W.SVG[0], v - W.SVG[1]) < 2.4 && dist(Hm, P) < 8) { P.stop(); P.do('vanta', 9, 1); Sv.slut = .01; } if (has('svart')) motLjuset(K, u, v, L); return; }
  if (Sv.k > .6) Sv.t += dt; const T = Sv.t; if (T > 13 && Sv.hint < 0 && (Sv.n -= dt) <= 0) { Sv.n = 6.5; Sv.hint = 0; sfx.hov(.55); if (!Sv.steg) Sv.steg = 1; } if (T > 30 && Sv.steg < 2) { Sv.steg = 2; hud(); }
  if (!lugnt()) return; if (Sv.k > .3 && enGang('sv1', M.svarta.morkt)) return; if (T > 2.5 && enGang('sv2', M.svarta.handen)) return setTimeout(sfx.woof, 900);
  if (Sv.steg && Sv.hint > .8 && enGang('sv3', M.svarta.hovar)) return; if (T > 31 && enGang('sv4', M.svarta.vemLyser)) return; if (T > 60 && enGang('sv5', M.svarta.skaViRopa)) return;
  if (L > SVSTOPP - .9 && T > 4) enGang('svstopp', M.svarta.inteLangre);
}
// ---------- Stjärnkällan: Alva går före med lyktan, visar källan och följer sedan med hem till gläntan ----------
// Av: Alva. f: figuren, m: var hon är, nara: hur mycket lyktan lyser upp här (0-1), styr: en scen bestämmer var hon går, tove: Tove vid brasan i gläntan
// Kl: källan. s: hur långt Alva har gått, vak: hur vaken källan är, ljus: hur mycket den lyser här, lagda: stjärnor i vattnet, flyg: stjärnan i luften, hj: Skimmer skakar trädet, mote, vack, ater och hem: tiden i scenerna
const Av = { f: null, m: null, tove: null, lage: '', nara: 0, vink: 0, styr: 0 }, Kl = { s: 0, vak: 0, ljus: 0, vag: 0, lagda: 0, skak: 0, flyg: null, hj: null, mote: 0, vack: 0, ater: 0, hem: 0, kort: 0, pa: 0, kram: 0, oppna: new Set() };
const KDJUR = ['tuss', 'pinne', 'skimmer'], kst = () => S.kst || [], kstKvar = () => KDJUR.map((_, i) => i).filter(i => !kst().includes(i)); // vem som når vilken stjärna, och vilka man har hittat
const vidKallan = (r = 9) => { if (!iDalen() || !has('ljuset')) return false; const [u, v] = stadUV(); return v < -120 && W.dKalla(u, v) < r; }, iScen = () => !!(Kl.mote || Kl.vack || Kl.ater || Kl.hem);
const kstMal = a => goalNu('stjarnor') && vidKallan() && !kst().includes(KDJUR.indexOf(a)) && !Kl.flyg && !Kl.hj && !Kl.vack && !Pm?.task && Tuss.task?.ph !== 'kalla'; // djuret kan hämta sin stjärna nu
const kortRad = (l, slut) => l.length ? card(...l[0], () => kortRad(l.slice(1), slut)) : slut(), fram = (o, k, q) => o < q && k >= q; // fram: tiden passerar q just nu
function kallBort() { Object.assign(Kl, { s: 0, vag: 0, lagda: 0, skak: 0, flyg: null, hj: null, mote: 0, vack: 0, ater: 0, hem: 0, kort: 0, pa: 0, kram: 0 }); Kl.oppna.clear(); Av.lage = ''; Av.styr = 0; if (Tuss.task?.ph === 'kalla') Tuss.task = null; if (Flinga?.task?.ph === 'axel') { Flinga.task = null; Flinga.luft = 1; } }
const alvaLage = () => !has('ljuset') || Sv.fynd || Sv.gar ? '' : !has('alva') ? iDalen() ? 'fore' : '' : !has('stjarnor') ? iDalen() ? 'kallan' : '' : !has('alvahem') ? iStad() || has('aterse') ? 'med' : '' : iStad() ? '' : 'hemma';
const AHEM = { x: 7.6, z: -3.4, a: .5 }; // där Alva står och ritar när hon bor i gläntan
function alvaStep(dt, t) {
  const l = A ? '' : alvaLage(), elden = l === 'hemma' && paLogg; Av.vink = Math.max(0, Av.vink - dt);
  if (elden && !Av.tove) { Av.tove = St.folk(St.FOLK.tove); scene.add(Av.tove.r); } if (Av.tove) { const r = Av.tove.r; r.visible = !!elden; if (elden) { const s = SITS[0], x = s.x + s.u[0] * 1.75 + s.n[0] * .25, z = s.z + s.u[1] * 1.75 + s.n[1] * .25; r.position.set(x, heightAt(x, z), z); r.rotation.y = s.a - .35; St.folkPose(Av.tove, t, dt, { vinkar: t % 9 < 2.2, h: Math.sin(t * .5) * .4 }); } }
  if (!l || Fl.t || F && l !== 'med') { if (Av.f) Av.f.r.visible = false; Av.nara = Math.max(0, Av.nara - dt * 2); Av.lage = ''; return; }
  if (!Av.m) { Av.m = new Mover(P.x, P.z, 4.2); Av.m.stall(vidKallan() ? W.till(...ALVP) : spot(P, 2.3)); } const f = Av.f ||= St.byggAlva(), m = Av.m, r = f.r; if (!r.parent) scene.add(r); m.r = .25; r.visible = true;
  if (F) { Av.lage = 'flyg'; r.position.copy(Al.g.localToWorld(V(.3, .14, -.52))); r.rotation.set(0, P.a - .1, 0); St.folkPose(f, t, dt, { h: Math.sin(t * .4) * .5, vinkar: F.seg === 0 && F.t > 1 && F.t < 4 }); if (!F.stad && !F.seg && F.t > 1.6) enGang('alvluft', M.stjarnkallan.iLuften); return; }
  if (Av.lage !== l) { Av.lage = l; m.stop(); m.sp = 0; if (l === 'kallan') m.stall(W.till(...ALVP)); else if (l === 'med' && dist(m, P) > 8) m.stall(spot(P, 2.3)); }
  const d = dist(m, P); let sitter = 0, y = null; const lykta = has('stjarnor') ? 0 : 1;
  if (l === 'fore') { // ljuset håller sig en bit före, och väntar in den som är långsam
    const [u, v] = stadUV(), du = W.dKast(u, v) < 4 ? klLangs(u, v) : 0; if (!Kl.s || Kl.s > du + 26) Kl.s = Math.max(10, du + 9); const fart = clamp((Math.min(KLL, Math.max(10, du + 7.5)) - Kl.s) * 2.2, 0, 5.4); Kl.s += fart * dt; const [a, b, q] = klVid(Kl.s), [x, z] = W.till(a, b);
    m.pos.set(x, heightAt(x, z), z); m.sp += (fart - m.sp) * Math.min(1, dt * 7); m.ph += m.sp * dt * 2.3; if (fart > .3) m.turn(x + Math.sin(q + Math.PI / 4), z + Math.cos(q + Math.PI / 4), dt, 6); else { m.turn(P.x, P.z, dt, 3); if (d < 15 && !Kl.mote && t % 6 < 1.7) Av.vink = .1; } }
  else if (l === 'kallan') { if (!Kl.mote && !Kl.vack) d < 8 ? m.turn(P.x, P.z, dt, 3) : m.turn(...W.till(W.KALLA.u, W.KALLA.v), dt, 2); m.sp *= .8; }
  else if (l === 'med') { if (!Av.styr) { if (d > 20 || delad(m)) m.stall(pathSpot(null, 5, 8, 14) || spot(P, 2.3)); else folj(m, PAPPAS, dt, d); } m.step(dt); }
  else if (elden) { const s = SITS[0]; m.pos.set(s.x + s.u[0] * .55, heightAt(s.x, s.z), s.z + s.u[1] * .55); m.a = s.a; m.sp = 0; sitter = 1; y = fire.g.position.y - .12; }
  else { if (dist(m, AHEM) > .3) m.stall(AHEM); d < 6 ? m.turn(P.x, P.z, dt, 3) : m.a += (AHEM.a - m.a) * Math.min(1, dt); m.sp = 0; if (d < 7 && !Av.hej) Av.vink = 2; Av.hej = d < 7 || d < 11 && Av.hej; }
  r.position.copy(m.pos); if (y !== null) r.position.y = y; r.rotation.set(0, m.a, 0); let h = Math.atan2(P.x - m.x, P.z - m.z) - m.a; h = clamp(Math.atan2(Math.sin(h), Math.cos(h)), -.9, .9);
  St.folkPose(f, t, dt, { ph: m.ph, sp: m.sp, h: d < 7 ? h : Math.sin(t * .4) * .35, sitter, vinkar: Av.vink > 0, lykta, glad: Kl.vack > 6.5 ? smooth(6.5, 7.2, Kl.vack) * smooth(10.5, 9.8, Kl.vack) : 0, kramar: Kl.kram || Kl.ater > 2.2 });
  Av.nara += ((lykta && Sv.k > .01 ? smooth(11, 6, d) : 0) - Av.nara) * Math.min(1, dt * 2.5); if (Av.nara < .004) Av.nara = 0;
  if (mode !== 'play') return; if (Kl.ater) return aterScen(dt); if (Kl.hem) return hemScen(dt);
  if (l === 'med' && !P.act && $('card').hidden && $('sheet').hidden && !document.querySelector('.fri,.quest')) { if (goalNu('aterse') && dist(P, { x: TOVES[0], z: TOVES[1] }) < 5) Kl.ater = .01; else if (goalNu('alvahem') && !iStad() && Math.hypot(P.x, P.z) < 9 && d < 8) Kl.hem = .01; }
}
let avN = 0; function motAlva() {
  const l = alvaLage(), K = M.stjarnkallan, m = Av.m; if (iScen()) return; if (l === 'fore') return P.go(m.x, m.z, 3) ? say(tur(K.vantaPaOss, avN++)) : sfx.no(); if (goalNu('aterse')) return gaMedAlva();
  near2(m, 1.5, () => { Av.vink = 1.6; sfx.pick(); const k = kstKvar(); say(l === 'kallan' ? k.length ? K.tips[k[avN++ % k.length]] : K.laggDem : l === 'med' ? tur(iStad() ? K.tillGlantan : K.iSkogen, avN++) : paLogg ? K.vidBrasan : tur(K.hemma, avN++)); });
}
function kallStep(dt, t, u, v) {
  const K = T2.kalla; if (!Kl.vack) { Kl.vak = +has('stjarnor'); Kl.lagda = Kl.vak * 3; Kl.vag = Kl.vak * 99; } if (u < 4 || v > -99) { K.g.visible = false; Kl.ljus = 0; return; }
  const q = W.dKalla(u, v), h = T2.skog.h, am = Av.f?.r.visible ? W.fran(Av.m.x, Av.m.z) : null; Kl.ljus = Kl.vak * smooth(19, 11, q); Kl.skak = Math.max(0, Kl.skak - dt * .9);
  if (Hm && !Hm.hem && hjL > .3) for (const b of K.blom) if (!Kl.oppna.has(b.i) && Math.hypot(b.u - h.u, b.v - h.v) < 3.5) Kl.oppna.add(b.i);
  const ny = levaKalla(K, dt, t, { vak: Kl.vak, lagda: Kl.lagda, tagna: kst(), flyger: Kl.flyg?.i ?? -1, skak: Kl.skak, slackt: !has('ljuset'), oppen: b => Kl.oppna.has(b.i) || Math.hypot(b.u - W.KALLA.u, b.v - W.KALLA.v) < Kl.vag, nara: (a, b) => has('ljuset') && (Math.hypot(a - u, b - v) < 3.4 || !!am && Math.hypot(a - am[0], b - am[1]) < 2.6) });
  if (ny && q < 14) { sfx.plask(.35 * smooth(14, 3, q)); const [x, z] = W.till(...ny); burst(x, W.KALLA.y + .1, z, 0xffe9a0); if (vidKallan() && lugnt()) enGang('stjfall', M.stjarnkallan.fallerRatt); }
  { const g = Kl.flyg; K.kast.visible = !!g; if (g) { const k = Math.min(1, (g.t += dt) / g.dur); K.kast.position.lerpVectors(g.a, g.b, k); K.kast.position.y += Math.sin(k * Math.PI) * g.h; K.kast.rotation.y = k * 9; K.kast.scale.setScalar(.8); if (Math.random() < dt * 40) { const p = K.kast.position, [x, z] = W.till(p.x, p.z); fxA.emit(x, p.y, z, rand(-.3, .3), rand(-.1, .3), rand(-.3, .3), .9, .12, 0xffdf80, .9, -.3); } if (k === 1) { Kl.flyg = null; g.klar(); } } }
  if (mode !== 'play') return; if (Kl.mote) return moteScen(dt); if (Kl.vack) return vackScen(dt); if (!goalNu('alva')) return;
  const ledig = !P.act && $('card').hidden && $('sheet').hidden; if (ledig && Kl.s > KLL - .4 && am && dist(Av.m, P) < 4.8) { Kl.mote = .01; $('say').hidden = true; slappSpar(); P.stop(); return; }
  if (!lugnt()) return; const s = W.dKast(u, v) < 4 ? klLangs(u, v) : 0; if (s > 8 && enGang('glasstj', M.stjarnkallan.glasstjarnor)) return; if (s > KLL - 15) enGang('nynnar', M.stjarnkallan.nynnar);
}
function moteScen(dt) { // Tuss är framme först
  const o = Kl.mote, s = Kl.mote += dt, m = Av.m; P.still = 0; if (!P.act) P.do('vanta', 60, 1); P.turn(m.x, m.z, dt, 5); m.turn(P.x, P.z, dt, 4); kamera(ALVP[0] - 1.7, ALVP[1] - 1, .9, .6, .85, -.22);
  if (fram(o, s, .3)) { Tuss.task = Tuss.lek = null; const p = spot({ x: m.x, z: m.z, a: m.a - 2 }, .95); Tuss.go(p.x, p.z, .25); sfx.woof(); } if (fram(o, s, 1.5)) { hearts(Tuss.pos); sfx.bark(); } if (s > .6 && !Tuss.path) Tuss.turn(m.x, m.z, dt, 7); if (s < 2.5) Av.vink = .1;
  if (s < 2.9 || Kl.kort) return; Kl.kort = 1; kortRad(M.stjarnkallan.mote, () => { Kl.mote = Kl.kort = 0; P.act = null; kino.t = 0; S.glim = 100; tired = false; finish(goal('alva')); hud(); save(); });
}
function kallTap(c) {
  if (!vidKallan() || iScen()) return; const q = (u, v, y, r, f) => { const [x, z] = W.till(u, v); c(x, y, z, r, f); }, { u, v, r, y } = W.KALLA, K = M.stjarnkallan; if (goalNu('stjarnor')) for (const i of kstKvar()) q(KSTJ[i].u, KSTJ[i].v, T2.kalla.st[i].o.position.y + .1, 54, () => hamtaStj(i));
  q(u, v, y, 74, () => { if (goalNu('stjarnor') && !kstKvar().length) return laggStj(); if (!P.go(...W.till(...W.KALLV), .6, () => { P.seMot(W.till(u, v)); T2.kalla.ring(u, v + 1.6); sfx.plask(.15); say(has('stjarnor') ? tur(K.vattnetLyser, avN++) : K.vattnetSover); })) sfx.no(); });
  q(u + .5, v - r - .55, y + .7, 44, () => { const [x, z] = W.till(u - .9, v - r - 1.1); if (!P.go(x, z, .5, () => { P.seMot(W.till(u + .5, v - r - .55)); sfx.magic(); say(K.stenen); })) sfx.no(); });
}
// ---------- De tre stjärnorna: Tuss gräver, Pinne gnager och Skimmer skakar trädet ----------
function hamtaStj(i) {
  const q = KSTJ[i], ledig = () => goalNu('stjarnor') && !kst().includes(i) && !Kl.flyg && !Kl.hj && !Kl.vack && !Pm?.task && Tuss.task?.ph !== 'kalla' && !P.act; if (!ledig()) return; track('stjarnor'); hud();
  if (!P.go(...W.till(...q.vid), .5, () => { if (!ledig()) return; slappSpar(); peka(q.u, q.v); say(M.stjarnkallan.be[i]); kamera(q.u + (i === 1 ? -1 : 1), q.v + .6, i > 1 ? 1.7 : .7, 3.6, .7, -.3); [grav, gnag3, skaka][i](q); })) sfx.no();
}
function grav(q) { const [x, z] = W.till(q.u, q.v); Tuss.lek = null; Tuss.task = { ph: 'kalla', t: 0, x, z, it: { kind: 'kalla', type: 'stjarna', x, z, y: heightAt(x, z) } }; if (!Tuss.go(...W.till(...q.fram), .25)) Tuss.stall(W.till(...q.fram)); }
function gravStj(T, dt) { T.t += dt; if (!goalNu('stjarnor') || !vidKallan(14)) { Tuss.task = null; return; } if (T.t > 6 && !T.g) Tuss.stall(W.till(...KSTJ[0].fram)); if (Tuss.path && !T.g) return; T.g = (T.g || 0) + dt; Tuss.stop(); Tuss.turn(T.x, T.z, dt, 8); if (Math.random() < dt * 24) fxN.emit(T.x, heightAt(T.x, T.z) + .2, T.z, -Math.sin(Tuss.a) * rand(1, 2.5) + rand(-.6, .6), rand(1.5, 3), -Math.cos(Tuss.a) * rand(1, 2.5) + rand(-.6, .6), .7, .2, Math.random() < .5 ? 0x5d7a3c : 0x6b5138, .9, -8); if ((T.s = (T.s || 0) - dt) < 0) { T.s = .2; sfx.dig(); } if (T.g > 1.9) { Tuss.task = null; sfx.bark(); losStj(0); } }
function gnag3(q) { pinUppgift({ start: q.fram, way: [[q.u - 1.05, q.v + .45]], dur: 2.6, mot: [q.u, q.v], gnag: 1, klar: () => { sfx.chop(); for (let i = 0; i < 4; i++) flisor(q.u, q.v, 0xd9b27c, 5); losStj(1); }, hemma: () => hearts(Pm.pos) }); }
function skaka(q) { ropaSkimmer(true); if (!Hm) return; Hm.hem = 0; Kl.hj = { t: 0, g: 0 }; if (!Hm.go(...W.till(...q.fram), .35)) Hm.stall(W.till(...q.fram)); }
function hjStj(m, dt) { const k = Kl.hj, o = k.g; k.t += dt; hjT = Math.max(hjT, 3); m.v = 4; if (!goalNu('stjarnor') || !vidKallan(14)) { Kl.hj = null; return; } if (k.t > 6 && !k.g) m.stall(W.till(...KSTJ[2].fram)); if (m.path && !k.g) return; k.g += dt; m.stop(); m.turn(...W.till(KSTJ[2].u, KSTJ[2].v), dt, 5); for (const q of [.7, 1.25, 1.8]) if (fram(o, k.g, q)) { Kl.skak = 1; sfx.klov(1); sfx.flap(); } if (k.g > 2.1) { Kl.hj = null; losStj(2); } }
function losStj(i) { // stjärnan flyger till pojken
  const p = T2.kalla.st[i].o.position.clone(), [u, v] = stadUV(); P.seMot(W.till(KSTJ[i].u, KSTJ[i].v)); sfx.magic(); Kl.flyg = { i, t: 0, dur: .95, h: i > 1 ? .5 : 1.3, a: p, b: V(u, P.pos.y + 1, v), klar: () => { S.kst = [...kst(), i]; burst(P.x, P.pos.y + 1, P.z, 0xffdf80); hearts(P.pos); hud(); save(); say(M.stjarnkallan.tagen[i]); if (!kstKvar().length) setTimeout(() => goalNu('stjarnor') && vidKallan(14) && say(M.stjarnkallan.allaTre), 3600); } };
}
function laggStj() { if (!goalNu('stjarnor') || kstKvar().length || Kl.vack) return; if (!P.go(...W.till(...W.KALLV), .4, () => { if (!goalNu('stjarnor') || kstKvar().length || Kl.vack || P.act) return; slappSpar(); $('say').hidden = true; Kl.vack = .01; Kl.vak = 0; P.do('vanta', 60, 1); hud(); })) sfx.no(); }
function vackScen(dt) { // tre plask, och sedan stiger ljuset
  const o = Kl.vack, s = Kl.vack += dt, { u, v, y } = W.KALLA, [x, z] = W.till(u, v); P.still = 0; if (!P.act) P.do('vanta', 60, 1); P.turn(x, z, dt, 5); Av.m?.turn(x, z, dt, 4); if (!Tuss.path) Tuss.turn(x, z, dt, 4); kamera(u, v + .9, 1, .6, .92, lerp(-.28, -.02, smooth(4, 7.5, s)));
  KMAL.forEach((m, i) => { if (!fram(o, s, .8 + i * 1.05)) return; const [pu, pv] = stadUV(); sfx.flap(); Kl.flyg = { t: 0, dur: .85, h: 1.5, a: V(pu, P.pos.y + 1, pv), b: V(m[0], y, m[1]), klar: () => { Kl.lagda = i + 1; T2.kalla.ring(...m); sfx.plask(.5); burst(...W.till(...m).flatMap((q, j) => j ? [y + .2, q] : q), 0xffe9a0); } }; });
  Kl.vak = smooth(4.6, 8.4, s); Kl.vag = Math.max(0, s - 5.2) * 6.5; if (fram(o, s, 4.6)) sfx.magic(); if (fram(o, s, 5.4)) { shake = .05; sfx.fan(); say(M.stjarnkallan.titta); } if (s > 5 && s < 10 && Math.random() < dt * 30) { const a = rand(0, 6.28), q = rand(0, 2.4), [X, Z] = W.till(u + Math.cos(a) * q, v + Math.sin(a) * q); fxA.emit(X, y + .1, Z, rand(-.1, .1), rand(.8, 2), rand(-.1, .1), 2.6, .14, Math.random() < .5 ? 0xffe9a0 : 0x8ff0e0, .95, -.05); } if (fram(o, s, 7)) { sfx.bark(); hearts(Tuss.pos); }
  if (s < 10.6 || Kl.kort) return; Kl.kort = 1; kortRad(M.stjarnkallan.vaknar, () => { finish(goal('stjarnor')); Kl.vack = Kl.kort = 0; P.act = null; kino.t = 0; S.glim = 100; tired = false; hud(); save(); });
}
// ---------- Hem: genvägen till Tove, och sedan till gläntan ----------
function gaMedAlva() {
  if (!goalNu('aterse') || mode !== 'play' || P.act || Kl.ater || !Av.m) return; if (dist(P, { x: TOVES[0], z: TOVES[1] }) < 16) return void P.go(...TOVES, .6);
  near2(Av.m, 1.7, () => { if (P.act) return; say(M.stjarnkallan.genvag); Av.vink = 1.5; P.do('vanta', 1.8, 1, null, () => { const f = $('fade'); f.classList.add('on'); P.stop(); mode = 'rest'; setTimeout(() => {
    slappSkimmer(); slappPinne(); flSlut(); uppbrott(); P.stall(W.till(W.TOVE[0] + 4.4, -.4)); P.seMot(TOVES); Tuss.stall(spot(P, 1.5)); Av.m.stall(spot(P, 1.8)); P.act = null; P.still = 0; kino.t = kino.k = 0; lightT = 0; mode = 'play'; stadStep(0, T); look.copy(P.pos); camera(0, true); $('say').hidden = true; f.classList.remove('on'); hud(); save(); }, 1300); }); });
}
function aterScen(dt) { // Alva springer fram till Tove
  const o = Kl.ater, s = Kl.ater += dt, K = M.stjarnkallan, f = T2.tove, m = Av.m, p = f.r.position, [x, z] = W.till(p.x, p.z), stall = W.till(p.x + .15, p.z + .85); P.still = 0; if (!P.act) P.do('vanta', 60, 1); Av.styr = 1; P.turn(x, z, dt, 4); kamera(p.x + .6, p.z + .9, 1, .6, .8, -.3);
  { let a = Math.atan2(m.x - x, m.z - z) - Math.PI / 4 - f.r.rotation.y; f.r.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 12); } if (fram(o, s, .2)) { hud(); sfx.woof(); say(K.toveSer); m.v = 3.6; if (!m.go(...stall, .25)) m.stall(stall); } if (s > 2 && !m.path) m.turn(x, z, dt, 8); if (s > 2.2) St.krama(f); if (fram(o, s, 2.4)) { if (dist(m, { x: stall[0], z: stall[1] }) > .5) m.stall(stall); const v = V(m.x, 1.2, m.z); hearts(v); hearts(v); sfx.fan(); }
  if (s < 4.2 || Kl.kort) return; Kl.kort = 1; kortRad(K.aterse, () => { Kl.ater = Kl.kort = 0; Av.styr = 0; P.act = null; kino.t = 0; finish(goal('aterse')); hud(); save(); });
}
function hemScen(dt) { // Alva ser huset, Flinga landar på axeln och pappa kommer springande
  if (!$('card').hidden) return; const o = Kl.hem, s = Kl.hem += dt, K = M.stjarnkallan, m = Av.m, dorr = [HUSP.x - .5, HUSP.z + 2.7]; P.still = 0; if (!P.act) P.do('vanta', 90, 1); Av.styr = 1; if (!Pb || Kl.kram) P.turn(m.x, m.z, dt, 4); else P.turn(Pb.x, Pb.z, dt, 4); visa(HUSP.x - .3, HUSP.y + 1.4, HUSP.z + 2.7, .6, -.16, .85);
  if (fram(o, s, .2)) { $('say').hidden = true; slappSpar(); P.stop(); m.v = 3; if (!m.go(...dorr, .35)) m.stall(dorr); } if (fram(o, s, .9)) say(K.mittHus); if (s < 8 && !m.path && s > 1) m.turn(HUSP.x, HUSP.z, dt, 4); if (fram(o, s, 4)) return kortRad(K.byggde, () => { });
  if (fram(o, s, 4.5)) { if (!friend('flinga')) Kl.hem = 7.99; else { if (!Flinga || !out('flinga')) call('flinga'); const q = Flinga; if (dist(q, m) > 14) q.stall([m.x + 8, m.z + 5]); q.luft = 1; q.alt = Math.max(q.alt, 1); q.task = { ph: 'axel', t: 0 }; sfx.caw(); } } if (fram(o, s, 5.2)) say(K.flinga);
  if (fram(o, s, 8.6)) { const k = Math.hypot(GOL.sx - m.x, GOL.sz - m.z), q = W.ledig(m.x + (GOL.sx - m.x) / k * 12, m.z + (GOL.sz - m.z) / k * 12, 5); Pb = new Mover(...q, 5.4); Pb.r = .25; Kl.pa = 1; say(K.pappaRopar); if (!Pb.go(m.x, m.z, .95)) Pb.stall([m.x - .6, m.z + .6]); }
  if (Kl.pa && !Kl.kram) { m.turn(Pb.x, Pb.z, dt, 5); if (!Pb.path || dist(Pb, m) < .9 || s > 15) { Pb.stop(); if (dist(Pb, m) > 1.5) Pb.stall([m.x - .6, m.z + .6]); Kl.kram = s; const v = V(m.x, m.pos.y + 1.2, m.z); hearts(v); hearts(v); sfx.fan(); } } if (Kl.kram) { Pb.turn(m.x, m.z, dt, 8); m.turn(Pb.x, Pb.z, dt, 8); }
  if (!Kl.kram || s < Kl.kram + 2.2 || Kl.kort) return; Kl.kort = 1; kortRad(K.kram, () => { Kl.hem = Kl.kort = Kl.kram = Kl.pa = 0; Av.styr = 0; paLogg = 1; P.act = null; kino.t = 0; finish(goal('alvahem')); hud(); save(); });
}
function axelStep(m, T, dt) { // Flinga flyger till Alvas axel och sitter där
  const f = Av.f; T.t += dt; if (!f?.r.visible && T.t < 2) return; if (!f?.r.visible || T.n > 30 && dist(m, P) < 8 && P.sp > .5) { m.task = null; m.luft = 1; m.mal = null; return; } f.r.updateWorldMatrix(true, true); const p = f.body.localToWorld(V(-.2, .875, -.02)), h = p.y - heightAt(p.x, p.z), d2 = Math.hypot(p.x - m.x, p.z - m.z);
  if (!T.n) { m.luft = 1; flyg(m, p.x, p.z, d2 > 1.2 ? h + 1.1 : h, 6, dt); if (d2 < .3 && Math.abs(m.alt - h) < .2 || T.t > 6) { T.n = .01; sfx.caw(); hearts(V(p.x, p.y, p.z)); } return; }
  T.n += dt; m.luft = 0; m.vx = m.vz = 0; const k = Math.min(1, dt * 14); m.pos.x += (p.x - m.x) * k; m.pos.z += (p.z - m.z) * k; m.pos.y = heightAt(m.x, m.z); m.alt += (p.y - m.pos.y - m.alt) * k; let e = f.r.rotation.y - m.a; m.a += Math.atan2(Math.sin(e), Math.cos(e)) * k; m.sitt = null;
}
// Vid bäcken: pojken kastar i en pinne för att se om det går att vada. Strömmen tar den på en gång, och då börjar uppdraget Förbi dammen
let strT = null, risT = 0; const stromVid = k => { const B = W.BACK.slice(2), l = B.slice(1).map((p, i) => Math.hypot(p[0] - B[i][0], p[1] - B[i][1])); let i = 0; while (i < l.length - 1 && k > l[i]) k -= l[i++]; const q = Math.min(1, k / l[i]); return [0, 1, 2].map(n => lerp(B[i][n], B[i + 1][n], q)); };
function stromma() { const [u, v] = stromVid(2.6), [x, z] = W.till(u, v); P.stop(); P.seMot([x, z]); strT = { t: 0, ph: 'sikta' }; if (!Tuss.task) Tuss.go(P.x + Math.cos(P.a) * 1.1, P.z - Math.sin(P.a) * 1.1, .3); say(M.pinne.backen); setTimeout(() => { if (strT?.ph === 'sikta') P.path || P.dir ? strT = null : P.do('kast', .8, 2, () => { if (strT?.ph !== 'sikta') return; strT.ph = 'flyg'; strT.t = 0; skapaKvist().visible = true; strT.fran = handen(); sfx.flap(); }); }, 1500); }
function stromStep() {
  const s = strT, bort = () => { strT = null; if (kvist) kvist.visible = false; kino.t = 0; }; s.t += stegDt; const [pu, pv] = stadUV(); if (!iDalen() || gnag() !== 1 || S.strom && s.ph !== 'sen' || Math.hypot(pu - W.FALLT.a[0], pv - W.FALLT.a[1]) > 7) return bort(); P.still = Math.min(P.still, 2); { const [x, z] = W.till(-49.6, -44.4); if (s.ph !== 'sen') visa(x, 2.4, z, .5, 0, .7); }
  if (s.ph === 'sikta') { if (s.t > 6) bort(); return; }
  if (s.ph === 'flyg') { const q = Math.min(1, s.t / .6), [u, v, y] = stromVid(2.6), [x, z] = W.till(u, v); kvist.position.lerpVectors(s.fran, V(x, y + .05, z), q); kvist.position.y += Math.sin(q * 3.14) * 1.1; kvist.rotation.set(1.57, 0, s.t * 11); if (q === 1) { s.ph = 'flyt'; s.t = 0; sfx.plask(.5); for (let i = 0; i < 12; i++) fxN.emit(x, y + .1, z, rand(-1, 1), rand(.8, 2.2), rand(-1, 1), .7, .12, 0xbfe0ee, .8, -6); } return; }
  if (s.ph === 'flyt') { const [u, v, y] = stromVid(2.6 + s.t * (2 + s.t * 1.7)), [x, z] = W.till(u, v); kvist.position.set(x, y + .06 + Math.sin(s.t * 13) * .05, z); kvist.rotation.set(1.57 + Math.sin(s.t * 9) * .2, 0, s.t * 7); if ((s.p = (s.p || 0) - stegDt) < 0) { s.p = .1; fxN.emit(x, y + .1, z, rand(-.7, .7), rand(.6, 1.5), rand(-.7, .7), .6, .1, 0xbfe0ee, .7, -6); } if (s.t > .9 && !s.a) { s.a = 1; sfx.bark(); say(M.pinne.strommar); } if (s.t > 1.9) kvist.visible = false; if (s.t > 5.2) { s.ph = 'sen'; s.t = 0; $('say').hidden = true; kino.t = 0; S.strom = 1; newQuest('forbi'); } return; }
  if (s.t > 3.2 && mode === 'play' && !Pm?.task && $('card').hidden && $('sheet').hidden) { const [x, z] = W.till(-47.5, -45.5); visa(x, 4, z, 4, 0, .6); say(M.pinne.bjorkenLutar); strT = null; } else if (s.t > 9 || Pm?.task) strT = null;
}
let stegDt = 1 / 60, estN = 0;
function motEster() {
  const [x, z] = W.till(...ESTER.vid), [a, b] = W.till(ESTER.u, ESTER.v); if (!P.go(x, z, .6, () => { P.seMot([a, b]);
    if (!S.tvatt && gnag() > 0) return card('ester', M.ester.mote, () => card('strumpa', M.ester.strumporna, () => { S.tvatt = 1; fynd(); newQuest('tvatt'); }));
    if (goalNu('tvatt') && alla('strumpa')) return lamnaStrumpor(); if (has('bla') && estN % 3 === 0) { estN++; return say(estSkim()); } say(has('tvatt') ? tur(M.ester.efterat, estN++) : tur(M.ester.vantar, estN++)); })) sfx.no();
}
function lamnaStrumpor() { const [x, z] = W.till(...ESTER.vid), [a, b] = W.till(ESTER.u, ESTER.v); if (!P.go(x, z, .6, () => { if (has('tvatt') || !alla('strumpa')) return; P.seMot([a, b]); P.do('lyft', 1.2, 1, null, () => { if (has('tvatt')) return; sfx.fan(); card('ester', M.ester.allaTre, () => { finish(goal('tvatt')); S.glim = 100; tired = false; hud(); visa(...(([p, q]) => [p, 2.9, q])(W.till(-42.4, -31)), 4.5, .05, .7); for (let i = 0; i < 6; i++) setTimeout(() => { const v = -27 - i * 1.6, [p, q] = W.till(W.murU(v), v); burst(p, 2.9, q, [0xffc86a, 0xff8a6a, 0x7dffe4][i % 3]); }, i * 260); }); }); })) sfx.no(); }
function bergTap(c) {
  skogTap(c);
  const nar = (u, v, r = 24) => { const [x, z] = W.till(u, v); return dist({ x, z }, P) < r ? [x, z] : null; }; let q; if (!has('pil')) return;
  if (Pm && !Pm.task) c(Pm.x, Pm.pos.y + .35, Pm.z, 32, () => P.go(Pm.x, Pm.z, 1, () => { P.do('pet', 1.2, 1); hearts(Pm.pos); sfx.plask(.3); })); if (gnag() < 1 && (q = nar(...W.SNAR))) c(q[0], W.botten(...W.SNAR) + .7, q[1], 56, vidRiset); if (luvKvar() && (q = nar(-55.6, -54.6))) { const y = W.botten(-55, -54); c(q[0], y + 3, q[1], 50, vidMossan); const [x, z] = W.till(-57.7, -54.7); c(x, y + 1.4, z, 40, vidMossan); } if (gnag() === 1 && (q = nar(...W.FALLT.a))) { c(q[0], 2.2, q[1], 40, vidAlen); const [x, z] = W.till(...W.FALLT.tr); c(x, 3.4, z, 46, vidAlen); c(x, 6, z, 60, vidAlen); }
  if (gnag() > 0 && (q = nar(ESTER.u, ESTER.v))) c(q[0], ESTER.y + 1.1, q[1], 46, motEster); if (gnag() > 0 && (q = nar(W.murU(-31.5), -31.5))) c(q[0], 2.8, q[1], 34, () => { const [x, z] = W.till(-43.2, -32); P.go(x, z, .5, () => { P.seMot([q[0], q[1]]); say(M.ester.alvasStjarna); }); });
}
// ---------- Mössan i trädet: bara Sill når den, och bara den som vill behöver hämta den. S.luva: 1 när den är hämtad ----------
let luvG = null; // medan Pinne får på sig mössan
const forLangt = () => iDalen() && stadUV()[1] < -59.5, luvKvar = () => gnag() > 1 && !S.luva, luvPa = () => !!S.luva && (!luvG || !!luvG.pa), luvBild = () => { const b = icons[luvPa() ? 'pinne1' : 'pinne0']; if (!b || luvBild.b === b) return; luvBild.b = icons.pinne = b; djurBild('pinne'); };
const vidLuva = () => { if (!luvKvar() || !iDalen() || Sm?.task || !friend('sill')) return false; const [u, v] = stadUV(); return Math.hypot(u - LUVA.vid[0], v - LUVA.vid[1]) < 6; };
const luvSe = t => { const [x, z] = W.till(...LUVA.fram); visa(x, W.botten(...LUVA.fram) + 1.6, z, t, 0, .66); };
function luvHint() { luvSe(4.5); say(!friend('sill') ? M.mossan.sillHar : out('sill') ? M.mossan.ropaSill : M.mossan.nagonAnnan); }
function vidMossan() { const [x, z] = W.till(...LUVA.vid); if (!P.go(x, z, .6, () => { if (!luvKvar() || Sm?.task) return; P.seMot(W.till(...LUVA.hanger)); out('sill') ? skickaLuva() : luvHint(); })) sfx.no(); }
function skickaLuva() {
  if (!Sm || Sm.task || !luvKvar()) return; const [x, z] = W.till(...LUVA.fram); Sm.hem = 0; Sm.v = 5; P.still = 0; if (!Sm.go(x, z, .6)) return sfx.no(); Sm.task = { luva: 1, ph: 'dit', t: 0, k: 0 }; sfx.mjau(); if (!P.path) { P.seMot(W.till(...LUVA.hanger)); P.do('peka', 1.4, 1); } say(M.mossan.hamta); hud();
}
function luvStep(m, T, c, dt) { // upp längs stammen, balansera ut på grenen, peta loss mössan och hem med den i munnen
  T.t += dt; P.still = Math.min(P.still, 5); if (T.ph !== 'visar') luvSe(.5); if (!iDalen()) { c.mun[3].visible = false; m.task = null; return; }
  if (T.ph === 'dit') { if (m.path && T.t < 8) return; m.stop(); T.fran = m.pos.clone(); T.ph = 'in'; T.t = 0; return; }
  if (T.ph === 'visar') { if (dist(m, P) > 4.5 && T.t < 14 && !T.kort) { if (!m.path) { m.pos.y = heightAt(m.x, m.z); if (!m.go(P.x, P.z, 1.3)) T.t = 14; } m.v = 5.4; m.step(dt); return; } if (m.path) { m.stop(); T.t = .4; } m.sp = 0; m.turn(P.x, P.z, dt, 5); if (T.t > 1 && !T.kort) { T.kort = 1; geLuva(); } return; }
  const upp = T.ph === 'in'; if (T.ph === 'peta') { m.sp = 0; T2.berg.luv.vagg = Math.min(1, T2.berg.luv.vagg + dt * 3); if (T.t > 1.5) { T.ph = 'ut'; T.t = 0; c.mun[3].visible = true; S.luva = 1; luvG = { ph: 'sill', t: 0 }; sfx.pick(); sfx.mjau(); const [u, v, y] = luvPlats(1), [x, z] = W.till(u, v); burst(x, y + .3, z, 0xffd070); hud(); } }
  else { const v0 = T.k < .28 ? .23 : T.k < .72 ? .17 : .12; T.k = clamp(T.k + (upp ? dt : -dt * 1.25) * v0); m.sp = T.k < .28 ? 1.7 : 1.1; if (upp && T.k === 1) { T.ph = 'peta'; T.t = 0; sfx.mjau(); } else if (!upp && !T.k) { T.ph = 'visar'; T.t = 0; m.sp = 0; hearts(m.pos); } }
  const [u, v, y, l, r] = luvPlats(T.k), ut = T.ph === 'ut' || T.ph === 'visar', [x, z] = W.till(u, v), q = r + Math.PI / 4 + (ut ? Math.PI : 0) - m.a; m.a += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 9); T.l = (T.l || 0) + ((ut ? -l : l) - (T.l || 0)) * Math.min(1, dt * 8); m.lut = T.l; m.duk = T.k > .7 ? .35 : 0;
  if (T.fran && upp && T.t < .5) m.pos.lerpVectors(T.fran, V(x, y, z), T.t / .5); else m.pos.set(x, y, z); if (T.k > .3 && T.k < .7 && m.sp && (T.s = (T.s || 0) - dt) < 0) { T.s = .22; for (let i = 0; i < 3; i++) fxN.emit(x, y, z, rand(-.6, .6), rand(.1, .6), rand(-.6, .6), .8, .07, 0x9c7c58, .9, -5); }
}
function geLuva() {
  $('say').hidden = true; card('luva', M.mossan.stickadMossa, () => { if (!luvG) return; if (T2.sill) T2.sill.mun[3].visible = false; if (!out('pinne')) ropaPinne(true); luvG = { ph: 'kom', t: 0 }; say(M.mossan.kom); });
}
const m2 = (m, dt) => m?.turn(P.x, P.z, dt, 5);
function luvaStep(dt) { // Pinne kommer fram, får mössan, och sedan säger Sill hej då
  luvBild(); { const l = liten(); if (l) { l.luva ||= huvudbonad(l); l.luva.visible = luvPa(); } } const g = luvG; if (!g) return; const klar = () => { luvG = null; if (Sm?.task?.luva) Sm.task = null; if (T2.sill) T2.sill.mun[3].visible = false; hud(); save(); }; if (!iDalen() || !S.luva) return klar(); if (Sm && !Sm.task?.luva) Sm.vant = 0; if (g.ph === 'sill' || !$('card').hidden) return; g.t += dt; P.still = Math.min(P.still, 2);
  if (g.ph === 'kom') { const m = Pm; if (!m) return klar(); if (g.t < 7 && (m.path || dist(m, P) > 1.25 || g.r == null)) { if (!m.task && (g.r = (g.r || 0) - dt) < 0) { g.r = .6; m.hem = 0; m.v = 4.4; const [u, v] = stadUV(); m.go(...[[.95, .15], [-.95, .15], [0, -1]].map(([a, b]) => W.till(u + a, v + b)).sort((a, b) => W.blocked(...a) - W.blocked(...b))[0], .2); } if (m.path || g.t < .5 || dist(m, P) > 1.25) return; } if (P.path || P.act) return; m.stop(); P.seMot(m); g.ph = 'pa'; g.t = 0; P.do('pet', 1.3, 1); }
  else if (g.ph === 'pa') { visa(Pm?.x ?? P.x, (Pm?.pos.y ?? P.pos.y) + .6, Pm?.z ?? P.z, .5, .1, .42); m2(Pm, dt); if (g.t > .8 && !g.pa) { g.pa = 1; sfx.fan(); if (Pm) { hearts(Pm.pos); burst(Pm.x, Pm.pos.y + .9, Pm.z, 0xffd070); } luvBild(); hud(); save(); say(M.mossan.passar); } if (g.t > 4.6) { g.ph = 'hej'; g.t = 0; if (Sm?.task?.luva) Sm.task = null; if (!out('sill')) return klar(); sfx.mjau(); hearts(Sm.pos); say(M.mossan.mjau); } }
  else if (g.t > 2.6) { sillHem(); klar(); }
}
// när allt i gläntan är klart och inget är valt: påminn om plankan uppe vid dammen
let pilT = 0; function pilStep(dt) { if (has('pil') && !known(goal('forbi')) && !S.track && !iStad() && !S.tips.includes('risminne') && mode === 'play' && !F && !P.act && lugnt()) { if ((pilT += dt) > 13) enGang('risminne', M.pinne.undrar); return; }
  if (!has('bon') || has('pil') || S.tips.includes('pil') || S.track && S.track !== 'pil' && !has(S.track) && !goal(S.track)?.opt || mode !== 'play' || F || P.act || !lugnt()) { pilT = Math.min(pilT, 6); return; } if ((pilT += dt) < 13) return; S.tips.push('pil'); newQuest('pil', !goal(S.track)?.opt || has(S.track)); setTimeout(() => !has('pil') && mode === 'play' && $('card').hidden && say(M.pinne.minns), 3000); }
const sk = () => has('bla') ? 5 : S.sk || 0, stigOppen = () => gnag() > 1 && has('forbi') && (sk() > 0 || smyg) ? has('bla') ? has('ljuset') ? 7 : has('svart') ? 6 : svOk() ? 5 : 4 : 3 : gnag(); // hur långt man kommit med hjorten, och hur långt stigen är öppen
const gnag = () => has('kanal') ? has('forbi') ? 2 : S.gnag || 0 : 0; // hur långt Pinne har öppnat stigen
function dalStep(dt, t) {
  broStep();
  const o = has('kanal'), [u, v] = stadUV(); if (o !== W.uppe()) { W.oppna(o); if (!o && u < -26.5) for (const m of [P, Tuss, Kotte, Flinga]) m?.stall(W.till(-24 + (m === P ? 0 : 1.2), 11)); }
  const D = T2.dal; D.lov.visible = !stjN().includes(LOVST) && lovT < 1; if (lovT > 0) { lovT += dt; if (lovT < 1.2 && Math.random() < dt * 60) { const s = W.STJ[LOVST], [x, z] = W.till(s.u + rand(-.4, .4), s.v + .2); fxN.emit(x, D.stj[LOVST].y + rand(-.3, .3), z, rand(-1.6, 1.6), rand(.5, 2.4), rand(-.4, 1.8), 1.3, .16, [0xc8742c, 0xd8a03c, 0x9a9440][Math.random() * 3 | 0], .95, -2.4); } }
  if (sillDold !== sillBorta()) { sillDold = !sillDold; hud(); } T2.berg.g.visible = u < -8; if (u < -20) levaBerg(T2.berg, dt, t, { snar: gnag() > 0 ? 1 : 0, al: gnag() > 1, skak: alSkak, bygg: Pm?.task?.ph === 'bygg', luva: luvKvar(), sling: has('tvatt'), pu: u, pv: v, ester: T2.ester, forbi: has('forbi') }); const al = T2.berg.al, ny = al.live && al.b < 1 ? Math.min(1, gnag()) : stigOppen(); if (W.bergat() !== ny) { const ned = ny < W.bergat(); W.berg(ny); if (ned) for (const m of [P, Tuss, Sm]) if (m && W.iStad(m.x) && W.fran(m.x, m.z)[0] < -33 && W.blocked(m.x, m.z)) { const [a, b, bredvid] = ny > 2 ? [-38, -105.4, 1.1] : ny > 1 ? [-58.8, -66, .8] : [-61, -15.4, 1.2]; m.stall(W.till(a + (m === P ? 0 : bredvid), b)); } }
  pinneStep(dt, t); luvaStep(dt); bergHint(u, v); skogStep(dt, t, u, v);
  { const s = u > (v < -16 ? -53 : -47) && u < 66 && v > -66; if (T2.nara !== s) { T2.nara = s; for (const o of T2.fast) o.visible = s; } }
  const p = levaDal(D, dt, t, u, v, stjN(), has('bavrar'), known(goal('spar')), W.HAL.map((_, i) => i).filter(halUt)); if (p) { const [x, z] = W.till(p.r.position.x, p.r.position.z - .7), k = smooth(26, 6, Math.hypot(u - p.r.position.x, v - p.r.position.z)); if (k > 0) sfx.plask(k); for (let i = 0; i < 16; i++) fxN.emit(x + rand(-.3, .3), W.DAMM.y + .1, z + rand(-.3, .3), rand(-1.2, 1.2), rand(1, 3), rand(-1.2, 1.2), .8, .12, 0xbfe0ee, .8, -6); }
  flodStep(dt, t, u, v);
  W.HAL.forEach((h, i) => { if (halUt(i) || Math.hypot(h.mun[0] - u, h.mun[1] - v) > 16 || Math.random() > dt * 4) return; const q = D.hal[i], [x, z] = W.till(q.x + rand(-.25, .25), q.z + rand(0, .4)); fxA.emit(x, heightAt(...W.till(...h.fram)) + rand(.2, .7), z, 0, h.mur ? .55 : .25, 0, h.mur ? 2.4 : 1.5, .1, 0x8dffe6, .95); });
  { const h = vidHal(); if (h >= 0 && P.sp < .4 && lugnt() && !S.tips.includes('hal' + h)) { S.tips.push('hal' + h); halHint(h); } }
  if (!o || mode !== 'play') { if (!o && u < -24.6 && v > 8 && lugnt()) enGang('uppat', M.dammen.kanalenFortsatter); return; }
  const dd = Math.hypot(u - W.DAMM.u, v - W.DAMM.v); if (dd < 24 && (dalT -= dt) < 0) { dalT = 1.3; sfx.porl(smooth(24, 5, dd)); } if (dd < 26 && Math.random() < dt * 9) { const [x, z] = W.till(W.DAMM.u + rand(-3.5, 3.5), W.DAMM.v + 1.3); fxA.emit(x, rand(-.6, .3), z, 0, -.5, 0, .7, .07, 0xbfe8ff, .8); }
  if (!has('spar') && stjN().length === W.STJ.length && lugnt()) finish(goal('spar'));
  if (u < -30 && lugnt()) enGang('dalen', M.dammen.stadenSlut);
  if (dd < 13 && v < -8 && lugnt() && !has('bavrar')) enGang('porlar', M.dammen.porlar);
}
function dalTap(c) {
  if (!has('kanal')) return; const D = T2.dal, y0 = T2.g.position.y;
  W.STJ.forEach((s, i) => { const [x, z] = W.till(s.u, s.v); if (dist({ x, z }, P) < 26) c(x, D.stj[i].y + y0, z, 42, () => rorStj(i)); });
  W.HAL.forEach((h, i) => { const [x, z] = W.till(...h.mun); if (dist({ x, z }, P) < 24) c(x, D.hal[i].y, z, 40, () => vidHalet(i)); });
  bergTap(c); for (const b of D.bav) { if (!b.r.visible) continue; const [x, z] = W.till(b.r.position.x, b.r.position.z); if (dist({ x, z }, P) < 26) c(x, b.r.position.y + .5, z, 46, motBav); } if (alla('ranna') && !has('ranna') && has('bavrar')) { const [x, z] = W.till(-61, -21.6); if (dist({ x, z }, P) < 26) c(x, -.1, z, 80, byggRanna); }
}
function rorStj(i) {
  const s = W.STJ[i], [x, z] = W.till(...s.vid), [a, b] = W.till(s.u, s.v); if (!P.go(x, z, .35, () => { P.seMot([a, b]);
    if (stjN().includes(i)) return say(i === SISTST ? M.dammen.harStodHon : M.dammen.stjarnanLyser);
    if (s.lov && lovT < 1) { if (Tuss.task?.ph === 'lov') return; if (kast) slutKast(); Tuss.stop(); Tuss.lek = null; Tuss.idle = 0; const [p, q] = W.till(s.u + .55, s.v + .95); Tuss.task = { ph: 'lov', t: 0, x: a, z: b, i, it: { kind: 'lov', type: 'lov', x: a, z: b, y: 0 } }; Tuss.go(p, q, .3); return say(M.dammen.underLoven); }
    P.do('pick', 1.1, 1, null, () => funnen(i)); })) sfx.no();
}
function lovStep(T, dt) { T.t += dt; if (!iStad() || T.t > 9) { Tuss.task = null; if (iStad()) { lovT = 1; funnen(T.i); } return; } if (!Tuss.path || T.g) { T.g = (T.g || 0) + dt; Tuss.stop(); Tuss.turn(T.x, T.z, dt, 8); if (!lovT) lovT = .01; if ((T.s = (T.s || 0) - dt) < 0) { T.s = .2; sfx.dig(); } if (T.g > 1.5) { Tuss.task = null; sfx.bark(); lovT = 2; funnen(T.i); } } }
function funnen(i) {
  if (stjN().includes(i)) return; S.stj = [...stjN(), i]; const s = W.STJ[i], [x, z] = W.till(s.u, s.v), y = T2.dal.stj[i].y; sfx.magic(); burst(x, y - .3, z, 0xffdf80); S.glim = Math.min(100, S.glim + 15); lightT = 0;
  const n = W.STJ.findIndex((_, k) => !stjN().includes(k)); if (n >= 0) { const f = near2D(s.vid, W.STJ[n].vid); for (let k = 0; k < 30; k++) { const [a, b] = W.till(...f(k / 30 * 7)); fxA.emit(a, heightAt(a, b) + .5 + Math.sin(k * .5) * .2, b, 0, .15, 0, 1 + k * .07, .17, 0xffe08a, 1); } }
  hud(); save(); say(tur(M.dammen.stjarnorna, i));
}
// en bit av fåran från en punkt i riktning mot en annan, så att gnistorna visar vägen
const near2D = (a, b) => { const k = p => W.FARA.reduce((m, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], i = k(a), r = k(b) < i ? -1 : 1; return m => { let j = i; for (let l = 0; W.FARA[j + r]; j += r) { const p = W.FARA[j], q = W.FARA[j + r], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l + d >= m) { const t = (m - l) / d; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; } l += d; } return W.FARA[j]; }; };
let bavN = 0; function motBav() {
  if (goalNu('pil')) return traffPinne();
  if (!stjN().includes(SISTST) && !has('spar')) return say(M.dammen.nagonDar);
  const [x, z] = W.till(-61.2, -16.9), [a, b] = W.till(-61, W.DAMM.v); if (!P.go(x, z, .5, () => { P.seMot([a, b]);
    if (has('bavrar') && !has('ranna') && alla('ranna')) return byggRanna(); if (has('bavrar') && !has('ranna') && bavN % 2 === 0) { bavN++; sfx.plask(.6); return say(M.dammen.behoverTre); } if (has('ranna')) { sfx.plask(.6); return say(tur(M.dammen.efterat, bavN++)); }
    if (has('bavrar')) { sfx.plask(.6); hearts(V(...(([p, q]) => [p, heightAt(p, q), q])(W.till(...W.BAVER[1])))); return say(tur(M.dammen.bavrarna, bavN++)); }
    if (!has('spar')) { finish(goal('spar')); return; }
    sfx.plask(); card('bavre', M.dammen.bavrar, () => card('jag', M.dammen.harArVattnet, () => card('stjarnplanka', M.dammen.plankan, () => { finish(goal('bavrar')); hearts(P.pos); })));
  })) sfx.no();
}
// ---------- Rännan och vattnet ----------
let flo = null, floT = 0, floS = 0, porlT = 0; // flo: hur långt vattnet hunnit medan det rinner fram, annars null
function byggRanna() {
  if (has('ranna') || !alla('ranna')) return; const D = T2.dal, [x, z] = W.till(-61, -18.3), [a, b] = W.till(-61, W.DAMM.v);
  if (!P.go(x, z, .5, () => { if (has('ranna')) return; P.seMot([a, b]); visa(a, -.2, b, 9, -.05, .8); if (!Tuss.task) { const [p, q] = W.till(-59.6, -17.6); Tuss.go(p, q, .4); } let n = 0;
    P.do('lyft', 3.3, 3, () => { const m = D.ranna[n++]; if (!m) return; m.visible = true; sfx.chop(); shake = .07; const [p, q] = W.till(m.position.x, m.position.z); for (let i = 0; i < 12; i++) fxN.emit(p + rand(-.4, .4), m.position.y + .2, q + rand(-.4, .4), rand(-1, 1), rand(.4, 1.6), rand(-1, 1), 1, .16, 0x7a5a3c, .9, -4); }, () => { if (has('ranna')) return; flo = 0; floT = 0; floS = 0; finish(goal('ranna')); sfx.build(); sfx.plask(1); shake = .15; }); })) sfx.no();
}
// vattnet letar sig ner genom fåran. Kameran följer det en bit, sedan kan man springa bredvid
function flodStep(dt, t, u, v) {
  const D = T2.dal, on = has('ranna'); if (!on) { flo = null; if (!P.act) D.ranna.forEach(m => m.visible = false); } else D.ranna.forEach(m => m.visible = true); D.stod.visible = D.ranna[2].visible;
  if (flo != null) { floT += dt; if (floT > 1) flo += dt * (mode === 'play' && $('card').hidden ? 3.7 : 0);
    if (floT > 1 && floT < 9.5) { const [a, b] = W.till(...W.langs(Math.max(3, flo - 3))); visa(a, heightAt(a, b) + .6, b, .3, .02, .85); }
    const p = W.langs(flo), [a, b] = W.till(...p), d = Math.hypot(p[0] - u, p[1] - v), y = heightAt(a, b); if (floT > 1 && d < 26) { for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) fxN.emit(a + rand(-1.3, 1.3), y + .15, b + rand(-1.3, 1.3), rand(-.8, .8), rand(.7, 2), rand(-.8, .8), .7, .13, 0xcfe8ee, .8, -5); if ((porlT -= dt) < 0) { porlT = 1.5; sfx.fors(smooth(26, 4, d)); } }
    const s = (n, f) => { if (floS === n) { floS++; f(); } }; if (floT > 3.4) s(0, () => say(M.dammen.rinner)); if (floT > 9.8) s(1, () => { sfx.plask(.8); say(M.dammen.sjonArKvar); }); if (floT > 13.6 && lugnt()) s(2, () => newQuest('vatten')); if (floT > 17.4) s(3, () => { if (!has('vatten') && u < -26) say(M.dammen.springMed); });
    if (flo > W.SLUT) { flo = null; if (floS < 3 && !has('vatten')) newQuest('vatten'); } }
  const f = on ? flo ?? 999 : -99; W.svamma(f < .01 ? -99 : f); D.flod.visible = f > -5; D.flod.uF.value = on && flo != null ? floT < 1 ? floT * 4 - 4 : flo : f; T2.porlar = f > W.vag(...W.SITT) - 3;
  for (const e of T2.ekor) { const w = f - W.vag(e.u, e.v); e.k += ((w > 3 ? 1 : 0) - e.k) * Math.min(1, dt * .8); const v = e.v - .3 * e.k; e.e.position.y = lerp(e.y, W.niva(e.u, v) + hojd - .17 + Math.sin(t * 1.3 + e.u) * .025, e.k); e.e.position.z = v; e.e.position.x = e.u + Math.sin(t * .31 + e.u) * .1 * e.k; e.r0 ??= e.e.rotation.y; e.e.rotation.y = e.r0 + Math.sin(t * .23 + e.u) * .07 * e.k; e.e.rotation.z = lerp(e.z, Math.sin(t * 1.1 + e.u) * .035, e.k); } // de gamla ekorna lyfter från botten och ligger och guppar
  if (on && flo == null && mode === 'play') { if ((porlT -= dt) < 0) { porlT = 2.2; const k = v > 6 || u < -30 ? 1 : smooth(-1, 6, v); if (k > .05) sfx.brus2(k); } if (Math.hypot(u + 61, v + 19.6) < 24 && Math.random() < dt * 14) { const [a, b] = W.till(-61 + rand(-.4, .4), -19.5); fxN.emit(a, W.niva(-61, -19.5), b, rand(-.7, .7), rand(.4, 1.3), rand(-.7, .7), .6, .1, 0xcfe8ee, .7, -4); } }
}
// ---------- Ekan och åkturen hem ----------
const MOOR = [-16.4, 12.5], GOL = (() => { const x = -13.4; let z = 50; while (W.depthAt(x, z) > .5) z -= .1; let s = z; while (W.depthAt(x, s) > .04 || W.blocked(x, s)) s -= .1; return { x, z: z + 2.3, sx: x, sz: s - .5 }; })();
let Bo = null, Gr = null, A = null, Pb = null, paLogg = 0, batSol = 0, hojd = 0; // A: åkturen, Pb: pappan till fots i gläntan
const PAPPAS = { slapp: 3.6, runt: [2.2], bredvid: 2.1, nog: .5, nara: 7, takt: 1.05, lunk: 2.4, spring: 5 }; // hur pappan går med pojken, samma mått som för djuren
const omb = (o, p, dr = 0) => { o.position.copy(Bo.g.localToWorld(V(...p))); o.rotation.set(0, Bo.g.rotation.y + dr, 0); };
function batStep(dt, t) {
  if (!T2) return; const e = has('eka'), h = has('hem'), stad = iStad(); T2.eka.visible = !e; T2.bock.visible = e; hojd += ((has('vatten') ? .15 : 0) - hojd) * Math.min(1, dt * .5); W.hoj(hojd); T2.dal.flod.uH.value = hojd; { const q = T2.dal.flod.uK; q.value += (+has('stjarnor') - q.value) * Math.min(1, dt * .8); } // när källan är vaken lyser kanalen också
  if (e && !Bo) { Bo = Bt.bat(T2); scene.add(Bo.g, Bo.p.r); } const sol = +(e && !h && mode !== 'aker'); if (sol !== batSol) { batSol = sol; for (const k of [-1.7, -.6, .6, 1.7]) { const [x, z] = W.till(MOOR[0] + k, MOOR[1]); sol ? W.addCircle(x, z, .75) : W.removeSolid(x, z); } }
  if (!Bo) return; const g = Bo.g, p = Bo.p; if (!e) { g.visible = p.r.visible = false; Pb = null; return; } if (A) return akStep(dt, t);
  const vis = stad === !h; g.visible = p.r.visible = vis; if (!vis) { Pb = null; return; } let x, z, a, y; if (h) { ({ x, z } = GOL); a = Math.PI; y = W.waterAt(x, z); } else { [x, z] = W.till(...MOOR); a = Math.PI * .75; y = W.niva(...MOOR) + hojd; }
  vagga(x, y, z, a, t, .5); if (!h || mode === 'aker') { omb(p.r, Bt.PLATS.pappa); return Bt.pappaPose(p, 'sitter', t); }
  if (!has('visa')) { // han följer med genom skogen och tittar sig omkring
    if (!Pb) { const s = spot(P, 2.4); Pb = new Mover(s.x, s.z, 4); Pb.r = .25; Pb.a = P.a; } const d = dist(Pb, P); if (d > 26) Pb.stall(spot(P, 2.6)); else folj(Pb, PAPPAS, dt, d); Pb.step(dt);
    p.r.position.copy(Pb.pos); p.r.rotation.set(0, Pb.a, 0); p.ph = Pb.ph; Bt.pappaPose(p, 'gar', t, 0, Pb.sp); if (mode === 'play' && Math.hypot(P.x, P.z) < 8.5 && d < 7 && lugnt()) hemma(); return; }
  if (Kl.pa && Pb) { Pb.step(dt); p.r.position.copy(Pb.pos); p.r.rotation.set(0, Pb.a, 0); p.ph = Pb.ph; Bt.pappaPose(p, 'gar', t, 0, Pb.sp); if (Kl.kram) St.krama(p); return; } // springer till Alva
  Pb = null; if (paLogg && Math.hypot(P.x, P.z) > 24) paLogg = 0; if (paLogg) { const s = SITS[0], k = has('alvahem') ? -.5 : 0; p.r.position.set(s.x + s.u[0] * k, fire.g.position.y + .06, s.z + s.u[1] * k); p.r.rotation.set(0, s.a, 0); return Bt.pappaPose(p, 'sitter', t); }
  omb(p.r, [0, .16, .42], 2.5); Bt.pappaPose(p, 'fiskar', t);
}
function vagga(x, y, z, a, t, k) { const g = Bo.g; g.position.set(x, y - Bt.SANK + Math.sin(t * 1.5) * .025, z); g.rotation.set(Math.sin(t * 1.1) * .012 * (1 + k), a, Math.sin(t * .9 + 1) * .03 * (1 + k)); Bo.gl.material.opacity = .5 + .08 * Math.sin(t * 7) * Math.sin(t * 3.1); g.updateMatrixWorld(true); }
function sjosatt() {
  const [x, z] = W.till(W.EKA[0] + 1.3, W.EKA[1] + 1.9); if (!P.go(x, z, .7, () => { if (has('eka')) return; const [a, b] = W.till(...W.EKA); P.seMot([a, b]);
    card('eka', M.ekan.huggI, () => { visa(a, 1, b, 4, -.05, .6); P.do('lyft', 3.4, 4, () => { sfx.chop(); shake = .1; for (let i = 0; i < 8; i++) fxN.emit(a + rand(-1.5, 1.5), .2, b + rand(-1.5, 1.5), rand(-1, 1), rand(.3, 1), rand(-1, 1), 1.1, .5, 0xa8977a, .4); }, () => {
      const f = $('fade'); f.classList.add('on'); mode = 'rest'; setTimeout(() => { P.stall(W.till(MOOR[0] - 1, MOOR[1] - 2.3)); P.a = Math.PI / 4; for (const [m, d] of [[Tuss, 1.5], [out('kotte') && Kotte, 1.9], [out('flinga') && Flinga, 1.7]]) if (m) { m.task = null; m.stall(spot(P, d)); } mode = 'play'; { const [m, n] = W.till(MOOR[0] + .6, MOOR[1]); visa(m, -1.2, n, 5, .02, .85); } finish(goal('eka')); batStep(0, T); look.copy(P.pos); camera(0, true); sfx.plask(1); f.classList.remove('on');
        setTimeout(() => iStad() && !has('hem') && card('tove', M.ekan.honFlyter, () => newQuest('hem')), 3400); }, 1200); }); }); })) sfx.no();
}
function ombord() {
  if (has('hem') || !has('eka') || !iStad()) return; const [x, z] = W.till(MOOR[0] - .4, MOOR[1] - 1.5); if (!P.go(x, z, .9, () => {
    if (mode !== 'play') return; save(); sheet(); slappSill(); if (kast) slutKast(); P.stop(); satt = null; Tuss.lek = Tuss.task = scent = null; mode = 'aker'; const f = $('fade'); f.classList.add('on'); setTimeout(() => {
      for (const n of KOJDJUR) if (friend(n)) foljMed(n);
      if (!Gr) { Gr = Bt.grotta(); T2.g.add(Gr.g); } document.body.classList.add('aker'); $('say').hidden = true; document.querySelector('.fri,.quest')?.remove(); vinka(true); A = { seg: 0, t: 0, s: 0, l: MOOR[0], v: 0 }; zoom = Math.max(zoom, .9); nyDel(); }, 1100); })) sfx.no();
}
// de som bor i staden ställer sig på kajen och vinkar
const VINK = { alma: -11.6, gosta: -7.4, lovisa: -3.6, tove: 5.4, bim: 11.5 };
function vinka(on) { for (const f of T2.folk) if (VINK[f.id] != null) { if (on && !f.vink) { f.vink = { x: f.r.position.x, z: f.r.position.z, ry: f.ry }; f.r.position.set(VINK[f.id], 0, 6.25); f.ry = 0; f.r.rotation.y = 0; } else if (!on && f.vink) { f.r.position.x = f.vink.x; f.r.position.z = f.vink.z; f.ry = f.vink.ry; f.vink = 0; } } }
function nyDel() { batStep(0, T); look.copy(P.pos); kino.t = kino.k = 0; stadStep(0, T); camera(0, true); $('fade').classList.remove('on'); }
const REPL = [[[1.6, M.ekan.hallEr], [7.5, M.ekan.hejDa]], [[1.4, M.ekan.lysgrottan], [6, M.ekan.tryckSvamparna]], [[1, M.ekan.viArHemma]]]; // det som sägs på kanalen, i grottan och på sjön: [efter så många sekunder, replik]
// de som är med sitter på sina platser i ekan eller i ballongen. vt och vk: hur mycket Tuss och Kotte är vridna
function sittMed(g, a, L, t, vt, vk) {
  const satt = (m, r, p, v) => { m.stop(); m.pos.copy(g.localToWorld(V(...p))); m.a = a + v; r.position.copy(m.pos); r.rotation.y = m.a; };
  Tuss.idle = 5; satt(Tuss, D.r, L.tuss, Math.sin(t * .5) * .3 + vt); if (Kotte && med('kotte')) satt(Kotte, Kotte.m.r, L.kotte, vk); if (Flinga && med('flinga')) { paMarken(Flinga); Flinga.f = 0; satt(Flinga, Flinga.m.r, L.flinga, Math.sin(t * .3) * .5); }
}
function akStep(dt, t) {
  const del = [[MOOR[0], 34, 3.3], [Bt.GROTTA[0], Bt.GROTTA[1], 2.9], [0, 17, 2.7]][A.seg]; A.t += dt; const kvar = del[1] - A.l; A.v += ((A.seg === 2 ? Math.min(del[2], .25 + kvar * .7) : del[2]) - A.v) * Math.min(1, dt * .8); A.l += A.v * dt;
  let x, y, z, a; if (A.seg < 2) { const v = MOOR[1] + Math.sin(A.l * .16) * (A.seg ? .55 : .12) - (A.seg ? .6 : 0); [x, z] = W.till(A.l, v); y = W.niva(A.l, v) + hojd; a = Math.PI * .75 - (A.seg ? Math.cos(A.l * .16) * .09 : 0); } else { const k = A.l / del[1], b = 1 - k; x = GOL.x + b * b * 5; z = GOL.z + b * 16; y = W.waterAt(x, z); a = Math.atan2(-b * 10, -16); }
  vagga(x, y, z, a, t, 1); const g = Bo.g, L = Bt.PLATS; g.visible = Bo.p.r.visible = true; omb(Bo.p.r, L.pappa); Bt.pappaPose(Bo.p, 'styr', t); Bo.ar.rotation.y = Math.sin(t * 1.1) * .14;
  // pojken sitter och ser sig om, Tuss står utkik i fören
  P.sp = 0; P.a = a; P.pos.copy(g.localToWorld(V(...L.jag))); omb(B.r, L.jag); { const s = A.seg === 1 && A.l > Bt.ALVA - 9 && A.l < Bt.ALVA + 6 || A.seg === 0; B.body.rotation.set(.04, 0, 0); B.lL.rotation.set(-1.42, 0, .1); B.lR.rotation.set(-1.42, 0, -.1); B.lL.f.rotation.x = B.lR.f.rotation.x = 1.3; B.aL.rotation.set(-.5, 0, .02); B.aR.rotation.set(-.5, 0, -.02); B.aL.f.rotation.x = B.aR.f.rotation.x = -.75; B.head.rotation.set(-.12, s ? .75 : Math.sin(t * .45) * .5, 0); if (A.seg === 0 && A.t < 13) { B.aL.rotation.set(-2.7, 0, .25 + Math.sin(t * 8) * .28); B.aL.f.rotation.x = -.2; } }
  sittMed(g, a, L, t, 0, .5);
  // ljus från lyktan, vågor efter båten och ljud
  if (A.seg < 2) { const q = g.localToWorld(V(0, 2.6, 2.2)); fireL.color.setHex(0xffb060); fireL.position.copy(q); fireL.distance = 15; fireL.intensity = A.seg ? 34 : 22; } if (A.seg === 1) stadK = 0;
  if (Math.random() < dt * 26) { const s = Math.random() < .5 ? -1 : 1, q = g.localToWorld(V(s * .75, .3, 1.4)), c = Math.cos(a) * s, d = -Math.sin(a) * s; fxN.emit(q.x, y + .04, q.z, c * .5, .25, d * .5, 1, .13, 0xcfe8ee, .55, -.6); } if ((A.ljud = (A.ljud || 0) - dt) < 0) { A.ljud = 1.9; sfx.brus2(1.2); if (Math.random() < .5) sfx.porl(.6); }
  if (A.seg === 1) { if (Math.random() < dt * 9) { const [q, r] = W.till(A.l + rand(-7, 7), rand(8, 15)); fxA.emit(q, rand(-1, 2.6), r, rand(-.2, .2), rand(.05, .25), rand(-.2, .2), 4, .09, Math.random() < .6 ? 0x8dffe6 : 0xb0a0ff, .9, 0, 0); } if (!A.alva && A.l > Bt.ALVA - 4) { A.alva = 1; sfx.magic(); const [q, r] = W.till(Bt.ALVA, 9.2); burst(q, .2, r, 0xffdf80); visa(q, .3, r, 4.5, -.12, .4); A.s = REPL[1].length; say(M.ekan.stjarnanPaVaggen); } }
  if (Gr) Bt.levaGrotta(Gr, dt, t, A.seg === 1 ? A.l : -99, A.alva ? 1 : 0);
  const r = REPL[A.seg][A.s]; if (r && A.t > r[0]) { A.s++; say(r[1]); }
  if (A.seg < 2 && !A.f && kvar < A.v * 1.15) { A.f = 1; $('fade').classList.add('on'); } if (A.seg < 2 && kvar < 0) { vinka(false); A = { seg: A.seg + 1, t: 0, s: 0, l: A.seg ? 0 : Bt.GROTTA[0], v: 2 }; if (A.seg === 2) { S.day++; S.t = 5.9; T2.g.visible = false; } $('say').hidden = true; nyDel(); }
  else if (A.seg === 2 && (kvar < .12 || A.t > 20)) framme();
}
function framme() {
  A = null; mode = 'play'; document.body.classList.remove('aker'); const b = [GOL.sx, GOL.sz], v = (m, r) => m?.stall(spot({ x: b[0], z: b[1], a: 0 }, r)); P.a = Math.PI; radd.hopp = { t: 0, a: P.pos.clone(), b }; v(Tuss, 1.5); if (friend('kotte')) v(Kotte, 2.1); if (friend('flinga')) v(Flinga, 1.8); Tuss.idle = 0; setTimeout(sfx.bark, 500); sfx.plask(.6);
  { const s = spot({ x: b[0], z: b[1], a: 1.4 }, 2.3); Pb = new Mover(s.x, s.z, 4); Pb.r = .25; Pb.a = Math.PI; } S.glim = Math.max(S.glim, 60); tired = false; S.prev = null; finish(goal('hem')); nya(); save();
  setTimeout(() => { if (iStad() || has('visa')) return; say(M.ekan.nackrosorna); setTimeout(() => !iStad() && !has('visa') && newQuest('visa'), 4600); }, 3800);
}
function hemma() {
  P.stop(); hearts(P.pos); card('pappav', M.ekan.hitVilleHon, () => card('jag', M.ekan.alltByggt, () => card('pappav', M.ekan.vattenMots, () => { sfx.fan(); finish(goal('visa')); setTimeout(() => has('visa') && kapitelslut(2), 4600); })));
}
// tryck på båten, eller på pappan när han fiskar
function batTap(sx, sy) {
  if (!Bo?.g.visible) return false; const h = has('hem'), q = Bo.g.position, p = Bo.p.r.position, nar = (x, y, z, r) => { const [a, b, w] = project(x, y, z); return w < 1 && Math.hypot(a - sx, b - sy) < r; }; if (dist(q, P) < 24 && !h && (nar(q.x, q.y + .7, q.z, 62) || nar(p.x, p.y + 1, p.z, 42))) { ombord(); return true; }
  if (h && dist(p, P) < 24 && nar(p.x, p.y + 1, p.z, 44)) { if (!has('visa')) say(tur(M.ekan.pappaPaVag, paN++)); else if (!paLogg) near2({ x: GOL.sx, z: GOL.sz }, 1.2, () => { P.seMot(GOL); say(tur(has('alvahem') ? M.ekan.pappaAlva : M.ekan.pappaFiskar, paN++)); }); else say(M.ekan.pappaPaStocken); return true; }
  return false;
}
// ---------- Alvas ballong ----------
const BTORN = [-76.2, -58.3], BHEM = [-5, -10], BSTAD = W.till(.5, -24), RI = [W.TORN.x + 1.35, W.TORN.z + 1.35]; // vid Stora lyktan, i gläntan och på bakgården
let Al = null, Ri = null, Ku = null, Hi = null, F = null, fyllT = 1, balSol = null; // Al: ballongen, Ri: ringen, Hi: himlen, F: färden
const goalNu = id => known(goal(id)) && !has(id), tygIt = W.items.find(i => i.type === 'tyg'), tygLage = () => S.gone.includes(tygIt.id) ? 3 : tygIt.ner ? 2 : S.tyg ? 1 : 0;
const balPl = () => iStad() ? BSTAD : has('flyg') ? BHEM : BTORN, pappaVid = () => paLogg || !Bo ? { x: 1.1, z: 3.1, r: .7 } : { x: GOL.sx, z: GOL.sz, r: 1.2 };
function nastaB(ms = 4800) { setTimeout(() => { if (mode !== 'play') return; const l = ['korg', 'tyg', 'ballong'].filter(goalNu), id = l.find(i => har(goal(i))) || l[0]; if (id) newQuest(id); }, ms); }
function vidRingen() {
  if (!goalNu('ringen')) return; if (!P.go(RI[0] + .9, RI[1] + .9, .6, () => { P.seMot([RI[0], RI[1]]); if (!Tuss.task) Tuss.go(RI[0] + 1.7, RI[1] + .1, .3); visa(RI[0], heightAt(...RI) + .6, RI[1], 5, -.35, .8); P.do('titta', 1.8, 1, null, () => { if (has('ringen')) return; sfx.magic();
    card('alvstjarna', M.ballongen.ringen, () => card('ballong', M.ballongen.litenBallong, () => card('jag', M.ballongen.byggerNy, () => { sfx.fan(); finish(goal('ringen')); nastaB(); }))); }); })) sfx.no();
}
function flataKorg() {
  if (!goalNu('korg')) return; const q = pappaVid(); if (dist(P, q) > 8) say(M.ballongen.tillPappa); if (!P.go(q.x, q.z, q.r, () => { const p = Bo?.p.r.position; if (p) P.seMot(p); if (missing(goal('korg')).length) return; say(M.ballongen.korgSkaFlyga);
    P.do('pick', 4.2, 6, () => { sfx.dig(); for (let i = 0; i < 7; i++) fxN.emit(P.x + Math.sin(P.a) * .7 + rand(-.4, .4), P.pos.y + .5, P.z + Math.cos(P.a) * .7 + rand(-.4, .4), rand(-1, 1), rand(.6, 1.6), rand(-1, 1), 1, .13, 0xc89a58, .9, -4); }, () => { if (has('korg')) return; finish(goal('korg')); sfx.build();
      setTimeout(() => has('korg') && card('korg', M.ballongen.korgenHaller, () => nastaB(500)), 900); }); })) sfx.no();
}
function omTyget() {
  if (S.tyg) return say(M.ballongen.huset); if (!Tuss.task) Tuss.go(P.x + .5, P.z + .5, .3);
  card('jag', M.ballongen.toveRingen, () => card('tove', M.ballongen.ballongtyget, () => { S.tyg = 1; hud(); save(); sfx.caw(); setTimeout(() => iStad() && tygLage() === 1 && say(M.ballongen.kra), 400); }));
}
function tygSteg() { const l = tygLage(); if (l === 0) return prata(stadsbo('tove')); if (l === 3) return prata(stadsbo('gosta')); if (l === 2) return act(tygIt); const [x, z] = W.till(-3.4, -23.6); if (dist(P, { x, z }) < 5) return sendTak(tygIt); if (!P.go(x, z, 1, () => tygLage() === 1 && sendTak(tygIt))) sfx.no(); }
function lagaTyg() {
  if (!Tuss.task) Tuss.go(P.x + .5, P.z + .5, .3); say(M.ballongen.sjuttonHal);
  P.do('pick', 4.4, 6, () => { sfx.pick(); const c = [0x8a5ac0, 0xe0b040, 0xe07a9a, 0x5a9a4a, 0x4a72c0][Math.random() * 5 | 0]; for (let i = 0; i < 9; i++) fxA.emit(P.x + Math.sin(P.a) * .8 + rand(-.6, .6), 1.1 + rand(-.2, .5), P.z + Math.cos(P.a) * .8 + rand(-.4, .4), rand(-.4, .4), rand(.2, .9), rand(-.4, .4), 1.2, .14, c, .9); }, () => { if (has('tyg')) return; finish(goal('tyg')); sfx.build();
    setTimeout(() => has('tyg') && card('gosta', M.ballongen.heltIgen, () => nastaB(500)), 900); });
}
function tandBallong() {
  if (!goalNu('ballong') || Flinga?.task?.ph === 'glod') return; const [x, z] = BTORN; if (dist(P, { x, z }) > 14) say(M.ballongen.uppPaKullen); if (!P.go(x + 1.3, z + 1.3, .5, () => { if (missing(goal('ballong')).length) return; P.seMot([x, z]);
    P.do('pick', 1.8, 3, () => sfx.dig(), () => { if (has('ballong') || !Flinga) return; skickaFlinga({ ph: 'glod' }); sfx.caw(); sfx.flap(); say(M.ballongen.hamtarEld); visa((x + W.TORN.x) / 2, heightAt(x, z) + 3.6, (z + W.TORN.z) / 2, 10.5, .35, .95); }); })) sfx.no();
}
function ballongTand() {
  if (has('ballong') || missing(goal('ballong')).length) return; finish(goal('ballong')); fyllT = 0; sfx.fire(); sfx.fan(); burst(BTORN[0], heightAt(...BTORN) + 2.4, BTORN[1], 0x7dffe4); sfx.bark();
  setTimeout(() => has('ballong') && !has('flyg') && !iStad() && card('ballong', M.ballongen.lyfter, () => newQuest('flyg')), 6200);
}
const FARD = () => [4.6, F.ny ? 17 : 9.5, 4.4], MOLNTID = .95, skymK = () => S.t < 12 ? smooth(8, 6.2, S.t) : smooth(16.5, 18.6, S.t); // MOLNTID: så länge man flyger in i ett moln
function stigOmbord() {
  if (!has('ballong') || mode !== 'play') return; const [x, z] = balPl(); if (iStad() && !has('flyg')) return res(false); if (iDalen() && over() && flot() === 2) return akFlotten(stigOmbord); if (!P.go(x + 1.15, z + 1.15, .6, () => {
    if (mode !== 'play') return; save(); sheet(); $('big').hidden || openMap(false); slappSill(); uppbrott(); P.stop(); mode = 'aker'; const f = $('fade'); f.classList.add('on'); setTimeout(() => {
      byggStad(); if (!Hi) { Hi = Ba.himmel(); scene.add(Hi.g); } stannaHemma(); for (const n of KOJDJUR) if (med(n)) foljMed(n);
      const ny = !has('flyg'); if (ny && S.t > 4.5 && S.t < 19.4) S.t = 19.4; document.body.classList.add('aker'); $('say').hidden = true; document.querySelector('.fri,.quest')?.remove(); yaw = Math.PI / 4; F = { seg: 0, t: 0, s: 0, h: 0, ny, stad: !iStad(), fran: [x, z], z0: zoom }; sfx.fire(); nyVy(); }, 700); })) sfx.no();
}
function nyVy() { ballongStep(0, T); look.set(P.x, P.pos.y + 3.4, P.z); kino.k = 1; stadStep(0, T); daylight(); camera(0, true); $('fade').classList.remove('on'); }
const FREPL = [[[.9, M.ballongen.viFlyger]], [[1, M.ballongen.tvaDagar], [6.4, M.ballongen.allaHinner], [11.4, M.ballongen.ljusen]], []]; // det som sägs första gången man flyger: upp, bland molnen och ner
function hoppaFram() { if (F.ny || F.hopp || F.seg > 1 || F.t < .7) return; F.hopp = 1; F.t = Math.max(F.t, FARD()[F.seg] - MOLNTID); }
function flygStep(dt, t) {
  const T1 = FARD()[F.seg]; F.t += dt; const k = clamp(F.t / T1), r = F.stad ? 1 : -1; let x, y, z; // r: åt höger mot staden, åt vänster hem
  if (F.seg === 0) { const h = k * k * (1.6 - .6 * k); [x, z] = F.fran; y = heightAt(x, z) + h * (iStad(x) ? 15 : 11); x += h * 3 * r; z -= h * 3 * r; flygV = (iStad(x) ? .4 : .32) * smooth(.1, .7, k); }
  else if (F.seg === 1) { const s = lerp(-Ba.VAGL, Ba.VAGL, k) * r; x = Ba.MOLN[0] + s * Math.SQRT1_2; z = Ba.MOLN[2] - s * Math.SQRT1_2; y = Ba.MOLN[1] + Math.sin(t * .5) * .5; flygV = 1; yaw = Math.PI / 4 + r * lerp(.13, -.1, smooth(0, 1, k)); const h = (F.ny ? 1.4 : 1) * k; S.t += h - F.h; F.h = h; if (S.t >= 24) { S.t -= 24; S.day++; } }
  else { const [a, b] = F.stad ? BSTAD : BHEM, h = (1 - k) ** 2 * (1 + k * .5); x = a - h * 3 * r; z = b + h * 3 * r; y = heightAt(a, b) + h * (F.stad ? 15 : 10); flygV = (F.stad ? .4 : .32) * (1 - smooth(.3, 1, k)); }
  const g = Al.g, L = Ba.OMBORD, a = Math.PI / 4 + Math.sin(t * .4) * .12; g.visible = true; g.position.set(x, y, z); g.rotation.set(Math.sin(t * .9) * .025, a, Math.sin(t * .7) * .035 - (F.seg === 1 ? .03 * r : 0)); g.updateMatrixWorld(true); const eld = .75 + .45 * smooth(.2, .9, Math.sin(t * 1.7)); Ba.leva(Al, t, 1, eld, nightK, true, 1); if ((F.ljud = (F.ljud || 0) - dt) < 0) { F.ljud = 1.1; sfx.fire(); }
  P.sp = 0; P.a = a; P.pos.copy(g.localToWorld(V(...L.jag))); B.r.position.copy(P.pos); B.r.rotation.set(0, a + .1, 0); B.body.rotation.set(.05, 0, 0); B.lL.rotation.set(0, 0, 0); B.lR.rotation.set(0, 0, 0); B.lL.f.rotation.x = B.lR.f.rotation.x = 0; B.aL.rotation.set(-1.0, 0, .12); B.aR.rotation.set(-1.0, 0, -.12); B.aL.f.rotation.x = B.aR.f.rotation.x = -.5; B.head.rotation.set(.12 + Math.sin(t * .6) * .1, Math.sin(t * .45) * .5, 0);
  if (F.seg === 0 && F.t > .6 && F.t < 4 || F.seg === 2 && F.stad && F.t > 1) { B.aR.rotation.set(-2.7, 0, -.25 - Math.sin(t * 8) * .28); B.aR.f.rotation.x = -.2; }
  sittMed(g, a, L, t, .2, .2);
  { const m = F.seg === 1, l = m ? r * clamp(cam.aspect * 2.4, 1.1, 4.6) * Math.SQRT1_2 : 0; visa(P.x + l, P.pos.y + (m ? 2.5 : 3.2), P.z - l, 1, m ? .1 + .28 * (1 - Math.sin(k * 3.14)) : .15, 1); } fireL.color.setHex(0xffb060); fireL.position.set(x, y + 2.4, z); fireL.distance = 13; fireL.intensity = 10 + 16 * nightK + (iStad() ? 14 : 0);
  if (F.seg === 1) { if (Math.random() < dt * 7) fxA.emit(x + rand(-7, 7), y + rand(-3, 5), z + rand(-7, 7), rand(-.3, .3), rand(-.1, .2), rand(-.3, .3), 3, .08, 0xffe8b0, .9, 0, 0); } else if (Math.random() < dt * 12) fxA.emit(x + rand(-.3, .3), y + 2.6, z + rand(-.3, .3), rand(-.3, .3), rand(.6, 1.6), rand(-.3, .3), 1, .08, 0xffc060, 1, .3);
  if (F.ny) { const q = FREPL[F.seg][F.s]; if (q && F.t > q[0]) { F.s++; say(q[1]); } } else if (!F.seg && F.t > .8) enGang('direkt', M.ballongen.landaDirekt);
  if (F.seg < 2 && !F.f && F.t > T1 - MOLNTID) { F.f = 1; $('fade').style.background = Ba.molnfarg(nightK, skymK()); $('fade').classList.add('on'); } if (F.t < T1) return;
  if (F.seg === 2) return landa(); F = { ...F, seg: F.hopp ? 2 : F.seg + 1, t: 0, s: 0, f: 0 }; $('say').hidden = true; if (F.seg === 2) { yaw = Math.PI / 4; S.t += Math.max(0, 1 - F.h); if (S.t >= 24) { S.t -= 24; S.day++; } } Hi.g.visible = F.seg === 1; nyVy();
}
function landa() {
  const { ny, stad, z0 } = F, [x, z] = stad ? BSTAD : BHEM; F = null; mode = 'play'; flygV = 0; document.body.classList.remove('aker'); $('fade').style.background = ''; Hi.g.visible = false; const s = spot({ x, z, a: -2 + Math.PI / 4 }, 1.75), v = (m, r, a) => m?.stall(spot({ x, z, a: a - 2 }, r));
  P.a = Math.PI / 4; radd.hopp = { t: 0, a: P.pos.clone(), b: [s.x, s.z] }; v(Tuss, 2.1, Math.PI / 4 + .8); if (med('kotte')) v(Kotte, 2.1, Math.PI / 4 - .7); if (med('flinga')) v(Flinga, 2.4, Math.PI / 4 - 1.2); Tuss.idle = 0; setTimeout(sfx.bark, 500); sfx.chop(); shake = .08; for (let i = 0; i < 16; i++) fxN.emit(x + rand(-1, 1), heightAt(x, z) + .1, z + rand(-1, 1), rand(-1.4, 1.4), rand(.2, .7), rand(-1.4, 1.4), 1.1, .5, 0xb5a588, .35);
  kino.t = 0; zoom = z0; S.glim = Math.max(S.glim, 60); tired = false; safe = true; lightT = 0; P.still = 0; S.prev = null; if (stad) stadK = 1; if (ny) finish(goal('flyg')); nya(); S.track = nextGoal() || bortaMal(); hud(); save();
  if (ny) { sfx.fan(); for (let i = 0; i < 5; i++) setTimeout(() => burst(x + rand(-2, 2), rand(3, 7), z + rand(-1, 1), [0xffc86a, 0x7dffe4, 0xff8a6a][i % 3]), i * 350); setTimeout(() => iStad() && card('tove', M.ballongen.niFlyger, () => { say(M.ballongen.foljerMed); }), 4200); }
  else if (!stad) say(M.ballongen.hemmaIgen);
}
function ballongStep(dt, t) {
  if (has('visa') && !Ri) { Ri = Ba.ringen(); Ri.g.position.set(RI[0], heightAt(...RI) - .06, RI[1]); Ri.g.rotation.y = Math.PI / 4; scene.add(Ri.g); } if (Ri) { const v = has('visa') && !iStad() && dist(P, { x: RI[0], z: RI[1] }) < 50 && !F?.seg; Ri.g.visible = v; if (v) { const ny = goalNu('ringen'); Ri.m.color.setHex(ny ? 0xffd880 : 0xb89048); Ri.gl.material.opacity = ny ? .5 + .25 * Math.sin(t * 2.4) : .12; if (ny && Math.random() < dt * 4) fxA.emit(RI[0] + rand(-.6, .6), Ri.g.position.y + rand(.3, 1.4), RI[1] + rand(-.2, .6), 0, .4, 0, 1.4, .15, 0xffe08a, 1); } }
  if (T2 && has('visa') && !Ku) { Ku = Ba.kupa(); T2.g.add(Ku.g); } if (Ku) { Ku.g.visible = has('visa'); Ku.gl.material.opacity = .3 + (goalNu('tyg') && tygLage() === 1 ? .35 + .2 * Math.sin(t * 2.4) : 0); }
  if (mode === 'play' && !iStad() && goalNu('ringen') && !S.tips.includes('ringen') && S.tips.includes('slut2') && $('slut').hidden && lugnt()) { S.tips.push('ringen'); newQuest('ringen'); }
  const k = has('korg') || has('ballong'); if (k && !Al) { Al = Ba.ballong(); scene.add(Al.g); }
  const [x, z] = balPl(), v = k && (iStad() ? has('flyg') : true), key = v && !F ? x + ',' + z : null; if (key !== balSol?.[0]) { if (balSol) W.removeSolid(balSol[1], balSol[2]); balSol = key ? [key, x, z] : null; if (key) W.addCircle(x, z, 1.0); }
  if (F) return flygStep(dt, t); flygV = 0; if (!Al) return; const nara = v && dist(P, { x, z }) < 55; Al.g.visible = nara; if (!nara) return;
  if (has('ballong')) fyllT = Math.min(1, fyllT + dt / 5); const b = has('ballong'); Al.g.position.set(x, heightAt(x, z) + (b ? Math.max(0, Math.sin(t * .8)) * .05 * fyllT : 0), z); Al.g.rotation.set(0, Math.PI / 4, b ? Math.sin(t * .6) * .018 * fyllT : 0); Ba.leva(Al, t, fyllT, b ? .55 + .5 * (1 - fyllT) : 0, nightK, b);
  if (b && Math.random() < dt * 3) fxA.emit(x + rand(-.2, .2), Al.g.position.y + 2.5, z + rand(-.2, .2), rand(-.2, .2), rand(.4, 1), rand(-.2, .2), 1, .07, 0xffc060, 1, .3);
}
function ballongTap(sx, sy) {
  if (!Al?.g.visible) return false; const q = Al.g.position; if (dist(q, P) > 26) return false; const m = 1 / Math.max(.6, zoom), nar = (h, r) => { const [a, b, w] = project(q.x, q.y + h, q.z); return w < 1 && Math.hypot(a - sx, b - sy) < r * m * innerHeight / 738; };
  if (!nar(.5, 46) && !(has('ballong') && (nar(5.3, 78) || nar(3, 40)))) return false; if (has('ballong')) stigOmbord(); else if (goalNu('ballong') && !missing(goal('ballong')).length) buildGoal('ballong'); else say(goalNu('tyg') ? M.ballongen.behoverTyget : M.ballongen.behoverElden); return true;
}
function svampTap(sx, sy) {
  let b = null, m = 58; for (const q of Gr.svamp) { const [x, z] = W.till(q.u, q.v), [a, c, w] = project(x, q.y + .2 * q.s, z), d = Math.hypot(a - sx, c - sy); if (w < 1 && d < m && q.k < .3) { m = d; b = q; } } if (!b) return; b.k = 1; const [x, z] = W.till(b.u, b.v); burst(x, b.y, z, 0x8dffe6); sfx.lys(); S.glim = Math.min(100, S.glim + 2);
}
function halHint(i) {
  if (W.HAL[i].mur) murBild(4.5); if (W.HAL[i].mur) return say(friend('sill') ? out('sill') ? M.sill.murenSill : M.sill.murenVem : M.sill.muren);
  say(friend('sill') ? out('sill') ? M.sill.haletSill : M.sill.haletVem : M.sill.halet);
}
function vidHalet(i) {
  const h = W.HAL[i], [x, z] = W.till(h.fram[0] + (i ? -.9 : .9), h.fram[1] + (h.mur ? -.1 : .5)), [a, b] = W.till(...h.mun); if (!P.go(x, z, .5, () => { P.seMot([a, b]); if (Sm?.task) return; if (halN().includes(i)) return say(h.mur ? M.sill.murenTom : M.sill.haletTomt); if (!out('sill')) return halHint(i); skickaHal(i); })) sfx.no();
}
function skickaHal(i) {
  if (!Sm || Sm.task || halN().includes(i)) return; const [x, z] = W.till(...W.HAL[i].fram); Sm.hem = 0; Sm.v = 4; P.still = 0; if (!Sm.go(x, z, .15, () => { Sm.task = { hal: i, ph: 'in', t: 0, k: 0 }; })) return sfx.no(); Sm.task = { hal: i, ph: 'dit', t: 0 }; sfx.mjau(); say(W.HAL[i].mur ? M.sill.hoppaSill : M.sill.inMedDig); hud();
}
// tassar fram, tar sats, upp på muren, balanserar en bit och hoppar ner på andra sidan. Samma väg hem
function murSteg(m, T, h, y0, dt) {
  const ut = T.ph !== 'in', k0 = T.k; T.k = clamp(T.k + (ut ? -dt : dt) / 3.4, T.ph === 'ut' ? .43 : 0, 1); const k = T.k, F = h.fram, I = h.in, w = h.mun[1], a = F[0] - .3, b = I[0] + .15; let u, v, y = 0; const hopp = (q, n) => Math.sin(q * Math.PI) * n;
  if (k < .2) { u = lerp(F[0], a, k / .2); v = F[1]; } else if (k < .36) { const q = (k - .2) / .16; u = a; v = lerp(F[1], w, q); y = h.mur * smooth(0, .75, q) + hopp(q, .3); } else if (k < .7) { u = lerp(a, b, smooth(.42, .68, k)); v = w; y = h.mur; } else if (k < .86) { const q = (k - .7) / .16; u = b; v = lerp(w, I[1], q); y = h.mur * (1 - smooth(.2, 1, q)) + hopp(q, .22); } else { u = lerp(b, I[0], (k - .86) / .14); v = I[1]; }
  const luft = k > .2 && k < .36 || k > .7 && k < .86, pa = k >= .36 && k <= .7, [x, z] = W.till(u, v), dx = x - m.x, dz = z - m.z; if (Math.hypot(dx, dz) > .002) { const q = Math.atan2(dx, dz) - m.a; m.a += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 12); }
  m.sp = luft ? 2.4 : pa ? (k > .43 && k < .67 ? .9 : 0) : 1; m.duk = !luft && (ut ? k > .86 : k < .2) ? .6 : pa ? .2 : 0; m.pos.set(x, y0 + y, z); for (const q of [.36, .86]) if ((k0 - q) * (k - q) < 0) for (let i = 0; i < 5; i++) fxN.emit(x + rand(-.2, .2), y0 + y + .05, z + rand(-.2, .2), rand(-.5, .5), .3, rand(-.5, .5), .7, .25, 0x9a9088, .35);
  if (!ut && T.k === 1) { T.ph = 'letar'; T.t = 0; }
}
function halStep(m, T, c, dt) { // Sill smyger in i mörkret, rotar runt och kommer ut med en påse som lyser
  const h = W.HAL[T.hal], y0 = heightAt(...W.till(...h.fram)); P.still = Math.min(P.still, 5); T.t += dt; if (h.mur) murBild(.4); if (T.ph === 'dit') { if (T.t > 8 || !m.path) m.task = null; return; } m.stop(); const ri = Math.atan2(h.in[0] - h.fram[0], h.in[1] - h.fram[1]) + Math.PI / 4;
  if (h.mur && (T.ph === 'in' || T.ph === 'ut' || T.ph === 'ner')) murSteg(m, T, h, y0, dt); else if (T.ph === 'in') { T.k = Math.min(1, T.k + dt * (T.k < .3 ? .3 : .7)); m.a = ri; m.sp = T.k < .3 ? .7 : 1.6; m.duk = .6; if (T.k === 1) { T.ph = 'letar'; T.t = 0; } }
  else if (T.ph === 'letar') { m.sp = 0; if ((T.r = (T.r || 0) - dt) < 0) { T.r = .5; sfx.dig(); const [x, z] = W.till(...(h.mur ? [h.in[0] + .1, h.in[1] + .3] : h.mun)); for (let i = 0; i < 6; i++) fxA.emit(x + rand(-.25, .25), y0 + rand(.2, .7), z + rand(-.1, .2), rand(-.3, .3), rand(.2, .8), rand(-.2, .5), 1.2, .14, 0x8dffe6, 1); } if (T.t > 2) { T.ph = 'ut'; T.t = 0; c.mun[2].visible = true; sfx.mjau(); } }
  else if (T.ph === 'ut') { T.k = Math.max(0, T.k - dt * .8); m.a = ri + Math.PI; m.sp = 1.8; m.duk = T.k > .3 ? .5 : 0; }
  if (T.ph === 'ut') { if (T.k <= (h.mur ? .43 : 0)) { // på muren stannar hon och visar vad hon har hittat
      T.ph = 'visar'; T.t = 0; m.sp = 0; S.hal = [...halN(), T.hal]; S.pase = (S.pase || 0) + HALP; sfx.lys(); burst(m.x, m.pos.y, m.z, 0x8dffe6); hearts(m.pos); hud(); save(); if (S.hal.length > 1 || has('haxa')) say(M.sill.merPulver(has('haxa'), HALP)); else { say(M.sill.vadHittat); setTimeout(() => iStad() && card('pulver', M.sill.pasen(LYS, HALP), () => { lysHud(); $('lys').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 600, iterations: 3 }); say(M.sill.tryckPasen); }), 1500); } } }
  else if (T.ph === 'visar') { m.sp = 0; m.turn(P.x, P.z, dt, 5); if (T.t > 3) { c.mun.forEach(q => q.visible = false); if (h.mur) T.ph = 'ner'; else { m.task = null; m.vant = 0; hud(); } } return; }
  if (T.ph === 'ner' && !T.k) { m.task = null; m.vant = 0; hud(); }
  if (h.mur) return; const g = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], p = T.k < .4 ? g(h.fram, h.mun, T.k / .4) : g(h.mun, h.in, (T.k - .4) / .6), [x, z] = W.till(...p); m.pos.set(x, y0, z);
}
// Gösta och nystanet. Svarar true om samtalet handlade om det
let garnT = 0;
function omGarn() {
  if (!has('fisk') || has('garn')) return false; if (S.gang > 1) { card('garn', M.sill.halsduken, () => { if (T2) { const [x, z] = W.till(T2.sill.r.position.x, T2.sill.r.position.z); hearts(V(x, T2.sill.r.position.y, z)); } sfx.mjau(); }, () => { sfx.fan(); finish(goal('garn')); }); return true; }
  if (S.garn) return false; if (garnT) return true; const vid = () => iStad() && mode === 'play' && !S.garn && has('fisk');
  say(M.sill.nystanBorta); garnT = setTimeout(() => { if (!vid()) return garnT = 0; say(M.sill.viTittar); garnT = setTimeout(() => { garnT = 0; if (!vid()) return; S.garn = 1; S.gang = S.katt = 0; newQuest('garn'); }, 3200); }, 4600); return true;
}
// Sidouppdraget: Sill är hungrig, och man minns fisken vid ekan
let fiskT = 0;
function omSill() { // svarar true om samtalet handlade om fisken
  if (has('fisk') || !has('pappa')) return false; if (torkad() && S.fisk) { geFisk(); return true; } sfx.mjau();
  if (S.fisk) { say(M.sill.mjauFisk); return true; } if (fiskT) return true;
  say(M.sill.hungrig); const vid = () => iStad() && mode === 'play' && !S.fisk && has('pappa');
  fiskT = setTimeout(() => { if (!vid()) return fiskT = 0; say(M.sill.torkadFisk); fiskT = setTimeout(() => { fiskT = 0; if (!vid()) return; S.fisk = 1; newQuest('fisk'); S.sniff = 'torkfisk'; hud(); save(); }, 3800); }, 3200); return true;
}
function geFisk() {
  const s = T2.sill.r.position, [x, z] = W.till(s.x, s.z); if (T2.ater > 0 || has('fisk') || !torkad()) return; T2.pim.hal = 8;
  if (!P.go(x, z, 1.5, () => { if (has('fisk') || T2.ater > 0) return; const [a, b] = W.till(s.x, s.z), l = Math.hypot(a - P.x, b - P.z) || 1; P.seMot([a, b]); T2.pim.hal = 3;
    P.do('pick', .8, 1, null, () => { if (has('fisk') || !iStad()) return; const k = .7; T2.mata(...W.fran(P.x + (a - P.x) / l * k, P.z + (b - P.z) / l * k)); sfx.mjau(); say(M.sill.ater); setTimeout(() => { if (has('fisk') || !iStad() || !torkad()) return; const [h, j] = W.till(s.x, s.z); hearts(V(h, 0, j)); finish(goal('fisk')); }, 5200); }); })) sfx.no();
}
let halsT = 0; function halsa(f) { // alla räknas: försäljare, kunder, de som går förbi, Pim och Tove
  if (!known(goal('omkring')) || has('omkring')) return; if (!S.halsat.includes(f.id)) { S.halsat.push(f.id); sfx.pick(); hud(); save(); } if (S.halsat.length < HALSA || halsT) return;
  halsT = setTimeout(() => { halsT = 0; if (iStad() && goalNu('omkring')) halsatKlart(); }, 3000); // så att man hinner läsa vad den tredje säger
}
function halsatKlart() {
  finish(goal('omkring')); setTimeout(() => { if (!iStad() || has('tove')) return; sfx.caw(); newQuest('tove'); setTimeout(() => say(M.staden.flingaStirrar), 3000); }, 5200);
}
function prata(f) {
  const [x, z] = f.id === 'tove' ? TOVES : f.salj || f.id === 'frans' ? W.till(...standVid(f.id)) : W.till(f.r.position.x, f.r.position.z);
  if (!P.go(x, z, f.barn || f.kund ? 1.3 : f.a != null ? 1.5 : .5, () => {
    const [a, b] = W.till(f.r.position.x, f.r.position.z); P.seMot([a, b]); setTimeout(() => iStad() && halsa(f), 60); if (f.id === 'gosta' && tygLage() > 2 && goalNu('tyg')) return lagaTyg(); if (f.id === 'gosta' && omGarn()) return; { const k = fragan(f); if (k) return fraga(f, k); } if (f.id === 'gosta' && S.garn && !has('garn')) return say(M.sill.gangenAr); if (f.barn && Sm) return say(M.sill.uteMedDig); if (f.kund) { const n = f.n || 0; f.n = n + 1; f.hal = 4.5; sfx.pick(); return say(tur(M.folk.kund[f.s === 'tove' ? 'tove' : f.id], n)); } if (f.barn) { f.hal = 6; if (omSill()) return; const n = f.n || 0; f.n = n + 1; n % 2 ? sfx.mjau() : sfx.pick(); return say(tur(M.folk.pim, n)); } if (f.a != null) { f.hal = 4; return say(tur(M.folk.forbi, +f.id[1] - 1)); } if (f.id === 'tove') return motTove();
    const n = f.n || 0, l = M.folk.hej[f.id].filter(galler), nytt = !torrt() && !f.vat && M.folk.vattnet[f.id]; if (nytt) f.vat = 1; f.n = n + 1; sfx.pick(); say([f.id, nytt || [l[n % l.length]].flat()[0]]);
  })) sfx.no();
}
let toveN = 0, sillN = 0;
function laga() { // plankorna blir ett helt stånd
  const [x, z] = W.till(W.TOVE[0] - .3, -1.9); P.go(x, z, .5, () => { if (has('stand')) return; const [a, b] = W.till(W.TOVE[0] - .3, -3.3); P.seMot([a, b]); visa(a, 1.4, b, 6, -.1, .7);
    P.do('lyft', 3, 5, () => { sfx.chop(); shake = .08; for (let i = 0; i < 10; i++) fxN.emit(a + rand(-1.2, 1.2), rand(.2, 1.2), b + rand(-1, 1), rand(-1, 1), rand(.4, 1.4), rand(-1, 1), 1.1, .5, 0xa8977a, .4); }, () => { if (has('stand')) return; finish(goal('stand')); sfx.build(); shake = .2; burst(a, 1.5, b, 0xffc86a);
      setTimeout(() => { if (!iStad() || has('lampa')) return; card('tove', M.tove.standetHelt, () => card('lampa', M.tove.alvasLampa, () => { newQuest('lampa'); setTimeout(() => iStad() && !has('lampa') && say(M.tove.svamparna), 3000); })); }, 3400); }); });
}
function tandLampan() {
  const [x, z] = W.till(W.TOVE[0], -1.9); P.go(x, z, .5, () => { if (has('lampa')) return; const [a, b] = W.till(W.TOVE[0], -3.25); P.seMot([a, b]); visa(a, 1.4, b, 9, -.05, .7);
    P.do('pick', 1.8, 1, null, () => { if (has('lampa')) return; finish(goal('lampa')); sfx.fan(); shake = .1; for (let i = 0; i < 5; i++) setTimeout(() => burst(a + rand(-1.4, 1.4), rand(1.2, 3), b + rand(-.6, 1), [0xffc86a, 0x7dffe4, 0xffe9b0][i % 3]), i * 300);
      setTimeout(() => { if (iStad() && has('lampa')) card('tove', M.tove.precisForr, () => card('stjarnplanka', M.tove.alvasStjarna, () => setTimeout(() => { if (!iStad()) return; say(M.tove.genomKanalen); setTimeout(() => { if (!iStad() || has('vacka') || S.vack) return; say(M.tove.vackPappa); setTimeout(() => iStad() && !S.vack && !has('vacka') && newQuest('vacka'), 4200); }, 5600); }, 400))); }, 4200); }); });
}
function motTove() {
  if (goalNu('tyg') && tygLage() < 2) return omTyget();
  if (has('aterse')) return say(has('alvahem') ? tur(M.tove.alvaHemma, toveN++) : M.tove.skyndaPa); if (has('eka')) return say(has('hem') ? tur(M.tove.efterResan, toveN++) : tur(M.tove.foreResan, toveN++)); if (has('ranna') && T2.porlar) return say(tur(M.tove.vattnet, toveN++)); if (has('kanal')) return say(tur(M.tove.pappaVaken, toveN++)); if (has('lampa') && !has('vacka') && toveN % 2 === 0) { toveN++; return say(S.vack ? M.tove.hanDrommer : M.tove.svarvackt); }
  if (has('lampa')) return say(tur(M.tove.lampanLyser, toveN++));
  if (has('stand')) return buildGoal('lampa');
  if (has('pappa')) {
    const klart = () => alla('planka') ? buildGoal('stand') : say(plankor() ? M.tove.plankorRedan(plankor(), FINNS.planka) : M.tove.plankorna(FINNS.planka));
    if (S.tips.includes('berattat')) return klart(); S.tips.push('berattat'); save(); return card('tove', M.tove.igen, klart);
  } if (has('tove')) return say(linor() ? M.tove.fiskelina : M.tove.pappaHamtar);
  if (!has('omkring')) return say(M.tove.hej); if (!out('flinga') && friend('flinga')) call('flinga'); sfx.magic();
  card('tove', M.tove.flickanMorkret, () =>
    card('jag', M.tove.alvasLjus, () =>
      card('tove', M.tove.alvasSyster, () => card('tove', M.tove.standetTrasigt, () => { finish(goal('tove')); setTimeout(() => { if (has('pappa')) return; newQuest('pappa'); S.sniff = 'lina'; hud(); save(); setTimeout(() => iStad() && !linor() && say(M.tove.iMorse), 3000); }, 3600); }))));
}
let anN = 0; const anTorr = () => say(tur(M.staden.torrKanal, anN++));
function vidEkan() {
  if (has('vatten') && !has('eka')) return sjosatt();
  const [x, z] = W.till(W.EKA[0] + 1.3, W.EKA[1] + 1.9); P.go(x, z, .7, () => {
    const [a, b] = W.till(...W.EKA); P.seMot([a, b]); if (has('eka')) return say(M.pappa.bockarnaTomma); if (has('vacka')) return say(M.pappa.ekanTom); if (has('lampa')) return vackForsok(); if (has('pappa')) return say(M.pappa.sover); if (!has('tove')) return say(M.pappa.nagonSover);
    sfx.snark(1); card('pappa', M.pappa.iEkan, () => { W.items.forEach(i => { if (i.type === 'lina' && !S.gone.includes(i.id)) S.gone.push(i.id); }); finish(goal('pappa')); fynd(); setTimeout(() => { if (!iStad() || has('stand')) return; newQuest('stand'); S.sniff = 'planka'; hud(); save(); setTimeout(() => iStad() && !plankor() && say(M.pappa.latHonomSova), 3000); }, 4200); });
  });
}

// ---------- Toves pappa vaknar och springer till kanalen ----------
function vackForsok() {
  if (!S.vack) { sfx.snark(1); say(M.pappa.halla); setTimeout(() => { if (!iStad() || S.vack || has('vacka')) return; card('pappa', M.pappa.vaknarInte, () => { S.vack = 1; track('vacka'); fynd(); hud(); save(); setTimeout(() => iStad() && vsaker() < 1 && say(M.pappa.hittaTre), 500); }); }, 2200); return; }
  const saknas = sakerTill('vacka').filter(k => !hittade(k)); if (saknas.length) { sfx.snark(1); return say(M.pappa.drommer(saknas)); }
  const sill = out('sill') && !Sm.task, n = sill ? COST.vacka / 2 : COST.vacka; if (poor(n, M.kostar.vacka)) return; // med Sill på magen räcker hälften
  if (sill) { Sm.stop(); Sm.task = { ph: 'mage', t: 0 }; sfx.spinn(1); tip('mage'); }
  const [ex, ez] = W.till(...W.EKA); visa(ex, 1.5, ez, 9.5, -.12, .75); let i = 0;
  P.do('pick', 6.6, 3, () => { const k = i++; if (!T2 || k > 2) return; T2.saker[k].visible = true; const p = T2.saker[k].getWorldPosition(V()); burst(p.x, p.y, p.z, 0xffd98a); if (k === 0) say(M.pappa.tjara); else if (k === 1) { sfx.brus(); say(M.pappa.vagor); } else { pay(n); say(M.pappa.klockan); [0, 420, 840].forEach(ms => setTimeout(() => sfx.klocka(), ms)); for (let j = 0; j < 26; j++) fxA.emit(lerp(P.x, ex, j / 26), 1.2 + Math.sin(j / 26 * 3.14) * .8, lerp(P.z, ez, j / 26), 0, .3, 0, 1 + j * .03, .17, 0x8dffe6, 1); } },
    () => { if (!T2) return; T2.vakMal = 1; shake = .1; sfx.fan(); burst(ex, 1.8, ez, 0xffd98a); if (Sm?.task?.ph === 'mage') { Sm.task = null; const s = spot(P, 1.3); Sm.pos.set(s.x, 0, s.z); Sm.vant = 0; }
      setTimeout(() => { if (!iStad() || has('vacka')) return; card('pappav', M.pappa.klarvaken, () => { T2.saker.forEach(m => m.visible = false); finish(goal('vacka')); paSpring(); setTimeout(() => { if (!iStad() || has('kanal')) return; newQuest('kanal'); hud(); save(); setTimeout(() => iStad() && !has('kanal') && say(M.pappa.vanta), 2800); }, 3800); }); }, 1700); });
}
let Pa = null, paSol = 0; // Pa: pappan medan han springer
function paSpring() { const [x, z] = W.till(W.EKA[0] + 1.6, W.EKA[1] + 2.2), [a, b] = W.till(W.SITT[0] + .5, W.SITT[1] - 1.5); Pa = new Mover(x, z, 4.3); Pa.r = .2; Pa.a = 0; if (!Pa.go(a, b, .3, () => Pa = null)) Pa = null; }
function paStep(dt) {
  if (has('eka')) { Pa = null; T2.paL = 0; T2.vakMal = 0; const [x, z] = W.till(...W.SITT); if (paSol) { paSol = 0; W.removeSolid(x, z); } return; }
  if (!has('vacka')) { Pa = null; T2.paL = 0; if (!P.act && T2.vakMal && $('card').hidden && !has('vacka') && (T2.vakT = (T2.vakT || 0) + dt) > 4) { T2.vakMal = 0; T2.vakT = 0; } if (!P.act && !T2.vakMal) T2.saker.forEach(m => m.visible = false); } else { T2.vakMal = 0; if (Pa) { Pa.step(dt); if (Pa && !Pa.path) Pa = null; } if (Pa) { const [u, v] = W.fran(Pa.x, Pa.z); T2.paG = Object.assign(T2.paG || {}, { u, v, y: Pa.pos.y, a: Pa.a - Math.PI / 4, sp: Pa.sp }); T2.paL = 1; } else { if (T2.paL === 1) T2.pa.sj = 0; T2.paL = 2; } }
  const s = T2.paL === 2 ? 1 : 0, [x, z] = W.till(...W.SITT); if (s !== paSol) { paSol = s; s ? W.addCircle(x, z, .34) : W.removeSolid(x, z); }
}
let paN = 0; function motPappa() {
  if (Pa) { sfx.pick(); return say(M.pappa.springer); }
  const [x, z] = W.till(W.SITT[0] + .85, W.SITT[1] - .95), [a, b] = W.till(...W.SITT); if (!P.go(x, z, .5, () => { P.seMot([a, b]);
    if (has('vatten')) return say(tur(M.pappa.efterVattnet, paN++));
    if (has('ranna') && T2.porlar) { if (!Tuss.task) Tuss.go(P.x + .5, P.z + .5, .3); track('vatten'); sfx.brus(); return card('pappav', M.pappa.vattnet, () => card('bavre', M.pappa.bavrarnaRannan, () => card('pappav', M.pappa.vartKanalen, () => { hearts(V(a, 1, b)); sfx.fan(); finish(goal('vatten')); setTimeout(() => { if (!iStad()) return; say(M.pappa.nackrosgolen); setTimeout(() => iStad() && !has('eka') && newQuest('eka'), 5200); }, 4600); }))); }
    if (has('ranna')) return say(M.pappa.hordeNagot);
    if (has('bavrar')) return say(tur(M.pappa.bavrar, paN++)); if (has('kanal')) return say(tur(M.pappa.vantar, paN++));
    if (!Tuss.task) Tuss.go(P.x + .5, P.z + .5, .3);
    card('pappav', M.pappa.inteDroppe, () => card('jag', M.pappa.alvasStjarnor, () => card('pappav', M.pappa.uppstroms, () => { hearts(V(a, 1, b)); sfx.fan(); finish(goal('kanal')); })));
  })) sfx.no();
}

const mitten = g => CAB.includes(g.id) ? HUSET : KOJOR.includes(g.id) ? KOJAN : g.at; // dit pojken vänder sig när han bygger
const redo = id => { const g = goal(id); return kan(g) && !missing(g).length; }, forst = g => goal(g.req.find(x => !has(x))); // forst: uppdraget som måste göras innan
function byggTap(ids) { // tryck på platsen: bygg om allt finns, säg annars vad som saknas
  const l = ids.filter(id => !has(id) && known(goal(id))), v = id => id === S.track, id = l.find(i => v(i) && redo(i)) || l.find(redo) || l.find(i => v(i) && kan(goal(i))) || l.find(i => kan(goal(i))) || l[0]; if (!id) return has('brasa') ? null : say(M.hud.forstEld); if (redo(id)) return buildGoal(id);
  const g = goal(id); track(id); hud(); save(); say(open(g) ? M.hud.saknas(g.name, missing(g).map(k => M.antal(k, g.cost[k] - have(k)))) : M.hud.efter(g.name, forst(g).name));
}
function glittra(dt) { // guldstoft där något är redo att byggas
  if (mode !== 'play' || Math.random() > dt * 16) return; if (iStad()) return; const l = GOALS.filter(g => g.cost && redo(g.id)); if (!l.length) return; const g = l[Math.random() * l.length | 0]; let x, z, r = .6; if (CAB.includes(g.id)) { const a = rand(0, 6.28); x = HUSET[0] + Math.cos(a) * 2.8; z = HUSET[1] + Math.sin(a) * 2.3; r = .2; } else if (g.id === 'lyktor') [x, z] = LAMPS[Math.random() * LAMPS.length | 0]; else [x, z] = g.at || g.plats()[0];
  if (Math.hypot(x - P.x, z - P.z) < 26) fxA.emit(x + rand(-r, r), heightAt(x, z) + rand(.2, .9), z + rand(-r, r), 0, .55, 0, 1.6, .17, 0xffd06a, 1);
}
function buildGoal(id) {
  const g = goal(id); if (has(id) || !known(g) || !open(g)) return; if (has('visa') && !har(g)) { sheet(); return ak(); } if (missing(g).length) return; if (!har(g)) return say(M.hud.vantaTillsHemma); sheet(); track(id); hud(); g.gora ? g.gora() : byggPa(g);
}
function byggPa(g, sist = () => finish(g)) { // gå dit, bygg en stund, och gör sedan klart det
  const [x, z, r] = g.at, [a, b] = mitten(g); P.go(x, z, r, () => { P.seMot([a, b]); P.do(g.mjukt ? 'pick' : 'chop', 1.8, 3, () => { if (g.mjukt) return sfx.dig(); sfx.chop(); for (let i = 0; i < 10; i++) fxN.emit(P.x + Math.sin(P.a) * rand(.6, 2), P.pos.y + .2, P.z + Math.cos(P.a) * rand(.6, 2), rand(-1, 1), rand(.4, 1.4), rand(-1, 1), 1.1, .5, 0xa8977a, .4); }, sist); }); if (dist(P, { x, z }) > 6) say(M.hud.dit(g.dit, g.gor[2]));
}
const pops = [];
// Vad varje bygge tänder i världen. Husets delar tänds via sitt id. Samma lista används för att göra och ångra.
const SYNS = { brasa: fire.lit, yxa: axeProp, stora: torn.lit, ...Ko.part };
function show(id, anim, on = true) {
  const o = SYNS[id] || (CAB.includes(id) ? cab.part[id] : null); if (o) o.visible = on; ruin.vagg.visible = !has('grund'); ruin.skorsten.visible = !has('skorsten'); ruin.hog.forEach(h => h.visible = !has('grund')); stadSyn(); if (on && anim && (CAB.includes(id) || KOJOR.includes(id))) pops.push({ o, t: 0 });
  if (id === 'koja') { W.kojan(on); if (on) for (const m of [Tuss, Kotte, Flinga]) if (m && !m.task && dist(m, KO) < 4 && W.blocked(m.x, m.z)) m.stall(W.ledig(m.x, m.z) || KOJAT); }
}
function finish(g, gratis) { // gratis: inget går åt, för speltestet
  const cost = !gratis && g.cost || {}, [x, z] = CAB.includes(g.id) ? [HUSET[0], HUSET[1] + 1.6] : g.at || [P.x, P.z]; for (const k in cost) { const a = Math.min(S.store[k] || 0, cost[k]); S.store[k] = (S.store[k] || 0) - a; if (cost[k] > a) S.bag[k] -= cost[k] - a; }
  S.built.push(g.id); S.paid[g.id] = cost; if (cost[S.sniff] || SAK[S.sniff] === g.id) S.sniff = null; show(g.id, true); burst(x, heightAt(x, z), z, 0xffc86a);
  if (g.at) { sfx.build(); shake = .2; for (let i = 0; i < 26; i++) fxN.emit(x + rand(-2.5, 2.5), heightAt(x, z) + .2, z + rand(-.5, 1), rand(-1, 1), rand(.3, 1), rand(0, 1.2), 1.7, 1, 0xb5a588, .35); }
  if (g.fore && S.track === g.id) S.prev = g.fore; if (S.track === g.id || !S.track || has(S.track)) after(); nya(); hud(); klarText(g, g.klar); g.sen?.();
  if (!S.fin && HEM.every(has)) { S.fin = 1; setTimeout(() => { document.querySelector('.fri')?.remove(); sfx.fan(); for (let i = 0; i < 5; i++) setTimeout(() => burst(HUSET[0] + rand(-3, 3), heightAt(5, -5) + rand(3, 6), HUSET[1] + 1 + rand(-2, 2), [0xffc86a, 0x7dffe4, 0xff8a6a][i % 3]), i * 380); card('ritning', M.ruinen.klart, () => newQuest('blick')); }, 3600); } save();
}
const nasta = (id, ms) => setTimeout(() => har(goal(id)) && kan(goal(id)) && newQuest(id), ms); // nästa uppdrag i berättelsen, när texten om det förra har hunnit läsas
function sleep(inne) { // hängmattan ger lite glimmer, stugan fyller på helt
  const f = $('fade'); f.classList.add('on'); P.stop(); mode = 'rest'; setTimeout(() => {
    if (S.t > 5) S.day++; S.t = 6.6; S.glim = inne ? 100 : Math.min(100, S.glim + VILA); tired = false; S.lys = 0; P.still = 0; P.stall(inne ? { x: 4.8, z: -4 } : { x: -4.6, z: 1.1 }); Tuss.task = null; Tuss.stall(spot(P, 1.5)); look.copy(P.pos);
    for (const n of KOJDJUR) { const m = DJUR[n].m(); vanish(m); if (!m || !out(n)) continue; paMarken(m); m.stall(spot(P, DJUR[n].avstand)); }
    mode = 'play'; f.classList.remove('on'); say(M.glimmer.godMorgon(S.day, inne, VILA)); hud(); save();
  }, 1300);
}

// ================= Kamera och pekskärm =================
let yaw = Math.PI / 4, zoom = 1.25, zMjuk = 1.25, shake = 0; const ZMIN = .5, ZMAX = 1.25, zooma = z => { zoom = S.zoom = clamp(z, ZMIN, ZMAX); }; const look = V(0, 0, 0), tmp = V(0, 0, 0), ray = new THREE.Raycaster(), intro = { k: 0 };
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, touch ? 2.1 : 2) * q.res); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fxA.u.k.value = fxN.u.k.value = h * R.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); }
const q = { res: 1, t: 0, n: 0, lvl: 0 }; addEventListener('resize', resize); resize();
let flygV = 0, bergK = 0; const kino = { t: 0, k: 0, x: 0, y: 0, z: 0, z0: .7, m: .5, v: 0, vn: 0 }, visa = (x, y, z, t, z0 = .7, m = .5, v = 0) => Object.assign(kino, { x, y, z, t, z0, m, v }); // v: hur långt runt kameran går, vn: hur långt den har kommit
function camera(dt, first) {
  kino.t -= dt; kino.vn += ((kino.t > 0 ? kino.v : 0) - kino.vn) * Math.min(1, dt * 1.6); kino.k += ((kino.t > 0 ? 1 : 0) - kino.k) * Math.min(1, dt * 1.6); const kk = kino.k * kino.k * (3 - 2 * kino.k);
  zMjuk = first ? zoom : zMjuk + (zoom - zMjuk) * Math.min(1, dt * 12); const zz = lerp(zMjuk, ZMAX, kk); // filmade ögonblick visas alltid på samma avstånd
  const port = clamp(1.25 - cam.aspect, 0, .75), D0 = (17 + port * 9) * zz, k = intro.k, e = k * k * (3 - 2 * k), short = innerHeight < 480 ? .88 : 1;
  tmp.set(P.x, P.pos.y + 1, P.z); if (P.sp > 1) tmp.addScaledVector(V(Math.sin(P.a), 0, Math.cos(P.a)), .9); if (kk > .001) tmp.lerp(V(kino.x, kino.y, kino.z), kk * kino.m); const T0 = V(hamC.x + .35 + port * .1, hamC.y + .72, hamC.z + .35); tmp.lerpVectors(T0, tmp, e); { const [u, v] = iStad() ? stadUV() : [0, 0], k = gnag() && u < -40 && e === 1 ? smooth(-18.5, -24, v) * smooth(-50, -43, v) * (.7 + port * 2.4) * (1 - kk * kino.m) : 0; bergK += (k - bergK) * (first ? 1 : Math.min(1, dt * 1.6)); tmp.x += bergK * Math.SQRT1_2; tmp.z -= bergK * Math.SQRT1_2; } first ? look.copy(tmp) : look.lerp(tmp, 1 - Math.exp(-dt * (k < 1 ? 9 : 4.5)));
  const d = lerp(6.4 + port * 5.5, D0 * short, e) * (1 + kino.z0 * kk), p = lerp(lerp(.56, .87 - (1 - zz) * .25, e), .1, flygV), y = lerp(Math.PI / 4 - .12, yaw + kino.vn, e); cam.position.set(look.x + Math.sin(y) * Math.cos(p) * d, look.y + Math.sin(p) * d, look.z + Math.cos(y) * Math.cos(p) * d); cam.position.y = Math.max(cam.position.y, heightAt(cam.position.x, cam.position.z) + 1.2); if (shake > .001) { cam.position.x += rand(-shake, shake) * .3; cam.position.y += rand(-shake, shake) * .3; shake *= Math.exp(-dt * 9); } cam.lookAt(look); cam.updateMatrixWorld(); fog.near = d + 9; fog.far = d + 62; G.WU.fogR.value.set(fog.near, fog.far);
}
const project = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight, tmp.z]; };
function groundAt(sx, sy) { ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2), cam); const { origin: o, direction: d } = ray.ray; const f = t => o.y + d.y * t - heightAt(o.x + d.x * t, o.z + d.z * t); let a = 0; for (let t = .5; t < 110; t += .5) { if (f(t) < 0) { let b = t; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; f(m) < 0 ? b = m : a = m; } return { x: o.x + d.x * b, z: o.z + d.z * b }; } a = t; } return null; }
function tap(sx, sy) {
  if (A?.seg === 1) return svampTap(sx, sy); if (F) return hoppaFram(); if (mode !== 'play') return; if (P.act) return; if (batTap(sx, sy) || ballongTap(sx, sy)) return; let best = null, bd = 1; const c = (x, y, z, r, fn) => { const [a, b, w] = project(x, y, z); if (w > 1) return; const d = Math.hypot(a - sx, b - sy) / r; if (d < bd) { bd = d; best = fn; } }, s = innerHeight / 700 / zoom;
  for (const it of live.values()) if (dist(it, P) < 34) { if (it.kind === 'tree') { c(it.o.position.x, it.o.position.y, it.o.position.z, 44, () => act(it)); c(it.x, it.y + 1, it.z, 30, () => act(it)); } else if (it.kl || it.tak) c(it.o.position.x, it.o.position.y + .2, it.o.position.z, 44, () => act(it)); else c(it.x, it.y + (it.kind === 'birch' ? 1 : .3), it.z, it.kind === 'log' ? 46 : 34, () => act(it)); }
  for (const l of loot) if (l.t > .6) { const o = l.o.position; c(o.x, o.y + .25, o.z, 42, () => grab(l)); }
  c(Tuss.x, Tuss.pos.y + .5, Tuss.z, 32 * Math.max(1, s), pet); for (const w of wild) c(w.x, w.pos.y + .3, w.z, 36, () => { if (friend('kotte')) return say(M.kotte.vild); P.go(w.x, w.z, 4); say(M.kotte.smyg); }); if (Kotte?.leave) c(Kotte.x, Kotte.pos.y + .3, Kotte.z, 34, () => call('kotte')); else if (Kotte && out('kotte')) c(Kotte.x, Kotte.pos.y + .3, Kotte.z, 28, () => { P.go(Kotte.x, Kotte.z, 1.1, () => { P.do('pet', 1.2, 1); sfx.chirp(); hearts(Kotte.pos); }); });
  for (const s of SITS) for (const k of [-.5, 0, .5]) c(s.x + s.u[0] * k, fire.g.position.y + .25, s.z + s.u[1] * k, 26, () => sattDig(s));
  if (iStad()) for (const k of [-.5, 0, .5]) c(BANK.x + BANK.u[0] * k, .5, BANK.z + BANK.u[1] * k, 32, () => sattDig(BANK));
  c(0, fire.g.position.y + .3, 0, 46, () => has('brasa') ? near2({ x: 0, z: 0 }, 1.8, () => say(M.platsen.brasan)) : byggTap(['brasa'])); c(hamC.x, hamC.y + .8, hamC.z, 60, () => near2(hamC, 1.5, () => ask(M.fragor.hangmattan, () => sleep(false)))); c(CHEST[0], chest.g.position.y + .3, CHEST[1], 38, () => near2({ x: CHEST[0], z: CHEST[1] }, 1.2, () => { chest.t = 1.4; redo('vaska') ? ask(M.fragor.vaska, () => buildGoal('vaska')) : sheet('vaska'); })); if (!has('yxa')) c(STUBBEN[0], stump.position.y + .4, STUBBEN[1], 40, () => byggTap(['yxa'])); if (known(goal('lyktor')) && !has('lyktor')) for (const [x, z] of LAMPS) c(x, heightAt(x, z) + 1, z, 40, () => byggTap(['lyktor'])); 
  { const { x, y, z } = HUSP; if (HEM.every(has) && !has('blick')) c(x, y + 1.2, z + 1.5, 95, titta); else if (has('dorr')) c(x - .7, y + 1.2, z + 2, 60, () => P.go(...TROSKEL, () => ask(M.fragor.huset, () => sleep(true)))); else if (!has('ruin')) { ruin.hog.forEach((h, i) => S.lyft.includes(i) || c(x + h.b.x, y + .3, z + h.b.z, 40, () => lyft(i))); c(x, y + .8, z + .2, 95, () => lyft()); } if (CAB.some(id => !has(id) && known(goal(id)))) { const f = () => byggTap(CAB); if (!has('dorr')) c(x, y + .6, z + .4, 95, f); if (has('vaggar')) c(x, y + 3.6, z, 80, f); if (has('vaggar') && !has('skorsten')) c(x + 2.9, y + 1.5, z - .5, 50, () => byggTap(['skorsten'])); } }
  if (!iStad() && dist(P, KO) < 34) { for (const y of has('koja') ? [1, 2.6, 3.9] : [1, 2.6]) c(KO.x - (has('koja') ? .6 : 0), KO.y + y, KO.z, has('koja') ? 62 : 46, kojaTap); if (flyttat()) c(KGP.x, KGP.y + .25, KGP.z, 42, korgTap); if (flyttat()) for (const a of KOJDJUR) if (DJUR[a].m()?.hemma) { const b = boPlats(a); c(b.x, b.y + .2, b.z, 34, () => call(a)); } }
  if (!Flinga?.leave && Flinga && out('flinga')) c(Flinga.x, Flinga.pos.y + Flinga.alt + .3, Flinga.z, 28, () => { sfx.caw(); if (!Flinga.luft) P.go(Flinga.x, Flinga.z, 1, () => { P.do('pet', 1.2, 1); hearts(V(Flinga.x, Flinga.pos.y + Flinga.alt, Flinga.z)); }); }); else if (Flinga?.leave) c(Flinga.x, Flinga.pos.y + Flinga.alt, Flinga.z, 34, () => call('flinga'));
  if (kanTanda()) POST.forEach((p, i) => { if (!S.posts.includes(i) && dist(p, P) < 30) c(p.x, p.y + .8, p.z, 34, () => tand(i)); });
  if (known(goal('flojel')) && !has('fagel') && dist(BO, P) < 34) { const f = () => boVantar() ? act(BO) : near2(BO, 3, () => say(S.fag ? M.korpen.tittarNer : M.korpen.tradet)); c(BO.x, BO.y + 1, BO.z, 40, f); c(BO.x + .3, BO.y + 5.2, BO.z + .3, 48, f); }
  if (dist(W.TORN, P) < 34) { const g = goal('stora'), y = torn.g.position.y, f = () => near2(W.TORN, 2.7, () => { if (goalNu('ringen')) return vidRingen(); if (has('stora')) return say(M.lyktan.brinner); if (known(g) && !missing(g).length) return buildGoal('stora'); say(known(g) ? M.lyktan.forSlat : M.lyktan.gammal); }); c(W.TORN.x, y + 1.2, W.TORN.z, 60, f); c(W.TORN.x, y + 5.5, W.TORN.z, 60, f); }
  if (dist(TU, P) < 30) c(TU.x, tun.g.position.y + 1.1, TU.z, 50, vidTunnel); if (dist(KI, P) < 34) { c(HX.x, HX.y + 1.2, HX.z, 52, haxan); c(KI.x, KI.y + .6, KI.z, 46, haxan); }
  if (T2 && iStad() && !W.broFri()) for (const [u, v] of W.LADOR[0]) c(...W.till(u, v).flatMap((q, i) => i ? [.6, q] : q), 38, ladTap);
  if (Av.f?.r.visible && dist(Av.m, P) < 26) c(Av.f.r.position.x, Av.f.r.position.y + 1.1, Av.f.r.position.z, 50, motAlva); if (Av.tove?.r.visible) { const { x, y, z } = Av.tove.r.position; c(x, y + 1, z, 44, () => say(M.stjarnkallan.toveVidBrasan)); }
  if (T2) for (const f of T2.folk) { const [x, z] = W.till(f.r.position.x, f.r.position.z); if (dist({ x, z }, P) < 34) c(x, 1.15 * f.r.scale.y / 1.3, z, 40, () => prata(f)); if (f.salj || f.id === 'tove') { const [X, Z] = W.till(f.u - W.SIDA[0], -3); c(X, 1.1, Z, 46, () => prata(f)); } }
  if (T2 && iStad()) { const [x, z] = W.till(W.GANG[0], W.GANG[1] + .2); if (dist({ x, z }, P) < 26) c(x, .7, z, 38, vidGangen); } if (T2 && Sm) { if (!Sm.task) c(Sm.x, Sm.pos.y + .3, Sm.z, 30, () => { P.go(Sm.x, Sm.z, 1, () => { P.do('pet', 1.2, 1); sfx.spinn(1); hearts(Sm.pos); }); }); } else if (T2) { const [x, z] = W.till(T2.sill.r.position.x, T2.sill.r.position.z); if (dist({ x, z }, P) < 30) c(x, .3, z, 34, () => { if (!P.go(x, z, 1.1, () => { const [a, b] = W.till(T2.sill.r.position.x, T2.sill.r.position.z); P.seMot([a, b]); T2.pim.hal = 6; if (omSill()) return; sfx.mjau(); say(tur(M.sill.mjau, has('fisk') ? 0 : sillN++ % 2)); })) sfx.no(); }); }
  if (T2 && iStad()) dalTap(c);
  if (T2 && iStad() && T2.paL) { const q = T2.pa.r.position, [x, z] = W.till(q.x, q.z); if (dist({ x, z }, P) < 32) c(x, q.y + 1.2, z, 42, motPappa); }
  if (T2) { const [x, z] = W.till(...W.EKA), [a, b] = W.till(...W.KORG), [e, h] = W.till(...W.BRUNN), [i, j] = W.till(27, 1.8); c(x, .8, z, 60, vidEkan); { const [q, r] = W.till(...W.TORK), i = [...live.values()].find(i => i.type === 'torkfisk'); if (dist({ x: q, z: r }, P) < 26) c(q, 1.1, r, 44, () => i ? act(i) : near2({ x: q, z: r }, 1.3, () => say(has('fisk') || torkad() ? M.platsen.enFiskRacker : torrt() ? M.platsen.fiskTorrt : M.platsen.fisk))); } for (const [m, n] of W.EKOR) { const [q, r] = W.till(m, n); if (dist({ x: q, z: r }, P) < 20) c(q, -1.4, r, 46, () => near2({ x: q, z: r }, 2.2, anTorr)); } { const [q, r] = W.till(W.TOVE[0], -3); if (known(goal('stand'))) c(q, 1.1, r, 54, () => prata(T2.tove)); } c(a, 1, b, 40, () => near2({ x: a, z: b }, 1.7, () => say(M.platsen.eldkorgen))); c(e, 1, h, 40, () => near2({ x: e, z: h }, 1.9, () => say(torrt() ? M.platsen.brunnenTorrt : M.platsen.brunnen))); c(i, 1.6, j, 56, () => { const [u, v] = W.till(25.6, 1.8); P.go(u, v, .5, () => ask(M.fragor.gaHem, () => res(false))); }); }
  if (best) return best(); const g = groundAt(sx, sy); if (!g || iStad() && flottTap(g.x, g.z)) return; if (iStad()) { const [u, v] = W.fran(g.x, g.z); if (v > 14) [g.x, g.z] = W.till(u, 13.9); } if (P.go(g.x, g.z)) { const e = P.path.at(-1); ring.position.set(e[0], Math.max(heightAt(e[0], e[1]), W.waterAt(e[0], e[1])) + .12, e[1]); ring.t = .7; ring.visible = true; } else sfx.no();
}
const ptr = new Map(); let pin = null, dead = false;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp }); if (ptr.size === 2) { const [a, b] = ptr.values(); pin = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(a.y - b.y, a.x - b.x), z: zoom, y: yaw }; P.dir = null; dead = true; } });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; if (p.r && e.buttons) yaw -= (e.clientX - p.x) * .006; p.x = e.clientX; p.y = e.clientY; if (pin && ptr.size === 2) { const [a, b] = ptr.values(); let r = Math.atan2(a.y - b.y, a.x - b.x) - pin.a; r = Math.atan2(Math.sin(r), Math.cos(r)); yaw = pin.y + Math.sign(r) * Math.max(0, Math.abs(r) - .1); if (mode === 'play') zooma(pin.z * pin.d / Math.max(30, Math.hypot(a.x - b.x, a.y - b.y))); } });
const up = e => { const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); if (!ptr.size) { P.dir = null; pin = null; if (!dead && e.type === 'pointerup') { const dt = e.timeStamp - p.t, dx = e.clientX - p.x0, dy = e.clientY - p.y0, d = Math.hypot(dx, dy); if (d < 14 && dt < 400) tap(e.clientX, e.clientY); else if (d > 42 && dt < 300 && mode === 'play') { const [x, z] = toWorld(dx, dy); flick(x, z); S.tips.includes('svep') || S.tips.push('svep'); } } dead = false; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'play') zooma(zoom * Math.exp(e.deltaY * .0012)); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
const toWorld = (dx, dy) => { const l = Math.hypot(dx, dy) || 1, s = Math.sin(yaw), c = Math.cos(yaw); return [(c * dx + s * dy) / l, (-s * dx + c * dy) / l]; };
const keys = new Set(); addEventListener('keydown', e => { if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (e.code === 'Escape') { openMap(false); return sheet(); } if (e.code === 'KeyM' && !e.repeat && mode === 'play') return openMap($('big').hidden); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space' || e.code === 'Digit1') { e.preventDefault(); askDog(); } if (e.code === 'Digit2') sendSq(); if (e.code === 'KeyE' && mode === 'play') pickNear(); if (e.code === 'KeyB') book(); if (e.code === 'KeyL') tandLys(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function steer(dt) {
  if (keys.has('KeyQ')) yaw -= dt * 1.6; if (keys.has('KeyE')) yaw += dt * 1.6; P.dir = null; if (mode !== 'play' || P.act || !$('slut').hidden) return; const k = (a, b) => keys.has(a) || keys.has(b), kx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), ky = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); if (kx || ky) { P.stop(); P.dir = [...toWorld(kx, ky), 1]; return; }
  if (ptr.size === 1 && !dead) { const p = [...ptr.values()][0]; if (performance.now() - p.t > 300) { const [a, b] = project(P.x, P.pos.y + .6, P.z), dx = p.x - a, dy = (p.y - b) * 1.25, d = Math.hypot(dx, dy); P.stop(); if (d > 26) P.dir = [...toWorld(dx, dy), d > 95 ? 1 : .55]; } }
}

// ================= Ljus och dygn =================
const KF = [[0, 0x8fb0ec, 1.7, 0x4a68a4, 0x222c38, 1.7, 0x15243a, 48], [4.6, 0x8fb0ec, 1.4, 0x4c669c, 0x242c34, 1.6, 0x18243a, 40], [5.6, 0xffa070, .9, 0x7a7fa0, 0x2a2824, 1, 0x57606f, 20], [7, 0xffcf92, 3.9, 0x8fa8c8, 0x3e3a26, 1.05, 0x4a5d68, 27], [10, 0xffe3b4, 4.5, 0x9ab4d0, 0x474430, 1.1, 0x4b626c, 40], [15, 0xffe0ac, 4.5, 0x9ab4d0, 0x474430, 1.1, 0x4e6269, 42], [18.5, 0xffb566, 3.9, 0x93a0c0, 0x40382a, 1, 0x5b5a5e, 25], [20.3, 0xff8450, 1.4, 0x6a6f9a, 0x2a2628, .95, 0x453f58, 14], [21.4, 0x8fb0ec, 1, 0x4a6298, 0x222a34, 1.5, 0x18233a, 30], [24, 0x8fb0ec, 1.7, 0x4a68a4, 0x222c38, 1.7, 0x15243a, 48]], ca = new THREE.Color(), cb = new THREE.Color(), mixC = (o, a, b, t) => o.copy(ca.setHex(a)).lerp(cb.setHex(b), t); let nightK = 0; const sd = V(0, 1, 0);
const SKUGGA = 46 / 2048 * 8, riktaSol = () => { sun.target.position.set(Math.round(look.x / SKUGGA) * SKUGGA, look.y, Math.round(look.z / SKUGGA) * SKUGGA); sun.position.copy(sun.target.position).addScaledVector(sd, 55); }; // solen följer kameran i steg om åtta skuggrutor, så att skuggornas kanter inte flimrar
function daylight() {
  const far = F?.seg === 1 ? 640 : 130; if (cam.far !== far) { cam.far = far; cam.updateProjectionMatrix(); }
  if (iStad() && mode !== 'title') return stadsljus(); const h = S.t; let i = 0; while (KF[i + 1][0] <= h) i++; const a = KF[i], b = KF[i + 1], t = (h - a[0]) / (b[0] - a[0]); mixC(sun.color, a[1], b[1], t); sun.intensity = lerp(a[2], b[2], t); mixC(hemi.color, a[3], b[3], t); mixC(hemi.groundColor, a[4], b[4], t); hemi.intensity = lerp(a[5], b[5], t) * 1.75; mixC(fog.color, a[6], b[6], t); const el = lerp(a[7], b[7], t) * Math.PI / 180, day = h > 5.1 && h < 21.2, az = day ? lerp(-2.5, -5.0, (h - 5.1) / 16.1) : -.9 - Math.PI / 1.4;
  sd.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); riktaSol(); nightK = h < 5 || h > 21 ? 1 : h < 6.2 ? smooth(6.2, 5, h) : smooth(19.4, 21, h); setNight(nightK); G.WU.uSun.value.copy(sd); G.WU.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity * .5); G.WU.uSky.value.copy(fog.color).multiplyScalar(1.5); G.WU.uAmb.value = lerp(1, .22, nightK); G.U.uRim.value.copy(hemi.color).multiplyScalar(lerp(.75, .9, nightK));
  if (F?.seg === 1) { Ba.levaHimmel(Hi, T, nightK, skymK(), F.t / FARD()[1], F.stad ? 1 : -1, cam); Ba.himmelsljus(sun, hemi, fog, Hi, sd); riktaSol(); G.U.uRim.value.copy(hemi.color).multiplyScalar(.8); }
}

// ================= Gränssnitt =================
// Pratrutan. En replik är [vem, vad], och bara den som står i M.personer får namn och bild
const lyd = (t, ...a) => typeof t === 'function' ? t(...a) : t; // en text, eller en text som behöver veta något först
let sayT; const ord = t => t.split(' ').map((w, i) => `<span class="ord" style="animation-delay:${i * 45}ms">${w}</span>`).join(' ');
function ruta([vem, txt], val, ms) {
  const namn = M.personer[vem], e = $('say'); e.innerHTML = (namn ? `<div class="namn">${namn}</div>` : '') + `<div class="rad">${namn ? `<div class="bild"><img src="${icons[vem]}" alt=""></div>` : ''}<p>${ord(txt)}</p></div>${val}`; e.hidden = false; { const p = e.querySelector('p'); if (!val && p.offsetHeight < 40) p.style.paddingBottom = '1px'; } // en rad: mitt i, flera rader: lite mer luft under
  e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; clearTimeout(sayT); sayT = setTimeout(() => e.hidden = true, ms);
}
function say(rep) { ruta(rep, '', 3600 + rep[1].length * 52); }
const tur = (rep, n = 0) => [rep[0], rep[1 + n % (rep.length - 1)]]; // nästa i en rad av repliker
const enGang = (id, rep) => { if (S.tips.includes(id)) return false; S.tips.push(id); say(rep); return true; }, tip = (k, arg) => enGang(k, ['', lyd(M.tips[k], arg)]); // det som bara sägs en gång
function ask([fraga, ja], fn) { ruta(['', fraga], `<div class="val"><button id="yes">${ja}</button><button id="no">${M.hud.inteNu}</button></div>`, 12000); $('yes').onclick = () => { $('say').hidden = true; fn(); }; $('no').onclick = () => { $('say').hidden = true; }; }
// Kort med bild. Ett kort är [liten rad, rubrik, stycke, stycke …]. slut: när det stängs, nu: när det visas. Är ett kort redan uppe får det nya vänta
let kortSlut = null; const kort = [];
function card(...a) {
  if (!$('card').hidden) return kort.push(a); const [bild, [over, rubrik, ...stycken], slut, nu] = a, p = stycken.join('\n\n');
  $('cimg').hidden = !icons[bild]; $('cimg').src = icons[bild] || ''; $('ck').textContent = over; $('ct').textContent = rubrik; $('cp').textContent = p; $('cp').classList.toggle('lang', p.length > 260); $('card').hidden = false; $('cp').scrollTop = 0; kortSlut = slut || null; $('cok').focus({ preventScroll: true }); nu?.();
}
$('cok').onclick = () => { $('card').hidden = true; const f = kortSlut; kortSlut = null; f?.(); if (kort.length) card(...kort.shift()); };

// Det ett uppdrag behöver, som små brickor. wanted: det som Tuss nosar efter
const kravs = g => g.steg ? g.steg() : Object.entries(g.cost).map(([k, m]) => ({ k, c: k, t: M.saker[k].namn, n: Math.min(m, have(k)), m }));
const chip = ({ k, t, n, m, c, sil }) => `<span${c ? ` data-c="${c}"` : ''} class="chip${n >= m ? ' ok' : ''}${c && wanted() === c ? ' nos' : ''}${sil ? ' sil' : ''}"><img src="${icons[k]}" alt="">${t} <b>${n}/${m}</b>${c && wanted() === c && n < m ? `<em>${M.hud.tussLetar}</em>` : ''}</span>`, chips = g => kravs(g).map(chip).join('');
// sant när det valda uppdraget har saker kvar att hitta men Tuss inte letar efter någon av dem
const valj = () => { const g = goal(S.track); if (!g || !har(g) || !open(g)) return null; const l = kravs(g).filter(q => q.c && q.n < q.m).map(q => q.c); return l.length && !l.includes(wanted()) ? l[0] : null; };
const ready = () => GOALS.some(g => !g.tyst && har(g) && redo(g.id)); // något annat än själva resan går att göra nu
const TOM = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; // tills stadens bilder är ritade
function matare() { $('orbf').style.height = $('orbg').style.height = S.glim + '%'; $('orbn').textContent = Math.round(S.glim); lysHud(); }
function djurKnapp(a) {
  if (!friend(a.id)) return `<button data-a="?${a.id}" class="lock" aria-label="${M.hud.okantDjur}"><img src="${icons[a.id] || TOM}" alt=""><span>${M.hud.okand}</span></button>`;
  const namn = M.personer[a.id], ute = out(a.id), lit = a.lyser(), b = a.id === 'tuss' && (!valj() || langt) ? behov() : null, sil = b === 'ekorre' || b === 'lina' && !linor();
  return `<button data-a="${a.id}" aria-label="${M.hud.djuret(namn, M.djur[a.id].art, lit ? 'redo' : ute ? '' : 'borta')}" class="${lit ? 'lit' : ute ? '' : 'rest'}"><img src="${icons[a.id] || TOM}" alt="">${b ? `<i${sil ? ' class="sil"' : ''}><img src="${pic(b)}" alt=""></i>` : ''}<span>${ute || a.id === 'kotte' && high ? namn : M.hud.kalla}</span></button>`;
}
function hud() {
  lant.g.visible = known(goal('lyktor')); lant.on.forEach(o => o.visible = has('lyktor'));
  const g = goal(S.track), o = goal(other()), b = $('gother'), v = !!valj(), n = used(), max = cap(); $('goal').hidden = !g; b.hidden = !o;
  if (g) { const bort = has('visa') && open(g) && !har(g); $('gname').textContent = g.name; $('gchips').innerHTML = chips(g); $('gchips').classList.toggle('valj', v); $('gvalj').hidden = !v; $('gbuild').hidden = iScen() || !bort && (!open(g) || missing(g).length > 0); $('gbuild').textContent = !bort ? g.gor[0] : iStad() ? M.hud.resHem : M.hud.resTillStaden; $('gwait').textContent = open(g) ? '' : M.hud.forst(forst(g).name); }
  if (o) b.innerHTML = `<b>${o.name}</b><small>${!open(o) ? M.hud.vantar : o.steg || missing(o).length ? kravs(o).map(q => `${q.t} ${q.n}/${q.m}`).join(', ') : M.hud.redoAtt(o.gor[1])}</small>`;
  matare(); $('orb').setAttribute('aria-label', M.hud.glimmern(Math.round(S.glim)));
  $('bagn').textContent = `${n}/${max}`; $('bag').classList.toggle('full', n >= max); $('bag').classList.toggle('ny', !!S.ny || ready()); $('bag').style.setProperty('--f', Math.min(100, n / max * 100) + '%'); $('bag').setAttribute('aria-label', M.hud.dagboken(n, max));
  const djur = ANIMALS.filter(a => a.ort ? friend(a.id) && a.vid() : friend(a.id) || !vanner(a.id)); $('pets').classList.toggle('fyra', djur.length > 3); $('pets').innerHTML = djur.map(djurKnapp).join('');
  if (!$('sheet').hidden && vy !== 'test') sheet(tab);
}
function lysHud() {
  const b = $('lys'), n = doser(), on = S.lys > 0, s = Math.ceil(S.lys); b.hidden = !harPulver() || !(morkt() || on); if (b.hidden) return; if (b.firstChild.src !== icons.pulver) b.firstChild.src = icons.pulver;
  b.lastChild.textContent = on ? s : n; b.style.setProperty('--f', S.lys / LYS * 100 + '%'); b.classList.toggle('slut', !on && !n); b.classList.toggle('pa', on); b.setAttribute('aria-label', on ? M.hud.pulvretLyser(s) : M.hud.pulvretRacker(n));
}
const book = () => { if (!$('sheet').hidden) return sheet(); const t = S.ny || ready() ? 'bygg' : used() >= cap() ? 'vaska' : tab; S.ny = 0; sheet(t); hud(); };
$('bag').onclick = book; $('lys').onclick = tandLys; $('orb').onclick = () => say(M.glimmer.vad(iStad())); $('gbuild').onclick = e => { e.stopPropagation(); buildGoal(S.track); };
$('pets').onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a) a[0] === '?' ? say(['', M.djur[a.slice(1)].okand]) : DJUR[a].skicka(); };
$('gother').onclick = () => { const o = other(); if (o) { track(o); sfx.pick(); hud(); save(); } };
$('ginfo').onclick = e => { const k = e.target.closest('.chip')?.dataset.c; k ? choose(k) : e.target.closest('#gvalj') && valj() ? choose(valj()) : sheet('bygg'); };

// ---------- Dagboken: uppdrag, ryggsäck och djur ----------
const knapp = (k, v, t, kl = '') => `<button${kl && ` class="${kl}"`} data-${k}="${v}">${t}</button>`, rad = (bild, rubrik, text, kn = '', kl = '') => `<article class="pet${kl && ' ' + kl}"><img src="${bild || TOM}" alt=""><div><h3>${rubrik}</h3><p>${text}</p></div>${kn}</article>`, fotnot = t => `<p class="note">${t}</p>`;
const loggRad = g => { const o = open(g), vald = S.track === g.id; return `<article class="${vald ? 'cur' : ''}"><div><h3>${g.name}</h3><p>${o ? g.txt : M.meny.kraver(forst(g).name)}</p><div class="chips">${chips(g)}</div></div>${g.las?.() ? knapp('las', 1, M.meny.las) : ''}${o && !missing(g).length ? knapp('b', g.id, g.gor[0], 'go') : vald ? `<em>${M.meny.vald}</em>` : knapp('f', g.id, M.meny.valj)}</article>`; };
const SIDOR = {
  bygg() { // bara det som är kvar att göra, valt uppdrag först
    const l = GOALS.filter(g => known(g) && !has(g.id)).sort((a, b) => (b.id === S.track) - (a.id === S.track)), del = (rubrik, l) => l.length ? `<h4>${rubrik}</h4>${l.map(loggRad).join('')}` : '', bort = l.filter(g => !har(g)).length;
    return del(M.meny.berattelsen, l.filter(g => !g.opt && har(g))) + del(M.meny.vidSidan, l.filter(g => g.opt && har(g))) + (GOALS.every(g => has(g.id) || g.opt) ? fotnot(M.meny.fortsattning) : '') + (bort ? fotnot(M.meny.vantar(bort, iStad())) : '');
  },
  vaska() {
    const m = M.meny, stad = iStad(), n = doser(), w = wanted(), ballong = has('flyg');
    return `<div class="load"><b>${m.fylld(used(), cap())}</b><div><span style="width:${Math.min(100, used() / cap() * 100)}%"></span></div><p>${m.platser}</p></div>`
      + (has('resa') ? rad(icons[ballong ? 'ballong' : 'karta'], ...(ballong ? m.ballongen : m.overBergen)(stad), knapp('res', 1, ballong ? m.flyg : m.gaDit)) : '')
      + (harPulver() ? rad(icons.pulver, ...m.pulver(has('haxa'), LYS, n), n && morkt() ? knapp('lys', 1, m.tand) : '') : '')
      + (has('ruin') ? rad(icons.ritning, M.alva.namn, m.sidor(lasta() + 1, M.alva.plan.length), knapp('las', 1, m.las)) : '')
      + `<div class="grid">${Object.keys(ITEM).map(k => `<button data-s="${k}" class="${have(k) ? '' : 'none'}${w === k ? ' sel' : ''}" aria-pressed="${w === k}"><img src="${icons[k]}" alt=""><b>${M.saker[k].namn}<br><i>${S.bag[k] || 0}</i> + <i>${S.store[k] || 0}</i> ${m.iKistan}</b><small>${lyd(M.saker[k].finns, COST)}</small></button>`).join('')}`
      + (S.van && !vanner('kotte') ? `<button data-s="ekorre" class="unk${w === 'ekorre' ? ' sel' : ''}"><img src="${icons.kotte}" alt=""><b>${m.okantSpar[0]}</b><small>${m.okantSpar[1]}</small></button>` : '') + `</div>${fotnot(m.nosa)}`;
  },
  djur: () => ANIMALS.filter(a => !a.ort || has('resa')).map(a => {
    const v = vanner(a.id), d = M.djur[a.id], stad = iStad(), bor = flyttat() && KOJDJUR.includes(a.id); if (!v) return rad(icons[a.id], M.hud.okantDjur, d.okand, '', 'unk');
    return rad(icons[a.id], M.meny.vannen(M.personer[a.id], d.art), lyd(d.om, svOk()) + (bor ? M.meny.iKojan(a.id, stad, korgen().length, Kj.KORGMAX) : '') + (a.cost && !(stad && flyttat()) ? M.meny.kostar(a.cost) : ''), a.bored && friend(a.id) && (!a.ort || stad) ? knapp('k', a.id, out(a.id) ? M.meny.latVila : M.hud.kalla) : '');
  }).join(''),
  test: () => testMeny(),
};
let tab = 'bygg', vy = '';
function sheet(t = '') { // utan sida stängs boken
  $('sheet').hidden = !t; if (!t) return; vy = t; if (t !== 'test') tab = t; $('tabs').innerHTML = Object.entries(M.meny.flikar).map(([k, n]) => `<button data-t="${k}" aria-pressed="${k === t}">${n}</button>`).join(''); $('body').innerHTML = SIDOR[t]();
}
const lasPlanen = () => card('ritning', [M.alva.hittade(lasta() + 1, M.alva.plan.length), M.alva.namn, ...M.alva.plan.slice(0, lasta() + 1), ...S.tips.includes('medd') ? M.alva.brev.slice(2) : []]), ljudText = () => { $('snd').textContent = S.mute ? M.meny.ljudAv : M.meny.ljudPa; };

// ---------- Endast för speltest: gör uppdrag klara utan att samla, ångra dem eller börja om. Öppnas genom att hålla in "Speltest" en sekund ----------
const provbar = g => !has(g.id) && (!g.ort || iStad()) && (kan(g) || !!g.prov?.()); // går att göra klart härifrån
const namnen = l => l.map(g => g.name), angraKnapp = id => knapp('angra', id, M.test.angra);
const testDjur = () => ANIMALS.filter(a => a.via && (a.ort || !iStad())).map(a => { // djuren överst, så att man ser var en vän kan ångras
  const g = goal(a.via), d = has(a.via), namn = M.personer[a.id]; return rad(icons[a.id], namn, d ? M.test.arVan(g.name, namnen(beror(a.via))) : M.test.inteVan(g.name), d ? angraKnapp(a.via) : provbar(g) ? knapp('klar', a.via, M.test.blivan) : '', d ? 'done' : 'unk');
}).join('');
const testRad = g => {
  const d = has(g.id), b = d ? namnen(beror(g.id)) : [], f = [...g.after || [], ...g.req || []].find(x => !has(x)), vad = d ? b.length ? M.test.angrarAven(b) : M.test.klart : g.id === S.track ? M.test.valt : kan(g) ? '' : f ? M.test.dykerUppEfter(goal(f).name) : g.dyker;
  return `<article class="${d ? 'done' : ''}"><div><h3>${g.name}</h3><p>${vad}</p></div>${d ? angraKnapp(g.id) : provbar(g) ? knapp('klar', g.id, M.test.gorKlart) : ''}</article>`;
};
const testMeny = () => {
  const stad = iStad(), l = GOALS.filter(g => !g.igen && (!stad || g.ort === 'stad')); if (!stad) l.sort((a, b) => has(a.id) - has(b.id) || (b.id === S.track) - (a.id === S.track)); // i staden i den ordning de kommer, hemma det som är kvar först
  return `<h3>${M.test.namn}</h3><p>${M.test.om}${stad ? M.test.baraStaden : ''}</p>` + testDjur() + (stad && (has('pil') || kan(goal('pil'))) ? `<article class="hoppa"><div><h3>${M.test.hoppaTill[0]}</h3><p>${M.test.hoppaTill[1]}</p><div class="knappar">${HOPP.map(([n], i) => knapp('hopp', i, n)).join('')}</div></div></article>` : '')
    + l.map(testRad).join('') + `<button id="svag">${M.test.sankGlimmern(SVAG)}</button><button id="tom">${M.test.tom}</button><button id="reset">${M.test.borjaOm}</button>`;
};
const SVAG = 20, HOPP = [ // plats, hur långt Pinne har öppnat (0-2), hur långt hjortjakten har kommit
  ['dammen', [-58, -14.5], 0, 0], ['backen', [-46.4, -36], 1, 0], ['brynet', [-58, -61], 2, 0], ['sparen', [-57.9, -76.4], 2, 2], ['ringen', [-51.6, -84.6], 2, 3], ['hjorten', [-45, -96.5], 2, 4], ['svarta', [-37.6, -104.6], 2, 5], ['ljuset', [-4.6, -125.4], 2, 6], ['tjarnen', [5.4, -126.2], 2, 6], ['alvasljus', [27.4, -113.3], 2, 7], ['stjarnkallan', W.KALLV, 2, 8],
].map(([k, ...q]) => [M.test.hopp[k], ...q]);
function hoppa([, [u, v], oppet, jakt]) {
  flSlut(); if (!has('pil')) klar('pil'); if (oppet < 2 && has('forbi')) angra('forbi'); if (has('bla') && jakt < 5) angra('bla'); if (oppet === 2 && !has('forbi')) klar('forbi'); if (jakt > 4) { if (has('svart')) angra('svart'); svBort(); if (!has('bla')) klar('bla'); if (jakt > 5) klar('svart'); if (jakt > 6) klar('ljuset'); if (jakt > 7) klar('alva'); kallBort(); } if (!has('pil')) return;
  if (smyg) slutSmyg(); strT = null; if (oppet < 2) { S.gnag = oppet; S.strom = 0; } S.sk = jakt; if (jakt < 3) S.seen = S.seen.filter(n => n !== 'morka'); glom(...JAKTORD); lugnaHjorten(); T2.skog.h.dold = 1;
  P.stop(); P.act = null; satt = null; Tuss.stop(); Tuss.task = Tuss.lek = null; slappPinne(); if (v < -40) slappSill(); W.berg(stigOppen()); P.stall(W.till(u, v)); Tuss.stall(W.till(u + 1.1, v + .33)); { const [a, b] = W.till(u, v), [c, d] = W.till(u, v - 1); P.a = Tuss.a = Math.atan2(c - a, d - b); }
  const id = oppet < 2 ? 'forbi' : jakt > 7 ? 'stjarnor' : jakt > 6 ? 'alva' : jakt > 5 ? 'ljuset' : jakt > 4 ? 'svart' : 'bla'; if (known(goal(id))) track(id); if (u > 0 && id === 'ljuset') { S.tips.push('gul1'); S.flotte = 0; } sheet(); hud(); save();
}
const beror = id => { const u = []; for (const g of GOALS) if ((g.req?.includes(id) || g.after?.includes(id)) && id !== 'brasa' && has(g.id)) for (const q of [...beror(g.id), g]) u.includes(q) || u.push(q); return u; }; // klara uppdrag som vilar på id, ytterst först
function angra(id) { // det som användes läggs tillbaka i kistan
  if (!has(id)) return; P.stop(); P.act = null; Tuss.task = null;
  for (const g of [...beror(id), goal(id)]) {
    if (g.vann) { const m = DJUR[g.vann].m(); S.friends = S.friends.filter(f => f !== g.vann); away(g.vann, false); if (m) scene.remove(m.m.r); high = null; }
    laggTillbaka(g.id); g.ogjort?.(); if (g.vann) continue;
    S.built = S.built.filter(b => b !== g.id); for (const [k, n] of Object.entries(S.paid[g.id] || g.cost || {})) S.store[k] = (S.store[k] || 0) + n; delete S.paid[g.id]; for (let i = pops.length; i--;) if (pops[i].o === (cab.part[g.id] || Ko.part[g.id])) { pops[i].o.scale.setScalar(1); pops.splice(i, 1); } show(g.id, false, false);
  }
  S.kand = S.kand.filter(k => known(goal(k))); trad(); fynd(); if (!HEM.every(has)) S.fin = 0; S.prev = null; S.track = known(goal(id)) ? id : nextGoal(); hud(); save();
}
function laggTillbaka(id) { // uppdragets saker ligger där de låg från början. hem: platsen, för en sak som någon har fått ner
  for (const i of W.items) if (i.q === id) { S.gone = S.gone.filter(x => x !== i.id); if (live.delete(i.id)) scene.remove(i.o); i.ner = 0; if (i.hem) [i.x, i.z, i.y] = i.hem; }
}
// Det som uppdragen i speltestet ska göra klart eller göra ogjort, utöver sina egna rader i GOALS
const JAKTORD = ['pinskog', 'ringen2', 'led1', 'led2', 'led3', 'led4', 'ledv', 'led3v']; // det som sägs under hjortjakten
const lugnaHjorten = () => { if (T2) Object.assign(T2.skog.h, { lopp: null, plats: -1, syn: 0 }); }, ljustIgen = () => { slappSkimmer(); svBort(); };
function glomHjorten() { glom('skimstad', 'skimbrun', 'estskim', ...JAKTORD); S.seen = S.seen.filter(n => n !== 'morka'); S.sk = 0; if (smyg) slutSmyg(); lugnaHjorten(); }
function stangStigen() { S.gnag = S.strom = S.luva = S.sk = 0; strT = null; glom('luva', 'ris', 'risminne'); if (Pm) Pm.task = null; }
function hungrigIgen() { slappSill(); if (T2) T2.ater = 0; clearTimeout(fiskT); clearTimeout(garnT); fiskT = garnT = 0; S.fisk = S.garn = 0; glom('ojda', 'sillhem'); if (S.sniff === 'torkfisk') S.sniff = null; }
function tomBona() { S.korg = []; S.korgT = 0; for (const n of KOJDJUR) { const m = DJUR[n].m(); if (m) { m.task = m.kl = null; m.hemma = m.climb = m.up = 0; m.m.r.visible = false; } } }
function fuskKotte() { const m = wild[0]; if (m) { m.stall(spot(P, 1.6)); m.m.r.visible = true; S.van = 1; befriend(m); } return true; }
function fuskFlinga() { S.fag = 1; trad(); vild.stall(spot(P, 1.6)); vild.pop = 1; vanFlinga(vild); return true; }
function klar(id) {
  const g = goal(id); if (!g || !provbar(g)) return; Tuss.task = null; const efter = g.fusk?.(); if (efter === true) return;
  for (const i of W.items) if (i.q === id && !S.gone.includes(i.id)) S.gone.push(i.id); fynd(); P.stop(); P.act = null; finish(g, true); efter?.();
}
function tom() { // sakerna läggs tillbaka i skogen, annars kan de ta slut
  S.bag = {}; S.store = {}; P.stop(); P.act = null; Tuss.task = null; scent = null; for (const l of loot.splice(0)) scene.remove(l.o); if (Kotte?.task) { Kotte.task = null; Kotte.up = 0; Kotte.climb = 0; }
  S.gone = W.items.filter(it => { if (it.kind === 'fynd') return S.gone.includes(it.id); if (live.has(it.id)) return false; if (it.kind === 'log') { if (dist(it, P) < 1.5) return true; W.addCircle(it.x, it.z, .55); } spawn(it); return false; }).map(it => it.id); hud(); save();
}
{ const b = $('ptest'), T = M.test; let h = 0; const slut = () => { clearTimeout(h); h = 0; b.classList.remove('hall'); }; b.textContent = T.namn; b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); clearTimeout(h); b.classList.add('hall'); b.textContent = T.hallIn; h = setTimeout(() => { slut(); b.textContent = T.namn; sheet('test'); }, 1000); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (h) { slut(); setTimeout(() => b.textContent = T.namn, 1200); } }; b.oncontextmenu = e => e.preventDefault(); }

// Vad knapparna i boken gör: den med data-t="djur" öppnar djursidan, den med id="tom" tömmer ryggsäcken och så vidare
const kvarIBoken = f => { const y = $('body').scrollTop; f(); sheet('test'); $('body').scrollTop = y; }, TRYCK = {
  t: sheet, b: buildGoal, hopp: i => hoppa(HOPP[i]), klar: id => kvarIBoken(() => klar(id)), angra: id => kvarIBoken(() => angra(id)), las() { sheet(); lasPlanen(); }, f(id) { track(id); hud(); save(); }, s(k) { sheet(); choose(k); }, lys() { sheet(); tandLys(); }, res() { sheet(); ak(); }, k(id) { sheet(); toggle(id); },
  x: () => sheet(), snd() { S.mute = S.mute ? 0 : 1; mute(!!S.mute); ljudText(); }, svag() { S.glim = Math.min(S.glim, SVAG); hud(); sheet(); },
  tom() { kvarIBoken(tom); const k = $('tom'); k.textContent = M.test.tomt; setTimeout(() => k.textContent = M.test.tom, 2500); },
  reset(_, b) {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = M.test.saker; setTimeout(() => { delete b.dataset.sure; b.textContent = M.test.borjaOm; }, 3500); return; }
    try { localStorage.removeItem(KEY); } catch { } S = START(); S.x = undefined; window.claude?.hot?.snapshot(() => ({})); location.reload(); mode = 'title';
  },
};
$('sheet').onclick = e => { const b = e.target.closest('button'); if (e.target.id === 'sheet') return sheet(); if (!b) return; const k = Object.keys(b.dataset).find(k => TRYCK[k]) || b.id; TRYCK[k]?.(b.dataset[k], b); };

// ---------- Djur utanför skärmen: en pil och en bild i kanten ----------
const ptrs = Object.fromEntries(ANIMALS.map(a => { const e = document.createElement('div'); e.className = 'ptr'; e.hidden = true; e.innerHTML = '<b></b><img alt="">'; $('hud').append(e); return [a.id, e]; })), mimg = {}; // mimg: samma bilder på den stora kartan
const djurBild = id => { (mimg[id] ||= new Image()).src = ptrs[id].lastChild.src = icons[id]; }; for (const a of ANIMALS) if (!a.ort) djurBild(a.id);
function pointers() {
  const w = innerWidth, h = innerHeight, L = 38, Rr = w - 38, Tp = Math.min(200, h * .36), Bt = h - 124; ANIMALS.forEach(a => {
    const e = ptrs[a.id], m = out(a.id) ? a.m() : null; if (!m || a.ort && (m.task || !iStad()) || smyg || flPa() || Sv.fynd || Sv.gar || Kl.mote || Kl.vack || Kl.hem || mode !== 'play') { e.hidden = true; return; } const [x, y, z] = project(m.x, m.pos.y + .4 + (m.up || m.alt || 0), m.z), on = z < 1 && x > -8 && x < w + 8 && y > -8 && y < h + 8; e.hidden = on; if (on) return;
    const X = m.x - P.x, Z = m.z - P.z, c = Math.cos(yaw), s = Math.sin(yaw), dx = c * X - s * Z, dy = (s * X + c * Z) * .8, v = Math.atan2(dy, dx), ox = w / 2, oy = (Tp + Bt) / 2, k = Math.min((Rr - L) / 2 / Math.max(.001, Math.abs(Math.cos(v))), (Bt - Tp) / 2 / Math.max(.001, Math.abs(Math.sin(v))));
    e.style.transform = `translate(${ox + Math.cos(v) * k}px,${oy + Math.sin(v) * k}px)`; e.firstChild.style.transform = `rotate(${v}rad)`;
  });
}
// oupptäckt mark: rutnät om 4 m som avslöjas där pojken går
const FN = 55, FC = W.SIZE / FN, SEE = 17, fogA = new Uint8Array(FN * FN), fogCv = document.createElement('canvas'); fogCv.width = fogCv.height = FN; const fogX = fogCv.getContext('2d'); let fogAt = -1;
function reveal(x, z, rad = SEE) { if (W.iStad(x)) return; let ch = 0; for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const k = j * FN + i; if (!fogA[k] && Math.hypot((i + .5) * FC - W.HALF - x, (j + .5) * FC - W.HALF - z) < rad) fogA[k] = ch = 1; } if (ch) fogDraw(); }
function fogDraw() { const im = fogX.createImageData(FN, FN); let n = 0, all = 0; for (let k = 0; k < FN * FN; k++) { im.data.set([29, 38, 34, fogA[k] ? 0 : 255], k * 4); const i = k % FN, j = k / FN | 0; if (i > 2 && j > 2 && i < FN - 3 && j < FN - 3) { all++; n += fogA[k]; } } fogX.putImageData(im, 0, 0); S.fog = fogA.join(''); $('mpct').textContent = M.hud.upptackt(Math.round(n / all * 100)); }
function fogLoad() { fogA.fill(0); if (S.fog?.length === FN * FN) for (let k = 0; k < fogA.length; k++) fogA[k] = +S.fog[k]; else { reveal(0, 0, 20); for (const p of W.PLACES) if (S.seen.includes(p.id)) reveal(p.x, p.z, p.r); } reveal(P.x, P.z); fogDraw(); }
function house(g, x, y, r) { g.lineJoin = 'round'; g.lineWidth = r * .5; g.strokeStyle = '#1d140b'; const roof = () => { g.beginPath(); g.moveTo(x - r * 1.25, y); g.lineTo(x, y - r * 1.15); g.lineTo(x + r * 1.25, y); g.closePath(); }; g.beginPath(); g.rect(x - r * .85, y - r * .1, r * 1.7, r * 1.1); g.stroke(); roof(); g.stroke(); g.fillStyle = '#f3dfb4'; g.fillRect(x - r * .85, y - r * .1, r * 1.7, r * 1.1); g.fillStyle = '#d4553a'; roof(); g.fill(); g.fillStyle = '#5a3820'; g.fillRect(x - r * .25, y + r * .3, r * .5, r * .7); }
// var namnen i staden står på kartan. Mörka hörnet får ett nytt namn när Toves lampa lyser där
const SKYLTAR = { gatan: [6, 1.6], granden: [10.6, -13], garden: [-3, -22.5], kanalen: [-4, 12.6], hornet: [-22, 1.5], uppstroms: [-44, 15], dammen: [-61, -25], ovanfor: [-45, -35], brynet: [-58, -61], stjarnkallan: [W.KALLA.u, W.KALLA.v - 5] }, heter = id => id === 'hornet' && has('lampa') ? 'toves' : id;
// stora kartan: dra, nyp, tryck för att gå
const bc = $('bigc'), bg = bc.getContext('2d'), mv = { x: 0, z: 0, s: 3 }, mp = new Map(); let mpin = null, mmove = 0;
function openMap(on) { $('big').hidden = !on; if (!on) return; sheet(); P.dir = null; keys.clear(); const b = bc.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); bc.width = b.width * d; bc.height = b.height * d; mv.d = d; mv.x = P.x; mv.z = P.z; mv.s = Math.max(b.width, b.height) / (iStad() ? 62 : 175); $('mpct').hidden = iStad(); bigMap(); }
const toMap = (x, z) => { const c = Math.cos(yaw), s = Math.sin(yaw), X = x - mv.x, Z = z - mv.z; return [bc.width / 2 + (c * X - s * Z) * mv.s * mv.d, bc.height / 2 + (s * X + c * Z) * mv.s * mv.d]; }, unMap = (dx, dy) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [(c * dx + s * dy) / mv.s, (-s * dx + c * dy) / mv.s]; };
// det valda uppdragets platser och det Flinga sett
const mal = () => { const g = goal(S.track); return g && !has(g.id) && open(g) && g.plats ? g.plats() : []; }, synMark = () => markT > 0 ? marken.filter(m => wild.includes(m) || live.has(m.id)) : [];
function bigMap() {
  const g = bg, w = bc.width, h = bc.height, d = mv.d, k = mv.s * d; { const c = iStad() ? W.STAD.x : 0; mv.x = clamp(mv.x, c - 100, c + 100); } mv.z = clamp(mv.z, iStad() ? -165 : -100, 100); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1d2622'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(yaw); g.scale(k, k); g.translate(-mv.x, -mv.z); g.drawImage(G.mapCanvas, -W.HALF, -W.HALF, W.SIZE, W.SIZE); g.imageSmoothingQuality = 'high'; g.drawImage(fogCv, -W.HALF, -W.HALF, W.SIZE, W.SIZE); if (iStad()) St.karta(g, has('kanal'), S.seen.includes('dammen'), has('ranna')); g.setTransform(1, 0, 0, 1, 0, 0);
  g.textAlign = 'center'; const label = (t, x, y, c = '#f8efd8', z = 22) => { g.font = `500 ${z * d}px 'Grenze Gotisch',Georgia,serif`; g.lineWidth = 5 * d; g.lineJoin = 'round'; g.strokeStyle = '#10170fd0'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  for (const p of W.PLACES) { const [x, y] = toMap(p.x, p.z); const hemma = p.id === 'glantan'; if (hemma) house(g, x, y, 13 * d); if (hemma || S.seen.includes(p.id)) label(M.platser[p.id], x, hemma ? y + 34 * d : y); }
  if (iStad()) for (const id in SKYLTAR) if (S.seen.includes(id)) label(M.platser[heter(id)], ...toMap(...W.till(...SKYLTAR[id])));
  if (!iStad() && has('koja')) house(g, ...toMap(KO.x, KO.z), 9 * d);
  for (const i of S.posts) { const [x, y] = toMap(POST[i].x, POST[i].z); g.fillStyle = '#0a3a3a'; g.beginPath(); g.arc(x, y, 4.5 * d, 0, 7); g.fill(); g.fillStyle = '#8dffe6'; g.beginPath(); g.arc(x, y, 3 * d, 0, 7); g.fill(); }
  const ruta = (x, y, r, c) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.closePath(); g.lineWidth = 3.5 * d; g.lineJoin = 'round'; g.strokeStyle = '#1d140b'; g.stroke(); g.fillStyle = c; g.fill(); };
  for (const m of synMark()) ruta(...toMap(m.x, m.z), 8 * d, '#dcecff'); for (const m of mal()) ruta(...toMap(m[0], m[1]), 12 * d, '#ffd76a');
  if (P.goal && P.path) { const [x, y] = toMap(P.goal.x, P.goal.z); g.strokeStyle = '#ffe3a0'; g.lineWidth = 3 * d; g.beginPath(); g.arc(x, y, 8 * d, 0, 7); g.stroke(); }
  for (const a of ANIMALS) { const m = out(a.id) ? a.m() : null, bild = mimg[a.id]; if (!m || !bild) continue; const [x, y] = toMap(m.x, m.z), r = 13 * d; g.fillStyle = '#161c1c'; g.strokeStyle = '#e0b75c'; g.lineWidth = 2 * d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); if (bild.complete) g.drawImage(bild, x - r, y - r, r * 2, r * 2); }
  const [x, y] = toMap(P.x, P.z); g.translate(x, y); g.rotate(yaw - P.a + Math.PI); g.scale(d, d); g.fillStyle = '#ffe2a0'; g.strokeStyle = '#2a1c0c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 13); g.lineTo(0, 7); g.lineTo(-11, 13); g.closePath(); g.stroke(); g.fill();
}
const mzoom = f => { mv.s = clamp(mv.s * f, 1.6, 22); bigMap(); };
bc.addEventListener('pointerdown', e => { bc.setPointerCapture(e.pointerId); if (!mp.size) mmove = 0; mp.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (mp.size === 2) { const [a, b] = mp.values(); mpin = { d: Math.hypot(a.x - b.x, a.y - b.y), s: mv.s }; mmove = 99; } });
bc.addEventListener('pointermove', e => { const p = mp.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; mmove += Math.hypot(dx, dy); if (mp.size === 1 && mmove > 8) { const [a, b] = unMap(dx, dy); mv.x -= a; mv.z -= b; } else if (mp.size === 2) { const [a, b] = mp.values(); mv.s = clamp(mpin.s * Math.hypot(a.x - b.x, a.y - b.y) / mpin.d, 1.6, 14); } bigMap(); });
const mup = e => { if (!mp.delete(e.pointerId) || mp.size || e.type !== 'pointerup' || mmove > 8) return; const b = bc.getBoundingClientRect(), [x, z] = unMap(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2), X = mv.x + x, Z = mv.z + z; if (mode !== 'play' || P.act) return; if ((iStad() || Math.max(Math.abs(X), Math.abs(Z)) < 104) && P.go(X, Z)) { openMap(false); say(M.platsen.langVag); } else sfx.no(); };
bc.addEventListener('pointerup', mup); bc.addEventListener('pointercancel', mup); bc.addEventListener('wheel', e => { e.preventDefault(); mzoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
$('mapb').onclick = () => mode === 'play' && openMap(true); $('mx').onclick = () => openMap(false); $('mplus').onclick = () => mzoom(1.4); $('mminus').onclick = () => mzoom(1 / 1.4); $('mme').onclick = () => { mv.x = P.x; mv.z = P.z; bigMap(); }; addEventListener('resize', () => $('big').hidden || openMap(true));
const mm = $('map'), mg = mm.getContext('2d'); let mmT = 0, placeN = '';
function minimap() {
  const s = mm.width, r = s / 2, sc = s / 76; mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#1d2622'; mg.fillRect(0, 0, s, s); mg.translate(r, r); mg.rotate(yaw); mg.scale(sc, sc); mg.translate(-P.x, -P.z); { const k = Math.round(P.x) * 999 + Math.round(P.z); if (k !== fogAt) { fogAt = k; reveal(P.x, P.z); } } mg.drawImage(G.mapCanvas, -W.HALF, -W.HALF, W.SIZE, W.SIZE); mg.drawImage(fogCv, -W.HALF, -W.HALF, W.SIZE, W.SIZE); if (iStad()) St.karta(mg, has('kanal'), S.seen.includes('dammen'), has('ranna'));
  const dot = (x, z, c, q) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), k = d > 35 ? 35 / d : 1; mg.fillStyle = '#000a'; mg.beginPath(); mg.arc(P.x + dx * k, P.z + dz * k, q + .7, 0, 7); mg.fill(); mg.fillStyle = c; mg.beginPath(); mg.arc(P.x + dx * k, P.z + dz * k, q, 0, 7); mg.fill(); };
  if (Tuss.task?.ph === 'wait') dot(Tuss.x, Tuss.z, '#ffd76a', 2); else dot(Tuss.x, Tuss.z, '#e0954a', 1.3); if (near) dot(near.x, near.z, '#9dffb0', 1.5); for (const m of synMark()) dot(m.x, m.z, '#dcecff', 1.6); for (const m of mal()) if (Math.hypot(m[0] - P.x, m[1] - P.z) > 3) dot(m[0], m[1], '#ffd76a', 2.3);
  { const c = Math.cos(yaw), q = Math.sin(yaw), X = -P.x, Z = -P.z, d = Math.hypot(X, Z), k = d > 33 ? 33 / d : 1; mg.setTransform(1, 0, 0, 1, 0, 0); if (d > 5 && !iStad()) house(mg, r + (c * X - q * Z) * k * sc, r + (q * X + c * Z) * k * sc, s * .062); }
  if (!$('big').hidden) bigMap(); mg.setTransform(1, 0, 0, 1, r, r); mg.rotate(yaw - P.a + Math.PI); mg.fillStyle = '#ffe2a0'; mg.strokeStyle = '#2a1c0c'; mg.lineWidth = s * .012; mg.beginPath(); mg.moveTo(0, -s * .065); mg.lineTo(s * .042, s * .05); mg.lineTo(0, s * .025); mg.lineTo(-s * .042, s * .05); mg.closePath(); mg.fill(); mg.stroke();
  const pl = iStad() ? heter(W.plats(P.x, P.z)) : W.PLACES.find(q => Math.hypot(q.x - P.x, q.z - P.z) < q.r)?.id || 'skogen'; if (pl !== placeN) { // ny plats: namnet visas stort första gången
    placeN = pl; $('place').textContent = M.platser[pl]; if (!S.seen.includes(pl) && mode === 'play') { S.seen.push(pl); if (pl === 'morka' && goalNu('bla')) { sfx.fan(); fri(M.skogen.delTre, 'klar'); } else if (S.seen.length > 1) platsnamn(pl); }
  }
  const tva = n => String(n | 0).padStart(2, '0'); $('time').textContent = iStad() ? M.hud.skymning : M.hud.dag(S.day, `${tva(S.t)}:${tva((S.t % 1 * 6 | 0) * 10)}`);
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
  if (mode === 'title') boySleep(t); else if (mode === 'wake') { tT += dt; intro.k = clamp((tT - 2.6) / 3.1); if (tT < .7) { boySleep(t); B.lids.visible = tT < .5; B.eyes.visible = !B.lids.visible; } else { B.body.scale.z = 1; if (tT - dt < .7) Tuss.go(hamC.x + 1.8, hamC.z - .1, .15); else if (!Tuss.path && tT > 1) Tuss.turn(P.x, P.z, dt, 4); boyWake(dt, t); } if (tT > WAKE) { mode = 'play'; P.sp = 0; begin(); } } else { steer(dt); raddStep(dt) || gaBakom(dt); if (P.footfall) { const w = W.depthAt(P.x, P.z); sfx.step(w > .05); if (w > .05) for (let i = 0; i < 7; i++) fxN.emit(P.x, P.pos.y + w, P.z, rand(-1, 1), rand(1, 2), rand(-1, 1), .5, .13, 0xdfeef0, .7, -7); else if (W.pathDist(P.x, P.z) < 2) fxN.emit(P.x, P.pos.y + .08, P.z, rand(-.3, .3), .3, rand(-.3, .3), .8, .4, 0xa8977a, .25); } boyAnim(dt, t); }
  vilaStep(dt); P.still = mode === 'play' && P.sp < .4 && !P.act && !P.path && !P.dir ? P.still + ($('sheet').hidden && $('big').hidden && $('slut').hidden ? dt : 0) : 0;
  if (mode === 'play') { scentStep(dt); sokStep(dt); flingaLetar(dt); } dogStep(dt, t); zzz(t, mode === 'title' || (mode === 'wake' && tT < .4) || slumK > .6, mode === 'title' || (mode === 'wake' && tT < .15) || (mode === 'play' && D.lids.visible && Tuss.idle > 24)); wildStep(dt, t); kotteStep(dt, t); flingaStep(dt, t); hemmaStep(dt, t); langtanStep(dt); stegDt = dt; pilStep(dt); bollStep(dt); stadStep(dt, t); glittra(dt); haxStep(dt, t); lysBild(dt, t); markT -= dt; if (mode === 'play' && !iStad() && (vaxT -= dt) < 0) { vaxT = 4; vax(); }
  ruin.hog.forEach((h, i) => { const on = S.lyft.includes(i); h.k = on ? Math.min(1, h.k + dt * 1.5) : 0; const e = smooth(0, 1, h.k), s = [-1, .55, 1][i]; h.position.set(h.b.x + s * e * .75, h.b.y + Math.sin(e * Math.PI) * .7 - e * .05, h.b.z + e * .1); h.rotation.set(0, e * .7 * s, e * -.5 * s); if (!on && mode === 'play' && has('brasa') && !has('ruin') && Math.random() < dt * 1.6) fxA.emit(HUSP.x + h.b.x + rand(-.5, .5), HUSP.y + rand(.3, .8), HUSP.z + h.b.z + rand(-.2, .3), 0, .4, 0, 1.3, .15, 0xfff0c0, .9); });
  lampor.forEach((l, i) => { l.visible = dist(l.position, P) < 55; l.gl.material.opacity = (.2 + nightK * .55) * (.9 + .1 * Math.sin(t * 2 + i)); });
  villStep(t); torn.run.forEach((q, i) => q.material.opacity = has('stora') ? .5 : .16 + .14 * Math.sin(t * 1.2 - i)); if (has('stora') && dist(W.TORN, P) < 45) { const k = .85 + Math.sin(t * 9) * .08; G.fladdra(torn.fl, t, 1.15, 2); torn.gl.material.opacity = (.35 + nightK * .3) * k; if (Math.random() < dt * 8) fxA.emit(W.TORN.x + rand(-.4, .4), torn.g.position.y + 6.5, W.TORN.z + rand(-.4, .4), rand(-.4, .4), rand(1, 2.5), rand(-.4, .4), 2, .1, 0xffc060, 1, .3); }
  if (Tuss.pop < 1) { Tuss.pop = Math.min(1, Tuss.pop + dt * 1.6); D.r.scale.setScalar(1.12 * Math.max(.01, Tuss.pop)); }
  // saker
  if (mode === 'play' && !P.act && Math.hypot(P.x - CHEST[0], P.z - CHEST[1]) < 4.2) unload(); chest.t -= dt; chest.lid.rotation.x += ((chest.t > 0 ? -1.15 : 0) - chest.lid.rotation.x) * Math.min(1, dt * 9);
  for (const it of live.values()) { const d = dist(it, P); it.o.visible = d < (it.kind === 'tree' ? 26 : 48); if (d > 48 || mode !== 'play') continue; if (it.kind === 'tree') { it.o.material.opacity = .55 + .35 * Math.sin(t * 2.3 + it.a); if (d < 20 && Math.random() < dt * 1.5) fxA.emit(it.o.position.x + rand(-.6, .6), it.o.position.y + rand(-.6, .6), it.o.position.z, 0, -.25, 0, 1.4, .13, it.type === 'fjader' ? 0xcfeeff : 0xffc860, 1); if (d < 7 && !friend('kotte') && !S.van && has('brasa')) tip('glim'); } else if (it.kind === 'pick') { if (d < 2.2 && it.type === 'ved') tip('plocka'); if (d < 15 && Math.random() < dt * .9) fxA.emit(it.x + rand(-.3, .3), it.y + rand(.2, .6), it.z + rand(-.3, .3), 0, .35, 0, 1.2, .15, 0xfff0c0, .9); } else if (it.kind === 'dig' && d < 16 && Math.random() < dt * 2) fxA.emit(it.x + rand(-.4, .4), it.y + .1, it.z + rand(-.4, .4), 0, .6, 0, 1.3, .14, 0xffdf80, .9); }
  for (const it of live.values()) if (it.ner === 1) { const o = it.o, [x, z] = W.till(...it.mal || [W.BRYGGA[0] + 1.9, W.BRYGGA[2] + .5]), g = heightAt(x, z); it.fall += dt; o.position.x += (x - o.position.x) * Math.min(1, dt * 5); o.position.z += (z - o.position.z) * Math.min(1, dt * 5); o.position.y -= it.fall * 11 * dt; o.rotation.z = Math.sin(it.fall * 9) * .5; if (o.position.y < g) { o.position.set(x, g, z); o.rotation.z = 0; it.hem ||= [it.x, it.z, it.y]; it.x = x; it.z = z; it.y = g; it.ner = 2; it.type === 'klocka' ? sfx.klocka() : it.type === 'snacka' ? sfx.brus(.6) : sfx.chop(); burst(x, g, z, 0xd9b27c); } }
  for (let i = loot.length; i--;) { const l = loot[i]; l.t += dt; l.vy -= 11 * dt; const o = l.o.position; if (l.t < .7) { o.x += l.dx * dt; o.z += l.dz * dt; } o.y += l.vy * dt; const g = heightAt(o.x, o.z) + .02; if (o.y < g) { o.y = g; l.vy = l.vy < -3 ? -l.vy * .35 : 0; } l.o.rotation.y += dt * 2; if (Math.random() < dt * 9) fxA.emit(o.x, o.y + .3, o.z, rand(-.3, .3), .5, rand(-.3, .3), .8, .16, 0xffe2a0, 1); const d = Math.hypot(o.x - P.x, o.z - P.z); if (l.t > 2 && d < 8) tip('byte'); }
  { const w = Tuss.task; beam.visible = !!w && !w.live && w.it.kind !== 'tree' && live.has(w.it.id) && w.ph === 'wait'; if (beam.visible) beam.position.set(w.it.x, w.it.y + 3.4, w.it.z); }
  if (ring.visible) { ring.t -= dt; ring.scale.setScalar(.45 + ring.t * .8); ring.material.opacity = ring.t * 1.4; if (ring.t <= 0) ring.visible = false; }
  for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt * 1.5; const k = Math.min(1, p.t), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; p.o.scale.set(lerp(.9, 1, e), Math.max(.01, e), lerp(.9, 1, e)); if (k === 1) pops.splice(i, 1); }
  // eld, rök, stämning
  const lit = has('brasa'), fl = .85 + Math.sin(t * 11) * .08 + Math.sin(t * 23.7) * .07, cd = Math.hypot(P.x, P.z); if (lit) { G.fladdra(fire.fl, t, .65, 1.2); fire.gl.material.opacity = (.16 + nightK * .3) * fl; const y = fire.g.position.y; if (Math.random() < dt * 9) fxA.emit(rand(-.2, .2), y + .7, rand(-.2, .2), rand(-.3, .3), rand(1, 2.2), rand(-.3, .3), 1.6, .07, 0xffa040, 1, .3); if (Math.random() < dt * 5) fxN.emit(rand(-.1, .1), y + 1.2, rand(-.1, .1), .25, .9, .1, 3.2, .9, 0x8a8a88, .13, 0, .1); if (cd < 12 && Math.random() < dt * 7) sfx.fire(); } { const T = has('stora') && dist(W.TORN, P) < 32; fireL.position.set(T ? W.TORN.x + 1.4 : 0, T ? torn.g.position.y + 5.2 : heightAt(0, 0) + 1, T ? W.TORN.z + 1.4 : 0); fireL.distance = T ? 26 : 15; fireL.intensity = T ? (30 + nightK * 90) * fl : lit ? (9 + nightK * 34) * fl : 0; const L = !T && lysK > .01 && (!lit || cd > 16), H = !T && !L && dist(KI, P) < 24; if (L) { fireL.color.setHex(0xffe9b0); fireL.position.set(P.x + .5, P.pos.y + 4.6, P.z + .5); fireL.distance = 21; fireL.intensity = (2 + nightK * 40) * lysK; } else if (H) { fireL.color.setHex(0x9dffa0); fireL.position.set(KI.x + .9, KI.y + 1.9, KI.z + .9); fireL.distance = 13; fireL.intensity = (1.5 + nightK * 13) * fl; } else fireL.color.setHex(0xff8b3a); if (iStad() && mode !== 'title') stadsLampa(dt, fl); }
  if (has('skorsten') && has('brasa') && Math.random() < dt * 5) { const s = cab.part.smoke; fxN.emit(HUSP.x + s.x + rand(-.1, .1), HUSP.y + s.y, HUSP.z + s.z, .3, .8, .1, 4.5, 1.2, 0xb0b0ac, .22, .02, .1); } if (has('flojel')) cab.part.vane.rotation.y = Math.sin(t * .5) * .9 + .6; cab.part.glas.forEach(g => g.material.opacity = .12 + nightK * .5); cab.part.gm.color.setHex(0xffb54d).multiplyScalar(.55 + nightK * 1.1); lant.gl.forEach((g, i) => g.material.opacity = (.22 + nightK * .55) * (.9 + .1 * Math.sin(t * 2 + i))); rGlow.forEach((g, i) => g.material.opacity = .25 + .25 * Math.sin(t * 1.3 + i));
  if (!iStad() && Math.random() < dt * (nightK > .4 ? 9 : 5)) { const x = look.x + rand(-9, 9), z = look.z + rand(-9, 9), y = heightAt(x, z); nightK > .4 ? fxA.emit(x, y + rand(.4, 1.8), z, rand(-.5, .5), rand(-.1, .3), rand(-.5, .5), 3.5, .15, 0xc8ff70, .95, 0, 0) : fxA.emit(x, y + rand(.5, 3), z, rand(.1, .5), rand(-.1, .1), rand(0, .3), 4, .055, 0xffe9b8, .55, 0, 0); }
  batStep(dt, t); ballongStep(dt, t); alvaStep(dt, t); fxA.step(dt); fxN.step(dt); camera(dt); { const p = Kotte?.kl && Kotte.task?.ph !== 'av' ? Kotte.kl.p : null; if (p) { titt.x = p.x; titt.y = p.y; titt.z = p.z; } titt.k += ((p ? 1 : 0) - titt.k) * Math.min(1, dt * 7); } daylight(); G.U.uPl.value.copy(P.pos); G.U.uCen.value.set(look.x - Math.sin(yaw) * 5 * intro.k, look.z - Math.cos(yaw) * 5 * intro.k); pointers(); G.U.uPV.value.set(...(mode === 'title' ? [hamC.x, hamC.y + .8, hamC.z] : [P.x, P.pos.y + .7, P.z])).applyMatrix4(cam.matrixWorldInverse); tmp.set(titt.x, titt.y, titt.z).applyMatrix4(cam.matrixWorldInverse); G.U.uKV.value.set(tmp.x, tmp.y, tmp.z, titt.k);
  if (mode === 'play') glimmer(dt); if ((hudT += dt) > .5) { hudT = 0; matare(); } if ((mmT += dt) > .1 && mode !== 'title') { mmT = 0; minimap(); } if ((sv += dt) > 8) { sv = 0; save(); }
  if (mode === 'play' && !iStad() && !S.fin) { sm += dt; if (sm > 9 && wanted() && !S.tips.includes('spar')) tip('nos'); if (sm > 45) tip('svep'); if (S.gone.length > 2) tip('hall'); }
}
function begin() { document.body.className = 'play'; if (has('stora') && !S.tips.includes('medd')) setTimeout(medd, 2200); else if (has('packa') && !S.tips.includes('slut')) setTimeout(kapitelslut, 1500); else if (has('visa') && !S.tips.includes('slut2')) setTimeout(() => kapitelslut(2), 1500); else if (has('alvahem') && !S.tips.includes('slut3')) setTimeout(() => kapitelslut(3), 1500); enGang('start', M.borjan.brr); hud(); save(); }
function wake(fast) { soundOn(); mute(!!S.mute); $('title').classList.add('off'); setTimeout(() => $('title').hidden = true, 700); if (fast) { mode = 'play'; intro.k = 1; look.copy(P.pos); camera(0, true); B.body.scale.z = 1; B.r.quaternion.identity(); swing(0); B.cape.visible = true; begin(); } else { mode = 'wake'; tT = 0; P.a = .8; setTimeout(sfx.bark, 1100); } }
// Äldre sparfiler görs om så att de passar spelet som det är nu. De sparade platsernas namn, nu sparas deras id
const GAMLA_NAMN = { Lägret: 'glantan', Gläntan: 'glantan', Stenringen: 'stenringen', Björkdungen: 'bjorkdungen', Korpåsen: 'korpdungen', Korpdungen: 'korpdungen', Trollkullen: 'trollkullen', 'Häxans källa': 'kallan', Spegeltjärnen: 'spegeltjarnen', Storsjön: 'storsjon', Näckrosgölen: 'nackrosgolen', 'Viskande skogen': 'skogen', Marknadsgatan: 'gatan', Gränden: 'granden', Bakgården: 'garden', Kanalen: 'kanalen', Bryggan: 'bryggan', 'Mörka hörnet': 'hornet', 'Toves hörn': 'toves', Lysgrottan: 'grottan', Uppströms: 'uppstroms', Bäverdammen: 'dammen', 'Ovanför staden': 'ovanfor', Skogsbrynet: 'brynet', 'Mörka skogen': 'morka', 'Svarta skogen': 'svarta' };
function flytta() {
  if (S.kand.includes('forbi')) S.strom = 1; if (S.out === false) S.away = ['kotte']; delete S.out; S.friends = [...new Set(S.friends)]; S.seen = [...new Set(S.seen.map(n => GAMLA_NAMN[n] || n))]; W.oppna(has('kanal')); W.bryggan(has('stand'));
  if (CAB.some(c => c !== 'flojel' && S.built.includes(c)) && !has('ruin')) { S.built.push('ruin'); S.lyft = allaHogar(); } if (S.built.includes('flojel') && !has('blick')) S.built.push('blick'); // den som redan byggt på huset har varit i ruinen
  if (!S.track || !goal(S.track) || has(S.track) || !known(goal(S.track))) S.track = nextGoal() || bortaMal(); if (S.prev && (!goal(S.prev) || !known(goal(S.prev)))) S.prev = null;
}
function boot(d) {
  let L = null; if (d?.v === 1) L = d; else try { L = JSON.parse(localStorage.getItem(KEY)); } catch { } const old = L?.v === 1 && L.x != null; // old: det finns ett sparat spel
  if (old) {
    S = Object.assign(START(), L); zoom = clamp(+S.zoom || ZMAX, ZMIN, ZMAX); P.pos.x = S.x; flytta(); if (W.blocked(S.x, S.z) && Math.hypot(S.x - HUSP.x, S.z - HUSP.z) < 5) { S.x = 4.7; S.z = -3.8; }
    const m = W.nabart(S.x), b = W.blocked(S.x, S.z) || !m[W.ruta(S.x, S.z)] ? W.ledig(S.x, S.z, 20, k => m[k]) : null; if (b) [S.x, S.z] = b; P.stall(S); Tuss.stall(spot(P, 1.6)); // står han där det inte längre går att stå flyttas han till närmaste plats
  } else { Tuss.stall({ x: hamC.x + .55, z: hamC.z + 1.05 }); Tuss.a = 1.9; }
  if (has('resa')) byggStad(); fogLoad(); W.items.forEach(it => { if (it.kind === 'fynd') return; if (!S.gone.includes(it.id)) spawn(it); else if (it.kind === 'log') W.removeSolid(it.x, it.z); }); S.built.forEach(b => show(b)); stadSyn(); S.posts.forEach(i => lampa(i)); ruin.hog.forEach((h, i) => { h.k = S.lyft.includes(i) ? 1 : 0; }); trad(); { const n = S.ny; nya(); if (!old) S.ny = n; }
  for (const n of KOJDJUR) if (friend(n)) { const s = spot(P, DJUR[n].avstand); DJUR[n].ny(s.x, s.z).m.r.visible = out(n); } ekorrar(); hud(); ljudText();
  $('wake').textContent = old ? M.sidan.fortsatt : M.sidan.vakna; $('wake').hidden = false; $('load').hidden = true; $('wake').onclick = () => wake(old); camera(0, true); R.compile(scene, cam); window.claude?.hot?.snapshot(() => mode === 'title' ? (old ? S : {}) : (S.x = P.x, S.z = P.z, S)); if (d?.v === 1) wake(true); last = performance.now(); requestAnimationFrame(frame);
}
// lyspåsen hänger ovanför glimmern och flyttar sig uppåt när en pratruta ligger i vägen
new ResizeObserver(() => { const r = $('say').getBoundingClientRect(); document.documentElement.style.setProperty('--sy', r.height && r.left < 90 ? r.height + 30 + 'px' : '0px'); }).observe($('say'), { box: 'border-box' });
addEventListener('pagehide', save); if (new URLSearchParams(location.search).has('test')) window.T_ = { Kl, Av, kino, KSTJ, kst, kstMal, hamtaStj, laggStj, gaMedAlva, motAlva, kallBort, Sv, Fl, flot, vidFlotten, akFlotten, flottTap, hall, vidLyktan, vackSkimmer, pulverBlink, ropaSkimmer, skimmerHem, sendSkimmer, get Hm() { return Hm; }, get hjL() { return hjL; }, hoppa, HOPP, get smyg() { return smyg; }, sk, foljTuss, ringTap, blaNu, korgTap, korgen, KGP, hemmaStep, get strT() { return strT; }, vidLuva, vidMossan, skickaLuva, luvKvar, luvPa, get luvG() { return luvG; }, gnag, pet, look, sendPinne, traffPinne, motEster, lamnaStrumpor, vidRiset, vidAlen, skickaSim, mysNu, strumpor, pinJobb, ropaPinne, pinneHem, get Pm() { return Pm; }, get motet() { return motet; }, get mysT() { return mysT; }, KO, Ko, Kj, KOJAT, KT, gaHem, flyttat, kojaTap, STIG, stigNu, nastaPost, skickaLjus, snabbStig, lyserStig, stigAv, unload, Ba, get F() { return F; }, get Al() { return Al; }, get Hi() { return Hi; }, get Ri() { return Ri; }, vidRingen, flataKorg, tygSteg, tygLage, tandBallong, stigOmbord, ballongTap, hoppaFram, BTORN, BHEM, BSTAD, ak, get flygV() { return flygV; }, TU, vidTunnel, ombord, sjosatt, get A() { return A; }, get Bo() { return Bo; }, get Gr() { return Gr; }, get Pb() { return Pb; }, GOL, MOOR, framme, svampTap, batTap, hemma, kapitelslut, byggRanna, rannor, get flo() { return flo; }, sfx, rorStj, motBav, vidHalet, vidHal, skickaHal, dalStep, funnen, get strale() { return strale; }, vackForsok, motPappa, vsaker, sendTak, get tak() { return tak; }, get Pa() { return Pa; }, ropaSill, sillHem, sendSill, vidGangen, get Sm() { return Sm; }, omSill, geFisk, torkad, plankor, laga, tandLampan, ljusK, res, prata, vidEkan, get T2() { return T2; }, linor, stadsljus, SITS, get satt() { return satt; }, sittplats, topp, pinnar, icons, lyft, titta, tand, klar, angra, vax, trad, sendFl, kasta, finish, known, goal, GOALS, POST, NARA, BO, ruin, torn, bo, nya, get Flinga() { return Flinga; }, get vild() { return vild; }, say, ask, card, pay, newQuest, D, lek, call, leave, out, get S() { return S; }, P, Tuss, wild, live, W, G, R, scene, cam, step, get marken() { return synMark(); }, haxan, tandLys, HX, KI, get lysK() { return lysK; }, askDog, wanted, behov, choose, get langt() { return langt; }, get scent() { return scent; }, get high() { return high; }, B, sleep, get safe() { return safe; }, have, room, used, loot, grab, openMap, reveal, bagcap: cap, sendSq, buildGoal, tap, flick, gain, hud, project, act, get mode() { return mode; }, get Kotte() { return Kotte; }, sheet, setYaw: v => yaw = v, setZoom: v => zoom = v };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
