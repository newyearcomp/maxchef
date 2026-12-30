import { createServer } from 'node:http';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco, ErroDeUso } from './src/banco.js';
import { adicionais, porSlug, produtos } from './src/dados.js';
import { lanchePorSlug } from './src/jogo.js';
import { rotas, paginaProduto, paginaNaoEncontrada } from './src/paginas.js';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const PUBLICO = join(RAIZ, 'public');
const TIPOS = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data: blob: https://static.saipos.com https://tile.openstreetmap.org https://cdn.jsdelivr.net",
  "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

function lerPin(pasta) {
  if (process.env.BALCAO_PIN) return process.env.BALCAO_PIN;
  const arquivo = join(pasta, 'pin-balcao.txt');
  if (!existsSync(arquivo)) writeFileSync(arquivo, String(randomInt(100000, 1000000)));
  return readFileSync(arquivo, 'utf8').trim();
}

export function criarServidor({ banco, pin, agora = Date.now }) {
  const sessoes = new Map(); // token -> vencimento
  const tentativas = new Map(); // ip -> { erros, ate }
  const catalogo = JSON.stringify({
    adicionais,
    produtos: produtos.map(({ slug, nome, preco, categoria }) => ({ slug, nome, preco, categoria })),
  });

  const json = (res, status, corpo, extra = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
    res.end(typeof corpo === 'string' ? corpo : JSON.stringify(corpo));
  };
  const html = (res, status, corpo) => {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(corpo);
  };
  const cookies = (req) => Object.fromEntries(
    (req.headers.cookie ?? '').split(';').map((c) => c.trim().split('=')).filter((c) => c.length === 2));
  const seguro = (req) => (req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '');

  async function corpoJson(req) {
    // Exigir JSON impede que formulários de outros sites acionem a API.
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) throw new ErroDeUso(415, 'Envie JSON.');
    let texto = '';
    for await (const parte of req) {
      texto += parte;
      if (texto.length > 4096) throw new ErroDeUso(413, 'Dados grandes demais.');
    }
    try {
      const v = JSON.parse(texto || '{}');
      if (v && typeof v === 'object') return v;
    } catch { /* cai no erro abaixo */ }
    throw new ErroDeUso(400, 'JSON inválido.');
  }

  function exigirBalcao(req) {
    if (!((sessoes.get(cookies(req).mx_balcao) ?? 0) > agora())) throw new ErroDeUso(401, 'Entre com o PIN do balcão.');
  }

  function entrar(req, res, tentativa) {
    // Atrás de proxy (PROXY=1), vale o último IP que o próprio proxy anotou.
    const ip = (process.env.PROXY === '1' && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
    const t = tentativas.get(ip);
    if (t && t.ate <= agora()) tentativas.delete(ip);
    else if (t?.erros >= 5) throw new ErroDeUso(429, 'Muitas tentativas. Espere 15 minutos.');
    const h = (v) => createHash('sha256').update(String(v)).digest();
    if (!timingSafeEqual(h(tentativa), h(pin))) {
      tentativas.set(ip, { erros: (tentativas.get(ip)?.erros ?? 0) + 1, ate: agora() + 15 * 60 * 1000 });
      throw new ErroDeUso(401, 'PIN incorreto.');
    }
    tentativas.delete(ip);
    for (const [k, v] of sessoes) if (v <= agora()) sessoes.delete(k);
    const token = randomBytes(32).toString('hex');
    sessoes.set(token, agora() + 12 * 60 * 60 * 1000);
    json(res, 200, { ok: true }, { 'Set-Cookie': `mx_balcao=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${seguro(req)}` });
  }

  async function api(req, res, url) {
    const rota = `${req.method} ${url.pathname}`;
    if (rota === 'GET /api/catalogo') return json(res, 200, catalogo);
    if (rota === 'POST /api/jogo/inicio') return json(res, 201, banco.iniciar(await corpoJson(req)));
    if (rota === 'POST /api/jogo/fim') return json(res, 200, banco.terminar(await corpoJson(req)));
    if (rota === 'POST /api/balcao/entrar') return entrar(req, res, (await corpoJson(req)).pin);
    if (url.pathname.startsWith('/api/balcao/')) {
      exigirBalcao(req);
      if (rota === 'GET /api/balcao/relatorio') {
        return json(res, 200, { partidas: banco.relatorio(Number(url.searchParams.get('desde')) || 0) });
      }
      if (rota === 'POST /api/balcao/sair') {
        sessoes.delete(cookies(req).mx_balcao);
        return json(res, 200, { ok: true });
      }
    }
    throw new ErroDeUso(404, 'Endereço não encontrado.');
  }

  // Repassa a foto do lanche para o relatório em imagem: o navegador só desenha fotos do próprio site.
  const fotos = new Map();
  async function fotoDoJogo(res, lanche) {
    if (!fotos.has(lanche.slug)) {
      const r = await fetch(lanche.foto.url, { signal: AbortSignal.timeout(8000) }).catch(() => null);
      if (!r?.ok) throw new ErroDeUso(502, 'A foto não carregou.');
      fotos.set(lanche.slug, { tipo: r.headers.get('content-type'), dados: Buffer.from(await r.arrayBuffer()) });
    }
    const { tipo, dados } = fotos.get(lanche.slug);
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=86400' });
    res.end(dados);
  }

  async function estatico(res, caminho) {
    const arquivo = normalize(join(PUBLICO, caminho));
    if (!arquivo.startsWith(PUBLICO + sep) || !TIPOS[extname(arquivo)]) return false;
    try {
      const dados = await readFile(arquivo);
      res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)], 'Cache-Control': 'no-cache' });
      res.end(dados);
      return true;
    } catch (e) {
      if (e.code === 'ENOENT' || e.code === 'EISDIR') return false;
      throw e;
    }
  }

  return createServer(async (req, res) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
    try {
      const url = new URL(req.url, 'http://local');
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new ErroDeUso(405, 'Método não permitido.');
      const caminho = decodeURIComponent(url.pathname);
      if (rotas[caminho]) return html(res, 200, rotas[caminho]());
      const produto = caminho.startsWith('/produto/') && porSlug.get(caminho.slice(9));
      if (produto) return html(res, 200, paginaProduto(produto));
      const lanche = caminho.startsWith('/foto-jogo/') && lanchePorSlug.get(caminho.slice(11));
      if (lanche?.foto) return await fotoDoJogo(res, lanche);
      if (await estatico(res, caminho)) return;
      html(res, 404, paginaNaoEncontrada());
    } catch (e) {
      if (e instanceof URIError || ['ERR_INVALID_URL', 'ERR_INVALID_ARG_VALUE'].includes(e.code)) return json(res, 400, { erro: 'Endereço inválido.' });
      if (e instanceof ErroDeUso) return json(res, e.status, { erro: e.message });
      console.error(e);
      if (!res.headersSent) json(res, 500, { erro: 'O servidor falhou. Tente de novo.' });
      else res.destroy();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pasta = process.env.PASTA_DADOS || join(RAIZ, 'dados');
  mkdirSync(pasta, { recursive: true });
  const porta = Number(process.env.PORT) || 4310;
  criarServidor({ banco: abrirBanco(join(pasta, 'maxchef.db')), pin: lerPin(pasta) }).listen(porta, () => {
    console.log(`Max Chef em http://localhost:${porta}`);
    if (!process.env.BALCAO_PIN) console.log(`PIN do balcão: arquivo ${join(pasta, 'pin-balcao.txt')}`);
  });
}
