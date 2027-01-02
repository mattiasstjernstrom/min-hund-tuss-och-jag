// Alla texter i Min hund Tuss och jag, samlade som ett manus. Här finns ingen spelkod.
//
// Så läser man det:
//   ['tuss', 'Voff!']                         en replik: vem som säger den (se personer) och vad. '' är en text som ingen säger
//   ['jag', 'Ett.', 'Två.']                   flera repliker som sägs i tur och ordning, en varje gång
//   ['Liten rad', 'Rubrik', 'Stycke', '…']    ett kort eller en skylt
//   ['Fråga?', 'Knapp']                       en fråga och knappen som säger ja
//   (n, sak) => `…`                           en text som beror på något i spelet. Böjningar och ordföljd bestäms här, inte i koden
//
// En översättning är en kopia av den här filen: namnen till vänster om varje kolon används av koden och ska vara kvar, texten byts ut.
// Det som syns innan spelet har laddats (titeln och felmeddelandet) ligger i index.html.

// ================= Böjningar =================
const och = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} och ${l.at(-1)}` : l[0]; // ved, sten och näver
const plankor = n => `${n} ${n === 1 ? 'planka' : 'plankor'}`;
const tal = n => ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'][n] ?? `${n}`;
const stor = s => s[0].toUpperCase() + s.slice(1); // stor bokstav först i en mening

// ================= Vilka som är med =================
export const personer = {
  jag: 'Jag', tuss: 'Tuss', kotte: 'Kotte', flinga: 'Flinga', sill: 'Sill', pinne: 'Pinne', skimmer: 'Skimmer', murkla: 'Murkla',
  tove: 'Tove', pappa: 'Toves pappa', pim: 'Pim', bim: 'Bim', alma: 'Alma', lovisa: 'Lovisa', gosta: 'Gösta', frans: 'Frans', ester: 'Ester', alva: 'Alva',
};
// djurboken. om: när ni är vänner, okand: innan dess
export const djur = {
  tuss: { art: 'Hund', om: 'Nosar efter det du valt. När bilden lyser har han fått upp ett spår: tryck så leder han dig dit. Gräver också.' },
  kotte: { art: 'Ekorre', om: 'Klättrar dit du inte når. Bilden lyser när det du valt finns i en gran nära dig. Tröttnar om du står still länge, men kommer när du kallar.', okand: 'Någon rödbrun kilar runt mellan träden. Stå stilla när du är nära.' },
  flinga: { art: 'Silverkorp', om: 'Flyger upp och ser långt. Kartan runt dig avslöjas, och det Tuss nosar efter märks ut. Hittar ni inget på en stund letar hon längre bort på egen hand.', okand: 'Någon har tappat silverfjädrar i granarna.' },
  sill: { art: 'Katt', om: 'Bor på marknadsgatan och leker med Pim. Ropa på henne när du är i staden, så följer hon med. Stannar ni för länge springer hon tillbaka till Pim.', okand: 'Någon på marknadsgatan leker med en fjäder och är alltid hungrig.' },
  pinne: { art: 'Bäver', om: 'Den minsta bävern vid dammen. Gnager av det som ligger i vägen, bygger broar och simmar dit ni inte når. Följer med uppe vid dammen, men aldrig in i staden.', okand: 'Någon liten plaskar uppe vid bäverdammen och vill gärna leka.' },
  skimmer: {
    art: 'Hjort', okand: 'Någon rör sig tyst mellan granarna ovanför staden. Man ser bara hornen.',
    om: lyser => lyser ? 'Blå i mörka skogen, men en helt vanlig hjort när det är ljust. Nära Skimmer tar mörkret ingen glimmer, och trycker du på bilden lyser hornen upp hela stigen. Följer med ända ner till dammen, men vänder före staden.'
      : 'Trivs bäst i gläntan längst in i Mörka skogen. Alldeles blå där, men en helt vanlig hjort när det är ljust. Kan följa med ner till dammen, men vänder före staden.',
  },
};

// ================= Platser =================
export const platser = {
  glantan: 'Gläntan', stenringen: 'Stenringen', bjorkdungen: 'Björkdungen', korpdungen: 'Korpdungen', trollkullen: 'Trollkullen', kallan: 'Häxans källa',
  spegeltjarnen: 'Spegeltjärnen', storsjon: 'Storsjön', nackrosgolen: 'Näckrosgölen', skogen: 'Viskande skogen',
  gatan: 'Marknadsgatan', granden: 'Gränden', garden: 'Bakgården', kanalen: 'Kanalen', bryggan: 'Bryggan', hornet: 'Mörka hörnet', toves: 'Toves hörn', grottan: 'Lysgrottan',
  uppstroms: 'Uppströms', dammen: 'Bäverdammen', ovanfor: 'Ovanför staden', brynet: 'Skogsbrynet', morka: 'Mörka skogen', svarta: 'Svarta skogen', stjarnkallan: 'Stjärnkällan',
};

// ================= Saker =================
// finns: var man hittar dem. kostar: vad sysslorna kostar i glimmer. flera: när det är mer än en, om det heter något annat då
export const saker = {
  ved: { namn: 'Ved', finns: 'Ligger på marken i skogen' },
  sten: { namn: 'Sten', flera: 'stenar', finns: 'Finns lite överallt' },
  timmer: { namn: 'Timmer', finns: kostar => `Hugg fallna stammar med yxan, ${kostar.timmer} glimmer` },
  vass: { namn: 'Vass', finns: 'Växer i strandkanten' },
  naver: { namn: 'Näver', finns: kostar => `Lossnar från vissa björkar, ${kostar.naver} glimmer` },
  kada: { namn: 'Kåda', finns: 'Högt upp i granarna, bara den som klättrar når' },
  svamp: { namn: 'Lyktsvamp', flera: 'lyktsvampar', finns: 'Lyser under träden' },
  fjader: { namn: 'Silverfjäder', flera: 'silverfjädrar', finns: 'Högt upp i granarna, bara den som klättrar når' },
  stjarna: { namn: 'Stjärnskärva', flera: 'stjärnskärvor', finns: kostar => `Nedgrävd, hunden kan gräva fram den, ${kostar.dig} glimmer` },
};
export const antal = (sak, n) => `${n} ${n > 1 && saker[sak].flera || saker[sak].namn.toLowerCase()}`; // 1 sten, 2 stenar
// det Tuss letar efter, mitt i en mening: ”Tuss nosar nu efter …”. Sakerna ovanför heter som de heter
const letar = {
  ekorre: 'något som kan klättra', spar: 'ett spår', boll: 'sin röda boll', brev: 'sidorna ur Alvas plan', lina: 'fiskelina', planka: 'gamla plankor', torkfisk: 'torkad fisk',
  tjara: 'något som luktar båt', klocka: 'något som plingar', snacka: 'något som brusar', ranna: 'urholkade stockar', tyg: 'ett stort tyg', strumpa: 'en randig strumpa',
};
export const sokt = sak => letar[sak] || saker[sak].namn.toLowerCase();

// ================= Uppdragen =================
// gor: [knappen, ”Redo att …”, ”Du går hem till gläntan för att …”]. samlat: när allt som behövs är hittat. steg: målet under namnet. txt: i loggen. klar: när det är gjort.
// dit: vart man går för att göra det, om det inte är i gläntan. dyker: i speltestet, när uppdraget väntar på något särskilt.
// Flera texter på rad hör till var sitt skede av uppdraget. null: samma som skedet före.
export const uppdrag = {
  // ---------- Kapitel ett, del ett: gläntan ----------
  brasa: {
    namn: 'Eld i den gamla eldstaden', gor: ['Tänd elden', 'tändas', 'tända elden'],
    samlat: 'Torra grenar och en gammal eldstad. Snart blir det varmt, Tuss.',
    txt: 'Eldstaden stod redan här bredvid ruinen. Den värmer, lyser och laddar din glimmer.',
    klar: 'Elden sprakar i den gamla eldstaden. Nu behöver vi en yxa, eller så tittar vi närmare på ruinen. Du bestämmer.',
  },
  yxa: {
    namn: 'Yxa', gor: ['Gör yxan', 'göras', 'göra yxan'],
    samlat: 'En rak gren och en vass sten. Det här kan bli en riktig yxa!',
    txt: 'Behövs för att hugga timmer.',
    klar: 'Yxan ligger fint i handen. Nu går det att hugga fallna stammar.',
  },
  ruin: {
    namn: 'Den gamla ruinen', gor: ['Undersök', 'undersökas', 'undersöka'], steg: 'Lyft på bråten',
    txt: 'Vem bodde här? Lyft på bråten och se vad som ligger under.',
  },
  van: {
    namn: 'Någon som kan klättra', steg: 'Okänt spår',
    txt: 'Något glimmar högt uppe i granarna, dit du inte når. Låt Tuss följa det okända spåret.',
    dyker: 'Dyker upp vid en gran som glimmar.',
  },
  grund: {
    namn: 'Laga grunden', gor: ['Laga grunden', 'lagas', 'laga grunden'],
    samlat: 'Det räcker till hela grunden. Nu får ruinen stå stadigt igen.',
    txt: 'Alvas plan visar ett hus precis på ruinens plats. Laga den gamla grunden och bygg vidare.',
    klar: 'Den gamla grunden bär igen. Nu kan väggarna resas.',
  },
  vaggar: {
    namn: 'Timmerväggar', gor: ['Timra väggarna', 'timras', 'timra väggarna'],
    samlat: 'Vilka stockar! Nu ska väggarna upp, Tuss.',
    txt: 'Riktiga knutar i hörnen.',
    klar: 'Väggarna står! Tak, skorsten och dörr kan komma i vilken ordning du vill.',
  },
  tak: {
    namn: 'Vasstak', gor: ['Lägg taket', 'läggas', 'lägga taket'],
    samlat: 'Vassen är torr och kådan klibbar. Dags att klättra upp på taket.',
    txt: 'Kådan håller vassen tät.',
    klar: 'Nu regnar det inte in.',
  },
  skorsten: {
    namn: 'Skorsten', gor: ['Mura klart', 'muras', 'mura klart skorstenen'],
    samlat: 'De här stenarna passar precis ovanpå de gamla.',
    txt: 'Halva står kvar sedan förr. Mura upp resten så att röken hittar ut.',
    klar: 'Röken letar sig ut över trädtopparna.',
  },
  dorr: {
    namn: 'Dörr och fönster', gor: ['Snickra', 'snickras', 'snickra dörr och fönster'],
    samlat: 'Snart kan vi stänga om oss när det blåser.',
    txt: 'Sedan kan du sova inne.',
    klar: 'Ett varmt ljus i fönstret. Tryck på dörren när du vill sova.',
  },
  blick: {
    namn: 'Ett steg bakåt', gor: ['Titta', 'beundras', 'titta på huset'], steg: 'Titta på huset',
    txt: 'Huset är klart. Ställ dig en bit bort och titta på det.',
  },
  flojel: {
    namn: 'Stjärnan på taket', gor: ['Sätt upp stjärnan', 'sättas upp', 'sätta upp stjärnan'],
    samlat: 'En skärva och en fjäder. Tänk om Alva kunde se det här!',
    txt: 'På Alvas ritning sitter en stjärna på taket. Tuss kan gräva fram en skärva och Kotte når fjädern.',
    klar: 'Stjärnan snurrar i vinden. Nu är det ett hem. Men hör, något ropar långt borta!',
  },
  lyktor: {
    namn: 'Svamplyktor', gor: ['Häng upp lyktorna', 'hängas upp', 'hänga upp lyktorna'],
    samlat: 'De lyser redan i händerna på mig. Nu ska gläntan få ljus.',
    txt: 'Fyra lyktor runt gläntan. Ett varmt sken att komma hem till.',
    klar: 'Lyktorna tänds, en efter en. Nu syns gläntan på långt håll.',
  },
  // skede: innan Kotte har hittat korpen, efteråt
  fagel: {
    namn: 'Ropet från Korpdungen', gor: ['Tänd en stolpe', 'tändas', 'tända en stolpe'],
    steg: { glimmar: 'Det som glimmar', plocka: 'Plocka en svamp', satt: 'Sätt på en stolpe', stolpar: 'Tända stolpar', tradet: 'Gå till trädet' },
    txt: [
      'När stjärnan kom upp på taket svarade något långt borta. Låt Kotte klättra upp i det gamla trädet i Korpdungen.',
      'En silverkorp sitter i trädet men vågar inte flyga i mörkret. Tänd de tre stolparna vid trädet, en i taget. En lyktsvamp räcker till en stolpe.',
    ],
  },
  stora: {
    namn: 'Stora lyktan', gor: ['Tänd', 'tändas', 'tända Stora lyktan'], dit: 'upp på Trollkullen',
    samlat: 'Det är allt som Stora lyktan behöver. Upp på Trollkullen!',
    txt: 'På Trollkullen står lyktan som en gång lyste över hela skogen. En gräver, en klättrar och en flyger upp med elden.',
  },
  packa: {
    namn: 'Packa för resan', gor: ['Packa', 'packas', 'packa ryggsäcken'],
    samlat: 'Tre lyktsvampar. Bra att ha när man inte vet hur mörkt det blir.',
    txt: 'Vägen över bergen är lång. Några lyktsvampar är bra att ha med. Packa dem vid kistan i gläntan.',
    klar: 'Svamparna ligger längst ner i ryggsäcken och lyser. Nu är ni redo.',
    dyker: 'Dyker upp när brevet i lyktan är läst.',
  },
  resa: {
    namn: 'Över bergen', gor: ['Ge dig av', 'påbörjas', 'ge dig av'], steg: 'Staden bakom bergen',
    txt: 'Alva följde vattnet över bergen. Ge dig av när du är redo. Du kan alltid gå hem till gläntan igen.',
  },

  // ---------- Kapitel ett, del två: staden ----------
  omkring: {
    namn: 'Se dig omkring', steg: 'Hälsa på folket',
    txt: 'Så mycket ljus och så många röster! Gå runt och hälsa på tre av dem. Det går bra med vem som helst.',
  },
  tove: {
    namn: 'Det mörka ståndet', steg: 'Någon sitter där',
    txt: 'Alla stånd lyser utom ett, längst bort på gatan. Någon sitter där i mörkret.',
  },
  // skede: inget spår än, minst en fiskelina hittad, alla tre hittade
  pappa: {
    namn: 'Toves pappa', steg: ['Ett spår', 'Fiskelina', 'Någon som snarkar'],
    txt: [
      'Han skulle bara hämta plankor, men han är inte tillbaka. Någon på marknaden kanske har sett honom?',
      'Någon har tappat fiskelina. Är det Toves pappa? Följ den, eller fråga folk på marknaden.',
      'Hör du? Någon snarkar på bakgården.',
    ],
  },
  // skede: plankor saknas, alla sex är hittade
  stand: {
    namn: 'Toves stånd', gor: ['Laga', 'lagas', 'laga ståndet'], steg: ['Gamla plankor', 'Laga ståndet'],
    txt: [
      'Toves pappa somnade ifrån plankorna. Leta i hela staden, på gården, vid porten och nere i kanalen. Folk på gatan kan ha sett några.',
      'Nu räcker plankorna. Gå till Toves stånd och laga det.',
    ],
    klar: 'Gamla plankor, men rakare än förr.',
  },
  lampa: {
    namn: 'Alvas lampa', gor: ['Tänd', 'tändas', 'tända lampan'], steg: 'Packade lyktsvampar',
    txt: 'Lampan på Toves disk var Alvas. Den lyser med lyktsvampar, och några sådana ligger ju längst ner i ryggsäcken.',
    klar: 'Det mörka hörnet är inte mörkt längre.',
  },
  // skede: han sover, vi letar efter tre saker, alla tre är hittade
  vacka: {
    namn: 'Väck Toves pappa', gor: ['Väck', 'väckas', 'väcka honom'],
    steg: { ekan: 'Toves pappa i ekan', tjara: ['Något som luktar båt', 'Tjärburk'], klocka: ['Något som plingar', 'Båtklocka'], snacka: ['Något som brusar', 'Stor snäcka'] }, // före och efter att den är hittad
    txt: [
      'Toves pappa borde få se att lampan lyser. Han sover fortfarande i ekan på bakgården.',
      'Han drömmer om vattnet och vaknar inte förrän det känns som en hamn. Leta i hela staden. Alla djuren kan hjälpa till, var och en på sitt sätt.',
      'Nu har vi något som luktar, något som brusar och något som plingar. Gå till ekan och väck honom.',
    ],
    klar: 'Så fort har han aldrig sprungit.',
  },
  kanal: {
    namn: 'Till kanalen', steg: 'Prata med Toves pappa',
    txt: 'Toves pappa sprang mot kanalen. Han tror att vattnet är tillbaka.',
    klar: 'Nu vet vi vart vi ska: uppför kanalen, efter Alvas stjärnor.',
  },
  spar: {
    namn: 'Alvas stjärnor', steg: 'Följ stjärnorna',
    txt: 'Alva ristade en stjärna överallt där hon gick. Gå ner i kanalen och följ dem uppströms, ut ur staden.',
  },
  bavrar: {
    namn: 'Någon som bygger', steg: 'Någon plaskar',
    txt: 'En hög vall av grenar stänger hela fåran. Någon har byggt den, och någon plaskar där uppe.',
    klar: 'Vi kan inte bara riva deras hem, Tuss. Det måste gå att hjälpa alla.',
  },
  // skede: stockar saknas, alla tre är hittade
  ranna: {
    namn: 'En ränna genom dammen', gor: ['Lägg rännan', 'läggas', 'lägga rännan'], steg: ['Urholkade stockar', 'Lägg rännan i dammen'],
    txt: [
      'Bävrarna ska få ha kvar sitt hem. Men om vattnet får rinna genom en ränna räcker det till alla. Leta efter tre urholkade stockar i dalen. Alla djuren kan hjälpa till.',
      'Tre stockar räcker rakt igenom dammen. Lägg dem på rad, så rinner lagom mycket vatten ut och bävrarnas sjö blir kvar.',
    ],
  },
  vatten: {
    namn: 'Vattnet är tillbaka', steg: 'Visa Toves pappa',
    txt: 'Vattnet rinner hela vägen ner till staden. Toves pappa sitter på trappan och väntar. Skynda dig dit!',
  },
  eka: {
    namn: 'Sjösätt ekan', gor: ['Hjälp till', 'sjösättas', 'sjösätta ekan'], steg: 'Ekan på bakgården',
    txt: 'Vattnet stiger. Ekan står kvar på bakgården, och den är för tung för en ensam pappa.',
  },
  hem: {
    namn: 'Hem med strömmen', gor: ['Kliv ombord', 'tas', 'åka hem'], steg: 'Kliv i ekan',
    txt: 'Ekan ligger vid trappan i kanalen, och Toves pappa sitter redan ombord. Strömmen går runt hela berget, hem till er.',
  },
  visa: {
    namn: 'Visa Toves pappa gläntan', steg: 'Gå hem till brasan',
    txt: 'Toves pappa följer med dig genom skogen. Visa honom huset, brasan och ljusen.',
  },

  // ---------- Hem igen: ballongen, trädkojan och stigen förbi dammen ----------
  ringen: {
    namn: 'Något vid Stora lyktan', gor: ['Gå dit', 'undersökas', 'titta efter'], steg: 'Titta vid Stora lyktan',
    txt: 'Stora lyktan lyser på något längst ner vid foten. Det har ni inte sett förut.',
  },
  korg: {
    namn: 'En korg som bär', gor: ['Fläta korgen', 'flätas', 'fläta korgen'],
    txt: 'Toves pappa kan fläta allt som går att fläta. Han behöver vass från strandkanten och lite näver.',
  },
  // skede: fråga Tove, tyget ligger på vinden, det har fallit ner på gården, det ska lagas
  tyg: {
    namn: 'Tyget på vinden', steg: ['Fråga Tove', 'Flyg upp till takfönstret', 'Plocka upp tyget', 'Låt Gösta laga hålen'],
    gor: [['Prata med Tove', 'lagas', 'laga tyget'], ['Skicka Flinga', 'lagas', 'laga tyget'], ['Hämta tyget', 'lagas', 'laga tyget'], ['Ge tyget till Gösta', 'lagas', 'laga tyget']],
    txt: [
      'En ballong behöver ett riktigt stort tyg. Tove vet nog var hennes syster lade sitt.',
      'Tyget ligger på vinden i huset bakom bakgården. Dörren går inte att öppna, men takfönstret står på glänt.',
      'Tyget ligger på bakgården.',
      'Mössen har gjort hål i tyget. Ingen i hela staden lagar bättre än Gösta.',
    ],
  },
  ballong: {
    namn: 'En eld som lyfter', gor: ['Tänd elden', 'tändas', 'tända elden under ballongen'],
    txt: 'Korgen och tyget väntar vid Stora lyktan. Kåda brinner varmt, och lyktsvampar gör lågan lätt.',
  },
  flyg: {
    namn: 'Med ballong över bergen', gor: ['Kliv ombord', 'flygas', 'flyga'], steg: 'Kliv i korgen',
    txt: 'Ballongen drar i repet och vill upp. Vart ska vi flyga först? Till staden, så klart!',
  },
  koja: {
    namn: 'Ett hem i björkarna', gor: ['Bygg golvet', 'byggas', 'bygga golvet'], dit: 'till Björkdungen',
    samlat: 'Raka stockar och många grenar. Nu får Kotte och Flinga ett golv att stå på.',
    txt: 'Kotte och Flinga längtar hem till skogen. Den stora björken i Björkdungen är perfekt för en trädkoja. Börja med golv och stege.',
    klar: 'Golvet håller! Kotte har redan provat stegen fyra gånger.',
    dyker: 'Dyker upp en liten stund efter ballongresan.',
  },
  kojtak: {
    namn: 'Tak av näver', gor: ['Lägg taket', 'läggas', 'lägga nävertaket'], dit: 'till Björkdungen',
    samlat: 'Näver håller regnet ute, och vassen håller nävern på plats.',
    txt: 'En liten hydda på golvet, med näver på taket. Då blir det torrt och mysigt när det regnar.',
    klar: 'Näver på taket och vimplar runt om. Nu saknas bara bona.',
  },
  bon: {
    namn: 'Två mjuka bon', gor: ['Gör bona', 'göras', 'göra bona'], dit: 'till Björkdungen',
    samlat: 'Silverfjädrar, vass och lite ljus. Nu kan de flytta in!',
    txt: 'Kottes bo ska ligga i stammen, nära kottarna. Flingas ska ligga högst upp, så att hon ser långt.',
  },
  pil: {
    namn: 'Alvas pil', steg: 'Gå upp till bäverdammen',
    txt: 'På den lilla bäverns planka har Alva ristat en pil. Den pekar förbi dammen. Gå upp längs kanalen och titta.',
  },
  // skede: riset ligger i vägen, bäcken är för ström, bron är byggd
  forbi: {
    namn: 'Förbi dammen', gor: ['Skicka Pinne', 'öppnas', 'skicka Pinne'], steg: ['Ris i vägen', 'En bro över bäcken', 'Följ stigen uppåt'],
    txt: [
      'Det börjar en stig till höger om dammen, men ett omkullblåst träd ligger i vägen. Pinne har vassa tänder.',
      'Bäcken strömmar för hårt för att vada över. Bredvid står en björk som redan lutar. Av den kan Pinne bygga en bro.',
      'Pinnes bro håller. Nu kan ni följa stigen ända upp och se vart den leder.',
    ],
    klar: 'Ni hittade vägen förbi dammen, ända upp till skogen.',
    dyker: 'Dyker upp vid bäcken, bakom riset.',
  },

  // ---------- Kapitel ett, del tre: Mörka skogen ----------
  // skede: något rör sig, Tuss sprang efter, de blå spåren, svampringen, sista biten
  bla: {
    namn: ['Något mellan granarna', 'Vart tog den vägen?', 'De blå spåren', 'Leta efter hjorten', null],
    steg: ['Gå upp till granarna', 'Följ Tuss', 'Följ Tuss och de blå spåren', 'Tryck på svampen med en tugga', 'Följ Tuss och de blå spåren'],
    txt: [
      'Något rör sig i skogsbrynet ovanför staden. Gå upp och titta!',
      'Tuss sprang efter hjorten och har hittat något inne i skogen. Följ stigen som Tuss kom tillbaka på!',
      'Någon har ätit av en lysande svamp, och därifrån går det små blå spår som lyser. Vem kan det vara?',
      'Spåren går runt en ring av svampar och tar slut. Titta efter svampen som hjorten har tagit en tugga av, och tryck på den.',
      'Spåren lyser igen och leder djupare in i skogen. Gå sakta, så blir hjorten inte rädd.',
    ],
  },
  // skede: in i mörkret, något skimrar där borta, Skimmer lyser
  svart: {
    namn: 'Den svarta skogen', steg: ['Följ stigen in i mörkret', 'Vem lyser i mörkret?', 'Följ stigen med Skimmer'],
    txt: [
      'Stigen fortsätter bortom den sista gläntan, men där lyser inte en enda svamp. Gå försiktigt, och håll dig nära Tuss.',
      null,
      'Skimmers horn lyser i mörkret, och blommorna vaknar där ni går. Följ stigen ända in.',
    ],
  },
  // skede: mot ljuset, flotten ligger på andra sidan, Pinne har hämtat den
  ljuset: {
    namn: 'Ett gult ljus', steg: ['Gå mot det gula ljuset', 'Skicka Pinne efter flotten', 'Åk flotten över tjärnen'],
    txt: [
      'Långt borta mellan granarna lyser något varmt och gult. Blommorna lyser inte så. Ta med Skimmer och följ stigen!',
      'En svart tjärn ligger mitt i stigen, och Alvas flotte ligger på andra sidan. Tryck på Pinne!',
      'Pinne har hämtat flotten. Tryck på den, så åker ni över.',
    ],
  },
  alva: {
    namn: 'Följ Alvas ljus', steg: 'Hinn ikapp Alva',
    txt: 'Ett ljus rör sig mellan granarna. Det stannar och väntar när ni kommer efter. Följ det!',
  },
  // skede: leta stjärnorna, lägg dem i vattnet
  stjarnor: {
    namn: 'Väck Stjärnkällan', gor: ['Lägg i stjärnorna', 'väckas', 'väcka källan'],
    steg: { djur: ['Stjärnan i mossan', 'Stjärnan i stocken', 'Stjärnan på grenen'], vattnet: 'Lägg stjärnorna i vattnet' }, // Tuss, Pinne och Skimmer når var sin
    txt: [
      'Tre stjärnor föll bredvid vattnet, och därför sover källan. Tryck på stjärnorna, så hjälper Tuss, Pinne och Skimmer till.',
      'Ni har alla tre! Gå fram till vattnet och lägg i dem.',
    ],
    klar: 'Nu rinner ljuset hela vägen hem.',
  },
  aterse: {
    namn: 'Hem till Tove', gor: ['Gå med Alva', 'visas', 'gå med Alva'], steg: 'Följ Alva till Toves stånd',
    txt: 'Alva kan en genväg genom skogen. Gå med henne till Tove!',
  },
  alvahem: {
    namn: 'Visa Alva gläntan', steg: 'Gå hem till huset',
    txt: 'Alva har aldrig sett huset färdigt. Ta med henne hem till gläntan. Hennes pappa väntar där.',
  },

  // ---------- Vid sidan om ----------
  vaska: {
    namn: 'Större ryggsäck', gor: ['Sy', 'sys', 'sy'],
    samlat: 'Näver och vass. Nu syr vi en ryggsäck som rymmer hela skogen.',
    txt: (stor, liten) => `Rymmer ${stor} i stället för ${liten}.`,
    klar: stor => `Näver och flätad vass. Nu ryms ${stor} saker på ryggen.`,
  },
  brev: {
    namn: 'Alvas plan', steg: 'Sidor',
    txt: 'Alva hade en plan för den gamla ruinen, men tre sidor har blåst i väg mot Stenringen, Björkdungen och Spegeltjärnen.',
  },
  boll: {
    namn: 'Tuss röda boll', steg: 'Boll',
    txt: 'Tuss tappade sin boll vid Näckrosgölen på vägen hit. Han tänker på den hela tiden.',
  },
  stigar: {
    namn: plats => plats ? `Stigen till ${plats}` : 'Ljus längs stigarna', gor: ['Skicka Flinga', 'tändas', 'tända stigen'], steg: 'Lyktor på stigen',
    txt: 'Flinga bär ljuset från lykta till lykta. Gå längs stigen, så flyger hon före och tänder.',
  },
  haxa: { namn: 'Röken ovanför vattenfallet', dyker: 'Syns i loggen först när häxan är hittad.' },
  // skede: fisken är inte hämtad, den är hämtad
  fisk: {
    namn: 'Fisk till Sill', gor: ['Ge', 'ges', 'ge Sill fisken'], steg: ['Torkad fisk', 'Ge fisken till Sill'],
    txt: ['Katten Sill är hungrig. Det hänger fisk på tork på bakgården, längst in bakom gränden.', 'Sill leker med Pim på gatan, nära Göstas stånd.'],
    klar: 'Sill är er vän nu! Ropa på henne när du är i staden, så följer hon med. Hon stryker sig gärna mot dina ben och ger dig glimmer.',
    dyker: 'Dyker upp när man pratar med Pim eller Sill.',
  },
  // skede: gången är för smal, Tuss har kommit på vem som får plats, nystanet är hittat
  garn: {
    namn: 'Nystanet i gången', gor: ['Ge', 'ges', 'ge Gösta nystanet'], steg: ['Rött nystan', null, 'Ge nystanet till Gösta'],
    txt: [
      'Göstas rödaste nystan har rullat in i den smala gången mellan husen, åt Toves håll. Gå dit och titta, och tryck på gången.',
      'Göstas rödaste nystan har rullat in i den smala gången mellan husen, åt Toves håll. Tuss tror att katten kan komma in. Ropa på Sill och tryck på gången.',
      'Gösta väntar på sitt nystan.',
    ],
    dyker: 'Dyker upp när man pratar med Gösta.',
  },
  // skede: strumpor saknas, bara den i sjön är kvar, alla tre är hittade
  tvatt: {
    namn: 'Strumpor på rymmen', gor: [['Skicka Pinne', 'hämtas', 'hämta den sista strumpan'], null, ['Lämna strumporna', 'lämnas', 'lämna strumporna']],
    steg: ['Randiga strumpor', 'En flyter i sjön', 'Gå till Ester'],
    txt: [
      'Blåsten tog tre av Esters strumpor. Två kan Tuss nosa upp, men en såg hon segla ut över bävrarnas sjö.',
      null,
      'Alla tre strumporna är hittade. Ester väntar på sin balkong ovanför muren.',
    ],
    klar: 'Små lyktor lyser längs hela muren.',
    dyker: 'Dyker upp när man träffar Ester ovanför muren.',
  },
  // skede: på väg till bänken, sitter där
  vila: {
    namn: 'Vila vid elden', gor: [['Sätt dig', 'vila', 'vila vid elden'], ['Slumrar …', 'vila', 'vila vid elden']], steg: 'Bänken vid elden',
    txt: 'Glimmern är låg. Slumra en stund på bänken vid eldkorgen, så fylls den på.',
  },
  mys: {
    namn: 'En stund med Tuss', gor: ['Kalla på Tuss', 'kallas på', 'kalla på Tuss'], steg: 'Gosa med Tuss',
    txt: 'Glimmern är låg. Här uppe finns ingen bänk, men det finns en Tuss.',
  },
};

// ================= Kapitel ett, del ett: gläntan =================
// ---------- Första morgonen ----------
export const borjan = {
  brr: ['jag', 'Brr, Tuss! Vilken tur att det fanns en eldstad vid ruinen. Nu behöver vi ved. Tryck på Ved uppe till vänster, så hjälper Tuss till att leta.'],
};
// ---------- Korta råd. Vart och ett visas bara en gång ----------
export const tips = {
  plocka: 'Tryck på det du vill plocka upp.',
  hall: 'Håll fingret nere för att styra. Nyp med två fingrar för att zooma, och vrid för att se dig om.',
  svep: 'Svep snabbt åt ett håll så springer Tuss en bit dit och nosar.',
  spar: 'Tuss har fått upp ett spår! Tryck på hans bild så visar han vägen.',
  nos: 'När Tuss bild lyser har han fått upp ett spår. Tryck på den, så visar han vägen.',
  kraft: 'Tunga sysslor tar av din glimmer. Fyll på vid en brasa, med lyktsvampar eller genom att sova.',
  morker: 'Det mörknar, och mörkret tär på din glimmer. Håll dig nära en brasa, lyktor eller lyktsvampar.',
  kista: 'Det du samlat ligger nu i kistan. Allt där räknas när du bygger.',
  ekorre: 'En ekorre! Stå alldeles stilla, så visslar du fram den.',
  glim: 'Något glimmar högt uppe i granen. Tryck på det.',
  byte: 'Tryck på det som föll ner för att plocka upp det.',
  bort: namn => `${namn} tröttnade på att vänta och sprang i väg. Tryck på bilden när du vill kalla tillbaka din vän.`,
  sillhem: 'Sill tröttnade på att vänta och sprang tillbaka till Pim. Tryck på bilden när du vill ropa på henne igen.',
  mage: 'Sill lägger sig på pappas mage och spinner. Då räcker det med hälften så mycket glimmer.',
};
// ---------- Ruinen och huset ----------
export const ruinen = {
  iGarKvall: ['jag', 'Den gamla ruinen vi hittade i går kväll. Vi tittar närmare när elden brinner.'],
  baraSten: ['jag', 'Bara sten och en mycket upprörd skalbagge.'],
  parmen: ['jag', 'En gammal pärm. Alvas plan för ruinen, står det. Men sidorna är borta.'],
  nagotSaknas: ['jag', 'Hrm, Tussen, det saknas något för att vi ska kunna ha det här som hem.'],
  glimmar: ['jag', 'Något glimmar högt där uppe. Det får vänta tills elden brinner.'],
  forHogt: ['', 'För högt upp för dig att klättra. Kanske finns det något djur i närheten som kan klättra? Tuss kanske kan spåra något. Tryck på Okänt spår uppe till vänster.'],
  klart: ['Huset är klart', 'Precis som på ritningen', 'Där det låg en ruin står det ett hus igen. Ta ett steg bakåt med Tuss och titta på det.'],
};
// ---------- Ryggsäcken ----------
export const ryggsack = {
  full: ['', 'Ryggsäcken är full.'],
  fullHem: ['', 'Ryggsäcken är full. Gå hem till gläntan och töm den i kistan.'],
  helStock: ['', 'En hel stock tar fyra platser i ryggsäcken. Töm den i kistan i gläntan först.'],
};
// ---------- Glimmern ----------
export const glimmer = {
  vad: stad => ['', `Glimmer är kraften till tunga sysslor och till djurens hjälp. Mörkret tär på den, mest långt från ljus. ${stad ? 'Bänken vid eldkorgen på gatan fyller på den helt.' : 'Brasan, Stenringen, lyktsvampar och sömn fyller på.'}`],
  nastanSlut: ['', 'Din glimmer är nästan slut. Sök dig till ljus, eller sov tills det blir morgon.'],
  serInget: ['jag', 'Nu tog glimmern slut. Jag ser ingenting, Tuss.'],
  krafterna: ['', 'Krafterna kommer tillbaka.'],
  // när den är slut eller inte räcker. rad: var man får mer
  slut: rad => ['', `Glimmern är slut. Benen är tunga och ni orkar inte plocka något. ${rad}`],
  orkarInte: rad => ['', `Glimmern är slut, så ni orkar inte plocka något. ${rad}`],
  kravs: (n, vad, rad) => ['', `Det krävs ${n} glimmer för ${vad}. ${rad}`],
  rad: {
    mys: 'Kalla på Tuss och gosa en stund.',
    bank: 'Vila på bänken vid elden.',
    ljus: 'Sök ljus eller sov.',
    brasa: 'Vila vid brasan, sov eller plocka lyktsvampar.',
    hangmatta: 'Sov i hängmattan eller plocka lyktsvampar.',
  },
  godMorgon: (dag, inne, n) => ['', `God morgon! Dag ${dag}. ${inne ? 'Du sov gott i huset och din glimmer är full.' : `Hängmattan gav dig ${n} glimmer.`}`],
  // bänken vid eldkorgen i staden
  tillBanken: ['jag', 'Glimmern är nästan slut, Tuss. Vi sätter oss på bänken vid elden en stund.'],
  vilat: ['Sidouppdrag klart', 'Vila vid elden', 'Glimmern är full igen. Bänken står kvar när ni behöver den.'],
  full: ['Utvilade', 'Full glimmer', ''],
  // uppe i dalen finns ingen bänk, men en Tuss
  liteTrott: ['jag', 'Nu är jag lite trött. Tuss, kom hit en stund!'],
  myst: ['Sidouppdrag klart', 'En stund med Tuss', 'Glimmern är full igen. Tuss är det bästa som finns.'],
};
// ---------- Det som kostar glimmer, mitt i meningen ”Det krävs 8 glimmer för …” ----------
export const kostar = {
  grava: 'att Tuss ska gräva',
  timmer: 'att hugga timmer',
  naver: 'att lossa näver',
  klattra: 'att Kotte ska klättra',
  flyga: 'att Flinga ska flyga upp',
  spana: 'att Flinga ska spana',
  vacka: 'att väcka Toves pappa',
};
// ---------- Frågor med en ja-knapp ----------
export const fragor = {
  hangmattan: ['Sova i hängmattan till morgonen? Det ger 50 glimmer.', 'Sov'],
  huset: ['Sova i huset till morgonen? Det fyller på all glimmer.', 'Sov'],
  vaska: ['Allt till den större ryggsäcken finns här. Ska du sy den nu?', 'Sy'],
  gaHem: ['Gå hem över bergen till gläntan?', 'Gå hem'],
};
// ---------- Tuss ----------
export const tuss = {
  forstaGangen: ['tuss', 'Voff! Nu letar Tuss efter ved. Tryck på marken för att gå runt, så säger han till när han är nära.'],
  nosar: sak => ['tuss', `Tuss nosar nu efter ${sak}. Gå runt så säger han till när han är nära.`],
  nosarTimmer: sak => ['tuss', `Tuss nosar nu efter ${sak}. Du behöver en yxa för att hugga det.`],
  ingenDoft: sak => ['tuss', `Tuss känner ingen doft av ${sak} här i staden.`],
  vetInte: ['tuss', 'Tuss vet inte vad han ska leta efter. Tryck på en sak uppe till vänster, så börjar han nosa.'],
  vetInteVad: ['tuss', 'Tuss vet inte vad han ska leta efter. Tryck på en sak uppe till vänster, eller välj i ryggsäcken.'],
  ingetSpar: sak => ['tuss', `Tuss nosar efter ${sak} men har inget spår än. Gå vidare så säger han till.`],
  vittring: sak => ['tuss', `Voff! Följ efter, Tuss har vittring på ${sak}.`],
  sparKlattrare: ['tuss', 'Voff! Tuss har hittat spår av någon som kan klättra. Följ efter!'],
  redan: ['tuss', 'Tuss är redan på ett spår. Följ efter!'],
  ivag: ['tuss', 'Tuss springer i väg och nosar däråt.'],
  nagotRodbrunt: ['tuss', 'Voff! Något rödbrunt kilar runt här. Stå stilla när du är nära.'],
  stjarnskarva: ['tuss', 'Voff! En stjärnskärva, djupt nere i jorden.'],
  // efter två minuters letande springer Tuss före
  tror: sak => ['tuss', `Tuss tror att han vet var han kan hitta ${sak}. Tryck på hans bild så springer han före.`],
  springerFore: sak => ['tuss', `Voff! Tuss springer före för att hitta ${sak}. Följ efter!`],
  ingenVag: ['tuss', 'Tuss hittar ingen väg härifrån. Gå en bit och försök igen.'],
};
// ---------- Kotte ----------
export const kotte = {
  vild: ['', 'En vild ekorre. Den är skygg och har fullt upp med sitt. Kotte räcker gott som vän.'],
  smyg: ['', 'Smyg dit och stå sedan alldeles stilla.'],
  nyVan: uppdrag => [uppdrag ? 'Uppdraget klart, en ny vän' : 'En ny vän', 'Kotte', 'Ekorren har hoppat ner i din djurbok. När du och Tuss hittar en gran som glimmar lyser Kottes bild. Tryck då, så klättrar Kotte upp.'],
  klattrarNar: ['kotte', 'Kotte klättrar när något sitter för högt för dig. Hitta först en gran som glimmar.'],
  redan: ['kotte', 'Kotte är redan på väg upp.'],
  uppGranen: ['kotte', 'Kotte kilar upp i granen.'],
  uppTradet: ['kotte', 'Kotte kilar upp i det torra trädet.'],
  uppStolpen: ['kotte', 'Kotte kilar upp i lyktstolpen.'],
  uppBryggan: ['kotte', 'Kotte klättrar upp på bryggan.'],
  glimmar: ['', 'Något glimmar högt upp bland grenarna. Dit når bara någon som kan klättra.'],
};
// ---------- Det man hittar ----------
export const fynd = {
  fjader: ['jag', 'En fjäder av silver, och den klingar. Vem sover högst upp i granarna och tappar sådana?'],
  stammen: ['', 'Fint virke, men stammen är för stor att bära. Du behöver en yxa.'],
  jorden: ['', 'Jorden är nyss uppkrafsad. Tuss, gräv!'],
  underLeran: ['jag', 'Något sticker upp ur leran. Gräv, Tuss!'],
  boll: ['Sidouppdrag klart', 'Tuss röda boll',
    'Svansen går som en propeller. Tryck på Tuss när du vill kasta, varannan gång blir det boll och varannan gång blir det kel.'],
  helaPlanen: ['', 'Hela planen är samlad. Djuren känner sig hemma och stannar dubbelt så länge innan de tröttnar.'],
  // spåret efter Toves pappa
  lina: ['jag', 'Fiskelina? Men kanalen är ju alldeles torr. Vem har tappat den här?'],
  merLina: ['jag', 'Mer lina! Jag tror att Toves pappa är fiskare, Tuss. Sådan här har man på fiskespön.'],
  snarkning: ['jag', 'Schh, Tuss. Hör du? Någon snarkar här på gården.'],
  // plankor till Toves stånd
  planka: kvar => ['jag', `En gammal planka! Den är torr och fin. ${stor(tal(kvar))} till, så kan vi laga ståndet.`],
  plankaTill: kvar => ['jag', `En till! ${plankor(kvar)} kvar.`],
  plankaKotte: kvar => ['jag', `Bra klättrat, Kotte! ${plankor(kvar)} kvar.`],
  stjarnplankan: ['Djupt nere i leran', 'En liten stjärna',
    'Någon har ristat en stjärna i plankan. Den ser precis ut som stjärnan på Toves skylt.',
    'Har Alva varit här nere i kanalen?'],
  sistaPlankan: ['jag', 'Det var den sista! Kom, så lagar vi Toves stånd.'],
  // fisken till Sill
  lappen: ['jag', 'Titta, en lapp: ”Ta gärna en.” Vad snällt av Toves pappa! Kom Tuss, nu går vi till Sill.'],
  // det som ska väcka Toves pappa
  vacksak: (sak, n, av) => {
    const [rubrik, text] = {
      tjara: ['En burk med tjära', 'Tuss nyser tre gånger. Det luktar båt lång väg!'],
      klocka: ['Båtklockan', 'Pling! Den har nog suttit på en båt, innan någon hängde upp den i lyktstolpen.'],
      snacka: ['En stor snäcka', 'Håll den mot örat, så hörs det vågor där inne.'],
    }[sak];
    return [`${n} av ${av} saker`, rubrik, text, ...n < av ? [] : ['Nu luktar, plingar och brusar det som en hel hamn. Kom, så väcker vi Toves pappa!']];
  },
  // urholkade stockar till rännan
  stocken: ['jag', 'En urholkad stock, som en båt för vatten. Bra grävt, Tuss!'],
  braKnuffat: ['jag', 'Bra knuffat, Kotte! Den här är alldeles lätt.'],
  tackFlinga: ['jag', 'Tack, Flinga! Den lilla bävern hejade på dig.'],
  tredjeStocken: ['jag', 'Det var den tredje! Nu räcker de rakt igenom dammen. Kom, Tuss!'],
  ballongtyget: ['Från vinden', 'Alvas ballongtyg',
    'Det är alldeles mjukt, och så stort att Tuss försvinner under det.',
    'Men titta, här har mössen ätit. Och här. Och här! Så många hål. Det här blir något för Gösta.'],
  // Esters strumpor
  strumpa: (n, sjon) => ['jag', `${n < 2 ? 'En randig strumpa! Den måste vara Esters.' : 'En till! Den luktar tvål och lite bäver.'}${sjon ? ' Nu är det bara den i sjön kvar.' : ''}`],
  strumpaIsjon: ['jag', 'Genomblöt, men hel. Tack, Pinne!'],
  strumporna: ['jag', 'Tre randiga strumpor! Kom, så går vi till Esters balkong.'],
};
// ---------- Det man trycker på i gläntan och på gatan ----------
export const platsen = {
  brasan: ['', 'Värmen från elden fyller sakta på din glimmer.'],
  eldkorgen: ['', 'Eldkorgen värmer och fyller sakta på din glimmer. Sätt dig på bänken, så går det fortare.'],
  brunnenTorrt: ['jag', 'Långt där nere blänker det. Här finns lite vatten kvar i alla fall.'],
  brunnen: ['jag', 'Långt där nere blänker det. Nu står vattnet mycket högre.'],
  fiskTorrt: ['jag', 'Fisk på tork. Det luktar hav, fast det inte finns något vatten.'],
  fisk: ['jag', 'Fisk på tork. Det luktar hav ända hit.'],
  enFiskRacker: ['jag', 'En fisk räcker till Sill. De andra får hänga kvar.'],
  langVag: ['', 'Du ger dig i väg. Tryck på marken om du vill stanna eller byta riktning.'],
};
// ---------- Ropet från Korpdungen ----------
export const korpen = {
  tradet: ['', 'Ett gammalt dött träd. Något silvrigt glimmar i toppen.'],
  stolpen: ['', 'En gammal lyktstolpe. Den väntar på någon som kan bära ljus från lykta till lykta.'],
  hittad: ['kotte', 'Kotte har hittat en silverkorp! Men hon vågar inte flyga ner i mörkret. Tänd stolparna här, en i taget. Plocka en lyktsvamp och sätt den på en stolpe.'],
  enSvamp: ['jag', 'En svamp räcker till en stolpe! Tryck på ”Tänd en stolpe”, så går vi dit.'],
  tomStolpe: ['', 'Här ska det sitta en lyktsvamp. En räcker! De lyser blått under träden, och Tuss hjälper dig att leta.'],
  stolpe: (n, svamp) => ['', `${n < 2 ? 'En stolpe lyser! Två kvar.' : 'Två lyser! Bara en kvar.'} ${svamp ? 'Du har en svamp till, så ta nästa stolpe.' : 'Nu letar vi efter en svamp till.'}`],
  allaLyser: ['', 'Nu lyser det hela vägen till trädet. Gå dit och se om korpen vågar.'],
  tittarNer: ['', 'Korpen tittar ner på dig. Hon vill se ljus hela vägen innan hon vågar flyga.'],
  nyVan: ['En ny vän', 'Flinga',
    'Det är Alvas silverkorp. Hon flög mellan lyktorna, men när de slocknade hittade hon inte hem. I varje gran där hon sov blev en silverfjäder kvar. Tryck på hennes bild, så flyger hon upp och spanar.'],
};
// ---------- Flinga ----------
export const flinga = {
  ser: (sak, n) => ['flinga', `Kra! Flinga ser ${sak} på ${n} ${n === 1 ? 'ställe' : 'ställen'}. Titta på kartan.`],
  serInte: sak => ['flinga', `Flinga ser långt, men hittar inte ${sak} här omkring.`],
  serLangt: ['flinga', 'Flinga ser långt. Kartan har fått mer mark.'],
  trottnar: ['flinga', 'Kra! Flinga tröttnar på att leta här och flyger längre bort.'],
  hittade: (sak, meter) => ['flinga', `Kra! Flinga hittade ${sak}${meter > 9 ? `, ungefär ${meter} meter bort` : ' alldeles nära'}. Titta på kartan.`],
  sagInte: sak => ['flinga', `Flinga letade långt bort men såg inte ${sak}.`],
  latt: ['flinga', 'Kra! Flinga är lätt som en fjäder. Taket håller för henne.'],
  luften: ['flinga', 'Flinga är redan i luften.'],
  // stigarna med lyktor
  kanBara: ['flinga', 'Kra! Flinga kan bära ljus från en lykta till nästa. Tryck på stolpen, så tänder ni stigen.'],
  hamtarLjus: ['flinga', 'Kra! Flinga hämtar ljus från närmaste lykta.'],
  garTill: plats => ['', `Du går till stigen mot ${plats}.`],
  gungar: ['flinga', 'Kra! Dammen gungar för oss andra, men Flinga väger nästan ingenting.'],
  vantar: ['flinga', 'Kra! Flinga väntar vid lyktan. Kom, så flyger hon till nästa.'],
  stigenLyser: plats => ['Stigen lyser', `Till ${plats}`, 'Här går du fortare nu.'],
  allaStigar: ['Sidouppdrag klart', 'Alla stigar lyser', 'Precis som i Alvas plan. Nu hittar Flinga alltid hem, och du går fortare på varje stig.'],
  // det som ligger högt i staden och vid dammen
  paTaket: ['jag', 'Något ligger på taket, men duken håller inte att klättra på.'],
  paDammen: ['jag', 'Där uppe på dammen ligger en! Men grenarna håller inte för mig.'],
  takfonstret: ['flinga', 'Kra! Flinga slinker in genom takfönstret.'],
  // Flinga har träffat häxan
  gumman: ['flinga',
    'Kra! Flinga såg en mystisk gumma som rörde i en gryta. Var då? Det vill hon inte säga.',
    'Flinga luktar rök och örter. Hon har hälsat på gumman igen, men tiger om var.',
    'Kra, kra! Gumman med den stora hatten frågade efter dig, säger Flinga.',
  ],
};
// ---------- Alvas plan och hennes brev ----------
const PLAN = [
  'Alva hade en plan för den gamla ruinen: ett litet hus med skorsten, varmt i fönstret och en stjärna på taket. Längst ner står det: Bygg gärna vidare om jag inte hinner.',
  'Först huset. Den gamla ruinen ligger i lä och stenarna är bra än. Med en stjärna på taket hittar man hem även när det är mörkt.',
  'Sedan ljuset, en stig i taget. Silverkorpen Flinga bär det från lykta till lykta. När det är mörkt hittar hon inte hem utan sover i granarna, och då blir en fjäder kvar.',
  'Sist Stora lyktan på Trollkullen. Den kräver en vän som gräver, en som klättrar och en som flyger. När den brinner är ruinen ett hem igen, och hela skogen med.',
];
export const alva = {
  ritning: ['Alvas plan, sida 1 av 4', 'En gammal ritning', PLAN[0]],
  sida: (n, av) => [`Sida ${n} av ${av}`, 'Alvas plan'],
  plan: PLAN,
  brev: ['I lyktan låg ett brev', 'Från Alva',
    'Du som tänder den här lyktan: tack! Jag har följt vattnet över bergen, för jag vill se var det kommer ifrån. Följ ljusen om du vill hälsa på, silverfågeln hittar. Leta efter stjärnan när du kommer fram. /Alva'],
  // hela planen, läst i ryggsäcken
  hittade: (n, av) => `${n} av ${av} sidor hittade`,
  namn: 'Alvas plan',
};
// ---------- Stora lyktan ----------
export const lyktan = {
  gammal: ['', 'En jättelik gammal lykta av sten. Den har varit släckt länge.'],
  forSlat: ['', 'Lyktan är för slät att klättra på, men Flinga kan flyga upp med elden när vi har allt som behövs.'],
  tarElden: ['flinga', 'Flinga tar elden och flyger.'],
  lyser: ['Uppdrag klart', 'Stora lyktan lyser',
    'En grävde, en klättrade och en flög. Mörkret tar inte längre din glimmer här. Långt bortom bergen blinkar ett annat ljus till svar, och Tuss spetsar öronen. Och där, innanför luckan i lyktan, ligger något.'],
  brinner: ['', 'Stora lyktan brinner lugnt och lyser över hela skogen.'],
  iMorgon: ['jag', 'I morgon, Tuss. I kväll sitter vi här.'],
  vilkenResa: ['jag', 'Vilken resa, Tuss. Undrar vad Tove skulle säga om stjärnan på vårt tak.'],
};
// ---------- Häxan Murkla, ett påskägg ovanför vattenfallet ----------
export const murkla = {
  mote: pulver => ['Ovanför vattenfallet', 'Häxan Murkla', `Nämen, en pojke och en hund! Stå inte där och frys. Jag kokar trolldryck, men den är inte för dig. ${pulver ? 'Jaså, katten har hittat mitt pulver! Då ska du få lära dig hur man gör mer.' : 'Du behöver något mot mörkret. Titta noga nu, så lär jag dig.'}`],
  recept: s => ['Nytt recept', 'Lyspulver', `En lyktsvamp och en bit näver, finrivet. Kasta upp en nypa, så lyser det runt dig i ${s} sekunder. Mörkret rör inte din glimmer så länge, men den fylls inte heller på.`],
  pasen: ['murkla', 'När mörkret faller hänger påsen ovanför din glimmer. Tryck på den så lyser det.'],
  pasenTom: ['murkla', 'När mörkret faller hänger påsen ovanför din glimmer. Plocka en lyktsvamp och en bit näver tills dess.'],
  prat: ['murkla',
    'Den här brygden? Den botar hicka. Eller ger det. Jag minns aldrig vilket.',
    'Lyktsvamp för ljuset och näver för lågan. Glöm inte det.',
    'Tuss luktar blöt hund. Det är en mycket kraftfull ingrediens.',
    'Jag har fler recept, men brygden måste koka klart först. Kom tillbaka en annan gång.',
    'Alva brukade sitta här och rita. Hon tyckte om utsikten.',
  ],
  // tunneln till staden
  ropar: ['', '”Stopp! Inte in där! Det är för farligt!” ropar någon borta vid en gryta.'],
  bort: ['', '”Bort från tunneln!” ropar rösten vid grytan. ”Den är för farlig!”'],
  stopp: ['murkla',
    'Stopp! Inte in där! Tunneln går ända bort till staden, men den är alldeles för farlig.',
    'Nej, nej, nej! Taket sitter löst som en mjölktand. Ta vägen över bergen i stället.',
    'Jag ser dig nog! Kom bort därifrån, så blir jag lugn i magen.',
  ],
  medBat: ['murkla', 'Med båt och någon som kan vägen går det an. Men till fots? Aldrig i livet!'],
};
// ---------- Lyspulvret ----------
export const pulver = {
  ljustNog: ['', 'Det är ljust nog ändå. Spara pulvret till mörkret faller.'],
  lyserRedan: s => ['', `Pulvret lyser redan, ${s} sekunder till.`],
  falnar: ['', 'Lyspulvret börjar falna.'],
  falnatTand: ['', 'Pulvret har falnat. Tryck på påsen för att tända igen.'],
  falnatSamla: ['', 'Pulvret har falnat. En lyktsvamp och en bit näver räcker till en ny nypa.'],
  falnat: ['', 'Pulvret har falnat.'],
  slut: ['', 'Pulvret är slut. Någon måste veta hur man gör mer.'],
  behovs: saker => ['', `För mer lyspulver behövs ${och(saker)}.`],
};

// ================= Kapitel ett, del två: staden =================
// ---------- Staden ----------
export const staden = {
  framme: ['Kapitel ett, del två', 'Staden bakom bergen', 'Två dagar har ni gått. Så många ljus, Tuss!'],
  flingaStirrar: ['flinga', 'Kra! Flinga stirrar mot det mörka ståndet längst bort på gatan. Hon känner igen något.'],
  torrKanal: ['jag',
    'Oj, Tuss, kolla! Inte ens en droppe vatten i kanalen.',
    'Till och med båtarna ligger kvar där nere.',
    'Undrar vart vattnet tog vägen.',
    'Man ser på stenarna hur högt vattnet gick förr.',
  ],
  toveHarOppet: ['tove', 'Hej, hej! Titta så mycket du vill. Vi har öppet igen!'],
  nystanet: ['gosta', 'Ojdå, ojdå! Där rullade det i väg. Mitt finaste nystan!'],
  tillbaka: ['', 'Marknadsgatan lyser som förut.'],
  hemmaIgen: ['', 'Hemma igen. Det luktar granskog och aska.'],
};
// ---------- Tove ----------
export const tove = {
  hej: ['tove', 'Hej. Jag har inget att sälja just nu.'],
  flickanMorkret: ['Det mörka ståndet', 'Flickan i mörkret', 'Vänta. Den där fågeln … det är ju Flinga! Hon satt alltid på min systers axel. Känner du Alva?'],
  alvasLjus: ['Du berättar', 'Alvas ljus',
    'Vi hittade hennes plan och byggde klart huset. När Stora lyktan tändes låg det ett brev där. Vi har följt hennes ljus hit, över bergen.'],
  alvasSyster: ['Alvas lillasyster', 'Tove',
    'Alva är min storasyster! Hon bodde här medan det fanns vatten i kanalen. När den sinade gick hon för att se vart vattnet tog vägen. Hon mår bra, hon skriver ibland. Stjärnan på skylten har hon snidat.'],
  standetTrasigt: ['Alvas lillasyster', 'Ståndet är trasigt',
    'Men mitt stånd är trasigt, så jag kan inte tända hennes lampa. Pappa hämtar plankor åt mig. Han gick i morse.'],
  iMorse: ['jag', 'I morse? Så lång tid tar det väl inte att hämta plankor. Kom, Tuss, vi tar reda på vart han gick.'],
  pappaHamtar: ['tove', 'Pappa hämtar plankor till mig. Han är visst inte tillbaka än.'],
  fiskelina: ['tove', 'Fiskelina? Den är pappas. Han har alltid fickorna fulla.'],
  igen: ['Du berättar om ekan', 'Igen!',
    'I ekan? Igen! Han somnar så fort han sätter sig i en båt, även när den står på land.',
    'Låt honom sova. Ståndet kan vi väl laga själva?'],
  plankorRedan: (n, av) => ['tove', `Åh, ${plankor(n)} redan! Med ${tal(av)} blir ståndet som nytt.`],
  plankorna: av => ['tove', `${stor(tal(av))} plankor räcker. Pappa brukar lägga ifrån sig saker lite överallt.`],
  standetHelt: ['Uppdrag klart', 'Ståndet är helt!', 'Det står rakt! Det har det inte gjort på jättelänge. Tack, allihop!'],
  alvasLampa: ['På disken', 'Alvas lampa',
    'Lampan är Alvas. Hon byggde den själv. Men den har varit släckt sedan hon gick, för här i staden växer inget som lyser.'],
  svamparna: ['jag', 'Tuss! Lyktsvamparna som vi packade!'],
  precisForr: ['Alvas lampa lyser', 'Precis som förr', 'Den lyser precis som när Alva var här! Titta, folk kommer redan.'],
  alvasStjarna: ['Tove tittar på plankan', 'Alvas stjärna',
    'Var den i kanalen? Då är det hennes. Hon ristade en överallt där hon gick, så att hon skulle hitta hem igen.'],
  genomKanalen: ['jag', 'Då gick hon genom kanalen, Tuss. Vi får hålla utkik efter fler stjärnor.'],
  vackPappa: ['tove', 'Pappa måste få se lampan! Kan ni väcka honom? Det brukar inte gå.'],
  svarvackt: ['tove', 'Pappa måste få se lampan! Men han är så svår att väcka.'],
  hanDrommer: ['tove', 'Han drömmer alltid om vattnet. Bara det låter som en hamn så vaknar han.'],
  lampanLyser: ['tove',
    'Titta vad många som kommer hit nu! Lampan syns ända till porten.',
    'Fiskarna har pappa snidat. Han säger att han minns hur de ser ut.',
    'Undrar om Alva ser ljuset, var hon än är.',
  ],
  pappaVaken: ['tove', 'Pappa är vaken! Han sitter på trappan och väntar på vattnet.', 'Om ni hittar Alva, säg att hennes lampa lyser.'],
  vattnet: ['tove', 'Har du sett? Mina lyktor speglar sig i vattnet!', 'Pappa sjunger! Han har inte sjungit sedan vattnet försvann.', 'Alva hade rätt. Vatten försvinner inte.'],
  foreResan: ['tove', 'Akta pappas hatt i svängarna!', 'Hälsa Alva, om ni ser henne. Säg att lampan lyser.'],
  alvaHemma: ['tove', 'Alva är hemma! Jag måste säga det högt, annars tror jag inte på det.', 'Jag ska snart ut på kanalen igen och hälsa på Alva och pappa.', 'Ser du? Hela kanalen glittrar. Det är ljuset från källan.'],
  skyndaPa: ['tove', 'Skynda er hem till gläntan! Pappa vet ju ingenting än.'],
  efterResan: ['tove', 'Jag har skickat en barkbåt till pappa med strömmen. ”Nappar det?” skrev jag på den.', 'Nu har jag både Alvas lampa och en kanal. Fattas bara Alva.'],
};
// ---------- Toves pappa ----------
export const pappa = {
  nagonSover: ['jag', 'Någon sover i en eka, mitt på en gård. Vi ska inte väcka honom.'],
  iEkan: ['I en eka på bakgården', 'Toves pappa',
    'Zzz … det nappar, Tove … zzz … en stor en …',
    'Han sover med hatten över näsan och nätet som täcke. Bredvid ekan hänger det fisk på tork.'],
  latHonomSova: ['jag', 'Vi låter honom sova, Tuss. Men plankorna har han tappat överallt. Vi hittar dem åt Tove!'],
  sover: ['pappa', 'Zzz … bara fem minuter till … zzz.'],
  halla: ['jag', 'Hallå? Toves pappa? Lampan lyser!'],
  vaknarInte: ['Han vaknar inte', 'Toves pappa', 'Zzz … så tyst … ingen klocka … inga vågor … luktar inte ens båt … då sover jag … zzz.'],
  hittaTre: ['jag', 'Han drömmer om vattnet, Tuss! Vi hittar något som plingar, något som brusar och något som luktar båt.'],
  drommer: saknas => ['pappa', `Zzz … ${saknas.map(k => ({ tjara: 'det luktar inte ens båt', klocka: 'ingen klocka som plingar', snacka: 'inga vågor som brusar' })[k]).join(' … ')} … zzz.`],
  tjara: ['pappa', 'Mmm … tjära … det luktar båt …'],
  vagor: ['pappa', 'Vågor … hör du vågorna, Tove?'],
  klockan: ['jag', 'Lite glimmer, och så ringer vi i klockan!'],
  klarvaken: ['Klarvaken', 'Toves pappa', 'Va? Klockan! Vågorna! Är vattnet tillbaka?!', 'Han är uppe ur ekan innan någon hinner svara.'],
  vanta: ['jag', 'Vänta! Kanalen är ju alldeles torr. Kom, Tuss, vi måste hinna ikapp!'],
  springer: ['pappa', 'Vattnet! Jag måste se vattnet!'],
  inteDroppe: ['På trappan vid kanalen', 'Inte en droppe',
    'Han har satt sig på översta trappsteget och tittar ner på stenarna.',
    'Jag var så säker. Jag hörde ju vågorna.'],
  alvasStjarnor: ['Du berättar', 'Alvas stjärnor',
    'Det var en snäcka. Förlåt.',
    'Men Alva gick genom kanalen för att se vart vattnet tog vägen, och hon ristade stjärnor där hon gick. Vi kan följa dem!'],
  uppstroms: ['Han tittar upp', 'Uppströms',
    'Gjorde hon? Då ska ni uppför kanalen, dit vattnet kom ifrån.',
    'Vatten försvinner inte, sa hon alltid. Det väntar bara någonstans.'],
  vantar: ['pappa',
    'Vattnet brukade nå ända upp till tredje trappsteget.',
    'Jag sitter kvar här och håller utkik. Klockan har jag med mig.',
    'Hälsa Alva, om ni hittar henne. Säg att Tove har öppet igen.',
  ],
  bavrar: ['pappa', 'Bävrar? Minsann. Duktiga byggare, det där.', 'Så vattnet finns kvar. Jag visste det! Jag sitter här så länge.'],
  hordeNagot: ['pappa', 'Schh. Tyckte jag inte att jag hörde något?'],
  vattnet: ['På trappan vid kanalen', 'Vattnet!', 'Hör du? Hör du! Det porlar! Och den här gången är det ingen snäcka.', 'Han skrattar så att hatten hoppar.'],
  bavrarnaRannan: ['Du berättar', 'Bävrarna och rännan',
    'Tre bävrar byggde en damm, och vi lade en ränna rakt igenom den. De har sin sjö kvar, och ni har er kanal.',
    'Tuss skäller till. Han vill att grävandet också ska nämnas.'],
  vartKanalen: ['Han pekar nedströms', 'Vart kanalen leder',
    'När jag var liten åkte vi eka runt hela berget. Till sist kom man till en göl i skogen, full av näckrosor.',
    'Så fort vattnet har stigit lite till sjösätter vi ekan!'],
  nackrosgolen: ['jag', 'Näckrosor? Tuss, det måste vara Näckrosgölen! Kanalen leder hem till oss!'],
  efterVattnet: ['pappa',
    'Hör du? Så låter en riktig kanal. Jag somnar säkert gott i kväll.',
    'Det stiger lite för varje dag. Snart flyter ekan!',
    'Näckrosor, tänk. Jag har inte sett dem sedan jag var liten.',
  ],
  ekanTom: ['jag', 'Ekan är tom. Filten är fortfarande varm.'],
  bockarnaTomma: ['jag', 'Bockarna är tomma. Ekan ligger där den ska nu, i vattnet.'],
};
// ---------- Sill, Pim och Gösta ----------
export const sill = {
  hungrig: ['pim', 'Sill är hungrig igen. Allra godast är torkad fisk, men den är slut.'],
  torkadFisk: ['jag', 'Torkad fisk? Tuss, det såg vi ju på bakgården!'],
  mjau: ['pim', 'Mjau betyder hej på Sills språk.', 'Sill är alltid hungrig. Allra godast är torkad fisk.'],
  mjauFisk: ['pim', 'Mjau betyder fisk på Sills språk. Hänger den kvar på bakgården?'],
  ater: ['pim', 'Fisk! Titta, Sill äter upp hela!'],
  stryker: ['sill', 'Mjau! Sill stryker sig mot dina ben.'],
  uteMedDig: ['pim', 'Sill är ute med dig. Hon kommer hem när hon blir trött.'],
  borIStaden: ['', 'Sill bor i staden. Där kan du ropa på henne.'],
  forLangt: ['jag', 'Sill vill inte gå så här långt hemifrån. Hon väntar hos Pim.'],
  upptagen: ['sill', 'Sill är mitt uppe i det. Vänta lite.'],
  // Göstas nystan i den smala gången
  nystanBorta: ['gosta', 'Mitt allra rödaste nystan rullade in i den smala gången borta åt Toves håll! Och jag når det inte, inte ens med käppen.'],
  viTittar: ['jag', 'Vi går dit och tittar, Tuss.'],
  gangenAr: ['gosta', 'Gången är bakom lyktan, åt Toves håll. Jag vet inte hur man ska komma åt nystanet.'],
  gangen: ['jag', 'En pytteliten gång mellan husen. Där kommer jag inte in.'],
  smalt: ['jag', 'Oj, vad smalt. Där kommer jag inte in, och inte du heller, Tuss.'],
  tussVoff: ['tuss', 'Voff! Voff, voff!'],
  katten: ['jag', 'Bra, Tuss! Katten, kanske?'],
  provaKatten: ['jag', 'Vi provar med katten. Tryck på Sills bild, så kommer hon.'],
  kommerDuIn: ['jag', 'Kommer du in där, Sill? Leta efter något rött.'],
  enGangTill: ['jag', 'En gång till, Sill! Leta efter något rött.'],
  rasslar: ['sill', 'Det rasslar därinne. Vänta lite.'],
  vanten: ['jag', 'En vante? Den var fin, men det är inget nystan. Skicka in Sill en gång till!'],
  nystanet: ['jag', 'Där är nystanet! Och en hel dammtofs på nosen. Kom, vi går till Gösta.'],
  halsduken: ['Sidouppdrag klart', 'En halsduk till Sill',
    'Mitt nystan! Och där är vanten som jag har letat efter sedan i vintras.',
    'Gösta stickar så att stickorna blinkar. Sill får en röd halsduk, precis som du och Tuss.'],
  baraDamm: ['jag', 'Nu finns det bara damm kvar där inne.'],
  // påsen med lyspulver, där bara Sill kommer in
  spetsar: ['sill', 'Mjau! Sill spetsar öronen. Hon hör något och visar vägen.'],
  halet: ['jag', 'Det glittrar därinne! Tuss är för stor, Kotte backar och Flinga får inte plats med vingarna. Kanske finns det något djur som vågar sig in. Vem, vem?'],
  haletVem: ['jag', 'Det glittrar därinne! Men vem är liten nog, och inte rädd för mörker? Vem, vem?'],
  haletSill: ['jag', 'Det glittrar därinne, Sill. Vågar du?'],
  muren: ['jag', 'Det glittrar bakom muren! Tuss når inte upp, Kotte vill inte till mörkret och Flinga ser inget därnere. Vem hoppar högt och ser bra i mörkret?'],
  murenVem: ['jag', 'Det glittrar bakom muren! Vem hoppar högt och ser bra i mörkret? Vem, vem?'],
  murenSill: ['jag', 'Det glittrar bakom muren, Sill. Kan du hoppa över?'],
  inMedDig: ['jag', 'In med dig, Sill! Vi väntar här.'],
  hoppaSill: ['jag', 'Hoppa, Sill! Vi väntar här.'],
  vadHittat: ['jag', 'Vad har du hittat, Sill?'],
  pasen: (s, n) => ['I Sills mun', 'En påse som lyser',
    'Vem har gömt den här? Sill nyser, och det gnistrar i hela luften.',
    `Kastar man upp en nypa lyser det runt en i ${s} sekunder. Så länge tar mörkret ingen glimmer. Påsen räcker till ${n} nypor och hänger ovanför glimmermätaren när det är mörkt.`],
  tryckPasen: ['jag', 'Tryck på påsen, så provar vi!'],
  merPulver: (kand, n) => ['jag', `${kand ? 'Lyspulver' : 'Mer av det lysande pulvret'}! ${n} nypor till. Bra, Sill!`],
  haletTomt: ['jag', 'Tomt och mörkt. Sill tog med sig allt som glittrade.'],
  murenTom: ['jag', 'Bara en gammal kruka kvar. Sill tog med sig allt som glittrade.'],
  // lådorna vid bryggan
  ladorna: ['jag', 'Lådorna står i vägen till bryggan, och de är alldeles för tunga för oss.'],
  ladornaNagon: ['jag', 'Lådorna står i vägen till bryggan. Men någon som klättrar kan nog ta sig upp från kanalen.'],
  ladornaFlyttade: ['jag', 'Titta, Tuss! Någon har flyttat lådorna. Nu kan vi gå ut på bryggan.'],
  satterSig: ['sill', 'Mjau. Sill sätter sig på stigen. Längre hemifrån än så här går hon inte.'],
};
// ---------- Uppför kanalen till bävrarna ----------
export const dammen = {
  kanalenFortsatter: ['jag', 'Kanalen fortsätter bort från staden. Dit går vi sen, Tuss.'],
  stadenSlut: ['jag', 'Här tar staden slut. Titta efter stjärnor, Tuss.'],
  underLoven: ['jag', 'Något glimmar under löven. Gräv, Tuss!'],
  stjarnorna: ['jag',
    'En stjärna i kajen, precis som på plankan! Hit gick Alva först.',
    'Där är den! Under alla löven. Bra, Tuss!',
    'En till! Men titta på stocken, den är alldeles gnagd. Vem gör så?',
    'Den sista stjärnan. Och så mycket grenar. Någon har byggt det här!',
  ],
  harStodHon: ['jag', 'Alvas stjärna. Hon har stått precis här.'],
  stjarnanLyser: ['jag', 'Alvas stjärna lyser. Den värmer lite.'],
  porlar: ['jag', 'Schh, Tuss. Hör du? Det porlar!'],
  nagonDar: ['jag', 'Någon rör sig där framme. Titta först, en stjärna på stolpen!'],
  bavrar: ['Uppe vid dammen', 'Bävrar!',
    'Två stora och en liten. De släpar grenar, trycker dit lera och klappar till med svansen.',
    'Den minsta får syn på Tuss och glömmer att gnaga.'],
  harArVattnet: ['Nu förstår du', 'Här är vattnet!',
    'Hela sjön ligger bakom dammen. Det var alltså hit det tog vägen!',
    'De har byggt sig ett hem. De vet nog inte att det finns en stad längre ner.'],
  plankan: ['Den lilla bävern hämtar något', 'En planka med en stjärna',
    'Bredvid stjärnan har Alva ristat en pil. Den pekar förbi dammen och uppför backen.',
    'Dit gick Alva vidare. Men först måste staden få sitt vatten.'],
  urholkadStock: ['Den lilla bävern visar något', 'En urholkad stock',
    'Den är urgnagd med små, vassa tänder. Nu häller bävern vatten i ena änden, och det rinner ut i den andra!',
    'Det kan bli en ränna, rakt genom dammen. Då får bävrarna ha kvar sin sjö, och staden får vatten. Men det behövs tre.'],
  behoverTre: ['jag', 'Den lilla klappar på sin urholkade stock. Vi behöver tre, sen räcker rännan genom dammen.'],
  bavrarna: ['jag', 'Den minsta bävern tittar på Tuss. Tuss tittar tillbaka.', 'De trycker dit lera med tassarna. Så noga de är!', 'Klatsch! Det betyder nog hej på bäverspråk.'],
  rinner: ['jag', 'Det rinner! Titta, Tuss, det rinner!'],
  sjonArKvar: ['jag', 'Och sjön är kvar, och hyddan också. Den lilla bävern klatschar med svansen!'],
  springMed: ['jag', 'Kom! Vi springer bredvid vattnet ner till staden!'],
  efterat: ['jag', 'Sjön är precis lika stor som förut. Och hyddan står kvar!', 'Den lilla åker pinnar i rännan. Om och om igen.', 'De har redan lagat runt rännan med lera. Den sitter bättre nu.'],
};
// ---------- Hem med strömmen ----------
export const ekan = {
  huggI: ['På bakgården', 'Hugg i!',
    'Toves pappa kommer springande, och efter honom Tove, Gösta och Bim med mjöl på näsan.',
    'Tuss tar repet i munnen. Kotte sätter sig i fören och ser viktig ut. Ett, två, tre …'],
  honFlyter: ['Vid trappan', 'Hon flyter!',
    'Tove hänger en lykta i fören, så att ni ser i mörkret.',
    'Den har Alva gjort. Hälsa henne, om ni hinner ikapp. Och pappa: håll i hatten!'],
  hallEr: ['pappa', 'Håll i er! Nu tar strömmen oss.'],
  hejDa: ['tove', 'Hej då! Hej då, pappa! Kom hem till frukost!'],
  lysgrottan: ['pappa', 'Lysgrottan! Här åkte jag som liten. Den är sig precis lik.'],
  tryckSvamparna: ['', 'Tryck på svamparna när ni åker förbi.'],
  stjarnanPaVaggen: ['jag', 'Titta på väggen! Alvas stjärna! Så det var här hon gick, från gläntan till staden.'],
  viArHemma: ['jag', 'Näckrosor! Tuss, vi är hemma!'],
  nackrosorna: ['pappa', 'Näckrosorna! Precis som jag minns dem. Och bor ni här alldeles intill?'],
  pappaPaVag: ['pappa', 'Så stora granar ni har. Bor det någon i dem?', 'Gå före du, så kommer jag. Knäna är inte vad de har varit.'],
  hitVilleHon: ['Vid brasan i gläntan', 'Så det var hit hon ville',
    'Toves pappa tar av sig hatten. Han tittar på huset, på ljusen och på stjärnan som snurrar på taket.',
    'Den där gamla ruinen har Alva ritat sedan hon var så här liten. Och nu står den här.'],
  alltByggt: ['Du berättar', 'Allt vi har byggt',
    'Vi följde bara hennes plan. Tuss grävde, Kotte klättrade och Flinga visade vägen.',
    'Men var är hon nu? Uppe vid dammen pekade hennes pil ännu längre bort.'],
  vattenMots: ['Han sätter på sig hatten igen', 'Vatten möts alltid',
    'Allt vatten rinner till samma ställe till slut. Ut i en stor sjö.',
    'Jag stannar här med ekan ett tag och fiskar. Någon måste ju hålla utkik.'],
  pappaAlva: ['pappa', 'Jag fiskar fortfarande. Men nu har jag sällskap!', 'Alva ritar, Tove kommer med bullar och ekan flyter. Mer behöver ingen.', 'Nu nappar det inte alls. Och vet du, det gör ingenting.'],
  pappaFiskar: ['pappa', 'Schh. Det nappar snart.', 'En stor sjö, sa jag det? Dit vill man ha en flotte.', 'Titta, en barkbåt från Tove! Den kom med strömmen. ”Nappar det?” står det på den.'],
  pappaPaStocken: ['pappa', 'Det här är nog den bästa stock jag har suttit på.'],
};

// ================= Folket på marknadsgatan =================
export const folk = {
  // så här hälsar de. ”torr” efter en replik: sägs bara medan kanalen är torr. ”slackt”: bara medan Alvas lampa är släckt
  hej: {
    bim: ['Välkommen, välkommen! Bullarna är varma och hunden får smaka först.', 'Mitt bröd jäser bäst när Frans spelar. Han vet inte om det.', 'Ta en bulle till. Du ser ut att ha gått långt.'],
    alma: [
      ['Nej men, ett nytt ansikte! Och en så fin hund. Mina äpplen kommer från andra sidan kanalen. Den är torr nu, så jag går rakt över.', 'torr'],
      'Förr kom det folk ända från skogen hit. Sedan slocknade lyktan där hemma hos er.',
      'Röda är sötast. Gröna är modigast.',
    ],
    lovisa: [
      ['Ser du alla lyktor? De flesta är mina. Men den finaste på hela gatan är någon annans, och den är släckt.', 'slackt'],
      'Håll dig där det lyser. Bortom gatan är det mörkt, och där har ingen tänt på länge.',
      ['Förr speglade sig alla lyktorna i kanalen. Det var fint det.', 'torr'],
      'En riktig lampa behöver någon som bryr sig om den.',
    ],
    gosta: [
      'Hm? Garn! Allt är garn, om man har tid. Den där halsduken är förresten mycket välgjord.',
      ['Ett stånd längre bort är det mörkt. Där sitter hon för sig själv, den lilla. Hon säger inte mycket.', 'slackt'],
      'Jag stickar en mössa till din ekorre. Det tar en stund.',
    ],
    frans: ['Hör du? Den här låten handlar om en flicka som följde ett vatten. Hon lärde mig den själv.', 'Tuss håller takten med svansen! Det gör inte alla.', 'Jag spelar tills alla har gått hem. Ingen går någonsin hem.'],
  },
  // det första de säger när vattnet är tillbaka
  vattnet: {
    bim: 'Vatten i kanalen! Det firar vi med bullar. Fast det gör vi i och för sig varje dag.',
    alma: 'Nu får jag blöta fötter när jag hämtar äpplen, och vet du, det gör ingenting!',
    lovisa: 'Titta ner i kanalen! Alla mina lyktor finns två gånger nu.',
    gosta: 'Det porlar. Då byter jag till blått garn.',
    frans: 'Hör du hur det porlar i takt? Nu är vi två som spelar.',
  },
  // de som handlar: k1 till k3, och alla som tittar i Toves stånd
  kund: {
    k1: ['', 'Jag ska bara titta. Det säger jag varje kväll, och varje kväll blir korgen full.', 'Känn så gott det luktar här. Bröd och äpplen och eld.'],
    k2: ['', 'Jag letar efter en present. Den ska vara liten, fin och helst gå att äta.', 'Jag kan aldrig bestämma mig. Det är det bästa med marknaden.'],
    k3: ['', 'En sån fin halsduk du har! Den ser varm ut.', 'Hör du fiolen? Då går man lite långsammare, utan att märka det.'],
    tove: ['', 'Titta, Tove har öppnat igen! Så fina små båtar.', 'Den här fisken är täljd för hand. Den tar jag med hem.', 'Det var så tomt här borta förut. Nu blir man glad av att gå hit.'],
  },
  // de som går förbi: g1 till g3
  forbi: ['', 'God kväll! Akta fötterna, det är kullersten.', 'Vilken hund! Han ser klok ut.', 'Ursäkta, jag ska bara köpa bröd.'],
  pim: ['pim',
    'Det här är Sill. Sill är världens snabbaste katt. Nästan.',
    'Sill gillar din hund! Man ser det på svansen.',
    'Sill är alltid hungrig. Allra godast är torkad fisk.',
    'Vill du klappa? Bakom örat är bäst.',
    'Fjädern hittade jag i kanalen. Snöret är från mormors stickning, men det är hemligt.',
  ],
  // pojken frågar, och var och en svarar på sitt sätt. Namnen är uppdragen som frågan hör till
  fraga: {
    pappa: ['jag', 'Ursäkta, har du sett Toves pappa?'],
    stand: ['jag', 'Ursäkta, har du sett några gamla plankor?'],
    vacka: ['jag', 'Ursäkta, har du sett något som plingar, brusar eller luktar båt?'],
  },
  svar: {
    pappa: { // tillsammans leder svaren från gatan, in i gränden och till bakgården
      gosta: 'Toves pappa? Han gick förbi här och nynnade, med hela famnen full av nät. Han tappade något borta vid muren.',
      lovisa: 'Han gick in i gränden, den mellan mitt stånd och Almas. Han ville inte låna någon lykta. Ta det försiktigt, det är mörkt där.',
      alma: 'Åh, han! Han köpte ett äpple och gäspade så stort att det nästan trillade i. Sedan svängde han in i gränden här bredvid.',
      bim: 'Han brukar vila sig på bakgården, längst in bakom gränden. Bara fem minuter, säger han alltid.',
      frans: 'Jag har inte sett honom, men jag hör honom. När jag tar en paus är det någon som snarkar bakom husen.',
      g1: 'Toves pappa? Ja, han hälsade så vänligt. Han gick åt gränden till.',
      g2: 'Han frågade mig efter plankor. Sedan såg han en eka och glömde visst bort plankorna.',
      g3: 'Farbrorn med nätet? Han gick och gäspade hela vägen in i gränden!',
      k1: 'Toves pappa? Han svängde in i gränden vid Almas äpplen. Han såg så trött ut, stackarn.',
      k2: 'En man med hatt och nät? Han gick in mellan husen där borta, vid Lovisas lyktor.',
      k3: 'Lyssna bakom husen. Visst är det någon som snarkar?',
      pim: 'Toves pappa? Sill följde efter honom in i gränden. Han luktar alltid fisk!',
    },
    stand: {
      bim: 'Plankor? Det låg en alldeles vid porten när jag öppnade i morse. Jag höll på att snubbla på den.',
      alma: 'Det ligger bråte i hela kanalen. En sticker rakt upp ur leran, jag går alltid runt den.',
      lovisa: 'Han hade plankor under armen när han gick in i gränden. De ligger nog kvar på gården, där han somnade.',
      gosta: 'Kanalen är full av gammalt trä. Trappan ner ligger en bit bort längs muren, och det finns en till borta vid porten.',
      frans: 'Det ligger en lös bräda högst upp på bryggan. Den knarrar i fiss när det blåser. Men dit upp når nog bara någon som klättrar.',
      k1: 'Plankor? Titta vid porten, där stod det en i morse.',
      k2: 'På bakgården ligger det ett par, bredvid ekan.',
      k3: 'Nere i kanalen ligger det gammalt trä. Ta trappan ner.',
      g1: 'Plankor? Ja, nere i kanalen. Akta er för leran bara.',
      g2: 'Jag såg en på gården bakom gränden.',
      g3: 'Det ligger en vid porten. Den knakar när man kliver på den.',
      pim: 'Sill vässade klorna på en planka nere i kanalen!',
    },
    vacka: { // klockan i lyktstolpen, snäckan på taket och tjäran i kanalen
      bim: { klocka: 'Det plingar i lyktstolpen vid porten när det blåser. Någon har hängt upp något där.' },
      alma: { snacka: 'Något ligger och glittrar på mitt tak! Men duken håller bara för den som är lätt som en fjäder.' },
      lovisa: { tjara: 'Förr tjärade de båtarna nere i kanalen, bortom trappan åt Toves håll. Det luktar fortfarande.', klocka: 'En klocka? Jag hör den ibland borta vid porten, på andra sidan om Bim.' },
      gosta: { tjara: 'Tjära? Det doftar det nere i kanalen, längst bort åt Toves håll. Min näsa ljuger aldrig.' },
      frans: { snacka: 'För en måne sedan flög en mås hit med något stort i näbben. Den släppte det på Almas tak.', klocka: 'Det finns en klocka här som plingar i fel takt. Den hänger högt, borta vid porten.' },
      alla: 'Då har ni ju allt!',
    },
  },
};

// ================= Hem igen: ballongen, trädkojan och stigen förbi dammen =================
// ---------- Ballongen ----------
export const ballongen = {
  ringen: ['Vid foten av Stora lyktan', 'En stjärna till',
    'Den har suttit här hela tiden, men det har varit för mörkt för att se den.',
    'Och bredvid sitter en järnring med en repstump. Vad har varit fastbundet här?'],
  litenBallong: ['Under stjärnan', 'En liten ballong',
    'Alva har ristat en ballong också, med en korg under.',
    'Tuss! Stora lyktan är inte bara till för att lysa. Den är till för att landa vid!'],
  byggerNy: ['Du räknar på fingrarna', 'Vi bygger en ny',
    'En korg, ett stort tyg och en eld som lyfter.',
    'Toves pappa kan fläta, och Tove vet säkert var tyget är. Då slipper vi gå över bergen varje gång!'],
  tillPappa: ['', 'Du går till Toves pappa med vassen.'],
  korgSkaFlyga: ['pappa', 'En korg som ska flyga? Då flätar vi dubbelt i botten!'],
  korgenHaller: ['Uppdrag klart', 'Korgen håller!',
    'Kotte provsitter. Han hoppar tre gånger och nickar.',
    'Toves pappa bär upp den till Stora lyktan åt er. ”Jag flyger inte själv”, säger han. ”Jag är en båtkarl.”'],
  toveRingen: ['Du berättar', 'Ringen vid lyktan', 'Vi har hittat stället där Alva landade! Nu ska vi bygga en ballong, precis som hennes.'],
  ballongtyget: ['Tove skrattar högt', 'Ballongtyget!',
    'Det ligger ju på vinden! I huset bakom bakgården. Vi brukade sova i det när vi var små.',
    'Dörren har gått i baklås, men takfönstret står på glänt. Bara man kunde flyga …'],
  huset: ['tove', 'Det är huset bakom bakgården. Takfönstret står alltid på glänt.'],
  kra: ['flinga', 'Kra!'],
  sjuttonHal: ['gosta', 'Ojdå, ojdå. Sjutton hål! Håll här, så räknar jag maskor.'],
  heltIgen: ['Uppdrag klart', 'Helt igen!',
    'En lapp för varje hål, och alla i olika färg. Mer garn än tyg, om du frågar mig.',
    'Vinka när ni flyger förbi, så att jag ser om lapparna håller!'],
  behoverTyget: ['jag', 'Korgen är klar. Nu behövs tyget från staden.'],
  behoverElden: ['jag', 'Korgen och tyget är klara. Nu behövs lyktsvampar och kåda till elden.'],
  uppPaKullen: ['', 'Du går upp på Trollkullen för att tända elden.'],
  hamtarEld: ['flinga', 'Flinga hämtar eld från Stora lyktan.'],
  lyfter: ['Vid Stora lyktan', 'Den lyfter!',
    'Tyget reser sig, rött och vitt och blått, med Alvas stjärna mitt på magen.',
    'Korgen gungar redan. Det är nog bäst att kliva i, innan den ger sig av själv!'],
  viFlyger: ['jag', 'Håll i dig, Tuss! Vi flyger!'],
  tvaDagar: ['jag', 'Titta, Tuss! Där nere gick vi i två dagar.'],
  allaHinner: ['flinga', 'Kra! Nu hinner alla med henne.'],
  ljusen: ['jag', 'Ljusen! Där är staden!'],
  landaDirekt: ['', 'Tryck om du vill landa direkt.'],
  niFlyger: ['På bakgården', 'Ni flyger!',
    'Jag såg stjärnan komma över taken! Först trodde jag att det var Alva.',
    'Men det var nästan lika bra. Lova att ni kommer tillbaka ofta!'],
  foljerMed: ['', 'Ballongen följer med er. Tryck på den när du vill flyga mellan gläntan och staden.'],
  hemmaIgen: ['', 'Hemma igen. Stora lyktan visade vägen.'],
};
// ---------- Trädkojan i Björkdungen ----------
export const kojan = {
  bjorken: ['jag', 'Vilken stor björk! Den är säkert hundra år.'],
  kotteKikar: ['Under din halsduk', 'Kotte kikar knappt fram',
    'Staden, ballongen och alla ljud. Kotte har rullat ihop sig till en boll, och bara svansen sticker ut.',
    'Flinga sitter alldeles tyst och tittar bort mot skogen.'],
  langtarHem: ['Du klappar dem båda', 'Ni längtar hem',
    'Det blev visst lite väl spännande, va?',
    'Vet ni vad? Vi bygger en trädkoja i Björkdungen. Ett bo till Kotte och ett till Flinga. Då har ni ett eget hem när Tuss och jag är ute och reser.'],
  inflyttade: ['Uppdrag klart', 'Hemma i björkarna',
    'Kotte har redan burit in tre kottar till, och Flinga lägger sin finaste fjäder till rätta i boet.',
    'Här stannar de när Tuss och du reser till staden. I skogen kommer de så fort du ropar.'],
  vantarPaNagon: ['jag', 'Flinga tittar bort mot Stora lyktan. Det är som om hon väntar på någon.'],
  hejBada: ['jag', 'Hej där uppe! Vill ni följa med så är det bara att säga till.'],
  hej: namn => ['jag', `Hej ${namn}! Har du det bra där uppe?`],
  tom: ['jag', 'Kojan är tom just nu. Alla är ute och går med oss.'],
  // korgen vid trädets fot
  korgen: ['jag', 'Titta, en korg vid trädet! Kotte och Flinga har lagt något i den åt oss.'],
  korgenFull: ['jag', 'Titta, korgen är alldeles full! Kotte och Flinga har varit flitiga.'],
  korgenTom: ['jag', 'Korgen är tom just nu. Kotte och Flinga lägger dit något nytt varje dag.'],
  tackForGavor: (saker, kvar) => ['jag', `Tack, Kotte och Flinga! Vi fick ${och(saker)}.${kvar ? ' Resten får inte plats, så det ligger kvar.' : ''}`],
  ryggsackenFull: ['', 'Ryggsäcken är full. Gåvorna ligger kvar i korgen så länge.'],
};
// ---------- Pinne och stigen förbi dammen ----------
export const pinne = {
  minns: ['jag', 'Minns du bäverns planka, Tuss? Alvas pil pekade förbi dammen. Ska vi gå och titta?'],
  harVantat: ['Uppe vid dammen', 'Den lilla har väntat',
    'Den lilla bävern rusar fram med en pinne i munnen och lägger den framför Tuss.',
    'Tuss lägger huvudet på sned. Sedan tittar de på dig, båda två.'],
  nyVan: ['En ny vän', 'Pinne',
    'De kommer tillbaka med varsin ände av pinnen, och ingen av dem vill släppa.',
    'Den lilla bävern får heta Pinne. Pinne gnager av det som ligger i vägen och simmar dit ni inte når. Tryck på bilden när det finns något att göra.'],
  pilen: ['jag', 'Alvas pil pekar dit, förbi dammen. Men det ligger ris i vägen. Kan du hjälpa till, Pinne?'],
  vassaTander: ['jag', 'Pinne har vassa tänder. Tryck på Pinnes bild, så gnager vi bort riset!'],
  kanDuGnaga: ['jag', 'Kan du gnaga av det, Pinne?'],
  riset: ['jag', 'Knak! Riset rullar undan. Där bakom går det en stig, Tuss!'],
  undrar: ['jag', 'Undrar vart stigen bakom riset leder, Tuss. Pinne väntar nog uppe vid bäverdammen.'],
  utsikt: ['jag', 'Titta, Tuss! Hela staden ligger där nere. Man ser taken och alla fönster som lyser.'],
  backen: ['jag', 'En bäck! Kan vi vada över? Vi testar med en pinne först.'],
  strommar: ['jag', 'Oj, vad det strömmar! Den bara försvann. Här kan vi inte vada över.'],
  bjorkenLutar: ['jag', 'Men titta, björken där lutar redan! Kan du bygga en bro av den, Pinne?'],
  bjorken: ['jag', 'Björken där, Pinne! Vi väntar här borta.'],
  vilkenBro: ['jag', 'Vilken bro! Med räcke och allt. Du är en riktig byggare, Pinne.'],
  granar: ['jag', 'Här börjar granarna. Hör du så tyst det blir? Svamparna lyser lite åt oss.'],
  bor: ['', 'Pinne bor uppe vid bäverdammen. Där kan du ropa.'],
  simmar: ['pinne', 'Plask, plask, plask. Pinne simmar.'],
  gnager: ['pinne', 'Gnag, gnag, gnag. Vänta lite.'],
  trummar: ['pinne', 'Pinne trummar med svansen i marken. Det betyder nog ja, vad det än gällde.'],
  mittISjon: ['jag', 'Den flyter mitt ute i sjön. Dit når vi inte.'],
  simma: ['jag', 'Simma, Pinne! Den randiga där ute.'],
};
// ---------- Ester och strumporna ----------
export const ester = {
  mote: ['På balkongen nedanför', 'Ester',
    'Nej men, kommer det folk den vägen? Det har inte hänt på länge!',
    'Sist var det en flicka med en lykta. Hon satt på muren där och ritade av taken. Sedan gick hon uppåt, mot skogen.'],
  strumporna: ['Ester suckar', 'Strumpor på rymmen',
    'I dag tog blåsten tre strumpor från min lina. Randiga, allihop! Två for längs stigen, och en seglade ut över sjön.',
    'Om din hund har god nos blir jag så glad.'],
  vantar: ['ester', 'Randiga, minns det! Röda och vita.', 'En seglade rakt ut över bävrarnas sjö. Den såg ut att ha roligt.'],
  flyter: ['jag', 'Där flyter en strumpa! Mitt ute i sjön. Det här är något för Pinne.'],
  allaTre: ['Ester skrattar', 'Alla tre!',
    'Och en av dem har varit ute och simmat! Tack, tack, tack.',
    'Nu ska ni få något av mig. Jag hänger ut mina små lyktor längs muren, så att ni alltid hittar vägen.'],
  efterat: ['ester',
    'Lyktorna får hänga kvar. Då hittar ni hem, även när det är mörkt.',
    'Flickan med lyktan vinkade åt mig. Precis som du gör!',
    'I kväll blåser det inte alls. Så skönt för strumporna.',
  ],
  alvasStjarna: ['jag', 'Alvas stjärna, inristad i muren. Här satt hon och ritade taken.'],
  enHjort: ['ester', 'Nej men, en hjort! Vet du, på håll såg den alldeles blå ut. Jag tror jag såg i syne!'],
  iSyne: ['ester', 'Jag tror jag såg i syne! Det stod ett hjortdjur uppe vid granarna, och på håll såg det alldeles blått ut.'],
};
// ---------- Mössan i trädet ----------
export const mossan = {
  nagonAnnan: ['jag', 'En pytteliten mössa, högt upp i trädet! Grenen är för smal för mig, men Sill skulle klara det. Ska vi ropa på henne?'],
  ropaSill: ['jag', 'En pytteliten mössa, högt upp i trädet! Grenen är för smal för mig. Men du kan, Sill!'],
  sillHar: ['jag', 'En pytteliten mössa, högt upp i trädet! Grenen är för smal för mig. Där behövs någon med klor och mjuka tassar.'],
  hamta: ['jag', 'Upp och hämta mössan, Sill! Vi väntar här.'],
  stickadMossa: ['I Sills mun', 'En stickad mössa',
    'Röd, precis som din halsduk! Fast den är alldeles för liten för dig, och Tuss öron får inte plats.',
    'Men någon annan här har precis rätt huvud.'],
  mjau: ['sill', 'Mjau! Sill stryker sig mot dina ben. Längre hemifrån går hon inte. Nu springer hon hem till Pim.'],
  kom: ['jag', 'Pinne! Kom, vi har något till dig.'],
  passar: ['jag', 'Den passar! Nu blir du inte kall om öronen i skogen, Pinne.'],
};

// ================= Kapitel ett, del tre: Mörka skogen =================
// ---------- Hjorten och Mörka skogen ----------
export const skogen = {
  enHjort: ['jag', 'Schh, Tuss. Titta, en hjort!'],
  tussVanta: ['jag', 'Tuss! Vänta!'],
  tussVisar: ['tuss', 'Voff, voff! Tuss har sett något och vill visa dig. Följ efter!'],
  redan: ['tuss', 'Tuss är redan på väg. Följ efter!'],
  tussFore: ['tuss',
    '',
    'Voff! Tuss springer före. Följ efter!',
    'Voff! Tuss nosar på de blå spåren och springer före.',
    'Voff! Tuss nosar på svamparna, en efter en.',
    'Voff! Tuss känner lukten av hjorten igen. Följ efter!',
  ],
  delTre: ['Kapitel ett, del tre', 'Ljuset mellan granarna', 'Djupt inne i skogen är det något som skimrar.'],
  pinneTatt: mossa => ['pinne', `Pinne ${mossa ? 'drar ner mössan över öronen och ' : ''}går alldeles tätt intill dig.`],
  vantaPaTuss: ['jag', 'Vänta på Tuss! Tuss vet vägen.'],
  letaForst: ['jag', 'Spåren tar slut här. Vi letar bland svamparna i ringen först.'],
  nagonAtit: ['Tuss visar', 'Någon har ätit här',
    'Det fattas en stor tugga ur svampen, och runt om ligger små blå gnistor. Här går det spår också, och de lyser!',
    'Vem kan ha ätit av den, Tuss? Och vem lämnar blå spår efter sig?'],
  foljSparen: ['jag', 'Kom, så följer vi de blå spåren. Vi smyger, så att vi inte skrämmer någon.'],
  va: ['jag', 'Va?!'],
  serDu: ['jag', 'Tuss, ser du?! Det är hjorten! Men den är ju alldeles BLÅ! Och den lyser!'],
  vantaHej: ['jag', 'Vänta! Vi vill bara säga hej!'],
  ringen: ['jag', 'Spåren går runt svamparna och sen tar de slut. Har hjorten ätit av någon av dem? Tryck på svampen med en tugga.'],
  helSvamp: ['jag', 'Den här är hel. Inte den.', 'Ingen tugga här heller.', 'Hel och rund. Vi tittar på nästa.'],
  harArTuggan: ['jag', 'Här är tuggan! Och titta, spåren tänds igen. Ditåt, Tuss!'],
  sakta: ['jag', 'Schh, Tuss. Sakta, sakta.'],
  harAtHjorten: ['jag', 'Här tog hjorten en tugga.'],
  storTugga: ['jag', 'En stor tugga är borta. Undrar hur det smakade.'],
  lyser: ['jag', 'Den lyser så fint.'],
};
// ---------- Skimmer ----------
export const skimmer = {
  nyVan: ['En ny vän', 'Skimmer',
    'Den blå hjorten springer inte mer. Den sänker huvudet och nosar på Tuss, och det gnistrar blått ända ut i svansen.',
    'Hjorten får heta Skimmer. Gläntan här inne är Skimmers hem, men nu är ni vänner.'],
  hej: ['jag', 'Hej Skimmer! Vill du följa med oss?'],
  mjuk: ['jag', 'Så mjuk päls! Ingen kan tro att Skimmer lyser blått i mörkret.'],
  varm: ['jag', 'Skimmer är alldeles varm, fast man nästan ser rakt igenom.'],
  spetsar: ['jag', 'Skimmer spetsar öronen och tittar på dig.'],
  hornen: ['jag', 'Titta, hornen lyser upp hela stigen!', 'Vad fint du lyser, Skimmer.', 'Nu ser vi var vi går. Tack, Skimmer!'],
  vanligHjort: ['jag', 'Titta, Tuss! I ljuset ser Skimmer ut som en helt vanlig hjort.'],
  tittarEfter: ['jag', 'Skimmer stannar i gläntan och tittar efter oss.'],
  stannar: ['jag', 'Skimmer stannar här. Staden är nog för bullrig för en hjort. Vi ses i skogen!'],
  saNaraStaden: ['jag', 'Så här nära staden vill Skimmer inte gå. Vi får ropa längre upp.'],
  borISkogen: ['', 'Skimmer håller sig till skogen ovanför staden. Där kan du ropa.'],
};
// ---------- Den svarta skogen ----------
export const svarta = {
  morkt: ['jag', 'Vad mörkt det blir! Här växer inte en enda svamp som lyser.'],
  handen: ['jag', 'Tuss? Jag ser inte ens min egen hand.'],
  halsduken: ['jag', 'Pinne! Håller du i halsduken? Bra, då kommer ingen bort i mörkret.'],
  slocknade: ['jag', 'Det blinkade till och slocknade! Mörkret är för tjockt för pulvret.'],
  baraEttBlink: ['jag', 'Bara ett litet blink. Vi behöver något som lyser starkare.'],
  pasenTom: ['jag', 'Påsen är tom. Men pulver hade nog inte räckt här ändå.'],
  pulvretSlocknade: ['jag', 'Pulvret slocknade! Mörkret är visst för tjockt här.'],
  inteLangre: ['jag', 'Längre vågar jag inte gå när jag inte ser någonting.'],
  hovar: ['jag', 'Hörde du, Tuss? Hovar! Och något som skimrar, långt där borta.'],
  vemLyser: ['jag', 'Tänk efter, Tuss. Vem känner vi som lyser i mörkret?'],
  skaViRopa: ['jag', 'Jag tror att det är Skimmer! Ska vi ropa?'],
  skimmer: ['jag', 'Skimmer! Det är ju du som lyser i mörkret!'],
  blommorna: ['jag', 'Titta, Tuss! Blommorna vaknar där Skimmer går.'],
  skogenVaknar: ['Det blev ljust', 'Skogen vaknar',
    'Blomma efter blomma slår ut, hela vägen tillbaka till gläntan. Den svarta skogen var inte farlig. Den sov bara.',
    'Nu hittar ni alltid hem, även utan glimmer.'],
  ljustHar: ['jag', 'Det behövs inget pulver. Det är ju ljust här nu!'],
};
// ---------- Det gula ljuset ----------
export const ljuset = {
  gultLjus: ['jag', 'Titta, Tuss! Ett gult ljus, långt där borta mellan granarna.'],
  tjarnen: ['jag', 'Oj, stigen går rakt ner i vattnet! Och titta, en liten flotte på andra sidan.'],
  kanDuHamta: ['jag', 'Pinne, du simmar ju bäst av alla! Kan du hämta den åt oss?'],
  tryckPinne: ['jag', 'Tryck på Pinne, så simmar Pinne ut och hämtar flotten.'],
  simmaPinne: ['jag', 'Simma, Pinne! Vi väntar här på stranden.'],
  braSimmat: ['jag', 'Bra simmat, Pinne! Tryck på flotten, så åker vi över allihop.'],
  mossanTorr: ['jag', 'Bra simmat, Pinne! Och mössan är alldeles torr. Tryck på flotten, så åker vi!'],
  tryckFlotten: ['jag', 'Tryck på flotten, så åker vi över.'],
  paVattnet: ['jag', 'Titta! Skimmer går ovanpå vattnet!'],
  ochStjarnorna: ['jag', 'Och alla stjärnorna ligger i vattnet. Vad stilla det är.'],
  stjarnorna: ['jag', 'Titta, Tuss! Alla stjärnorna ligger i vattnet.'],
  knuffaPa: ['jag', 'Knuffa på, Pinne! Du är stark du.'],
  blabarssoppa: ['tuss', 'Voff! Det luktar blåbärssoppa. Tuss viftar på svansen och springer före.'],
  vemsLykta: ['jag', 'Det är en lykta! Vem har hängt den här?'],
  alvasLykta: ['Längst bort i mörkret', 'Alvas lykta',
    'Den hänger på en krokig käpp med en liten stjärna, och den brinner fortfarande!',
    'Bredvid står en kåsa med varm blåbärssoppa. Någon satt här alldeles nyss.'],
  teckningen: ['På stubben ligger en teckning', 'Det är ju vi!',
    'En pojke, en hund, en bäver och en hjort med lysande horn. Alva har sett er komma!',
    'Längst ner står det: ”Soppan är till er. Kom sen, så ska jag visa er något. /A”'],
  ettTill: ['jag', 'Titta, där borta! Ett ljus till, och det rör sig. Det måste vara Alva!'],
  vantaAlva: ['jag', 'Vänta på oss, Alva! Hon vill visa oss något, Tuss.'],
  vidLyktan: ['jag', 'Mm, blåbärssoppa! Den är fortfarande varm.', 'Lyktan får hänga kvar, så hittar man alltid hit.', 'Blåbärssoppa är det bästa som finns i en mörk skog.'],
};
// ---------- Stjärnkällan: Alva, de tre stjärnorna och vägen hem ----------
// Kort står som [vem eller vad på bilden, [raden ovanför, rubriken, stycken …]], och visas ett i taget
export const stjarnkallan = {
  glasstjarnor: ['jag', 'Titta, stjärnor av glas! Alva har hängt upp dem så att man ska hitta.'],
  nynnar: ['jag', 'Hör du, Tuss? Någon nynnar där framme.'],
  vantaPaOss: ['jag', 'Vänta på oss, Alva!', 'Hon går långsammare nu. Kom, Tuss!'],
  mote: [
    ['alva', ['Vid vattnet', 'Där är ni ju!',
      'Hon vänder sig om med lyktan i handen och skrattar, för Tuss är redan framme och hoppar runt henne.',
      'Jag visste att ni skulle hitta hit. Det är jag som är Alva.']],
    ['jag', ['Du berättar', 'Allt som lyser',
      'Huset står klart, och stjärnan snurrar på taket. Kanalen är full av vatten. Och Tove hälsar att lampan lyser!',
      'Alva är alldeles tyst en stund. Sedan torkar hon ögonen med sjalen.']],
    ['alva', ['Det hon ville visa', 'Stjärnkällan',
      'Jag följde vattnet, och det börjar här. Sedan rinner det förbi dammen, genom staden och hem till er.',
      'När en stjärna faller landar den i källan. Då lyser vattnet, och därifrån kommer all glimmer.']],
    ['alva', ['Hon lyser ner i vattnet', 'Källan sover',
      'Men tre stjärnor föll bredvid, och då somnade den. Blommorna somnade också. Det är därför skogen är så mörk.',
      'Jag ser dem, men jag når dem inte. Kan ni hjälpa mig?']],
  ],
  // de tre stjärnorna i ordning: mossan (Tuss), stocken (Pinne) och grenen (Skimmer)
  be: [['jag', 'Det lyser i mossan. Gräv, Tuss!'], ['jag', 'Pinne, kan du gnaga upp stocken?'], ['jag', 'Skimmer, når du grenen med hornen?']],
  tagen: [['jag', 'Duktig, Tuss! En stjärna, alldeles lurvig av mossa.'], ['jag', 'Bra gnagt, Pinne! Den satt fast där inne.'], ['jag', 'Tack, Skimmer! Den föll rakt ner i mina händer.']],
  tips: [['alva', 'Det lyser i mossan där borta. Är Tuss bra på att gräva?'], ['alva', 'En ligger i den ihåliga stocken. Dit når bara den som har riktigt vassa tänder.'], ['alva', 'En sitter på grenen i det gamla trädet. Någon med höga horn kanske når den.']],
  allaTre: ['alva', 'Där är alla tre! Lägg dem i vattnet, så får vi se.'],
  laggDem: ['alva', 'Lägg i dem du. Det är ni som har hittat dem.'],
  titta: ['alva', 'Titta! Titta nu!'],
  vaknar: [
    ['stjarna', ['Ljuset stiger', 'Källan vaknar',
      'Hela vattnet lyser. Blommorna slår ut en efter en, och långt borta i skogen blir det ljust mellan granarna.',
      'Nu rinner ljuset med vattnet igen. Förbi dammen, genom staden och ända hem till gläntan.']],
    ['alva', ['Alva släcker lyktan', 'Nu kan jag gå hem',
      'Jag ville inte gå hem förrän källan lyste. Jag har försökt och försökt. Men det gick inte ensam.',
      'Tove har väntat länge nog. Får jag följa med er?']],
  ],
  fallerRatt: ['jag', 'En stjärna föll! Rakt ner i källan.'],
  vattnetSover: ['jag', 'Vattnet är alldeles mörkt. Det sover.'],
  vattnetLyser: ['jag', 'Vattnet är varmt, och det lyser ända från botten.', 'Härifrån rinner det hela vägen hem till oss, Tuss.'],
  stenen: ['jag', 'Alvas stjärna! Den här är den största av dem alla.'],
  genvag: ['alva', 'Kom! Jag kan en genväg.'],
  // hos Tove
  toveSer: ['tove', 'Hej igen! Vem har ni med … Alva?'],
  aterse: [
    ['tove', ['Vid Toves stånd', 'Alva är hemma!',
      'Tove springer rakt in i Alvas famn. De kramas så länge att Tuss måste tränga sig emellan.',
      'Din lampa lyser! Den syns ända till porten.']],
    ['alva', ['Alva ser sig omkring', 'Ännu finare än förr',
      'Så mycket folk det är här! Och vattnet, Tove! Det är precis som när vi var små.',
      'Men var är pappa?']],
    ['tove', ['Tove skrattar', 'Pappa fiskar',
      'Han sitter i ekan, hemma i gläntan hos dem. Han säger att han håller utkik efter dig.',
      'Gå före, ni! Jag stänger ståndet och kommer efter med strömmen.']],
  ],
  tillGlantan: ['alva', 'Jag har ritat gläntan hundra gånger. Nu får jag äntligen se den.', 'Har ni en ballong? Det har jag alltid velat åka!'],
  iLuften: ['alva', 'Titta, kanalen lyser! Ljuset har redan hunnit hit, hela vägen från källan.'],
  iSkogen: ['alva', 'Här doftar det precis som jag minns det.', 'Är det där min stjärna, på taket?'],
  // hemma i gläntan
  mittHus: ['alva', 'Men … det är ju huset! Mitt hus!'],
  byggde: [
    ['alva', ['Framför huset', 'Ni byggde vidare',
      'Hon lägger handen på dörren och tittar på väggarna, på skorstenen och på stjärnan som snurrar däruppe.',
      'Jag skrev ju att ni gärna fick bygga vidare. Men att det skulle bli så här fint!']],
  ],
  flinga: ['alva', 'Flinga! Kom, här är min axel. Så stor du har blivit!'],
  pappaRopar: ['pappa', 'Alva? Är det du? Alva!'],
  kram: [
    ['pappav', ['Toves pappa släpper metspöet', 'Vatten möts alltid',
      'Han springer hela vägen från sjön och lyfter upp henne i luften.',
      'Vad var det jag sa? Allt vatten möts till slut!']],
    ['alva', ['Alva sätter sig vid brasan', 'Här stannar jag',
      'Jag har följt vattnet hela vägen till där det börjar. Men det är här jag vill vara.',
      'Jag har redan börjat rita på något nytt.']],
  ],
  // när Alva bor i gläntan
  hemma: ['alva', 'Jag ritar på något nytt. Du får inte titta än!', 'Flinga har suttit på min axel hela dagen.', 'Ser du ljuset i vattnet? Det kommer ända från källan.', 'Tove kommer hit med strömmen så ofta hon hinner. Hon har alltid med sig bullar från Bim.'],
  vidBrasan: ['alva', 'Mm, blåbärssoppa vid en brasa. Bättre kan det inte bli.'],
  toveVidBrasan: ['tove', 'Jag åkte hela vägen med strömmen! Det gick så fort att håret stod rakt ut.'],
};

// ================= När en del av kapitlet är slut =================
export const kapitelslut = {
  1: ['Gläntan är klar!', 'Ett hem i Gläntan', 'Ruinen är ett hem, lyktan lyser och ryggsäcken är packad. Bortom bergen väntar Alvas ljus.'],
  2: ['Staden är klar!', 'Hem med strömmen', 'Staden har fått sitt vatten, bävrarna har kvar sitt hem och kanalen leder ända till gläntan. Men vart tog Alva vägen?'],
  3: ['Slut på kapitel ett', 'Alla är hemma', 'Stjärnkällan lyser, vattnet rinner ända till gläntan och Alva sitter vid er brasa. Och hon har redan börjat rita på något nytt …'],
};

// ================= Runt om i bild =================
export const hud = {
  nytt: 'Nytt uppdrag',
  nyttSido: 'Nytt sidouppdrag',
  klart: 'Uppdrag klart',
  sidoklart: 'Sidouppdrag klart',
  samlat: 'Allt är samlat',
  bygg: ['Bygg', 'byggas', 'bygga'], // när uppdraget inte har någon egen knapp
  redoAtt: vad => `Redo att ${vad}`,
  vantar: 'Väntar',
  forst: namn => `Först: ${namn}`,
  saknas: (namn, saker) => ['', `${namn}: det saknas ${och(saker)}.`],
  efter: (namn, forst) => ['', `${namn} kan byggas efter ${forst.toLowerCase()}.`],
  forstEld: ['jag', 'Först behöver vi eld.'],
  vantaTillsHemma: ['', 'Det får vänta tills du är hemma i gläntan.'],
  dit: (plats, vad) => ['', `Du går ${plats} för att ${vad}.`],
  hem: 'hem till gläntan',
  ingenVag: ['', 'Dit går det inte att komma härifrån.'],
  resHem: 'Res hem',
  resTillStaden: 'Res till staden',
  tussLetar: 'Tuss letar',
  kalla: 'Kalla',
  okand: 'Okänd',
  okantDjur: 'Okänt djur',
  iKistan: n => `${n} ${n === 1 ? 'sak' : 'saker'} i kistan`,
  inteNu: 'Inte nu',
  skymning: 'Skymning',
  dag: (dag, tid) => `Dag ${dag}, ${tid}`,
  upptackt: n => `${n} % upptäckt`,
  // läses upp av skärmläsare
  djuret: (namn, art, lage) => `${namn}, ${art}${{ redo: ', redo', borta: ', borta. Tryck för att kalla' }[lage] || ''}`,
  glimmern: n => `Glimmer ${n} av 100`,
  dagboken: (n, max) => `Dagbok: uppdrag, ryggsäck och djur. Ryggsäcken har ${n} av ${max} platser fyllda`,
  pulvretLyser: s => `Lyspulvret lyser, ${s} sekunder kvar`,
  pulvretRacker: n => `Tänd lyspulver, räcker ${n} gånger`,
};
// fasta texter i index.html, på elementen med samma namn i data-text, data-lage och data-titel
export const sidan = {
  valtUppdrag: 'Valt uppdrag',
  tryckPaDet: 'Tryck på det Tuss ska leta efter',
  bytUppdrag: 'Byt till det här uppdraget',
  glimmer: 'Glimmer',
  kartan: 'Kartan',
  tryckForAttGa: 'Tryck för att gå dit.',
  tillMig: 'Till mig',
  fortsatt: 'Fortsätt',
  overBergen: 'Gå över bergen',
  stanna: 'Stanna i gläntan',
  vakna: 'Vakna',
  // läses upp av skärmläsare
  spelet: 'Spelvärlden',
  oppnaKartan: 'Öppna kartan',
  helaKartan: 'Karta över dalen. Dra för att flytta, tryck för att gå dit.',
  stangKartan: 'Stäng kartan',
  zoomaUt: 'Zooma ut',
  zoomaIn: 'Zooma in',
  stang: 'Stäng',
};

// ================= Dagboken =================
export const meny = {
  flikar: { bygg: 'Uppdrag', vaska: 'Ryggsäck', djur: 'Djurbok' },
  berattelsen: 'Berättelsen',
  vidSidan: 'Vid sidan om',
  kraver: namn => `Kräver ${namn.toLowerCase()} först.`,
  las: 'Läs',
  vald: 'Vald',
  valj: 'Välj',
  fortsattning: 'Kapitel ett är slut, men gläntan och staden finns kvar. Här kan ni plocka, bygga och hälsa på precis så länge ni vill.',
  vantar: (n, stad) => `${n === 1 ? 'Ett uppdrag' : `${n} uppdrag`} väntar ${stad ? 'hemma i gläntan' : 'i staden'}.`,
  // ryggsäcken
  fylld: (n, max) => `Ryggsäck ${n} av ${max}`,
  platser: 'Timmer tar två platser, allt annat en. Nära kistan i gläntan töms ryggsäcken av sig själv. Det du plockat växer tillbaka i skogen efter ett dygn eller två.',
  iKistan: 'i kistan',
  nosa: 'Tryck på det Tuss ska nosa efter. Han säger till när han är nära något.',
  okantSpar: ['Okänt spår', 'Något som kanske kan klättra'],
  ballongen: stad => ['Alvas ballong', stad ? 'Står på bakgården och kan ta er hem till gläntan.' : 'Står bakom brasan i gläntan och kan ta er till staden.'],
  overBergen: stad => ['Vägen över bergen', stad ? 'Hem till gläntan.' : 'Till marknadsgatan i staden.'],
  flyg: 'Flyg',
  gaDit: 'Gå dit',
  // kand: Murkla har lärt ut receptet. s: sekunder som det lyser. n: hur många gånger det räcker
  pulver: (kand, s, n) => [
    kand ? 'Lyspulver' : 'Lysande pulver',
    `${kand ? 'En lyktsvamp och en näver per nypa.' : 'En påse som Sill hittade.'} Lyser i ${s} sekunder och håller mörkret borta från din glimmer. ${n ? `Räcker till ${n}.` : kand ? 'Ingredienserna är slut.' : 'Påsen är tom.'}`,
  ],
  tand: 'Tänd',
  sidor: (n, av) => n < av ? `${n} av ${av} sidor hittade.` : 'Alla fyra sidor är hittade.',
  // djurboken
  vannen: (namn, art) => `${namn}, ${art.toLowerCase()}`,
  iKojan: (djur, stad, n, max) => ` Bor i trädkojan i Björkdungen${stad ? ' och väntar där tills ni kommer hem' : ''}. Lägger ${djur === 'kotte' ? 'kåda' : 'silverfjädrar'} i korgen vid trädet. Där ligger ${n} av ${max} gåvor.`,
  kostar: n => ` Kostar ${n} glimmer.`,
  latVila: 'Låt vila',
  // längst ner
  ljudPa: 'Ljud på',
  ljudAv: 'Ljud av',
};

// ================= Speltestet, bara för den som provar spelet =================
export const test = {
  namn: 'Speltest',
  hallIn: 'Håll in …',
  om: 'Gör uppdrag klara utan att samla, eller ångra dem.',
  baraStaden: ' Här visas bara stadens uppdrag. Gläntans finns i menyn när du är hemma.',
  angra: 'Ångra',
  blivan: 'Bli vän',
  gorKlart: 'Gör klart',
  arVan: (uppdrag, fler) => `Din vän. Ångrar ”${uppdrag}”${fler.length > 2 ? ` och ${fler.length} uppdrag till` : fler.length ? ` och ${fler.join(' och ')}` : ''}.`,
  inteVan: uppdrag => `Inte din vän än. Hör till ”${uppdrag}”.`,
  angrarAven: namn => `Ångrar även ${namn.join(', ').toLowerCase()}.`,
  klart: 'Klart.',
  valt: 'Valt uppdrag',
  dykerUppEfter: namn => `Dyker upp efter ${namn.toLowerCase()}.`,
  hoppaTill: ['Hoppa till', 'Flyttar dig och Tuss dit, och ställer uppdragen rätt.'],
  hopp: { dammen: 'Dammen', backen: 'Bäcken', brynet: 'Skogsbrynet', sparen: 'Blå spåren', ringen: 'Svampringen', hjorten: 'Blå hjorten', svarta: 'Svarta skogen', ljuset: 'Gula ljuset', tjarnen: 'Tjärnen', alvasljus: 'Alvas ljus', stjarnkallan: 'Stjärnkällan' },
  sankGlimmern: n => `Sänk glimmern till ${n}`,
  tom: 'Töm ryggsäck och kista',
  tomt: 'Tömt. Sakerna finns i skogen igen',
  borjaOm: 'Börja om från början',
  saker: 'Säker? Allt raderas. Tryck igen',
};
