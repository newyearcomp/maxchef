import { loja, produtos, porSlug, categorias, situacao } from './dados.js';
import { regras } from './jogo.js';
import { esc, linkZap } from './layout.js';
import { empilhar, pecas } from './pecas.js';

/* ---------- Cena 1: o burguer da casa ---------- */

// De baixo para cima. ar: onde a camada começa (em unidades da peça, largura = 400).
const ordem = [
  { peca: 'bacon', ar: 132, gira: -2, ini: 5, fim: 14 },
  { peca: 'cebola', ar: 226, gira: 2, ini: 13, fim: 22 },
  { peca: 'carne', ar: 292, gira: -1.5, ini: 27, fim: 36 },
  { peca: 'queijo', ar: 412, gira: 2.5, ini: 39, fim: 47 },
  { peca: 'tomate', ar: 512, gira: -3, ini: 50, fim: 58 },
  { peca: 'alface', ar: 574, gira: 2, ini: 56, fim: 64 },
  { peca: 'topo', ar: 662, gira: -3, ini: 67, fim: 76 },
];
const alturas = empilhar(['base', ...ordem.map((c) => c.peca)]);
const pilha = ordem.map((c, i) => ({ ...c, z: alturas[i + 1] }));

// Os nomes são os do post da casa, na ordem em que aparecem. Altura do rótulo: z no desktop,
// m no celular (um por vez) e e no celular sem animação (todos à vista).
const chamadas = [
  { texto: 'Cebola roxa e bacon', lado: 'esq', z: 100, m: 150, e: 60, ini: 21, fim: 27 },
  { texto: 'Burguer 160g', lado: 'dir', z: 142, m: 196, e: 134, ini: 35, fim: 41 },
  { texto: 'Queijo derretido', lado: 'esq', z: 186, m: 232, e: 208, ini: 46, fim: 52 },
  { texto: 'Alface e tomate', lado: 'dir', z: 222, m: 276, e: 282, ini: 63, fim: 69 },
  { texto: 'Pão brioche', lado: 'dir', z: 318, m: 372, e: 356, ini: 75, fim: 80 },
];

const foto = (nome, attrs = '') => `<img src="/img/${nome}.webp" alt="" width="880" height="${Math.round(pecas[nome].alt * 2.2)}" ${attrs}>`;

const camada = ({ peca, z, ar, gira, ini, fim }, i) => foto(peca,
  `class="camada" style="--z:${z};--sobe:${ar - z};--gira:${gira}deg;--i:${i + 1};--ini:${ini};--fim:${fim}"`);

const OVAL = 'M172 10C120 -2 34 2 12 26C-10 54 48 74 108 72C168 70 206 52 194 28C184 8 130 2 78 8';
const chamada = ({ texto, lado, z, m, e, ini, fim }) => `<li class="chamada chamada--${lado}" style="--z:${z};--m:${m};--e:${e};--ini:${ini};--fim:${fim}">
  <svg class="chamada__oval" viewBox="-4 -6 210 86" preserveAspectRatio="none" aria-hidden="true"><path class="risco" pathLength="1" d="${OVAL}"/></svg>
  <svg class="chamada__seta" viewBox="0 0 80 60" aria-hidden="true"><path class="risco" pathLength="1" d="M76 8C52 2 26 14 10 44"/><path class="risco risco--ponta" pathLength="1" d="M8 24L9 46L29 39"/></svg>
  <span>${texto}</span></li>`;

const tabua = '<img class="tabua" src="/img/tabua.webp" alt="" width="1400" height="295">';
const espeto = '<div class="espeto"><img src="/img/espeto.webp" alt="" width="110" height="622"></div>';

