// Fonte única de verdade do site: loja, horários e cardápio.
// Preços, receitas e fotos conferidos em https://maxchef.saipos.com/home em 30/12/2026.
// O delivery troca de cardápio por turno: os lanches só aparecem lá depois das 18h, e as marmitas no almoço.

export const loja = {
  nome: 'Max Chef',
  slogan: 'Max recheio, max sabor',
  endereco: 'Avenida Francisco Alfredo Júnior, 497',
  bairro: 'Swiss Park, Campinas/SP',
  // Ponto do "MaxChef Hamburgueria" no Google Maps.
  lat: -22.9607968,
  lng: -47.0652324,
  whatsapp: '5519989612065',
  whatsappVisivel: '(19) 98961-2065',
  instagram: 'https://www.instagram.com/maxchefcampinas/',
  facebook: 'https://www.facebook.com/MaxChefCampinas/',
  delivery: 'https://maxchef.saipos.com/home',
  logo: 'https://static.saipos.com/saipos-estatico/site-data/77127/logo/6cf0027ce167580be1a866959cb6fa5f2023-03-27T1819-b3fdb9233bfa591bc2b7559b2d5afd25.jpg',
  // Índice = dia da semana (0 = domingo). Cada turno: [abre, fecha].
  horarios: [
    [['18:00', '23:00']],
    [['11:00', '14:30']],
    [['11:00', '14:30'], ['18:00', '23:00']],
    [['11:00', '14:30'], ['18:00', '23:00']],
    [['11:00', '14:30'], ['18:00', '23:00']],
    [['11:00', '14:30'], ['18:00', '23:00']],
    [['18:00', '23:00']],
  ],
};

export const categorias = [
  { id: 'combos', nome: 'Combos', turno: 'Com fritas e bebida, das 18h às 23h' },
  { id: 'lanches', nome: 'Hambúrgueres', turno: 'Das 18h às 23h' },
  { id: 'frango', nome: 'Lanches de frango', turno: 'Das 18h às 23h' },
  { id: 'mignon', nome: 'Lanches de filé mignon', turno: 'Das 18h às 23h' },
  { id: 'porcoes', nome: 'Porções', turno: 'Das 18h às 23h' },
  { id: 'marmitas', nome: 'Marmitas', turno: 'Almoço, das 11h às 14h30' },
  { id: 'bebidas', nome: 'Bebidas' },
  { id: 'sucos', nome: 'Sucos' },
  { id: 'sobremesas', nome: 'Sobremesas' },
  { id: 'diversos', nome: 'Molhos e pão' },
];

// Categorias que aceitam os adicionais (até 10), como no delivery oficial.
export const comAdicionais = new Set(['combos', 'lanches', 'frango', 'mignon']);

export const adicionais = [
  ['Alface', 2.5], ['Rodela de tomate', 2.5], ['Cebola roxa', 2.5],
  ['Cebola caramelizada', 5], ['Bacon', 6.5], ['Ovo', 4.5], ['Presunto', 5],
  ['Hambúrguer de fraldinha 180g', 13], ['Filé mignon', 15], ['Filé de frango', 9.9],
  ['Queijo prato', 6], ['Queijo mussarela', 6], ['Queijo cheddar', 9],
  ['Queijo catupiry', 9], ['Queijo gorgonzola', 9], ['Cream cheese', 9],
  ['Brie empanado', 10], ['Catupiry empanado', 12], ['Azeitona preta', 4],
  ['Maionese da casa de alho', 3.5], ['Maionese da casa de azeitona', 3.5],
  ['Molho barbecue', 3.5], ['Geleia de pimenta', 5],
].map(([nome, preco]) => ({ nome, preco }));

export const FOTO = 'https://static.saipos.com/saipos-estatico/img-items/77127/store_item/';

export const slug = (t) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const item = (categoria) => ([nome, preco, extra = {}]) => ({
  slug: slug(nome), nome, preco, categoria, ...extra,
  foto: extra.foto ? FOTO + extra.foto + (extra.foto.includes('.') ? '' : '.png') : null,
});

const BEBIDAS_DO_COMBO = ['Coca-Cola', 'Coca-Cola Zero', 'Pepsi', 'Guaraná', 'Guaraná Zero', 'Sprite', 'Fanta Laranja', 'Fanta Uva',
  'Schweppes Citrus', 'Água tônica', 'Água tônica zero', 'Ice Tea pêssego', 'Água sem gás', 'Água com gás'];
const combo = (nome, preco, foto, desc) => [`Combo ${nome}`, preco, {
  foto, desc: `${desc} Acompanha fritas e bebida.`, escolha: BEBIDAS_DO_COMBO, escolhaTitulo: 'Escolha a bebida',
  nota: 'Para trocar a bebida por suco (+ R$ 3,50), escreva o sabor na observação.',
}];

