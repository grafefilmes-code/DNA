# Site da Grafê Filmes

Site de uma página, sem etapa de montagem: é só subir esta pasta em qualquer hospedagem de site estático (Cloudflare Pages, Netlify, Vercel). Aberto com dois cliques no computador, o planeta não carrega; para ver em casa, rode `python3 -m http.server` nesta pasta (no Windows, `py -m http.server`) e abra `http://localhost:8000`.

## O que trocar e onde

| O quê | Onde |
|---|---|
| Link do filme, hora da estreia, semente do planeta | `js/config.js` |
| Textos, pessoas, e-mail, Instagram, lista de filmes | `index.html` |
| Cores e letras | começo de `css/estilo.css` (são as do DNA v1.0) |
| Fotos e quadros do filme | `img/` |
| Trecho em vídeo | `video/trecho.mp4` |
| Imagem que aparece ao compartilhar o link | `img/compartilhar.jpg` (com o domínio definido, pôr o endereço completo em `og:image`, no `index.html`) |

O e-mail também está em `js/site.js`, no botão "Copiar".

Às 10h de 25/12/2026 (Brasília) o site troca sozinho "Ver a página da estreia" por "Assistir ao filme".

## Como o planeta funciona

`js/mundo.js` desenha tudo em código, sem modelos prontos. Cada seção tem um lugar: Nazaré (O projeto), Belém (Filmes), o barco (Próximos filmes), os pastores (Quem faz) e a candeia (Contato). `js/site.js` move o planeta e anima os traços com GSAP. Sem WebGL, ou com o planeta desligado no rodapé, o fundo vira um quadro do filme.

## Créditos

- GSAP 3.15.0 e plugins (licença padrão da GreenSock, uso gratuito): https://gsap.com
- three.js 0.188.0 (MIT). `js/vendor/three.min.js` traz só as partes usadas, reunidas com esbuild.
- Gentium Book Plus e Andika, SIL International (OFL, em `fontes/OFL.txt`).