const cenaBurguer = () => `<section class="cena" data-cena aria-label="Burguer da casa">
<div class="palco">
  <div class="mesa"></div>
  <div class="abertura">
    <h1><span>Max recheio,</span> <span>max sabor</span></h1>
    <p class="abertura__guia">Hamburgueria à noite e almoço de dia no Swiss Park, em Campinas.</p>
    <p class="abertura__agora">${esc(situacao().texto)}</p>
    <div class="abertura__pedir"><a class="btn btn--claro" href="${linkZap('Olá, Max Chef! Quero pedir o burguer da casa.')}">Pedir o burguer da casa</a>
      <svg class="laco" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true"><path class="risco" pathLength="1" d="M6 12C90 3 210 3 294 8C200 9 110 14 44 24C120 18 190 17 250 20"/></svg></div>
    <div class="abertura__ver"><a class="btn btn--linha" href="/cardapio">Ver cardápio</a></div>
  </div>
  <div class="burguer">
    ${tabua}
    ${foto('base', 'class="camada camada--fixa" style="--z:0"')}
    ${pilha.map(camada).join('')}
    ${espeto}
    <ul class="chamadas">${chamadas.map(chamada).join('')}</ul>
  </div>
</div></section>`;

/* ---------- Cena 2: do almoço à noite ---------- */

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const hora = (h) => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');

/** Lê loja.horarios e resume um turno: dias em que ele existe e o horário. */
function turno(ehDoTurno) {
  const semana = [1, 2, 3, 4, 5, 6, 0];
  const com = semana.filter((d) => loja.horarios[d].some(ehDoTurno));
  const [abre, fecha] = loja.horarios[com[0]].find(ehDoTurno);
  const seguidos = semana.indexOf(com.at(-1)) - semana.indexOf(com[0]) === com.length - 1;
  const dias = seguidos && com.length > 2 ? `${DIAS[com[0]]} a ${DIAS[com.at(-1)]}` : com.map((d) => DIAS[d]).join(', ');
  return { abre, fecha, texto: `De ${dias}, das ${hora(abre)} às ${hora(fecha)}` };
}
const almoco = turno(([a]) => a < '15:00');
const jantar = turno(([a]) => a >= '15:00');

const grau = (h) => { const [a, b] = h.split(':').map(Number); return ((a % 12) + b / 60) * 30; };
const arco = (de, ate, classe) => {
  const p = (g) => { const r = ((g - 90) * Math.PI) / 180; return `${(150 + Math.cos(r) * 84).toFixed(1)} ${(150 + Math.sin(r) * 84).toFixed(1)}`; };
  const a = grau(de), b = grau(ate);
  return `<path class="${classe}" d="M${p(a)}A84 84 0 ${(b - a + 360) % 360 > 180 ? 1 : 0} 1 ${p(b)}" fill="none" stroke-width="13"/>`;
};

const relogio = `<div class="relogio"><img src="/img/relogio.webp" alt="" width="760" height="760"><svg viewBox="0 0 300 300" aria-hidden="true" focusable="false">
${arco(almoco.abre, almoco.fecha, 'arco-dia')}${arco(jantar.abre, jantar.fecha, 'arco-noite')}
<g class="ponteiro ponteiro--minuto"><path d="M147 172L148.4 48H151.6L153 172Z" fill="#17120f"/></g>
<g class="ponteiro ponteiro--hora"><path d="M145.500 170L147 82H153L154.500 170Z" fill="#17120f"/></g>
<circle cx="150" cy="150" r="9" fill="#2b2522"/><circle cx="148" cy="147.500" r="3" fill="#8d8580"/></svg></div>`;

const cenaVirada = () => `<section class="virada" data-cena aria-label="Almoço de dia, hambúrguer à noite">
<div class="virada__palco">
  <div class="dia turno"><div class="turno__texto"><h2>De dia, marmita</h2>
    <p>${almoco.texto}. Marmitas nos tamanhos pequeno e médio.</p>
    <a class="btn btn--linha" href="/cardapio#marmitas">Ver marmitas</a></div>
    <div class="turno__prato"><img src="/img/marmita.webp" alt="Marmita com arroz, feijão, carne, fritas e salada" width="1300" height="626" loading="lazy"></div></div>
  <div class="noite"><div class="noite__dentro turno"><div class="turno__texto"><h2>De noite, hambúrguer</h2>
    <p>${jantar.texto}. São ${produtos.filter((p) => ['lanches', 'frango', 'mignon'].includes(p.categoria)).length} lanches para escolher.</p>
    <a class="btn btn--linha" href="/cardapio#lanches">Ver lanches</a></div>
    <div class="turno__prato"><img src="/img/burguer.webp" alt="Hambúrguer com queijo, bacon, tomate e alface" width="900" height="902" loading="lazy"></div></div></div>
  <div class="virada__relogio">${relogio}</div>
</div></section>`;

