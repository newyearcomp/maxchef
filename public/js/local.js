// Só entra nas páginas geradas por `npm run gerar`, que abrem sem servidor.
// Imita a API guardando tudo neste navegador: a lista do balcão mostra só os jogos feitos aqui.
window.mxLocal = (() => {
  const { catalogo, situacao } = window.MX_DADOS;
  const CHAVE = 'mx_jogos';
  let memoria = [];
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) ?? []; } catch { return memoria; } };
  const gravar = (v) => { memoria = v; try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch { /* só na memória */ } };

  // O horário é calculado ao abrir a página, não quando ela foi gerada.
  const agora = situacao();
  document.querySelectorAll('[data-situacao]').forEach((e) => { e.textContent = agora.texto; e.classList.toggle('esta-aberta', agora.aberta); });

  return async (caminho, corpo) => {
    const lista = ler();
    if (caminho === '/api/catalogo') return catalogo;
    if (caminho === '/api/jogo/inicio') {
      const id = `${Date.now()}-${Math.random()}`;
      gravar([{ id, nome: corpo.nome }, ...lista].slice(0, 200));
      return { id };
    }
    if (caminho === '/api/jogo/fim') {
      const jogo = lista.find((j) => j.id === corpo.id);
      if (!jogo) throw new Error('Partida não encontrada. Jogue de novo.');
      const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      const codigo = `MX-${Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join('')}`;
      Object.assign(jogo, { lanches: corpo.lanches, erros: corpo.erros, pontos: corpo.lanches.length * 10 + corpo.semErro * 5, fim: Date.now(), codigo });
      gravar(lista);
      return jogo;
    }
    if (caminho.startsWith('/api/balcao/relatorio')) {
      const desde = Number(caminho.split('desde=')[1]) || 0;
      return { partidas: lista.filter((j) => j.fim >= desde) };
    }
    return { ok: true };
  };
})();