// pos: que parte da foto fica visível quando ela é cortada (object-position).
const R = {
  cheddar: 'Hambúrguer de fraldinha 160g, cheddar gratinado, cebola caramelizada e molhos especiais no pão australiano.',
  honey: 'Hambúrguer artesanal 160g, catupiry empanado, molho de mostarda e mel, rúcula e tomate no pão brioche.',
  onion: 'Hambúrguer de fraldinha 160g, American Cheese gratinado, molho barbecue, bacon crocante e onion rings no pão brioche.',
  tasty: 'Hambúrguer de fraldinha 160g, American Cheese gratinado, bacon crocante, cebola roxa, molho Tasty, alface e tomate no pão brioche.',
  brie: 'Hambúrguer de fraldinha 160g, brie empanado, cebola roxa, tomate, geleia de pimenta, rúcula, barbecue e molhos especiais no pão brioche.',
  duchef: 'Hambúrguer de fraldinha 160g, queijo gratinado, bacon crocante, tomate, alface e molhos especiais no pão bola da casa.',
  barbecue: 'Hambúrguer de fraldinha 160g, queijo prato gratinado, bacon crocante, molho barbecue, cebola roxa, tomate, rúcula e molhos especiais no pão brioche.',
  cheese: 'Hambúrguer de fraldinha 160g com queijo derretido no pão feito na casa.',
  egg: 'Hambúrguer de fraldinha 160g, queijo gratinado, bacon crocante, tomate, alface, ovo na chapa e molhos especiais no pão bola da casa.',
  vegetariano: 'Abobrinha grelhada e gratinada com parmesão, queijo branco derretido, pepino, cebola roxa, molho de tomate rústico, molho especial e alface no pão multigrãos da casa.',
  kids: 'Hambúrguer de fraldinha com queijo gratinado e molhos especiais no pão feito na casa.',
  crispy: 'Filé de frango empanado, tomate, alface e molhos da casa no pão brioche.',
};

