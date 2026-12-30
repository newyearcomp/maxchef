// Conteúdo do jogo: os lanches são os do cardápio, com a receita que a loja publica.
// A ordem de montagem segue o que se vê na foto de cada lanche, de baixo para cima.
import { FOTO, porSlug } from './dados.js';

export const regras = { segundos: 60, porLanche: 10, semErro: 5, perdeSegundos: 2 };

const ADICIONAL = FOTO.replace('store_item', 'store_choice_item');
const CAPA = 'https://static.saipos.com/site_delivery/cover62.png';

// Cada foto: [endereço, largura, altura].
const F = {
  onion: [`${FOTO}2b80001d670a423b30b228ecd5b27a50_42606699.jpeg`, 467, 700],
  honey: [`${FOTO}066d3498d98fe4fb8f96288d335e0b5a_42606913.jpeg`, 467, 700],
  cheddar: [`${FOTO}744b05d5e288e6259433a895298625f2.png`, 583, 440],
  cheddarPerto: [`${FOTO}14372bf5bec3636cfb1febdd95af219b.jpeg`, 466, 700],
  brie: [`${FOTO}2a83784c2da51ada0b9bcad5db013bfd.png`, 585, 439],
  briePerto: [`${FOTO}719145e4499ebe402d998da6e4509474.png`, 497, 374],
  vegetariano: [`${FOTO}280c8095f65ed8de7a8834f53a1287c4.png`, 584, 438],
  vegetarianoPerto: [`${FOTO}609c49c263eb17d7ade9a2df8288c0e4.png`, 498, 373],
  barbecue: [`${FOTO}7a834ca5ca13e8ee86ce0fccfa18c31a.png`, 497, 374],
  cheese: [`${FOTO}d92bd4c91d8b3d1008370e8d5a2925e6.png`, 496, 372],
  egg: [`${FOTO}d5fc89cf5e67e1f352a2b51c91daa4f4.png`, 496, 372],
  kids: [`${FOTO}51d2a5bf9b6fda4be65134387865f941.png`, 498, 375],
  duchef: [`${FOTO}39a6e195733cf6f82af12aa4ba45f859.png`, 597, 447],
  crispy: [`${FOTO}17a48896a5818ea11056fa1cffe49ac3.jpeg`, 700, 700],
  fritas: [`${FOTO}973c9b736b04b7278beef7ddfe387386.png`, 700, 620],
  capa: [CAPA, 850, 250],
};
const adicional = (id) => [`${ADICIONAL}${id}.png`, 481, 482];

/** Mostra só um pedaço 4:3 da foto, começando em (x, y) e com a largura dada. */
function recorte([url, w, h], x, y, largura) {
  const altura = largura * 0.75;
  const pct = (v, sobra) => (sobra > 1 ? Math.min(100, Math.max(0, (v / sobra) * 100)) : 0).toFixed(2);
  return `background-image:url(${url});background-size:${((w / largura) * 100).toFixed(2)}% auto;background-position:${pct(x, w - largura)}% ${pct(y, h - altura)}%`;
}

const ingrediente = (nome, foto, x, y, largura) => ({ nome, estilo: recorte(foto, x, y, largura) });
export const ingredientes = {
  'pao-da-casa': ingrediente('Pão da casa', F.cheese, 120, 20, 240),
  'pao-brioche': ingrediente('Pão brioche', F.crispy, 220, 158, 150),
  'pao-australiano': ingrediente('Pão australiano', F.cheddarPerto, 60, 70, 200),
  'pao-multigraos': ingrediente('Pão multigrãos', F.vegetariano, 185, 90, 140),
  carne: ingrediente('Hambúrguer 160g', adicional('ba3f1ddc114c8768ddaef6411ff758bd'), 50, 130, 430),
  'frango-empanado': ingrediente('Frango empanado', F.crispy, 430, 370, 130),
  abobrinha: ingrediente('Abobrinha gratinada', F.vegetariano, 240, 275, 110),
  queijo: ingrediente('Queijo', adicional('2da6dc11e89211dacfa709b277b38731'), 30, 80, 440),
  'queijo-prato': ingrediente('Queijo prato', adicional('6615112628a54164f121f6f040baeb5b'), 60, 150, 360),
  cheddar: ingrediente('Cheddar', adicional('949ae0b76e759549d2b55dbe57c0b929'), 85, 90, 330),
  'american-cheese': ingrediente('American Cheese', F.cheddarPerto, 60, 352, 125),
  'queijo-branco': ingrediente('Queijo branco', F.vegetarianoPerto, 240, 155, 90),
  'brie-empanado': ingrediente('Brie empanado', adicional('086a951cffab3052db4a14deb2682771'), 0, 90, 480),
  'catupiry-empanado': ingrediente('Catupiry empanado', F.honey, 160, 432, 60),
  bacon: ingrediente('Bacon', adicional('78feb887f4923482a869f6cba7ea359d'), 40, 80, 420),
  ovo: ingrediente('Ovo na chapa', F.egg, 100, 210, 160),
  tomate: ingrediente('Tomate', adicional('560fb9071ec0272711e9b048eb5f54f6'), 60, 170, 340),
  alface: ingrediente('Alface', adicional('c1f32d9be95049cd7c7bc81ca49b131e'), 125, 135, 250),
  rucula: ingrediente('Rúcula', F.briePerto, 100, 65, 130),
  pepino: ingrediente('Pepino', F.vegetarianoPerto, 145, 142, 75),
  'cebola-roxa': ingrediente('Cebola roxa', adicional('693fd6e482d88924fb691d62fb9839d2'), 125, 165, 250),
  'cebola-caramelizada': ingrediente('Cebola caramelizada', adicional('d605c3401cc47844dbfa334d6da3134d'), 60, 40, 420),
  'onion-rings': ingrediente('Onion rings', F.onion, 185, 437, 70),
  'geleia-pimenta': ingrediente('Geleia de pimenta', F.briePerto, 230, 205, 90),
  'molho-barbecue': ingrediente('Molho barbecue', F.capa, 462, 133, 112),
  'molho-especial': ingrediente('Molho especial', adicional('faa0daa7f1a14f931ba095d547850e51'), 90, 130, 340),
  'molho-tomate': ingrediente('Molho de tomate', F.fritas, 220, 70, 170),
  // Sem foto publicada: só a cor do molho.
  'mostarda-mel': { nome: 'Mostarda e mel', estilo: 'background:radial-gradient(60% 45% at 35% 25%,#ffdf86,#0000 70%),linear-gradient(160deg,#e9ac2b,#b97708)' },
};

