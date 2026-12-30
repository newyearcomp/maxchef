# MAX CHEF
Max Chefe is a restaurant located in Campinas that now has an interactive website with promotions activated by a game, and an interactive menu to give the public a more direct sales channel and provide more availability.

## Abrir o site

Dê dois cliques em `index.html`. Não precisa de servidor nem de instalar nada, só de internet para fontes, fotos e mapa. O jogo funciona inteiro nesse modo, inclusive o envio do relatório para o WhatsApp da loja. Só a lista do balcão fica limitada aos jogos feitos no mesmo navegador.

`index.html` e a pasta `paginas/` são gerados. Mude os arquivos de `src/` e rode `npm run gerar`.

## Rodar com o servidor

Neste modo, o balcão lista os jogos de todos os clientes, e o código de cada relatório pode ser conferido ali.

Precisa do Node 24 ou mais novo. Não há dependências para instalar.

```
npm start
```

O site abre em http://localhost:4310. A equipe usa http://localhost:4310/balcao com o PIN salvo em `dados/pin-balcao.txt`, criado na primeira execução. Para escolher outro, defina a variável `BALCAO_PIN`.

`npm test` confere páginas, receitas do jogo, onde os preços aparecem e o registro das partidas.

## Onde mudar cada coisa

| O quê | Onde |
|---|---|
| Preços, produtos, horários, endereço, WhatsApp | `src/dados.js` |
| Lanches, receitas, ingredientes, tempo e pontos do jogo | `src/jogo.js` |
| Camadas do hambúrguer (cena da página inicial e jogo) | `src/pecas.js`, `public/img/` |
| Funcionamento e visual do jogo | `public/js/jogo.js`, `public/css/jogo.css` |
| Página inicial | `src/home.js` |
| Demais páginas | `src/paginas.js` |
| Conceito visual | `docs/design.md` |

## Publicar

O site precisa de uma hospedagem que rode Node e guarde a pasta `dados/` entre reinícios (`PASTA_DADOS` muda o local). Use HTTPS: sem ele, o navegador não libera a localização do cliente.

Se houver um proxy na frente (o caso da maioria das hospedagens), defina `PROXY=1` para o bloqueio de PIN valer por pessoa, e não para todos.

## Relatório do jogo

No fim da partida, o cliente manda o relatório para o WhatsApp da loja com nome, pontos, lanches montados, erros e um código. O texto pode ser editado antes do envio. Para ter certeza, compare o código com a lista em `/balcao`.

O jogo roda no celular do cliente, então o servidor só confere se o resultado é possível.

## Imagens

- **Produtos:** as fotos vêm direto do delivery oficial (`static.saipos.com`). Se a loja trocar uma foto lá, o endereço muda e precisa ser atualizado em `src/dados.js` e `src/jogo.js`.
- **Cenas e ingredientes:** as imagens de `public/img/` foram geradas por IA e recortadas para a animação. São ilustrativas e não mostram um produto específico da loja.
