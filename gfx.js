// Utseendet: material, texturer och alla modeller (byggda i kod, inga filer).
import * as THREE from 'three';
import * as W from './world.js';
const { rnd, lerp, clamp, smooth, SIZE, HALF, N, SEG, CELL } = W;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Texturer ----------
function noiseTex() { // r: mjuka moln, g: penseldrag, b: fläckar
  const n = 256, d = new Uint8Array(n * n * 4), P = 8;
  const tile = (x, y, f) => { const p = P * f, i = Math.floor(x * p), j = Math.floor(y * p), a = x * p - i, b = y * p - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (s, t) => W.noise(((i + s) % p) + f * 31, ((j + t) % p) + f * 17); return lerp(lerp(q(0, 0), q(1, 0), u), lerp(q(0, 1), q(1, 1), u), v); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, k = (j * n + i) * 4;
    d[k] = 255 * clamp(tile(x, y, 1) * .6 + tile(x, y, 2) * .3 + tile(x, y, 4) * .1);
    d[k + 1] = 255 * clamp(tile(x, y, 2) * .3 + tile(x, y, 6) * .3 + tile(x, y, 16) * .4);
    d[k + 2] = 255 * smooth(.62, .78, tile(x, y, 5) * .6 + tile(x, y, 16) * .4);
    d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function cvs(w, h, fn, skarpa = 4) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = skarpa; return t; }
const col = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
const T = {
  fir: () => cvs(256, 256, (g, w, h) => { // gren med barr: rot i vänsterkant
    g.lineCap = 'round';
    const twig = (x, y, a, L, dep) => {
      const n = Math.ceil(L / 3); let px = x, py = y;
      for (let i = 0; i < n; i++) {
        const t = i / n, nx = px + Math.cos(a) * 3, ny = py + Math.sin(a) * 3;
        g.strokeStyle = col(28, 25, 16); g.lineWidth = lerp(dep ? 2.5 : 5, 1, t); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        for (const s of [-1, 1]) { const q = a + s * (.7 + rnd() * .4), l = (dep ? 13 : 9) * (1.15 - t * .55) * (.7 + rnd() * .5); g.strokeStyle = col(72 + rnd() * 48, 17 + rnd() * 14, 15 + t * 13 + rnd() * 14); g.lineWidth = 2.6; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(q) * l, ny + Math.sin(q) * l); g.stroke(); }
        px = nx; py = ny; a += (rnd() - .5) * .06;
        if (!dep && i > 2 && i % 5 === 0) { const l = (1 - t) * 95 + 18; twig(px, py, a - .85 - rnd() * .2, l, 1); twig(px, py, a + .85 + rnd() * .2, l, 1); }
      }
    };
    twig(3, h / 2, 0, w - 16, 0);
  }),
  leaf: (h0, h1, l0) => cvs(256, 256, (g, w, h) => {
    for (let i = 0; i < 480; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 104 * (.75 + .25 * Math.sin(a * 5)), x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, s = 5 + rnd() * 6;
      g.save(); g.translate(x, y); g.rotate(rnd() * 6.283); g.fillStyle = col(lerp(h0, h1, rnd()), 22 + rnd() * 18, l0 + i / 480 * 14 + rnd() * 9); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .75, s, 0); g.quadraticCurveTo(0, s * .75, -s, 0); g.fill(); g.restore();
    }
  }),
  fern: () => cvs(128, 256, (g, w, h) => { // ett ormbunksblad, rot längst ner
    for (let i = 0; i < 26; i++) { const t = i / 26, y = h - 8 - t * (h - 20), l = 56 * Math.sin(Math.PI * Math.min(1, t * .8 + .22)) * (1 - t * .55); for (const s of [-1, 1]) { g.fillStyle = col(74 + rnd() * 22, 42, 20 + t * 16 + rnd() * 9); g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * l * .6, y - 14, w / 2 + s * l, y - 12); g.quadraticCurveTo(w / 2 + s * l * .5, y + 5, w / 2, y + 5); g.fill(); } }
  }),
  flower: () => cvs(128, 128, (g, w, h) => {
    for (let k = 0; k < 5; k++) { const x = 20 + k * 22 + rnd() * 8, y = 18 + rnd() * 36; g.strokeStyle = col(75, 25, 30); g.lineWidth = 2; g.beginPath(); g.moveTo(64 + (k - 2) * 5, h); g.quadraticCurveTo(x, 90, x, y); g.stroke(); for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 12; g.fillStyle = col(50, 30, 78 + rnd() * 18); g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * .55, 2.6, 0, 7); g.fill(); } }
  }),
  reed: () => cvs(128, 256, (g, w, h) => {
    for (let k = 0; k < 17; k++) { const x = 34 + rnd() * 60, tx = x + (rnd() - .5) * 70, ty = 12 + rnd() * 90; g.strokeStyle = col(48 + rnd() * 25, 30, 32 + rnd() * 24); g.lineWidth = 3 + rnd() * 3; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, 130, tx, ty); g.stroke(); if (k % 4 === 0) { g.strokeStyle = col(24, 45, 24); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + (x - tx) * .12, ty + 26); g.stroke(); g.lineCap = 'butt'; } }
  }),
  note: two => cvs(96, 96, g => { // ♪ och ♫, ljusa med mörk kant så att de syns i dagsljus
    const draw = () => { const head = (x, y) => { g.save(); g.translate(x, y); g.rotate(-.4); g.beginPath(); g.ellipse(0, 0, 11, 8, 0, 0, 7); g.stroke(); g.fill(); g.restore(); }, line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
      if (two) { head(26, 72); head(64, 64); line(35, 70, 35, 28, 73, 20, 73, 62); line(35, 38, 73, 30); } else { head(38, 72); line(47, 70, 47, 20); g.beginPath(); g.moveTo(47, 20); g.bezierCurveTo(50, 36, 70, 36, 64, 56); g.stroke(); } };
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#3a2412'; g.lineWidth = 14; draw(); g.strokeStyle = g.fillStyle = '#ffe9a8'; g.lineWidth = 6; draw(); }),
  zz: () => cvs(64, 64, g => { g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#22303a', 15], ['#f4ecd6', 8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(16, 16); g.lineTo(48, 14); g.lineTo(15, 49); g.lineTo(50, 48); g.stroke(); } }),
  glow: () => cvs(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
  rune: () => cvs(512, 512, (g) => {
    g.translate(256, 256); g.strokeStyle = '#fff'; g.lineCap = 'round'; const C = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    C(246, 5); C(188, 3); C(92, 3); g.lineWidth = 3; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 2.0944 + k * 1.0472; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 186, Math.sin(a) * 186); } g.stroke(); }
    g.lineWidth = 6; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.translate(0, -217); g.beginPath(); g.moveTo(0, -19); g.lineTo(0, 19); for (let k = 0; k < 2; k++) { const y = -16 + rnd() * 20, s = rnd() < .5 ? -1 : 1; g.moveTo(0, y); g.lineTo(13 * s, y + 9); if (rnd() < .5) g.lineTo(0, y + 18); } g.stroke(); g.restore(); }
  }),
  flame: () => cvs(64, 128, (g) => { for (let i = 0; i < 26; i++) { const t = i / 26, y = 112 - t * 96, r = 26 * Math.sin(Math.PI * Math.min(1, .35 + t * .65)) + 2, q = g.createRadialGradient(32, y, 0, 32, y, r); q.addColorStop(0, `rgba(255,${230 - t * 120},${150 - t * 130},.34)`); q.addColorStop(1, 'rgba(255,70,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 128); } }),
};
W.setSeed(5);
export const tex = { noise: noiseTex(), fir: T.fir(), birch: T.leaf(52, 78, 27), oak: T.leaf(66, 96, 18), fern: T.fern(), flower: T.flower(), reed: T.reed(), glow: T.glow(), zz: T.zz(), notes: [T.note(false), T.note(true)], rune: T.rune(), flame: T.flame() };

// ---------- Delade uniforms + materialpåbyggnad ----------
export const U = { uT: { value: 0 }, uNoise: { value: tex.noise }, uPV: { value: V(0, 0, -20) }, uKV: { value: new THREE.Vector4(0, 0, -20, 0) }, uDap: { value: 1 }, uRim: { value: new THREE.Color(.5, .6, .7) }, uPl: { value: V(0, 0, 0) }, uCen: { value: new THREE.Vector2() }, uBl: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) } }; // uBl: mjuka skuggor under figurerna, xyz och radie
const NOFLIP = 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;';
// mysljus: ljuset kryper runt formen och blir varmt i skuggkanten, som genom öron och kinder
const MYS = () => THREE.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float nl_=dot(geometryNormal,directLight.direction); float dotNL=saturate((nl_+.22)/1.22);').replace('dotNL * directLight.color', 'dotNL*mix(vec3(1.,.7,.52),vec3(1.),smoothstep(-.12,.5,nl_))*directLight.color');
const BLOB = p => `{ float k=1.; for(int i=0;i<6;i++){ vec4 b=uBl[i]; k*=1.-.46*smoothstep(1.,.1,length(${p}-b.xyz)/max(b.w,.001)); } diffuseColor.rgb*=k; }`;
export function mat(o = {}, f = {}) { // f: fade, rim, sway, ground, noflip, mys, fab (tygsort per punkt), pals (pälslager)
  const m = new THREE.MeshLambertMaterial(o); m.f = f;
  m.customProgramCacheKey = () => JSON.stringify(f);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uT;' + (f.fab ? 'attribute float fab; varying float vFab; varying vec2 vU; varying vec3 vB;' : '') + (f.pals ? 'attribute float aS,fur; varying float vS; varying vec3 vB,vBN;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (f.sway ? `
        float ph=0.; 
        #ifdef USE_INSTANCING
        ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;
        #endif
        transformed.xz += vec2(sin(uT*1.1+ph+position.y*.5),cos(uT*.9+ph+position.x))*${f.sway.toFixed(3)}*position.y;` : '') + (f.fab ? 'vFab=fab; vU=uv; vB=position;' : '') + (f.pals ? 'vB=position; vBN=normal; vS=aS; vec3 dr_=vec3(0.,-.55,-.6); dr_-=normal*dot(dr_,normal); transformed+=(normal*aS*(1.-.22*aS)+dr_*aS*aS*.75)*fur;' : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp_=instanceMatrix*wp_;
        #endif
        vWP=(modelMatrix*wp_).xyz;`);
    let fs = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uNoise; uniform float uT,uDap; uniform vec3 uPV,uRim; uniform vec4 uKV;' + (f.ground || f.grass ? 'uniform vec4 uBl[6];' : '') + (f.fab ? 'varying float vFab; varying vec2 vU; varying vec3 vB;' : '') + (f.pals ? 'varying float vS; varying vec3 vB,vBN;' : ''));
    if (f.fade) { // träd framför pojken blir genomskinliga. Med kantutjämning blir övergången mjuk i stället för prickig
      const ign = 'fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))', ut = f.a2c ? `fa_=min(fa_,clamp(a+(${ign}-.5)*.24*step(a,.98),0.,1.));` : `if(a<.98 && ${ign}>a+.06) discard;`;
      fs = fs.replace('#include <clipping_planes_fragment>', `float fa_=1.; ${f.fade < 2 ? '' : `if(uKV.w>.02){ float z=vViewPosition.z, pz=-uKV.z; if(z<pz-.12){ float a=mix(1.,smoothstep(.75,1.7,length((-vViewPosition.xy/z-uKV.xy/pz)*pz)),uKV.w); ${ut} } }`}{ float z=vViewPosition.z, pz=-uPV.z; if(z<pz-1.2){ vec2 q=(-vViewPosition.xy/z-uPV.xy/pz)*pz; q.y-=.5; float a=smoothstep(${f.fade.toFixed(1)},${(f.fade*1.45+.4).toFixed(1)},length(q*vec2(.9,1.))); if(uDap>.5){ ${ut} } } }`);
      if (f.a2c) fs = fs.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.a*=fa_; if(diffuseColor.a<.03) discard;');
    }
    if (f.oga) fs = fs.replace('#include <opaque_fragment>', 'outgoingLight=max(outgoingLight,diffuseColor.rgb*(.16+.5*step(.95,diffuseColor.g)));\n#include <opaque_fragment>');
    if (f.mys) fs = fs.replace('#include <lights_lambert_pars_fragment>', MYS());
    if (f.fab) fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 w=fwidth(vU*vec2(1.)); float d=max(length(fwidth(vB)),1e-5);
        if((vFab>.5&&vFab<1.5)||vFab>3.5){ bool ri=vFab>3.5; float u=ri?vU.y*9.:vU.x*8., v=ri?vU.x*46.:vU.y*(vFab-.5)*100.; float c=abs(fract(u)-.5), e=fract(v+c*1.15); float h=(1.-abs(e*2.-1.))*smoothstep(.5,.38,c)*(.55+.45*smoothstep(.0,.14,c)); diffuseColor.rgb*=mix(1.,.66+.7*h,smoothstep(.75,.25,max(fwidth(u),fwidth(v)))); }
        else if(vFab>1.5&&vFab<2.5){ float k=sin(vB.x*640.)*sin(vB.y*640.+vB.z*300.); diffuseColor.rgb*=1.+.10*k*smoothstep(.006,.002,d)+.10*(texture2D(uNoise,vB.xy*2.6+vB.z).g-.5); }
        else if(vFab>2.5&&vFab<3.5){ float k=texture2D(uNoise,vec2(vU.y*1.3+vB.x*3.,vU.x*.12)).g-.5; diffuseColor.rgb*=1.+.55*k; } }`);
    if (f.pals) fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 g=vB*${f.pals.toFixed(1)}, id=floor(g), fr=fract(g)-.5, n=normalize(vBN); float px=length(fwidth(g)); fr-=n*dot(fr,n);
        float h=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), rad=.68*(1.-vS/(.42+.58*h)), a=smoothstep(0.,.17,rad-length(fr));
        a=mix(a,pow(1.-vS,1.2)*.74,smoothstep(.45,1.2,px)); if(a<.05) discard; diffuseColor.a=a; diffuseColor.rgb*=mix(.86,1.12,vS)*(.9+.24*texture2D(uNoise,vB.xy*3.1+vB.zx*2.3).g)*(1.+(h-.5)*.22*vS); }`);
    if (f.noflip) fs = fs.replace('#include <normal_fragment_begin>', NOFLIP);
    if (f.ground) fs = fs.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 n1=texture2D(uNoise,vWP.xz*.31).rgb, n2=texture2D(uNoise,vWP.zx*.093+.3).rgb, n3=texture2D(uNoise,vWP.xz*.9).rgb;
        diffuseColor.rgb*=.42+.62*n1.g+.5*n2.g+.18*n3.g; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.2,.95)+.012,n1.b*.55); }\n` + BLOB('vWP'));
    if (f.rock) fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
        { float n=texture2D(uNoise,vWP.xz*.35+vWP.y*.27).g*.6+texture2D(uNoise,vWP.zy*.7+vWP.x*.2).g*.5; diffuseColor.rgb*=.45+n; }`);
    fs = fs.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float c=texture2D(uNoise,vWP.xz*.011+uT*.0022).r*.55+texture2D(uNoise,vWP.zx*.041-uT*.003).r*.45;
        reflectedLight.directDiffuse*=mix(1.,${f.mys ? '.62+.62' : '.45+.9'}*smoothstep(.38,.56,c),uDap); ${f.mys ? 'reflectedLight.indirectDiffuse*=vec3(1.2,1.08,1.);' : ''} }`);
    if (f.rim) fs = fs.replace('#include <opaque_fragment>', `{ float r=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6); outgoingLight+=uRim*r*(.25+diffuseColor.rgb)*${(.9 * f.rim).toFixed(2)};
        ${f.mys ? `
        #if NUM_DIR_LIGHTS > 0
        { vec3 v_=normalize(vViewPosition); float e=1.-clamp(dot(normal,v_),0.,1.); outgoingLight+=directionalLights[0].color*(.06+diffuseColor.rgb)*e*e*e*(.35+.65*clamp(.5-.5*dot(v_,directionalLights[0].direction),0.,1.))*.16; }
        #endif
` : ''} }
        #include <opaque_fragment>`);
    if (f.bla) { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vOP;\nvoid main() {\nvOP=position;'); // hjorten som ätit av svampen: blå, genomskinlig och ljusast i kanterna. bla 0-1, syn 0-1 (0 syns inte alls)
      Object.assign(s.uniforms, BLA); fs = fs.replace('#include <common>', '#include <common>\nuniform float uBla,uSyn;varying vec3 vOP;').replace('#include <opaque_fragment>', `{ float e=1.-abs(dot(normalize(normal),normalize(vViewPosition))), s_=smoothstep(.45,.7,texture2D(uNoise,vWP.xy*.42+vec2(uT*.03,-uT*.06)).g);
        vec3 b_=mix(vec3(.0,.07,.42),vec3(.07,.42,1.15),pow(e,1.4))+vec3(.02,.13,.3)*s_; ${f.krona ? 'b_=mix(b_,vec3(.3,.78,1.25),.62);' : ''} vec3 g_=vOP*24., c_=floor(g_); float h_=fract(sin(dot(c_,vec3(12.9898,78.233,37.719)))*43758.5), p_=step(.9,h_)*smoothstep(.4,.06,length(fract(g_)-.5))*(.35+.65*sin(uT*1.7+h_*90.)*sin(uT*1.7+h_*90.)); ${f.krona ? 'p_=0.;' : ''} b_+=vec3(.55,.85,1.1)*p_; outgoingLight=mix(outgoingLight,b_,uBla); diffuseColor.a*=${f.pals ? '(1.-uBla)' : `mix(1.,clamp(${f.krona ? '.85' : '.36'}+.2*s_+.8*pow(e,1.3)+p_,0.,1.),uBla)`}*uSyn; }
        #include <opaque_fragment>`);
    }
    s.fragmentShader = fs;
  };
  return m;
}
export const M = {
  solid: mat({ vertexColors: true }, { fade: 1.4, noflip: 1 }), trunk: mat({ vertexColors: true }, { fade: 1.4, rock: 1 }), rock: mat({ vertexColors: true }, { rock: 1 }), prop: mat({ vertexColors: true, side: THREE.DoubleSide }, {}), hero: mat({ vertexColors: true }, { rim: .8, mys: 1 }), tyg: mat({ vertexColors: true }, { rim: .7, mys: 1, fab: 1 }), hud: mat({ vertexColors: true }, { rim: .25, mys: 1, fab: 1 }), oga: mat({ vertexColors: true }, { rim: .2, mys: 1, oga: 1 }), fur: mat({ vertexColors: true }, { rim: .5, mys: 1 }), pals: mat({ vertexColors: true, transparent: true }, { rim: .55, mys: 1, pals: 150 }),
};
for (const [k, sw] of [['fir', .008], ['birch', .012], ['oak', .009]]) M[k] = mat({ map: tex[k], alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }, { fade: 3.6, sway: sw, noflip: 1 });
for (const [k, sw] of [['fern', .06], ['flower', .12], ['reed', .05]]) M[k] = mat({ map: tex[k], alphaTest: .4, side: THREE.DoubleSide }, { sway: sw, noflip: 1 });
M.bush = mat({ map: tex.oak, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }, { sway: .02, noflip: 1 }); M.lov = mat({ map: tex.oak, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }, { fade: 2.4, sway: .02, noflip: 1 }); // lov: som bush, men genomskinligt framför pojken

