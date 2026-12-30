import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { criarServidor } from '../servidor.js';
import { abrirBanco } from '../src/banco.js';
import { produtos, situacao } from '../src/dados.js';
import { bancada, ingredientes, lanches } from '../src/jogo.js';

const PIN = 'pin-de-teste';
let relogio = Date.UTC(2026, 11, 29, 22);
const agora = () => relogio;
let servidor; let banco; let base;

before(async () => {
  banco = abrirBanco(':memory:', agora);
  servidor = criarServidor({ banco, pin: PIN, agora });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => { servidor.close(); banco.fechar(); });

function pessoa() {
  let cookie = '';
  return async (caminho, corpo) => {
    const r = await fetch(base + caminho, {
      headers: { cookie, ...(corpo && { 'Content-Type': 'application/json' }) },
      ...(corpo && { method: 'POST', body: JSON.stringify(corpo) }),
    });
    const novo = r.headers.get('set-cookie');
    if (novo) cookie = novo.split(';')[0];
    return { status: r.status, dados: await r.json() };
  };
}
async function jogar(cliente, dados = {}, segundos = 61, nome = 'Ana') {
  const { id } = (await cliente('/api/jogo/inicio', { nome })).dados;
  relogio += segundos * 1000;
  return cliente('/api/jogo/fim', { id, lanches: ['max-cheddar', 'max-egg'], semErro: 1, erros: 2, ...dados });
}

test('toda receita do jogo usa a bancada fixa de 9 ingredientes', () => {
  assert.equal(bancada.length, 9);
  for (const l of lanches) {
    l.montagem.forEach((id) => assert.ok(ingredientes[id], `${l.nome}: ${id}`));
    assert.deepEqual([l.montagem[0], l.montagem.at(-1)], ['pao', 'pao'], l.nome);
  }
});

test('imagens usadas nas páginas existem', async () => {
  for (const c of ['/', '/jogo']) {
    const html = await (await fetch(base + c)).text();
    for (const [, img] of html.matchAll(/src="(\/img\/[^"]+)"/g)) assert.equal((await fetch(base + img)).status, 200, img);
  }
});

test('preços só aparecem no cardápio, no produto e na sacola', async () => {
  for (const c of ['/', '/jogo', '/localizacao', '/contato', '/balcao']) assert.doesNotMatch(await (await fetch(base + c)).text(), /R\$/, c);
  assert.match(await (await fetch(`${base}/cardapio`)).text(), /R\$ 45,90/);
});

test('todas as páginas e produtos respondem', async () => {
  for (const c of ['/', '/cardapio', '/localizacao', '/jogo', '/contato', '/sacola', '/balcao', ...produtos.map((p) => `/produto/${p.slug}`)]) {
    const r = await fetch(base + c);
    assert.equal(r.status, 200, c);
    assert.doesNotMatch(await r.text(), /undefined|\[object Object\]|NaN/, c);
  }
  assert.equal((await fetch(`${base}/produto/nao-existe`)).status, 404);
});

test('não entrega arquivos fora de public', async () => {
  for (const c of ['/..%2fservidor.js', '/%2e%2e/src/dados.js', '/dados/maxchef.db', '/%E0%A4%A']) {
    assert.ok((await fetch(base + c)).status >= 400, c);
  }
});

test('a partida gera código e aparece na lista do balcão', async () => {
  const balcao = pessoa();
  const { dados } = await jogar(pessoa(), {}, 61, '  Ana   Paula ');
  assert.match(dados.codigo, /^MX-[A-Z0-9]{5}$/);
  assert.equal(dados.pontos, 25);
  assert.equal((await balcao('/api/balcao/relatorio')).status, 401);
  assert.equal((await balcao('/api/balcao/entrar', { pin: PIN })).status, 200);
  assert.deepEqual((await balcao('/api/balcao/relatorio')).dados.partidas[0], dados);
  assert.equal(dados.nome, 'Ana Paula');
});

test('nome vazio, resultado impossível e partida repetida são recusados', async () => {
  const c = pessoa();
  assert.equal((await c('/api/jogo/inicio', { nome: ' ' })).status, 400);
  assert.equal((await jogar(c, {}, 5)).status, 422); // terminou rápido demais
  assert.equal((await jogar(c, { semErro: 3 })).status, 422);
  assert.equal((await jogar(c, { lanches: ['nao-existe'] })).status, 422);
  assert.equal((await jogar(c, { lanches: Array(90).fill('max-egg') })).status, 422);
  assert.equal((await jogar(c, { lanches: [], semErro: 0, erros: 30 }, 2)).status, 200); // só erros acaba cedo
  const { id } = (await c('/api/jogo/inicio', { nome: 'Bia' })).dados;
  relogio += 61000;
  const fim = { id, lanches: [], semErro: 0, erros: 0 };
  assert.equal((await c('/api/jogo/fim', fim)).status, 200);
  assert.equal((await c('/api/jogo/fim', fim)).status, 409);
});

test('PIN errado bloqueia após 5 tentativas', async () => {
  const x = pessoa();
  for (let i = 0; i < 5; i++) assert.equal((await x('/api/balcao/entrar', { pin: 'errado' })).status, 401);
  assert.equal((await x('/api/balcao/entrar', { pin: PIN })).status, 429);
});

test('situação da loja no fuso de Campinas', () => {
  assert.equal(situacao(new Date('2026-12-28T18:05:00Z')).texto, 'Fechado, abre amanhã às 11h');
  assert.equal(situacao(new Date('2026-12-29T14:00:00Z')).texto, 'Aberto até as 14h30');
  assert.equal(situacao(new Date('2026-12-29T18:00:00Z')).texto, 'Fechado, abre hoje às 18h');
  assert.equal(situacao(new Date('2026-12-30T01:59:00Z')).texto, 'Aberto até as 23h');
});
