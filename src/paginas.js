import { adicionais, categorias, comAdicionais, dinheiro, loja, produtos } from './dados.js';
import { home } from './home.js';
import { bancada, fotosAjuda, ingredientes, lanches, regras } from './jogo.js';
import { esc, layout, linkZap } from './layout.js';
import { pecas } from './pecas.js';

const foto = (p, prioridade) => `<img src="${p.foto}" alt="${esc(p.nome)}"${prioridade ? ' fetchpriority="high"' : ' loading="lazy"'}${p.pos ? ` style="object-position:${p.pos}"` : ''}>`;
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function paginaCardapio() {
  const linha = (p) => `<li class="item${p.foto ? ' item--foto' : ''}" data-busca="${esc(semAcento(`${p.nome} ${p.desc ?? ''}`))}">
    <a class="item__link" href="/produto/${p.slug}">
      ${p.foto ? `<span class="item__figura">${foto(p)}</span>` : ''}
      <span class="item__texto"><span class="item__nome">${esc(p.nome)}</span>${p.desc ? `<span class="item__desc">${esc(p.desc)}</span>` : ''}</span>
      <span class="item__preco">${dinheiro(p.preco)}</span>
    </a>
    ${comAdicionais.has(p.categoria) || p.escolha ? '' : `<button class="item__mais" type="button" data-adicionar="${p.slug}" aria-label="Colocar ${esc(p.nome)} na sacola">+</button>`}
  </li>`;
  return layout({
    titulo: 'Cardápio | Max Chef', caminho: '/cardapio', js: ['/js/cardapio.js'], classe: 'pg-cardapio',
    descricao: 'Lanches, marmitas, bebidas, sucos e sobremesas da Max Chef, no Swiss Park, em Campinas.',
    corpo: `<div class="faixa"><h1>Cardápio</h1>
      <div class="campo campo--busca"><label for="busca">Buscar no cardápio</label><input id="busca" type="search" autocomplete="off" placeholder="Ex.: bacon, brie, pistache"></div></div>
    <nav class="trilho" aria-label="Categorias">${categorias.map((c) => `<a href="#${c.id}">${c.nome}</a>`).join('')}</nav>
    <p class="vazio" data-vazio hidden>Nada com esse nome. Tente outra palavra ou <a href="${linkZap('Olá! Vocês têm ')}">pergunte no WhatsApp</a>.</p>
    ${categorias.map((c) => `<section class="prateleira prateleira--${c.id}" id="${c.id}" aria-labelledby="t-${c.id}">
      <header><h2 id="t-${c.id}">${c.nome}</h2>${c.turno ? `<p>${c.turno}</p>` : ''}</header>
      <ul>${produtos.filter((p) => p.categoria === c.id).map(linha).join('')}</ul>
    </section>`).join('')}
    <p class="nota">Preços, receitas e fotos do delivery oficial, conferidos em 30/12/2026. A loja confirma o valor final no pedido.</p>`,
  });
}