// mjuka kanter på löv och genomskinliga träd, när skärmen klarar det (anropas innan något ritas)
export const kant = on => { if (on) for (const k in M) { const m = M[k]; if (m.alphaTest || m.f.fade) { m.alphaToCoverage = true; m.f.a2c = 1; } } };
// ---------- Geometriverktyg ----------
const C = new THREE.Color(), C2 = new THREE.Color(), pick = l => l[rnd() * l.length | 0];
const TRA = [0x4a3322, 0x8a6442], BARK = [0x3c2a1c, 0x7a5a3c], VED = [0xa87c4c, 0xecca94], JARN = [0x22242a, 0x565c66]; // färger som går igen: [nederst, överst]
// en yta av punkter. o: { normal: [lista, tal per punkt], ... }, I: hur punkterna sitter ihop till trianglar
const yta = (P, o, I) => { const g = new THREE.BufferGeometry(); for (const [k, [l, n]] of Object.entries({ position: [P, 3], ...o })) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); if (I) g.setIndex(I); return g; };
// slår ihop delar: [geometri, färg nederst, färg överst?, matris-funktion]
export function build(parts) {
  const P = [], Nn = [], K = [], Uv = [], Fa = []; let fa = 0; for (const [g0, a, b, f, , ty] of parts) {
    const o = new THREE.Object3D(); f && f(o); o.updateMatrix(); const g = (g0.index ? g0.toNonIndexed() : g0.clone()); g.computeBoundingBox(); const { min, max } = g.boundingBox, src = g.attributes.position.array.slice(); g.applyMatrix4(o.matrix);
    if (o.scale.x * o.scale.y * o.scale.z < 0) for (const q of Object.values(g.attributes)) { const s = q.itemSize, r = q.array; for (let i = 0; i < r.length; i += s * 3) for (let k = 0; k < s; k++) { const t = r[i + s + k]; r[i + s + k] = r[i + 2 * s + k]; r[i + 2 * s + k] = t; } }
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv?.array; const vc = a === null && g.attributes.color.array; C.set(a ?? 0); C2.set(b ?? a ?? 0);
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); Nn.push(n[i], n[i + 1], n[i + 2]); const t = clamp((src[i + 1] - min.y) / (max.y - min.y || 1)); vc ? K.push(vc[i], vc[i + 1], vc[i + 2]) : K.push(lerp(C.r, C2.r, t), lerp(C.g, C2.g, t), lerp(C.b, C2.b, t)); Uv.push(u ? u[i / 3 * 2] : 0, u ? u[i / 3 * 2 + 1] : 0); Fa.push(ty || 0); } fa ||= ty;
  }
  return yta(P, { normal: [Nn, 3], color: [K, 3], uv: [Uv, 2], ...(fa && { fab: [Fa, 1] }) });
}
// pälslager: samma yta ritad flera gånger, lite längre ut varje gång. len(p) ger hårlängden
export const lager = []; let LN = 8; export const antalLager = n => { LN = n; for (const g of lager) skikt(g); };
const skikt = g => { const a = g.attributes.aS; for (let i = 0; i < a.count; i++) a.setX(i, Math.min(1, (i + 1) / LN)); a.needsUpdate = true; g.instanceCount = LN; };
function palsGeo(parts, len) {
  const P = [], Nn = [], K = [], Fu = [], I = [], v = V(0, 0, 0), nm = new THREE.Matrix3(); for (const [g0, a, b, f] of parts) {
    const o = new THREE.Object3D(); f && f(o); o.updateMatrix(); nm.getNormalMatrix(o.matrix); const p = g0.attributes.position, n = g0.attributes.normal, c = a === null && g0.attributes.color, k0 = P.length / 3; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } C.set(a ?? 0); C2.set(b ?? a ?? 0);
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / (y1 - y0 || 1); v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); Fu.push(len(v)); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Nn.push(v.x, v.y, v.z); c ? K.push(c.getX(i), c.getY(i), c.getZ(i)) : K.push(lerp(C.r, C2.r, t), lerp(C.g, C2.g, t), lerp(C.b, C2.b, t)); }
    // glesare nät än ytan under, och inga lager på tofsarnas insida
    const w = g0.parameters.widthSegments, h = g0.parameters.heightSegments, ix = []; if (w >= 20 && !(w % 2 || h % 2)) for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const a = y * (w + 1) + x, d = a + 2 * (w + 1); if (y) ix.push(a + 2, a, d + 2); if (y < h - 2) ix.push(a, d, d + 2); } else ix.push(...g0.index.array);
    const at3 = (l, i) => V(l[i * 3], l[i * 3 + 1], l[i * 3 + 2]); for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] + k0, ix[i + 1] + k0, ix[i + 2] + k0], A = at3(P, a); if (at3(P, b).sub(A).cross(at3(P, c).sub(A)).dot(at3(Nn, a).add(at3(Nn, b)).add(at3(Nn, c))) > 0) I.push(a, b, c); }
  }
  const g = new THREE.InstancedBufferGeometry(), F = (k, l, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); F('position', P, 3); F('normal', Nn, 3); F('color', K, 3); F('fur', Fu, 1); g.setIndex(I); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(8), 1)); skikt(g); lager.push(g); return g;
}
const S = (a = 14, b = 10) => new THREE.SphereGeometry(1, a, b), Cy = (r1, r2, h, n = 8, hs = 1) => new THREE.CylinderGeometry(r1, r2, h, n, hs), B = (x, y, z) => new THREE.BoxGeometry(x, y, z), Co = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => o => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); };
// lägger det som är byggt längs y så att det går från p till q
const mellan = (p, q) => o => { o.position.copy(p).lerp(q, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); };
// stjärna med fem uddar, R ut till spetsarna och r in till vecken
const stjarna = (R, r, o) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * .6283 + 1.5708, d = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } return new THREE.ExtrudeGeometry(s, { bevelEnabled: false, ...o }); };
export const mesh = (g, m = M.hero) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
function warp(g, amt, f) { const p = g.attributes.position, s = rnd() * 50; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (W.fbm(x * f + s, y * f + z * f * 1.7 + s, 3) - .5) * amt; p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; }
function cards(list, nrm) { // list: {p, x, y, c, c2, bend}
  const P = [], Nn = [], K = [], Uv = [], I = []; for (const q of list) {
    const b = P.length / 3, n = q.seg || 1; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const t = i / n, v = q.p.clone().addScaledVector(q.x, t).addScaledVector(q.y, s * .5); v.y -= (q.bend || 0) * t * t; P.push(v.x, v.y, v.z); const m = nrm(v, q); Nn.push(m.x, m.y, m.z); C.set(q.c).lerp(C2.set(q.c2 || q.c), t); K.push(C.r, C.g, C.b); q.up ? Uv.push(.5 + s * .5, t) : Uv.push(t, .5 + s * .5); }
    for (let i = 0; i < n; i++) I.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2);
  }
  return yta(P, { normal: [Nn, 3], color: [K, 3], uv: [Uv, 2] }, I);
}
function trunk(h, r, a, b, flare = .7, marks) {
  const g = Cy(r * .15, r, h, 9, 12); g.translate(0, h / 2 - .15, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.exp(-Math.max(0, y) * 2.4) * flare * (1 + .8 * Math.sin(t * 4 + 1)) + Math.sin(t * 3 + y * 2) * .05; p.setX(i, p.getX(i) * k + Math.sin(y * .5) * .06); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
  const parts = [[g, a, b]];
  if (marks) for (let i = 0; i < 26; i++) { const y = .3 + rnd() * h * .65, t = rnd() * 6.28, R = r * (1 - y / h * .85) * 1.0 + .012; parts.push([S(6, 4), 0x2c2824, 0x3a332c, at(Math.cos(t) * R + Math.sin(y * .5) * .06, y, Math.sin(t) * R, .035, .03 + rnd() * .03, .1, 0, -t, 0)]); }
  return parts;
}
export const geo = {};
{
  W.setSeed(11);
  // gran
  const tp = trunk(11.5, .36, 0x3c3128, 0x4d3c2d, .75), cs = [];
  for (let i = 0; i < 16; i++) { const y = 1.1 + rnd() * 2.6, a = rnd() * 6.28, l = .5 + rnd() * .8; tp.push([Cy(.01, .035, l, 4), 0x4a3c30, 0x5b4b3c, o => { o.position.set(Math.cos(a) * (l / 2 + .2), y, Math.sin(a) * (l / 2 + .2)); o.rotation.set(0, -a, -1.4 - rnd() * .5); }]); }
  for (let y = 2.9; y < 11.4; y += .5) { const t = (y - 2.9) / 8.5, n = Math.round(lerp(6, 4, t)), L = lerp(3.1, .55, t ** .85); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + y * 2.4 + rnd() * .5, l = L * (.8 + rnd() * .35), d = V(Math.cos(a), lerp(-.12, .5, t), Math.sin(a)); cs.push({ p: V(0, y, 0), x: d.multiplyScalar(l), y: V(-Math.sin(a), (rnd() - .5) * .5, Math.cos(a)).multiplyScalar(l * .92), bend: l * .26, seg: 2, c: 0x6d7468, c2: t > .6 ? 0xffffe0 : 0xeaf2dc }); } }
  geo.firT = build(tp); geo.firL = cards(cs, v => V(v.x, 1.7, v.z).normalize());
  // lövträd
  const crown = (n, cy, rx, ry, s, cl) => { const l = []; for (let i = 0; i < n; i++) { const a = i * 2.4, u = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - u * u), r = .55 + rnd() * .45, c = V(Math.cos(a) * q * rx * r, cy + u * ry * r, Math.sin(a) * q * rx * r), e = new THREE.Euler(rnd() * 3, rnd() * 6, rnd() * 3), x = V(1, 0, 0).applyEuler(e), y = V(0, 1, 0).applyEuler(e), k = s * (.8 + rnd() * .5); C.set(cl).multiplyScalar(lerp(.55, 1.15, (u + 1) / 2)); l.push({ p: c.addScaledVector(x, -k / 2), x: x.multiplyScalar(k), y: y.multiplyScalar(k), c: C.getHex(), cen: cy }); } return cards(l, (v, q) => V(v.x, (v.y - q.cen) * 1.2 + 1.3, v.z).normalize()); };
  const limbs = (n, y0, h, L, a, b) => Array.from({ length: n }, (_, i) => [Cy(.02, .07, L, 5), a, b, o => { const t = i * 2.4; o.position.set(Math.cos(t) * L * .38, y0 + i / n * h, Math.sin(t) * L * .38); o.rotation.set(0, -t, -.85); }]);
  geo.birchT = build([...trunk(7.6, .2, 0x8d877c, 0xc9c3b4, .55, 1), ...limbs(6, 3, 2.4, 1.7, 0xa8a294, 0x5a5048)]); geo.birchL = crown(46, 5.7, 2.1, 2.7, 1.75, 0xf4f0cc);
  geo.oakT = build([...trunk(5.6, .34, 0x40352b, 0x57493a, .8), ...limbs(7, 2, 1.8, 2, 0x4a3d31, 0x57493a)]); geo.oakL = crown(50, 4.6, 2.7, 2.1, 2, 0xf0f4d8);
  geo.bush = crown(15, .45, .8, .5, 1.15, 0xeef0c8);
  const rg = warp(new THREE.IcosahedronGeometry(1, 3), .95, 1.5), rp = rg.attributes.position, rn = rg.attributes.normal, rc = []; for (let i = 0; i < rp.count; i++) { rp.setY(i, rp.getY(i) * .74 + .2); } rg.computeVertexNormals(); for (let i = 0; i < rp.count; i++) { const m = smooth(.62, .92, rn.getY(i) + (W.noise(rp.getX(i) * 4 + 9, rp.getZ(i) * 4 + 9) - .5) * .5), y = clamp(rp.getY(i) + .2); C.set(0x4d4a46).lerp(C2.set(0x99938a), y).lerp(C2.set(0x66703a), m * .8); rc.push(C.r, C.g, C.b); } rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); geo.rock = rg;
  geo.pebble = build([[warp(new THREE.IcosahedronGeometry(1, 1), .6, 1.4), 0x55514c, 0x8f8a82, at(0, .2, 0, 1, .65, 1)]]);
  const fr = []; for (let i = 0; i < 9; i++) { const a = i * .698 + rnd() * .3, l = .75 + rnd() * .3; fr.push({ p: V(0, .02, 0), x: V(Math.cos(a) * l, .72, Math.sin(a) * l), y: V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(.42), bend: .5, seg: 3, up: 1, c: 0xffffff }); } geo.fern = cards(fr, () => V(0, 1, 0));
  const cross = (w, h, n) => { const l = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI; l.push({ p: V(0, 0, 0), x: V(0, h, 0), y: V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(w), up: 1, c: 0xffffff }); } return cards(l, () => V(0, 1, 0)); };
  geo.flower = cross(.75, .8, 2); geo.reed = cross(1.1, 1.7, 3);
  geo.post = build([[Cy(.09, .12, 1.25, 8), 0x4a3828, 0x7a6248, at(0, .5, 0, 1, 1, 1, .05, 0, .04)], [Cy(.085, .09, .03, 8), 0xb59a72, 0xc9ae86, at(0, 1.13, .03, 1, 1, 1, .05, 0, .04)], [new THREE.TorusGeometry(.115, .025, 5, 10), 0x9a8a68, 0xb8a780, at(0, .88, .02, 1, 1, 1, 1.57, 0, 0)], [new THREE.TorusGeometry(.115, .025, 5, 10), 0x9a8a68, 0xb8a780, at(0, .83, .02, 1, 1, 1, 1.5, 0, 0)]]);
  geo.menhir = build([[warp(new THREE.IcosahedronGeometry(1, 3), .8, 1.3), 0x47453f, 0x9a958a, at(0, 1, 0, .56, 1.65, .36)]]);
  const lg = new THREE.CircleGeometry(1, 14, .25, 5.9); lg.rotateX(-Math.PI / 2); geo.lily = build([[lg, 0x4e6b3a, 0x4e6b3a]]);
}
export const instance = (g, m, list, o = {}) => { // delas i rutor så att kameran kan sålla
  const R = new Map(), grp = new THREE.Group(); for (const t of list) { const k = Math.floor((t.x + HALF) / 37) * 10 + Math.floor((t.z + HALF) / 37); (R.get(k) || R.set(k, []).get(k)).push(t); }
  const d = new THREE.Object3D(); for (const l of R.values()) { const q = new THREE.InstancedMesh(g, m, l.length); l.forEach((t, i) => { d.position.set(t.x, t.y - (o.sink || 0) * t.s, t.z); d.rotation.set((o.tilt || 0) * (t.c - .5), t.a, (o.tilt || 0) * (.5 - t.c)); d.scale.set(t.s, t.s * (o.vy ? lerp(1 - o.vy, 1 + o.vy, t.c) : 1), t.s); d.updateMatrix(); q.setMatrixAt(i, d.matrix); if (o.tint) q.setColorAt(i, C.setHSL(lerp(o.tint[0], o.tint[1], t.c), o.tint[2], lerp(.72, .95, (t.a * 7) % 1))); }); q.computeBoundingSphere(); q.castShadow = !o.ns; q.receiveShadow = true; grp.add(q); } return grp;
};
// Det som växer och ligger på marken utanför gläntan. plantor ger en lista för varje sort, och en funktion som sätter en av dem vid [u, v]
export const plantor = (...sorter) => { const L = {}; for (const k of sorter) L[k] = []; return [L, (k, u, v, s) => L[k].push({ x: u, y: W.botten(u, v), z: v, a: rnd() * 6.28, s, c: rnd() })]; };
// ritar alla listor i L. gran och buske: färgen [från, till, mättnad], lut: hur mycket stenarna lutar, skugga: om småstenarna kastar skugga
export function vaxter(g, L, { gran = [.11, .24, .25], buske = [.13, .26, .4], lut = .5, skugga } = {}) {
  const ny = (k, ge, m, o) => L[k] && g.add(instance(ge, m, L[k], o));
  for (const k of ['fir', 'birch', 'oak']) { ny(k, geo[k + 'T'], M.trunk, { vy: .15 }); ny(k, geo[k + 'L'], M[k], { vy: .15, tint: k === 'birch' ? [.09, .2, .55] : gran }); }
  ny('rock', geo.rock, M.rock, { sink: .12, tilt: lut }); ny('pebble', geo.pebble, M.rock, { ns: !skugga }); ny('bush', geo.bush, M.bush, { tint: buske }); for (const k of ['fern', 'flower', 'reed']) ny(k, geo[k], M[k], { ns: 1 });
}
export function nature() {
  const g = new THREE.Group(), p = W.props; vaxter(g, p, { lut: .7, skugga: 1 });
  g.add(instance(geo.post, M.rock, p.post, { tilt: .2 }), instance(geo.menhir, M.trunk, p.menhir, { tilt: .2 }), instance(geo.lily, M.prop, p.lily, { ns: 1 }));
  return g;
}