// janela: [x, y, largura] do pedaço da foto que aparece no jogo.
// montagem: [ingrediente, altura da foto (em px) até onde ela aparece quando o ingrediente entra].
const lanche = (slug, foto, janela, montagem) => {
  const [x, y, largura] = janela;
  const altura = largura * 0.75;
  return {
    slug, nome: porSlug.get(slug).nome, estilo: recorte(foto, x, y, largura),
    foto: { url: foto[0], x, y, largura, altura },
    montagem: montagem.map(([id, topo], i) => ({ id, corte: i === montagem.length - 1 ? 0 : Math.round(((topo - y) / altura) * 1000) / 10 })),
  };
};

export const lanches = [
  lanche('max-cheeseburguer', F.cheese, [0, 0, 496], [['pao-da-casa', 262], ['carne', 222], ['queijo', 190], ['pao-da-casa']]),
  lanche('max-cheddar', F.cheddar, [90, 118, 429], [['pao-australiano', 398], ['molho-especial', 385], ['carne', 350], ['cheddar', 322], ['cebola-caramelizada', 282], ['pao-australiano']]),
  lanche('max-kids', F.kids, [0, 0, 498], [['pao-da-casa', 325], ['carne', 280], ['queijo', 250], ['molho-especial', 236], ['pao-da-casa']]),
  lanche('max-chicken-crispy', F.crispy, [30, 130, 640], [['pao-brioche', 460], ['molho-especial', 436], ['frango-empanado', 385], ['tomate', 345], ['alface', 262], ['pao-brioche']]),
  lanche('duchef', F.duchef, [0, 0, 596], [['pao-da-casa', 325], ['molho-especial', 310], ['carne', 275], ['queijo', 215], ['bacon', 180], ['tomate', 145], ['alface', 95], ['pao-da-casa']]),
  lanche('max-onion', F.onion, [14, 240, 440], [['pao-brioche', 503], ['carne', 488], ['american-cheese', 475], ['bacon', 462], ['molho-barbecue', 454], ['onion-rings', 434], ['pao-brioche']]),
  lanche('max-honey', F.honey, [20, 270, 380], [['pao-brioche', 502], ['carne', 474], ['catupiry-empanado', 436], ['mostarda-mel', 430], ['tomate', 424], ['rucula', 418], ['pao-brioche']]),
  lanche('max-egg', F.egg, [0, 0, 496], [['pao-da-casa', 350], ['molho-especial', 336], ['carne', 305], ['queijo', 280], ['bacon', 245], ['ovo', 200], ['tomate', 165], ['alface', 120], ['pao-da-casa']]),
  lanche('max-barbecue', F.barbecue, [0, 0, 497], [['pao-brioche', 310], ['carne', 268], ['molho-barbecue', 250], ['queijo-prato', 222], ['bacon', 200], ['cebola-roxa', 172], ['tomate', 145], ['rucula', 98], ['molho-especial', 88], ['pao-brioche']]),
  lanche('max-brie', F.brie, [0, 0, 585], [['pao-brioche', 385], ['carne', 345], ['molho-barbecue', 328], ['brie-empanado', 290], ['geleia-pimenta', 262], ['tomate', 250], ['cebola-roxa', 215], ['rucula', 190], ['molho-especial', 180], ['pao-brioche']]),
  lanche('max-vegetariano', F.vegetariano, [0, 0, 584], [['pao-multigraos', 352], ['alface', 325], ['molho-tomate', 312], ['abobrinha', 272], ['queijo-branco', 232], ['pepino', 215], ['cebola-roxa', 192], ['molho-especial', 185], ['pao-multigraos']]),
];
export const lanchePorSlug = new Map(lanches.map((l) => [l.slug, l]));