export function paginaProduto(p) {
  const cat = categorias.find((c) => c.id === p.categoria);
  const irmaos = produtos.filter((x) => x.categoria === p.categoria && x !== p);
  const i = produtos.indexOf(p) % Math.max(irmaos.length, 1);
  const outros = [...irmaos.slice(i), ...irmaos.slice(0, i)].slice(0, 4);
  return layout({
    titulo: `${p.nome} | Max Chef`, caminho: '/produto', js: ['/js/produto.js'], classe: 'pg-produto',
    descricao: `${p.nome} na Max Chef, Swiss Park, Campinas. ${p.desc ?? ''} Peça pelo WhatsApp.`,
    corpo: `<nav class="migalha" aria-label="Você está em"><a href="/cardapio">Cardápio</a> <span aria-hidden="true">/</span> <a href="/cardapio#${cat.id}">${cat.nome}</a></nav>
    <article class="produto${p.foto ? '' : ' produto--sem-foto'}">
      ${p.foto ? `<div class="produto__figura produto__figura--${cat.id}">${foto(p, true)}</div>` : ''}
      <form class="produto__compra" data-produto="${p.slug}" data-preco="${p.preco}">
        <h1>${esc(p.nome)}</h1>
        <p class="produto__preco">${dinheiro(p.preco)}</p>
        ${p.desc ? `<p class="produto__desc">${esc(p.desc)}</p>` : ''}
        ${cat.turno ? `<p class="produto__turno">${cat.turno}</p>` : ''}
        ${p.maior18 ? '<p><strong>Venda proibida para menores de 18 anos.</strong></p>' : ''}
        ${p.escolha ? `<fieldset class="opcoes"><legend>${p.escolhaTitulo ?? 'Escolha o sabor'}</legend>${p.escolha.map((o, n) => `<label><input type="radio" name="escolha" value="${esc(o)}"${n ? '' : ' checked'}><span>${esc(o)}</span></label>`).join('')}</fieldset>` : ''}
        ${comAdicionais.has(p.categoria) ? `<fieldset class="opcoes opcoes--extras"><legend>Capriche no recheio (até 10)</legend>${adicionais.map((a) => `<label><input type="checkbox" name="extra" value="${esc(a.nome)}" data-preco="${a.preco}"><span>${esc(a.nome)}</span><em>+ ${dinheiro(a.preco)}</em></label>`).join('')}</fieldset>` : ''}
        <div class="campo"><label for="obs">Alguma observação?</label><input id="obs" name="obs" maxlength="200" ${comAdicionais.has(p.categoria) ? 'placeholder="Ex.: sem cebola"' : ''}>${p.nota ? `<small>${esc(p.nota)}</small>` : ''}</div>
        <div class="produto__acao">
          <div class="passo" role="group" aria-label="Quantidade"><button type="button" data-passo="-1" aria-label="Diminuir">−</button><output data-qtd>1</output><button type="button" data-passo="1" aria-label="Aumentar">+</button></div>
          <button class="btn" type="submit">Colocar na sacola <span data-total></span></button>
        </div>
      </form>
    </article>
    <section class="tambem"><h2>Também em ${cat.nome.toLowerCase()}</h2><ul>${outros.map((o) => `<li><a href="/produto/${o.slug}">${o.foto ? `<span>${foto(o)}</span>` : ''}<b>${esc(o.nome)}</b><i>${dinheiro(o.preco)}</i></a></li>`).join('')}</ul></section>`,
  });
}

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const tabelaHorarios = () => `<table class="horarios"><caption>Horários</caption><tbody>${[1, 2, 3, 4, 5, 6, 0].map((d) =>
  `<tr data-dia="${d}"><th scope="row">${DIAS[d]}</th><td>${loja.horarios[d].map(([a, f]) => `${a} às ${f}`).join('<br>')}</td></tr>`).join('')}</tbody></table>`;

function paginaLocalizacao() {
  const destino = `${loja.lat},${loja.lng}`;
  return layout({
    titulo: 'Como chegar | Max Chef', caminho: '/localizacao', mapa: true, classe: 'pg-local',
    descricao: `${loja.endereco}, ${loja.bairro}. Veja no mapa a distância até a Max Chef.`,
    corpo: `<div class="local">
      <div class="local__painel">
        <h1>Como chegar</h1>
        <address>${loja.endereco}<br>${loja.bairro}</address>
        <p class="local__distancia" data-distancia role="status">Compartilhe sua localização para ver a distância até a loja.</p>
        <button class="btn" type="button" data-localizar>Ver minha distância</button>
        <p class="local__rotas">Abrir a rota no <a href="https://www.google.com/maps/dir/?api=1&amp;destination=${destino}" target="_blank" rel="noopener">Google Maps</a> ou no <a href="https://waze.com/ul?ll=${destino}&amp;navigate=yes" target="_blank" rel="noopener">Waze</a></p>
        <p class="nota">Sua posição é usada só no seu aparelho. Ela não é enviada para a Max Chef.</p>
        ${tabelaHorarios()}
      </div>
      <div class="mapa mapa--grande" data-mapa></div>
    </div>`,
  });
}

