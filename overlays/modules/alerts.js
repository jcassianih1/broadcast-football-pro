import { esc, safeUrl } from '/overlays/index.js';

export function render(container, data) {
  const alert = data.activeAlert;
  if (!alert || !alert.ts || Date.now() - Number(alert.ts) > 6500) {
    container.innerHTML = '';
    return;
  }

  const isHome = alert.side !== 'away';
  const teamName = isHome ? (data.homeCode || 'LOCAL') : (data.awayCode || 'VISITA');
  const logo = safeUrl(isHome ? data.homeLogo : data.awayLogo);
  const colors = { GOL: '#00ff87', AMARILLA: '#facc15', ROJA: '#ef4444', CAMBIO: '#38bdf8' };
  const color = colors[alert.kind] || '#00ff87';

  const detail = alert.kind === 'CAMBIO'
    ? `Sale: ${esc(alert.playerOut || '---')} · Min ${esc(alert.minute || '')}'`
    : `${esc(teamName)} · Min ${esc(alert.minute || '')}'`;

  container.innerHTML = `
    <div class="alert-card" style="--alert-color:${color};">
      ${logo ? `<img src="${logo}" alt="" />` : ''}
      <div>
        <div class="alert-tag">${esc(alert.kind)} — ${esc(teamName)}</div>
        <div class="alert-player">${esc(alert.player || 'Jugador')}</div>
        <div class="alert-sub">${detail}</div>
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🚨 Disparador de Alertas en Vivo</h2>
    </div>
    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Equipo</label>
        <select id="alSide">
          <option value="home">${esc(data.homeCode || 'LOCAL')}</option>
          <option value="away">${esc(data.awayCode || 'VISITA')}</option>
        </select>
      </div>
      <div class="field-group">
        <label>Jugador (o Entra)</label>
        <input type="text" id="alPlayer" placeholder="Ej: #10 Juan Pérez" />
      </div>
      <div class="field-group">
        <label>Sale (solo Cambios)</label>
        <input type="text" id="alPlayerOut" placeholder="Ej: #8 Carlos Ruiz" />
      </div>
      <div class="field-group">
        <label>Minuto</label>
        <input type="text" id="alMinute" placeholder="45+1" />
      </div>
    </div>
    <div class="ctrl-row">
      <button class="btn btn-primary" data-fire="GOL">⚽ ALERTA GOL</button>
      <button class="btn btn-cyan" data-fire="CAMBIO">🔄 CAMBIO</button>
      <button class="btn btn-ghost" style="border-color:#facc15; color:#facc15;" data-fire="AMARILLA">🟨 AMARILLA</button>
      <button class="btn btn-danger" data-fire="ROJA">🟥 ROJA</button>
    </div>
  `;

  container.querySelectorAll('[data-fire]').forEach((btn) => {
    btn.onclick = () => {
      patchData({
        activeAlert: {
          ts: Date.now(),
          kind: btn.dataset.fire,
          side: container.querySelector('#alSide').value,
          player: container.querySelector('#alPlayer').value.trim() || 'Jugador',
          playerOut: container.querySelector('#alPlayerOut').value.trim(),
          minute: container.querySelector('#alMinute').value.trim() || '45'
        }
      });
      toast(`🚨 Alerta ${btn.dataset.fire} enviada (6.5s)`);
    };
  });
}
