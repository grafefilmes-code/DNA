// Conversa entre a página, o GSAP e o planeta.
import { config } from './config.js';

const { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin } = window;
gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin);
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const raiz = document.documentElement;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const estreito = matchMedia('(max-width: 900px)');

// ---------- estreia: troca os textos sozinho ----------
$$('[data-filme]').forEach(a => { a.href = config.filme; });
const estreia = new Date(config.estreia).getTime();
const conferir = () => raiz.classList.toggle('no-ar', Date.now() >= estreia);
conferir();
if (Date.now() < estreia) setInterval(conferir, 20000);

// ---------- menu ----------
const topo = $('#topo'), menu = $('#menu'), abrir = $('#abrir-menu');
const fecharMenu = () => { menu.classList.remove('aberto'); abrir.setAttribute('aria-expanded', 'false'); };
abrir.addEventListener('click', () => abrir.setAttribute('aria-expanded', String(menu.classList.toggle('aberto'))));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { fecharMenu(); abrir.focus(); } });
document.addEventListener('click', e => { if (!topo.contains(e.target)) fecharMenu(); });
const irPara = id => { $('#' + id).scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); };
$$('#menu a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); fecharMenu(); irPara(a.hash.slice(1)); }));
$('.marca-topo').addEventListener('click', e => { e.preventDefault(); irPara('inicio'); });
ScrollTrigger.create({ start: 60, end: 'max', toggleClass: { targets: topo, className: 'cheio' } });
$$('#menu a').forEach(a => ScrollTrigger.create({
  trigger: a.hash, start: 'top 45%', end: 'bottom 45%',
  onToggle: s => s.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'),
}));

// ---------- trecho em vídeo ----------
const caixa = $('#trecho'), video = $('video', caixa);
$$('[data-trecho]').forEach(b => b.addEventListener('click', () => { caixa.showModal(); video.play().catch(() => {}); }));
$('.fechar', caixa).addEventListener('click', () => caixa.close());
caixa.addEventListener('click', e => { if (e.target === caixa) caixa.close(); });
caixa.addEventListener('close', () => video.pause());

// ---------- cenas, copiar e-mail ----------
const rolo = $('#rolo'), andar = n => rolo.scrollBy({ left: n * ($('li', rolo).offsetWidth + 16), behavior: calmo ? 'auto' : 'smooth' });
$$('.seta').forEach(b => b.addEventListener('click', () => andar(+b.dataset.anda)));
rolo.addEventListener('keydown', e => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n) { e.preventDefault(); andar(n); } });
$('#copiar').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('grafefilmes@gmail.com'); b.textContent = 'Copiado'; }
  catch { getSelection().selectAllChildren($('.canais a')); b.textContent = 'Selecionado'; }
  setTimeout(() => { b.textContent = 'Copiar'; }, 2000);
});

// ---------- estrada dos próximos filmes ----------
const caminho = $('#caminho'), estrada = $('#estrada'), chao = $('.chao'), aceso = $('.aceso'), lume = $('.lume');
function tracarEstrada() {
  const L = caminho.clientWidth, A = caminho.clientHeight, ps = $$('.parada').map(p => p.offsetTop + p.offsetHeight / 2);
  const pts = [[estreito.matches ? 18 : L / 2, estreito.matches ? 0 : -30], ...ps.map((y, i) => [estreito.matches ? 18 + (i % 2 ? 8 : -6) : L / 2 + (i % 2 ? 1 : -1) * L * .028, y]), [estreito.matches ? 18 : L / 2, A + 30]];
  let d = `M${pts[0]}`;
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [x, y] = pts[i], m = (b + y) / 2; d += ` C${a},${m} ${x},${m} ${x},${y}`; }
  estrada.setAttribute('viewBox', `0 0 ${L} ${A}`); chao.setAttribute('d', d); aceso.setAttribute('d', d);
}
let andando;
function acenderEstrada() {
  andando?.scrollTrigger.kill(); andando?.kill(); tracarEstrada();
  if (calmo) { lume.style.display = 'none'; return; }
  andando = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: caminho, start: 'top 62%', end: 'bottom 62%', scrub: .6 } })
    .fromTo(aceso, { drawSVG: '0%' }, { drawSVG: '100%' }, 0)
    .fromTo(lume, { motionPath: { path: aceso, align: aceso, start: 0, end: 0 } }, { motionPath: { path: aceso, align: aceso, alignOrigin: [.5, .5], start: 0, end: 1 }, immediateRender: true }, 0);
}
acenderEstrada();
let larguraAntes = innerWidth;
document.fonts?.ready.then(() => { acenderEstrada(); ScrollTrigger.refresh(); });

