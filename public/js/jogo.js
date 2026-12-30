// Correria do Max Chef: monta os lanches do cardápio com ingredientes sempre no mesmo lugar.
(() => {
  const { el } = mx;
  const q = (s) => document.querySelector(s);
  const { regras, nomes, pecas, lanches } = JSON.parse(q('#dados-jogo').textContent);
  const porSlug = new Map(lanches.map((l) => [l.slug, l]));
  const janela = q('[data-janela]');
  const relatorio = q('[data-relatorio]');
  const passos = [...document.querySelectorAll('[data-passo-jogo]')];
  const bancada = q('[data-bancada]');
  const lista = q('[data-lista]');
  const prato = q('[data-prato]');
  const recado = q('[data-recado-jogo]');
  // O endereço das imagens muda entre o servidor e a versão aberta pelo arquivo; a bancada já traz o certo.
  const pastaImg = bancada.querySelector('img').src.replace(/[^/]*$/, '');
  const camada = (receita, i) => (receita[i] !== 'pao' ? receita[i] : i ? 'topo' : 'base');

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
    jogo = { resta: regras.segundos, antes: performance.now(), feitos: [], semErro: 0, erros: 0, livre: true };
    // O jogo não espera a internet: se o registro falhar, o relatório sai sem código.
    jogo.registro = mx.api('/api/jogo/inicio', { nome });
    jogo.registro.catch(() => {});
    placar();
    novoLanche();
    requestAnimationFrame(relogio);
  }

  const pontos = () => jogo.feitos.length * regras.porLanche + jogo.semErro * regras.semErro;
  let recorde = 0;
  try { recorde = Number(localStorage.getItem('mx_recorde')) || 0; } catch { /* navegação privada */ }
  function placar() {
    const p = jogo ? pontos() : 0;
    if (p > recorde) { recorde = p; try { localStorage.setItem('mx_recorde', p); } catch { /* segue sem guardar */ } }
    q('[data-pontos]').textContent = p;
    q('[data-recorde]').textContent = recorde;
  }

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

  // Os pedidos seguem a ordem da lista e recomeçam no fim: nada é sorteado.
  function novoLanche() {
    const atual = lanches[jogo.feitos.length % lanches.length];
    Object.assign(jogo, { atual, etapa: 0, errou: false, livre: true });
    mostrarPedido(atual, jogo.feitos.length + 1);
    marcar();
  }

  function mostrarPedido({ nome: titulo, montagem }, numero) {
    q('[data-numero]').textContent = `Pedido nº ${numero}`;
    q('[data-nome]').textContent = titulo;
    lista.replaceChildren(...montagem.map((id, i) => el('li', {}, el('img', { src: `${pastaImg}${camada(montagem, i)}.webp`, alt: '' }), nomes[id])));
    const pilha = el('div', { className: 'pilha' }, el('img', { className: 'pilha__tabua', src: `${pastaImg}tabua.webp`, alt: '' }));
    // A escala considera o lanche pronto: ele cresce até caber certinho no espaço.
    let apoio = 0;
    pilha.alturas = montagem.map((id, i) => { const p = pecas[camada(montagem, i)]; const z = apoio - p.pe; apoio += p.esp; return z; });
    pilha.style.setProperty('--alto', apoio + 62);
    prato.replaceChildren(pilha);
  }

  function marcar() {
    [...lista.children].forEach((li, i) => {
      li.className = i < jogo.etapa ? 'feito' : '';
      if (i === jogo.etapa) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function dizer(texto, tipo) {
    recado.textContent = texto;
    recado.className = `jogo__recado ${tipo}`;
  }

  const reagir = (b, classe) => { b.classList.remove(classe); b.getBoundingClientRect(); b.classList.add(classe); };

  // pointerdown responde sem a espera do clique; o clique fica para teclado e leitor de tela.
  bancada.addEventListener('pointerdown', (e) => { if (e.isPrimary && e.button === 0) tocar(e.target.closest('.tecla')); });
  bancada.addEventListener('click', (e) => { if (e.detail === 0) tocar(e.target.closest('.tecla')); });

  function tocar(b) {
    if (!b || !jogo?.livre) return;
    const { atual } = jogo;
    if (b.dataset.id !== atual.montagem[jogo.etapa]) {
      jogo.erros++;
      jogo.errou = true;
      jogo.resta -= regras.perdeSegundos;
      reagir(b, 'errou');
      dizer(`Ops! Ingrediente errado. −${regras.perdeSegundos} segundos`, 'ruim');
      navigator.vibrate?.(60);
      return;
    }
    reagir(b, 'certo');
    const pilha = prato.firstElementChild;
    const nova = el('img', { className: 'caindo', src: `${pastaImg}${camada(atual.montagem, jogo.etapa)}.webp`, alt: '' });
    nova.style.setProperty('--z', pilha.alturas[jogo.etapa]);
    pilha.append(nova);
    dizer('Isso!', 'bom');
    jogo.etapa++;
    marcar();
    if (jogo.etapa < atual.montagem.length) return;
    jogo.livre = false;
    jogo.feitos.push(atual.slug);
    if (!jogo.errou) jogo.semErro++;
    placar();
    pilha.classList.add('pronta');
    dizer(`Pedido entregue! +${regras.porLanche + (jogo.errou ? 0 : regras.semErro)} pontos`, 'bom');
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
  // Capa do relatório: o último lanche montado que tenha foto publicada.
  const capa = (r) => r.lanches.map((s) => porSlug.get(s)).filter((l) => l.foto).at(-1) ?? porSlug.get('duchef');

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

  placar();
  mostrarPedido(lanches[0], 1);
  explicar();
})();
