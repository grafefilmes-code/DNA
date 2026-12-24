# Site da Grafê Filmes

Site de várias páginas, sem etapa de montagem: é só subir esta pasta em qualquer hospedagem de site estático (Cloudflare Pages, Netlify, Vercel). Para ver em casa, rode `python3 -m http.server` nesta pasta (no Windows, `py -m http.server`) e abra `http://localhost:8000`.

## Páginas

| Página | Arquivo |
|---|---|
| Início | `index.html` |
| Filmes | `filmes.html` |
| O Nascimento de Jesus (abertura, resumo, personagens, cenários, ficha) | `o-nascimento-de-jesus.html` |
| Próximos filmes | `proximos-filmes.html` |
| Quem faz | `quem-faz.html` |
| Contato | `contato.html` |

O menu e o rodapé se repetem em cada arquivo: ao mudar um item, mude nas seis páginas. Para um filme novo, copie `o-nascimento-de-jesus.html`, troque textos e imagens e acrescente o cartão em `filmes.html`.

## O que trocar e onde

| O quê | Onde |
|---|---|
| Link do filme e hora da estreia | `js/config.js` |
| E-mail | `contato.html` e `js/site.js` (botão "Copiar") |
| Cores e letras | começo de `css/estilo.css` (são as do DNA v1.0) |
| Retratos e cenários (fichas oficiais do filme) | `img/personagens/` e `img/cenarios/` |
| Abertura do filme (41 s, 720p) | `video/abertura.mp4`, com a capa em `img/abertura.jpg` |
| Imagem que aparece ao compartilhar o link | `img/compartilhar.jpg` (com o domínio definido, pôr o endereço completo em `og:image`, nas seis páginas) |

Às 10h de 25/12/2026 (Brasília) o site troca sozinho "Ver a página da estreia" por "Assistir ao filme".

## Créditos

- GSAP 3.15.0 e plugins (licença padrão da GreenSock, uso gratuito): https://gsap.com
- Gentium Book Plus e Andika, SIL International (OFL, em `fontes/OFL.txt`).
