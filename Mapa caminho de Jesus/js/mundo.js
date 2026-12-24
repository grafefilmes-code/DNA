// O mini planeta: a noite de Belém em miniatura. Tudo é modelado em código, com formas simples.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, MeshLambertMaterial, MeshBasicMaterial,
  ShaderMaterial, Points, Sprite, SpriteMaterial, CanvasTexture, BufferGeometry, BufferAttribute, IcosahedronGeometry,
  BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, LatheGeometry, Color, Vector2, Vector3,
  Quaternion, Matrix4, Euler, HemisphereLight, DirectionalLight, AdditiveBlending, BackSide, DoubleSide, SRGBColorSpace,
} from './vendor/three.min.js';

const R = 5;
const GRAU = Math.PI / 180;
const Y = new Vector3(0, 1, 0);

// Onde fica cada lugar: polar = distância até Belém (que está no topo), azimute = direção. Em graus.
export const LUGARES = {
  belem:    { polar: 0,   azimute: 0,    raio: .30, altura: .10 },
  nazare:   { polar: 54,  azimute: -62,  raio: .30, altura: .11 },
  pastores: { polar: 47,  azimute: 44,   raio: .30, altura: .10 },
  mar:      { polar: 84,  azimute: -8,   raio: .36, altura: -.35 },
  candeia:  { polar: 88,  azimute: 172,  raio: .24, altura: .62 },
  egito:    { polar: 80,  azimute: 100,  raio: .32, altura: .06 },
};
for (const l of Object.values(LUGARES)) {
  l.q = new Quaternion().setFromEuler(new Euler(l.polar * GRAU, l.azimute * GRAU, 0, 'YXZ'));
  l.dir = Y.clone().applyQuaternion(l.q);
}
const ESTRADAS = [['nazare', 'belem'], ['belem', 'pastores'], ['belem', 'egito'], ['nazare', 'mar'], ['belem', 'candeia']];

// ---------- acaso com semente e ruído ----------
function sorteio(s) {
  let a = s * 7919 + 13;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function criarRuido(rnd) {
  const p = new Uint8Array(512), b = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = rnd() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; }
  for (let i = 0; i < 512; i++) p[i] = b[i & 255];
  const suave = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, c, t) => a + (c - a) * t;
  const g = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  return (x, y, z) => {
    x += 40; y += 40; z += 40;
    const X = Math.floor(x), YY = Math.floor(y), Z = Math.floor(z); x -= X; y -= YY; z -= Z;
    const xi = X & 255, yi = YY & 255, zi = Z & 255, u = suave(x), v = suave(y), w = suave(z);
    const A = p[xi] + yi, B = p[xi + 1] + yi, AA = p[A] + zi, AB = p[A + 1] + zi, BA = p[B] + zi, BB = p[B + 1] + zi;
    return mix(
      mix(mix(g(p[AA], x, y, z), g(p[BA], x - 1, y, z), u), mix(g(p[AB], x, y - 1, z), g(p[BB], x - 1, y - 1, z), u), v),
      mix(mix(g(p[AA + 1], x, y, z - 1), g(p[BA + 1], x - 1, y, z - 1), u), mix(g(p[AB + 1], x, y - 1, z - 1), g(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  };
}
const passo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- montador: junta formas coloridas numa malha só ----------
class Montador {
  constructor() { this.pos = []; this.nor = []; this.cor = []; this.bri = []; }
  // brilho: 0 = só a luz da lua; 1 = iluminado pela lamparina
  por(geo, cor, { p = [0, 0, 0], r = [0, 0, 0], e = 1, brilho = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), typeof e === 'number' ? new Vector3(e, e, e) : new Vector3(...e));
    g.applyMatrix4(m); g.computeVertexNormals();
    const c = new Color(cor), P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) {
      this.pos.push(P[i], P[i + 1], P[i + 2]); this.nor.push(N[i], N[i + 1], N[i + 2]);
      this.cor.push(c.r, c.g, c.b); this.bri.push(typeof brilho === 'function' ? brilho(P[i], P[i + 1], P[i + 2]) : brilho);
    }
    return this;
  }
  geometria() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.cor), 3));
    g.setAttribute('brilho', new BufferAttribute(new Float32Array(this.bri), 1));
    return g;
  }
}
const caixa = (x, y, z) => new BoxGeometry(x, y, z);
// Parede de barro: mais larga embaixo, como as casas do filme.
function parede(x, y, z, afina = .9) {
  const g = new BoxGeometry(x, y, z), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { a.setX(i, a.getX(i) * afina); a.setZ(i, a.getZ(i) * afina); }
  return g.translate(0, y / 2, 0);
}

const uniformes = { tempo: { value: 0 }, luz: { value: 1 }, corLuz: { value: new Color('#ff9a45') }, corBorda: { value: new Color('#9fc0ea') } };