function paginaJogo() {
  const dados = {
    regras, pecas, lanches,
    nomes: Object.fromEntries(bancada.map((id) => [id, ingredientes[id].nome])),
  };
  const max = regras.porLanche + regras.semErro;
  return layout({
    titulo: 'Correria do Max Chef | Jogo', caminho: '/jogo', css: ['/css/jogo.css'], js: ['/js/jogo.js'], classe: 'pg-jogo', telaCheia: true,
    descricao: `Monte os lanches da Max Chef em ${regras.segundos} segundos e mande seu relatório para a loja.`,
    corpo: `<main class="jogo" id="conteudo">
  <h1 class="so-leitor">Correria do Max Chef</h1>
  <header class="jogo__barra">
    <a class="jogo__redondo" href="/" aria-label="Sair do jogo">✕</a>
    <p class="jogo__marca" aria-hidden="true">Max Chef <span>Correria na cozinha</span></p>
    <button class="jogo__redondo" type="button" data-ajuda aria-label="Como jogar">?</button>
  </header>
  <dl class="jogo__placar">
    <div data-tempo-caixa><dt>Tempo</dt><dd><span data-tempo>${regras.segundos}</span>s</dd></div>
    <div><dt>Pontos</dt><dd data-pontos>0</dd></div>
    <div><dt>Recorde</dt><dd data-recorde>0</dd></div>
  </dl>
  <div class="jogo__tempo"><i data-barra></i></div>
  <section class="jogo__cozinha">
    <div class="jogo__comanda"><p data-numero>Pedido nº 1</p><h2 data-nome aria-live="polite">${lanches[0].nome}</h2><ol data-lista></ol></div>
    <div class="jogo__prato" data-prato></div>
    <p class="jogo__recado" data-recado-jogo role="status"></p>
  </section>
  <div class="jogo__bancada" data-bancada role="group" aria-label="Ingredientes">${bancada.map((id) => `<button class="tecla" type="button" data-id="${id}"><img src="${ingredientes[id].foto}" alt="" draggable="false"><span>${ingredientes[id].nome}</span></button>`).join('')}</div>
</main>
<dialog class="janela" data-janela aria-labelledby="janela-titulo">
  <div class="passo-jogo" data-passo-jogo>
    <div class="passo-jogo__foto" style="${fotosAjuda.lanche}"></div>
    <h2 id="janela-titulo">Monte o lanche da comanda</h2>
    <p>O nome do lanche aparece em cima e a receita logo abaixo. Toque nos ingredientes na ordem da lista: o lanche vai sendo montado de baixo para cima.</p>
  </div>
  <div class="passo-jogo" data-passo-jogo hidden>
    <ul class="passo-jogo__trio">${fotosAjuda.trio.map((e) => `<li style="${e}"></li>`).join('')}</ul>
    <h2>São ${regras.segundos} segundos</h2>
    <p>Cada lanche pronto vale ${regras.porLanche} pontos, ou ${max} se você não errar nenhum ingrediente. Cada erro tira ${regras.perdeSegundos} segundos do relógio.</p>
  </div>
  <form class="passo-jogo" data-passo-jogo data-comecar hidden>
    <h2>Quem vai para a chapa?</h2>
    <p>No fim, você recebe um relatório da partida para mandar no WhatsApp da Max Chef. É assim que a loja sabe quem participou.</p>
    <div class="campo"><label for="j-nome">Seu nome</label><input id="j-nome" name="nome" required minlength="2" maxlength="40" autocomplete="given-name" enterkeyhint="go"></div>
    <button class="btn" type="submit">Começar</button>
  </form>
  <div class="janela__pe"><button class="btn btn--linha" type="button" data-voltar hidden>Voltar</button><span data-conta-passos>1 de 3</span><button class="btn" type="button" data-avancar>Próximo</button></div>
</dialog>
<dialog class="janela janela--relatorio" data-relatorio aria-labelledby="relatorio-titulo"></dialog>
<script type="application/json" id="dados-jogo">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>`,
  });
}

function paginaContato() {
  const vias = [
    ['zap', 'WhatsApp', loja.whatsappVisivel, linkZap('Olá, Max Chef!'), 'Pedidos, encomendas e dúvidas'],
    ['insta', 'Instagram', '@maxchefcampinas', loja.instagram, 'Prato do dia e novidades'],
    ['face', 'Facebook', 'MaxChefCampinas', loja.facebook, 'Página da loja'],
    ['delivery', 'Delivery oficial', 'maxchef.saipos.com', loja.delivery, 'Entrega e retirada, com pagamento online'],
  ];
  return layout({
    titulo: 'Contato | Max Chef', caminho: '/contato', classe: 'pg-contato',
    descricao: `Fale com a Max Chef pelo WhatsApp ${loja.whatsappVisivel} ou pelo Instagram.`,
    corpo: `<div class="contato"><div><h1>Fale com a gente</h1>
      <ul class="vias">${vias.map(([id, n, v, h, d]) => `<li class="via via--${id}"><a href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><b>${n}</b><span>${v}</span><small>${d}</small></a></li>`).join('')}</ul></div>
      <aside><form class="recado" data-recado><h2>Mande um recado</h2>
        <div class="campo"><label for="r-nome">Seu nome</label><input id="r-nome" name="nome" required maxlength="40" autocomplete="given-name"></div>
        <div class="campo"><label for="r-texto">Mensagem</label><textarea id="r-texto" name="texto" required maxlength="500" rows="4"></textarea></div>
        <button class="btn" type="submit">Abrir no WhatsApp</button></form>${tabelaHorarios()}</aside></div>`,
  });
}

