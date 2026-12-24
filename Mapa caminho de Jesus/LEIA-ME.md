# Mapa do caminho de Jesus (guardado para depois)

Código do planeta 3D que saiu do site em 24/12/2026. Serve de ponto de partida para o mapa que mostra o caminho de Jesus no filme. Ainda não é o mapa, e não abre sozinho.

- `js/mundo.js`: relevo, casas, árvores, estrela e lugares (`LUGARES`: Belém, Nazaré, pastores, mar, candeia, Egito) e estradas entre eles. `criarMundo(canvas, { semente, leve })`.
- `js/mover-planeta.js`: trecho do antigo `site.js` que gira o planeta até cada lugar com GSAP e trata toque e mouse. Depende das variáveis daquele arquivo.
- `planeta.css`: estilo do fundo e das placas.
- `js/vendor/three.min.js`: three.js 0.188.0 (MIT), só com as partes usadas.

A página inteira, funcionando com o planeta, está no commit `e6bfedf`, pasta `Site Grafe Filmes`.