// Luz de contorno, luz de lamparina e, quando pedido, espuma do mar ou balanço de folha.
function vestir(mat, { borda = .3, forca = 3, mar = false, folha = false } = {}) {
  mat.customProgramCacheKey = () => `grafe-${borda}-${forca}-${mar}-${folha}`;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float brilho; varying float vBrilho; varying vec3 vLocal; uniform float tempo;
        ${mar ? 'attribute float fundo; varying float vFundo;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBrilho = brilho; vLocal = position; ${mar ? 'vFundo = fundo;' : ''}
        ${folha ? `float fase = instanceMatrix[3].x * 3. + instanceMatrix[3].z * 2.;
        transformed.x += sin(tempo * 1.3 + fase) * position.y * position.y * .045;` : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vBrilho; varying vec3 vLocal; uniform float tempo; uniform float luz; uniform vec3 corLuz; uniform vec3 corBorda;
        ${mar ? 'varying float vFundo;' : ''}`)
      .replace('#include <opaque_fragment>', `
        float chama = .92 + .08 * sin(tempo * 5.1 + vLocal.x * 2.) * sin(tempo * 3.3 + vLocal.z);
        outgoingLight += (diffuseColor.rgb * 1.5 + .05) * corLuz * vBrilho * luz * chama;
        ${mar ? `if (vFundo > 0.) {
          float onda = sin(vLocal.x * 7. + tempo * .5) * .02 + sin(vLocal.z * 9. - tempo * .4) * .02;
          float faixa = fract((vFundo + onda) * 7. - tempo * .16);
          float espuma = smoothstep(.80, .94, faixa) * smoothstep(1., .97, faixa) * (1. - smoothstep(.02, .30, vFundo));
          float cintila = sin(vLocal.x * 23. + tempo) * sin(vLocal.y * 19. - tempo * .8) * sin(vLocal.z * 21. + tempo * .6);
          outgoingLight += vec3(.62, .78, .95) * espuma * .34 + vec3(1., .86, .6) * smoothstep(.86, 1., cintila) * smoothstep(.1, .9, sin(vLocal.x * 2.3 + tempo * .3) * sin(vLocal.y * 2.9 - tempo * .2)) * .5;
        }` : ''}
        float contorno = pow(1. - abs(dot(normalize(vViewPosition), normalize(normal))), ${forca.toFixed(1)});
        outgoingLight += corBorda * contorno * ${borda.toFixed(2)};
        #include <opaque_fragment>`);
  };
  return mat;
}

// ---------- peças ----------
const COR = { barro: '#b5835a', barro2: '#a06f4a', barro3: '#c29a72', madeira: '#5b3a25', palha: '#ecb474', pedra: '#8c7d72', la: '#eadfc9', luz: '#ffd48a', escuro: '#2b1b17' };

function casa(m, x, z, w, h, d, giro, cor, acesa = 1) {
  const c = Math.cos(giro), s = Math.sin(giro), onde = (a, b, k) => [x + a * c + k * s, b, z - a * s + k * c], r = [0, giro, 0];
  m.por(parede(w, h, d), cor, { p: [x, -.03, z], r, brilho: acesa * .10 });
  m.por(caixa(w * .97, .035, d * .97), COR.barro3, { p: onde(0, h - .02, 0), r });
  m.por(caixa(w * .8, .03, d * .8), COR.barro2, { p: onde(0, h - .005, 0), r });
  const f = d / 2 * .965;
  m.por(caixa(w * .24, h * .56, .03), acesa ? COR.luz : COR.escuro, { p: onde(-w * .2, h * .26, f), r, brilho: acesa * 1.5 });
  m.por(caixa(w * .32, .03, .05), COR.madeira, { p: onde(-w * .2, h * .56, f), r });
  m.por(caixa(w * .16, h * .2, .03), acesa ? COR.luz : COR.escuro, { p: onde(w * .22, h * .54, f - .008), r, brilho: acesa * 1.5 });
}
function ovelha(m, x, z, giro, e = 1) {
  const c = Math.cos(giro), s = Math.sin(giro), P = (a, b, k) => [x + (a * c + k * s) * e, b * e, z + (-a * s + k * c) * e], r = [0, giro, 0];
  const b = (px, py, pz) => .55 * passo(.75, .1, Math.hypot(px, pz));
  m.por(new IcosahedronGeometry(.085, 1), COR.la, { p: P(0, .11, 0), r, e: [1.35 * e, e, e], brilho: b });
  m.por(new IcosahedronGeometry(.04, 0), '#6b5548', { p: P(.13, .14, 0), r, e, brilho: b });
  for (const [a, k] of [[.06, .04], [.06, -.04], [-.06, .04], [-.06, -.04]]) m.por(caixa(.018, .07, .018), '#6b5548', { p: P(a, .03, k), r, e, brilho: b });
}
function pedras(m, rnd, n, raio, brilho = 0) {
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; m.por(new IcosahedronGeometry(.05 + rnd() * .02, 0), COR.pedra, { p: [Math.cos(a) * raio, .02, Math.sin(a) * raio], r: [rnd() * 3, rnd() * 3, 0], brilho }); }
}

