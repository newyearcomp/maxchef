// Página inicial. As cenas são animadas por CSS (view-timeline). Aqui ficam só
// o plano B para navegadores sem esse recurso e o acerto de rolagem ao navegar por teclado.
(() => {
  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  const cenas = [...document.querySelectorAll('[data-cena]')];
  const nativo = window.CSS?.supports?.('animation-timeline: view()');

  if (!nativo && cenas.length && 'IntersectionObserver' in window) {
    const raiz = document.documentElement;
    const visiveis = new Set();
    let pedido = 0;
    const pinta = () => {
      pedido = 0;
      for (const cena of visiveis) {
        const r = cena.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight || 1)));
        cena.style.setProperty('--p', (p * 100).toFixed(2));
      }
    };
    const agenda = () => { if (visiveis.size && !parado.matches) pedido ||= requestAnimationFrame(pinta); };
    const olho = new IntersectionObserver((entradas) => {
      for (const e of entradas) visiveis[e.isIntersecting ? 'add' : 'delete'](e.target);
      agenda();
    }, { rootMargin: '20%' });
    raiz.classList.add('com-cena');
    cenas.forEach((c) => olho.observe(c));
    addEventListener('scroll', agenda, { passive: true });
    addEventListener('resize', agenda);
  }

  // Tab até um link do painel que ainda está coberto: leva a cena ao ponto em que ele aparece.
  const virada = document.querySelector('.virada');
  virada?.addEventListener('focusin', (e) => {
    if (parado.matches || !e.target.matches(':focus-visible')) return;
    const r = virada.getBoundingClientRect(), curso = r.height - innerHeight;
    if (curso < 80) return;
    const noite = Boolean(e.target.closest('.noite')), p = -r.top / curso;
    if (noite ? p < 0.6 : p > 0.28 || p < 0) scrollTo({ top: scrollY + r.top + curso * (noite ? 0.75 : 0.1), behavior: 'instant' });
  });
})();