// ---------- a Escritura, desenhada: os traços se escrevem na tela ----------
if (!calmo) {
  const desenhar = (alvos, gatilho, o = {}) => gsap.from(alvos, { drawSVG: '0%', duration: 1.5, ease: 'power2.inOut', stagger: .07, ...o, scrollTrigger: { trigger: gatilho, start: 'top 82%', once: true } });
  $$('.icone').forEach(s => desenhar(s.children, s));
  $$('.retrato').forEach(s => desenhar(s.children, s, { duration: 1.9, stagger: .12 }));
  gsap.timeline({ scrollTrigger: { trigger: '#graphe', start: 'top 85%', once: true } })
    .from('#graphe path', { drawSVG: '0%', stroke: '#ecb474', strokeWidth: 34, duration: 1.7, ease: 'power2.inOut', stagger: .22 })
    .from('#graphe path', { fillOpacity: 0, duration: .8, stagger: .22, ease: 'power1.out' }, 1);
  if (!estreito.matches) gsap.fromTo('.cartaz>img', { yPercent: -5 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cartaz', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// ---------- planeta ----------
// raio, x e y em frações da meia tela; tomba = quanto o lugar se inclina para quem olha.
const POSES = {
  largo: {
    inicio:  { lugar: 'belem',   raio: .70, x: .40, y: -.27, tomba: 40 },
    projeto: { lugar: 'nazare',  raio: 1.16, x: .62, y: -.78, tomba: 34 },
    contato: { lugar: 'candeia', raio: 1.12, x: .58, y: -.82, tomba: 26 },
  },
  estreito: {
    inicio:  { lugar: 'belem',   raio: .60, x: 0, y: -.72, tomba: 40 },
    projeto: { lugar: 'nazare',  raio: .70, x: 0, y: -.46, tomba: 34 },
    contato: { lugar: 'candeia', raio: .66, x: 0, y: -.46, tomba: 26 },
  },
};
let mundo = null, cenaAtual = 'inicio', ligado = false, janelas = new Set(), tempo = 0, pousado = true;
const placas = $$('#placas button'), tela = $('#mundo');
const poseDe = nome => {
  const p = { ...POSES[estreito.matches ? 'estreito' : 'largo'][nome] };
  if (estreito.matches) { const teto = innerWidth / innerHeight * (nome === 'inicio' ? 1.12 : 1.3); if (p.raio > teto) p.raio = teto;
    // A estrela nasce logo abaixo do último texto da abertura.
    if (nome === 'inicio') { const fim = $$('.aviso').reduce((m, a) => Math.max(m, a.getBoundingClientRect().bottom + scrollY), 0); p.y = 1 - 2 * (fim + 6) / tela.clientHeight - 1.45 * p.raio; } }
  else { const a = innerWidth / innerHeight; if (a < 1.45) p.raio *= Math.max(.6, a / 1.45);
    // O planeta começa depois da coluna de texto.
    const r = p.raio * innerHeight / 2 * 1.06, texto = $(nome === 'inicio' ? '#inicio .chamada' : `#${nome} .texto`).getBoundingClientRect().right;
    p.x = Math.max(p.x, (texto + r - innerWidth / 2) / (innerWidth / 2)); }
  return p;
};
function voar(nome, { rapido = calmo, dur = 1.7 } = {}) {
  cenaAtual = nome; if (!mundo) return;
  const { lugar, tomba, raio, x, y } = poseDe(nome); mundo.mirar(lugar, tomba, 0);
  gsap.killTweensOf(mundo.pose, 'raio,x,y,vira');
  if (rapido) { Object.assign(mundo.pose, { raio, x, y, vira: 1 }); pintar(); return; }
  gsap.to(mundo.pose, { raio, x, y, vira: 1, duration: dur, ease: 'power3.inOut' });
}
// Passar o mouse no menu gira o planeta até o lugar daquela seção.
function espiar(lugar) {
  if (!mundo || calmo || cenaAtual !== 'inicio') return;
  gsap.killTweensOf(mundo.pose, 'vira'); mundo.mirar(lugar, lugar === 'belem' ? 40 : 46, 0); gsap.to(mundo.pose, { vira: 1, duration: 1.3, ease: 'power3.out' });
}
function pintar() {
  if (!mundo) return;
  mundo.quadro(tempo, calmo);
  const mostra = cenaAtual === 'inicio' && pousado && scrollY < innerHeight * .4, vistos = [];
  for (const b of placas) {
    const p = mundo.ondeEsta(b.dataset.lugar, b.dataset.lugar === 'candeia' ? 1.5 : b.dataset.lugar === 'belem' ? .95 : 1.05), w = b.offsetWidth, h = b.offsetHeight;
    const px = Math.min(innerWidth - w - 8, Math.max(8, p.x - w / 2)), py = p.y - h - (b.dataset.lugar === 'mar' ? 44 : 14), livre = !vistos.some(v => Math.abs(v.x - px) < (v.w + w) / 2 + 4 && Math.abs(v.y - py) < 40);
    // A placa de Belém fica ao lado do facho de luz da estrela.
    const desvio = b.dataset.lugar === 'belem' ? w * .85 : 0;
    b.style.transform = `translate(${px + desvio}px,${py}px)`;
    const ve = mostra && p.frente > .12 && livre && p.y < innerHeight - 30; b.classList.toggle('ve', ve); if (ve) vistos.push({ x: px, y: py, w });
  }
}
const quadro = (_, dt) => { if (!ligado || !janelas.size || document.hidden) return; tempo += Math.min(dt / 1000, .05); pintar(); };

function semPlaneta(sim) {
  raiz.classList.toggle('sem-3d', sim); const b = $('#simples'); b.setAttribute('aria-pressed', String(sim)); b.textContent = sim ? 'Ligar o planeta 3D' : 'Desligar o planeta 3D';
}
async function ligarPlaneta(entrada) {
  try {
    if (!mundo) {
      const { criarMundo } = await import('./mundo.js');
      mundo = criarMundo(tela, { semente: config.semente, leve: estreito.matches || matchMedia('(pointer: coarse)').matches });
      tela.addEventListener('webglcontextlost', () => { ligado = false; semPlaneta(true); $('#simples').hidden = true; });
      prepararToque(); if (!calmo) gsap.ticker.add(quadro);
    }
    semPlaneta(false); mundo.medir(); ligado = true; voar(cenaAtual, { rapido: true });
    if (entrada && !calmo) {
      // A estrela acende, o facho desce e as janelas se iluminam.
      pousado = false; mundo.pose.entrada = .93; mundo.uniformes.luz.value = 0;
      gsap.timeline({ onComplete: () => { pousado = true; } })
        .to(mundo.pose, { entrada: 1, duration: 2.2, ease: 'power3.out' }, 0)
        .to(mundo.uniformes.luz, { value: 1, duration: 1.9, ease: 'power2.inOut' }, .5);
    }
  } catch (erro) { console.warn('Planeta 3D indisponível:', erro); ligado = false; semPlaneta(true); $('#simples').hidden = true; }
}
function prepararToque() {
  let ini = null, mexeu = 0;
  const perto = e => { let m = null, d = 70; for (const b of placas) { const p = mundo.ondeEsta(b.dataset.lugar, .25); if (p.frente < .1) continue; const k = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (k < d) { d = k; m = b; } } return m; };
  tela.addEventListener('pointerdown', e => { ini = { x: e.clientX, y: e.clientY, yaw: mundo.arrasto.yaw, pitch: mundo.arrasto.pitch }; mexeu = 0; gsap.killTweensOf(mundo.arrasto); tela.setPointerCapture(e.pointerId); tela.classList.add('puxando'); });
  tela.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { mundo.ponteiro.x = e.clientX / innerWidth * 2 - 1; mundo.ponteiro.y = e.clientY / innerHeight * 2 - 1; }
    if (!ini) { tela.classList.toggle('lugar', cenaAtual === 'inicio' && !!perto(e)); return; }
    const dx = e.clientX - ini.x, dy = e.clientY - ini.y; mexeu = Math.max(mexeu, Math.hypot(dx, dy));
    const k = 3.2 / Math.min(innerWidth, innerHeight); mundo.arrasto.yaw = ini.yaw + dx * k; if (e.pointerType === 'mouse') mundo.arrasto.pitch = Math.max(-1.2, Math.min(1.2, ini.pitch + dy * k));
    if (calmo) pintar();
  });
  const soltar = e => {
    if (!ini) return; const clique = mexeu < 6 && e.type === 'pointerup'; ini = null; tela.classList.remove('puxando');
    // Depois de brincar, o planeta volta devagar para o lugar.
    if (!calmo) gsap.to(mundo.arrasto, { yaw: 0, pitch: 0, delay: 2.5, duration: 2.4, ease: 'power2.inOut' });
    if (clique && cenaAtual === 'inicio') { const b = perto(e); if (b) irPara(b.dataset.para); }
  };
  tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);
}
placas.forEach(b => b.addEventListener('click', () => irPara(b.dataset.para)));
$$('#menu a').forEach(a => { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') espiar(a.dataset.lugar); }); });
menu.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') espiar('belem'); });

// Cada seção transparente leva o planeta para a sua pose; fora delas ele para de ser desenhado.
$$('[data-pose]').forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 40%', onToggle: t => { if (t.isActive && cenaAtual !== s.dataset.pose) voar(s.dataset.pose); } }));
const olho = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? janelas.add(e.target) : janelas.delete(e.target)); if (calmo) pintar(); });
$$('[data-pose]').forEach(s => olho.observe(s));

