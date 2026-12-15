import { esc } from '/overlays/index.js';

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="data-board" style="width:1120px; padding:24px 34px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:16px; border-bottom:2px solid rgba(255,255,255,0.14); padding-bottom:12px; margin-bottom:16px;">
        <div>
          <div style="font-size:13px; letter-spacing:1.6px; color:var(--el-accent,#00ff87); font-weight:700; text-transform:uppercase;">
            ${esc(data.stage || 'COMPETICIÓN OFICIAL')}
          </div>
          <div style="font-family:'Oswald',sans-serif; font-size:32px; font-weight:700; text-transform:uppercase;">
            ${esc(data.tournamentName || 'EL LENTE DEL FÚTBOL')}
          </div>
        </div>
        <img src="/logos/el-lente-del-futbol.png" style="width:58px; height:58px; object-fit:contain;" alt="" />
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:14px; font-size:19px;">
        <div style="background:rgba(255,255,255,0.04); padding:10px 14px; border-radius:10px;">
          <span style="color:#94a3b8; font-size:13px; display:block;">ESTADIO</span>
          <strong>🏟️ ${esc(data.stadium || 'Por confirmar')}</strong>
        </div>
        <div style="background:rgba(255,255,255,0.04); padding:10px 14px; border-radius:10px;">
          <span style="color:#94a3b8; font-size:13px; display:block;">CIUDAD / SEDE</span>
          <strong>📍 ${esc(data.city || 'Colombia')}</strong>
        </div>
        <div style="background:rgba(255,255,255,0.04); padding:10px 14px; border-radius:10px;">
          <span style="color:#94a3b8; font-size:13px; display:block;">TERNA ARBITRAL</span>
          <strong>🏁 ${esc(data.referee || 'Por confirmar')}</strong>
        </div>
        <div style="background:rgba(255,255,255,0.04); padding:10px 14px; border-radius:10px;">
          <span style="color:#94a3b8; font-size:13px; display:block;">TRANSMISIÓN</span>
          <strong>📡 ${esc(data.extraNote || 'En Vivo')}</strong>
        </div>
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🏟️ Información del Torneo</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="tiVisBtn">
        ${data.visible ? '👁️ Visible' : '🙈 Oculta'}
      </button>
    </div>

    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Nombre del Torneo</label>
        <input type="text" id="tiTourneyInp" value="${esc(data.tournamentName || '')}" />
      </div>
      <div class="field-group">
        <label>Fase / Jornada</label>
        <input type="text" id="tiStageInp" value="${esc(data.stage || '')}" />
      </div>
      <div class="field-group">
        <label>Estadio</label>
        <input type="text" id="tiStadiumInp" value="${esc(data.stadium || '')}" />
      </div>
      <div class="field-group">
        <label>Ciudad</label>
        <input type="text" id="tiCityInp" value="${esc(data.city || '')}" />
      </div>
      <div class="field-group">
        <label>Árbitro / Terna</label>
        <input type="text" id="tiRefInp" value="${esc(data.referee || '')}" />
      </div>
      <div class="field-group">
        <label>Nota Adicional</label>
        <input type="text" id="tiNoteInp" value="${esc(data.extraNote || '')}" />
      </div>
    </div>

    <button class="btn btn-primary" style="width:100%;" id="tiSaveBtn">💾 Guardar Ficha del Torneo</button>
  `;

  container.querySelector('#tiVisBtn').onclick = () => patchData({ visible: !data.visible });

  container.querySelector('#tiSaveBtn').onclick = () => {
    patchData({
      tournamentName: container.querySelector('#tiTourneyInp').value.trim(),
      stage: container.querySelector('#tiStageInp').value.trim(),
      stadium: container.querySelector('#tiStadiumInp').value.trim(),
      city: container.querySelector('#tiCityInp').value.trim(),
      referee: container.querySelector('#tiRefInp').value.trim(),
      extraNote: container.querySelector('#tiNoteInp').value.trim()
    });
    toast('🏟️ Información del torneo actualizada');
  };
}