export const produtos = [
  ...[
    combo('Max Cheeseburguer', 46.9, '5989854e3bce2b0a86ab023e12eb126b.jpeg', R.cheese),
    combo('Max Tasty', 57.9, null, R.tasty),
    combo('Max Onion', 57.9, '2b80001d670a423b30b228ecd5b27a50_42606699.jpeg', R.onion),
    combo('Max Honey', 57.9, '066d3498d98fe4fb8f96288d335e0b5a_42606913.jpeg', R.honey),
    combo('Max Barbecue', 55.9, 'e2258e005d929233e0e75e38c7b0bc2c', R.barbecue),
    combo('Max Brie', 59.5, '2a83784c2da51ada0b9bcad5db013bfd', R.brie),
    combo('Max Cheddar', 51.9, '744b05d5e288e6259433a895298625f2', R.cheddar),
    combo('Max Kids', 40.9, '1454713589a5a1cfb0dcd4e01e20ba21', R.kids),
    combo('Max Egg', 57.9, '036777c0b9ab5f8bb70a61c5cf8f5f54', R.egg),
    combo('Max Chicken Crispy', 46.9, 'cff1e060101495f38aa2849dd237a5a6.jpeg', R.crispy),
    combo('DuChef', 55.9, '2a67faa38cec9b867b3a5d84c3c3530d', R.duchef),
    combo('Max Vegetariano', 48.9, '280c8095f65ed8de7a8834f53a1287c4', R.vegetariano),
    ['Combo Max para dois', 136, {
      foto: '0ba416db6cdcf39d0c1c8f5ba46b97fd', desc: 'Barca com 2 lanches à escolha (exceto o Max Brie), batata grande com cheddar e bacon, 2 refrigerantes e 2 cookies da casa. Serve 2 pessoas.',
      nota: 'Escreva na observação os 2 lanches e os 2 refrigerantes. A loja confirma o valor final conforme a escolha.',
    }],
  ].map(item('combos')),

  ...[
    ['Max Onion', 45.9, { foto: '2b80001d670a423b30b228ecd5b27a50_42606699.jpeg', pos: '50% 74%', desc: R.onion }],
    ['Max Cheddar', 39.9, { foto: '14372bf5bec3636cfb1febdd95af219b.jpeg', pos: '50% 38%', desc: R.cheddar }],
    ['Max Brie', 47.5, { foto: '719145e4499ebe402d998da6e4509474', desc: R.brie }],
    ['Max Barbecue', 43.9, { foto: '7a834ca5ca13e8ee86ce0fccfa18c31a', desc: R.barbecue }],
    ['DuChef', 43.9, { foto: '39a6e195733cf6f82af12aa4ba45f859', desc: R.duchef }],
    ['Max Egg', 45.9, { foto: 'd5fc89cf5e67e1f352a2b51c91daa4f4', desc: R.egg }],
    ['Max Honey', 45.9, { foto: '066d3498d98fe4fb8f96288d335e0b5a_42606913.jpeg', pos: '50% 78%', desc: R.honey }],
    ['Max Tasty', 45.9, { desc: R.tasty }],
    ['Max Cheeseburguer', 34.9, { foto: 'd92bd4c91d8b3d1008370e8d5a2925e6', desc: R.cheese }],
    ['Max Vegetariano', 36.9, { foto: '609c49c263eb17d7ade9a2df8288c0e4', desc: R.vegetariano }],
    ['Max Kids', 28.9, { foto: '51d2a5bf9b6fda4be65134387865f941', desc: R.kids }],
  ].map(item('lanches')),

  ...[
    ['Max Chicken Crispy', 34.9, { foto: '17a48896a5818ea11056fa1cffe49ac3.jpeg', desc: R.crispy }],
    ['Max Frango 1', 39, { desc: 'Filé de frango, queijo, bacon, tomate e alface no brioche.' }],
    ['Max Frango 2', 44.5, { desc: 'Filé de frango, queijo, presunto, bacon, azeitona preta e salada no brioche.' }],
    ['Max Frango 3', 42, { desc: 'Filé de frango, queijo, presunto, milho, catupiry e salada no brioche.' }],
    ['Max Frango 4', 45, { desc: 'Filé de frango, queijo, presunto, catupiry, bacon e salada.' }],
    ['Max Frango 5', 36, { desc: 'Filé de frango, queijo, presunto, ovo e salada no brioche.' }],
    ['Max Frango 6', 42, { desc: 'Filé de frango, cream cheese, mussarela, cebola roxa e salada no brioche.' }],
    ['Boquinha de Anjo Frango', 42, { desc: 'Filé de frango, catupiry, mussarela, rúcula e tomate, em formato boquinha de anjo.' }],
  ].map(item('frango')),

  ...[
    ['Max Mignon 7', 41, { desc: 'Filé mignon e mussarela no pão brioche.' }],
    ['Max Mignon 8', 45, { desc: 'Filé mignon, queijo, vinagrete e salada.' }],
    ['Max Mignon 9', 45, { desc: 'Filé mignon, queijo, presunto, ovo e cebola roxa.' }],
    ['Max Mignon 10', 53.5, { desc: 'Filé mignon, queijo, bacon, alface e tomate no brioche.' }],
    ['Max Mignon 11', 55.5, { desc: 'Filé mignon, queijo, presunto, bacon, azeitona preta e salada no brioche.' }],
    ['Max Mignon 12', 56.5, { desc: 'Filé mignon, queijo, milho, catupiry e salada no brioche.' }],
    ['Boquinha de Anjo Mignon', 49, { foto: 'f165d79493f72f9e2edf32e18934c11f.jpeg', desc: 'Filé mignon, creme de gorgonzola, mussarela, tomate, rúcula e maionese.' }],
  ].map(item('mignon')),

  ...[
    ['Batata Frita com Cheddar e Bacon', 44, { foto: '17d6306da0e89471e607d0cba3f89a71' }],
    ['Batata Frita G', 32, { foto: '973c9b736b04b7278beef7ddfe387386' }],
    ['Batata Frita Individual', 15, { foto: '34b134efcb059ea8362dee9c6dcb593c', desc: 'Serve 1 pessoa.' }],
    ['Onion Rings', 18.9, { desc: 'Porção individual com 6 unidades.' }],
    ['Brie Empanado com Geleia de Pimenta', 15],
  ].map(item('porcoes')),

  ...[
    ['Marmitex Pequena', 25],
    ['Marmitex Média', 30],
  ].map(item('marmitas')),

  ...[
    ['Coca-Cola 350ml', 9, { foto: '28a2e0ed4ece159ab73806af641cf861' }],
    ['Coca-Cola Zero 350ml', 9, { foto: '65f1cc2a7f85cc7d471ea1572898e489' }],
    ['Coca-Cola Mini 200ml', 5],
    ['Coca-Cola Mini Zero 200ml', 5],
    ['Pepsi 350ml', 9, { foto: '376c068630ef2b04acca851723e2901b' }],
    ['Guaraná Antarctica 350ml', 9, { foto: '3ae588b16f46d379c0a4eb3ea9bfa70c' }],
    ['Guaraná Antarctica Zero 350ml', 9, { foto: 'ae725202fe461e2c1c343b8a16360213' }],
    ['Sprite 350ml', 9, { foto: '503632f0a3c262dcf51fc5b85554c0d6' }],
    ['Fanta Laranja 350ml', 9],
    ['Fanta Uva 350ml', 9],
    ['Schweppes Citrus 350ml', 9, { foto: '57a7ba4f77448430344e4c6b07cb7aef' }],
    ['Água Tônica 350ml', 9, { foto: 'cc4db2bf626b5c537680d39177a5961c' }],
    ['Água Tônica Zero 350ml', 9],
    ['H2OH! Limoneto', 12],
    ['Chá Ice Tea Pêssego', 8],
    ['Energético Monster', 14],
    ['Água Natural 500ml', 5, { foto: '49a0e4ed7baa026fba7e5969fb0f33a5' }],
    ['Água com Gás 500ml', 6, { foto: '2ff0242727073beb03eaa9aa82c44cb6' }],
    ['Heineken Long Neck 330ml', 9.9, { foto: '80f89b213b641937b03441bb308b31a8', maior18: true }],
  ].map(item('bebidas')),

  ...[
    ['Suco de Abacaxi com Hortelã', 10.9],
    ['Suco de Caju 300ml', 9.9],
    ['Suco de Goiaba 300ml', 9.9],
    ['Suco de Laranja 300ml', 9.9],
    ['Suco de Maracujá 300ml', 9.9],
    ['Suco de Pêssego 300ml', 9.9],
    ['Suco de Uva 300ml', 9.9],
    ['Suco de Caixinha Laranja', 5],
  ].map(item('sucos')),

  ...[
    ['Brownie Tradicional', 12],
    ['Brownie Doce de Leite', 15],
    ['Cookie 3 Chocolates', 11.99],
    ['Pão de Mel', 15],
    ['Sorvete Chocolate', 9.5],
    ['Sorvete Chocolate Zero', 15],
    ['Sorvete Chocolate Dubai', 18],
    ['Sorvete Pistache', 18],
    ['Sorvete Brigadeiro', 16.5],
    ['Sorvete Brownie', 16.5],
    ['Sorvete Caramelo Crocante com Flor de Sal', 16.5],
    ['Sorvete Speculoos', 16.5],
    ['Sorvete Ovomaltine Gourmet', 16.5],
    ['Sorvete Ovomaltine Vegano', 9.5],
    ['Sorvete Açaí com Leitinho', 15],
    ['Sorvete Cheesecake de Morango', 15],
    ['Sorvete Morango com Leite Condensado', 15],
    ['Sorvete Maracujá com Leite Condensado', 15],
    ['Sorvete Tapioca com Leite Condensado', 15],
    ['Sorvete Coco com Brigadeiro', 15],
    ['Sorvete com Nuts Glaceado', 15],
    ['Sorvete Leite com Avelã', 15],
    ['Sorvete Iogurte com Frutas Vermelhas', 12.5],
    ['Sorvete Doce de Leite', 9.5],
    ['Sorvete de Pudim', 9.5],
    ['Sorvete Milho', 9.5],
    ['Sorvete 7 Belo', 9.5],
    ['Sorvete Coco Queimado', 8.5],
    ['Sorvete Limonada Suíça', 8.5],
    ['Sorvete Manga', 8.5],
    ['Sorvete de Uva', 8.5],
  ].map(item('sobremesas')),

  ...[
    ['Maionese Temperada', 12],
    ['Molho de Alho ou Azeitona 200g', 16, { escolha: ['Alho', 'Azeitona'] }],
    ['Pão Bola', 2.2],
  ].map(item('diversos')),
];

export const porSlug = new Map(produtos.map((p) => [p.slug, p]));
if (porSlug.size !== produtos.length) throw new Error('Há produtos com o mesmo slug em src/dados.js');

export const dinheiro = (v) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');

/** Situação da loja agora, no fuso de Campinas. */
export function situacao(agora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(agora);
  const pega = (t) => partes.find((p) => p.type === t).value;
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(pega('weekday'));
  const hora = `${pega('hour')}:${pega('minute')}`;
  const curta = (h) => h.replace(':00', 'h').replace(':', 'h');
  const aberto = loja.horarios[dia].find(([a, f]) => hora >= a && hora < f);
  if (aberto) return { aberta: true, texto: `Aberto até as ${curta(aberto[1])}` };
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  for (let i = 0; i < 8; i++) {
    const d = (dia + i) % 7;
    const turno = loja.horarios[d].find(([a]) => i > 0 || a > hora);
    if (turno) {
      const quando = i === 0 ? 'hoje' : i === 1 ? 'amanhã' : nomes[d];
      return { aberta: false, texto: `Fechado, abre ${quando} às ${curta(turno[0])}` };
    }
  }
}
