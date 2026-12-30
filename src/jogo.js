// Conteúdo do jogo: os lanches são os do cardápio, com a receita que a loja publica.
import { FOTO, porSlug } from './dados.js';
import { pecas } from './pecas.js';

export const regras = { segundos: 60, porLanche: 10, semErro: 5, perdeSegundos: 2 };

const ADICIONAL = FOTO.replace('store_item', 'store_choice_item');

// Cada foto: [endereço, largura, altura].
const F = {
  cheddar: [`${FOTO}744b05d5e288e6259433a895298625f2.png`, 583, 440],
  barbecue: [`${FOTO}7a834ca5ca13e8ee86ce0fccfa18c31a.png`, 497, 374],
  cheese: [`${FOTO}d92bd4c91d8b3d1008370e8d5a2925e6.png`, 496, 372],
  egg: [`${FOTO}d5fc89cf5e67e1f352a2b51c91daa4f4.png`, 496, 372],
  kids: [`${FOTO}51d2a5bf9b6fda4be65134387865f941.png`, 498, 375],
  duchef: [`${FOTO}39a6e195733cf6f82af12aa4ba45f859.png`, 597, 447],
};
const adicional = (id) => [`${ADICIONAL}${id}.png`, 481, 482];

/** Mostra só um pedaço 4:3 da foto, começando em (x, y) e com a largura dada. */
function recorte([url, w, h], x, y, largura) {
  const altura = largura * 0.75;
  const pct = (v, sobra) => (sobra > 1 ? Math.min(100, Math.max(0, (v / sobra) * 100)) : 0).toFixed(2);
  return `background-image:url(${url});background-size:${((w / largura) * 100).toFixed(2)}% auto;background-position:${pct(x, w - largura)}% ${pct(y, h - altura)}%`;
}

// Os 9 ingredientes da bancada, sempre nesta ordem e no mesmo lugar.
export const bancada = ['pao', 'carne', 'queijo', 'alface', 'tomate', 'bacon', 'ovo', 'cebola', 'molho'];
export const ingredientes = Object.fromEntries(bancada.map((id) => {
  const peca = id === 'pao' ? 'topo' : id;
  return [id, { nome: pecas[peca].nome, foto: `/img/${peca}.webp` }];
}));

// Fotos dos pop-ups.
export const fotosAjuda = {
  lanche: recorte(F.barbecue, 0, 0, 497),
  trio: [
    recorte(adicional('78feb887f4923482a869f6cba7ea359d'), 40, 80, 420),
    recorte(adicional('693fd6e482d88924fb691d62fb9839d2'), 125, 165, 250),
    recorte(adicional('949ae0b76e759549d2b55dbe57c0b929'), 85, 90, 330),
  ],
};

// janela: [x, y, largura] do pedaço da foto que aparece no relatório. Sem foto publicada: null.
const lanche = (slug, foto, janela, montagem) => {
  const [x, y, largura] = janela ?? [];
  return {
    slug, nome: porSlug.get(slug).nome, montagem,
    estilo: foto && recorte(foto, x, y, largura),
    foto: foto && { url: foto[0], x, y, largura, altura: largura * 0.75 },
  };
};

// Receitas do cardápio que cabem na bancada. Os pedidos chegam sempre nesta ordem, do mais simples ao mais completo.
export const lanches = [
  lanche('max-cheeseburguer', F.cheese, [0, 0, 496], ['pao', 'carne', 'queijo', 'pao']),
  lanche('max-kids', F.kids, [0, 0, 498], ['pao', 'carne', 'queijo', 'molho', 'pao']),
  lanche('max-cheddar', F.cheddar, [90, 118, 429], ['pao', 'molho', 'carne', 'queijo', 'cebola', 'pao']),
  lanche('duchef', F.duchef, [0, 0, 596], ['pao', 'molho', 'carne', 'queijo', 'bacon', 'tomate', 'alface', 'pao']),
  lanche('max-tasty', null, null, ['pao', 'molho', 'carne', 'queijo', 'bacon', 'cebola', 'tomate', 'alface', 'pao']),
  lanche('max-egg', F.egg, [0, 0, 496], ['pao', 'molho', 'carne', 'queijo', 'bacon', 'ovo', 'tomate', 'alface', 'pao']),
];
export const lanchePorSlug = new Map(lanches.map((l) => [l.slug, l]));
