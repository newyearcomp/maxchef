(() => {
  const { el } = mx;
  const q = (s) => document.querySelector(s);
  const entrar = q('[data-entrar]');
  const painel = q('[data-painel]');
  const hora = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const simples = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let partidas = [];

  function mostrarEntrada() { painel.hidden = true; entrar.hidden = false; q('#pin').focus(); }
  const falhou = (e) => {
    if (e.status !== 401 && !painel.hidden) return mx.avisar(e.message);
    mostrarEntrada();
    if (e.status !== 401) q('[data-erro]').textContent = e.message;
  };

  function desde() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - Number(q('[data-periodo]').value) + 1);
    return d.getTime();
  }

  function desenhar() {
    const busca = simples(q('#filtro').value.trim());
    const vistas = partidas.filter((p) => simples(`${p.nome} ${p.codigo}`).includes(busca));
    q('[data-resumo]').textContent = `${vistas.length} ${vistas.length === 1 ? 'partida' : 'partidas'}`;
    q('[data-linhas]').replaceChildren(...(vistas.length ? vistas.map((p) => el('tr', {},
      ...[hora(p.fim), p.nome, p.pontos, p.lanches.length, p.erros].map((v) => el('td', { textContent: v })),
      el('td', {}, el('b', { textContent: p.codigo }))))
      : [el('tr', {}, el('td', { colSpan: 6, textContent: busca ? 'Nenhuma partida com esse nome ou código neste período.' : 'Nenhuma partida neste período.' }))]));
  }

  async function carregar() {
    partidas = (await mx.api(`/api/balcao/relatorio?desde=${desde()}`)).partidas;
    entrar.hidden = true;
    painel.hidden = false;
    desenhar();
  }

  entrar.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = q('[data-erro]');
    erro.textContent = '';
    try { await mx.api('/api/balcao/entrar', { pin: q('#pin').value }); entrar.reset(); await carregar(); } catch (x) { erro.textContent = x.message; }
  });
  q('#filtro').addEventListener('input', desenhar);
  q('[data-periodo]').addEventListener('change', () => carregar().catch(falhou));
  q('[data-sair]').addEventListener('click', async () => { await mx.api('/api/balcao/sair', {}).catch(() => {}); mostrarEntrada(); });
  q('[data-csv]').addEventListener('click', () => {
    // Aspas e apóstrofo inicial impedem que um nome vire fórmula na planilha.
    const cel = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@\t\r])/, "'$1")}"`;
    const linhas = [['Data', 'Nome', 'Pontos', 'Lanches montados', 'Erros', 'Código'],
      ...partidas.map((p) => [hora(p.fim), p.nome, p.pontos, p.lanches.length, p.erros, p.codigo])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + linhas.map((l) => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv' }));
    el('a', { href: url, download: 'participantes-jogo-maxchef.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  carregar().catch(falhou);
  setInterval(() => { if (!painel.hidden && !document.hidden) carregar().catch(falhou); }, 10000);
})();
