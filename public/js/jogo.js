// Correria do Max Chef: monta os lanches do cardápio sobre a foto real de cada um.
(() => {
  const { el } = mx;
  const q = (s) => document.querySelector(s);
  const { regras, ingredientes, lanches } = JSON.parse(q('#dados-jogo').textContent);
  const porSlug = new Map(lanches.map((l) => [l.slug, l]));
  const janela = q('[data-janela]');
  const relatorio = q('[data-relatorio]');
  const passos = [...document.querySelectorAll('[data-passo-jogo]')];
  const bancada = q('[data-bancada]');
  const lista = q('[data-lista]');
  const acesa = q('[data-acesa]');
  const recado = q('[data-recado-jogo]');
  const TECLAS = 12; // ingredientes na bancada: os da receita e mais alguns para confundir
  const sortear = (v) => v.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

  let jogo = null; // partida em andamento
  let nome = '';
  try { nome = localStorage.getItem('mx_nome') ?? ''; } catch { /* navegação privada */ }

  /* ---------- Janelas de explicação ---------- */

  let passo = 0;
  function mostrarPasso(n) {
    passo = n;
    const ultimo = jogo ? 1 : 2; // no meio da partida não pede o nome de novo
    passos.forEach((p, i) => { p.hidden = i !== n; });
    q('[data-voltar]').hidden = n === 0;
    q('[data-conta-passos]').textContent = `${n + 1} de ${ultimo + 1}`;
    const avancar = q('[data-avancar]');
    avancar.hidden = !jogo && n === 2;
    avancar.textContent = jogo && n === ultimo ? 'Voltar ao jogo' : 'Próximo';
    janela.setAttribute('aria-labelledby', (passos[n].querySelector('h2').id ||= `janela-titulo-${n}`));
    if (n === 2) { q('#j-nome').value = nome; if (matchMedia('(pointer: fine)').matches) q('#j-nome').focus(); }
  }
  function explicar() { mostrarPasso(0); janela.showModal(); }
  q('[data-voltar]').addEventListener('click', () => mostrarPasso(passo - 1));
  q('[data-avancar]').addEventListener('click', () => (jogo && passo === 1 ? janela.close() : mostrarPasso(passo + 1)));
  q('[data-ajuda]').addEventListener('click', explicar);
  // Fora de uma partida não há o que ver atrás da janela: Esc só fecha durante o jogo.
  janela.addEventListener('cancel', (e) => { if (!jogo) e.preventDefault(); });
  janela.addEventListener('close', () => { if (jogo) jogo.antes = performance.now(); });
  relatorio.addEventListener('cancel', (e) => e.preventDefault());

  q('[data-comecar]').addEventListener('submit', (e) => {
    e.preventDefault();
    nome = q('#j-nome').value.replace(/\s+/g, ' ').trim();
    if (nome.length < 2) { q('#j-nome').value = nome; q('#j-nome').reportValidity(); return; }
    try { localStorage.setItem('mx_nome', nome); } catch { /* segue sem guardar */ }
    comecar();
  });

  /* ---------- Partida ---------- */

  function comecar() {
    if (janela.open) janela.close();
    if (relatorio.open) relatorio.close();
    // No celular, esconde as barras do navegador quando ele permite.
    if (matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.().catch(() => {});
    jogo = { resta: regras.segundos, antes: performance.now(), feitos: [], semErro: 0, erros: 0, fila: [], livre: true };
    // O jogo não espera a internet: se o registro falhar, o relatório sai sem código.
    jogo.registro = mx.api('/api/jogo/inicio', { nome });
    jogo.registro.catch(() => {});
    placar();
    novoLanche();
    requestAnimationFrame(relogio);
  }

  const pontos = () => jogo.feitos.length * regras.porLanche + jogo.semErro * regras.semErro;
  function placar() { q('[data-pontos]').textContent = pontos(); }

  function relogio(agora) {
    if (!jogo) return;
    // O limite por quadro pausa o relógio quando a pessoa troca de aba.
    if (!janela.open) jogo.resta -= Math.min(Math.max(0, agora - jogo.antes), 250) / 1000;
    jogo.antes = agora;
    const resta = Math.max(0, jogo.resta);
    q('[data-tempo]').textContent = Math.ceil(resta);
    q('[data-barra]').style.transform = `scaleX(${resta / regras.segundos})`;
    q('[data-tempo-caixa]').classList.toggle('acabando', resta <= 10);
    if (resta <= 0) terminar();
    else requestAnimationFrame(relogio);
  }

  function novoLanche() {
    if (!jogo.fila.length) {
      // Começa pelos mais simples e não repete enquanto houver lanche novo.
      const facil = (l) => l.montagem.length <= 6;
      jogo.fila = jogo.feitos.length ? sortear(lanches) : [...sortear(lanches.filter(facil)), ...sortear(lanches.filter((l) => !facil(l)))];
      if (jogo.fila[0].slug === jogo.feitos.at(-1)) jogo.fila.push(jogo.fila.shift());
    }
    const atual = jogo.fila.shift();
    Object.assign(jogo, { atual, etapa: 0, errou: false, livre: true });
    q('[data-nome]').textContent = atual.nome;
    lista.replaceChildren(...atual.montagem.map(({ id }) => el('li', { textContent: ingredientes[id].nome })));
    q('[data-apagada]').style.cssText = atual.estilo;
    acesa.style.cssText = `${atual.estilo};clip-path:inset(100% 0 0 0);transition:none`;
    acesa.getBoundingClientRect();
    acesa.style.transition = '';
    q('[data-foto]').classList.remove('pronto');

    const receita = [...new Set(atual.montagem.map((m) => m.id))];
    const outros = sortear(Object.keys(ingredientes).filter((i) => !receita.includes(i))).slice(0, TECLAS - receita.length);
    bancada.replaceChildren(...sortear([...receita, ...outros]).map((id) => {
      const b = el('button', { type: 'button', className: 'tecla' }, el('span', { textContent: ingredientes[id].nome }));
      b.style.cssText = ingredientes[id].estilo;
      b.dataset.id = id;
      return b;
    }));
    marcar();
  }

  function marcar() {
    [...lista.children].forEach((li, i) => {
      li.className = i < jogo.etapa ? 'feito' : '';
      if (i === jogo.etapa) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function dizer(texto, tipo) {
    recado.textContent = texto;
    recado.className = 'jogo__recado';
    recado.getBoundingClientRect(); // recomeça a animação
    recado.classList.add(tipo);
  }

  const reagir = (b, classe) => { b.classList.remove(classe); b.getBoundingClientRect(); b.classList.add(classe); };

  // pointerdown responde sem a espera do clique; o clique fica para teclado e leitor de tela.
  bancada.addEventListener('pointerdown', (e) => { if (e.isPrimary && e.button === 0) tocar(e.target.closest('.tecla')); });
  bancada.addEventListener('click', (e) => { if (e.detail === 0) tocar(e.target.closest('.tecla')); });

  function tocar(b) {
    if (!b || !jogo?.livre) return;
    const { atual } = jogo;
    if (b.dataset.id !== atual.montagem[jogo.etapa].id) {
      jogo.erros++;
      jogo.errou = true;
      jogo.resta -= regras.perdeSegundos;
      reagir(b, 'errou');
      dizer(`−${regras.perdeSegundos} segundos`, 'ruim');
      navigator.vibrate?.(60);
      return;
    }
    reagir(b, 'certo');
    acesa.style.clipPath = `inset(${atual.montagem[jogo.etapa].corte}% 0 0 0)`;
    jogo.etapa++;
    marcar();
    if (jogo.etapa < atual.montagem.length) return;
    jogo.livre = false;
    jogo.feitos.push(atual.slug);
    if (!jogo.errou) jogo.semErro++;
    placar();
    q('[data-foto]').classList.add('pronto');
    dizer(`${atual.nome} pronto! +${regras.porLanche + (jogo.errou ? 0 : regras.semErro)}`, 'bom');
    const partida = jogo;
    setTimeout(() => { if (jogo === partida) novoLanche(); }, 650);
  }

  /* ---------- Fim: relatório ---------- */

  async function terminar() {
    const fim = jogo;
    const total = pontos();
    jogo = null;
    if (janela.open) janela.close();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    relatorio.replaceChildren(el('h2', { id: 'relatorio-titulo', textContent: 'Tempo!' }), el('p', { textContent: 'Montando seu relatório…' }));
    relatorio.showModal();
    const r = { nome, pontos: total, lanches: fim.feitos, erros: fim.erros, fim: Date.now(), codigo: null };
    const limite = new Promise((_, falha) => { setTimeout(() => falha(new Error('demorou')), 6000); });
    try {
      r.codigo = (await Promise.race([limite, fim.registro.then(({ id }) =>
        mx.api('/api/jogo/fim', { id, lanches: fim.feitos, semErro: fim.semErro, erros: fim.erros }))])).codigo;
    } catch { /* sem registro: o relatório avisa */ }
    mostrarRelatorio(r);
  }

  const contar = (slugs) => {
    const n = new Map();
    slugs.forEach((s) => n.set(s, (n.get(s) ?? 0) + 1));
    return [...n].map(([s, qtd]) => ({ nome: porSlug.get(s).nome, qtd }));
  };
  const quando = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
  const capa = (r) => porSlug.get(r.lanches.at(-1)) ?? lanches[1];

  // O nome entra sem os sinais que o WhatsApp usa para negrito e itálico.
  const mensagem = (r) => [
    '🍔 *Correria do Max Chef*', 'Relatório da partida', '',
    `👤 *${r.nome.replace(/[*_~`]/g, '')}*`, `📅 ${quando(r.fim)}`, '',
    `🏆 *${r.pontos} pontos*`, `✅ Lanches montados: ${r.lanches.length}`,
    ...contar(r.lanches).map((l) => `      ${l.qtd}x ${l.nome}`),
    `❌ Erros: ${r.erros}`, '', r.codigo ? `🔖 Código: *${r.codigo}*` : '🔖 Partida sem código (sem conexão)',
  ].join('\n');

  function mostrarRelatorio(r) {
    const feitos = contar(r.lanches);
    const topo = el('div', { className: 'nota-fiscal__foto' });
    topo.style.cssText = capa(r).estilo;
    const par = (t, d) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d }));
    const imagem = el('button', { type: 'button', className: 'btn btn--linha', textContent: 'Enviar imagem' });
    imagem.addEventListener('click', () => compartilharImagem(r, imagem));
    const denovo = el('button', { type: 'button', className: 'btn btn--linha', textContent: 'Jogar de novo' });
    denovo.addEventListener('click', comecar);
    relatorio.replaceChildren(
      el('article', { className: 'nota-fiscal' }, topo,
        el('header', {}, el('h2', { id: 'relatorio-titulo', textContent: r.nome }), el('p', { textContent: `Correria do Max Chef, ${quando(r.fim)}` })),
        el('p', { className: 'nota-fiscal__pontos' }, el('b', { textContent: r.pontos }), ' pontos'),
        el('dl', {}, par('Lanches montados', r.lanches.length), par('Ingredientes errados', r.erros), par('Código da partida', r.codigo ?? 'Sem conexão')),
        el('ul', {}, ...(feitos.length ? feitos.map((l) => el('li', {}, el('span', { textContent: l.nome }), el('b', { textContent: `${l.qtd}x` })))
          : [el('li', { textContent: 'Nenhum lanche ficou pronto a tempo.' })])),
        el('a', { className: 'nota-fiscal__link', href: mx.link('/cardapio'), textContent: 'Ver o cardápio' })),
      el('div', { className: 'nota-fiscal__acoes' },
        el('a', { className: 'btn btn--zap', href: mx.zap(mensagem(r)), target: '_blank', rel: 'noopener', textContent: 'Enviar para a Max Chef' }),
        imagem, denovo));
    relatorio.scrollTop = 0;
  }

  /* ---------- Relatório em imagem ---------- */

  const carregar = (url) => new Promise((ok, falha) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => ok(i);
    i.onerror = falha;
    i.src = url;
  });
  // O servidor do site repassa a foto. Sem ele, tenta o endereço original, que nem sempre libera o uso em imagem.
  async function fotoDoLanche(l) {
    if (!window.mxLocal) { try { return await carregar(`/foto-jogo/${l.slug}`); } catch { /* tenta direto */ } }
    return carregar(`${l.foto.url}?imagem`).catch(() => null);
  }

  async function desenhar(r) {
    await document.fonts.ready;
    const feitos = contar(r.lanches);
    const escolhido = capa(r);
    const figura = await fotoDoLanche(escolhido);
    const L = 1080, foto = figura ? 700 : 220, linha = 62;
    const A = foto + 480 + Math.max(1, feitos.length) * linha + 320;
    const c = el('canvas', { width: L, height: A });
    const g = c.getContext('2d');
    const titulo = (t) => `700 ${t}px "Barlow Condensed", sans-serif`;
    const texto = (t, p = 500) => `${p} ${t}px Barlow, sans-serif`;
    g.fillStyle = '#17100d';
    g.fillRect(0, 0, L, A);
    if (figura) {
      const f = escolhido.foto;
      const h = f.largura * (foto / L);
      g.drawImage(figura, f.x, f.y + (f.altura - h) / 2, f.largura, h, 0, 0, L, foto);
      const sombra = g.createLinearGradient(0, foto - 380, 0, foto);
      sombra.addColorStop(0, '#17100d00');
      sombra.addColorStop(1, '#17100d');
      g.fillStyle = sombra;
      g.fillRect(0, foto - 380, L, 381);
    }
    g.fillStyle = '#fff';
    let t = 120;
    do g.font = titulo(t -= 4); while (g.measureText(r.nome).width > L - 160 && t > 48);
    g.fillText(r.nome, 80, foto - 30);
    g.fillStyle = '#d8c9bf';
    g.font = texto(36);
    g.fillText(`Correria do Max Chef, ${quando(r.fim)}`, 80, foto + 34);
    g.fillStyle = '#fff';
    g.font = titulo(240);
    g.fillText(r.pontos, 72, foto + 270);
    const largura = g.measureText(r.pontos).width;
    g.font = titulo(72);
    g.fillText('pontos', 72 + largura + 28, foto + 270);
    let y = foto + 370;
    const par = (a, b, cor = '#fff') => {
      g.fillStyle = cor;
      g.font = texto(38, 600);
      g.textAlign = 'left';
      g.fillText(a, 80, y);
      g.textAlign = 'right';
      g.fillText(b, L - 80, y);
      g.textAlign = 'left';
      y += linha;
    };
    if (feitos.length) feitos.forEach((l) => par(l.nome, `${l.qtd}x`));
    else par('Nenhum lanche ficou pronto a tempo', '');
    g.fillStyle = '#5a463c';
    g.fillRect(80, y - 22, L - 160, 2);
    y += 46;
    par('Lanches montados', String(r.lanches.length), '#d8c9bf');
    par('Ingredientes errados', String(r.erros), '#d8c9bf');
    par('Código da partida', r.codigo ?? 'Sem conexão', '#d8c9bf');
    g.fillStyle = '#b3161b';
    g.fillRect(0, A - 110, L, 110);
    g.fillStyle = '#fff';
    g.font = titulo(46);
    g.fillText('Max Chef, Swiss Park, Campinas', 80, A - 40);
    return new Promise((ok, falha) => { c.toBlob((b) => (b ? ok(b) : falha(new Error('imagem'))), 'image/png'); });
  }

  async function compartilharImagem(r, botao) {
    botao.disabled = true;
    try {
      const blob = await (r.imagem ??= desenhar(r));
      const arquivo = new File([blob], 'relatorio-max-chef.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], text: mensagem(r) });
      } else {
        const url = URL.createObjectURL(blob);
        el('a', { href: url, download: arquivo.name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        botao.textContent = 'Imagem salva';
      }
    } catch (e) {
      if (e.name === 'NotAllowedError') botao.textContent = 'Toque de novo';
      else if (e.name !== 'AbortError') botao.textContent = 'A imagem falhou';
    }
    botao.disabled = false;
  }

  explicar();
})();
