// Comum a todas as páginas: menu do celular, sacola e avisos.
const mx = (() => {
  const CHAVE = 'mx_sacola';
  let memoria = [];

  function ler() {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
      return Array.isArray(v) ? v : [];
    } catch { return memoria; }
  }
  function gravar(itens) {
    memoria = itens;
    try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { /* navegação privada: fica só na memória */ }
    contar();
  }
  function contar() {
    const n = ler().reduce((s, i) => s + i.qtd, 0);
    document.querySelectorAll('[data-qtd-sacola]').forEach((e) => { e.textContent = n; });
  }
  function adicionar(novo) {
    const itens = ler();
    const igual = itens.find((i) => i.slug === novo.slug && i.obs === novo.obs && i.escolha === novo.escolha
      && JSON.stringify(i.extras) === JSON.stringify(novo.extras));
    if (igual) igual.qtd = Math.min(igual.qtd + novo.qtd, 50);
    else itens.push(novo);
    gravar(itens);
  }

  let relogio;
  function avisar(texto) {
    const a = document.querySelector('.aviso');
    a.textContent = texto;
    a.hidden = false;
    clearTimeout(relogio);
    relogio = setTimeout(() => { a.hidden = true; }, 3500);
  }

  // Nas páginas geradas (abertas sem servidor), os endereços viram arquivos.
  const { volta } = document.documentElement.dataset;
  const link = (caminho) => (volta === undefined ? caminho : `${volta}paginas/${caminho.slice(1).replace('/', '-')}.html`);

  async function api(caminho, corpo) {
    if (window.mxLocal) return window.mxLocal(caminho, corpo);
    const r = await fetch(caminho, corpo === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
    }).catch(() => { throw new Error('Sem conexão com o servidor. Confira a internet e tente de novo.'); });
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(dados.erro ?? 'Algo falhou. Tente de novo.'), { status: r.status });
    return dados;
  }

  const dinheiro = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const zap = (texto) => `https://wa.me/5519989612065?text=${encodeURIComponent(texto)}`;
  const el = (tag, props = {}, ...filhos) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...filhos);
    return e;
  };

  contar();
  window.addEventListener('storage', contar);
  const botao = document.querySelector('.topo__menu');
  if (botao) { // o jogo ocupa a tela toda, sem o topo
    const abas = document.querySelector('.topo__abas');
    const abrir = (sim) => { abas.classList.toggle('aberta', sim); botao.setAttribute('aria-expanded', sim); };
    botao.addEventListener('click', () => abrir(!abas.classList.contains('aberta')));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && abas.classList.contains('aberta')) { abrir(false); botao.focus(); }
    });
  }

  document.querySelector(`.horarios [data-dia="${new Date().getDay()}"]`)?.classList.add('hoje');
  document.querySelector('[data-recado]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    window.open(zap(`Olá, aqui é ${d.get('nome')}. ${d.get('texto')}`), '_blank', 'noopener');
  });

  return { ler, gravar, adicionar, avisar, api, link, dinheiro, zap, el };
})();