// ---------- Mark + gräs ----------
const MAPN = 512; export const mapCanvas = document.createElement('canvas');
let colorTex, hTex;
export function ground() {
  const d = new Uint8Array(MAPN * MAPN * 4), pal = { moss: 0x3b4128, green: 0x565d36, straw: 0x988a5c, dirt: 0x8b7760, soil: 0x40372a, rock: 0x67635b, mud: 0x5e523d, bed: 0x4c5344 }; for (const k in pal) pal[k] = [pal[k] >> 16, pal[k] >> 8 & 255, pal[k] & 255];
  const dens = new Float32Array(N * N), mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  for (let j = 0; j < MAPN; j++) for (let i = 0; i < MAPN; i++) {
    const x = (i + .5) / MAPN * SIZE - HALF, z = (j + .5) / MAPN * SIZE - HALF, f = W.forest(x, z), m = W.meadow(x, z), n = W.noise(x * .7, z * .7), w = W.waterDist(x, z) + n * .8, p = W.pathDist(x, z) + (n - .5) * 1.5, k = (j * MAPN + i) * 4;
    let c = mix(pal.green, pal.moss, f * .75 + n * .2); c = mix(c, pal.soil, f * smooth(.5, .75, W.fbm(x * .2, z * .2, 2)) * .8); c = mix(c, pal.straw, m * .8);
    c = mix(c, pal.rock, smooth(.75, 1.15, W.slopeAt(x, z) + n * .15)); c = mix(c, pal.mud, smooth(1.6, .4, w)); c = mix(c, pal.bed, smooth(.3, -1, w)); c = mix(c, pal.dirt, smooth(1.9, .8, p) * smooth(.3, 1.4, w) * .95);
    const cp = Math.min(Math.hypot(x, z) - 2.2, Math.max(Math.abs(x - 5.5) - 2.8, Math.abs(z + 7) - 2.3)) + (n - .5) * 1.6; c = mix(c, pal.dirt, smooth(1, 0, cp) * .9); const st = Math.hypot(x + 62, z + 8); c = mix(c, pal.rock, smooth(5, 3, st + n) * .6);
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255 * clamp(m * .9 + .05);
  }
  colorTex = new THREE.DataTexture(d, MAPN, MAPN); colorTex.colorSpace = THREE.SRGBColorSpace; colorTex.magFilter = THREE.LinearFilter; colorTex.minFilter = THREE.LinearMipmapLinearFilter; colorTex.generateMipmaps = true; colorTex.needsUpdate = true;
  // minikartan
  const base = document.createElement('canvas'); base.width = base.height = MAPN; mapCanvas.width = mapCanvas.height = MAPN * 2; const bx = base.getContext('2d'), g = mapCanvas.getContext('2d'), im = g.createImageData(MAPN, MAPN); for (let j = 0; j < MAPN; j++) for (let i = 0; i < MAPN; i++) { const x = i / MAPN * SIZE - HALF, z = j / MAPN * SIZE - HALF, k = (j * MAPN + i) * 4, wet = W.waterDist(x, z) < 0, sh = clamp(1 + (W.heightAt(x - 1, z - 1) - W.heightAt(x + 1, z + 1)) * .18, .6, 1.4) * .82; const q = wet ? [28, 72, 84] : [d[k] * sh, d[k + 1] * sh, d[k + 2] * sh]; im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255; } bx.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.scale(2, 2); g.drawImage(base, 0, 0);
  for (const [k, c, r] of [['fir', '#28331f', 4], ['oak', '#3a4524', 4], ['birch', '#6d6d34', 3.4], ['rock', '#77736a', 1.6]]) for (const t of W.props[k]) { const x = (t.x + HALF) / SIZE * MAPN, y = (t.z + HALF) / SIZE * MAPN; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(x + 1, y + 1, r * t.s, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r * t.s, 0, 7); g.fill(); }

  const nx = new Float32Array(N * N), nz = new Float32Array(N * N), hd = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF, a = W.H[k - (i ? 1 : 0)] - W.H[k + (i < SEG ? 1 : 0)], b = W.H[k - (j ? N : 0)] - W.H[k + (j < SEG ? N : 0)], l = Math.hypot(a, 2 * CELL, b); nx[k] = a / l; nz[k] = b / l;
    const f = W.forest(x, z), camp = Math.min(Math.hypot(x, z) - 2, Math.max(Math.abs(x - 5.5) - 3, Math.abs(z + 7) - 2.5), Math.hypot(x - 3.6, z - 1.6) - .5);
    let q = clamp(.25 + W.meadow(x, z) * .9 + W.fbm(x * .15 + 9, z * .15, 2) * .5 - f * .6) * smooth(1, 2.6, W.pathDist(x, z)) * smooth(.3, 1.6, W.waterDist(x, z)) * smooth(1.1, .7, W.slopeAt(x, z)) * smooth(0, 1.6, camp) * smooth(4, 7, Math.hypot(x + 62, z + 8)); dens[k] = q;
    hd[k * 4] = hf(W.H[k]); hd[k * 4 + 1] = hf(q); hd[k * 4 + 2] = hf(nx[k]); hd[k * 4 + 3] = hf(nz[k]);
  }
  hTex = new THREE.DataTexture(hd, N, N, THREE.RGBAFormat, THREE.HalfFloatType); hTex.magFilter = hTex.minFilter = THREE.LinearFilter; hTex.needsUpdate = true;
  const grp = new THREE.Group(), m = mat({ map: colorTex }, { ground: 1 }), Q = 40;
  for (let J = 0; J < SEG; J += Q) for (let I = 0; I < SEG; I += Q) {
    const P = [], Nr = [], Uv = [], X = []; for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) { const a = I + i, b = J + j, k = b * N + a; P.push(a * CELL - HALF, W.H[k], b * CELL - HALF); Nr.push(nx[k], Math.sqrt(1 - nx[k] ** 2 - nz[k] ** 2), nz[k]); Uv.push(a / SEG, b / SEG); if (i < Q && j < Q) { const v = j * (Q + 1) + i; X.push(v, v + Q + 1, v + 1, v + 1, v + Q + 1, v + Q + 2); } }
    const q = new THREE.Mesh(yta(P, { normal: [Nr, 3], uv: [Uv, 2] }, X), m); q.receiveShadow = true; grp.add(q);
  }
  return grp;
}
export function grass(count) {
  const Pz = 50, g = new THREE.InstancedBufferGeometry(), P = [], I = []; W.setSeed(3);
  for (let b = 0; b < 6; b++) { const a = rnd() * 6.28, r = rnd() * .2, x = Math.cos(a) * r, z = Math.sin(a) * r, t = rnd() * 6.28, w = .022, lx = (rnd() - .5) * .34, lz = (rnd() - .5) * .34, h = .65 + rnd() * .5, dx = Math.cos(t) * w, dz = Math.sin(t) * w, k = P.length / 3; P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dx * .7 + lx * .35, h * .55, z - dz * .7 + lz * .35, x + dx * .7 + lx * .35, h * .55, z + dz * .7 + lz * .35, x + lx, h, z + lz); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
  const o = new Float32Array(count * 2), r = new Float32Array(count * 4); for (let i = 0; i < count; i++) { o[i * 2] = rnd() * Pz; o[i * 2 + 1] = rnd() * Pz; for (let k = 0; k < 4; k++) r[i * 4 + k] = rnd(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(o, 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = count;
  const m = mat({ side: THREE.DoubleSide }, { noflip: 1, grass: 1 }), prev = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    prev(s); s.uniforms.uH = { value: hTex }; s.uniforms.uC = { value: colorTex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff; attribute vec4 aRnd; uniform sampler2D uH,uC,uNoise; uniform vec2 uCen; uniform vec3 uPl; varying vec3 vG;')
      .replace('#include <beginnormal_vertex>', `
        const float P=${Pz}.; vec2 w=uCen-P*.5+mod(aOff-uCen+P*.5,P); vec2 uvm=(w+${HALF}.)/${SIZE}.; vec4 hd=texture2D(uH,(uvm*${SEG}.+.5)/${N}.); vec4 gc=texture2D(uC,uvm);
        vec3 objectNormal=normalize(vec3(hd.b,.9,hd.a));`)
      .replace('#include <begin_vertex>', `
        float dry=gc.a, keep=step(aRnd.x*.92+.04,hd.g)*(1.-smoothstep(P*.40,P*.5,length(w-uCen))); float sc=keep*(.28+aRnd.y*aRnd.y*.55+dry*.5);
        float ca=cos(aRnd.z*6.283), sa=sin(aRnd.z*6.283); vec3 b=position; b.xz=mat2(ca,sa,-sa,ca)*b.xz; b.y*=sc; b.xz*=min(1.,sc*1.9)*(1.+.35*aRnd.w); float y=position.y;
        float wi=texture2D(uNoise,w*.017-uT*vec2(.035,.02)).r-.42; b.xz+=vec2(1.,.55)*wi*y*y*sc*1.15+vec2(sin(uT*2.3+w.x*2.),cos(uT*2.+w.y*2.))*.025*y;
        vec2 dv=w-uPl.xz; float pd=length(dv); float pu=(1.-smoothstep(.2,.95,pd))*y; b.xz+=dv/max(pd,.05)*pu*.4; b.y*=1.-pu*.55;
        vec3 transformed=vec3(w.x+b.x,hd.r+b.y-.02,w.y+b.z);
        vec3 tip=mix(gc.rgb*1.75+vec3(.012,.018,0.),vec3(.55,.45,.23),dry*(.35+.5*aRnd.w)); vG=mix(gc.rgb*.72,tip,y*y*.85+y*.15);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;' + BLOB('vWP'));
  };
  m.customProgramCacheKey = () => 'grass'; const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; return q;
}

// ---------- Vatten ----------
export const WU = { uT: U.uT, uNoise: U.uNoise, uH: { value: null }, fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(20, 60) }, uSun: { value: V(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uAmb: { value: 1 } };
export const DIS = { uT: U.uT, uNoise: U.uNoise, fogC: WU.fogC, fogR: WU.fogR }; // det allt rinnande och stilla vatten runt staden behöver veta: tiden, bruset och diset
// Stilla vatten runt staden. djup(u, v): meter ner till botten, under noll syns inget vatten. frag: målningen, som får d djup, w plats, vD avstånd till kameran
export function stillaVatten([b, l, nu, nv], [u, v], y, djup, frag, o) {
  const p = new THREE.PlaneGeometry(b, l, nu, nv), P = p.attributes.position, d = []; p.rotateX(-Math.PI / 2); p.translate(u, 0, v); for (let i = 0; i < P.count; i++) d.push(djup(P.getX(i), P.getZ(i))); p.setAttribute('dj', new THREE.Float32BufferAttribute(d, 1));
  const q = new THREE.Mesh(p, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...DIS, ...o }, vertexShader: 'attribute float dj; varying float d,vD; varying vec2 w; void main(){ d=dj; w=position.xz; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying float d,vD; varying vec2 w; uniform sampler2D uNoise; uniform float uT; uniform vec3 fogC; uniform vec2 fogR; ${frag}` }));
  q.position.y = y; return q;
}
export function water() {
  WU.uH.value = hTex; const mk = st => new THREE.ShaderMaterial({ uniforms: WU, transparent: true, depthWrite: false, defines: st ? { ST: 1 } : {}, vertexShader: `varying vec3 w; varying vec2 vU; varying float vD; varying vec3 vF; attribute vec3 flow; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; vU=uv; vF=flow; vec4 m=viewMatrix*vec4(w,1.); vD=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 w; varying vec2 vU; varying float vD; varying vec3 vF; uniform sampler2D uNoise,uH; uniform float uT,uAmb; uniform vec3 fogC,uSun,uSunC,uSky; uniform vec2 fogR;
      void main(){ float h=texture2D(uH,((w.xz+${HALF}.)/${SIZE}.*${SEG}.+.5)/${N}.).r; float d=w.y-h; if(d<-.02) discard;
      #ifdef ST
        vec2 p=vec2(vU.x*.55,vU.y*.32-uT*.42); float a=texture2D(uNoise,p).g, b=texture2D(uNoise,p*1.9+vec2(.3,-uT*.25)).g; float steep=vF.x;
      #else
        float a=texture2D(uNoise,w.xz*.11+uT*vec2(.012,.009)).g, b=texture2D(uNoise,w.zx*.17-uT*vec2(.011,.014)).g; float steep=0.;
      #endif
      vec3 n=normalize(vec3((a-.5)*.5,1.,(b-.5)*.5)); vec3 v=normalize(cameraPosition-w); float fr=pow(1.-max(dot(n,v),0.),3.);
      vec3 c=mix(vec3(.13,.22,.17),vec3(.012,.062,.078),smoothstep(0.,1.1,d))*uAmb; c=mix(c,uSky,.05+fr*.6); vec3 hv=normalize(uSun+v); c+=uSunC*pow(max(dot(n,hv),0.),260.)*.3;
      float rip=smoothstep(.08,.0,abs(fract(d*3.2-uT*.16)-.5)-.36+b*.14)*smoothstep(.42,.05,d); float foam=smoothstep(.1,.015,d+(a-.5)*.09)*.55+rip*.16+smoothstep(.56,.72,a*.6+b*.5+steep*.06)*clamp(steep*2.2,0.,1.); c=mix(c,vec3(.62,.7,.68)*uAmb,clamp(foam,0.,.85));
      gl_FragColor=vec4(mix(c,fogC,smoothstep(fogR.x,fogR.y,vD)),mix(.5,.95,smoothstep(.0,.7,d))*smoothstep(-.02,.05,d)+foam*.3);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const g = new THREE.Group(), lm = mk(0), sm = mk(1); for (const l of W.LAKES) { const c = new THREE.CircleGeometry(l.r * 1.4, 40); c.rotateX(-Math.PI / 2); c.setAttribute('flow', new THREE.Float32BufferAttribute(new Float32Array(c.attributes.position.count * 3), 3)); const q = new THREE.Mesh(c, lm); q.position.set(l.x, l.y, l.z); g.add(q); }
  for (const s of W.STREAMS) { const P = [], F = [], Uv = [], I = []; let L = 0; s.p.forEach(([x, z], i) => { const a = s.p[Math.max(0, i - 1)], b = s.p[Math.min(s.p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), k = i ? Math.hypot(x - a[0], z - a[1]) : 0; L += k; const inLake = W.LAKES.some(q => Math.hypot(x - q.x, z - q.z) < q.r * .72), st = i ? clamp((s.y[i - 1] - s.y[i]) / (k || 1) * 2.5) : 0; for (const e of [-1.75, 1.75]) { P.push(x - dz / l * e, s.y[i] + (inLake ? -.3 : .012), z + dx / l * e); F.push(st, 0, 0); Uv.push(e / 1.75, L); } if (i) { const v = i * 2; I.push(v - 2, v, v - 1, v - 1, v, v + 1); } }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('flow', new THREE.Float32BufferAttribute(F, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); q.setIndex(I); sm.side = THREE.DoubleSide; g.add(new THREE.Mesh(q, sm)); }
  return g;
}

// ---------- Figurer ----------
const node = (p, x, y, z, parts, m) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parts) g.add(mesh(build(parts), m)); p && p.add(g); return g; };
// svarvad form av [radie, höjd], och avsmalnande lock längs en kurva
const Lt = (p, n = 22) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n);
function lock(a, b, c, r, flat = .6, ctr = null, n = 7, m = 7) {
  const k = new THREE.QuadraticBezierCurve3(a, b, c), g = new THREE.TubeGeometry(k, n, r, m, false), p = g.attributes.position, q = V(0, 0, 0), e = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * Math.min(1, .28 + t * .74)) ** .8 + .02; k.getPointAt(t, q); for (let j = 0; j <= m; j++) { const v = i * (m + 1) + j; e.fromBufferAttribute(p, v).sub(q); const o = q.clone().sub(ctr || V(0, .17, -.01)).normalize(), d = e.dot(o); e.addScaledVector(o, -d * (1 - flat)).multiplyScalar(w).add(q); p.setXYZ(v, e.x, e.y, e.z); } } g.computeVertexNormals(); return g;
}
// platt, mjukt band med ränder och ljus frans i änden
function ribbon(g, w, h, n, f) { const p = g.attributes.position, q = V(0, 0, 0); for (let i = 0; i <= n; i++) { const a = f(i, q) || 0, e = i === n ? 1.12 : 1; for (let j = 0; j <= 10; j++) { const b = j / 10 * 6.2832, c = Math.cos(b) * w * e, s = Math.sin(b) * h * (1 + .35 * Math.cos(b * 4)); p.setXYZ(i * 11 + j, q.x + c, q.y + s * Math.sin(a), q.z - s * Math.cos(a)); } } p.needsUpdate = true; g.computeVertexNormals(); }
function scarf(w, h, n, o, f, varv = 30) { const g = new THREE.PlaneGeometry(1, 1, 10, n), K = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 10; j++) { const d = n - i; C.set(d < 2 ? 0xf0d9a0 : d === 3 || d === 5 ? 0xe2b45a : 0x94281f).multiplyScalar(.86 + .14 * Math.cos(j / 10 * 6.2832 * 3)); K.push(C.r, C.g, C.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); ribbon(g, w, h, n, (i, q) => { f(i / n, q); }); g.setAttribute('fab', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(.5 + varv / 100), 1)); return [g, null, , , , .5 + varv / 100]; }
// runda normaler: håret skuggas som en mjuk form, med lite kvar av varje slinga
const rund = (g, c, k = .55) => { const a = g.attributes.normal, p = g.attributes.position, v = V(0, 0, 0), u = V(0, 0, 0); for (let i = 0; i < a.count; i++) { u.fromBufferAttribute(p, i).sub(c).normalize(); v.fromBufferAttribute(a, i).lerp(u, k).normalize(); a.setXYZ(i, v.x, v.y, v.z); } return g; };
// punkter på huvudet: paYtan följer ansiktet med e utanför, runt tar en vinkel a runt om och en höjd e. flack: en mjuk färgfläck på båda sidor av ansiktet
const paYtan = face => (x, y, e) => { const d = V(x, y - .13, .14).normalize(), p = face.hit(d); return p.addScaledVector(face.nrm(p), e); };
const runt = (a, e, k) => V(Math.sin(a) * Math.cos(e) * .165 * k, .175 + Math.sin(e) * .172 * k, Math.cos(a) * Math.cos(e) * .165 * k);
const flack = p => (x, y, r) => Math.exp(-((Math.abs(p.x) - x) ** 2 + (p.y - y) ** 2) / (r * r)) * smooth(.03, .09, p.z);
// slutna ögon med fransar, gömda tills någon blundar
const blund = (head, a, b, fr = 0x4a3030, w = .032, h = .029) => { const l = node(head, 0, .16, -.006, [-1, 1].flatMap(q => [[S(12, 9), a, b, at(q * .062, .003, .134, w, h, .02, 0, q * .3)], [new THREE.TorusGeometry(.028, .0048, 5, 12, 2.5), fr, fr, at(q * .062, .008, .15, 1, .7, 1, 0, q * .3, 3.46)]])); l.visible = false; return l; };
const SK = () => skin([[0, .175, -.002, .15, .16, .15], [0, .09, .028, .098, .08, .1], [-.061, .106, .062, .056, .052, .056], [.061, .106, .062, .056, .052, .056], [0, .126, .146, .0115, .009, .011]], .012, [0, .13, .0]);
// stora blanka ögon: mörk ring, iris som ljusnar nertill, två ljusglimtar och mjuk frans
const ogon = (q, i1, i2, fr) => [[S(20, 16), 0xe6ded4, 0xfffdf8, at(q * .062, 0, .137, .031, .032, .018, 0, q * .3)], [S(20, 16), hue(i1).clone().multiplyScalar(.45), hue(i1).clone().multiplyScalar(.45), at(q * .0605, -.001, .1465, .0245, .0282, .0118, 0, q * .28)], [S(20, 16), i2, i1, at(q * .0603, -.0016, .1482, .0218, .0252, .0117, 0, q * .28)], [S(14, 12), 0x120d0c, 0x120d0c, at(q * .06, .0, .1545, .0125, .0152, .0076, 0, q * .28)],
  [S(12, 10), 0xffffff, 0xffffff, at(q * .06 + .0085, .0115, .1588, .0072, .0078, .004)], [S(10, 8), 0xdff2f6, 0xdff2f6, at(q * .06 - .009, -.0115, .1578, .0038, .0038, .003)], [new THREE.TorusGeometry(.0318, .0056, 7, 22, 2.6), fr, fr, at(q * .062, 0, .1455, 1, .98, 1, 0, q * .3, .27)], [new THREE.CapsuleGeometry(.0032, .011, 3, 6), fr, fr, at(q * .0945, .0165, .133, 1, 1, 1, 0, 0, q * -.95)]];
export function boy() {
  W.setSeed(8); const r = new THREE.Group(), skin = 0xd99a74, sk2 = 0xf6cba8, face = SK(), on = paYtan(face), tun = 0x1f4a50, tn2 = 0x4b8580, lin = 0xb5a582, ln2 = 0xefe4c8, red = 0x6a1a17, rd2 = 0xa83426, hair = 0x8a5320, lea = 0x4c2e1a, le2 = 0x9a6a3e, gold = 0xc9a24a, gd2 = 0xf5d987, pan = 0x43362a, pn2 = 0x75614a;
  const body = node(r, 0, .62, 0, [
    [Lt([[.232, -.17], [.24, -.155], [.214, -.05], [.176, .04], [.172, .08], [.186, .18], [.2, .27], [.186, .345], [.13, .395], [.07, .425]]), tun, tn2, at(0, 0, 0, 1, 1, .76), , 2],
    [Lt([[.236, -.172], [.25, -.165], [.246, -.128], [.232, -.125]]), gold, gd2, at(0, 0, 0, 1, 1, .76)],
    [Lt([[.178, .025], [.192, .035], [.19, .085], [.176, .095]]), lea, le2, at(0, 0, 0, 1, 1, .78)], [B(.062, .066, .02), gold, gd2, at(0, .06, .149)], [B(.034, .036, .024), lea, lea, at(0, .06, .15)],
    [Lt([[.052, 0], [.056, .09]], 12), skin, sk2, at(0, .4, .005)],
    // stängning framtill
    ...[.15, .21, .27].map(y => [S(8, 6), gold, gd2, at(0, y, .147 + (y - .15) * .03, .012)]),
    // väska med rem
    [new THREE.TorusGeometry(.232, .013, 6, 30), lea, le2, o => { o.position.set(-.01, .15, 0); o.scale.set(.73, 1.2, .9); o.quaternion.setFromAxisAngle(V(0, 0, 1), -.62).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 1.5708)); }], [S(14, 10), lea, le2, at(-.225, -.06, .02, .055, .095, .1)], [S(14, 8), 0x5e3a20, 0xb07c4a, at(-.235, -.022, .02, .056, .066, .106)], [S(8, 6), gold, gd2, at(-.288, -.055, .02, .012, .016, .016)],
    // liten pung på andra sidan
    [S(12, 9), 0x6b4a2c, 0xb58a58, at(.17, .0, .085, .042, .05, .036)], [new THREE.TorusGeometry(.022, .008, 5, 10), gold, gd2, at(.17, .042, .085, 1, 1, 1, 1.57)],
    // halsduk: två varv, knut och en kort ände fram
    [new THREE.TorusGeometry(.11, .046, 14, 40), red, rd2, at(0, .39, .0, 1.14, .97, .84, 1.5), , 4], [new THREE.TorusGeometry(.1, .044, 14, 40), red, 0xb83c2c, at(0, .442, .004, 1.12, .97, .9, 1.36, .12), , 4], [S(18, 14), red, 0xb83c2c, at(.06, .4, .118, .048, .054, .04, 0, 0, .3), , .8],
    scarf(.052, .012, 12, V(.068, .385, .128), (u, q) => q.set(.068 + u * .035, .385 - u * .33, .128 + Math.sin(Math.min(1, u * 2.2) * 1.57) * .032 + u * u * .012), 30),
  ], M.tyg);
  // lång halsduksände bak som böljar i vinden och flyger bakåt när han springer
  const cape = new THREE.Group(), CV = 22; body.add(cape); const tails = [[.03, .86, 0], [-.045, .6, 1.9]].map(([x, len, ph]) => { const [cg] = scarf(.05, .012, CV, V(0, 0, 0), (u, q) => q.set(x, .4 - u * len, -.13), Math.round(len * 90)), m = mesh(cg, M.tyg); m.frustumCulled = false; cape.add(m); return { cg, x, len, ph }; });
  // h: någon håller i den långa änden. x, y, z i halsdukens egna mått, w hur mycket
  const flow = (t, k, h) => { for (const { cg, x, len, ph } of tails) { let y = .4, z = -.125; const ds = len / CV, pts = []; for (let i = 0; i <= CV; i++) { const u = i / CV, w = Math.sin(t * (2 + k * 7) - u * (3.5 + k * 2.5) + ph), a = lerp(.2 * (1 - u) + .05, 1.18 - u * .12, k) + w * (.06 + k * .3) * u + (i < 3 ? .5 : 0); pts.push([x * (1 + u * 1.1) + Math.sin(t * 1.3 + ph + u * 3) * u * (.018 + k * .05), y, z, a]); y -= Math.cos(a) * ds; z -= Math.sin(a) * ds; } if (h && h.w > .01 && !ph) { const S = [x, .4, -.125], M2 = [(x + h.x) / 2, (.4 + h.y) / 2 - .16, (-.125 + h.z) / 2], E2 = [h.x, h.y, h.z], b = (u, i) => (1 - u) * (1 - u) * S[i] + 2 * u * (1 - u) * M2[i] + u * u * E2[i], e = (u, i) => 2 * (1 - u) * (M2[i] - S[i]) + 2 * u * (E2[i] - M2[i]); pts.forEach((p, i) => { const u = i / CV; for (let j = 0; j < 3; j++) p[j] = W.lerp(p[j], b(u, j), h.w); p[3] = W.lerp(p[3], Math.atan2(-e(u, 2), -e(u, 1)), h.w); }); } ribbon(cg, .05, .012, CV, (i, q) => { q.set(pts[i][0], pts[i][1], pts[i][2]); return pts[i][3]; }); } }; flow(0, 0);
  // huvud
  const H0 = V(0, .175, -.005), sc = (a, e, k) => runt(a, e, k).add(V(0, 0, -.005)), hp = [
    paint(face, 60, 46, p => { const g2 = flack(p); return mix(mix(0xf0c09a, 0xf6ceaa, smooth(.1, .24, p.y)), 0xea8468, g2(.086, .104, .034) * .62 + g2(0, .127, .015) * .36 + g2(.157, .15, .03) * .4); }, .01),
    [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -.8, -.4, 0, .4, .8, 1].map(u => on(u * .036, .07 + u * u * .013, .0004))), 20, .003, 6), 0x9c4a3e, 0x9c4a3e], [S(8, 6), 0xe0a084, 0xe0a084, o => { o.position.copy(on(0, .06, -.002)); o.scale.set(.014, .004, .004); }],
    ...[-1, 1].flatMap(q => [[S(10, 8), skin, sk2, at(q * .157, .15, -.005, .02, .042, .032, 0, 0, q * -.2)], [S(8, 6), 0xc67f5e, 0xd99072, at(q * .166, .15, .006, .012, .026, .018, 0, 0, q * -.2)],
      [new THREE.CapsuleGeometry(.0075, .034, 4, 8), 0xa66c30, 0xc48642, at(q * .066, .223, .145, 1, 1, .8, 0, q * .35, 1.57 - q * .3), , 3], [S(6, 5), 0xd09070, 0xd09070, o => { o.position.copy(on(q * .052, .119, -.0015)); o.scale.setScalar(.0045 * .8); }], [S(6, 5), 0xd09070, 0xd09070, o => { o.position.copy(on(q * .067, .127, -.0015)); o.scale.setScalar(.004 * .8); }]]),
    [S(28, 20), hair, 0xc58a3e, at(0, .205, -.026, .168, .156, .155), , 3],
  ];
  const whorl = -.35; for (let ring = 0; ring < 4; ring++) { const n = [9, 13, 15, 14][ring], e0 = [1.35, 1.02, .68, .32][ring]; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + ring * .27 + rnd() * .2, fr = Math.cos(a) > .55; if (ring === 3 && Math.cos(a) > .32) continue; const sw = .32 + rnd() * .18, L = fr ? .5 : .72 + rnd() * .25; const lite = rnd(); hp.push([rund(lock(sc(a + whorl * 0, e0, 1.0), sc(a + sw * .6, e0 - L * .55, 1.2 + rnd() * .06), sc(a + sw, e0 - L, fr ? 1.13 : 1.2 + rnd() * .1), .046 + rnd() * .012, .6, null, 10, 9), H0), lite < .4 ? 0xb2752f : 0xc0843a, lite < .3 ? 0xdda650 : lite > .8 ? 0xf7d084 : 0xeab45c, , , 3]); } }
  // lugg svept åt sidan och en bångstyrig tofs
  for (const [a, x, y] of [[-.75, -.54, .24], [-.42, -.02, .33], [-.1, .3, .37], [.25, .62, .34], [.58, .97, .25]]) hp.push([rund(lock(sc(a - .25, 1.0, 1.02), sc(a, .85, 1.32), sc(x, y + .06, 1.13), .045, .6, null, 12, 9), H0, .5), 0xc0843a, 0xf4c470, , , 3]); hp.push([rund(lock(sc(-2.6, 1.25, 1), sc(-2.6, 1.3, 1.35), sc(-1.9, 1.05, 1.62), .03, .6, null, 10, 8), H0, .4), 0xc0843a, 0xf7d084, , , 3], [rund(lock(sc(2.4, 1.2, 1), sc(2.6, 1.25, 1.3), sc(3, .85, 1.5), .03, .6, null, 10, 8), H0, .4), 0xc0843a, 0xf4c470, , , 3]);
  const head = node(body, 0, .452, .008, hp, M.hud); head.scale.setScalar(1.07);
  const eyes = node(head, 0, .165, -.009, [-1, 1].flatMap(q => ogon(q, 0x24505f, 0x7cc4d2, 0x3a2216)), M.oga);
  const lids = blund(head, 0xf0c09a, 0xf0c09a, 0x4a2c1c, .033, .03);
  // armar med armbågar, ben med knän
  const arm = q => { const a = node(body, q * .188, .342, 0, [[Lt([[.066, -.1], [.074, -.098], [.074, -.05], [.066, .004], [.05, .03], [.03, .046], [.004, .053]], 24), tun, tn2, , , 2], [Lt([[.07, -.104], [.078, -.1], [.077, -.082], [.07, -.08]], 18), gold, gd2], [Lt([[.044, -.2], [.057, -.17], [.063, -.1], [.056, -.02], [.03, .02]], 20), lin, ln2, at(q * .012, 0, 0), , 2]], M.tyg), f = node(a, q * .012, -.19, 0, [[S(14, 10), lin, ln2, at(0, 0, 0, .046)], [Lt([[.034, -.165], [.042, -.16], [.05, -.03], [.046, 0]], 14), lea, le2], [new THREE.TorusGeometry(.044, .006, 5, 14), gold, gd2, at(0, -.05, 0, 1, 1, 1, 1.57)], [new THREE.TorusGeometry(.04, .006, 5, 14), gold, gd2, at(0, -.13, 0, 1, 1, 1, 1.57)], [S(18, 14), skin, sk2, at(0, -.206, .004, .038, .048, .043)], [S(12, 9), skin, sk2, at(-q * .027, -.193, .027, .0155, .028, .0155, -.5)]], M.tyg); a.f = f; return a; };
  const leg = q => { const a = node(r, q * .088, .6, 0, [[Lt([[.056, -.29], [.068, -.24], [.088, -.08], [.09, .03], [.05, .07]], 20), pan, pn2, , , 2]], M.tyg), f = node(a, 0, -.27, 0, [[S(12, 9), pan, pn2, at(0, 0, .002, .061)], [Lt([[.056, -.24], [.058, -.2], [.066, -.1], [.07, -.03], [.062, .0]], 14), lea, le2], [Lt([[.066, -.065], [.083, -.055], [.08, -.012], [.068, -.004]], 14), 0x7a5a38, 0xc9a678], [S(20, 14), lea, le2, at(0, -.268, .036, .066, .058, .112)], [S(18, 14), 0x6a4426, 0xb07c4e, at(0, -.266, .088, .063, .055, .066)], [Cy(1, 1.03, .024, 26), 0x24160d, 0x3f2916, at(0, -.314, .045, .069, 1, .116)], [new THREE.TorusGeometry(.06, .008, 5, 14), gold, gd2, at(0, -.19, 0, 1, 1, 1, 1.57)]]); a.f = f; return a; };
  const o = { r, body, head, eyes, lids, cape, flow, aL: arm(1), aR: arm(-1), lL: leg(1), lR: leg(-1) };
  o.axe = node(o.aR.f, 0, -.205, .01, AXE()); o.axe.rotation.x = 1.5; o.axe.visible = false; r.scale.setScalar(1.18); return o;
}
const AXE = () => [[Cy(.022, .028, .62, 7), 0x6b4a2c, 0xa67c4e, at(0, .1, 0)], [B(.05, .15, .13), 0x5c6066, 0x9aa1a8, at(0, .33, .06)], [B(.02, .2, .06), 0xaab2ba, 0xe0e6ea, at(0, .33, .14)], [Cy(.036, .036, .07, 7), 0x8a7a55, 0xb8a780, at(0, .33, 0)]];
// ---------- Djur: en mjuk sammanhängande yta runt flera ellipsoider, med pälstofsar som följer färgteckningen ----------
const hx = {}, hue = h => hx[h] ||= new THREE.Color(h), mix = (a, b, t) => C2.copy(typeof a === 'number' ? hue(a) : a).lerp(typeof b === 'number' ? hue(b) : b, clamp(t)).clone();
function skin(E, k, o) { // E: [x, y, z, rx, ry, rz], strålar från o ut till ytan
  const c = V(...o), f = p => { let s = 0; for (const [x, y, z, a, b, d] of E) { const l = Math.hypot((p.x - x) / a, (p.y - y) / b, (p.z - z) / d); s += Math.exp(-(l - 1) * Math.min(a, b, d) / k); } return -k * Math.log(s + 1e-30); };
  const q = V(0, 0, 0), hit = d => { let t = .7; while (t > .012 && f(q.copy(c).addScaledVector(d, t)) > 0) t -= .012; let a = t, b = t + .012; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; f(q.copy(c).addScaledVector(d, m)) > 0 ? b = m : a = m; } return c.clone().addScaledVector(d, a); };
  const nrm = p => { const e = .004, g = i => { q.copy(p); q.setComponent(i, p.getComponent(i) + e); const a = f(q); q.setComponent(i, p.getComponent(i) - e); return a - f(q); }; return V(g(0), g(1), g(2)).normalize(); };
  return { hit, nrm };
}
function paint(sk, a, b, fn, gr = .2) { const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, n = g.attributes.normal, K = []; for (let i = 0; i < p.count; i++) { const h = sk.hit(V(p.getX(i), p.getY(i), p.getZ(i)).normalize()), m = sk.nrm(h), c = fn(h); p.setXYZ(i, h.x, h.y, h.z); n.setXYZ(i, m.x, m.y, m.z); const s = 1 + gr * (rnd() - .5); K.push(c.r * s, c.g * s, c.b * s); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return [g, null, , , 1]; }
// normalerna i en tofs lutar mot ytan under, så att pälsen skuggas mjukt i stället för som taggar
const mjuk = (g, n, k = .7) => { const a = g.attributes.normal, v = V(0, 0, 0); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).lerp(n, k).normalize(); a.setXYZ(i, v.x, v.y, v.z); } return g; };
const tuft = (p, n, d, L, r, c, lift = .25) => { const t = d.clone().addScaledVector(n, -d.dot(n)).normalize(); return [mjuk(lock(p.clone().addScaledVector(n, -r * .9), p.clone().addScaledVector(t, L * .5).addScaledVector(n, r * (.1 + lift * 1.6)), p.clone().addScaledVector(t, L).addScaledVector(n, L * lift - r * .3), r, .5, p.clone().sub(n), 5, 5), n), mix(c, 0x1a0d06, .05), mix(c, 0xfff0d0, .03), , 1]; };
const coat = (sk, n, L, r, flow, fn, ok = () => true) => { const o = []; for (let i = 0, j = 0; i < n && j < n * 6; j++) { const y = 1 - 2 * ((j * .7548777 + .5) % 1), a = ((j * .5698403) % 1) * 6.2832, q = Math.sqrt(1 - y * y), p = sk.hit(V(Math.cos(a) * q, y, Math.sin(a) * q)); if (!ok(p)) continue; i++; o.push(tuft(p, sk.nrm(p), flow(p), L * (.8 + rnd() * .5), r * (.85 + rnd() * .3), fn(p), .1)); } return o; };
function plume(pts, rad, a, b, fn) { const k = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(k, a, 1, b, false), p = g.attributes.position, K = [], q = V(0, 0, 0); for (let i = 0; i <= a; i++) { const t = i / a; k.getPointAt(t, q); const c = fn(t); for (let j = 0; j <= b; j++) { const v = i * (b + 1) + j, R = rad(t); p.setXYZ(v, q.x + (p.getX(v) - q.x) * R, q.y + (p.getY(v) - q.y) * R, q.z + (p.getZ(v) - q.z) * R); const s = .92 + .16 * rnd(); K.push(c.r * s, c.g * s, c.b * s); } } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return { part: [g, null, , , 1], k }; }
const plumeCoat = (k, rad, n, L, r, fn, out = .3) => Array.from({ length: n }, (_, i) => { const t = .06 + .93 * (i / n), T = k.getTangentAt(t), a = i * 2.39996, x = V(1, 0, 0), y = T.clone().cross(x).normalize(), m = x.multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); return tuft(k.getPointAt(t).addScaledVector(m, rad(t) * .85), m, T, L * (.8 + rnd() * .5), r, fn(t), out * (1 - t * .5)); });
const memo = {}, once = (k, f, len) => memo[k] ||= (() => { const l = f(), h = len && l.filter(q => q[4]); return { b: build(l), p: h?.length ? palsGeo(h, len) : null }; })();
const part = (p, k, x, y, z, f, len, m = M.fur) => { const g = node(p, x, y, z), q = once(k, f, len); g.add(mesh(q.b, m)); if (q.p) { const m = mesh(q.p, M.pals); m.castShadow = false; m.renderOrder = -1; g.add(m); } return g; };
const eyeset = (q, x, y, z, s, ry, iris) => [[S(18, 14), 0x1a0f0b, 0x1a0f0b, at(q * x, y, z, s * 1.16, s * 1.2, s * .7, 0, q * ry)], [S(18, 14), iris[1], iris[0], at(q * (x + s * .06), y, z + s * .2, s * .95, s, s * .62, 0, q * ry)], [S(14, 12), 0x0a0605, 0x0a0605, at(q * (x + s * .1), y + s * .06, z + s * .5, s * .64, s * .7, s * .42, 0, q * ry)], [S(10, 8), 0xffffff, 0xffffff, at(q * (x + s * .1) + s * .3, y + s * .42, z + s * .84, s * .29, s * .32, s * .2)], [S(8, 6), 0xf0fafc, 0xf0fafc, at(q * (x + s * .1) - s * .28, y - s * .34, z + s * .82, s * .15)]];
const lidset = (q, x, y, z, s, ry, c, line) => [[S(12, 10), c, c, at(q * x, y, z + s * .1, s * 1.25, s * 1.25, s * .9, 0, q * ry)], [new THREE.TorusGeometry(s * .95, s * .15, 5, 12, 2.4), line, line, at(q * x, y + s * .35, z + s * .82, 1, .7, 1, 0, q * ry, 3.52)]];

const nara = (p, x, y, z, r) => smooth(r * .55, r, Math.hypot(Math.abs(p.x) - x, p.y - y, p.z - z)); // 0 intill ögat, 1 en bit bort
export function dog() {
  W.setSeed(4); const r = new THREE.Group(), tan = 0xc47c34, gold = 0xe2a052, sad = 0x6e3c1a, w = 0xf4e9d6, red = 0x7a1d19, rd2 = 0xb8382b;
  const bc = p => { const n = W.noise(p.x * 14 + 3, p.z * 9 + p.y * 7) - .5, s = smooth(.06, .16, p.y + n * .1 - Math.max(0, p.z - .12) * .5), b = smooth(-.07, -.13, p.y + n * .06), f = smooth(.2, .27, p.z - p.y * .35 + n * .06); return mix(mix(mix(gold, tan, smooth(-.1, .06, p.y)), sad, s * .85), w, Math.max(b, f)); };
  const sb = () => skin([[0, -.01, .16, .15, .175, .17], [0, .0, -.04, .13, .14, .22], [0, .015, -.24, .142, .15, .13], [0, .13, .26, .095, .14, .1]], .035, [0, .02, 0]);
  const scarf = (c1, c2) => { const s = skin([[0, -.01, .16, .15, .175, .17], [0, .13, .26, .095, .14, .1]], .035, [0, .1, .24]), ring = (k, r0) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.2832, h = s.hit(V(Math.cos(a), -.6 * Math.sin(a), .8 * Math.sin(a)).normalize()); return h.addScaledVector(s.nrm(h), k).add(V(0, Math.sin(i * 2.4) * .004, 0)); }), true), 40, r0, 8, true);
    const g = new THREE.PlaneGeometry(1, 1, 12, 10), p = g.attributes.position, K = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = .5 - p.getY(i), h = s.hit(V(u * (1 - v) * .16 + 1e-4, -.12 - v * .3, .24).normalize()), m = s.nrm(h); h.addScaledVector(m, .082 + .008 * Math.cos(u * 7) * (1 - v)); p.setXYZ(i, h.x, h.y, h.z); const c = Math.abs(u) > .8 || v > .88 ? hue(0xd9b45c) : mix(c2, c1, .4 + .4 * Math.cos(u * 7)); K.push(c.r, c.g, c.b); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    return [[ring(.016, .038), c1, c2, , , 4], [ring(.046, .015), c2, c2], [g, null], [S(10, 8), 0xc9a24a, 0xf5d987, o => { const h = s.hit(V(0, -.1, .24).normalize()); o.position.copy(h).addScaledVector(s.nrm(h), .088); o.scale.setScalar(.024); }]]; };
  const body = part(r, 'db', 0, .46, 0, () => { const s = sb(); return [paint(s, 44, 34, bc), ...coat(s, 120, .13, .026, p => V(p.x * .8, -.35 - Math.max(0, p.z) * 2, p.z > .22 ? -.1 : -1), bc, p => p.y > -.13 && p.y < .22),
    // vit bringa
    ...Array.from({ length: 20 }, (_, i) => { const y = .1 - (i / 20) * .2, x = ((i * .618) % 1 - .5) * .19, p = s.hit(V(x, y - .02, .34).normalize()); return tuft(p, s.nrm(p), V(x * .5, -1, .1), .12, .036, hue(w), .45); }),
    // röd halsduk som pojkens
    ...scarf(red, rd2)]; }, p => { const ring = smooth(.03, .075, Math.abs(.8 * (p.y - .1) + .6 * (p.z - .24))), hak = smooth(.24, .3, p.z) * smooth(-.16, -.1, p.y) * smooth(.13, .08, Math.abs(p.x)); return (.036 + .014 * smooth(.1, .3, p.z) * smooth(.1, -.05, p.y)) * lerp(.15, 1, ring) * (1 - hak * .8); }, M.tyg);
  const hc = p => { const n = W.noise(p.x * 22 + 9, p.y * 18 + p.z * 11) - .5, bl = smooth(.042, .02, Math.abs(p.x) + n * .02 - Math.max(0, p.z - .06) * .12) * smooth(.0, .06, p.z), mz = smooth(.085, .13, p.z - Math.max(0, p.y - .04) * .9 + n * .03), ch = smooth(.0, -.05, p.y + n * .04) * smooth(-.06, .02, p.z); return mix(mix(mix(gold, tan, smooth(.03, .12, p.y)), sad, smooth(.14, .22, p.y + n * .05) * .7), w, Math.max(bl, mz, ch)); };
  const head = part(body, 'dh', 0, .2, .33, () => { const s = skin([[0, .1, -.01, .142, .132, .135], [-.07, .045, .035, .075, .07, .08], [.07, .045, .035, .075, .07, .08], [0, .04, .15, .056, .046, .085], [0, .06, .1, .058, .058, .07]], .018, [0, .07, .02]); return [paint(s, 44, 34, hc),
    ...coat(s, 44, .1, .021, p => V(p.x * 2.5, -.5, -1), hc, p => p.z < .02 && p.y > -.04), ...[-1, 1].flatMap(q => Array.from({ length: 5 }, (_, i) => { const p = s.hit(V(q * .13, .0 - i * .022, .045 - i * .006).normalize()); return tuft(p, s.nrm(p), V(q * .5, -1, -.9), .08, .026, mix(hc(p), tan, .4), .25); })), ...[-.03, 0, .035].map(x => { const p = s.hit(V(x, .16, .05).normalize()); return tuft(p, s.nrm(p), V(x * 5 + .15, .5, -1), .075, .022, hc(p), .22); }),
    // nos, mun, ögonbryn
    [S(14, 10), 0x15100f, 0x3a302e, at(0, .062, .229, .033, .024, .022)], [S(6, 5), 0xb8b0ac, 0xb8b0ac, at(-.008, .077, .242, .009, .004, .004)], [Cy(.0035, .0035, .03, 5), 0x3a201a, 0x3a201a, at(0, .031, .234, 1, 1, 1, .2)], ...[-1, 1].map(q => [new THREE.TorusGeometry(.024, .0042, 5, 10, 2.5), 0x3a201a, 0x3a201a, at(q * .023, .026, .213, 1, .8, 1, .1, q * .75, 3.4)]), ...[-1, 1].map(q => [S(9, 7), 0xf0c884, 0xf6d9a0, at(q * .058, .158, .104, .02, .012, .012, -.5, q * .45, q * -.35)])]; }, p => lerp(.03, .008, smooth(.03, .16, p.z)) * lerp(.08, 1, nara(p, .066, .105, .115, .05)) * (p.z > .2 ? .4 : 1));
  const eyes = part(head, 'de', 0, 0, 0, () => [-1, 1].flatMap(q => eyeset(q, .067, .105, .111, .0285, .45, [0x4a2410, 0xc07a38])), null, M.oga), lids = part(head, 'dl', 0, 0, 0, () => [-1, 1].flatMap(q => lidset(q, .067, .105, .111, .0285, .45, 0xd08a40, 0x2a150c))); lids.visible = false;
  const ear = s => part(head, 'dear' + s, s * .1, .195, -.025, () => { const k = skin([[s * .015, .02, 0, .04, .048, .026], [s * .05, .015, .01, .034, .036, .026], [s * .073, -.045, .02, .021, .07, .044]], .014, [s * .055, -.005, .01]), f = p => mix(0x4a2612, 0x8a4c20, smooth(-.07, .06, p.y)); return [paint(k, 22, 18, f), ...coat(k, 12, .06, .017, () => V(s * .1, -1, 0), f), [S(8, 7), 0xb06a50, 0xc98468, at(s * .036, .015, .03, .018, .024, .008, 0, s * .3)]]; }, () => .024);
  const lg = (x, z, c) => { const s = Math.sign(x), a = part(r, 'dg' + c + s, x, .4, z, () => { const k = c ? skin([[0, .01, 0, .058, .085, .066], [0, -.1, 0, .043, .09, .046]], .02, [0, -.05, 0]) : skin([[s * .012, .015, .01, .07, .115, .105], [0, -.1, -.012, .042, .08, .05]], .025, [0, -.02, 0]), f = p => c ? mix(w, gold, smooth(-.09, .02, p.y)) : mix(gold, tan, smooth(-.1, .06, p.y)); return [paint(k, 20, 18, f), ...coat(k, c ? 9 : 16, .07, .02, () => V(0, -1, -.6), f)]; }, () => c ? .02 : .026); a.f = part(a, 'df' + c, 0, -.18, c ? 0 : -.015, () => [[Lt([[.036, -.18], [.037, -.1], [.042, 0], [.03, .035]], 18), w, c ? w : 0xe8bd80, , 1], [S(18, 12), 0xeee4d2, w, at(0, -.182, .026, .053, .038, .068), 1], ...[-1, 0, 1].map(q => [S(12, 9), 0xeee4d2, w, at(q * .029, -.19, .075 - Math.abs(q) * .012, .021, .025, .027), 1]), ...[-1, 0, 1].map(q => [S(5, 4), 0x2c1c14, 0x2c1c14, at(q * .028, -.2, .102 - Math.abs(q) * .012, .006, .006, .009)])], p => p.y > -.15 ? .015 : .006); return a; };
  const tail = part(body, 'dt', 0, .09, -.33, () => { const tc = t => mix(mix(tan, sad, .35 - t * .3), w, smooth(.62, .78, t)), rad = t => .03 + Math.sin(Math.min(1, t * 1.08) * 2.9) * .04, q = plume([[0, -.03, .03], [0, .03, -.08], [0, .14, -.15], [0, .26, -.13], [0, .33, -.05]], rad, 16, 10, tc); return [q.part, ...plumeCoat(q.k, rad, 60, .1, .03, tc)]; }, () => .05);
  const tongue = part(head, 'dto', 0, .0, .205, () => [[S(10, 8), 0xc85a5a, 0xe88884, at(0, -.012, 0, .02, .034, .009, -.35)]]);
  r.scale.setScalar(1.12); return { r, body, head, eyes, lids, tail, tongue, eL: ear(1), eR: ear(-1), legs: [lg(.085, .19, 1), lg(-.085, .19, 1), lg(.09, -.23, 0), lg(-.09, -.23, 0)] };
}
export function squirrel() {
  W.setSeed(6); const r = new THREE.Group(), dk = 0x8e3a14, a = 0xc95a1e, b = 0xec8a3e, w = 0xfbeeda;
  const bc = p => { const n = W.noise(p.x * 40 + 5, p.y * 30 + p.z * 20) - .5; return mix(mix(b, a, smooth(-.05, .06, p.y + n * .04)), w, smooth(.052, .036, Math.abs(p.x) + n * .012) * smooth(.02, .05, p.z + n * .02 - p.y * .1)); };
  const body = part(r, 'sb', 0, .17, 0, () => { const s = skin([[0, -.028, -.045, .088, .088, .1], [0, .035, .045, .062, .078, .064], [0, .09, .08, .045, .05, .045]], .02, [0, 0, 0]); return [paint(s, 34, 28, bc), ...coat(s, 54, .07, .014, p => V(0, -1, p.z > .06 ? 0 : -.6), bc)]; }, () => .02);
  const hc = p => { const n = W.noise(p.x * 50 + 2, p.y * 40) - .5; return mix(mix(b, a, smooth(.0, .09, p.y + n * .03)), w, Math.max(smooth(.008, -.012, p.y + n * .012) * smooth(-.01, .02, p.z), smooth(.024, .012, Math.abs(p.x)) * smooth(.012, .0, p.y - .01) * smooth(.06, .08, p.z))); };
  const head = part(body, 'sh', 0, .13, .1, () => { const s = skin([[0, .04, 0, .078, .073, .08], [-.036, .012, .036, .04, .035, .042], [.036, .012, .036, .04, .035, .042], [0, .014, .078, .027, .024, .03]], .01, [0, .03, .02]); return [paint(s, 34, 26, hc), ...coat(s, 24, .052, .011, p => V(p.x * 5, -.6, -.5), hc, p => p.z < .02),
    ...[-1, 1].flatMap(q => Array.from({ length: 3 }, (_, i) => { const p = s.hit(V(q * .07, -.02 - i * .012, .02).normalize()); return tuft(p, s.nrm(p), V(q * .5, -1, -.8), .042, .015, hc(p), .25); })),
    [S(10, 8), 0x3a1a14, 0x7a4038, at(0, .024, .107, .0115, .009, .008)], ...[-1, 1].map(q => [new THREE.TorusGeometry(.0095, .002, 4, 8, 2.6), 0x4a2016, 0x4a2016, at(q * .009, .009, .103, 1, .8, 1, 0, q * .6, 3.4)]), [B(.011, .011, .004), 0xfffaf0, 0xfffaf0, at(0, -.001, .1)],
    // öron med långa tofsar
    ...[-1, 1].flatMap(q => [[S(12, 9), dk, a, at(q * .048, .112, -.012, .026, .042, .014, -.1, q * .3, q * -.22)], [S(10, 8), 0xd98a6a, 0xeab094, at(q * .048, .11, -.003, .016, .029, .01, -.1, q * .3, q * -.22)], ...[-.5, 0, .5].map(e => [lock(V(q * .054, .135, -.014), V(q * (.062 + e * .012), .175, -.018 + e * .01), V(q * (.07 + e * .03), .215 - Math.abs(e) * .03, -.032 + e * .02), .0115, .6, V(q * .05, .1, -.1), 5, 5), dk, 0x5e2410])]),
    ...[-1, 1].flatMap(q => [0, 1, 2].map(i => [Cy(.0008, .0014, .07, 3), 0xf0e0cc, 0xf0e0cc, at(q * .055, .012 + (i - 1) * .008, .082 - i * .004, 1, 1, 1, 0, q * -.35, q * (1.45 + (i - 1) * .22))]))]; }, p => lerp(.015, .005, smooth(.03, .08, p.z)) * lerp(.06, 1, nara(p, .057, .048, .05, .04)) * (p.y > .1 ? .3 : 1));
  const eyes = part(head, 'se', 0, 0, 0, () => [-1, 1].flatMap(q => [[S(18, 12), 0xf8dcb8, 0xf8dcb8, at(q * .054, .048, .044, .0265, .0285, .014, 0, q * .85)], ...eyeset(q, .057, .048, .048, .0195, .85, [0x1c0d08, 0x5e2e16])]), null, M.oga), lids = part(head, 'sl', 0, 0, 0, () => [-1, 1].flatMap(q => lidset(q, .057, .048, .048, .0195, .85, 0xeca468, 0x3a160a))); lids.visible = false;
  const tail = part(body, 'st', 0, -.04, -.1, () => { const tc = t => mix(mix(dk, a, smooth(0, .4, t)), 0xf7b469, smooth(.55, 1, t)), rad = t => .02 + Math.sin(Math.min(1, t * .98 + .06) * 2.9) ** .7 * .072, q = plume([[0, 0, .02], [0, .0, -.09], [0, .1, -.17], [0, .24, -.17], [0, .36, -.13], [0, .43, -.17], [0, .42, -.25]], rad, 22, 12, tc); return [q.part, ...plumeCoat(q.k, rad, 120, .085, .027, tc, .34)]; }, () => .042);
  const paw = () => [S(9, 7), dk, a, at(0, -.052, .012, .015, .012, .024)];
  const arm = s => { const g = part(body, 'sa', s * .05, .03, .075, () => [[Lt([[.013, -.065], [.021, -.03], [.024, .0], [.012, .022]], 14), a, b, , 1]], () => .01); g.f = part(g, 'sf', 0, -.06, 0, () => [[Lt([[.011, -.05], [.015, -.01], [.013, .01]], 12), a, b, , 1], paw()], () => .007); return g; };
  const leg = s => part(r, 'sg' + s, s * .07, .1, -.05, () => { const k = skin([[0, .005, 0, .036, .062, .066], [0, -.05, .012, .024, .035, .04]], .012, [0, -.01, 0]), f = p => mix(b, a, smooth(-.05, .04, p.y)); return [paint(k, 18, 14, f), ...coat(k, 9, .045, .013, () => V(0, -1, -.5), f), [S(12, 8), dk, a, at(0, -.083, .042, .022, .016, .058)], ...[-1, 0, 1].map(q => [S(6, 5), dk, a, at(q * .012, -.086, .096, .008, .009, .013)])]; }, () => .014);
  r.scale.setScalar(1.65); return { r, body, head, eyes, lids, tail, legs: [arm(1), arm(-1), leg(1), leg(-1)] };
}

// ---------- Saker ----------
W.setSeed(12);
const log = (l, r, c1 = 0x5b4330, c2 = 0x8a6a4a) => [[Cy(r, r * 1.05, l, 10), c1, c2, at(0, 0, 0, 1, 1, 1, 0, 0, 1.5708)], ...[-1, 1].map(s => [Cy(r * .92, r * .92, .02, 10), 0xb38b5b, 0xe0bd88, at(s * l / 2, 0, 0, 1, 1, 1, 0, 0, 1.5708)])];
export const itemGeo = {
  ved: build([0, 1, 2, 3].flatMap(i => [[Cy(.03, .055, .95 - i * .1, 6), 0x5b4330, 0xa07c55, at((i - 1.5) * .07, .07 + (i % 2) * .08, i * .03, 1, 1, 1, 1.5708, 0, (i - 1.5) * .35)], [Cy(.012, .025, .3, 5), 0x5b4330, 0xa07c55, at((i - 1.5) * .14, .16, .1 - i * .1, 1, 1, 1, 1, i, .5)]])),
  sten: build([[warp(new THREE.IcosahedronGeometry(.3, 2), .7, 2.2), 0x6a6760, 0xc0bbb0, at(0, .16, 0, 1, .75, 1)], [warp(new THREE.IcosahedronGeometry(.17, 2), .7, 2.5), 0x6a6760, 0xaaa59b, at(.33, .08, .14, 1, .75, 1)]]),
  timmer: build([...log(1.5, .13).map(p => p), ...log(1.4, .12).map(([g, a, b, f]) => [g, a, b, o => { f(o); o.position.z += .26; }]), ...log(1.35, .12).map(([g, a, b, f]) => [g, a, b, o => { f(o); o.position.y += .22; o.position.z += .13; }])]),
  naver: build([[new THREE.CylinderGeometry(.11, .11, .5, 12, 1, true, 0, 5.4), 0xe8dfcf, 0xf6efe2, at(0, .15, 0, 1, 1, 1, 0, 0, 1.4)], [new THREE.CylinderGeometry(.105, .105, .5, 12, 1, true, 0, 5.4), 0xb87c4c, 0xd59a66, at(0, .15, 0, -1, 1, 1, 0, 0, 1.4)], [B(.05, .012, .1), 0x2c2824, 0x2c2824, at(.08, .262, .02)]]),
  kada: build([[warp(new THREE.IcosahedronGeometry(.17, 2), .5, 3), 0xb35a0c, 0xffc14a, at(0, .16, 0, .9, 1.15, .9)], [S(8, 6), 0xffe9a8, 0xfff4cf, at(-.05, .26, .09, .03)]]),
  svamp: build([[0, 0, 1], [.2, .1, .7], [-.15, .16, .55]].flatMap(([x, z, s]) => [[Cy(.035 * s, .055 * s, .3 * s, 8), 0xbfe8e0, 0xe8fffa, at(x, .15 * s, z)], [new THREE.SphereGeometry(.17 * s, 14, 8, 0, 6.283, 0, 1.6), 0x1f8f9a, 0x8dfff0, at(x, .27 * s, z, 1, .85, 1)], [S(6, 5), 0xf2fffb, 0xf2fffb, at(x + .07 * s, .38 * s, z + .06 * s, .024 * s)], [S(6, 5), 0xf2fffb, 0xf2fffb, at(x - .07 * s, .37 * s, z + .07 * s, .02 * s)]])),
  fjader: build([[S(12, 8), 0x8fb6d6, 0xf4fbff, at(0, .32, 0, .085, .3, .014, 0, 0, -.35)], [Cy(.008, .012, .72, 5), 0xffffff, 0xd8e8f4, at(-.03, .24, .012, 1, 1, 1, 0, 0, -.35)]]),
  stjarna: build([[stjarna(.29, .12, { depth: .06, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 2 }), 0xf2b632, 0xfff3b8, at(0, .3, -.03)]]),
  vass: build(Array.from({ length: 12 }, (_, i) => [Cy(.012, .034, 1 + (i % 4) * .12, 4), 0x7d8a45, 0xd9c077, at((rnd() - .5) * .24, .5, (rnd() - .5) * .24, 1, 1, 1, (rnd() - .5) * .3, 0, (rnd() - .5) * .3)]).concat([[new THREE.TorusGeometry(.13, .032, 5, 12), 0x8a6a3a, 0xb8935a, at(0, .42, 0, 1, 1, 1, 1.57)]])),
};
itemGeo.lina = build([...[0, 1, 2].map(i => [new THREE.TorusGeometry(.17 - i * .012, .013, 5, 22), 0xb9cfc8, 0xf2fbf6, at(i * .012 - .01, .035 + i * .024, i * .01, 1, 1, 1, 1.57 + (i - 1) * .12, (i - 1) * .1)]), [S(12, 9), 0xc23a2a, 0xe8644a, at(.2, .1, .1, .07, .062, .07)], [S(12, 6), 0xe6e0d2, 0xffffff, at(.2, .118, .1, .064, .052, .064)], [Cy(.012, .012, .2, 5), 0x6b4a2c, 0xc49a62, at(.2, .13, .1)], [new THREE.TorusGeometry(.032, .008, 5, 12, 4.4), 0x8a949c, 0xdfe6ea, at(-.2, .05, .06, 1, 1, 1, 1.2, .4)]]);
geo.fallen = build([...log(3, .3, 0x453527, 0x7d6145), [S(10, 6), 0x5a6a2e, 0x78863e, at(-.6, .2, .02, .6, .12, .24)], [S(10, 6), 0x5a6a2e, 0x78863e, at(.75, .22, -.05, .4, .1, .2)], [Cy(.04, .07, .5, 6), 0x5b4330, 0x7d6145, at(.3, .35, .16, 1, 1, 1, .6, 0, .3)], [Cy(.03, .06, .45, 6), 0x5b4330, 0x7d6145, at(-.9, .2, .35, 1, 1, 1, 1.2, 0, -.3)]].map(([g, a, b, f]) => [g, a, b, o => { f(o); o.position.y += .26; }]));
geo.mound = build([[S(12, 8), 0x4a3a28, 0x7a6248, at(0, -.02, 0, .5, .2, .45)], ...Array.from({ length: 7 }, (_, i) => [S(6, 5), 0x4a3a28, 0x8a7256, at(Math.cos(i) * .5, .02, Math.sin(i) * .45, .07)])]);
geo.barkpatch = build([[new THREE.CylinderGeometry(.235, .26, .6, 12, 1, true, -.9, 1.8), 0xc58a58, 0xe8c49a, at(0, 1.05, 0)], [new THREE.TorusGeometry(.12, .02, 5, 12, 4), 0xe8dfcf, 0xf6efe2, at(0, .77, .25, 1, 1, 1, 0, .2, .4)]]);
geo.axe = build(AXE()); geo.hill = build([[Cy(.34, .42, .5, 14), 0x4a3828, 0x6b5138, at(0, .2, 0)], [Cy(.33, .33, .02, 14), 0xb38b5b, 0xd8b27c, at(0, .46, 0)], [new THREE.TorusGeometry(.2, .008, 4, 18), 0x8a6238, 0x8a6238, at(0, .47, 0, 1, 1, 1, 1.57)], [new THREE.TorusGeometry(.1, .008, 4, 14), 0x8a6238, 0x8a6238, at(0, .47, 0, 1, 1, 1, 1.57)]]);

// ---------- Lägret ----------
export function hammock() { // längs lokal x
  const g = new THREE.Group(), L = 1.35, P = [], K = [], I = [], n = 18, m = 8, sag = x => .62 + (x / L) ** 2 * .5;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = (i / n * 2 - 1) * L, e = 1 - Math.abs(x / L) ** 4 * .85, z = (j / m * 2 - 1); P.push(x, sag(x) + z * z * .32 * e, z * .52 * e); C.set([0xd9c49a, 0x9d3a28, 0xd9c49a, 0x3f6a6a][j % 4 | 0]).multiplyScalar(.82 + .18 * z * z); K.push(C.r, C.g, C.b); if (i < n && j < m) { const v = i * (m + 1) + j; I.push(v, v + 1, v + m + 1, v + 1, v + m + 2, v + m + 1); } }
  const q = yta(P, { color: [K, 3] }, I); q.computeVertexNormals(); g.add(mesh(q, M.prop));
  const rope = [-1, 1].flatMap(s => [-1, 0, 1].map(z => { const a = V(s * L, 1.12 + Math.abs(z) * .05, z * .07), b = V(s * 2.4, 1.75, 0); return [Cy(.013, .013, a.distanceTo(b), 5), 0x9a8a68, 0xc4b48c, mellan(a, b)]; })); rope.push(...[-1, 1].map(s => [new THREE.TorusGeometry(.2, .028, 6, 14), 0x9a8a68, 0xc4b48c, at(s * 2.47, 1.75, 0, 1, 1, 1, 1.57)])); g.add(mesh(build(rope), M.prop)); return g;
}
export function campfire() {
  const g = new THREE.Group(), st = new THREE.Group(), pit = []; W.setSeed(9); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; pit.push([warp(new THREE.IcosahedronGeometry(.16, 1), .6, 3), 0x4f4b46, 0x97918a, at(Math.cos(a) * .56, .06, Math.sin(a) * .56, 1, .8, 1, 0, a, 0)]); } pit.push([Cy(.5, .5, .02, 16), 0x2a2420, 0x2a2420, at(0, .02, 0)]); g.add(mesh(build(pit), M.rock));
  const logs = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; logs.push([Cy(.045, .06, .75, 7), 0x2c211a, 0x8a6a4a, o => { o.position.set(Math.cos(a) * .17, .26, Math.sin(a) * .17); o.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a) * .55, 1, -Math.sin(a) * .55).normalize()); }]); } st.add(mesh(build(logs), M.solid));
  const seat = log(1.7, .2); g.add(...[[0, 1.9, .25], [-1.75, .7, 1.3]].map(([x, z, r]) => { const q = mesh(build(seat), M.trunk); q.position.set(x, .16, z); q.rotation.y = r; return q; }));
  const fl = []; for (let i = 0; i < 5; i++) { const s = flamma(Math.cos(i * 1.26) * .12, .12, Math.sin(i * 1.26) * .12); fl.push(s); st.add(s); }
  const gl = glow(0xff8a35, 5.5, .4); gl.position.y = .6; st.add(gl); g.add(st); st.visible = false; return { g, lit: st, fl, gl };
}
// en eldslåga, och hur en rad lågor fladdrar. w och h: hur stora de är
const flamma = (x, y, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.center.set(.5, .06); s.position.set(x, y, z); return s; };
export const fladdra = (fl, t, w, h) => fl.forEach((f, i) => { const s = 1 + .22 * Math.sin(t * (8 + i) + i * 2); f.scale.set(w * (2 - s), h * s, 1); f.material.rotation = Math.sin(t * 5 + i) * .09; });
export const glow = (c, s, o = .6) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); q.scale.setScalar(s); return q; };
export function cabin() { // delar som tänds en i taget. Framsida mot +z
  W.setSeed(31); const g = new THREE.Group(), w = 2.4, d = 1.85, r = .145, part = {}, add = (k, l, m = M.solid) => { const p = part[k] ||= new THREE.Group(); p.visible = false; g.add(p); l && p.add(mesh(build(l), m)); return p; };
  const f = []; for (let i = 0; i < 40; i++) { const t = i / 40 * 4, s = t | 0, u = (t - s) * 2 - 1, [x, z] = [[u, -1], [1, u], [-u, 1], [-1, -u]][s]; f.push([warp(new THREE.IcosahedronGeometry(.27, 1), .5, 3), 0x55514b, 0xa39d93, at(x * w, .08, z * d, 1, .85, 1, 0, i, 0)]); } for (let i = 0; i < 12; i++) f.push([B(.38, .07, d * 2), 0x7a5a3a, i % 2 ? 0xa67f55 : 0x946e48, at(-w + .2 + i * .4, .25, 0)]); f.push([warp(new THREE.BoxGeometry(1.2, .2, .6, 5, 2, 3), .3, 2), 0x55514b, 0x9d978d, at(-.7, .06, d + .5)]); add('grund', f, M.rock);
  const wl = [], lg = (x0, x1, y, z, ax) => { const l = x1 - x0, c = rnd() * .12, a = C.set(0x5e4029).offsetHSL(0, 0, c * .4).getHex(), b = C.set(0x9a7048).offsetHSL(0, 0, c * .5).getHex(); wl.push(...log(l, r, a, b).map(([q, m, n, h]) => [q, m, n, o => { h(o); if (ax) { o.position.applyAxisAngle(V(0, 1, 0), 1.5708); o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 1.5708)); o.position.x += z; o.position.z -= (x0 + x1) / 2; } else { o.position.x += (x0 + x1) / 2; o.position.z += z; } o.position.y += y; }])); };
  const n = 9, D0 = -1.25, D1 = -.2; for (let i = 0; i < n; i++) { const y = .42 + i * .265; lg(-w - .3, w + .3, y, -d); if (i < 7) { lg(-w - .3, D0, y, d); lg(D1, w + .3, y, d); } else lg(-w - .3, w + .3, y, d); for (const s of [-1, 1]) lg(-d - .3, d + .3, y + .13, s * w, 1); } const top = .42 + n * .265; for (let i = 0; i < 6; i++) { const y = top + .1 + i * .265, h = d * (1 - (i + .3) / 6.6); for (const s of [-1, 1]) lg(-h, h, y, s * w, 1); } add('vaggar', wl, M.trunk);
  const rf = [], rise = 1.75, sl = Math.atan2(rise, d + .1), len = Math.hypot(rise, d) + .75; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, off = len * (1 - t); for (let k = 0; k < 14; k++) { const X = -w - .45 + (k + .5) * (w * 2 + .9) / 14, j = rnd() * .1; rf.push([B((w * 2 + .9) / 14 * 1.08, .15 + rnd() * .05, len / 6 + .24 + j), rnd() < .5 ? 0x7d6a3a : 0x6e5f36, rnd() < .5 ? 0xc4a862 : 0xae9655, o => { o.position.set(X, top + .12 + rise - Math.sin(sl) * off + .16, s * Math.cos(sl) * off); o.rotation.x = s * (sl - .06); }]); } } for (let k = 0; k < 11; k++) rf.push([Cy(.2, .2, .56, 9), 0x7d6a3a, 0xcbb06c, at(-w - .2 + k * .48, top + rise + .22, 0, 1, 1, 1, 0, 0, 1.5708 + (rnd() - .5) * .06)]); for (let k = 0; k < 7; k++) rf.push([S(8, 6), 0x5a6a2e, 0x7c8a42, at(-1.8 + rnd() * 3.6, top + rise * (.35 + rnd() * .4), (rnd() < .5 ? 1 : -1) * (.75 + rnd() * .4), .3, .13, .3, .7)]); add('tak', rf, M.trunk);
  const ch = []; for (let i = 0; i < 17; i++) for (let k = 0; k < 5; k++) { const a = k * 1.2566 + i * .63, q = i < 7 ? .4 : .29; ch.push([warp(new THREE.IcosahedronGeometry(.23, 1), .5, 3), 0x5b5751, rnd() < .5 ? 0xa8a298 : 0x8f897f, at(w + .55 + Math.cos(a) * q, .1 + i * .285, -.5 + Math.sin(a) * q, 1, .8, 1, 0, a, 0)]); } add('skorsten', ch, M.rock);
  const dr = [[B(1.05, 1.9, .1), 0x5a3a22, 0x8a5c36, at(-.725, 1.24, d + .02)], [B(.12, 2.05, .3), 0x4a3020, 0x7a5636, at(D0, 1.28, d)], [B(.12, 2.05, .3), 0x4a3020, 0x7a5636, at(D1, 1.28, d)], [B(1.3, .14, .32), 0x4a3020, 0x7a5636, at(-.725, 2.3, d)], [S(8, 6), 0xc9a24a, 0xf0d27a, at(-.35, 1.2, d + .12, .05)], [B(.9, .06, .03), 0x2c2a2a, 0x4a4848, at(-.8, 1.7, d + .08)], [B(.9, .06, .03), 0x2c2a2a, 0x4a4848, at(-.8, .75, d + .08)]]; const win = (x, y, z, ry) => { const m = f => o => { f(o); o.position.applyAxisAngle(V(0, 1, 0), ry).add(V(x, y, z)); o.rotation.y = ry; }; for (const [a, b, X, Y] of [[.1, 1, -.45, 0], [.1, 1, .45, 0], [1.05, .1, 0, .48], [1.15, .12, 0, -.48], [.05, .9, 0, 0], [.85, .05, 0, 0]]) dr.push([B(a, b, .16), 0x5a3a22, 0xa67f55, m(at(X, Y, 0))]); }; win(1.05, 1.5, d + .12, 0); win(w + .13, 1.5, .55, 1.5708); const dp = add('dorr', dr, M.solid);
  const gm = new THREE.MeshBasicMaterial({ color: 0xffb54d }); part.glas = []; for (const [x, y, z, ry] of [[1.05, 1.5, d + .11, 0], [w + .12, 1.5, .55, 1.5708]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.82, .88), gm); q.position.set(x, y, z); q.rotation.y = ry; dp.add(q); const h = glow(0xffa040, 2.4, .35); h.position.set(x + (ry ? .3 : 0), y, z + (ry ? 0 : .3)); dp.add(h); part.glas.push(h); } part.gm = gm;
  const fp = add('flojel', [[Cy(.03, .03, .9, 6), 0x2c2a2a, 0x5a5858, at(-w + .1, top + rise + .75, 0)]]); part.vane = node(fp, -w + .1, top + rise + 1.15, 0); const s1 = mesh(itemGeo.stjarna, M.hero); s1.position.y = -.05; const s2 = mesh(itemGeo.fjader); s2.rotation.z = 1.9; s2.position.set(-.1, .25, 0); s2.scale.setScalar(1.3); const s3 = glow(0xffdc80, 2, .5); s3.position.y = .25; part.vane.add(s1, s2, s3);
  part.smoke = V(w + .55, 5.2, -.5); return { g, part };
}
export function chest() { const g = new THREE.Group(), w = [0x6b4526, 0xa8733f], m = [0x3a3634, 0x77706a], band = x => [B(.07, .4, .62), ...m, at(x, .24, 0)];
  g.add(mesh(build([[B(.95, .38, .58), ...w, at(0, .24, 0)], band(-.36), band(.36), [B(.16, .16, .05), 0xc9a24a, 0xf0d27a, at(0, .34, .31)], ...[-1, 1].flatMap(a => [-1, 1].map(b => [B(.1, .1, .1), ...w, at(a * .4, .03, b * .22)]))]), M.solid));
  const lid = new THREE.Group(); lid.position.set(0, .43, -.29); const c = x => [Cy(.305, .305, .075, 14), ...m, at(x, 0, .29, 1, 1, 1, 0, 0, 1.5708)]; lid.add(mesh(build([[Cy(.29, .29, .95, 14), ...w, at(0, 0, .29, 1, 1, 1, 0, 0, 1.5708)], c(-.36), c(.36)]), M.solid)); g.add(lid); g.scale.setScalar(1.15); return { g, lid }; }
export function lanterns() { const g = new THREE.Group(), gl = [], on = []; for (const [x, z] of [[-2.8, -3.2], [2.2, 3.6], [-7.6, 3], [8.6, -3]]) { const p = mesh(build([[Cy(.05, .07, 1.9, 7), 0x4a3828, 0x7a6248, at(0, .85, 0)], [Cy(.03, .03, .5, 6), 0x4a3828, 0x7a6248, at(.2, 1.75, 0, 1, 1, 1, 0, 0, 1.5708)], [Cy(.13, .05, .1, 7), 0x3a2c20, 0x6a5238, at(.38, 1.62, 0)], [Cy(.1, .13, .04, 7), 0x3a2c20, 0x6a5238, at(.38, 1.24, 0)]]), M.solid); const s = new THREE.Mesh(itemGeo.svamp, new THREE.MeshBasicMaterial({ vertexColors: true })); s.scale.setScalar(.7); s.position.set(.38, 1.27, 0); const q = glow(0x5fffe6, 2.6, .5); q.position.set(.38, 1.45, 0); p.add(s, q); on.push(s, q); gl.push(q); p.position.set(x, W.heightAt(x, z), z); g.add(p); } g.visible = false; return { g, gl, on }; }

// ---------- Ruinen, stolplyktorna, det gamla trädet, Stora lyktan och silverkorpen ----------
const sten = (r, w = .55, d = 1) => warp(new THREE.IcosahedronGeometry(r, d), w, 3);
export function ruin() { // samma mått som stugan, framsida mot +z
  W.setSeed(77); const g = new THREE.Group(), w = 2.4, d = 1.85, st = [], tr = [], gr = [[0x77726a, 0xc4bdb0], [0x827d73, 0xd2cbbc], [0x6a6c5c, 0x9ea582]];
  const wall = (x0, z0, x1, z1, h) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .4); for (let i = 0; i <= n; i++) { const t = i / n, H = h(t) * (.8 + rnd() * .4); for (let y = 0; y * .27 < H; y++) { const top = (y + 1) * .27 >= H, c = gr[top && rnd() < .5 ? 2 : rnd() * 2 | 0], o = y % 2 ? .5 / n : 0; st.push([sten(.255), ...c, at(lerp(x0, x1, t + o) + (rnd() - .5) * .07, .08 + y * .27, lerp(z0, z1, t + o) + (rnd() - .5) * .07, 1.05, .78, 1, 0, rnd() * 6, 0)]); if (top && rnd() < .45) st.push([S(8, 6), 0x55652c, 0x7c8a42, at(lerp(x0, x1, t), .22 + y * .27, lerp(z0, z1, t), .2, .07, .19)]); } } };
  wall(-w, -d, w, -d, t => 1.55 - 1.25 * Math.sin(t * 2.7) ** 2 + (t > .85 ? .5 : 0)); wall(-w, -d, -w, d, t => 1.5 * (1 - t) ** 1.4 + .28); wall(w, -d, w, d, t => .95 * (1 - t) + .22 + (t > .85 ? .45 : 0)); wall(-w, d, -1.45, d, t => .62 - t * .2); wall(0, d, w, d, t => .34 + t * .5);
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.283, q = 1.15 + rnd() * .35; st.push([sten(.1 + rnd() * .14), ...gr[rnd() * 3 | 0], at(Math.cos(a) * w * q, .05, Math.sin(a) * d * q, 1, .75, 1, 0, rnd() * 6, 0)]); }
  for (let i = 0; i < 9; i++) st.push([sten(.34, .4), 0x4a463e, 0x7d766a, at(-1.7 + (i % 5) * .85 + rnd() * .3, .02, -1 + (i / 5 | 0) * 1.1 + rnd() * .4, 1, .16, .9, 0, rnd() * 6, 0)]);
  // dörrkarm där ena stolpen gett vika, och fallna takbjälkar
  const old = [0x2e2822, 0x6f6152]; tr.push([B(.2, 1.95, .2), ...old, at(-1.42, .95, d, 1, 1, 1, 0, .1, .05)], [B(.2, 1.15, .2), ...old, at(-.03, .55, d, 1, 1, 1, .1, 0, -.14)], [B(1.75, .17, .22), ...old, at(-.8, 1.55, d + .04, 1, 1, 1, 0, 0, -.5)], [Cy(.1, .13, 3.5, 8), ...old, at(-1.05, .85, -.55, 1, 1, 1, .95, .35, .25)], [Cy(.09, .12, 3, 8), ...old, at(.75, .6, -.75, 1, 1, 1, 1.15, -.5, 0)], [Cy(.08, .11, 2.6, 8), ...old, at(.2, .3, .35, 1, 1, 1, 1.45, 1.1, 0)]);
  const vagg = new THREE.Group(); vagg.add(mesh(build(st), M.rock), mesh(build(tr), M.trunk)); for (const [x, z, q] of [[-2, -1.2, .75], [1.7, -1.3, .85], [.3, -1.45, .6], [2.75, 1.7, .7], [-2.9, .4, .75], [-.2, .5, .5]]) { const m = mesh(geo.fern, M.fern); m.position.set(x, .02, z); m.scale.setScalar(q); m.rotation.y = x * 3; m.castShadow = false; vagg.add(m); } for (const [x, y, z, q] of [[-2.45, .75, -1.75, .5], [2.35, .1, -2.15, .55]]) { const m = mesh(geo.bush, M.bush); m.position.set(x, y, z); m.scale.setScalar(q); vagg.add(m); }
  const ch = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) { if (i > 5 && (k + i) % 5 < i - 5) continue; const a = k * 1.2566 + i * .63, q = i < 7 ? .4 : .3; ch.push([sten(.24, .5), ...gr[i > 6 ? 2 : k % 2], at(w + .55 + Math.cos(a) * q, .1 + i * .275, -.5 + Math.sin(a) * q, 1, .8, 1, 0, a, 0)]); } ch.push([B(.5, .42, .1), 0x14110f, 0x1c1815, at(w + .1, .42, -.5, 1, 1, 1, 0, 1.57, 0)], [S(9, 6), 0x55652c, 0x7c8a42, at(w + .6, 1.95, -.6, .34, .1, .3)]); const skorsten = mesh(build(ch), M.rock);
  // tre högar bråte att lyfta på, framför muren
  const hog = [
    [[B(1.15, .07, .3), ...old, at(0, .22, 0, 1, 1, 1, .1, .5, .1)], [B(1, .07, .26), 0x3a3028, 0x85735e, at(.05, .32, .05, 1, 1, 1, -.1, -.5, .05)], [B(.9, .07, .24), ...old, at(-.1, .13, .1, 1, 1, 1, 0, 1.3, 0)]],
    [[sten(.34), ...gr[0], at(0, .2, 0, 1.1, .75, 1)], [sten(.25), ...gr[1], at(.36, .15, .12, 1, .8, 1)], [sten(.22), ...gr[2], at(-.3, .14, .16)], [sten(.2), ...gr[1], at(.08, .48, .03)]],
    [[Cy(.13, .15, 1.25, 9), ...old, at(0, .3, .05, 1, 1, 1, 0, .3, 1.45)], [sten(.24), ...gr[0], at(-.35, .13, .2)], [B(.7, .06, .5), 0x3f3a35, 0x7b746a, at(.2, .13, .12, 1, 1, 1, .12, .4, 0)]],
  ].map((l, i) => { const m = mesh(build(l), i === 1 ? M.rock : M.prop); m.position.set(...[[-2.2, 0, d + .85], [.55, 0, d + .8], [2.15, 0, d + .85]][i]); m.b = m.position.clone(); m.k = 0; g.add(m); return m; });
  g.add(vagg, skorsten); return { g, vagg, skorsten, hog };
}
export function kallor() { // stenar runt bäckarnas källor
  W.setSeed(63); const g = new THREE.Group(); for (const s of W.STREAMS) { const [x, z] = s.p[0], [x1, z1] = s.p[2], a = Math.atan2(z1 - z, x1 - x), l = []; if (Math.hypot(W.HAX.x - x, W.HAX.z - z) < 12 || W.LAKES.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1)) continue; for (let i = 0; i < 15; i++) { const b = a + Math.PI + (i / 14 - .5) * 3.5, R = 1.5 + (i % 3) * .32, X = x + Math.cos(b) * R, Z = z + Math.sin(b) * R, q = .5 + rnd() * .55; l.push([sten(1, .7, 2), 0x67635b, i % 3 ? 0xa8a296 : 0x8a9468, at(X, W.heightAt(X, Z) + q * .25, Z, q, q * .8, q, 0, rnd() * 6, 0)]); } for (let i = 0; i < 6; i++) { const X = x + Math.cos(a) * (.1 + i * .22) + (rnd() - .5) * 2, Z = z + Math.sin(a) * (.1 + i * .22) + (rnd() - .5) * 2, q = .28 + rnd() * .25; l.push([sten(1, .7, 1), 0x5d5a53, 0x99938a, at(X, s.y[0] + .02, Z, q, q * .7, q, 0, rnd() * 6, 0)]); } g.add(mesh(build(l), M.rock)); } return g; }
export const stolplykta = () => { const g = new THREE.Group(); geo.kopp ||= build([[Cy(.17, .08, .13, 9), 0x3a2c20, 0x7a6248, at(0, 1.2, 0)], [new THREE.TorusGeometry(.17, .022, 5, 12), 0x9a8a68, 0xb8a780, at(0, 1.26, 0, 1, 1, 1, 1.57)]]); const s = new THREE.Mesh(itemGeo.svamp, new THREE.MeshBasicMaterial({ vertexColors: true })), q = glow(0x5fffe6, 2.8, .5); s.scale.setScalar(.85); s.position.set(0, 1.22, 0); q.position.y = 1.45; g.add(mesh(geo.kopp, M.solid), s, q); g.gl = q; return g; };
export function gammaltTrad() { // dött träd med korpens bo i toppen
  W.setSeed(41); const l = trunk(6.4, .46, 0x4a4640, 0x8d877c, .9), gren = [0x4a4640, 0x9a9488], arm = (y, a, L, up, r) => l.push([Cy(.02, r, L, 6), ...gren, o => { o.position.set(Math.cos(a) * L * .4, y + L * up * .42, Math.sin(a) * L * .4); o.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), up, Math.sin(a)).normalize()); }]);
  for (const q of [[2.1, .3, 1.5, .5, .1], [2.7, 2.4, 1.9, .55, .11], [3.3, 4.4, 1.7, .6, .1], [3.9, 1.2, 1.5, .7, .09], [4.3, 3.4, 1.4, .8, .08], [4.6, 5.4, 1.2, .9, .08], [2.5, 5.6, .8, .2, .06]]) arm(...q);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, R = .3 + (i % 4) * .055; l.push([Cy(.012, .018, .55, 4), 0x3f3226, i % 7 ? 0x7d6850 : 0xdbe8f2, at(Math.cos(a) * R, 4.75 + (i % 5) * .05, Math.sin(a) * R, 1, 1, 1, 1.5708 + (rnd() - .5) * .5, 0, a + (rnd() - .5) * .6)]); }
  const g = new THREE.Group(); g.add(mesh(build(l), M.trunk)); const q = glow(0xcfe6ff, 2.4, .5); q.position.set(.5, 5.3, .5); g.add(q); return { g, gl: q };
}
export function storaLyktan() {
  W.setSeed(52); const g = new THREE.Group(), l = [], c = [[0x4b4944, 0x8f8a80], [0x55524c, 0xa39d92], [0x4a4c44, 0x7f8570]];
  for (let y = 0, i = 0; y < 5; y += .33, i++) { const R = y < .6 ? 1.45 - y * .35 : lerp(.98, .68, (y - .6) / 4.4), n = Math.round(R * 6.283 / .52); for (let k = 0; k < n; k++) { const a = (k + (i % 2) * .5) / n * 6.283; l.push([warp(new THREE.BoxGeometry(.56, .35, .42, 2, 2, 2), .22, 2), ...c[y < 1.2 && rnd() < .5 ? 2 : rnd() * 2 | 0], at(Math.cos(a) * R, y + .12, Math.sin(a) * R, 1, 1, 1, 0, -a + 1.5708, 0)]); } }
  l.push([Cy(1.05, .8, .28, 12), 0x5a574f, 0xaaa498, at(0, 5.2, 0)], [Cy(.62, .4, .34, 12), 0x2e2b2a, 0x6d6862, at(0, 5.5, 0)], [Cy(.02, 1.25, .8, 8), 0x3c4a44, 0x7d9484, at(0, 7.5, 0)], [Cy(1.27, 1.27, .1, 8), 0x3a3634, 0x77706a, at(0, 7.08, 0)]); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; l.push([Cy(.09, .11, 1.8, 7), 0x55524c, 0xa39d92, at(Math.cos(a) * .85, 6.2, Math.sin(a) * .85)]); } for (let i = 0; i < 9; i++) { const a = rnd() * 6.283; l.push([S(8, 6), 0x55652c, 0x7c8a42, at(Math.cos(a) * 1.35, .1 + rnd() * .4, Math.sin(a) * 1.35, .3, .12, .3)]); }
  g.add(mesh(build(l), M.trunk)); const s = mesh(itemGeo.stjarna); s.position.set(0, 7.75, 0); s.scale.setScalar(1.2); s.rotation.y = .785; g.add(s); const run = []; for (let i = 0; i < 3; i++) { const q = glow(0x66ffd9, 1, .3); q.position.set(.75, 1.5 + i * 1.15, .75); g.add(q); run.push(q); }
  const lit = new THREE.Group(), fl = []; for (let i = 0; i < 6; i++) { const q = flamma(Math.cos(i) * .2, 5.6, Math.sin(i) * .2); fl.push(q); lit.add(q); } const gl = glow(0xffb84a, 11, .6), g2 = glow(0xfff0b8, 4, .8); gl.position.y = g2.position.y = 6.3; lit.add(gl, g2);
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, .5, 26, 18, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.uT }, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float t; void main(){ gl_FragColor=vec4(1.,.8,.42,pow(1.-h,1.4)*(.22+.05*sin(t*2.))); }' })); bm.position.y = 19.5; lit.add(bm); lit.visible = false; g.add(lit); return { g, lit, fl, gl, run };
}
export const nystan = () => [[S(18, 13), 0x7a1712, 0xe04a34, at(0, 0, 0, .17)], ...[0, 1, 2, 3, 4, 5].map(i => [new THREE.TorusGeometry(.162, .016, 5, 22), 0xa82a1e, 0xff7a5c, at(0, 0, 0, 1, 1, 1, i * .9, i * 1.3, 0)]), [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.12, -.1, .05), V(.24, -.16, .1), V(.33, -.15, .02), V(.42, -.17, .09)]), 14, .012, 5), 0xa82a1e, 0xff7a5c]];
export const vante = () => [[S(16, 12), 0x24504c, 0x6ab0a4, at(0, .02, 0, .11, .15, .05)], [S(10, 8), 0x24504c, 0x6ab0a4, at(.11, 0, 0, .045, .08, .04, 0, 0, -.6)], [Cy(.085, .09, .09, 14), 0xb5a582, 0xf4e8cc, at(0, -.14, 0, 1, 1, .6)], [B(.05, .05, .102), 0xb5a582, 0xf4e8cc, at(0, .04, 0, 1, 1, 1, 0, 0, .785)]];
export function cat() { // Sill, kattungen på marknaden
  W.setSeed(21); const r = new THREE.Group(), dk = 0x3e4148, a = 0x6c717c, b = 0xa3a8b2, w = 0xf7f1e6, pk = 0xd99088;
  const rand1 = (z, y) => smooth(.35, .8, Math.sin(z * 62 + Math.abs(y) * 14)), bc = p => { const n = W.noise(p.x * 40 + 7, p.z * 30 + p.y * 20) - .5; return mix(mix(mix(b, a, smooth(-.04, .05, p.y + n * .04)), dk, rand1(p.z + n * .02, p.y) * smooth(-.03, .03, p.y) * .75), w, Math.max(smooth(-.035, -.055, p.y + n * .02), smooth(.1, .13, p.z + n * .02) * smooth(.05, .02, p.y))); };
  const body = part(r, 'kb', 0, .2, 0, () => { const s = skin([[0, 0, .07, .066, .075, .09], [0, -.005, -.07, .07, .075, .1], [0, .05, .13, .046, .056, .05]], .03, [0, .005, 0]); return [paint(s, 32, 26, bc), ...coat(s, 46, .055, .012, () => V(0, -.5, -1), bc), [new THREE.TorusGeometry(.056, .011, 7, 22), 0x1f6a64, 0x5fd0be, at(0, .062, .145, 1.02, 1.02, 1, -.8)], [S(8, 7), 0xc9a24a, 0xffe08a, at(0, .016, .196, .016)]]; }, () => .014);
  const hc = p => { const n = W.noise(p.x * 50 + 3, p.y * 40) - .5, st = smooth(.4, .9, Math.sin(p.x * 95 + 1.57)) * smooth(.06, .085, p.y); return mix(mix(mix(b, a, smooth(0, .08, p.y + n * .03)), dk, st * .8), w, Math.max(smooth(.02, 0, p.y + n * .012) * smooth(.01, .04, p.z), smooth(.018, .008, Math.abs(p.x)) * smooth(.05, .07, p.z) * smooth(.09, .06, p.y))); };
  const head = part(body, 'kh', 0, .1, .17, () => { const s = skin([[0, .04, 0, .083, .074, .076], [-.034, .018, .036, .04, .034, .04], [.034, .018, .036, .04, .034, .04], [0, .018, .07, .026, .02, .022]], .012, [0, .03, .02]); return [paint(s, 32, 24, hc), ...coat(s, 22, .042, .011, p => V(p.x * 5, -.4, -.6), hc, p => p.z < .02), [S(8, 6), pk, 0xeaa8a0, at(0, .029, .094, .0095, .0065, .006)], ...[-1, 1].map(q => [new THREE.TorusGeometry(.0085, .0018, 4, 8, 2.6), 0x4a3438, 0x4a3438, at(q * .008, .015, .091, 1, .8, 1, 0, q * .5, 3.4)]),
    ...[-1, 1].flatMap(q => [[Co(.036, .075, 9), dk, a, at(q * .052, .118, -.005, 1, 1, .5, -.05, 0, q * -.3)], [Co(.022, .052, 8), pk, 0xeaa8a0, at(q * .051, .113, .006, 1, 1, .4, -.05, 0, q * -.3)], ...[0, 1, 2].map(i => [Cy(.0008, .0013, .075, 3), 0xf4ece0, 0xf4ece0, at(q * .062, .02 + (i - 1) * .008, .07 - i * .004, 1, 1, 1, 0, q * -.35, q * (1.45 + (i - 1) * .2))])])]; }, p => lerp(.011, .004, smooth(.03, .08, p.z)) * lerp(.06, 1, nara(p, .04, .05, .066, .04)) * (p.y > .1 ? .3 : 1));
  const eyes = part(head, 'ke', 0, 0, 0, () => [-1, 1].flatMap(q => eyeset(q, .038, .05, .062, .0185, .45, [0x4a6a1c, 0xc8e070])), null, M.oga), lids = part(head, 'kl', 0, 0, 0, () => [-1, 1].flatMap(q => lidset(q, .038, .05, .062, .0185, .45, 0x8a8f9a, 0x26282e))); lids.visible = false; eyes.children.concat(lids.children).forEach(m => m.castShadow = false);
  const tail = part(body, 'kt', 0, .04, -.15, () => { const tc = t => t > .82 ? hue(w) : mix(a, dk, smooth(.3, .8, Math.sin(t * 34))), rad = t => .02 + Math.sin(Math.min(1, t + .1) * 2.8) * .008; return [plume([[0, 0, .02], [0, .02, -.06], [0, .1, -.1], [0, .2, -.09], [0, .28, -.12], [0, .32, -.17]], rad, 16, 9, tc).part]; }, () => .012);
  const leg = (x, z, c) => part(r, 'kg' + c + (x > 0), x, .175, z, () => [[Lt([[.018, -.15], [.021, -.09], [c ? .028 : .038, -.01], [.02, .035]], 14), w, a, , 1], [S(12, 8), w, w, at(0, -.158, .012, .024, .018, .032), 1]], p => p.y > -.12 ? .008 : .003);
  // halsduken som Gösta stickar, och det hon bär i munnen
  const duk = part(body, 'kd', 0, 0, 0, () => [[new THREE.TorusGeometry(.066, .024, 10, 26), 0x7a1d19, 0xc8402f, at(0, .064, .142, 1.05, 1, 1, -.8), , 2], [new THREE.TorusGeometry(.06, .018, 8, 26), 0x8a221c, 0xd8503c, at(0, .085, .15, 1.05, 1, 1, -.72), , 2], [S(12, 9), 0x7a1d19, 0xc8402f, at(.022, .012, .206, .024, .021, .018)], ...[[.034, .16, .07, .05], [.004, -.2, .055, .04]].flatMap(([x, rz, L, w]) => [[S(14, 10), 0x7a1d19, 0xc8402f, at(x + Math.sin(rz) * L * .5, .012 - L * .62, .208, w * .5, L * .62, .011, -.1, 0, rz)], [S(10, 7), 0xb8923c, 0xf5e0a0, at(x + Math.sin(rz) * L, .012 - L * 1.12, .212, w * .46, .011, .013, 0, 0, rz)]])], null, M.tyg); duk.visible = false;
  const mun = [vante, nystan].map(f => { const m = mesh(build(f()), M.prop); m.scale.setScalar(f === vante ? .5 : .42); m.position.set(0, -.012, .135); m.visible = false; head.add(m); return m; }); { const m = mesh(geo.pulver, M.prop); m.scale.setScalar(.34); m.position.set(0, -.08, .15); m.visible = false; head.add(m); mun.push(m); } { const m = mesh(itemGeo.luva, M.prop); m.scale.setScalar(.72); m.position.set(0, -.07, .15); m.rotation.set(.35, 0, .25); m.visible = false; head.add(m); mun.push(m); }
  r.scale.setScalar(1.5); return { r, body, head, eyes, lids, tail, duk, mun, legs: [leg(.042, .1, 1), leg(-.042, .1, 1), leg(.046, -.1, 0), leg(-.046, -.1, 0)] };
}
const BLA = { uBla: { value: 0 }, uSyn: { value: 1 } };
export function blahjort() { // samma hjort, med päls som kan bli blå. Kronan lyser starkast, jämnt och utan ljusprickar
  const h = hjort(), q = { rim: .5, mys: 1, bla: 1 }, F = mat({ vertexColors: true, transparent: true }, q), L = mat({ vertexColors: true, transparent: true }, { ...q, pals: 150 }), K = mat({ vertexColors: true, transparent: true }, { ...q, krona: 1 }); h.u = BLA; h.pals = [];
  h.r.traverse(o => { if (o.isMesh) o.material = o.material === M.pals ? (h.pals.push(o), L) : o.material === M.oga ? M.oga : o.parent === h.horn ? K : F; }); return h;
}
const HORNSPETS = [[.1, .19, .17], [.2, .3, .08], [.38, .5, .01], [.43, .74, -.03], [.2, .82, .02], [.38, .66, -.22]];
export function hjort() { // hjorten: högrest, med välvd hals, lång man över bringan och stor krona
  W.setSeed(37); const r = new THREE.Group(), dk = 0x4e2c1a, a = 0x86512c, b = 0xc48a50, w = 0xf6e8ce, man = 0x6a3d22, hv = 0x241812;
  const bc = p => { const n = W.noise(p.x * 24 + 5, p.z * 18 + p.y * 14) - .5, f = smooth(.74, .82, W.noise(p.z * 13 + 40, p.y * 15 + (p.x > 0 ? 9 : 0))) * smooth(.02, .08, p.y) * smooth(.22, .08, p.z); return mix(mix(mix(b, a, smooth(-.1, .12, p.y + n * .1)), dk, smooth(.06, .02, Math.abs(p.x) + n * .02) * smooth(.12, .18, p.y) * .75), w, Math.max(f * .6, smooth(-.09, -.15, p.y + n * .04) * .85, smooth(-.4, -.45, p.z))); };
  const body = part(r, 'hjb', 0, .95, 0, () => { const s = skin([[0, .01, .25, .15, .215, .19], [0, .13, .17, .075, .1, .15], [0, .025, .0, .135, .16, .27], [0, .045, -.29, .145, .175, .175]], .05, [0, .02, 0]); return [paint(s, 48, 34, bc), ...coat(s, 90, .09, .019, () => V(0, -.5, -1), bc)]; }, () => .015);
  // halsen: kort päls bak, lång ljusare man fram och ner över bringan
  const hals = part(body, 'hjh', 0, .1, .32, () => {
    const s = skin([[0, -.13, -.05, .12, .17, .14], [0, .05, .045, .09, .14, .105], [0, .2, .1, .064, .12, .078], [0, .34, .165, .052, .085, .062]], .05, [0, .12, .06]), fram = p => smooth(-.03, .07, p.z - p.y * .32), f = p => mix(mix(b, dk, smooth(.03, -.07, p.z - p.y * .32) * .6), mix(hue(b), w, .6), fram(p) * smooth(-.15, .25, p.y)); const lang = (n, L, R, ok, c) => coat(s, n, L, R, p => V(p.x * .9, -1, .06), c, ok);
    return [paint(s, 30, 28, f), ...coat(s, 40, .08, .017, () => V(0, -1, -.25), f, p => fram(p) < .3), ...lang(46, .17, .027, p => fram(p) > .35 && p.y < .3, p => mix(mix(man, b, .35 + smooth(-.1, .2, p.y) * .4), w, fram(p) * .35)), ...lang(26, .22, .03, p => p.z > .06 && p.y < .12, p => mix(b, w, .35 + .4 * smooth(.1, .0, Math.abs(p.x))))]; }, () => .014);
  const hc = p => mix(mix(mix(b, a, smooth(-.01, .07, p.y)), dk, smooth(.035, .006, Math.abs(p.x)) * smooth(.01, .06, p.y) * .6), w, Math.max(smooth(-.01, -.04, p.y) * smooth(.0, .08, p.z), smooth(.18, .205, p.z) * smooth(.015, -.02, p.y), smooth(.03, .018, Math.hypot(Math.abs(p.x) - .05, p.y - .072, (p.z - .055) * .8)) * .7));
  const head = part(hals, 'hjd', 0, .395, .215, () => { const s = skin([[0, .03, 0, .07, .073, .088], [0, .004, .1, .045, .048, .09], [0, -.014, .195, .035, .034, .044]], .022, [0, .01, .06]); return [paint(s, 34, 28, hc), ...coat(s, 20, .055, .012, p => V(p.x * 4, -.3, -.8), hc, p => p.z < .01), [S(14, 10), 0x140d0a, 0x3e2e26, at(0, .002, .234, .025, .019, .014)], ...[-1, 1].flatMap(q => [[S(7, 5), 0x080404, 0x080404, at(q * .013, .002, .245, .005, .006, .005)], [lock(V(q * .055, .075, -.035), V(q * .12, .115, -.05), V(q * .185, .1, -.045), .034, .45, V(q * .1, .05, .1)), dk, a], [lock(V(q * .07, .08, -.022), V(q * .12, .112, -.034), V(q * .168, .1, -.034), .021, .4, V(q * .1, .05, .1)), 0xd0a088, 0xf8e2cc]])]; }, p => p.z > .08 ? .003 : .008 * nara(p, .054, .04, .05, .035));
  const eyes = part(head, 'hje', 0, 0, 0, () => [-1, 1].flatMap(q => eyeset(q, .054, .038, .052, .021, .95, [0x1c0d08, 0x6a3a1c])), null, M.oga), lids = part(head, 'hjl', 0, 0, 0, () => [-1, 1].flatMap(q => lidset(q, .054, .038, .052, .021, .95, 0xb07c48, 0x2a140a))); lids.visible = false;
  // kronan: svepande stänger som smalnar av, med sex taggar på varje sida
  const horn = part(head, 'hjk', 0, .085, -.025, () => [-1, 1].flatMap(q => { const t = (P, R, e = .28) => plume(P.map(p => [q * p[0], p[1], p[2]]), k => R * lerp(1, e, k ** 1.3) * (1 + .1 * Math.sin(k * 38)), 22, 8, k => mix(mix(0x5c4330, 0xa98a62, smooth(0, .5, k)), 0xfff0d0, smooth(.55, 1, k))).part, T = HORNSPETS;
    return [t([[.026, 0, 0], [.07, .09, -.05], [.16, .21, -.11], [.265, .35, -.12], [.32, .5, -.07], [.29, .66, -.02], T[4]], .0185), [new THREE.TorusGeometry(.02, .008, 6, 12), 0x5c4330, 0x8a6c4a, at(q * .03, .012, -.004, 1, 1, 1, 1.5, 0, q * -.5)], t([[.045, .05, -.025], [.08, .08, .07], T[0]], .012), t([[.1, .135, -.075], [.165, .17, .01], T[1]], .0115), t([[.225, .3, -.12], [.33, .36, -.05], T[2]], .012), t([[.318, .5, -.07], [.4, .6, -.06], T[3]], .012), t([[.31, .46, -.09], [.37, .54, -.17], T[5]], .0105)]; }), null, M.fur);
  const tail = part(body, 'hjt', 0, .12, -.45, () => [[S(14, 10), a, w, at(0, -.06, -.015, .04, .095, .033, .22), 1]], () => .02);
  // benen har en led, så att de viks när de lyfts
  const sock = p => mix(mix(hue(a), b, .35), w, smooth(-.16, -.24, p.y) * .75), leg = (x, z, c) => { const g = part(body, 'hjg' + c + (x > 0), x, c ? -.05 : -.03, z, () => [plume(c ? [[0, .08, -.02], [0, -.1, .005], [0, -.42, 0]] : [[0, .09, -.01], [0, -.14, .035], [0, -.42, -.085]], k => c ? lerp(.085, .036, smooth(.1, .62, k)) * (k < .08 ? .7 : 1) : lerp(.108, .034, smooth(.12, .8, k)) * (k < .08 ? .7 : 1), 18, 14, k => mix(b, a, .35 + .3 * k)).part], p => p.y > -.25 ? .012 : .005);
    g.k = part(g, 'hjm' + c, 0, -.41, c ? 0 : -.085, () => [plume([[0, .03, 0], [0, -.18, c ? .002 : .014], [0, -.42, c ? .006 : .026]], k => .021 + .017 * smooth(.2, .0, k) + .007 * smooth(.1, .0, Math.abs(k - .86)), 20, 12, k => sock(V(0, .03 - k * .45, 0))).part, ...[-1, 1].map(q => [Co(.021, .07, 9), hv, 0x6a5240, at(q * .013, -.445, c ? .02 : .04, 1, 1, 1.5)])], () => .004); return g; };
  r.scale.setScalar(1.36); return { r, body, hals, head, eyes, lids, horn, tail, y0: .95, legs: [leg(.085, .25, 1), leg(-.085, .25, 1), leg(.088, -.3, 0), leg(-.088, -.3, 0)] };
}
// ben i: rot svänger hela benet, lyft 0-1 viker det
export const hjBen = (d, i, rot, lyft) => { const l = d.legs[i]; l.rotation.x = rot; l.k.rotation.x = (i < 2 ? 1.25 : -.75) * lyft; };
// foten till en punkt: z framåt och y uppåt från höften. Framknät böjs framåt, hasen bakåt. Ger [rot, knä]
export const hjFot = (i, z, y) => { const fr = i < 2, A = fr ? .41 : .419, B = .455, d = Math.min(A + B - .004, Math.max(.16, Math.hypot(z, y))), q = Math.atan2(-z, -y), al = Math.acos((A * A + d * d - B * B) / (2 * A * d)), bo = Math.PI - Math.acos((A * A + B * B - d * d) / (2 * A * B)); return fr ? [q - al, bo + .014] : [q + al - .204, .264 - bo]; };
export function beaver() { // bävrarna vid dammen: sitter upprätt, platt svans
  W.setSeed(31); const r = new THREE.Group(), dk = 0x4a2a16, a = 0x7a4826, b = 0xa8703e, w = 0xd8a878, sv = 0x33281f;
  const bc = p => { const n = W.noise(p.x * 30 + 7, p.z * 24 + p.y * 18) - .5; return mix(mix(b, a, smooth(-.08, .1, p.y + n * .08)), w, smooth(.13, .07, Math.abs(p.x) + n * .03) * smooth(.06, .12, p.z + n * .02) * .8); };
  const body = part(r, 'vb', 0, .27, 0, () => { const s = skin([[0, -.05, -.02, .19, .2, .18], [0, .12, .01, .145, .15, .135]], .04, [0, 0, 0]); return [paint(s, 26, 20, bc), ...coat(s, 46, .09, .022, p => V(0, -1, p.z > .06 ? 0 : -.5), bc)]; }, () => .024);
  const hc = p => { const n = W.noise(p.x * 40 + 2, p.y * 34) - .5; return mix(mix(b, a, smooth(-.02, .1, p.y + n * .05)), w, smooth(.03, -.02, p.y + n * .02) * smooth(.02, .07, p.z) * .85); };
  const head = part(body, 'vh', 0, .25, .03, () => { const s = skin([[0, .05, 0, .128, .115, .12], [-.062, .008, .055, .066, .056, .062], [.062, .008, .055, .066, .056, .062], [0, .028, .115, .05, .04, .046]], .018, [0, .03, .02]); return [paint(s, 28, 22, hc), ...coat(s, 20, .068, .017, p => V(p.x * 5, -.5, -.6), hc, p => p.z < .02),
    [S(14, 10), 0x1d120d, 0x5a3c30, at(0, .058, .158, .03, .021, .016)], ...[-1, 1].map(q => [new THREE.TorusGeometry(.017, .0032, 4, 10, 2.6), 0x3a1c10, 0x3a1c10, at(q * .016, .012, .162, 1, .8, 1, 0, q * .4, 3.4)]), ...[-1, 1].map(q => [B(.019, .034, .009), 0xf0dca8, 0xfffaf0, at(q * .0105, -.014, .156, 1, 1, 1, -.1)]),
    ...[-1, 1].flatMap(q => [[S(12, 9), dk, a, at(q * .105, .13, -.02, .036, .036, .018, 0, q * .4)], [S(10, 8), 0xb0765a, 0xd09a7c, at(q * .104, .128, -.008, .022, .023, .012, 0, q * .4)]]), ...[-1, 1].flatMap(q => [0, 1, 2].map(i => [Cy(.001, .0016, .09, 3), 0xf0e0cc, 0xf0e0cc, at(q * .09, .02 + (i - 1) * .011, .12 - i * .005, 1, 1, 1, 0, q * -.35, q * (1.45 + (i - 1) * .2))]))]; }, p => lerp(.02, .006, smooth(.03, .11, p.z)) * lerp(.06, 1, nara(p, .068, .072, .1, .042)) * (p.y > .13 ? .4 : 1));
  const eyes = part(head, 've', 0, 0, 0, () => [-1, 1].flatMap(q => eyeset(q, .066, .07, .094, .021, .5, [0x1c0d08, 0x6a3a1c])), null, M.oga), lids = part(head, 'vl', 0, 0, 0, () => [-1, 1].flatMap(q => lidset(q, .066, .07, .094, .021, .5, 0x9a6638, 0x2a140a))); lids.visible = false; eyes.children.concat(lids.children).forEach(m => m.castShadow = false);
  // svansen: platt och rutig som en våffla
  const tail = part(r, 'vt', 0, .07, -.15, () => { const l = [[S(20, 14), sv, 0x5e4c3e, at(0, 0, -.2, .115, .022, .2)], [S(12, 9), dk, a, at(0, .012, -.02, .062, .05, .07)]]; for (let i = 0; i < 7; i++) for (const k of [-1, 1]) l.push([Cy(.0035, .0035, .2 * Math.sin((i + 1) / 8 * 3.14), 4), 0x241b14, 0x241b14, at(0, .021 * Math.sin((i + 1) / 8 * 3.14) + .001, -.04 - i * .05, 1, 1, 1, 0, k * .6, 1.57)]); return l; });
  const arm = q => { const g = part(body, 'va', q * .13, .08, .06, () => [[Lt([[.022, -.15], [.031, -.09], [.042, 0], [.02, .04]], 14), dk, a, , 1], [S(12, 9), 0x2a1a12, 0x4e3626, at(0, -.158, .01, .026, .024, .03)], ...[-1, 0, 1].map(k => [S(7, 5), 0x2a1a12, 0x4e3626, at(k * .015, -.17, .034, .008, .009, .014)])], () => .014); return g; };
  const leg = q => part(r, 'vf', q * .11, .05, .06, () => [[S(16, 12), a, b, at(0, .06, -.02, .075, .085, .1), 1], [S(14, 9), 0x2a1a12, 0x4e3626, at(0, -.025, .07, .046, .022, .085)], ...[-1, 0, 1].map(k => [S(7, 5), 0x2a1a12, 0x4e3626, at(k * .026, -.028, .145, .015, .014, .024)])], () => .015);
  r.scale.setScalar(1.55); return { r, body, head, eyes, lids, tail, legs: [arm(1), arm(-1), leg(1), leg(-1)] };
}
export function raven() { // silverkorpen Flinga
  W.setSeed(8); const r = new THREE.Group(), up = 0x8fa3ba, mid = 0xc3d1df, lj = 0xf3f8fc, mk = 0x5a6d86, nb = [0x2c323c, 0x566070];
  const bc = p => { const n = W.noise(p.x * 40 + 2, p.y * 30 + p.z * 26) - .5; return mix(mix(lj, mid, smooth(-.06, .02, p.y + n * .04)), up, smooth(.03, .085, p.y + n * .04)); };
  const body = part(r, 'rb', 0, .2, 0, () => { const s = skin([[0, 0, -.02, .078, .076, .12], [0, .035, .07, .06, .062, .07], [0, .075, .11, .043, .05, .045]], .025, [0, .01, 0]); return [paint(s, 34, 26, bc), ...coat(s, 90, .075, .017, p => V(p.x * .6, -.35, -1), bc),
    // stjärt
    ...[-2, -1, 0, 1, 2].map(i => [S(8, 6), i % 2 ? up : mk, i % 2 ? lj : mid, at(i * .026, -.005 - Math.abs(i) * .004, -.215 + Math.abs(i) * .012, .021, .006, .1, -.12, i * -.13, 0)])]; }, () => .017);
  const hc = p => { const n = W.noise(p.x * 50 + 7, p.y * 44) - .5; return mix(mid, mix(up, mk, .35), smooth(.0, .055, p.y + n * .03)); };
  const kind = p => mix(hc(p), 0xf2a9a0, Math.exp(-((Math.abs(p.x) - .045) ** 2 + (p.y + .012) ** 2 + (p.z - .035) ** 2) / .0003) * .7); // rosiga kinder
  const head = part(body, 'rh', 0, .125, .125, () => { const s = skin([[0, .012, 0, .056, .054, .06], [0, -.012, -.02, .046, .05, .046]], .012, [0, 0, 0]); return [paint(s, 32, 26, kind), ...coat(s, 34, .05, .012, p => V(p.x * 2, -.4, -1), hc, p => p.z < .02), ...[-.5, 0, .5].map(e => [lock(V(e * .02, .055, .005), V(e * .04, .095, -.02), V(e * .07, .1 - Math.abs(e) * .02, -.07), .01, .6, V(0, 0, 0), 5, 5), up, lj]),
    [lock(V(0, .014, .035), V(0, .022, .085), V(0, -.012, .128), .023, .8, V(0, 0, 0), 7, 7), ...nb], [lock(V(0, -.008, .035), V(0, -.01, .075), V(0, -.016, .108), .015, .8, V(0, 0, 0), 6, 6), nb[0], nb[0]]]; }, p => lerp(.014, .006, smooth(.0, .05, p.z)) * lerp(.08, 1, nara(p, .043, .02, .034, .03)));
  const eyes = part(head, 're', 0, 0, 0, () => [-1, 1].flatMap(q => eyeset(q, .043, .021, .031, .0175, .95, [0x1c4f66, 0x8fe4f0])), null, M.oga), lids = part(head, 'rl', 0, 0, 0, () => [-1, 1].flatMap(q => lidset(q, .043, .021, .031, .0175, .95, 0xb6c6d6, 0x2c323c))); lids.visible = false;
  const pen = (x, z, L, ry, i) => [S(7, 6), i % 2 ? up : mk, i % 2 ? lj : mid, at(x + Math.sin(-ry) * L * .5, -.002 * i, z - Math.cos(ry) * L * .5, .021, .005, L * .56, 0, ry, 0)];
  // hopfälld vinge, och utfälld i två leder
  const fold = [-1, 1].map(q => part(body, 'rf' + q, q * .062, .03, .03, () => [[S(12, 9), up, mid, at(q * .012, .0, -.02, .02, .055, .085, 0, q * -.06, 0)], ...[0, 1, 2, 3, 4].map(i => [S(8, 6), i % 2 ? up : mk, i % 2 ? lj : mid, at(q * (.02 - i * .002), .03 - i * .018, -.09 - i * .012, .009, .02, .125 - i * .008, .06 + i * .03, q * .1, 0)])]));
  const wing = [-1, 1].map(q => { const a = part(body, 'rw' + q, q * .055, .055, .03, () => [[S(12, 8), up, lj, at(q * .1, 0, 0, .13, .016, .035)], ...[0, 1, 2, 3, 4, 5].map(i => pen(q * (.02 + i * .036), .01, .15 + i * .006, q * -.04, i)), ...[0, 1, 2, 3, 4].map(i => [S(7, 6), mid, lj, at(q * (.03 + i * .04), .008, -.045, .025, .006, .05)])]); a.f = part(a, 'rv' + q, q * .21, 0, .005, () => [[S(12, 8), up, lj, at(q * .08, 0, .0, .11, .013, .028)], ...[0, 1, 2, 3, 4, 5, 6].map(i => pen(q * (.015 + i * .028), .005 + i * .002, .17 + i * .008 - (i > 4 ? (i - 4) * .02 : 0), q * (-.06 - i * .17), i))]); return a; });
  const legs = [-1, 1].map(q => part(r, 'rg' + q, q * .035, .14, -.005, () => [[Cy(.018, .01, .05, 7), mid, mid, at(0, -.005, 0)], [Cy(.007, .007, .11, 6), ...nb, at(0, -.08, 0)], ...[-.5, 0, .5, 3.14].map(a => [Cy(.004, .007, .06, 5), ...nb, at(Math.sin(a) * .028, -.135, Math.cos(a) * .028, 1, 1, 1, 1.5708, 0, -a)])]));
  r.scale.setScalar(1.8); return { r, body, head, eyes, lids, fold, wing, legs };
}
itemGeo.boll = build([[S(20, 16), 0x8e1f1a, 0xe2523c, at(0, .17, 0, .17)], [new THREE.TorusGeometry(.168, .013, 6, 26), 0xf3e2bc, 0xfff6de, at(0, .17, 0, 1, 1, 1, .5, .4, 0)]]);
{ const pl = [[B(1.02, .06, .2), 0x5a4028, 0xb08a5c, at(0, .06, 0)], ...[-1, 1].map(i => [B(1.0, .004, .012), 0x4a3420, 0x5a4028, at(0, .092, i * .045)]), ...[-.42, .42].map(x => [Cy(.018, .018, .02, 6), 0x3a3c40, 0x8a9096, at(x, .095, 0)])];
  itemGeo.planka = build(pl); geo.alvstjarna = build([[warp(new THREE.IcosahedronGeometry(.42, 3), .3, 2), 0x55514c, 0x9a958c, at(0, .4, -.1, 1.05, 1, .4)], [stjarna(.082, .035, { depth: .05 }), 0xf2b632, 0xfff3b8, at(0, .4, .06, 2.6, 2.6, 1)]]); geo.stjarnplanka = build([...pl, [stjarna(.082, .035, { depth: .012 }), 0xb08a3c, 0xffe08a, at(.12, .09, 0, 1, 1, 1, -1.57)]]); }
// en urholkad stock: halvt rör med bark utanpå
{ const h = (a, b, L) => { const s = new THREE.Shape(); s.absarc(0, 0, a, Math.PI, 0, false); s.absarc(0, 0, b, 0, Math.PI, true); return new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 12 }); };
  itemGeo.ranna = build([[h(.24, .19, 1), 0x3c2a1c, 0x8a6844, at(0, .24, -.5)], [h(.195, .165, 1.02), ...VED, at(0, .24, -.51)], [Cy(.03, .04, .22, 6), ...BARK, at(.24, .2, .2, 1, 1, 1, 0, 0, -1.1)], [S(7, 5), 0x4a5a24, 0x9aac54, at(.35, .27, .2, .08, .015, .05, 0, .4)], [S(7, 5), 0x3f4a22, 0x78863e, at(-.22, .14, -.22, .05, .07, .16)]]); }
// torkad fisk hänger i stjärten, mitten i origo
export const fisk = (x = 0, y = 0, z = 0, r = 0) => [[S(14, 10), 0x8a6a42, 0xe0c08a, at(x, y - .03, z, .075, .19, .03, 0, r)], [Co(.075, .12, 8), 0x7a5a38, 0xc49c64, at(x, y + .17, z, 1, 1, .3, 0, r)], [Co(.03, .09, 6), 0x7a5a38, 0xb48c58, at(x + Math.cos(r) * .07, y - .02, z - Math.sin(r) * .07, 1, 1, .4, 0, r, -1.9)], [S(8, 6), 0x1a1210, 0x3a2a22, at(x + Math.sin(r) * .027, y - .145, z + Math.cos(r) * .027, .014)], [Cy(.005, .005, .16, 4), 0xb8a780, 0xd8cca4, at(x, y + .29, z)]];
itemGeo.torkfisk = build(fisk());
{ const L = [[S(16, 12), 0x8a2f24, 0xe0694e, at(0, .07, .13, .075, .07, .15)], [S(12, 9), 0xb5a582, 0xf8ecd0, at(0, .075, .235, .062, .058, .06)], [S(12, 9), 0xb5a582, 0xf8ecd0, at(0, .1, -.02, .074, .074, .07)]]; for (let i = 0; i < 6; i++) L.push([Cy(.077, .077, .052, 18), ...(i % 2 ? [0xb5a582, 0xf8ecd0] : [0x8a2f24, 0xe0694e]), at(0, .16 + i * .05, -.01)]); L.push([new THREE.TorusGeometry(.078, .018, 7, 20), 0xb5a582, 0xfff6de, at(0, .455, -.01, 1, 1, 1, 1.57)]); itemGeo.strumpa = build(L); }
// den lilla stickade mössan: origo mitt i kanten, öronen får plats utanför
{ const rod = [0x8e1c16, 0xd8402c], vit = [0xb5a582, 0xfff6de], L = [[S(26, 16), ...rod, at(0, .035, 0, .104, .118, .104)], [new THREE.TorusGeometry(.094, .025, 9, 28), ...vit, at(0, .012, 0, 1, 1, 1, 1.5708)], [new THREE.TorusGeometry(.086, .0125, 7, 26), ...vit, at(0, .092, 0, 1, 1, 1, 1.5708)], [S(14, 11), ...vit, at(0, .172, 0, .044)]]; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; L.push([S(6, 5), ...vit, at(Math.sin(a) * .114, .012, Math.cos(a) * .114, .0095, .025, .0095)]); if (i % 2) L.push([S(7, 6), ...vit, at(Math.sin(a * 1.9) * .034, .172 + Math.cos(a * 2.7) * .03, Math.cos(a * 1.9) * .034, .02)]); } itemGeo.luva = build(L); }
itemGeo.tjara = build([[Cy(.15, .17, .27, 16), 0x3a2a1c, 0x8a6442, at(0, .135, 0)], ...[.05, .22].map(y => [new THREE.TorusGeometry(.162, .013, 6, 24), 0x2a2c30, 0x6a7078, at(0, y, 0, 1, 1, 1, 1.57)]), [Cy(.135, .135, .02, 18), 0x08080a, 0x2a2622, at(0, .272, 0)], [S(10, 8), 0x0a0a0c, 0x34302a, at(.1, .2, .125, .025, .075, .014)], [S(8, 6), 0x0a0a0c, 0x34302a, at(.04, .235, .148, .018, .04, .012)], [new THREE.TorusGeometry(.14, .011, 5, 18, Math.PI), 0x6b5a34, 0xc4ac70, at(0, .27, 0, 1, .8, 1, -.45)], [Cy(.014, .017, .34, 7), 0x5a3a22, 0xb08850, at(-.06, .36, -.02, 1, 1, 1, .1, 0, .35)]]);
itemGeo.klocka = build([[new THREE.LatheGeometry([[.004, .3], [.06, .295], [.095, .25], [.11, .17], [.13, .08], [.175, .02], [.18, 0], [.155, .005], [.1, .1], [.004, .2]].map(p => new THREE.Vector2(...p)), 28), 0x8a5f1c, 0xf8d680], [new THREE.TorusGeometry(.128, .008, 5, 26), 0x7a5218, 0xffe6a0, at(0, .095, 0, 1, 1, 1, 1.57)], [S(12, 9), 0x3a3026, 0x8a7a5c, at(0, -.005, 0, .042)], [new THREE.TorusGeometry(.04, .013, 6, 16), 0x7a5218, 0xf0cc74, at(0, .33, 0)], [Cy(.007, .007, .16, 5), 0x7a6a44, 0xd8c690, at(0, -.09, 0)], [S(8, 6), 0x8a3a2a, 0xd8694c, at(0, -.18, 0, .022)]]);
itemGeo.snacka = build([...Array.from({ length: 60 }, (_, i) => { const k = i / 59, a = 1.2 + k * 20, r = .15 * (1 - k) ** .95 + .008, x = -.06 + k ** .8 * .36; return [S(12, 9), i % 6 < 2 ? 0xa8583c : 0xc48a62, i % 6 < 2 ? 0xf0a884 : 0xfff0d8, at(x, .15 + Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .5, r * .72, r * .72)]; }), ...[0, 1, 2, 3, 4].map(i => [Co(.022, .07, 7), 0xc48a62, 0xfff0d8, at(-.06 + i * .012, .15 + Math.cos(i * .7 - .9) * .175, Math.sin(i * .7 - .9) * .175, 1, 1, 1, i * .7 - .9)]), [S(18, 14), 0xc48a62, 0xfff0d8, at(-.12, .125, .05, .13, .125, .11, 0, .4, .2)], [S(18, 14), 0xc8584e, 0xffa890, at(-.15, .115, .1, .085, .095, .08, 0, .3, .25)], [S(12, 9), 0x5a2024, 0x9c4640, at(-.158, .11, .148, .05, .066, .04, 0, .3, .25)]]);
itemGeo.brev = build([[B(.46, .02, .32), 0xd8c190, 0xf6e8c4, at(0, .05, 0, 1, 1, 1, .1, 0, .06)], [B(.4, .015, .27), 0xe9d9ae, 0xfff4d6, at(.03, .075, .02, 1, 1, 1, .06, .3, 0)], ...[0, 1, 2, 3].map(i => [B(.26 - (i % 2) * .06, .004, .014), 0x6a5a8a, 0x6a5a8a, at(.03 - (i % 2) * .03, .1, -.05 + i * .045, 1, 1, 1, .06, .3, 0)])]);
// tecknade ikoner: Alvas ritning av huset
export const ritning = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.rotate(-.06); g.shadowColor = '#0008'; g.shadowBlur = 12; g.fillStyle = '#e9d6a6'; g.beginPath(); g.moveTo(-86, -74); g.lineTo(-20, -80); g.lineTo(88, -72); g.lineTo(82, 8); g.lineTo(90, 78); g.lineTo(6, 72); g.lineTo(-84, 80); g.lineTo(-80, 4); g.closePath(); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#b8965a'; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#4a3a6a'; g.lineWidth = 4; g.lineJoin = g.lineCap = 'round';
  const p = (...a) => { g.beginPath(); a.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }; p([-46, 50], [-46, -2], [46, -2], [46, 50], [-46, 50]); p([-58, 0], [0, -48], [58, 0]); p([-14, 50], [-14, 16], [8, 16], [8, 50]); g.strokeRect(20, 12, 16, 16); p([28, -26], [28, -52], [40, -52], [40, -16]); g.lineWidth = 2.5; for (const y of [12, 25, 38]) p([-46, y], [-18, y]); p([-62, 62], [62, 62]); p([-62, 57], [-62, 67]); p([62, 57], [62, 67]); g.fillStyle = '#b5482c'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .628 - 1.571, q = i % 2 ? 5 : 12; g.lineTo(-30 + Math.cos(a) * q, -52 + Math.sin(a) * q); } g.fill(); return c.toDataURL(); };

// Alvas karta: berg, en prickad väg med ljus och silverfågeln
export const bergkarta = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.rotate(.05); g.shadowColor = '#0008'; g.shadowBlur = 12; g.fillStyle = '#e9d6a6'; g.beginPath(); for (const [x, y] of [[-88, -72], [0, -80], [86, -74], [80, 0], [88, 76], [-4, 72], [-84, 78], [-79, 6]]) g.lineTo(x, y); g.closePath(); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#b8965a'; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#4a3a6a'; g.lineWidth = 4; g.lineJoin = g.lineCap = 'round';
  const p = (...a) => { g.beginPath(); a.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }; p([-64, 14], [-34, -34], [-14, -4], [14, -50], [56, 14]); p([-42, -20], [-34, -14], [-27, -22]); p([4, -34], [14, -26], [23, -35]); g.lineWidth = 3; g.setLineDash([1, 9]); g.beginPath(); g.moveTo(-60, 56); g.bezierCurveTo(-20, 62, -26, 24, 6, 28); g.bezierCurveTo(40, 32, 36, 52, 58, 40); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#e59a2c'; for (const [x, y] of [[-60, 56], [-23, 41], [28, 33]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.fillStyle = '#b5482c'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .628 - 1.571, q = i % 2 ? 5 : 12; g.lineTo(60 + Math.cos(a) * q, 38 + Math.sin(a) * q); } g.fill(); g.lineWidth = 4; g.strokeStyle = '#6d8096'; p([-62, -50], [-52, -58], [-44, -50], [-36, -58], [-26, -50]); return c.toDataURL(); };

// ---------- Partiklar ----------
export class Particles {
  constructor(n, add) { this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.d = Array.from({ length: n }, () => ({ l: 0 })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 1)); this.u = { m: { value: tex.glow }, k: { value: 600 } }; this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'attribute vec4 aC; attribute float aS; uniform float k; varying vec4 c; void main(){ c=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=aS*k/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D m; varying vec4 c; void main(){ if(c.a<.004) discard; gl_FragColor=vec4(c.rgb,c.a*texture2D(m,gl_PointCoord).a); }' })); this.o.frustumCulled = false; }
  emit(x, y, z, vx, vy, vz, life, size, color, a = 1, g = 0, drag = .5) { const i = this.i = (this.i + 1) % this.n; C.set(color).convertLinearToSRGB(); Object.assign(this.d[i], { l: life, L: life, vx, vy, vz, s: size, r: C.r, g: C.g, b: C.b, a, G: g, k: drag }); this.p.set([x, y, z], i * 3); }
  step(dt) { this.d.forEach((d, i) => { if (d.l <= 0) { this.c[i * 4 + 3] = 0; return; } d.l -= dt; const t = Math.max(0, d.l / d.L), k = Math.exp(-d.k * dt); d.vx *= k; d.vz *= k; d.vy = d.vy * k + d.G * dt; this.p[i * 3] += d.vx * dt; this.p[i * 3 + 1] += d.vy * dt; this.p[i * 3 + 2] += d.vz * dt; this.c.set([d.r, d.g, d.b, d.a * Math.min(1, t * 2.5) * Math.min(1, (1 - t) * 8 + .1)], i * 4); this.s[i] = d.s * (.6 + .4 * t); }); for (const k of ['position', 'aC', 'aS']) this.o.geometry.attributes[k].needsUpdate = true; }
}

// ---------- Häxan Murkla, hennes kittel och lyspulvret ----------
export function haxa() { // hon står bakom kitteln och rör, framsida mot +z
  W.setSeed(91); const r = new THREE.Group(), pl = 0x2a1c38, pl2 = 0x6d4c86, mo = 0x3a4a26, mo2 = 0x7f9350, gold = 0xb08a3c, gd2 = 0xf0d27a, sk = 0xc99476, sk2 = 0xf0caa8, face = SK();
  const body = node(r, 0, 0, 0, [
    [Lt([[.35, 0], [.37, .02], [.335, .13], [.27, .34], [.215, .54], [.21, .68], [.215, .8], [.17, .89], [.08, .95]], 32), pl, pl2, at(0, 0, 0, 1, 1, .86), , 2], [Lt([[.366, .012], [.38, .03], [.366, .075], [.35, .08]]), gold, gd2, at(0, 0, 0, 1, 1, .86)],
    [Lt([[.226, .5], [.238, .515], [.236, .56], [.222, .575]]), 0x4c2e1a, 0x9a6a3e, at(0, 0, 0, 1, 1, .87)], [B(.07, .07, .02), gold, gd2, at(0, .54, .208)],
    [S(12, 9), 0x6b4a2c, 0xb58a58, at(.17, .45, .14, .05, .065, .045)], [S(12, 9), 0x3d5a4a, 0x7fae8c, at(-.16, .46, .15, .04, .055, .038)],
    // sjal med flikar
    [Lt([[.285, .62], [.3, .635], [.27, .74], [.215, .85], [.12, .945], [.075, .965]]), mo, mo2, at(0, 0, 0, 1, 1, .86), , 1.1], ...Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return [Co(.05, .12, 5), i % 2 ? mo2 : 0x55683a, mo, at(Math.sin(a) * .28, .585, Math.cos(a) * .24, 1, 1, .5, Math.PI, a, 0)]; }), [S(10, 8), gold, gd2, at(0, .87, .15, .028)],
    [Cy(.05, .055, .1, 12), sk, sk2, at(0, .965, .005)],
  ], M.tyg);
  const sc = runt, on = paYtan(face);
  const hp = [paint(face, 50, 40, p => { const g = flack(p); return mix(mix(0xe8b894, 0xf2ccaa, smooth(.1, .24, p.y)), 0xe87c68, g(.086, .1, .035) * .72 + g(0, .125, .016) * .4); }, .01),
    [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -.6, -.2, .2, .6, 1].map(u => on(u * .038, .068 + u * u * .013, .0004))), 16, .0032, 6), 0x8c463c, 0x8c463c], [S(12, 9), 0xd8987a, 0xf0b896, at(0, .124, .166, .02, .022, .036, .35)],
    ...[-1, 1].map(q => [new THREE.CapsuleGeometry(.009, .046, 3, 6), 0xb8b8c4, 0xe6e6ee, at(q * .063, .216, .148, 1, 1, .8, 0, q * .35, 1.57 - q * .28)]), [S(20, 14), 0x8e8e9e, 0xc8c8d4, at(0, .2, -.03, .17, .155, .155)]];
  for (let i = 0; i < 26; i++) { const a = .72 + i / 25 * (6.283 - 1.44), w = rnd() * .05, l = rnd(); hp.push([rund(lock(sc(a, .5, 1), sc(a + w, -.15, 1.3 + rnd() * .12), V(Math.sin(a) * (.21 + rnd() * .05), -.1 - rnd() * .16, Math.cos(a) * .19 - .02), .048, .6, null, 12, 9), V(0, .06, -.01), .5), l < .4 ? 0x9a9aae : 0xb0b0c2, l < .3 ? 0xcecedc : 0xf4f4fa, , , 3]); }
  const head = node(body, 0, .942, .01, hp, M.hud); head.scale.setScalar(1.06);
  const eyes = node(head, 0, .163, -.009, [-1, 1].flatMap(q => ogon(q, 0x2f6a3a, 0x92dc84, 0x3a2a30)), M.oga);
  const lids = blund(head, 0xe8bc98, 0xe8bc98);
  // spetsig hatt som böjer sig, med band och en liten lyktsvamp
  const topp = plume([[0, 0, 0], [0, .12, -.005], [.02, .26, -.04], [.09, .38, -.09], [.19, .4, -.12], [.25, .34, -.13]], t => lerp(.178, .012, t ** .85), 26, 16, t => mix(pl2, pl, t * .7)), hat = node(head, 0, .262, -.022, [[Lt([[.12, .005], [.3, -.03], [.355, -.045], [.362, -.035], [.3, -.005], [.17, .04]], 40), pl, pl2, , , 2], [topp.part[0], null, , , , 2], [new THREE.TorusGeometry(.168, .02, 7, 28), gold, gd2, at(0, .045, 0, 1, 1, 1.3, 1.5708)], [B(.06, .055, .02), 0x7a5c22, gd2, at(0, .045, .18)]], M.tyg); hat.rotation.x = -.13;
  const sv = new THREE.Mesh(itemGeo.svamp, new THREE.MeshBasicMaterial({ vertexColors: true })); sv.scale.setScalar(.34); sv.position.set(-.15, .06, .09); hat.add(sv);
  const arm = q => { const a = node(body, q * .2, .83, .02, [[Lt([[.078, -.24], [.088, -.235], [.075, -.12], [.066, 0], [.05, .03], [.03, .05], [.004, .057]], 22), pl, pl2, , , 2]], M.tyg), f = node(a, 0, -.2, 0, [[Lt([[.1, -.17], [.112, -.165], [.085, -.06], [.062, .02]], 22), pl, pl2, , , 2], [Lt([[.104, -.172], [.118, -.165], [.108, -.14]], 16), gold, gd2], [S(16, 8), 0x140c1c, 0x140c1c, at(0, -.158, 0, .098, .012, .098)], [Cy(.028, .026, .12, 8), sk, sk2, at(0, -.18, 0)], [S(16, 12), sk, sk2, at(0, -.245, .004, .035, .044, .039)]], M.tyg); a.f = f; return a; };
  const aL = arm(1), aR = arm(-1), slev = node(r, 0, .8, .46, [[Cy(.019, .023, .92, 7), 0x5a3a22, 0xa67c4e, at(0, 0, 0)]]); r.scale.setScalar(1.26); return { r, body, head, eyes, lids, hat, aL, aR, slev };
}
export function kittel() { // järnkittel över en liten eld, hylla med burkar och en ställning med örter
  W.setSeed(92); const g = new THREE.Group(), ir = [0x191b20, 0x5a606a], tr = [0x4a3424, 0x8d6a48];
  g.add(mesh(build([[Lt([[.06, 0], [.26, .03], [.44, .2], [.5, .4], [.44, .58], [.39, .64], [.45, .69], [.46, .72], [.42, .73], [.37, .66]], 26), ...ir, at(0, .2, 0)], ...[0, 1, 2].map(i => [Cy(.045, .03, .34, 7), ...ir, at(Math.cos(i * 2.094 + .5) * .3, .16, Math.sin(i * 2.094 + .5) * .3)]), ...[-1, 1].map(q => [new THREE.TorusGeometry(.085, .018, 6, 14), ...ir, at(q * .5, .72, 0, 1, 1, 1, 0, 1.57, 0)])])));
  const st = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; st.push([sten(.14), 0x4f4b46, 0x97918a, at(Math.cos(a) * .66, .05, Math.sin(a) * .66, 1, .8, 1, 0, a, 0)]); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; st.push([Cy(.035, .045, .6, 6), 0x2c211a, 0x8a6a4a, at(Math.cos(a) * .3, .1, Math.sin(a) * .3, 1, 1, 1, 0, -a, 1.35)]); } g.add(mesh(build(st), M.rock));
  const brygd = new THREE.Mesh(new THREE.CircleGeometry(.41, 24), new THREE.MeshBasicMaterial({ color: 0x2fa060 })); brygd.rotation.x = -Math.PI / 2; brygd.position.y = .87; g.add(brygd); const bub = [0, 1, 2, 3, 4].map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7fe89a })); g.add(b); return b; });
  const gl = glow(0x6dffa0, 3, .4); gl.position.y = 1.05; const el = glow(0xff8a35, 2.4, .4); el.position.y = .2; g.add(gl, el); const fl = [0, 1, 2, 3].map(i => { const s = flamma(Math.cos(i * 1.57 + .8) * .4, .04, Math.sin(i * 1.57 + .8) * .4); g.add(s); return s; });
  // ställning med torkade örter
  const ri = []; for (const q of [-1, 1]) ri.push([Cy(.035, .05, 1.75, 7), ...tr, at(q * .75, .85, 0, 1, 1, 1, 0, 0, q * -.06)]); ri.push([Cy(.03, .03, 1.8, 7), ...tr, at(0, 1.62, 0, 1, 1, 1, 0, 0, 1.57)]); for (let i = 0; i < 6; i++) { const x = -.58 + i * .23, c = [[0x56682e, 0x9fb35a], [0x7a4a22, 0xd99a4c], [0x4b3a6a, 0xa58ad0]][i % 3]; ri.push([Cy(.006, .006, .14, 4), 0xb8a780, 0xb8a780, at(x, 1.54, 0)]); for (let k = 0; k < 6; k++) ri.push([Co(.035, .3, 5), c[1], c[0], at(x + (rnd() - .5) * .09, 1.34, (rnd() - .5) * .09, 1, 1, 1, (rnd() - .5) * .4, 0, (rnd() - .5) * .4)]); }
  const kvast = []; kvast.push([Cy(.02, .024, 1.35, 7), ...tr, at(0, .95, 0)]); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = .035 + (i % 4) * .014; kvast.push([Cy(.007, .012, .5, 4), 0x6a5226, 0xc4a25c, at(Math.cos(a) * q, .24, Math.sin(a) * q, 1, 1, 1, Math.sin(a) * -.16, 0, Math.cos(a) * .16)]); } kvast.push([new THREE.TorusGeometry(.045, .013, 5, 12), 0x8c2f24, 0xc4483a, at(0, .46, 0, 1, 1, 1, 1.57)]);
  const orter = mesh(build(ri), M.prop); g.add(orter); const kv = mesh(build(kvast), M.prop); kv.position.set(.62, 0, .12); kv.rotation.set(-.12, 0, .16); orter.add(kv);
  // låda med burkar och en bok
  const la = [[B(.95, .07, .5), ...tr, at(0, .5, 0)], ...[-1, 1].map(q => [B(.07, .5, .44), ...tr, at(q * .4, .25, 0)]), [B(.8, .05, .4), ...tr, at(0, .2, 0)], [B(.3, .05, .24), 0x5a1f2a, 0x9c3a44, at(-.24, .56, .06, 1, 1, 1, 0, .3, 0)], [B(.27, .03, .21), 0xd8c8a0, 0xf3e4bf, at(-.24, .59, .06, 1, 1, 1, 0, .3, 0)]]; for (const [x, z, s, c, d] of [[.08, -.08, .1, 0x2f7a78, 0x7de0d0], [.27, .06, .085, 0x8a3a6a, 0xe08ac0], [.38, -.1, .075, 0xa8742a, 0xffcf6a], [.12, .13, .065, 0x4a7a2f, 0xa8e070]]) la.push([S(12, 9), c, d, at(x, .53 + s, z, s, s * 1.05, s)], [Cy(s * .35, s * .4, s * .7, 8), c, d, at(x, .53 + s * 2.2, z)], [Cy(s * .4, s * .36, s * .35, 7), 0x7a5a38, 0xc9a678, at(x, .53 + s * 2.7, z)]);
  const lada = mesh(build(la), M.solid); g.add(lada); return { g, brygd, bub, gl, el, fl, orter, lada };
}
geo.pulver = build([[S(18, 14), 0x5e3a20, 0xb07c4a, at(0, .16, 0, .19, .17, .17)], [Lt([[.1, .28], [.085, .315], [.13, .375], [.14, .37]], 16), 0x7a5230, 0xcf9c62], [new THREE.TorusGeometry(.09, .016, 6, 16), 0xb08a3c, 0xf5d987, at(0, .31, 0, 1, 1, 1, 1.57)], [S(14, 10), 0x4fe0c4, 0xfff6c0, at(0, .37, 0, .115, .075, .115)], ...[[.05, .5, .03, .022], [-.07, .53, .02, .017], [0, .6, 0, .026], [.1, .61, 0, .015], [-.11, .43, .05, .014]].map(([x, y, z, s]) => [new THREE.OctahedronGeometry(1), 0xfff0a0, 0xffffe0, at(x, y, z, s, s * 1.5, s)])]);

// verktygen som staden byggs med (stad.js)
// tunneln vid häxan: ett stenvalv i en bergknalle, kolsvart med en liten lykta långt därinne
export function tunnel() {
  const g = new THREE.Group(), l = [], R = 1.2, st = (x, y, z, r, k = .4) => l.push([warp(new THREE.IcosahedronGeometry(1, 3), k, 1.6), 0x55544e, 0xaaa79c, at(x, y, z, r, r * .82, r * .9, 0, x * 3 + z)]);
  [[-2.35, .5, -.6, 1.12], [2.4, .45, -.6, 1.15], [-1.75, 1.95, -1, 1.05], [1.75, 2, -1.05, 1.1], [0, 3.05, -1.1, 1.3], [-2.95, .15, .15, .7], [3, .1, .2, .65], [0, 1.5, -3.4, 2.1], [-2, .9, -2.6, 1.4], [2, .9, -2.6, 1.4], [-1.8, .12, .85, .36], [1.95, .1, .9, .3]].forEach(q => st(...q));
  // valv efter valv in i berget, mindre och mörkare för varje steg
  for (let q = 0; q < 6; q++) { const z = .3 - q * .33, r = R * (1 - q * .055), m = Math.min(.86, q * .2), n = 10 - (q > 3 ? 2 : 0), f = c => mix(c, 0x1d3550, m); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; l.push([warp(new THREE.BoxGeometry(.5, r * Math.PI / n * 1.12, q ? .36 : .66, 2, 2, 2), .1, 2.4), f(0x5a584f), f((i + q) % 2 ? 0xc0baa8 : 0xa39d8e), at(Math.cos(a) * r, .95 + Math.sin(a) * r, z, 1, 1, 1, 0, 0, a)]); } for (const k of [-1, 1]) for (const y of [.12, .52, .86]) l.push([warp(new THREE.BoxGeometry(.5, .42, q ? .36 : .68, 2, 2, 2), .1, 2.4), f(0x5a584f), f(y > .3 && y < .7 ? 0xb4ae9e : 0x9a9486), at(k * r, y, z)]); }
  l.push([warp(new THREE.BoxGeometry(.13, 2.1, .15, 1, 4, 1), .06, 3), 0x4a3322, 0x94704a, at(-.62, 1.05, -.42, 1, 1, 1, .1, 0, -.34)], [B(1.7, .13, .16), 0x4a3322, 0x8a6844, at(.02, 1.92, -.36, 1, 1, 1, 0, 0, .05)]); for (const [x, z, r] of [[.72, .1, .2], [.5, -.25, .15], [-.78, .35, .13]]) l.push([warp(new THREE.IcosahedronGeometry(r, 2), .3, 3), 0x5a584f, 0xb0aa9a, at(x, .3, z)]); // en stötta på sned och stenar som har ramlat ner
  l.push([Cy(.025, .025, .62, 6), ...JARN, at(0, 2.0, .82, 1, 1, 1, 1.5708)], [Cy(.012, .012, .2, 5), ...JARN, at(0, 1.9, 1.08)], [Cy(.1, .14, .06, 10), 0x22242a, 0x6a707a, at(0, 1.8, 1.08)], [Cy(.12, .12, .035, 10), 0x22242a, 0x6a707a, at(0, 1.46, 1.08)], ...[0, 1, 2, 3].map(i => [Cy(.01, .01, .32, 4), ...JARN, at(Math.cos(i * 1.57 + .78) * .105, 1.63, 1.08 + Math.sin(i * 1.57 + .78) * .105)]));
  for (const [x, y, z, a, b] of [[-1.1, 2.55, .1, .6, .2], [.75, 2.85, -.1, .75, .22], [2.1, 1.45, .25, .5, .16], [-2.2, 1.45, .2, .55, .18]]) l.push([S(12, 7), 0x3f4f22, 0x84984a, at(x, y, z, a, b, a * .7)]); // mossa
  // skylten på andra sidan bäcken: ett litet hus och en pil mot valvet
  const tr = [0x4a3322, 0xa07a50], ljus = [0xf2dca4, 0xf2dca4]; l.push([Cy(.05, .06, 1.5, 7), ...tr, at(2.35, .75, 1.05, 1, 1, 1, 0, 0, -.07)], [B(.95, .46, .06), ...tr, at(2.4, 1.3, 1.12, 1, 1, 1, 0, 0, .06)], [B(.2, .16, .02), ...ljus, at(2.62, 1.27, 1.16, 1, 1, 1, 0, 0, .06)], [Co(.17, .14, 4), ...ljus, at(2.61, 1.42, 1.16, 1, 1, .12, 0, .785)], [B(.28, .045, .02), ...ljus, at(2.25, 1.29, 1.16, 1, 1, 1, 0, 0, .06)], [Co(.09, .13, 3), ...ljus, at(2.08, 1.28, 1.16, 1, 1, .2, 0, 0, 1.63)]);
  g.add(mesh(build(l), M.solid)); const bas = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); g.add(m); return m; };
  bas(new THREE.CircleGeometry(1, 28), 0x0a1622, 0, .95, -1.5); bas(new THREE.PlaneGeometry(1.8, 1.2), 0x0a1622, 0, .4, -1.5); bas(new THREE.SphereGeometry(.085, 12, 9), 0xffe2a0, 0, 1.62, 1.08);
  const w = new THREE.PlaneGeometry(2.1, 1.9, 1, 8).rotateX(-Math.PI / 2), wk = []; for (let i = 0; i < w.attributes.position.count; i++) { const c = new THREE.Color(0x07101a).lerp(new THREE.Color(0x2c5f66), Math.max(0, w.attributes.position.getZ(i) + .95) / 1.9); wk.push(c.r, c.g, c.b); } w.setAttribute('color', new THREE.Float32BufferAttribute(wk, 3)); const wm = bas(w, 0xffffff, 0, .29, -.6); wm.material.vertexColors = true; // vattnet mörknar inåt
  const sv2 = [[-1.28, .3, .95, .85], [-.72, .3, .1, .75], [.74, .3, -.15, .8], [1.42, .3, .85, .7]].map(([x, y, z, s], i) => { const m = new THREE.Mesh(itemGeo.svamp, new THREE.MeshBasicMaterial({ vertexColors: true })), k = glow(0x5fe8dc, s * 1.1, .3); m.position.set(x, y, z); m.rotation.y = i * 2; m.scale.setScalar(s); k.position.set(x, y + .25, z + .05); g.add(m, k); return k; });
  const q = glow(0xffb860, .9, .75), p = glow(0xffa850, 2.6, .3); q.position.set(0, 1.62, 1.12); p.position.set(0, 1.0, .5); g.add(q, p); return { g, q, p, sv: sv2 };
}
export const verktyg = { V, pick, build, yta, at, mellan, S, Cy, B, Co, Lt, stjarna, flamma, node, lock, rund, paint, SK, ogon, blund, paYtan, runt, flack, mix, hue, plume, sten, warp, log, trunk, TRA, BARK, VED, JARN };
