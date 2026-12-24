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