function paginaSacola() {
  return layout({
    titulo: 'Sacola | Max Chef', caminho: '/sacola', js: ['/js/sacola.js'], classe: 'pg-sacola',
    descricao: 'Confira seu pedido e envie para a Max Chef pelo WhatsApp.',
    corpo: `<div class="sacola"><h1>Sua sacola</h1><div data-sacola></div>
      <form class="fechar" data-fechar hidden>
        <fieldset class="opcoes"><legend>Como você quer receber?</legend>
          <label><input type="radio" name="modo" value="Retirada" checked><span>Retirar na loja</span></label>
          <label><input type="radio" name="modo" value="Entrega"><span>Entrega</span></label></fieldset>
        <div class="campo"><label for="s-nome">Seu nome</label><input id="s-nome" name="nome" required maxlength="40" autocomplete="name"></div>
        <div class="campo" data-endereco hidden><label for="s-end">Endereço de entrega</label><input id="s-end" name="endereco" maxlength="160" autocomplete="street-address"></div>
        <dl class="conta" data-conta></dl>
        <button class="btn" type="submit">Enviar pedido no WhatsApp</button>
        <p class="nota">O WhatsApp abre com o pedido escrito. Ele só vale depois que você enviar a mensagem e a loja confirmar valor, entrega e pagamento.</p>
      </form></div>`,
  });
}

function paginaBalcao() {
  return layout({
    titulo: 'Participantes do jogo | Max Chef', caminho: '/balcao', js: ['/js/balcao.js'], classe: 'pg-balcao',
    descricao: 'Área da equipe para conferir quem participou do jogo.',
    corpo: `<div class="balcao"><h1>Balcão</h1>
      <form class="balcao__pin" data-entrar hidden><div class="campo"><label for="pin">PIN da equipe</label><input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="off" required></div><button class="btn">Entrar</button><p data-erro role="alert"></p></form>
      <div data-painel hidden>
        <p>Compare o código do relatório que chegou no WhatsApp com a lista.</p>
        <div class="balcao__barra">
          <div class="campo"><label for="filtro">Nome ou código</label><input id="filtro" type="search" autocomplete="off" placeholder="Ex.: MX-7K2PD"></div>
          <div class="campo"><label for="periodo">Período</label><select id="periodo" data-periodo><option value="1">Hoje</option><option value="7">7 dias</option><option value="30">30 dias</option></select></div>
          <button class="btn btn--linha" type="button" data-csv>Baixar planilha</button><button class="btn btn--linha" type="button" data-sair>Sair</button></div>
        <p class="balcao__resumo" data-resumo role="status"></p>
        <div class="tabela"><table><thead><tr><th>Hora</th><th>Nome</th><th>Pontos</th><th>Lanches</th><th>Erros</th><th>Código</th></tr></thead><tbody data-linhas></tbody></table></div>
      </div></div>`,
  });
}

export const paginaNaoEncontrada = () => layout({
  titulo: 'Página não encontrada | Max Chef', caminho: '', descricao: 'Página não encontrada.',
  corpo: '<div class="sacola"><h1>Esta página não existe</h1><p>O endereço pode ter mudado.</p><p><a class="btn" href="/cardapio">Ver o cardápio</a></p></div>',
});

export const rotas = {
  '/': () => layout({
    titulo: 'Max Chef | Hamburgueria e almoço no Swiss Park, Campinas', caminho: '/', mapa: true, classe: 'pg-home',
    descricao: 'Almoço das 11h às 14h30 e hambúrguer das 18h às 23h no Swiss Park, em Campinas. Peça pelo WhatsApp.',
    css: ['/css/home.css'], js: ['/js/home.js'], corpo: home(),
  }),
  '/cardapio': paginaCardapio,
  '/localizacao': paginaLocalizacao,
  '/jogo': paginaJogo,
  '/contato': paginaContato,
  '/sacola': paginaSacola,
  '/balcao': paginaBalcao,
};