$('#simples').addEventListener('click', () => {
  const desligar = !raiz.classList.contains('sem-3d');
  try { localStorage.setItem('grafe-sem-3d', desligar ? '1' : ''); } catch {}
  if (desligar) { ligado = false; semPlaneta(true); } else ligarPlaneta(false);
});
let espera;
addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => {
  if (mundo) { mundo.medir(); voar(cenaAtual, { rapido: true }); }
  if (innerWidth !== larguraAntes) { larguraAntes = innerWidth; acenderEstrada(); ScrollTrigger.refresh(); }
}, 150); });

// ---------- abertura ----------
if (!calmo) {
  // O telhado do logo é escrito por uma linha de luz; o título entra palavra por palavra.
  gsap.from('.telhado', { drawSVG: '50% 50%', duration: 1.1, ease: 'power2.out', delay: .2 });
  document.fonts?.ready.then(() => { const t = SplitText.create('h1', { type: 'words', aria: 'auto' }); gsap.from(t.words, { opacity: 0, y: 14, duration: .5, stagger: .09, ease: 'power2.out', onComplete: () => t.revert() }); });
}
let querSimples = false; try { querSimples = !!localStorage.getItem('grafe-sem-3d'); } catch {}
if (querSimples) semPlaneta(true); else ligarPlaneta(true);

// Para conferir a página quadro a quadro.
window.grafe = { get mundo() { return mundo; }, voar, pintar, parar() { gsap.ticker.remove(quadro); }, avancar(s) { tempo += s; pintar(); } };
