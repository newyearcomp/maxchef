// Grava o vídeo de apresentação do site, quadro a quadro.
//
//   node ferramentas/gravar-video.mjs              todas as cenas + junção final
//   node ferramentas/gravar-video.mjs home mapa    só refaz essas cenas e junta de novo
//   node ferramentas/gravar-video.mjs --so mapa    só a cena, sem juntar
//
// Precisa de ffmpeg e de um Chromium. Variáveis opcionais:
//   CHROME (executável), FFMPEG, SAIDA (mp4 final), TRABALHO (pasta dos clipes), PARALELO (padrão 3)
//
// Cada cena sobe o próprio servidor com um banco temporário e dados de demonstração.
// O relógio da página é controlado aqui: um quadro só avança depois de fotografado.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = fileURLToPath(import.meta.url);
const RAIZ = join(dirname(AQUI), '..');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const SAIDA = process.env.SAIDA || join(RAIZ, 'video', 'maxchef-apresentacao.mp4');
const TRABALHO = process.env.TRABALHO || join(tmpdir(), 'maxchef-video');
const FPS = 30;
const PASSO = 1000 / FPS;
const ALTURA_SITE = 940; // o resto dos 1080 é a faixa de legenda
const INICIO = Date.parse('2026-12-29T19:10:00-03:00'); // terça à noite, loja aberta
const POSICAO_DEMO = { latitude: -22.9252, longitude: -47.0608, accuracy: 20 };

const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (x) => { const v = lim(x); return v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2; };

function acharChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright');
  const nomes = existsSync(base) ? readdirSync(base).filter((n) => n.startsWith('chromium_headless_shell-')).sort().reverse() : [];
  const opcoes = [...nomes.map((n) => join(base, n, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')),
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'];
  const achado = opcoes.find((o) => existsSync(o));
  if (!achado) throw new Error('Chromium não encontrado. Defina CHROME com o caminho do executável.');
  return achado;
}

/* ---------- Navegador (CDP) ---------- */

async function abrirNavegador() {
  const perfil = mkdtempSync(join(tmpdir(), 'mxvideo-'));
  const p = spawn(acharChrome(), ['--headless', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--hide-scrollbars', '--no-first-run',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force-color-profile=srgb', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, erro) => {
    let b = '';
    p.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\S+/); if (m) ok(m[0]); });
    p.on('exit', () => erro(new Error(`O Chromium fechou: ${b.slice(0, 400)}`)));
  });
  const ws = new WebSocket(url);
  await new Promise((r) => { ws.onopen = r; });
  let n = 0;
  const pend = new Map();
  const falhas = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { const [a, b] = pend.get(m.id); pend.delete(m.id); if (m.error) b(new Error(JSON.stringify(m.error))); else a(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') falhas.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  };
  const cdp = (sessionId, method, params = {}) => new Promise((a, b) => { const id = ++n; pend.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  async function aba() {
    const { targetId } = await cdp(undefined, 'Target.createTarget', { url: 'about:blank', newWindow: true });
    const { sessionId } = await cdp(undefined, 'Target.attachToTarget', { targetId, flatten: true });
    const c = (m, a) => cdp(sessionId, m, a);
    await c('Page.enable');
    await c('Runtime.enable');
    const js = async (expression) => {
      const r = await c('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.exception?.description}\nem: ${expression.slice(0, 200)}`);
      return r.result.value;
    };
    return { c, js };
  }
  return { aba, falhas, cdp, fechar: async () => { await cdp(undefined, 'Browser.close').catch(() => {}); await espera(400); try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); } catch { /* o Windows às vezes segura o perfil */ } } };
}

/* ---------- Relógio falso, injetado no site antes dos scripts dele ---------- */

function relogioDaPagina(inicio) {
  const R = { st: setTimeout.bind(window), raf: requestAnimationFrame.bind(window), pn: performance.now.bind(performance), D: Date };
  let t = 0; let id = 1; let manual = false; let ultimo = R.pn();
  const fila = new Map();
  let quadros = new Map();
  const marcar = (rep) => (f, ms = 0, ...a) => { fila.set(++id, { q: t + Math.max(rep ? 4 : 0, Number(ms) || 0), f, a, rep: rep && Math.max(4, Number(ms) || 0) }); return id; };
  window.setTimeout = marcar(false);
  window.setInterval = marcar(true);
  window.clearTimeout = window.clearInterval = (i) => { fila.delete(i); };
  window.requestAnimationFrame = (f) => { quadros.set(++id, f); return id; };
  window.cancelAnimationFrame = (i) => { quadros.delete(i); };
  performance.now = () => t;
  window.Date = class extends R.D {
    constructor(...a) { if (a.length) super(...a); else super(inicio + t); }
    static now() { return inicio + t; }
  };
  let semente = 20261228;
  Math.random = () => { semente = (semente + 0x6D2B79F5) | 0; let x = Math.imul(semente ^ (semente >>> 15), 1 | semente); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

  function avancar(dt) {
    const fim = t + dt;
    for (;;) {
      let k; let m;
      for (const [i, x] of fila) if (x.q <= fim && (!m || x.q < m.q)) { k = i; m = x; }
      if (!m) break;
      t = Math.max(t, m.q);
      if (m.rep) m.q += m.rep; else fila.delete(k);
      m.f(...m.a);
    }
    t = fim;
    const agora = quadros;
    quadros = new Map();
    agora.forEach((f) => f(t));
  }
  (function solto() {
    const n = R.pn();
    if (!manual) avancar(n - ultimo);
    ultimo = n;
    R.st(solto, 16);
  })();
  window.__video = {
    manual: (sim) => { manual = sim; },
    // Avança timers e também as transições e animações de tempo do CSS. As presas à rolagem ficam de fora.
    passo(dt) {
      avancar(dt);
      for (const a of document.getAnimations()) {
        if (a.timeline !== document.timeline) continue;
        if (a.playState !== 'paused') a.pause();
        const novo = (Number(a.currentTime) || 0) + dt;
        if (novo >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = novo;
      }
    },
    pintar: () => new Promise((r) => { R.raf(() => R.raf(r)); R.st(r, 250); }),
  };
}

/* ---------- Página de composição: legenda, cursor, celular, abertura e fecho ---------- */

function paginaDeComposicao({ logo, burguer, slogan, endereco, bairro }) {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Asap:ital,wdth,wght@0,75..125,400..800;1,75..125,400..800&family=Bevan&display=block">
<style>
*{box-sizing:border-box;margin:0}
:root{--tijolo:#b3161b;--tijolo-escuro:#8e0909;--mostarda:#f5b81c;--cafe:#2a1410;--papel:#f7f7f5}
body{width:1920px;height:1080px;overflow:hidden;background:var(--cafe);color:#fff;font:500 30px/1.35 Asap,sans-serif;position:relative}
b,h1,h2,.t{font-family:Bevan,serif;font-weight:400}
#site{position:absolute;inset:0 0 auto;width:1920px;height:${ALTURA_SITE}px;overflow:hidden;background:var(--tijolo)}
#site>img{position:absolute;inset:0;width:100%;height:100%}
#fone{position:absolute;inset:0 0 auto;height:${ALTURA_SITE}px;background:radial-gradient(circle at 50% 46%,#cf2a26 0,var(--tijolo) 46%);display:none;overflow:hidden}
#fone .mesa{position:absolute;inset:auto 0 0;height:150px;background:var(--mostarda);box-shadow:inset 0 5px #ffd35c}
#aparelho{position:absolute;left:0;top:26px;width:438px;height:888px;border-radius:58px;background:#170b08;box-shadow:0 0 0 3px #5a3a31,0 34px 50px rgb(42 20 16/.42);overflow:hidden}
#tela{position:absolute;inset:14px;border-radius:45px;overflow:hidden;background:var(--papel)}
#tela img{position:absolute;inset:0;width:100%;height:100%}
#comanda{position:absolute;left:1000px;top:120px;width:690px;padding:44px 50px 74px;background:#fff;color:var(--cafe);clip-path:polygon(0 0,100% 0,100% calc(100% - 20px),${Array.from({ length: 19 }, (_, i) => `${95 - i * 5}% ${i % 2 ? 'calc(100% - 20px)' : '100%'}`).join(',')},0 calc(100% - 20px))}
#comanda h2{font-size:40px;line-height:1.1;padding-bottom:22px;margin-bottom:24px;border-bottom:5px dashed var(--cafe)}
#comanda p{white-space:pre-wrap;font-size:29px;line-height:1.42}
#faixa{position:absolute;inset:${ALTURA_SITE}px 0 0;background:var(--cafe);box-shadow:inset 0 6px var(--mostarda);display:flex;align-items:center;justify-content:space-between;gap:40px;padding:6px 75px 0;overflow:hidden}
#legenda{font:400 62px/1.25 Bevan,serif;white-space:nowrap}
#nota{font:650 30px/1.2 Asap,sans-serif;color:var(--cafe);background:var(--mostarda);padding:12px 22px;border-radius:9px;white-space:nowrap}
#cursor{position:absolute;left:0;top:0;width:54px;height:62px;filter:drop-shadow(0 5px 6px rgb(42 20 16/.45));transform-origin:6px 4px}
#dedo{position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;background:rgb(42 20 16/.35);border:4px solid #fff;box-shadow:0 4px 12px rgb(42 20 16/.4)}
#onda{position:absolute;left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;border:8px solid var(--mostarda);box-shadow:0 0 0 2px rgb(42 20 16/.55),inset 0 0 0 2px rgb(42 20 16/.55)}
.cheia{position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,#cf2a26 0,var(--tijolo) 50%);display:none;overflow:hidden}
.cheia .mesa{position:absolute;inset:auto 0 0;height:190px;background:var(--mostarda);box-shadow:inset 0 7px #ffd35c}
#abre .logo{position:absolute;left:50%;top:128px;width:330px;height:330px;margin-left:-165px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 12px #fff,0 26px 40px rgb(42 20 16/.35)}
#abre .logo img{width:100%;height:100%;object-fit:cover;display:block}
.linha{position:absolute;left:0;right:0;text-align:center;overflow:hidden}
.linha>*{display:block}
#abre .nome{top:500px;font:400 210px/1.24 Bevan,serif}
#abre .sub{top:780px;font:600 50px/1.4 Asap,sans-serif}
#abre .pe{top:942px;color:var(--cafe);font:400 58px/1.35 Bevan,serif}
#fecha .prato{position:absolute;left:1040px;bottom:96px;width:760px}
#fecha .prato svg{display:block;width:100%;height:auto;overflow:visible}
#fecha .linha{left:110px;right:auto;text-align:left}
#fecha .s1{top:150px;font:400 148px/1.2 Bevan,serif}
#fecha .s2{top:322px;font:400 148px/1.2 Bevan,serif}
#fecha .e{top:560px;font:600 44px/1.4 Asap,sans-serif}
#fecha .i{top:916px;color:var(--cafe);font:400 70px/1.35 Bevan,serif}
#cortina{position:absolute;inset:0;background:var(--mostarda);box-shadow:0 0 0 26px var(--cafe);transform:translateY(110%)}
</style>
<div id="site"><img id="tras" alt=""><img id="frente" alt=""></div>
<div id="fone"><div class="mesa"></div><div id="aparelho"><div id="tela"><img id="ftras" alt=""><img id="ffrente" alt=""></div></div>
<div id="comanda"><h2>Pedido pronto para enviar</h2><p id="pedido"></p></div></div>
<div id="ponta" style="position:absolute;left:0;top:0"><div id="onda"></div><div id="dedo"></div>
<svg id="cursor" viewBox="0 0 54 62"><path d="M6 4V48L17 38L25 57L34 53L26 35H41Z" fill="#fff" stroke="#2a1410" stroke-width="4" stroke-linejoin="round"/></svg></div>
<div id="faixa"><div id="legenda"></div><div id="nota"></div></div>
<div class="cheia" id="abre"><div class="mesa"></div><div class="logo"><img src="${logo}" alt=""></div>
<div class="linha nome"><span>Max Chef</span></div><div class="linha sub"><span>Hamburgueria e almoço no Swiss Park, em Campinas</span></div><div class="linha pe"><span>Conheça o novo site</span></div></div>
<div class="cheia" id="fecha"><div class="mesa"></div><div class="prato">${burguer}</div>
<div class="linha s1"><span>${slogan.split(',')[0]},</span></div><div class="linha s2"><span>${slogan.split(',')[1].trim()}</span></div>
<div class="linha e"><span>${endereco}<br>${bairro}</span></div><div class="linha i"><span>@maxchefcampinas</span></div></div>
<div id="cortina"></div>
<script>
const $=(i)=>document.getElementById(i);
const lim=(v)=>Math.min(1,Math.max(0,v));
const sai=(x)=>1-(1-lim(x))**4;                                            // desacelera
const quica=(x)=>{const v=lim(x),c=1.4;return 1+(c+1)*(v-1)**3+c*(v-1)**2}; // passa um pouco e volta
const sobe=(e,x)=>{e.style.transform='translateY('+(1-sai(x))*112+'%)'};
async function troca(e,dado){if(!dado)return;e.src='data:image/jpeg;base64,'+dado;await e.decode()}
window.quadro=async(q)=>{
  const fone=q.modo==='fone', cheia=q.modo==='abre'||q.modo==='fecha';
  $('site').style.display=q.modo==='site'?'block':'none';
  $('fone').style.display=fone?'block':'none';
  $('abre').style.display=q.modo==='abre'?'block':'none';
  $('fecha').style.display=q.modo==='fecha'?'block':'none';
  $('faixa').style.display=cheia?'none':'flex';
  const f=$(fone?'ffrente':'frente'), b=$(fone?'ftras':'tras');
  if(q.guardar&&f.src){b.src=f.src;await b.decode()}
  await troca(f,q.imagem);
  f.style.opacity=q.mistura??1;
  if(!cheia){
    const L=$('legenda');L.textContent=q.legenda??'';
    L.style.transform='translateY('+(1-sai(q.tl/420))*110+'px)';L.style.opacity=q.sl;
    const N=$('nota');N.textContent=q.nota??'';N.style.display=q.nota?'block':'none';
    N.style.transform='translateY('+(1-sai((q.tn)/420))*110+'px)';
  }
  if(fone){
    $('aparelho').style.transform='translateX('+(q.foneX)+'px) translateY('+(1-sai(q.t/700))*960+'px)';
    const c=$('comanda');c.style.visibility=q.comanda==null?'hidden':'visible';
    if(q.comanda!=null){$('pedido').textContent=q.pedido;c.style.transform='translateX('+(1-quica(q.comanda/650))*980+'px) rotate(1.6deg)'}
  }
  const p=$('ponta');p.style.display=q.cursor&&!cheia?'block':'none';
  if(q.cursor){
    p.style.transform='translate('+q.cursor.x+'px,'+q.cursor.y+'px)';p.style.opacity=q.cursor.opaco;
    const ap=q.cursor.aperto;$('cursor').style.display=fone?'none':'block';$('dedo').style.display=fone?'block':'none';
    $('cursor').style.transform='scale('+(1-.16*ap)+')';$('dedo').style.transform='scale('+(1-.25*ap)+')';
    const o=q.cursor.onda;$('onda').style.opacity=o==null||o>=1?0:1-o*o;$('onda').style.transform='scale('+(.25+.85*sai(o??0))+')';
  }
  if(q.modo==='abre'){
    const t=q.t;
    document.querySelector('#abre .mesa').style.transform='translateY('+(1-sai(t/600))*200+'px)';
    document.querySelector('#abre .logo').style.transform='scale('+Math.max(0,quica((t-250)/650))+')';
    sobe(document.querySelector('#abre .nome span'),(t-650)/750);
    sobe(document.querySelector('#abre .sub span'),(t-1000)/700);
    sobe(document.querySelector('#abre .pe span'),(t-1350)/700);
  }
  if(q.modo==='fecha'){
    const t=q.t;
    document.querySelector('#fecha .mesa').style.transform='translateY('+(1-sai(t/500))*200+'px)';
    document.querySelector('#fecha .prato').style.transform='translateY('+(1-quica((t-150)/800))*-900+'px)';
    [['.s1',400],['.s2',620],['.e',1000],['.i',1300]].forEach(([s,d])=>sobe(document.querySelector('#fecha '+s+' span'),(t-d)/750));
  }
  // Cortina entre cenas: entra por baixo no fim, sai por cima no começo.
  $('cortina').style.transform='translateY('+(q.cortina??110)+'%)';
  await new Promise(r=>{requestAnimationFrame(()=>r());setTimeout(r,200)});
};
</script></html>`;
}

/* ---------- Servidor e dados de demonstração ---------- */

async function subirSite() {
  // O processo inteiro usa a hora da demonstração, para o site dizer que está aberto.
  const DataReal = Date;
  const hora = { extra: 0 };
  const agora = () => INICIO + hora.extra;
  globalThis.Date = class extends DataReal {
    constructor(...a) { if (a.length) super(...a); else super(agora()); }
    static now() { return agora(); }
  };
  const url = (c) => new URL(`../${c}`, import.meta.url).href;
  const { criarServidor } = await import(url('servidor.js'));
  const { abrirBanco } = await import(url('src/banco.js'));
  const { loja, porSlug } = await import(url('src/dados.js'));
  const { ilustracao } = await import(url('src/ilustracoes.js'));
  const pasta = mkdtempSync(join(tmpdir(), 'mxvideo-dados-'));
  const banco = abrirBanco(join(pasta, 'demo.db'), agora);
  const pin = String(100000 + Math.floor(Math.random() * 900000));
  // [minutos antes, nome, pedidos, combos, erros, usado]
  const demo = [[52, 'Bruno', 8, 2, 1, true], [47, null, 4, 0, 3], [38, 'Carla', 10, 3, 0, true], [31, 'Diego', 6, 1, 2], [22, null, 3, 0, 5], [16, 'Helena', 9, 2, 1], [9, 'Igor', 7, 2, 0]];
  demo.forEach(([min, nome, pedidos, combos, erros, usado], i) => {
    hora.extra = -min * 60000;
    const cliente = `demo-${i}`;
    const { id } = banco.iniciar(cliente);
    hora.extra += 46000;
    banco.terminar(cliente, { id, pontos: pedidos * 10 + combos * 5, pedidos, erros });
    if (!nome) return;
    const { codigo } = banco.gerarCupom(cliente, { id, nome });
    if (usado) { hora.extra += 5 * 60000; banco.validar(codigo); }
  });
  hora.extra = 0;
  const srv = criarServidor({ banco, pin, agora });
  await new Promise((r) => { srv.listen(0, '127.0.0.1', r); });
  return { base: `http://127.0.0.1:${srv.address().port}`, pin, hora, loja, burguer: ilustracao(porSlug.get('max-tasty')),
    fechar: () => { srv.closeAllConnections(); srv.close(); banco.fechar(); try { rmSync(pasta, { recursive: true, force: true }); } catch { /* temporário */ } } };
}

/* ---------- Estúdio: o que as cenas usam ---------- */

async function montarEstudio(nome) {
  const site = await subirSite();
  const nav = await abrirNavegador();
  const palco = await nav.aba();
  await palco.c('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const { frameTree } = await palco.c('Page.getFrameTree');
  await palco.c('Page.setDocumentContent', { frameId: frameTree.frame.id, html: paginaDeComposicao({ logo: site.loja.logo, burguer: site.burguer, slogan: site.loja.slogan, endereco: site.loja.endereco, bairro: site.loja.bairro }) });
  await palco.js(`Promise.all([document.fonts.load('400 60px Bevan'),document.fonts.load('600 30px Asap'),document.fonts.load('650 30px Asap')]).then(async()=>{await document.fonts.ready;await document.querySelector('.logo img').decode()})`);
  const pag = await nav.aba();
  await pag.c('Page.addScriptToEvaluateOnNewDocument', { source: `(${relogioDaPagina})(${INICIO})` });

  mkdirSync(TRABALHO, { recursive: true });
  const arquivo = join(TRABALHO, `${nome}.mp4`);
  const ff = spawn(FFMPEG, ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-g', '60', '-video_track_timescale', '30000', arquivo], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fim = new Promise((ok, erro) => { ff.on('exit', (c) => (c ? erro(new Error(`ffmpeg saiu com ${c}`)) : ok())); });

  let vw = 1440; let vh = 705; let modo = 'site';
  let origem = { x: 0, y: 0, k: 1920 / vw };
  let quadros = 0;
  let rolagem = null; // posição fracionária que os quadros aplicam; null = não mexe
  const v = { legenda: '', legendaEm: 0, sl: 1, nota: '', notaEm: 0, cursor: null, cortina: null, foneX: 741, comandaEm: null, pedido: '', mistura: 1, guardar: false, congelado: false };
  const agora = () => quadros * PASSO;

  const e = {
    site, pag, js: pag.js, quadros: () => quadros,
    async viewport(w, celular = false) {
      vw = w; modo = celular ? 'fone' : 'site';
      vh = celular ? Math.round(w * 860 / 410) : Math.round(w * ALTURA_SITE / 1920);
      origem = celular ? { x: 14, y: 40, k: 410 / w } : { x: 0, y: 0, k: 1920 / w };
      await pag.c('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: celular ? 2 : origem.k, mobile: celular });
    },
    /** Abre uma página do site e espera fontes, imagens visíveis e o mapa. */
    async ir(caminho) {
      rolagem = null;
      await pag.c('Page.navigate', { url: site.base + caminho });
      await espera(300);
      await e.ate(`document.readyState==='complete'&&document.fonts.status==='loaded'&&!!window.__video`);
      await pag.js(`{const s=document.createElement('style');s.textContent='*{caret-color:transparent!important}';document.head.append(s);document.querySelectorAll('img[loading=lazy]').forEach(i=>{i.loading='eager'})}`);
      await e.ate(`[...document.images].every(i=>i.complete)`);
      await espera(300);
      await pag.js('__video.manual(true)');
    },
    async ate(condicao, ms = 20000) {
      const t0 = performance.now();
      while (!(await pag.js(`Boolean(${condicao})`).catch(() => false))) {
        if (performance.now() - t0 > ms) throw new Error(`Não aconteceu: ${condicao}`);
        await espera(60);
      }
    },
    async quadro(dt = PASSO) {
      const q = { modo, t: agora(), legenda: v.legenda, tl: agora() - v.legendaEm, sl: v.sl, nota: v.nota, tn: agora() - v.notaEm, cortina: v.cortina, foneX: v.foneX, mistura: v.mistura, guardar: v.guardar, pedido: v.pedido, comanda: v.comandaEm == null ? null : agora() - v.comandaEm };
      v.guardar = false;
      if (modo === 'site' || modo === 'fone') {
        if (!v.congelado) {
          site.hora.extra += dt;
          await pag.js(`__video.passo(${dt});${rolagem == null ? '' : `scrollTo({top:${rolagem},behavior:'instant'});`}__video.pintar()`);
          q.imagem = (await pag.c('Page.captureScreenshot', { format: 'jpeg', quality: 94 })).data;
        }
        if (v.cursor) q.cursor = { ...v.cursor, x: v.cursor.x * origem.k + origem.x + (modo === 'fone' ? v.foneX : 0), y: v.cursor.y * origem.k + origem.y, onda: v.cursor.clique == null ? null : (agora() - v.cursor.clique) / 480 };
      }
      await palco.js(`quadro(${JSON.stringify(q)})`);
      const { data } = await palco.c('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
      if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => { ff.stdin.once('drain', r); });
      quadros++;
    },
    /** Roda f(0..1) durante os segundos pedidos. */
    async durante(s, f = () => {}, dt) {
      const n = Math.max(1, Math.round(s * FPS));
      for (let i = 1; i <= n; i++) { await f(i / n); await e.quadro(dt); }
    },
    async legenda(texto) { // some com a anterior enquanto a ação continua
      v.legenda = texto; v.legendaEm = agora(); v.sl = 1;
    },
    nota(texto) { v.nota = texto; v.notaEm = agora(); },
    modo(m) { modo = m; },
    v,
    abrirCortina: () => e.durante(0.4, (x) => { v.cortina = -115 * suave(x); }).then(() => { v.cortina = null; }),
    fecharCortina: () => e.durante(0.4, (x) => { v.cortina = 115 * (1 - suave(x)); }),
    /** Funde a imagem atual com a próxima. */
    async fundir(s = 0.4, f = () => {}) {
      v.guardar = true; v.mistura = 0;
      await e.durante(s, async (x) => { v.mistura = suave(x); await f(x); });
      v.mistura = 1;
    },
    /** Rolagem por pontos [segundo, posição], com velocidade contínua. */
    async rolar(pontos) {
      const n = pontos.length;
      const d = pontos.slice(1).map((p, i) => (p[1] - pontos[i][1]) / (p[0] - pontos[i][0]));
      const m = pontos.map((_, i) => (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
      const total = pontos[n - 1][0];
      await e.durante(total, (x) => {
        const t = x * total;
        const i = Math.min(n - 2, Math.max(0, pontos.findIndex((p) => p[0] >= t) - 1));
        const h = pontos[i + 1][0] - pontos[i][0]; const u = (t - pontos[i][0]) / h;
        rolagem = (2 * u ** 3 - 3 * u ** 2 + 1) * pontos[i][1] + (u ** 3 - 2 * u ** 2 + u) * h * m[i] + (-2 * u ** 3 + 3 * u ** 2) * pontos[i + 1][1] + (u ** 3 - u ** 2) * h * m[i + 1];
      });
    },
    async rolarAte(y, s = 0.8) { const y0 = await pag.js('scrollY'); await e.rolar([[0, y0], [s, y]]); },
    soltar() { rolagem = null; },
    /** Roda uma ação que pode pular a rolagem e refaz esse salto com suavidade. */
    async semSalto(acao, s = 0.7, fusao = 0) {
      rolagem = null;
      const y0 = await pag.js('scrollY');
      await acao();
      const y1 = await pag.js('scrollY');
      if (Math.abs(y1 - y0) < 2) return;
      await pag.js(`scrollTo({top:${y0},behavior:'instant'})`);
      if (fusao) await e.fundir(fusao);
      await e.rolar([[0, y0], [s, y1]]);
      rolagem = null;
    },
    centro: (sel) => pag.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error('sem elemento: '+${JSON.stringify(sel)});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()`),
    porCursor(x, y) { v.cursor = { x, y, opaco: 0, aperto: 0, clique: null }; },
    async mover(alvo, s = 0.55, dt) {
      const a = { ...v.cursor };
      const c = typeof alvo === 'string' ? await e.centro(alvo) : alvo;
      const b = { x: c.x + (c.dx ?? 0), y: c.y + (c.dy ?? 0) };
      const curva = Math.min(40, Math.hypot(b.x - a.x, b.y - a.y) * 0.08);
      await e.durante(s, async (x) => {
        const k = suave(x);
        v.cursor.x = a.x + (b.x - a.x) * k; v.cursor.y = a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * curva;
        v.cursor.opaco = Math.max(a.opaco, lim(x * 3));
        if (modo === 'site') await pag.c('Input.dispatchMouseEvent', { type: 'mouseMoved', x: v.cursor.x, y: v.cursor.y });
      }, dt);
    },
    async clicar({ s = 0.2, dt, antes = 2 } = {}) {
      for (let i = 1; i <= antes; i++) { v.cursor.aperto = i / antes; await e.quadro(dt); }
      const p = { x: v.cursor.x, y: v.cursor.y, button: 'left', clickCount: 1 };
      await pag.c('Input.dispatchMouseEvent', { ...p, type: 'mousePressed', buttons: 1 });
      await pag.c('Input.dispatchMouseEvent', { ...p, type: 'mouseReleased' });
      v.cursor.clique = agora();
      await e.durante(s, (x) => { v.cursor.aperto = Math.max(0, 1 - x * 1.6); }, dt);
      v.cursor.aperto = 0;
    },
    sumirCursor: (s = 0.25) => e.durante(s, (x) => { v.cursor.opaco = 1 - x; }).then(() => { v.cursor = null; }),
    async digitar(texto, porLetra = 2) {
      for (const l of texto) { await pag.c('Input.insertText', { text: l }); for (let i = 0; i < porLetra; i++) await e.quadro(); }
    },
    async terminar() {
      ff.stdin.end();
      await fim;
      await nav.fechar();
      site.fechar();
      if (nav.falhas.length) console.log(`[${nome}] erros na página:`, nav.falhas);
      console.log(`[${nome}] ${(quadros / FPS).toFixed(2)} s`);
    },
  };
  return e;
}

/* ---------- Cenas ---------- */

const topoDe = (e, sel) => e.js(`document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top+scrollY`);

const cenas = {
  async abertura(e) {
    e.modo('abre');
    await e.durante(2.9);
    await e.fecharCortina();
  },

  async home(e) {
    await e.viewport(1440);
    await e.ir('/');
    const topo = await e.js(`document.querySelector('.topo').offsetHeight`);
    const cena = await e.js(`(()=>{const f=(s)=>{const r=document.querySelector(s).getBoundingClientRect();return{y:r.top+scrollY,h:r.height}};return{a:f('.cena'),b:f('.virada'),c:f('.gostinho')}})()`);
    const vh = await e.js('innerHeight');
    const fimA = cena.a.y + cena.a.h - vh; const iniB = cena.b.y - topo; const fimB = cena.b.y + cena.b.h - vh;
    const emB = (p) => cena.b.y + (cena.b.h - vh) * p;
    e.legenda('O burguer se monta enquanto você rola');
    await e.abrirCortina();
    await e.durante(0.1);
    let trocou = 0;
    const legendas = [[6.2, 'Do almoço à noite, no mesmo endereço'], [11.2, 'Um gostinho do cardápio']];
    const inicio = e.quadros() / FPS;
    const durante = e.quadro;
    e.quadro = async (dt) => { if (trocou < legendas.length && e.quadros() / FPS - inicio >= legendas[trocou][0]) e.legenda(legendas[trocou++][1]); await durante(dt); };
    await e.rolar([[0, 0], [4.7, fimA * 0.97], [5.3, fimA], [6.4, iniB + 20], [7.1, emB(0.12)], [9.7, emB(0.66)], [10.6, fimB], [11.8, cena.c.y - topo - 10], [13.0, cena.c.y - topo + 6]]);
    e.quadro = durante;
    await e.fecharCortina();
  },

  async cardapio(e) {
    await e.viewport(1440);
    await e.ir('/cardapio');
    e.legenda('Cardápio completo, com busca na hora');
    await e.abrirCortina();
    const y = await topoDe(e, '#sobremesas');
    await e.rolar([[0, 0], [0.25, 0], [1.9, y * 0.62], [2.5, y * 0.62 + 60]]);
    await e.rolarAte(0, 0.8);
    e.soltar();
    e.porCursor(960, 420);
    await e.mover('#busca', 0.5);
    await e.clicar();
    await e.digitar('maracujá', 3);
    await e.durante(0.5);
    const alvo = await e.centro('.item:not([hidden]) .item__mais');
    await e.mover(alvo, 0.5);
    await e.clicar({ s: 0.9 });
    await e.fecharCortina();
  },

  async produto(e) {
    await e.viewport(1440);
    await e.ir('/produto/max-tasty');
    e.legenda('Cada lanche do seu jeito');
    await e.abrirCortina();
    await e.durante(0.35);
    e.porCursor(1010, 330);
    await e.mover('[value="Bacon"]', 0.5);
    await e.clicar({ s: 0.25 });
    await e.mover('[value="Cebola caramelizada"]', 0.45);
    await e.clicar({ s: 0.25 });
    await e.rolarAte(150, 0.6);
    await e.mover('[value="Queijo cheddar"]', 0.45);
    await e.clicar({ s: 0.4 });
    e.legenda('Escolheu, foi para a sacola');
    await e.mover('.produto__acao .btn', 0.55);
    await e.clicar({ s: 1.2 });
    await e.fecharCortina();
  },

  async jogo(e) {
    const FOODS = ['🍞', '🥩', '🧀', '🥬', '🍅', '🥓', '🍳', '🧅', '🥒'];
    await e.viewport(1536);
    await e.ir('/jogo');
    e.legenda('Jogue 45 segundos e ganhe desconto');
    await e.abrirCortina();
    await e.durante(0.3);
    await e.rolarAte(215, 0.6);
    e.porCursor(900, 480);
    await e.mover('#mxstart', 0.45);
    await e.clicar({ s: 0.1 });
    await e.rolarAte(148, 0.4);
    const ponto = async (i) => e.centro(`.ingredient:nth-child(${i + 1})`);
    const proximo = async () => FOODS.indexOf(await e.js(`document.querySelector('#target .next')?.textContent??''`));
    const placar = async () => Number(await e.js(`document.querySelector('#mxscore').textContent`));
    const livre = async () => e.js(`document.querySelector('#mxlabel').textContent`);
    // Primeiro pedido em tempo real; os outros com o relógio acelerado.
    let pedido = await livre();
    while ((await livre()) === pedido && (await placar()) === 0) {
      const i = await proximo();
      await e.mover(await ponto(i), 0.23);
      await e.clicar({ s: 0.07, antes: 1 });
    }
    e.nota('Trecho acelerado');
    const rapido = 200; // ms de jogo por quadro: 6x
    while ((await placar()) < 105) {
      const i = await proximo();
      if (i < 0) { await e.quadro(rapido); continue; }
      await e.mover(await ponto(i), 2 / FPS, rapido);
      await e.clicar({ s: 1 / FPS, antes: 0, dt: rapido });
      if ((await livre()) === 'FIM DO EXPEDIENTE') throw new Error(`O tempo acabou com ${await placar()} pontos`);
    }
    // Espera o fim do expediente.
    while (Number.parseInt(await e.js(`document.querySelector('#mxtime').textContent`), 10) > 1) await e.quadro(700);
    await e.sumirCursor(0.2);
    e.legenda('Fez 100 pontos? Ganha 10% de desconto');
    await e.semSalto(async () => {
      await e.pag.js('__video.passo(1000)');
      e.site.hora.extra += 1000;
      await e.ate(`document.querySelector('#j-nome')`);
    }, 0.6, 0.3);
    e.nota('');
    await e.durante(0.3);
    e.porCursor(1010, 420);
    await e.mover('#j-nome', 0.35);
    await e.clicar({ s: 0.1 });
    await e.digitar('Ana', 3);
    await e.mover('[data-resultado] .btn', 0.35);
    await e.clicar({ s: 0.1 });
    await e.semSalto(() => e.ate(`document.querySelector('.cupom__codigo')`), 0.4);
    e.legenda('O cupom sai na hora');
    await e.sumirCursor(0.2);
    await e.durante(1.1);
    const cupom = await e.js(`document.querySelector('.cupom__codigo').textContent`);
    await e.fecharCortina();

    // Balcão, no mesmo banco: é o cupom que acabou de sair.
    await e.viewport(1440);
    await e.ir('/balcao');
    await e.ate(`!document.querySelector('[data-entrar]').hidden`);
    e.legenda('A equipe acompanha cada partida');
    e.nota('Dados de demonstração');
    await e.abrirCortina();
    await e.digitar(e.site.pin, 2);
    e.porCursor(560, 420);
    await e.mover('.balcao__pin .btn', 0.35);
    await e.clicar({ s: 0.1 });
    await e.ate(`!document.querySelector('[data-painel]').hidden`);
    await e.fundir(0.35);
    await e.durante(0.7);
    await e.rolarAte(170, 0.6);
    await e.durante(0.4);
    await e.rolarAte(0, 0.5);
    e.soltar();
    e.legenda('Confere o cupom pelo código');
    await e.mover({ ...(await e.centro('#codigo')), dx: -120 }, 0.4);
    await e.clicar({ s: 0.1 });
    await e.digitar(cupom, 2);
    await e.mover('[data-buscar] .btn', 0.4);
    await e.clicar({ s: 0.1 });
    await e.semSalto(() => e.ate(`document.querySelector('[data-ficha] .btn')`), 0.3);
    await e.fundir(0.3);
    await e.durante(0.5);
    await e.mover('[data-ficha] .btn', 0.45);
    await e.clicar({ s: 0.1 });
    await e.ate(`document.querySelector('[data-ficha]').innerText.includes('liberado')`);
    e.legenda('Desconto liberado na hora');
    await e.fundir(0.3);
    await e.sumirCursor(0.2);
    await e.durante(1.0);
    await e.fecharCortina();
  },

  async mapa(e) {
    await e.pag.c('Browser.grantPermissions', { permissions: ['geolocation'] }).catch(() => {});
    await e.pag.c('Emulation.setGeolocationOverride', POSICAO_DEMO);
    await e.viewport(1440);
    const mapaPronto = `document.querySelectorAll('.leaflet-tile').length>3&&[...document.querySelectorAll('.leaflet-tile')].every(t=>t.complete&&t.naturalWidth)`;
    await e.ir('/localizacao');
    await e.ate(mapaPronto);
    await e.pag.js('__video.passo(400)');
    e.legenda('O mapa mostra a que distância você está');
    e.nota('Posição de demonstração');
    await e.abrirCortina();
    await e.durante(0.6);
    e.porCursor(640, 520);
    await e.mover('[data-localizar]', 0.6);
    e.v.congelado = true; // o mapa só volta a ser filmado com as imagens novas carregadas
    await e.clicar({ s: 0.2 });
    await e.ate(`document.querySelector('.pino--eu')`);
    // O mapa muda de enquadramento: avança o relógio dele e espera as imagens novas antes de filmar.
    for (let i = 0; i < 12; i++) { await e.pag.js('__video.passo(100)'); await espera(80); }
    await espera(500);
    await e.ate(mapaPronto);
    await e.pag.js('__video.passo(500)');
    e.v.congelado = false;
    await e.fundir(0.6);
    await e.sumirCursor(0.25);
    await e.durante(2.0);
    await e.fecharCortina();
  },

  async contato(e) {
    await e.viewport(1440);
    await e.ir('/contato');
    e.legenda('Todos os contatos em um só lugar');
    await e.abrirCortina();
    e.porCursor(900, 480);
    await e.durante(0.4);
    await e.mover('.via--zap a', 0.7);
    await e.durante(0.6);
    await e.fecharCortina();
  },

  async celular(e) {
    await e.viewport(390, true);
    await e.ir('/');
    e.legenda('No celular, a mesma experiência');
    await e.abrirCortina();
    await e.durante(0.35);
    const fim = await e.js(`(()=>{const r=document.querySelector('.cena').getBoundingClientRect();return r.top+scrollY+r.height-innerHeight})()`);
    await e.rolar([[0, 0], [2.6, fim]]);
    await e.durante(0.25);
    await e.js(`mx.adicionar({slug:'max-tasty',qtd:1,extras:['Bacon'],obs:'',escolha:''});mx.adicionar({slug:'suco-de-maracuja-300ml',qtd:1,extras:[],obs:'',escolha:''})`);
    await e.ir('/sacola');
    await e.ate(`!document.querySelector('[data-fechar]').hidden`);
    await e.js(`window.open=(u)=>{window.__link=u}`);
    e.legenda('O pedido vai pronto para o WhatsApp');
    const botao = await e.js(`document.querySelector('[data-fechar] .btn').getBoundingClientRect().bottom+scrollY-innerHeight+90`);
    await e.fundir(0.4);
    await e.durante(0.3);
    await e.rolarAte(Math.max(0, botao), 0.6);
    e.soltar();
    e.porCursor(300, 600);
    await e.mover('#s-nome', 0.4);
    await e.clicar({ s: 0.1 });
    await e.semSalto(async () => {}, 0.2);
    await e.digitar('Ana', 3);
    await e.mover('[data-fechar] .btn', 0.4);
    await e.clicar({ s: 0.15 });
    e.v.pedido = new URL(await e.js('window.__link')).searchParams.get('text');
    e.v.comandaEm = e.quadros() * PASSO;
    const x0 = e.v.foneX;
    await e.durante(0.6, (x) => { e.v.foneX = x0 + (380 - x0) * suave(x); });
    await e.sumirCursor(0.2);
    await e.durante(1.9);
    await e.fecharCortina();
  },

  async fecho(e) {
    e.modo('fecha');
    await e.abrirCortina();
    await e.durante(3.4);
  },
};
const ORDEM = ['abertura', 'home', 'cardapio', 'produto', 'jogo', 'mapa', 'contato', 'celular', 'fecho'];

/* ---------- Execução ---------- */

const rodar = (cmd, args) => new Promise((ok, erro) => {
  spawn(cmd, args, { stdio: 'inherit' }).on('exit', (c) => (c ? erro(new Error(`${args.at(-1)} falhou (${c})`)) : ok()));
});

async function juntar() {
  const faltam = ORDEM.filter((c) => !existsSync(join(TRABALHO, `${c}.mp4`)));
  if (faltam.length) throw new Error(`Faltam cenas: ${faltam.join(', ')}`);
  const lista = join(TRABALHO, 'lista.txt');
  writeFileSync(lista, ORDEM.map((c) => `file '${join(TRABALHO, `${c}.mp4`).replaceAll('\\', '/')}'`).join('\n'));
  mkdirSync(dirname(SAIDA), { recursive: true });
  await rodar(FFMPEG, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', '-movflags', '+faststart', '-metadata', 'title=Max Chef: apresentação do site', SAIDA]);
  console.log(`${SAIDA} (${(statSync(SAIDA).size / 1e6).toFixed(1)} MB)`);
}

const args = process.argv.slice(2);
if (args[0] === '--cena') {
  const e = await montarEstudio(args[1]);
  await cenas[args[1]](e);
  await e.terminar();
  process.exit(0);
} else {
  const so = args.includes('--so');
  const pedidas = args.filter((a) => a !== '--so');
  const erradas = pedidas.filter((c) => !cenas[c]);
  if (erradas.length) throw new Error(`Cena desconhecida: ${erradas.join(', ')}. Use: ${ORDEM.join(', ')}`);
  // As mais longas primeiro, para as três filas terminarem juntas.
  const peso = ['jogo', 'home', 'celular', 'cardapio', 'produto', 'mapa', 'fecho', 'abertura', 'contato'];
  const fila = peso.filter((c) => !pedidas.length || pedidas.includes(c));
  await Promise.all(Array.from({ length: Number(process.env.PARALELO) || 3 }, async () => {
    while (fila.length) await rodar(process.execPath, [AQUI, '--cena', fila.shift()]);
  }));
  if (!so) await juntar();
}
