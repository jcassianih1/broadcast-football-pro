import { esc, safeUrl } from '/overlays/index.js';

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="h2h-card">
      <div class="h2h-tourney">${esc(data.tournament || 'TORNEO OFICIAL')}</div>
      <div class="h2h-teams-row">
        <div class="h2h-side">
          ${safeUrl(data.homeLogo) ? `<img src="${safeUrl(data.homeLogo)}" alt="" />` : ''}
          <div class="h2h-side-name">${esc(data.homeCode || 'LOCAL')}</div>
        </div>
        <div class="h2h-vs">VS</div>
        <div class="h2h-side">
          ${safeUrl(data.awayLogo) ? `<img src="${safeUrl(data.awayLogo)}" alt="" />` : ''}
          <div class="h2h-side-name">${esc(data.awayCode || 'VISITA')}</div>
        </div>
      </div>
      <div class="h2h-venue">${esc(data.venue || 'Estadio Principal')}</div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🆚 Previa Cara a Cara (H2H)</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="h2hVis">
        ${data.visible ? '👁️ Visible' : '🙈 Oculta'}
      </button>
    </div>
    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group"><label>Torneo / Jornada</label><input type="text" id="h2hTourney" value="${esc(data.tournament || '')}" /></div>
      <div class="field-group"><label>Estadio y Hora</label><input type="text" id="h2hVenue" value="${esc(data.venue || '')}" /></div>
    </div>
    <button class="btn btn-primary" style="width:100%;" id="h2hSave">💾 Guardar Previa</button>
  `;
  container.querySelector('#h2hVis').onclick = () => patchData({ visible: !data.visible });
  container.querySelector('#h2hSave').onclick = () => {
    patchData({
      tournament: container.querySelector('#h2hTourney').value.trim(),
      venue: container.querySelector('#h2hVenue').value.trim()
    });
    toast('✅ Previa actualizada');
  };
}
