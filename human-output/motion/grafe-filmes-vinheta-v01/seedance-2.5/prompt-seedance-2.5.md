# Grafê Filmes — Prompt de animação da logo · Seedance 2.5 (Higgsfield CLI)

Base: `Skills/human-cinematic/reference/seedance-prompt-framework.md` (registro cinético → Seedance; entrega final em chinês; terminar com "无音乐").
Regras do DNA aplicadas (`10-Image-Generation-Engine` §8.2 e `08-Visual-System` §7.3): a IA **não redesenha a logo**. A logo real entra como **frame inicial** (`--start-image`) e precisa permanecer geometricamente idêntica; o que se move é a luz, a câmera e o ambiente — sem glow, blur ou distorção sobre as letras.

- **Referência:** `grafe-filmes-logo.jpg` (a imagem 2000×1125 enviada no chat)
- **Formato:** `16:9` · `1080p` · `8 s` · modo `std` (use `fast` para prévia)
- **Paleta:** navy `#133465` · creme `#FFF1C9` · laranja `#E68D43`

---

## Variação A — "Projeção" (logo travada, mundo vivo) — recomendada

Plano (blocos do framework):
- **QUEM:** a logo Grafê Filmes do frame inicial, plana, centrada, sobre o campo navy.
- **AÇÃO:** um feixe de projetor acende por trás da câmera; a luz varre a logo da esquerda para a direita uma única vez; as páginas creme do livro-acento se movem levemente como papel ao vento; poeira flutua no feixe.
- **CÂMERA:** começa 15% mais próxima, recua lentamente (拉镜) até o enquadramento do frame inicial; 50mm, 24fps.
- **AMBIENTE:** cartela projetada em sala escura; grão 35mm visível; leve oscilação de exposição.
- **LUZ:** projetor 3200K atrás da câmera; vinheta escura nos cantos.
- **SOM:** clique ritmado do projetor 24 quadros/s, motor girando; sem música.

### 🇨🇳 中文版本

**类型：** 剧情（drama）
**氛围/基调：** 放映厅里电影开场前的那一秒，安静、庄重、温暖。
**音效：** 老式放映机启动的机械声，24格/秒的规律咔嗒声，胶片轻微的沙沙声，无音乐。

---

0–2秒：画面从首帧开始，深海军蓝色（#133465）的底色上是完全静止、居中的"Grafê FILMES"标志，标志的字形、比例、颜色与首帧完全一致，不得变形、不得重绘、不得增减任何字母。镜头比首帧近约15%，50mm镜头，24fps，放映机的光束从镜头后方亮起，光线带有轻微的曝光闪烁，空气中的灰尘颗粒在光束中缓慢漂浮。

2–5秒：缓慢拉镜，镜头平稳后退，一道暖白色（3200K）的光带从左向右匀速扫过标志表面一次，像放映机光线掠过银幕；标志上方由橙色（#E68D43）书脊和奶油色（#FFF1C9）书页构成的书本符号中，书页边缘像纸张被微风吹动一样轻轻起伏，幅度极小，书脊保持不动。

5–8秒：镜头停在与首帧完全相同的构图上，标志静止、清晰、锐利，四角有柔和的暗角，画面带有明显的35毫米胶片颗粒和轻微的片门晃动，光束中的灰尘继续漂浮，最后一秒画面稳定定格。

标志始终保持平面、正面、清晰，不加发光、不加模糊、不加阴影，不出现其他文字或元素。无音乐。

### Comando

```bash
REF=$(higgsfield upload create "grafe-filmes-logo.jpg" | grep -oiE '[0-9a-f-]{36}' | head -1)
JOB=$(higgsfield generate create seedance_2_5 \
  --prompt "$(cat prompt-A-zh.txt)" \
  --start-image "$REF" \
  --aspect_ratio "16:9" --resolution "1080p" --duration 8 --genre drama --mode std \
  --json | grep -oiE '[0-9a-f-]{36}' | head -1)
higgsfield generate wait "$JOB" --wait-timeout 30m --json
```

---

## Variação B — "Montagem" (revelação até a logo final)

Só use se o modelo aceitar **frame final** (`--end-image`); a logo real precisa ser o último quadro. Se não aceitar, fique na Variação A.

### 🇨🇳 中文版本

**类型：** 史诗（epic）
**氛围/基调：** 从黑暗到光，一本书变成一部电影。
**音效：** 低沉的鼓点逐渐增强，书页翻动声，放映机启动，最后一记厚重的低频撞击，无音乐。

---

0–3秒：一片接近黑色的深海军蓝空间，一本打开的书从下方仰拍（仰拍，35mm，48fps升格）缓缓翻开，奶油色书页向两侧展开，橙色书脊在顶部形成一个倒V形，书页之间透出一束暖白色光线。

3–6秒：推镜穿过书页之间的光，书页化作一格格胶片画框从镜头两侧飞过，速度逐渐加快，镜头穿过最后一道光芒。

6–8秒：光芒收拢，画面落在尾帧：深海军蓝底色上居中的"Grafê FILMES"标志，与尾帧完全一致，静止、清晰，不得变形或重绘。无音乐。

### Comando

```bash
JOB=$(higgsfield generate create seedance_2_5 \
  --prompt "$(cat prompt-B-zh.txt)" \
  --end-image "$REF" \
  --aspect_ratio "16:9" --resolution "1080p" --duration 8 --genre epic --mode std \
  --json | grep -oiE '[0-9a-f-]{36}' | head -1)
```

---

## Antes de rodar

1. Confirme o ID do modelo e os parâmetros: `higgsfield model list` / `higgsfield model get seedance_2_5`. O framework do repo documenta o Seedance 2.0 (`seedance_2_0`); o 2.5 pode ter outro nome ou parâmetros diferentes (ex.: suporte a `--end-image`).
2. Rode primeiro em `--mode fast` / `720p` para validar se as letras se mantêm intactas.
3. Confira quadro a quadro o "Grafê" e o "FILMES". Se a IA deformar a logo, a correção é compor a logo real por cima na pós (como nas vinhetas Remotion), nunca aceitar a logo redesenhada.