function estrebaria(m) {
  const dentro = (x, y, z) => .22 + .8 * passo(.75, .1, Math.hypot(x, z - .05));
  // paredes de pedra, abertas na frente
  m.por(parede(1.02, .52, .08, 1), COR.barro, { p: [0, -.04, -.32], brilho: dentro });
  m.por(parede(.09, .52, .66, 1), COR.barro, { p: [-.49, -.04, 0], brilho: dentro });
  m.por(parede(.09, .52, .66, 1), COR.barro, { p: [.49, -.04, 0], brilho: dentro });
  m.por(parede(.22, .52, .08, 1), COR.barro3, { p: [-.41, -.04, .32], brilho: .12 });
  m.por(parede(.22, .52, .08, 1), COR.barro3, { p: [.41, -.04, .32], brilho: .12 });
  m.por(caixa(.70, .07, .1), COR.madeira, { p: [0, .44, .33], brilho: .35 });
  // cobertura e beiral
  m.por(caixa(1.16, .07, .84), COR.barro3, { p: [0, .51, 0] });
  m.por(caixa(1.0, .03, .68), COR.barro2, { p: [0, .55, 0] });
  for (let i = -3; i <= 3; i++) m.por(new CylinderGeometry(.018, .018, .12, 5), COR.madeira, { p: [i * .15, .455, .43], r: [Math.PI / 2, 0, 0], brilho: .2 });
  // escada do lado, como no filme
  for (let i = 0; i < 5; i++) m.por(caixa(.16, .1 * (i + 1), .1), COR.barro2, { p: [.62, .05 * (i + 1) - .03, .3 - i * .1] });
  // chão de palha e manjedoura
  m.por(new CylinderGeometry(.5, .6, .03, 9), COR.palha, { p: [0, .0, .16], brilho: .5 });
  m.por(caixa(.34, .1, .17), COR.madeira, { p: [0, .13, .12], brilho: .9 });
  m.por(new IcosahedronGeometry(.1, 1), COR.palha, { p: [0, .185, .12], e: [1.6, .5, .85], brilho: 1.3 });
  for (const s of [-1, 1]) m.por(caixa(.03, .12, .16), COR.madeira, { p: [s * .13, .05, .12], brilho: .8 });
}
function barco(m) {
  const g = new BoxGeometry(1, .24, .36, 8, 1, 2), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) * 2, boca = Math.sqrt(Math.max(0, 1 - x * x)) * .9 + .06, baixo = a.getY(i) < 0;
    a.setZ(i, a.getZ(i) * boca * (baixo ? .5 : 1)); a.setY(i, a.getY(i) + Math.pow(Math.abs(x), 3) * .13); if (baixo) a.setX(i, a.getX(i) * .82);
  }
  m.por(g, '#7a4a2b', { p: [0, .08, 0], brilho: .12 });
  m.por(new CylinderGeometry(.018, .024, .9, 6), COR.madeira, { p: [.02, .6, 0] });
  m.por(new CylinderGeometry(.012, .012, .8, 5), COR.madeira, { p: [.02, .93, 0], r: [0, 0, Math.PI / 2 - .12] });
  const v = new BoxGeometry(.72, .6, .012, 6, 5, 1), b = v.attributes.position;
  for (let i = 0; i < b.count; i++) { const x = b.getX(i) / .36, y = b.getY(i) / .3; b.setZ(i, b.getZ(i) + (1 - x * x) * (1 - y * y) * .13); }
  m.por(v, '#f0dcb4', { p: [.02, .62, .03], r: [0, 0, -.12], brilho: .16 });
  m.por(new CylinderGeometry(.03, .035, .07, 6), COR.luz, { p: [.36, .3, 0], brilho: 2 });
}
function candeia(m) {
  // Lamparina de barro da época: baixa, redonda, com o bico curto na frente. Sem bico alto nem alça.
  const perto = x => .28 + .6 * passo(-.1, .5, x);
  for (const [y, r1, r2, h] of [[.02, .62, .74, .18], [.16, .46, .52, .12]]) m.por(new CylinderGeometry(r1, r2, h, 9), COR.pedra, { p: [0, y, 0], brilho: .22 });
  const perfil = [[0, 0], [.2, 0], [.33, .06], [.36, .11], [.31, .16], [.17, .19], [.13, .17], [0, .165]].map(q => new Vector2(...q));
  m.por(new LatheGeometry(perfil, 14), '#a8603a', { p: [0, .22, 0], brilho: perto });
  m.por(new CylinderGeometry(.075, .15, .26, 8), '#a8603a', { p: [.37, .32, 0], r: [0, 0, -1.42], e: [.8, 1, 1.15], brilho: perto });
  m.por(new CylinderGeometry(.06, .06, .03, 8), COR.escuro, { p: [.45, .385, 0], brilho: .6 });
}

