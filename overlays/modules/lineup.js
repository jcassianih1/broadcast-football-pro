import { esc, safeUrl } from '/overlays/index.js';

const FORMATIONS = {
  '4-3-3': [[12,50],[30,16],[28,38],[28,62],[30,84],[50,50],[54,28],[54,72],[78,18],[82,50],[78,82]],
  '4-4-2': [[12,50],[30,16],[28,38],[28,62],[30,84],[54,16],[52,38],[52,62],[54,84],[80,36],[80,64]],
  '3-5-2': [[12,50],[28,24],[26,50],[28,76],[52,12],[48,36],[54,50],[48,64],[52,88],[80,36],[80,64]]
};

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const isHome = data.activeSide !== 'away';
  const teamName = isHome ? (data.homeCode || 'LOCAL') : (data.awayCode || 'VISITA');
  const teamColor = isHome ? (data.homeC1 || '#1d4ed8') : (data.awayC1 || '#dc2626');
  const logo = safeUrl(isHome ? data.homeLogo : data.awayLogo);
  const coords = FORMATIONS[data.formation] || FORMATIONS['4-3-3'];
  const players = Array.isArray(data.players) ? data.players : [];

  const nodesHtml = coords.map(([left, top], idx) => {
    const raw = players[idx] || `${idx + 1}. Jugador`;
    const num = raw.match(/^\d+/)?.[0] || String(idx + 1);
    const label = raw.replace(/^\d+[\.\-\s]*/, '');
    return `
      <div class="pitch-player" style="left:${left}%; top:${top}%;">
        <div class="pitch-jersey" style="background:${esc(teamColor)};">${esc(num)}</div>
        <div class="pitch-name">${esc(label)}</div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="lineup-board">
      <div class="lineup-header">
        <div style="display:flex; align-items:center; gap:14px;">
          ${logo ? `<img src="${logo}" style="width:54px; height:54px; object-fit:contain;" alt="" />` : ''}
          <div>
            <div style="font-family:'Oswald',sans-serif; font-size:30px; font-weight:700;">${esc(teamName)} — ALINEACIÓN TITULAR</div>
            <div style="font-size:16px; color:#cbd5e1;">DT: ${esc(data.coach || 'Director Técnico')}</div>
          </div>
        </div>
        <div style="font-family:'Oswald',sans-serif; font-size:28px; color:var(--el-accent,#00ff87);">${esc(data.formation || '4-3-3')}</div>
      </div>
      <div class="lineup-pitch">${nodesHtml}</div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  const players = Array.isArray(data.players) ? data.players : [];
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">📋 Alineación Táctica</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="luVis">
        ${data.visible ? '👁️ Visible' : '🙈 Oculta'}
      </button>
    </div>
    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Equipo en Cancha</label>
        <select id="luSide">
          <option value="home" ${data.activeSide !== 'away' ? 'selected' : ''}>${esc(data.homeCode || 'LOCAL')}</option>
          <option value="away" ${data.activeSide === 'away' ? 'selected' : ''}>${esc(data.awayCode || 'VISITA')}</option>
        </select>
      </div>
      <div class="field-group">
        <label>Formación</label>
        <select id="luForm">
          ${Object.keys(FORMATIONS).map((f) => `<option value="${f}" ${data.formation === f ? 'selected' : ''}>${f}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label>Director Técnico</label>
        <input type="text" id="luCoach" value="${esc(data.coach || '')}" />
      </div>
    </div>
    <div class="field-group" style="margin-bottom:12px;">
      <label>11 Titulares (uno por línea, ej: 10. James Rodríguez)</label>
      <textarea id="luPlayers" rows="11">${esc(players.join('\n'))}</textarea>
    </div>
    <button class="btn btn-primary" style="width:100%;" id="luSaveBtn">💾 Guardar Alineación</button>
  `;

  container.querySelector('#luVis').onclick = () => patchData({ visible: !data.visible });
  container.querySelector('#luSaveBtn').onclick = () => {
    const lines = container.querySelector('#luPlayers').value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 11);
    patchData({
      activeSide: container.querySelector('#luSide').value,
      formation: container.querySelector('#luForm').value,
      coach: container.querySelector('#luCoach').value.trim(),
      players: lines
    });
    toast('✅ Alineación actualizada');
  };
}
