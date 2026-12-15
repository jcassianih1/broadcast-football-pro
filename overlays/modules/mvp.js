import { esc, safeUrl } from '/overlays/index.js';

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const accent = esc(data.accentColor || layout.accent || '#00ff87');
  const logo = safeUrl(data.teamLogo);
  const num = esc(data.playerNumber || '10');

  container.innerHTML = `
    <style>
      @keyframes mvpFrameShine {
        0%, 100% { box-shadow: 0 20px 48px rgba(0,0,0,0.88), 0 0 0 1px ${accent}; }
        50%      { box-shadow: 0 20px 54px rgba(0,0,0,0.92), 0 0 26px ${accent}66; }
      }
    </style>
    <div class="person-card" style="border-left-color:${accent}; animation: mvpFrameShine 3s ease-in-out infinite;">
      <div style="width:74px; height:74px; border-radius:16px; background:${accent}; color:#03150c; display:flex; align-items:center; justify-content:center; font-family:'Oswald',sans-serif; font-size:38px; font-weight:700; flex-shrink:0;">
        #${num}
      </div>
      ${logo ? `<img src="${logo}" alt="" />` : ''}
      <div>
        <div class="person-badge" style="background:${accent};">⭐ ${esc(data.badge || 'JUGADOR DEL PARTIDO')}</div>
        <div class="person-name">${esc(data.playerName || 'JUGADOR DESTACADO')}</div>
        <div class="person-meta">
          <strong>${esc(data.teamName || '')}</strong>
          ${data.statsLine ? ` · <span style="color:${accent}; font-weight:700;">${esc(data.statsLine)}</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">⭐ Jugador del Partido (MVP)</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="mvpVisBtn">
        ${data.visible ? '👁️ Visible' : '🙈 Oculto'}
      </button>
    </div>

    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Etiqueta Superior</label>
        <input type="text" id="mvpBadgeInp" value="${esc(data.badge || 'JUGADOR DEL PARTIDO')}" />
      </div>
      <div class="field-group">
        <label>Nombre del Jugador</label>
        <input type="text" id="mvpNameInp" value="${esc(data.playerName || '')}" placeholder="Ej: Luis Díaz" />
      </div>
      <div class="field-group">
        <label>Dorsal (#)</label>
        <input type="text" id="mvpNumInp" value="${esc(data.playerNumber || '10')}" />
      </div>
      <div class="field-group">
        <label>Club / Selección</label>
        <input type="text" id="mvpTeamInp" value="${esc(data.teamName || '')}" />
      </div>
      <div class="field-group" style="grid-column:1/-1;">
        <label>Estadísticas Destacadas</label>
        <input type="text" id="mvpStatsInp" value="${esc(data.statsLine || '')}" placeholder="Ej: 2 GOLES · 1 ASISTENCIA · 94% PASES" />
      </div>
      <div class="field-group">
        <label>URL Escudo (Opcional)</label>
        <input type="text" id="mvpLogoInp" value="${esc(data.teamLogo || '')}" placeholder="https://... o /logos/..." />
      </div>
      <div class="field-group">
        <label>Color del Marco</label>
        <input type="color" id="mvpColorInp" value="${esc(data.accentColor || '#00ff87')}" />
      </div>
    </div>

    <button class="btn btn-primary" style="width:100%;" id="mvpSaveBtn">💾 Guardar Jugador MVP</button>
  `;

  container.querySelector('#mvpVisBtn').onclick = () => patchData({ visible: !data.visible });

  container.querySelector('#mvpSaveBtn').onclick = () => {
    patchData({
      badge: container.querySelector('#mvpBadgeInp').value.trim() || 'JUGADOR DEL PARTIDO',
      playerName: container.querySelector('#mvpNameInp').value.trim() || 'JUGADOR',
      playerNumber: container.querySelector('#mvpNumInp').value.trim() || '10',
      teamName: container.querySelector('#mvpTeamInp').value.trim(),
      statsLine: container.querySelector('#mvpStatsInp').value.trim(),
      teamLogo: container.querySelector('#mvpLogoInp').value.trim(),
      accentColor: container.querySelector('#mvpColorInp').value
    });
    toast('⭐ Datos de MVP guardados');
  };
}
