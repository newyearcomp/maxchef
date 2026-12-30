// Mapa com a loja e, se a pessoa permitir, a posição dela ao vivo e a distância.
(() => {
  const LOJA = [-22.9607968, -47.0652324];
  const caixa = document.querySelector('[data-mapa]');
  const botao = document.querySelector('[data-localizar]');
  const texto = document.querySelector('[data-distancia]');
  if (!caixa) return;

  let mapa = null;
  if (window.L) {
    mapa = L.map(caixa, { scrollWheelZoom: false }).setView(LOJA, 16);
    mapa.on('focus', () => mapa.scrollWheelZoom.enable());
    mapa.on('blur', () => mapa.scrollWheelZoom.disable());
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa);
    L.marker(LOJA, { alt: 'Max Chef', icon: L.divIcon({ className: 'pino pino--loja', iconSize: [44, 54], iconAnchor: [22, 54], popupAnchor: [0, -50] }) })
      .addTo(mapa).bindPopup('<strong>Max Chef</strong><br>Av. Francisco Alfredo Júnior, 497');
  } else {
    caixa.textContent = 'O mapa não carregou. Use os links do Google Maps ou do Waze.';
  }

  function distancia([a, b], [c, d]) {
    const r = Math.PI / 180;
    const h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  }
  const legivel = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`);

  let eu; let linha; let vigia = null;
  function posicao({ coords }) {
    const ponto = [coords.latitude, coords.longitude];
    const erro = coords.accuracy > 200 ? ` Seu aparelho informou a posição com margem de ${legivel(coords.accuracy)}.` : '';
    texto.textContent = `Você está a ${legivel(distancia(ponto, LOJA))} da Max Chef, em linha reta.${erro}`;
    botao.disabled = false;
    botao.textContent = 'Parar de acompanhar';
    if (!mapa) return;
    if (!eu) {
      eu = L.marker(ponto, { alt: 'Você', icon: L.divIcon({ className: 'pino pino--eu', iconSize: [22, 22] }) }).addTo(mapa).bindPopup('Você está aqui');
      linha = L.polyline([ponto, LOJA], { className: 'trajeto', weight: 5, dashArray: '2 12' }).addTo(mapa);
      mapa.fitBounds(linha.getBounds(), { padding: [60, 60], maxZoom: 16 });
    } else { eu.setLatLng(ponto); linha.setLatLngs([ponto, LOJA]); }
  }
  function parar() {
    navigator.geolocation.clearWatch(vigia);
    vigia = null;
    botao.disabled = false;
    botao.textContent = 'Ver minha distância';
  }
  function falha(e) {
    parar();
    texto.textContent = e.code === 1
      ? 'A localização está bloqueada. Libere no navegador ou abra a rota no Google Maps.'
      : 'Não deu para achar sua posição. Tente de novo ou abra a rota no Google Maps.';
  }

  botao?.addEventListener('click', () => {
    if (!navigator.geolocation) { texto.textContent = 'Este navegador não informa a localização. Abra a rota no Google Maps.'; return; }
    if (vigia !== null) return parar();
    botao.disabled = true;
    texto.textContent = 'Procurando sua posição…';
    vigia = navigator.geolocation.watchPosition(posicao, falha, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  });
})();
