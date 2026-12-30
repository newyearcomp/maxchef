(() => {
  const form = document.querySelector('[data-produto]');
  const saida = form.querySelector('[data-qtd]');
  const total = form.querySelector('[data-total]');
  let qtd = 1;
  const preco = Number(form.dataset.preco);

  const extras = () => [...form.querySelectorAll('[name="extra"]:checked')];
  function atualizar() {
    saida.textContent = qtd;
    const soma = extras().reduce((s, x) => s + Number(x.dataset.preco), 0) * qtd;
    total.textContent = mx.dinheiro(preco * qtd + soma);
  }

  form.addEventListener('change', (e) => {
    // Mesmo limite do delivery oficial.
    if (e.target.name === 'extra' && extras().length > 10) {
      e.target.checked = false;
      mx.avisar('São até 10 adicionais por lanche.');
    }
    atualizar();
  });
  form.addEventListener('click', (e) => {
    const passo = e.target.closest('[data-passo]');
    if (!passo) return;
    qtd = Math.min(50, Math.max(1, qtd + Number(passo.dataset.passo)));
    atualizar();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    mx.adicionar({
      slug: form.dataset.produto, qtd, extras: extras().map((x) => x.value),
      obs: String(d.get('obs')).trim(), escolha: d.get('escolha') ?? '',
    });
    mx.avisar(`${document.querySelector('h1').textContent} está na sacola`);
  });

  atualizar();
})();
