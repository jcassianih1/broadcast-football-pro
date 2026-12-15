import { esc, safeUrl } from '/overlays/index.js';

function computeClockDisplay(data) {
  const base = Number(data.clockBaseSeconds || 0);
  const elapsed = data.running && data.clockStartedAt
    ? base + Math.max(0, Math.floor((Date.now() - data.clockStartedAt) / 1000))
    : base;

  const period = data.period || '1T';
  let mainSec = elapsed;
  let extraSec = 0;

  if (period === '1T' && elapsed > 2700) {
    mainSec = 2700;
    extraSec = elapsed - 2700;
  } else if (period === '2T' && elapsed > 5400) {
    mainSec = 5400;
    extraSec = elapsed - 5400;
  }

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return { mainText: fmt(mainSec), extraText: extraSec > 0 ? `+${fmt(extraSec)}` : '', elapsed };
}

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : data.visible !== false;
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const { mainText, extraText } = computeClockDisplay(data);
  const homeLogo = safeUrl(data.homeLogo);
  const awayLogo = safeUrl(data.awayLogo);
  const brandLogo = safeUrl(data.brandLogo, '/logos/el-lente-del-futbol.png');

  const homeReds = '<span class="sb-red-pip"></span>'.repeat(Math.min(5, Number(data.homeRed || 0)));
  const awayReds = '<span class="sb-red-pip"></span>'.repeat(Math.min(5, Number(data.awayRed || 0)));

  container.innerHTML = `
    <div class="sb-wrap">
      <div class="sb-main-row">
        <div class="sb-wing sb-wing-left" style="background:${esc(data.homeC1 || '#1d4ed8')}; color:${esc(data.homeC2 || '#ffffff')};">
          <div class="sb-red-cards">${homeReds}</div>
          <span>${esc(data.homeCode || 'LOCAL')}</span>
          ${homeLogo ? `<img class="sb-club-logo" src="${homeLogo}" alt="" />` : ''}
        </div>
        <div class="sb-score-box">${Number(data.homeScore || 0)}</div>
        <div class="sb-center-lens">
          <img src="${brandLogo}" alt="Lente" />
        </div>
        <div class="sb-score-box">${Number(data.awayScore || 0)}</div>
        <div class="sb-wing sb-wing-right" style="background:${esc(data.awayC1 || '#dc2626')}; color:${esc(data.awayC2 || '#ffffff')};">
          <div class="sb-red-cards">${awayReds}</div>
          ${awayLogo ? `<img class="sb-club-logo" src="${awayLogo}" alt="" />` : ''}
          <span>${esc(data.awayCode || 'VISITA')}</span>
        </div>
      </div>
      <div class="sb-clock-bar">
        <span class="sb-period">${esc(data.period || '1T')}</span>
        <span>${mainText}</span>
        ${extraText ? `<span class="sb-extra-live">${extraText}</span>` : ''}
        ${Number(data.addedMinutes) > 0 ? `<span class="sb-added-tag">+${Number(data.addedMinutes)}</span>` : ''}
        ${data.aggEnabled ? `<span class="sb-agg-tag">GLOBAL ${Number(data.aggHome || 0)}-${Number(data.aggAway || 0)}</span>` : ''}
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  const { elapsed } = computeClockDisplay(data);
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">⚽ Control Marcador y Reloj</h2>
      <button class="btn ${data.visible !== false ? 'btn-primary' : 'btn-ghost'} btn-sm" id="sbToggleVis">
        ${data.visible !== false ? '👁️ Visible' : '🙈 Oculto'}
      </button>
    </div>

    <div class="ctrl-row" style="margin-bottom:14px;">
      <div class="team-subcard" style="text-align:center;">
        <strong>${esc(data.homeCode || 'LOCAL')}</strong>
        <div class="big-num">${Number(data.homeScore || 0)}</div>
        <div class="ctrl-row">
          <button class="btn btn-primary" id="sbHomePlus">+1 GOL</button>
          <button class="btn btn-ghost" id="sbHomeMinus">-1</button>
        </div>
        <div class="ctrl-row" style="margin-top:8px;">
          <button class="btn btn-danger btn-sm" id="sbHomeRedPlus">+🟥 (${Number(data.homeRed || 0)})</button>
          <button class="btn btn-ghost btn-sm" id="sbHomeRedReset">0 🟥</button>
        </div>
      </div>

      <div class="team-subcard" style="text-align:center;">
        <strong>${esc(data.awayCode || 'VISITA')}</strong>
        <div class="big-num">${Number(data.awayScore || 0)}</div>
        <div class="ctrl-row">
          <button class="btn btn-primary" id="sbAwayPlus">+1 GOL</button>
          <button class="btn btn-ghost" id="sbAwayMinus">-1</button>
        </div>
        <div class="ctrl-row" style="margin-top:8px;">
          <button class="btn btn-danger btn-sm" id="sbAwayRedPlus">+🟥 (${Number(data.awayRed || 0)})</button>
          <button class="btn btn-ghost btn-sm" id="sbAwayRedReset">0 🟥</button>
        </div>
      </div>
    </div>

    <div class="ctrl-row-3" style="margin-bottom:12px;">
      <button class="btn ${data.running ? 'btn-danger' : 'btn-primary'}" id="sbClockToggle">
        ${data.running ? '⏸️ Pausar' : '▶️ Iniciar Reloj'}
      </button>
      <select id="sbPeriodSel">
        ${['1T', 'ET', '2T', 'TE1', 'TE2', 'PEN', 'FIN'].map((p) => `<option value="${p}" ${data.period === p ? 'selected' : ''}>${p}</option>`).join('')}
      </select>
      <button class="btn btn-ghost" id="sbClockReset">↺ 00:00</button>
    </div>

    <div class="form-grid">
      <div class="field-group">
        <label>Minutos Añadidos (+)</label>
        <input type="text" id="sbAddedInp" value="${Number(data.addedMinutes || 0)}" />
      </div>
      <div class="field-group">
        <label>Ajustar Minuto Actual</label>
        <input type="text" id="sbSetMinInp" value="${Math.floor(elapsed / 60)}" />
      </div>
      <div class="field-group" style="justify-content:flex-end;">
        <button class="btn btn-cyan" id="sbApplyTimeBtn">Aplicar Tiempo</button>
      </div>
    </div>
  `;

  container.querySelector('#sbToggleVis').onclick = () => patchData({ visible: data.visible === false });
  container.querySelector('#sbHomePlus').onclick = () => patchData({ homeScore: Math.min(99, Number(data.homeScore || 0) + 1) });
  container.querySelector('#sbHomeMinus').onclick = () => patchData({ homeScore: Math.max(0, Number(data.homeScore || 0) - 1) });
  container.querySelector('#sbAwayPlus').onclick = () => patchData({ awayScore: Math.min(99, Number(data.awayScore || 0) + 1) });
  container.querySelector('#sbAwayMinus').onclick = () => patchData({ awayScore: Math.max(0, Number(data.awayScore || 0) - 1) });

  container.querySelector('#sbHomeRedPlus').onclick = () => patchData({ homeRed: Math.min(5, Number(data.homeRed || 0) + 1) });
  container.querySelector('#sbHomeRedReset').onclick = () => patchData({ homeRed: 0 });
  container.querySelector('#sbAwayRedPlus').onclick = () => patchData({ awayRed: Math.min(5, Number(data.awayRed || 0) + 1) });
  container.querySelector('#sbAwayRedReset').onclick = () => patchData({ awayRed: 0 });

  container.querySelector('#sbClockToggle').onclick = () => {
    if (data.running) {
      patchData({ running: false, clockBaseSeconds: elapsed, clockStartedAt: null });
    } else {
      patchData({ running: true, clockBaseSeconds: elapsed, clockStartedAt: Date.now() });
    }
  };

  container.querySelector('#sbPeriodSel').onchange = (e) => {
    const p = e.target.value;
    const baseSec = p === '2T' && elapsed < 2700 ? 2700 : elapsed;
    patchData({ period: p, clockBaseSeconds: baseSec, clockStartedAt: data.running ? Date.now() : null });
  };

  container.querySelector('#sbClockReset').onclick = () => {
    if (confirm('¿Reiniciar cronómetro a 00:00?')) {
      patchData({ running: false, clockBaseSeconds: 0, clockStartedAt: null });
    }
  };

  container.querySelector('#sbApplyTimeBtn').onclick = () => {
    const mins = Math.max(0, parseInt(container.querySelector('#sbSetMinInp').value, 10) || 0);
    const add = Math.max(0, parseInt(container.querySelector('#sbAddedInp').value, 10) || 0);
    patchData({
      addedMinutes: add,
      clockBaseSeconds: mins * 60,
      clockStartedAt: data.running ? Date.now() : null
    });
    toast('⏱️ Tiempo actualizado');
  };
}
