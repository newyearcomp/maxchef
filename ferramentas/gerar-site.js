// Gera a versão que abre com dois cliques: index.html na raiz e as demais páginas em paginas/.
// Rode `npm run gerar` depois de mudar algo em src/.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { adicionais, loja, produtos, situacao } from '../src/dados.js';
import { paginaProduto, rotas } from '../src/paginas.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const arquivoDe = (rota) => (rota === '/' ? 'index.html'
  : `paginas/${rota.startsWith('/produto/') ? `produto-${rota.slice(9)}` : rota.slice(1)}.html`);

function converter(html, volta) {
  return html
    .replace(/(href|src)="(\/(?!\/)[^"#]*)(#[^"]*)?"/g, (_, atributo, caminho, ancora = '') =>
      `${atributo}="${volta}${/^\/(css|js|img)\//.test(caminho) ? `public${caminho}` : arquivoDe(caminho)}${ancora}"`)
    .replace('<html ', `<html data-volta="${volta}" `)
    .replace(/<script defer src="[^"]*\/js\/site\.js">/, (s) =>
      `<script defer src="${volta}paginas/dados.js"></script>\n<script defer src="${volta}public/js/local.js"></script>\n${s}`)
    .replace('<h1>Balcão</h1>', '<h1>Balcão</h1><p class="nota"><strong>Modo demonstração.</strong> Aqui aparecem só os jogos feitos neste navegador. Os relatórios dos clientes chegam pelo WhatsApp; para ver todos nesta tela, o site precisa estar publicado com o servidor.</p>');
}

rmSync(join(RAIZ, 'paginas'), { recursive: true, force: true });
mkdirSync(join(RAIZ, 'paginas'));
for (const [rota, pagina] of Object.entries(rotas)) {
  writeFileSync(join(RAIZ, arquivoDe(rota)), converter(pagina(), rota === '/' ? '' : '../'));
}
for (const p of produtos) writeFileSync(join(RAIZ, arquivoDe(`/produto/${p.slug}`)), converter(paginaProduto(p), '../'));

const catalogo = { adicionais, produtos: produtos.map(({ slug, nome, preco, categoria }) => ({ slug, nome, preco, categoria })) };
writeFileSync(join(RAIZ, 'paginas/dados.js'), `// Gerado por ferramentas/gerar-site.js. Não edite aqui.
window.MX_DADOS = (() => {
const loja = ${JSON.stringify({ horarios: loja.horarios })};
${situacao}
return { catalogo: ${JSON.stringify(catalogo)}, situacao };
})();
`);
console.log(`Pronto: index.html e ${Object.keys(rotas).length - 1 + produtos.length} páginas em paginas/`);