function texturaBrilho() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(.25, 'rgba(240,150,70,.45)'); g.addColorStop(1, 'rgba(230,141,67,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
function texturaEstrela() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 90); g.addColorStop(0, 'rgba(255,236,190,.95)'); g.addColorStop(.16, 'rgba(255,214,140,.42)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = g; x.fillRect(-128, -128, 256, 256);
  const raio = (l, w, a) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -l); x.quadraticCurveTo(w * .25, -w * .25, w, 0); x.quadraticCurveTo(w * .25, w * .25, 0, l); x.quadraticCurveTo(-w * .25, w * .25, -w, 0); x.quadraticCurveTo(-w * .25, -w * .25, 0, -l); x.fill(); x.restore(); };
  x.fillStyle = '#fff6dc'; raio(124, 13, 0); raio(74, 11, Math.PI / 2); x.globalAlpha = .6; raio(36, 7, Math.PI / 4); raio(36, 7, -Math.PI / 4);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
function texturaCeu() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#0c2143'); g.addColorStop(.55, '#133465'); g.addColorStop(1, '#1f4a86'); x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

// ---------- mundo ----------
export function criarMundo(canvas, { semente = 7, leve = false } = {}) {
  const rnd = sorteio(semente), ruido = criarRuido(sorteio(semente + 100));
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  const cena = new Scene(), camera = new PerspectiveCamera(30, 1, 1, 120); camera.position.z = 24;
  cena.background = texturaCeu();
  cena.add(new HemisphereLight('#7fa8e0', '#2a3a66', 1.5));
  const lua = new DirectionalLight('#d5e3ff', 2.5); lua.position.set(-7, 9, 8); cena.add(lua);
  const contra = new DirectionalLight('#5f86c8', 1.5); contra.position.set(8, 3, -5); cena.add(contra);

  const planeta = new Group(); cena.add(planeta);

  // relevo
  const altura = d => {
    let v = 0, a = 1, f = 1.55, s = 0;
    for (let i = 0; i < 4; i++) { v += ruido(d.x * f, d.y * f, d.z * f) * a; s += a; a *= .48; f *= 2.05; }
    let h = v / s * 1.5 + .10;
    for (const l of Object.values(LUGARES)) { const w = passo(l.raio * 1.9, l.raio * .75, Math.acos(Math.min(1, d.dot(l.dir)))); h += (l.altura - h) * w; }
    return h;
  };
  const elevar = h => h > 0 ? R + .03 + (h < .25 ? h * .5 : .125 + (h - .25) * 1.1) : R;
  const noChao = (d, extra = 0) => d.clone().multiplyScalar(elevar(altura(d)) + extra);

  // estradas: pontos com uma leve curva entre um lugar e outro
  const trilhas = ESTRADAS.map(([a, b], n) => {
    const A = LUGARES[a].dir, B = LUGARES[b].dir, lado = new Vector3().crossVectors(A, B).normalize(), pts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push(A.clone().multiplyScalar(1 - t).addScaledVector(B, t).normalize().addScaledVector(lado, Math.sin(t * 9 + n) * .05 * Math.sin(t * Math.PI)).normalize()); }
    return pts;
  });
  const naEstrada = d => { let m = -1; for (const t of trilhas) for (const p of t) { const k = d.dot(p); if (k > m) m = k; } return Math.acos(Math.min(1, m)); };

  const LUZES = [['belem', 1.5, .42], ['nazare', .9, .34], ['pastores', 1.3, .30], ['candeia', 1.2, .36]].map(([l, f, r]) => ({ d: LUGARES[l].dir, f, r }));
  const claridade = d => { let b = 0; for (const l of LUZES) b += l.f * Math.pow(passo(l.r, 0, Math.acos(Math.min(1, d.dot(l.d)))), 1.7); return b; };

  { // superfície: uma cor por face
    const g = new IcosahedronGeometry(1, leve ? 38 : 58), P = g.attributes.position, n = P.count;
    const cor = new Float32Array(n * 3), bri = new Float32Array(n), fundo = new Float32Array(n);
    const v = new Vector3(), centro = new Vector3(), c = new Color(), hs = [0, 0, 0], guardado = new Map();
    const verdes = ['#4c6b45', '#5a7a4a', '#6b8450', '#56744f'].map(x => new Color(x)), seco = new Color('#a08a52'), rocha = new Color('#b29c79'), estrada = new Color('#d3ab7c'), areia = new Color('#cdb083'), raso = new Color('#2f6fae'), fundoMar = new Color('#1b4583');
    for (let i = 0; i < n; i += 3) {
      centro.set(0, 0, 0);
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(P, i + k).normalize(); centro.add(v);
        const chave = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`; let h = guardado.get(chave);
        if (h === undefined) guardado.set(chave, h = altura(v)); hs[k] = h;
        bri[i + k] = claridade(v); v.multiplyScalar(elevar(h)); P.setXYZ(i + k, v.x, v.y, v.z);
      }
      centro.normalize(); const h = (hs[0] + hs[1] + hs[2]) / 3, terra = h > 0;
      if (terra) {
        const m = ruido(centro.x * 4, centro.y * 4, centro.z * 4);
        c.copy(verdes[rnd() * 4 | 0]).lerp(seco, passo(-.05, .4, m) * .75).lerp(rocha, passo(.34, .55, h));
        if (h < .045) c.lerp(areia, .8);
        if (centro.dot(LUGARES.egito.dir) > .90) c.lerp(areia, passo(.90, .95, centro.dot(LUGARES.egito.dir)));
        if (naEstrada(centro) < .024) c.copy(estrada).multiplyScalar(.92 + rnd() * .12);
      }
      for (let k = 0; k < 3; k++) {
        const f = Math.min(1, Math.max(0, -hs[k] * 2.4));
        if (!terra) { c.copy(raso).lerp(fundoMar, passo(0, .6, f)); bri[i + k] *= .5; }
        fundo[i + k] = terra ? -1 : f + .001; cor.set([c.r, c.g, c.b], (i + k) * 3);
      }
    }
    g.setAttribute('color', new BufferAttribute(cor, 3)); g.setAttribute('brilho', new BufferAttribute(bri, 1)); g.setAttribute('fundo', new BufferAttribute(fundo, 1));
    g.deleteAttribute('uv'); g.computeVertexNormals();
    planeta.add(new Mesh(g, vestir(new MeshLambertMaterial({ vertexColors: true, flatShading: true }), { borda: .55, forca: 5, mar: true })));
  }

  // peças em cada lugar
  const matPeca = vestir(new MeshLambertMaterial({ vertexColors: true, flatShading: true }), { borda: .22 });
  const texBrilho = texturaBrilho(), brilhos = [];
  const lugar = (nome, desenhar, escala = 1) => {
    const g = new Group(), l = LUGARES[nome], m = new Montador(); desenhar(m);
    g.add(new Mesh(m.geometria(), matPeca)); g.position.copy(l.dir).multiplyScalar(nome === 'mar' ? R - .02 : elevar(altura(l.dir)));
    g.quaternion.copy(l.q); g.scale.setScalar(escala); planeta.add(g); return g;
  };
  const clarao = (g, x, y, z, e, op = .8) => { const s = new Sprite(new SpriteMaterial({ map: texBrilho, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: op })); s.position.set(x, y, z); s.scale.setScalar(e); s.userData = { op, e }; g.add(s); brilhos.push(s); };
  const labareda = (g, x, y, z, e) => {
    const f = new Mesh(new LatheGeometry([[0, 0], [.07, .06], [.085, .13], [.05, .24], [0, .36]].map(q => new Vector2(...q)), 7), new MeshBasicMaterial({ color: '#ffb350' }));
    const i = new Mesh(new LatheGeometry([[0, .01], [.04, .05], [.045, .1], [0, .22]].map(q => new Vector2(...q)), 6), new MeshBasicMaterial({ color: '#fff1c9' })); i.position.z = .06;
    const k = new Group(); k.add(f, i); k.position.set(x, y, z); k.scale.setScalar(e); k.userData.e = e; g.add(k); chamas.push(k);
  };
  const chamas = [];

  const gBelem = lugar('belem', m => {
    estrebaria(m);
    casa(m, -1.15, -.55, .42, .34, .38, .4, COR.barro2); casa(m, -.78, -1.0, .36, .3, .34, .15, COR.barro); casa(m, 1.2, -.62, .44, .36, .38, -.45, COR.barro);
    casa(m, .72, -1.05, .38, .3, .34, -.2, COR.barro2, 0); casa(m, 0, -1.25, .4, .32, .36, 0, COR.barro3); casa(m, 1.5, -.05, .34, .28, .32, -.7, COR.barro2);
    casa(m, -1.5, .02, .36, .28, .32, .7, COR.barro);
    ovelha(m, -.72, .55, .5); ovelha(m, .8, .62, 2.6);
  }, 1.12);
  clarao(gBelem, 0, .24, .34, 1.7);
  const gNazare = lugar('nazare', m => {
    casa(m, 0, 0, .74, .52, .6, .12, COR.barro3); casa(m, -.82, -.35, .46, .36, .42, .5, COR.barro); casa(m, .78, -.42, .5, .4, .44, -.4, COR.barro2);
    casa(m, .1, -.85, .46, .34, .4, 0, COR.barro, 0); casa(m, -1.15, .3, .36, .28, .34, 1, COR.barro2); casa(m, 1.15, .22, .38, .3, .34, -.9, COR.barro);
    m.por(new LatheGeometry([[0, 0], [.05, 0], [.085, .08], [.07, .15], [.04, .18], [.05, .21]].map(q => new Vector2(...q)), 9), '#b4673a', { p: [.42, 0, .38], brilho: .5 });
    for (let i = 0; i < 9; i++) m.por(new IcosahedronGeometry(.06, 0), COR.pedra, { p: [-.72 + i * .085, .03, .62 + Math.sin(i) * .02], r: [i, i * 2, 0], brilho: .1 });
  }, 1.02);
  clarao(gNazare, -.1, .2, .4, 1.2, .6);
  const gPastores = lugar('pastores', m => {
    pedras(m, rnd, 8, .15, .9);
    for (let i = 0; i < 3; i++) m.por(new CylinderGeometry(.02, .025, .3, 5), COR.madeira, { p: [0, .05, 0], r: [1.35, i * 1.05, 0], brilho: .8 });
    [[.42, .2, 2.7], [.5, -.25, 3.6], [-.45, .3, .4], [-.55, -.1, 0], [-.3, -.5, 5.4], [.2, -.6, 4.4], [.1, .6, 1.8], [.75, .05, 3.1], [-.8, .25, .3], [.62, .52, 2.4], [-.62, .62, .9]].forEach(([x, z, g]) => ovelha(m, x, z, g, 1.12));
    for (let i = 0; i < 17; i++) { const a = 2.7 + i / 16 * 3.6; for (let j = 0; j < 2; j++) m.por(new IcosahedronGeometry(.085, 0), COR.pedra, { p: [Math.cos(a) * 1.12, .04 + j * .1, Math.sin(a) * 1.02], r: [i, j + i, 0], brilho: .06 }); }
  }, .98);
  labareda(gPastores, 0, .04, 0, .85); clarao(gPastores, 0, .22, .1, 1.8);
  const gBarco = lugar('mar', barco, 1.05); clarao(gBarco, .36, .33, 0, .7, .7);
  const gCandeia = lugar('candeia', candeia, 1.35); labareda(gCandeia, .45, .38, 0, 1.1); clarao(gCandeia, .45, .58, 0, 2.6, .9);
  lugar('egito', m => {
    for (const [x, z, e] of [[-.35, 0, .62], [.4, -.35, .44], [.75, .2, .28]]) m.por(new ConeGeometry(e * .8, e, 4, 1).translate(0, e / 2, 0), '#d9b57c', { p: [x, -.03, z], r: [0, .6, 0] });
    for (const [x, z] of [[-1, .4], [.1, .6], [1.1, .6]]) {
      m.por(new CylinderGeometry(.02, .032, .5, 5), '#7d5c3c', { p: [x, .22, z], r: [0, 0, .08] });
      for (let i = 0; i < 7; i++) { const a = i * .9; m.por(new BoxGeometry(.24, .014, .06), '#5f8550', { p: [x - .02 + Math.cos(a) * .11, .47, z + Math.sin(a) * .11], r: [0, -a, -.42] }); }
    }
  });

  { // oliveiras, ciprestes e arbustos
    const oliveira = new Montador().por(new CylinderGeometry(.05, .1, .42, 5), '#6d5442', { p: [0, .2, 0], r: [0, 0, .12] });
    for (const [x, y, z, e] of [[0, .62, 0, .33], [.22, .52, .08, .24], [-.22, .54, -.04, .25], [.02, .55, -.2, .23]]) oliveira.por(new IcosahedronGeometry(e, 0), '#ffffff', { p: [x, y, z], e: [1, .78, 1] });
    const cipreste = new Montador().por(new CylinderGeometry(.04, .05, .16, 5), '#6d5442', { p: [0, .06, 0] }).por(new LatheGeometry([[0, .1], [.15, .2], [.17, .45], [.09, .95], [0, 1.25]].map(q => new Vector2(...q)), 6), '#ffffff', {});
    const moita = new Montador().por(new IcosahedronGeometry(.2, 0), '#ffffff', { p: [0, .08, 0], e: [1.2, .7, 1] });
    const tons = [['#7c9464', '#8fa172', '#6d8a62', '#a39a5c'], ['#3f6350', '#486d52'], ['#7a8a55', '#a08a52', '#5f7d52']].map(l => l.map(c => new Color(c)));
    const total = leve ? [230, 90, 260] : [420, 150, 520], tam = [.40, .52, .34], d = new Vector3(), q = new Quaternion(), giro = new Quaternion(), M = new Matrix4(), E = new Vector3();
    [oliveira, cipreste, moita].forEach((m, tipo) => {
      const g = m.geometria(), im = new InstancedMesh(g, vestir(new MeshLambertMaterial({ vertexColors: true, flatShading: true }), { borda: .3, folha: true }), total[tipo]);
      let n = 0;
      for (let t = 0; t < 9000 && n < total[tipo]; t++) {
        const z = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - z * z); d.set(Math.cos(a) * s, z, Math.sin(a) * s);
        const h = altura(d); if (h < .05 || h > .45) continue;
        if (tipo < 2 && ruido(d.x * 2.6 + 9, d.y * 2.6, d.z * 2.6) < -.02) continue;
        if (Object.entries(LUGARES).some(([k, l]) => Math.acos(Math.min(1, d.dot(l.dir))) < (k === 'egito' ? .42 : k === 'belem' ? .36 : .29))) continue;
        if (naEstrada(d) < .05) continue;
        q.setFromUnitVectors(Y, d).multiply(giro.setFromAxisAngle(Y, rnd() * 6.283)); const e = tam[tipo] * (.75 + rnd() * .55);
        im.setMatrixAt(n, M.compose(noChao(d, -.015), q, E.set(e, e, e))); im.setColorAt(n, tons[tipo][rnd() * tons[tipo].length | 0]); n++;
      }
      im.count = n; im.frustumCulled = false; planeta.add(im);
    });
  }

  // estrela de Belém e o facho de luz
  const estrela = new Sprite(new SpriteMaterial({ map: texturaEstrela(), color: '#ffdf9e', blending: AdditiveBlending, transparent: true, depthWrite: false }));
  estrela.position.set(0, R + 3.0, 0); estrela.scale.set(1.9, 1.9, 1); planeta.add(estrela);
  const facho = new Mesh(new CylinderGeometry(.03, .62, 2.75, 28, 1, true), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { luz: uniformes.luz },
    vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){ u = uv; vec4 p = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 u; varying vec3 n; varying vec3 v; uniform float luz; void main(){ float m = pow(abs(dot(normalize(n), normalize(v))), 1.8); gl_FragColor = vec4(1., .82, .5, m * (.07 + .26 * u.y * u.y) * smoothstep(0., .22, u.y) * luz); }',
  }));
  facho.position.y = R + 1.55; planeta.add(facho);

  // atmosfera
  const ar = new Mesh(new SphereGeometry(R * 1.26, 48, 32), new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float r = clamp(-dot(normalize(n), normalize(v)), 0., 1.); gl_FragColor = vec4(.36, .58, .95, pow(r, 2.6) * .62); }',
  }));
  planeta.add(ar);

  // nuvens baixas
  const nuvens = new Group(); planeta.add(nuvens);
  { const m = new Montador(), d = new Vector3(), q = new Quaternion(), p = new Vector3();
    for (let i = 0; i < 11; i++) {
      const z = rnd() * 1.4 - 1, a = rnd() * 6.283, s = Math.sqrt(Math.max(0, 1 - z * z)); d.set(Math.cos(a) * s, z, Math.sin(a) * s); q.setFromUnitVectors(Y, d); const n = 3 + rnd() * 4 | 0;
      for (let k = 0; k < n; k++) { p.set((k - n / 2) * .27, 0, (rnd() - .5) * .2).applyQuaternion(q).addScaledVector(d, R + 1.05); const e = new Euler().setFromQuaternion(q); m.por(new IcosahedronGeometry(.2 + rnd() * .13, 1), '#b7cdee', { p: p.toArray(), r: [e.x, e.y, e.z], e: [1.2, .55, 1] }); }
    }
    // Primeiro só a profundidade, depois a cor: assim os gomos da nuvem não aparecem uns por dentro dos outros.
    const g = m.geometria(), molde = new Mesh(g, new MeshBasicMaterial({ colorWrite: false })), nuvem = new Mesh(g, vestir(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .34, depthWrite: false }), { borda: .2 }));
    molde.renderOrder = 5; nuvem.renderOrder = 6; molde.material.transparent = true; nuvens.add(molde, nuvem); }

  // céu estrelado
  { const n = leve ? 420 : 760, p = new Float32Array(n * 3), t = new Float32Array(n);
    for (let i = 0; i < n; i++) { p.set([(rnd() - .5) * 74, (rnd() - .5) * 46, -18 - rnd() * 14], i * 3); t[i] = Math.pow(rnd(), 5) * 3 + 1; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('tam', new BufferAttribute(t, 1));
    cena.add(new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { tempo: uniformes.tempo, dpr: { value: 1 } },
      vertexShader: 'attribute float tam; uniform float tempo; uniform float dpr; varying float b; void main(){ b = .55 + .45 * sin(tempo * (.5 + fract(tam * 7.) ) + position.x * 5.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_PointSize = (tam + 1.) * dpr * 1.25; }',
      fragmentShader: 'varying float b; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .95, .82, smoothstep(.5, .05, d) * b * .85); }' }))); }
  const pontos = cena.children[cena.children.length - 1];

  // ---------- pose: qual lugar está no topo, e onde o planeta aparece na tela ----------
  // raio, x e y são frações da meia altura / meia largura da tela.
  const pose = { x: 0, y: 0, raio: .7, vira: 1, entrada: 1 };
  const de = new Quaternion(), para = new Quaternion(), arrasto = { yaw: 0, pitch: 0 }, ponteiro = { x: 0, y: 0, sx: 0, sy: 0 };
  const giroPara = (nome, tomba, lado = 0) => new Quaternion().setFromEuler(new Euler(tomba * GRAU, 0, 0)).multiply(new Quaternion().setFromAxisAngle(Y, lado * GRAU)).multiply(LUGARES[nome].q.clone().invert());
  const atual = q => q.copy(de).slerp(para, pose.vira);
  let larg = 1, alt = 1, meia = Math.tan(15 * GRAU) * 24;
  const q1 = new Quaternion(), q2 = new Quaternion(), e1 = new Euler();

  const api = {
    pose, arrasto, ponteiro, uniformes, leve,
    // Prepara o giro; quem anima pose.vira de 0 a 1 é o GSAP.
    mirar(nome, tomba, lado) { atual(q1); de.copy(q1); para.copy(giroPara(nome, tomba, lado)); if (de.dot(para) < 0) para.set(-para.x, -para.y, -para.z, -para.w); pose.vira = 0; },
    medir() {
      larg = canvas.clientWidth || 1; alt = canvas.clientHeight || 1; const dpr = Math.min(devicePixelRatio || 1, leve ? 1.5 : 2);
      renderer.setPixelRatio(dpr); renderer.setSize(larg, alt, false); pontos.material.uniforms.dpr.value = dpr; camera.aspect = larg / alt; camera.updateProjectionMatrix();
    },
    quadro(t, parado = false) {
      uniformes.tempo.value = t;
      ponteiro.sx += (ponteiro.x - ponteiro.sx) * .05; ponteiro.sy += (ponteiro.y - ponteiro.sy) * .05;
      const bal = parado ? 0 : Math.sin(t * .16) * .13;
      q2.setFromEuler(e1.set(arrasto.pitch + ponteiro.sy * .05, arrasto.yaw + bal + ponteiro.sx * .1, 0));
      planeta.quaternion.copy(q2).multiply(atual(q1));
      planeta.scale.setScalar(pose.raio * meia / R * pose.entrada); planeta.position.set(pose.x * meia * camera.aspect, pose.y * meia, 0);
      nuvens.rotation.y = t * .012;
      gBarco.rotation.setFromQuaternion(LUGARES.mar.q); gBarco.rotateZ(Math.sin(t * .9) * .05); gBarco.rotateX(Math.sin(t * .7) * .04);
      chamas.forEach((c, i) => { const e = c.userData.e; c.scale.set(e * (1 + Math.sin(t * 9 + i) * .06), e * (1 + Math.sin(t * 7.3 + i * 2) * .1), e); });
      brilhos.forEach((s, i) => {
        // o clarão some quando o lugar passa para trás do planeta
        const frente = q2.copy(planeta.quaternion).multiply(s.parent.quaternion), z = 2 * (frente.y * frente.z + frente.w * frente.x);
        s.material.opacity = passo(-.2, .2, z) * s.userData.op * uniformes.luz.value * (.92 + .08 * Math.sin(t * 4.7 + i * 1.7)); });
      estrela.material.opacity = uniformes.luz.value * (.94 + .06 * Math.sin(t * 1.9)); const e = 1.9 * (.4 + .6 * uniformes.luz.value) * (1 + .03 * Math.sin(t * 1.3)); estrela.scale.set(e, e, 1);
      renderer.render(cena, camera);
    },
    // Posição na tela (px) e se o lugar está virado para quem olha.
    ondeEsta(nome, acima = 1) {
      const l = LUGARES[nome], v = l.dir.clone().multiplyScalar(R + acima), n = l.dir.clone().applyQuaternion(planeta.quaternion);
      planeta.updateMatrixWorld(); planeta.localToWorld(v); v.project(camera);
      return { x: (v.x + 1) / 2 * larg, y: (1 - v.y) / 2 * alt, frente: n.z };
    },
    renderer,
  };
  api.medir(); para.copy(giroPara('belem', 40, 0)); de.copy(para);
  return api;
}
