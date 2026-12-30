import { DatabaseSync } from 'node:sqlite';
import { randomInt, randomUUID } from 'node:crypto';
import { lanchePorSlug, regras } from './jogo.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem I, L, O, 0 e 1, que confundem na conferência

export class ErroDeUso extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

export function abrirBanco(arquivo, agora = Date.now) {
  const db = new DatabaseSync(arquivo);
  db.exec(`PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS jogos (
      id TEXT PRIMARY KEY, nome TEXT NOT NULL, inicio INTEGER NOT NULL, fim INTEGER,
      pontos INTEGER, lanches TEXT, erros INTEGER, codigo TEXT UNIQUE
    );
    CREATE INDEX IF NOT EXISTS jogos_fim ON jogos (fim);`);

  const porId = db.prepare('SELECT * FROM jogos WHERE id = ?');
  const porCodigo = db.prepare('SELECT 1 FROM jogos WHERE codigo = ?');
  const publica = ({ codigo, nome, pontos, lanches, erros, fim }) => ({ codigo, nome, pontos, lanches: JSON.parse(lanches), erros, fim });

  return {
    fechar: () => db.close(),

    iniciar({ nome }) {
      const limpo = String(nome ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (limpo.length < 2) throw new ErroDeUso(400, 'Escreva seu nome para aparecer no relatório.');
      const id = randomUUID();
      db.prepare('INSERT INTO jogos (id, nome, inicio) VALUES (?, ?, ?)').run(id, limpo, agora());
      return { id };
    },

    // O jogo roda no navegador; aqui conferimos se o resultado é possível pelas regras dele.
    terminar({ id, lanches, semErro, erros }) {
      const j = porId.get(String(id));
      if (!j) throw new ErroDeUso(404, 'Partida não encontrada. Jogue de novo.');
      if (j.fim) throw new ErroDeUso(409, 'Esta partida já foi registrada.');
      const duracao = (agora() - j.inicio) / 1000;
      const lista = Array.isArray(lanches) && lanches.length <= 100 && lanches.every((s) => lanchePorSlug.has(s)) ? lanches : null;
      const inteiros = [semErro, erros].every((n) => Number.isInteger(n) && n >= 0);
      const toques = lista?.reduce((s, l) => s + lanchePorSlug.get(l).montagem.length, 0);
      const possivel = lista && inteiros
        && semErro <= lista.length
        && erros <= Math.ceil(regras.segundos / regras.perdeSegundos)
        && toques <= duracao * 6 // ninguém acerta mais de 6 ingredientes por segundo
        && duracao >= regras.segundos - regras.perdeSegundos * erros - 6 // 6 s de folga para rede lenta
        && duracao < 30 * 60;
      if (!possivel) throw new ErroDeUso(422, 'Não foi possível confirmar este resultado.');
      const pontos = lista.length * regras.porLanche + semErro * regras.semErro;
      let codigo;
      do codigo = 'MX-' + Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
      while (porCodigo.get(codigo));
      db.prepare('UPDATE jogos SET fim = ?, pontos = ?, lanches = ?, erros = ?, codigo = ? WHERE id = ?')
        .run(agora(), pontos, JSON.stringify(lista), erros, codigo, j.id);
      return publica(porId.get(j.id));
    },

    relatorio(desde = 0) {
      return db.prepare('SELECT * FROM jogos WHERE fim >= ? ORDER BY fim DESC LIMIT 1000').all(desde).map(publica);
    },
  };
}