/* ---------- Gostinho do cardápio ---------- */

const vitrine = ['max-barbecue', 'max-brie', 'batata-frita-com-cheddar-e-bacon', 'boquinha-de-anjo-mignon', 'max-egg'];

const itemVitrine = (s) => {
  const p = porSlug.get(s);
  return `<li class="vitrine__item"><a href="/produto/${p.slug}"><img src="${p.foto}" alt="" loading="lazy"${p.pos ? ` style="object-position:${p.pos}"` : ''}><span class="vitrine__nome">${esc(p.nome)}</span></a></li>`;
};

const linhaCategoria = (c) => {
  const n = produtos.filter((p) => p.categoria === c.id).length;
  return `<li><a href="/cardapio#${c.id}"><span>${esc(c.nome)}</span><span>${n} ${n === 1 ? 'opção' : 'opções'}</span></a></li>`;
};

const gostinho = () => `<section class="gostinho" aria-labelledby="t-gostinho">
  <div class="gostinho__topo"><h2 id="t-gostinho">Um gostinho do cardápio</h2><a class="btn" href="/cardapio">Ver cardápio completo</a></div>
  <ul class="vitrine">${vitrine.map(itemVitrine).join('')}</ul>
  <div class="gostinho__listas">
    <div><h3>Todos os lanches</h3>
      <p class="lanches">${produtos.filter((p) => p.categoria === 'lanches').map((p) => `<a href="/produto/${p.slug}">${esc(p.nome)}</a>`).join(' ')}</p></div>
    <div><h3>Por categoria</h3><ul class="precos">${categorias.map(linhaCategoria).join('')}</ul></div>
  </div>
</section>`;

/* ---------- Jogo ---------- */

const comanda = [['base', 'Pão'], ['carne', 'Hambúrguer'], ['queijo', 'Queijo'], ['alface', 'Alface'], ['topo', 'Pão']];

const jogo = () => `<section class="chamajogo" aria-labelledby="t-jogo">
  <div class="chamajogo__texto"><h2 id="t-jogo">Correria do Max Chef</h2>
    <p>Você tem ${regras.segundos} segundos na cozinha. Monte cada pedido na ordem da comanda e mande seu relatório no WhatsApp da Max Chef.</p>
    <a class="btn" href="/jogo">Jogar agora</a></div>
  <div class="comanda"><p class="comanda__titulo">Monte nesta ordem</p>
    <ol>${comanda.map(([p, n]) => `<li>${foto(p, 'loading="lazy"')}<span>${n}</span></li>`).join('')}</ol></div>
</section>`;

/* ---------- Onde fica e contato ---------- */

const onde = () => `<section class="onde" aria-labelledby="t-onde">
  <div class="mapa" data-mapa></div>
  <div class="onde__texto"><h2 id="t-onde">Estamos no Swiss Park</h2>
    <address>${esc(loja.endereco)}<br>${esc(loja.bairro)}</address>
    <dl><div><dt>Almoço</dt><dd>${almoco.texto}</dd></div><div><dt>Hambúrguer</dt><dd>${jantar.texto}</dd></div></dl>
    <div class="onde__acoes"><button type="button" class="btn" data-localizar>Ver minha distância</button><a class="btn btn--linha" href="/localizacao">Como chegar</a></div>
    <p data-distancia role="status"></p></div>
</section>`;

const contato = () => `<section class="fale" aria-labelledby="t-fale"><h2 id="t-fale">Fale com a gente</h2>
  <ul><li><a href="${linkZap('Olá, Max Chef!')}"><strong>WhatsApp</strong><span>${loja.whatsappVisivel}</span></a></li>
  <li><a href="${loja.instagram}"><strong>Instagram</strong><span>@${new URL(loja.instagram).pathname.replaceAll('/', '')}</span></a></li>
  <li><a href="${loja.delivery}"><strong>Delivery oficial</strong><span>Peça para entregar</span></a></li></ul></section>`;

export function home() {
  return cenaBurguer() + cenaVirada() + gostinho() + jogo() + onde() + contato();
}
