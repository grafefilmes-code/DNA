# Grafê Filmes — Vinhetas de produtora · Decupagem executável

Run: `grafe-filmes-vinheta-v01` · 1920×1080 · 30 fps · H.264 · Remotion 4.0.300
Sistema: Human Motion (`Human Motion/Motion.md`) + regras de marca do Human DNA (`08`, `10`, `12`).
Logo: camadas recortadas da arte enviada (sem redesenho por IA): `remotion/public/logo/*.png`.

## Filosofia visual

Cinema clássico de projeção: sala escura, feixe de projetor, película, grão 35mm. Paleta restrita
da marca, sem teal & orange, sem glow sobre a logo. Serifa EB Garamond em caixa-alta para a copy,
com a logo intocada. Câmera sempre declarada em XYZ/FOV/easing; nada de movimento < 30 frames.

## Paleta técnica

| Função | HEX | Uso |
|---|---|---|
| Background base | `#0A1D3C` / `#133465` | L1 base + vinheta |
| Surface / glow | `#2A5596` @ 0.85 | L2 radial (feixe de projetor) |
| Text | `#FFF1C9` | copy, ícones, logo |
| Accent | `#E68D43` | palavra-chave, progresso, livro |
| Grain | overlay 0.55 | L3, 8 tiles alternando por frame |
| Elemento vivo | `#FFF1C9` @ 0.15–0.5 | L4, 46 partículas de poeira |

## Direção sonora (sem voz)

Trilha e SFX sintetizados em `remotion/audio/gen_audio.py` (48 kHz, estéreo, reverb de convolução),
sincronizados em frame. Nenhuma voz, locução ou diálogo.

---

## Opção 1 — Teaser dinâmico (15 s · 450 f)

Referência de linguagem: "motion graphics dinâmico de 15 s que provoca um lançamento — sem segurar nada".
Copy: TODA GRANDE HISTÓRIA / COMEÇA COM LUZ → QUADRO A QUADRO → DA PÁGINA / À TELA → 3·2·1 → logo.

| # | Frames | Dur. | Tipo visual | Câmera | IN / OUT |
|---|---|---|---|---|---|
| S1 | 0–82 | 2.7 s | 3 correntes de película em Z (-1200/-600/-300), rz -16° | push-in z -500→0, ry 14°→0°, FOV 50→42, inOut 0–75 | flicker on 0–12 / Quad Exit ← 72–82 |
| S2 | 75–170 | 3.2 s | túnel de 14 quadros de película, z = -400 − 600·i | dolly z 0→-7600, rz 0→12°, FOV 60, inOut 0–90; wobble x ±60 y ±30 | Quad Enter 8f / Quad Exit ↑ 85–95 |
| S3 | 163–258 | 3.2 s | livro da logo ×2.6: capa desenha do centro (7–27), páginas revelam (22–52), 6 feixes abrem (37–77) | orbit ry -28°→0°, rx 8°→0°, z -500→0, FOV 45→40, inOut 0–60 | Quad Enter / Quad Exit ↓ 82–95 |
| S4 | 250–334 | 2.8 s | leader de contagem: anel duplo, cruz, varredura cônica laranja, 3·2·1 a cada 25f | zoom 1.08→1, roll 4°→0° (inOut 0–60) | Quad Enter / escala ×2.6 + blur 20 + fade 72–84 |
| S5 | 326–450 | 4.1 s | flash creme 0–16; letras G-r-a-f-e do Z -900 (stagger 4f, 22f cada); livro desce 220px (24–40); linha desenha do centro (40–60); FILMES letra a letra (48+3i); varredura de luz mascarada na logo (74–100) | push scale 1.06→1 (easeOut 6–124); breathing ±0.8% | — |

SFX/trilha: projetor 0–78; kicks nas palavras (14, 24, 32, 42, 50) e boom em "LUZ" (58); pulso 120 BPM
(a cada 15f) 75–315 com baixo em Ré; whooshes a cada quadro do túnel (80–160); riser 120–165; boom 170;
papel 188–218; beeps 1 kHz em 255/280/305; silêncio + riser 320; impacto 332; thud 370 (livro);
plucks FILMES 380+; acorde Ré maior 380–450.

## Opção 2 — Momentos-chave da história (26 s · 780 f)

Referência de linguagem: "vídeo destacando momentos-chave da história" — aqui, do cinema, terminando na Grafê.

| # | Frames | Momento | Ícone animado |
|---|---|---|---|
| Intro | 0–90 | MOMENTOS QUE / MUDARAM O CINEMA | — |
| M1 | 90–162 | 1834 · Zootrópio | tambor com fendas girando |
| M2 | 162–234 | 1895 · Cinematógrafo (Lumière, 1ª sessão pública) | projetor com bobinas + feixe |
| M3 | 234–306 | 1898 · Cinema no Brasil (Baía de Guanabara) | morros + ondas + cantos de quadro |
| M4 | 306–378 | 1927 · Cinema falado (O Cantor de Jazz) | película + trilha óptica + ondas sonoras |
| M5 | 378–450 | 1932 · Technicolor (três faixas) | três círculos em síntese aditiva |
| M6 | 450–522 | 1953 · CinemaScope | quadro 1.33 → 2.39 : 1 |
| M7 | 522–594 | 2002 · Digital | grade de pixels preenchendo |
| Final | 594–780 | 2026 · O PRÓXIMO CAPÍTULO → logo (650) | montagem da logo + varredura (730) |

Câmera: dolly lateral entre estações a cada 1500 px (x = i·1500), 30f inOut por transição, com
`cameraBlend` senoidal: z −260·sin(πp), ry 9°·sin(πp); deriva constante x ±18, y ±10.
Cada cartão: ícone entra 0–20, ano 6–22, rótulo 14–26, legenda palavra a palavra (20 + 3k);
saída Quadruple Exit alternando ↑/↓ entre momentos consecutivos. Linha do tempo em screen-space
com progresso laranja acompanhando a câmera.

SFX/trilha: projetor contínuo; pad I–vi–IV–V em Ré; em cada momento: whoosh (−18f), kick suave, nota
de melodia ascendente (Ré–Fá#–Lá–Si–Ré–Mi–Fá#) + quinta; 2026: kick + pluck; riser; impacto e acorde
na logo (650); plucks em FILMES (~704).

## Checklist de validação

- [x] Logo original recortada em camadas, sem redesenho por IA; cores da marca preservadas
- [x] Background em 4 camadas (base, gradiente, grão, poeira) em todas as cenas
- [x] Tipografia palavra por palavra; saídas Quadruple Exit; direções opostas entre cenas seguidas
- [x] Overlap de 7–8 frames entre cenas (Opção 1); nenhum frame vazio
- [x] Movimentos de câmera ≥ 30 frames, com XYZ/FOV/easing
- [x] Áudio só trilha + SFX, sem voz
- [x] Sem glow/blur na logo final, sem teal & orange, sem bounce/elastic

## Como re-renderizar (Mac e Windows)

Requer Node 18+ e Python 3 com numpy. Na pasta `remotion/`:

```bash
npm install
python3 audio/gen_audio.py public/audio
npx remotion render src/index.ts Opcao1-Teaser ../final/grafe-filmes-opcao1-teaser-15s.mp4 --crf=20
npx remotion render src/index.ts Opcao2-Historia ../final/grafe-filmes-opcao2-historia-26s.mp4 --crf=20
```

No Windows (PowerShell), troque `python3` por `py`. Para ajustar visualmente: `npx remotion studio src/index.ts`.
