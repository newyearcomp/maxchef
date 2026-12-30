import { loja, produtos, porSlug, situacao } from './dados.js';
import { lanchePorSlug, regras } from './jogo.js';
import { esc, linkZap } from './layout.js';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const hora = (h) => h.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');

/** Lê loja.horarios e resume um turno: dias em que ele existe e o horário. */
function turno(ehDoTurno) {
  const semana = [1, 2, 3, 4, 5, 6, 0];
  const com = semana.filter((d) => loja.horarios[d].some(ehDoTurno));
  const [abre, fecha] = loja.horarios[com[0]].find(ehDoTurno);
  const seguidos = semana.indexOf(com.at(-1)) - semana.indexOf(com[0]) === com.length - 1;
  const dias = seguidos && com.length > 2 ? `${DIAS[com[0]]} a ${DIAS[com.at(-1)]}` : com.map((d) => DIAS[d]).join(', ');
  return `De ${dias}, das ${hora(abre)} às ${hora(fecha)}`;
}
const almoco = turno(([a]) => a < '15:00');
const jantar = turno(([a]) => a >= '15:00');

const imagem = (p, extra = 'loading="lazy"') => `<img src="${p.foto}" alt="${esc(p.nome)}" ${extra}${p.pos ? ` style="object-position:${p.pos}"` : ''}>`;

const abertura = () => {
  const agora = situacao();
  const p = porSlug.get('max-onion');
  return `<section class="abertura" aria-labelledby="t-abertura">
  <div class="abertura__foto">${imagem(p, 'fetchpriority="high"')}</div>
  <div class="abertura__texto">
    <p class="abertura__agora${agora.aberta ? ' esta-aberta' : ''}" data-situacao>${esc(agora.texto)}</p>
    <h1 id="t-abertura">Max recheio, max sabor</h1>
    <p>Hambúrguer de fraldinha no pão feito na casa, à noite. Marmita no almoço. No Swiss Park, em Campinas.</p>
    <div class="acoes"><a class="btn" href="/cardapio">Ver o cardápio</a><a class="btn btn--linha" href="${linkZap('Olá, Max Chef! Quero fazer um pedido.')}">Pedir no WhatsApp</a></div>
  </div>
</section>`;
};

const VITRINE = ['max-barbecue', 'max-brie', 'duchef', 'max-egg', 'max-cheddar', 'max-chicken-crispy'];
const vitrine = () => `<section class="vitrine" aria-labelledby="t-vitrine">
  <header><h2 id="t-vitrine">Direto da chapa</h2><a href="/cardapio#lanches">Ver todos os lanches</a></header>
  <ul>${VITRINE.map((s) => porSlug.get(s)).map((p) => `<li><a href="/produto/${p.slug}">${imagem(p)}<h3>${esc(p.nome)}</h3><p>${esc(p.desc)}</p></a></li>`).join('')}</ul>
</section>`;

const jogo = () => `<section class="chamajogo" aria-labelledby="t-jogo">
  <div class="chamajogo__foto" style="${lanchePorSlug.get('max-cheddar').estilo}" role="img" aria-label="Max Cheddar"></div>
  <div class="chamajogo__texto"><h2 id="t-jogo">Você monta o lanche em ${regras.segundos} segundos?</h2>
    <p>No jogo, a comanda traz os lanches de verdade da casa, com a receita de cada um. Monte quantos conseguir e mande seu relatório no WhatsApp da Max Chef.</p>
    <a class="btn" href="/jogo">Jogar agora</a></div>
</section>`;

const turnos = () => {
  const c = porSlug.get('combo-max-para-dois');
  return `<section class="turnos" aria-label="Almoço e jantar">
  <div class="turnos__texto">
    <div><h2>Almoço</h2><p>${almoco}. Marmitas nos tamanhos pequeno e médio.</p><a href="/cardapio#marmitas">Ver marmitas</a></div>
    <div><h2>Jantar</h2><p>${jantar}. São ${produtos.filter((p) => ['lanches', 'frango', 'mignon'].includes(p.categoria)).length} lanches, porções e combos.</p><a href="/cardapio#combos">Ver combos</a></div>
  </div>
  <a class="turnos__combo" href="/produto/${c.slug}">${imagem(c)}<span><b>${esc(c.nome)}</b> 2 lanches, batata grande com cheddar e bacon, 2 refrigerantes e 2 cookies</span></a>
</section>`;
};

const onde = () => `<section class="onde" aria-labelledby="t-onde">
  <div class="mapa" data-mapa></div>
  <div class="onde__texto"><h2 id="t-onde">Estamos no Swiss Park</h2>
    <address>${esc(loja.endereco)}<br>${esc(loja.bairro)}</address>
    <p data-distancia role="status"></p>
    <div class="acoes"><button type="button" class="btn" data-localizar>Ver minha distância</button><a class="btn btn--linha" href="/localizacao">Como chegar</a></div>
    <ul class="onde__vias"><li><a href="${linkZap('Olá, Max Chef!')}"><b>WhatsApp</b> ${loja.whatsappVisivel}</a></li>
    <li><a href="${loja.instagram}"><b>Instagram</b> @${new URL(loja.instagram).pathname.replaceAll('/', '')}</a></li>
    <li><a href="${loja.delivery}"><b>Delivery oficial</b> maxchef.saipos.com</a></li></ul></div>
</section>`;

export const home = () => abertura() + vitrine() + jogo() + turnos() + onde();
