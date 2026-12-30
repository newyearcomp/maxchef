(() => {
  const itens = [...document.querySelectorAll('.item')];
  const secoes = [...document.querySelectorAll('.prateleira')];
  const vazio = document.querySelector('[data-vazio]');

  document.getElementById('busca').addEventListener('input', (e) => {
    const palavras = e.target.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/).filter(Boolean);
    itens.forEach((i) => { i.hidden = !palavras.every((p) => i.dataset.busca.includes(p)); });
    secoes.forEach((s) => { s.hidden = !s.querySelector('.item:not([hidden])'); });
    vazio.hidden = secoes.some((s) => !s.hidden);
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-adicionar]');
    if (!b) return;
    mx.adicionar({ slug: b.dataset.adicionar, qtd: 1, extras: [], obs: '', escolha: '' });
    mx.avisar(`${b.closest('.item').querySelector('.item__nome').textContent} está na sacola`);
  });

  // Marca no trilho a categoria que está na tela.
  const links = new Map([...document.querySelectorAll('.trilho a')].map((a) => [a.hash.slice(1), a]));
  const trilho = document.querySelector('.trilho');
  const olho = new IntersectionObserver((vistos) => vistos.forEach((v) => {
    if (!v.isIntersecting) return;
    links.forEach((a) => a.removeAttribute('aria-current'));
    const a = links.get(v.target.id);
    a.setAttribute('aria-current', 'true');
    trilho.scrollTo({ left: a.offsetLeft - trilho.clientWidth / 2 + a.clientWidth / 2 });
  }), { rootMargin: '-25% 0px -70%' });
  secoes.forEach((s) => olho.observe(s));
})();
