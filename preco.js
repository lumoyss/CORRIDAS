// Regras de preço das corridas particulares (Lucas, 07/11/2026).
// Funções puras: funcionam no navegador e no Node (para teste).
(function (root) {
  const CONFIG = {
    whatsapp: "5512988218823",
    pixCpf: "435.605.708-24",
    base: "Jardim Morumbi, Taubaté",
    urbana: {
      minimo: 12,          // R$ até 3 km
      kmMinimo: 3,
      porHora: 75,         // R$/h
      porKm: 1,            // R$/km
      noite: 0.05,         // 20h–00h
      madrugada: 0.15,     // 00h–08h
    },
    viagem: {
      porHora: 70,         // R$/h, com ida e volta do motorista
      porKm: 0.65,         // R$/km, com ida e volta do motorista
      mesmoDia: 0.20,      // passageiro volta junto no mesmo dia: +20%
      // acréscimo pela hora de início
      faixas: [[0, 2, 0.05], [2, 8, 0.15], [8, 10, 0.05]],
    },
    rural: 0.10,           // +10% fora da área urbana
    // Área urbana de Taubaté: média dos prints de Waze, Maps e Uber, reduzida 5% em área.
    areaUrbana: [[-22.9863,-45.55613],[-22.9941,-45.53078],[-23.01261,-45.51324],[-23.03991,-45.50934],[-23.06135,-45.52104],[-23.07597,-45.53858],[-23.07694,-45.56587],[-23.08182,-45.59901],[-23.06135,-45.61266],[-23.03503,-45.60681],[-23.01261,-45.59706],[-22.99702,-45.58147]],
    // Raio máximo (km do centro) para pedido pela página; mais longe vira "viagem" (fase seguinte).
    raioMaxKm: 15,
    centro: [-23.0265, -45.5553],
  };

  function dentro(pt, poly) {
    const [y, x] = pt; let ok = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [yi, xi] = poly[i], [yj, xj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
    }
    return ok;
  }

  function kmEntre(a, b) {
    const R = 6371, r = Math.PI / 180;
    const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // hora = hora de início (0–23)
  function acrescimoHorario(hora, u) {
    if (hora >= 20) return u.noite;
    if (hora < 8) return u.madrugada;
    return 0;
  }

  // km e minutos só da corrida (sem a volta do motorista).
  function precoUrbano({ km, minutos, hora, origem, destino }, cfg = CONFIG) {
    const u = cfg.urbana;
    const rural = !dentro(origem, cfg.areaUrbana) || !dentro(destino, cfg.areaUrbana);
    let base = km <= u.kmMinimo ? u.minimo : Math.max(u.minimo, (minutos / 60) * u.porHora + km * u.porKm);
    const pctHora = acrescimoHorario(hora, u);
    const pctRural = rural ? cfg.rural : 0;
    let total = base * (1 + pctHora) * (1 + pctRural);
    total = Math.ceil(total / 2 - 1e-9) * 2; // próximo número par, para cima
    return { total, base, pctHora, pctRural, rural };
  }

  // km e minutos de UM trecho (origem -> destino). O motorista volta, então dobra.
  function precoViagem({ km, minutos, hora, mesmoDia = false, rural = false }, cfg = CONFIG) {
    const v = cfg.viagem;
    const base = (2 * minutos / 60) * v.porHora + 2 * km * v.porKm;
    const f = v.faixas.find(([a, b]) => hora >= a && hora < b);
    const pctHora = f ? f[2] : 0;
    const pctRural = rural ? cfg.rural : 0;
    const pctVolta = mesmoDia ? v.mesmoDia : 0;
    let total = base * (1 + pctHora) * (1 + pctRural) * (1 + pctVolta);
    total = Math.ceil(total / 5 - 1e-9) * 5; // próximo múltiplo de 5, para cima
    return { total, base, pctHora, pctRural, pctVolta, rural };
  }

  function longeDemais(pt, cfg = CONFIG) { return kmEntre(cfg.centro, pt) > cfg.raioMaxKm; }

  const api = { CONFIG, dentro, kmEntre, precoUrbano, precoViagem, longeDemais, acrescimoHorario };
  if (typeof module !== "undefined") module.exports = api; else root.Preco = api;
})(this);
