(async () => {
  const { el } = mx;
  const lista = document.querySelector('[data-sacola]');
  const form = document.querySelector('[data-fechar]');
  const conta = document.querySelector('[data-conta]');
  const endereco = document.querySelector('[data-endereco]');
  let catalogo;

  try {
    catalogo = await mx.api('/api/catalogo');
  } catch (e) {
    lista.append(el('p', { textContent: e.message }));
    return;
  }
  const produto = new Map(catalogo.produtos.map((p) => [p.slug, p]));
  const extra = new Map(catalogo.adicionais.map((a) => [a.nome, a.preco]));

  function calcular(i) {
    const p = produto.get(i.slug);
    return { p, valor: (p.preco + i.extras.reduce((s, n) => s + (extra.get(n) ?? 0), 0)) * i.qtd };
  }
  const somar = (itens) => itens.reduce((s, i) => s + calcular(i).valor, 0);

  function desenhar() {
    const salvos = mx.ler();
    const itens = salvos.filter((i) => produto.has(i.slug));
    if (itens.length !== salvos.length) mx.gravar(itens);
    form.hidden = !itens.length;
    lista.replaceChildren();
    if (!itens.length) {
      lista.append(el('p', { textContent: 'Nada por aqui ainda. Que tal começar pelos lanches?' }),
        el('a', { className: 'btn', href: mx.link('/cardapio'), textContent: 'Ver o cardápio' }));
      return;
    }
    const ul = el('ul', { className: 'linhas' });
    itens.forEach((i, n) => {
      const { p, valor } = calcular(i);
      const mudar = (d) => { i.qtd = Math.min(50, i.qtd + d); mx.gravar(itens.filter((x) => x.qtd > 0)); desenhar(); lista.querySelectorAll('.linha')[Math.min(n, lista.querySelectorAll('.linha').length - 1)]?.querySelector('button')?.focus(); };
      const detalhes = [i.escolha, ...i.extras.map((x) => `+ ${x}`), i.obs && `Obs.: ${i.obs}`].filter(Boolean);
      const menos = el('button', { type: 'button', textContent: '−', ariaLabel: `Tirar um ${p.nome}`, onclick: () => mudar(-1) });
      const mais = el('button', { type: 'button', textContent: '+', ariaLabel: `Mais um ${p.nome}`, onclick: () => mudar(1) });
      ul.append(el('li', { className: 'linha' },
        el('div', {}, el('a', { href: mx.link(`/produto/${p.slug}`), textContent: p.nome }), ...detalhes.map((d) => el('small', { textContent: d }))),
        el('div', { className: 'passo' }, menos, el('output', { textContent: i.qtd }), mais),
        el('b', { textContent: mx.dinheiro(valor) })));
    });
    lista.append(ul);

    conta.replaceChildren(el('div', { className: 'conta__total' },
      el('dt', { textContent: 'Total sem entrega' }), el('dd', { textContent: mx.dinheiro(somar(itens)) })));
  }

  form.addEventListener('change', () => {
    const entrega = form.elements.modo.value === 'Entrega';
    endereco.hidden = !entrega;
    form.elements.endereco.required = entrega;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const itens = mx.ler().filter((i) => produto.has(i.slug));
    const linhas = itens.map((i) => {
      const { p, valor } = calcular(i);
      const mais = [i.escolha, i.extras.length && `com ${i.extras.join(', ')}`, i.obs && `obs.: ${i.obs}`].filter(Boolean).join('; ');
      return `${i.qtd}x ${p.nome}${mais ? ` (${mais})` : ''}: ${mx.dinheiro(valor)}`;
    });
    const texto = [
      `Olá, aqui é ${form.elements.nome.value.trim()}. Quero fazer um pedido:`, '', ...linhas, '',
      `Total sem entrega: ${mx.dinheiro(somar(itens))}`,
      form.elements.modo.value === 'Entrega' ? `Entrega em: ${form.elements.endereco.value.trim()}` : 'Retirada na loja',
    ].join('\n');
    window.open(mx.zap(texto), '_blank', 'noopener');
  });

  desenhar();
})();
