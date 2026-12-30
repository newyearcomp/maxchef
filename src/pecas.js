// Camadas do hambúrguer: fotos realistas recortadas em public/img, todas com a mesma largura (400 unidades).
// pe: quanto a camada desce sobre a de baixo. esp: quanto ela levanta a próxima. alt: altura da imagem.
export const pecas = {
  base: { nome: 'Pão', alt: 149, pe: 0, esp: 74 },
  molho: { nome: 'Molho', alt: 105, pe: 24, esp: 6 },
  bacon: { nome: 'Bacon', alt: 106, pe: 12, esp: 30 },
  cebola: { nome: 'Cebola', alt: 86, pe: 4, esp: 6 },
  carne: { nome: 'Hambúrguer', alt: 144, pe: 6, esp: 70 },
  queijo: { nome: 'Queijo', alt: 117, pe: 40, esp: 12 },
  ovo: { nome: 'Ovo', alt: 175, pe: 48, esp: 14 },
  tomate: { nome: 'Tomate', alt: 79, pe: 7, esp: 26 },
  alface: { nome: 'Alface', alt: 107, pe: 28, esp: 22 },
  topo: { nome: 'Pão', alt: 170, pe: 5, esp: 170 },
};

/** Altura em que cada camada pousa, de baixo para cima. */
export function empilhar(ids) {
  let apoio = 0;
  return ids.map((id) => { const z = apoio - pecas[id].pe; apoio += pecas[id].esp; return z; });
}
