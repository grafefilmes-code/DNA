// O que se mexe no site. Cada página usa só os blocos que tem.
import { config } from './config.js';

const { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin } = window;
gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
if (MotionPathPlugin) gsap.registerPlugin(MotionPathPlugin);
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
ScrollTrigger.create({ start: 60, end: 'max', toggleClass: { targets: topo, className: 'cheio' } });

// ---------- página do filme: cenários ----------
const minis = $$('.miniaturas a');
if (minis.length) {
  const quadro = $('.quadro'), nome = $('figcaption strong'), texto = $('figcaption span');
  let atual = 0;
  const mostrar = n => {
    n = (n + minis.length) % minis.length; if (n === atual) return;
    minis[atual].removeAttribute('aria-current'); atual = n;
    const a = minis[n]; a.setAttribute('aria-current', 'true');
    const nova = new Image(); nova.src = a.href; nova.alt = a.dataset.nome;
    nome.textContent = a.dataset.nome; texto.textContent = a.dataset.texto;
    const entrar = () => {
      if (minis[atual] !== a) return;
      const velhas = $$('img', quadro); quadro.append(nova);
      const limpar = () => velhas.forEach(v => v.remove());
      if (calmo) limpar(); else gsap.from(nova, { opacity: 0, duration: .5, ease: 'power1.out', onComplete: limpar });
    };
    nova.decode().then(entrar, entrar);
  };
  minis.forEach((a, n) => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); mostrar(n);
    // No celular as miniaturas ficam abaixo da dobra: volta para o quadro grande.
    if (quadro.getBoundingClientRect().top < 0) $('#cenarios').scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' });
  }));
  $$('.seta').forEach(b => b.addEventListener('click', () => mostrar(atual + +b.dataset.anda)));
}

// ---------- copiar e-mail ----------
$('#copiar')?.addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('grafefilmes@gmail.com'); b.textContent = 'Copiado'; }
  catch { getSelection().selectAllChildren($('.canais a')); b.textContent = 'Selecionado'; }
  setTimeout(() => { b.textContent = 'Copiar'; }, 2000);
});

// ---------- estrada dos próximos filmes ----------
if ($('#caminho')) {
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
  let espera;
  addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => { if (innerWidth !== larguraAntes) { larguraAntes = innerWidth; acenderEstrada(); ScrollTrigger.refresh(); } }, 150); });
}

// ---------- a Escritura, desenhada: os traços se escrevem na tela ----------
if (!calmo) {
  const desenhar = (alvos, gatilho, o = {}) => gsap.from(alvos, { drawSVG: '0%', duration: 1.5, ease: 'power2.inOut', stagger: .07, ...o, scrollTrigger: { trigger: gatilho, start: 'top 85%', once: true } });
  $$('.icone').forEach(s => desenhar(s.children, s));
  $$('.retrato').forEach(s => desenhar(s.children, s, { duration: 1.9, stagger: .12 }));
  if ($('#graphe')) gsap.timeline({ scrollTrigger: { trigger: '#graphe', start: 'top 85%', once: true } })
    .from('#graphe path', { drawSVG: '0%', stroke: '#9a5127', strokeWidth: 34, duration: 1.7, ease: 'power2.inOut', stagger: .22 })
    .from('#graphe path', { fillOpacity: 0, duration: .8, stagger: .22, ease: 'power1.out' }, 1);

  // Personagens, atos e portas aparecem sem sair do lugar.
  const grupos = $$('.rostos li, .atos li, .porta');
  if (grupos.length) { gsap.set(grupos, { opacity: 0 }); ScrollTrigger.batch(grupos, { start: 'top 92%', once: true, onEnter: l => gsap.to(l, { opacity: 1, duration: .5, stagger: .08, ease: 'power1.out' }) }); }

  // O quadro do filme anda devagar atrás do texto.
  if (!estreito.matches) {
    if ($('.cartaz')) gsap.fromTo('.cartaz>img', { yPercent: -5 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cartaz', start: 'top top', end: 'bottom top', scrub: true } });
    if ($('#inicio')) gsap.to('#inicio .fundo', { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: true } });
  }

  // O telhado do logo é escrito por uma linha de luz; o título entra palavra por palavra.
  if ($('.telhado')) gsap.from('.telhado', { drawSVG: '50% 50%', duration: 1.1, ease: 'power2.out', delay: .2 });
  document.fonts?.ready.then(() => { const t = SplitText.create('h1', { type: 'words', aria: 'auto' }); gsap.from(t.words, { opacity: 0, duration: .5, stagger: .09, ease: 'power1.out', onComplete: () => t.revert() }); });
}
