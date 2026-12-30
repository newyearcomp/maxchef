import { loja, situacao } from './dados.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const linkZap = (texto) => `https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(texto)}`;

const abas = [
  ['/', 'Início'],
  ['/cardapio', 'Cardápio'],
  ['/localizacao', 'Como chegar'],
  ['/jogo', 'Jogo'],
  ['/contato', 'Contato'],
];

const LEAFLET = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<script defer src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<script defer src="/js/mapa.js"></script>`;

export function layout({ titulo, descricao, caminho, corpo, css = [], js = [], mapa = false, classe = '', telaCheia = false }) {
  const agora = situacao();
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:locale" content="pt_BR">
<meta name="theme-color" content="#8e0909">
<link rel="icon" href="${loja.logo}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${telaCheia ? 'family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700' : 'family=Asap:ital,wght@0,400..800;1,700&family=Bevan'}&display=swap">
<link rel="stylesheet" href="/css/base.css">
<link rel="stylesheet" href="/css/paginas.css">
${css.map((c) => `<link rel="stylesheet" href="${c}">`).join('\n')}
<script defer src="/js/site.js"></script>
${mapa ? LEAFLET : ''}
${js.map((c) => `<script defer src="${c}"></script>`).join('\n')}
</head>
<body class="${classe}">
${telaCheia ? corpo : `<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
  <a class="topo__marca" href="/" aria-label="Max Chef, página inicial"><img src="${loja.logo}" alt="" width="56" height="56"><span>Max Chef</span></a>
  <button class="topo__menu" type="button" aria-expanded="false" aria-controls="abas">Menu</button>
  <nav class="topo__abas" id="abas" aria-label="Principal">
    ${abas.map(([h, n]) => `<a href="${h}"${caminho === h ? ' aria-current="page"' : ''}>${n}</a>`).join('')}
  </nav>
  <a class="topo__sacola" href="/sacola">Sacola <span class="topo__qtd" data-qtd-sacola>0</span></a>
</header>
<main id="conteudo">${corpo}</main>
<footer class="rodape">
  <div class="rodape__marca"><strong>Max Chef</strong><span>${loja.slogan}</span></div>
  <p class="rodape__situacao ${agora.aberta ? 'esta-aberta' : ''}" data-situacao>${agora.texto}</p>
  <address>${loja.endereco}<br>${loja.bairro}</address>
  <p class="rodape__links"><a href="${linkZap('Olá, Max Chef!')}">WhatsApp ${loja.whatsappVisivel}</a>
  <a href="${loja.instagram}">Instagram</a> <a href="${loja.delivery}">Delivery oficial</a></p>
</footer>`}
<div class="aviso" role="status" aria-live="polite" hidden></div>
</body>
</html>`;
}
