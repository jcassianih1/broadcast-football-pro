import { esc, safeUrl } from '/overlays/index.js';

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const logo = safeUrl(data.teamLogo);
  container.innerHTML = `
    <div class="person-card">
      ${logo ? `<img src="${logo}" alt="" />` : ''}
      <div>
        <div class="person-badge">🎙️ ${esc(data.role || 'ENTREVISTA EN VIVO')}</div>
        <div class="person-name">${esc(data.personName || 'ENTREVISTADO')}</div>
        <div class="person-meta">
          ${data.teamName ? `<strong>${esc(data.teamName)}</strong>` : ''}
          ${data.teamName && data.topic ? ' · ' : ''}
          ${data.topic ? `<span>${esc(data.topic)}</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🎙️ Entrevistas en Cancha</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="intVisBtn">
        ${data.visible ? '👁️ Visible' : '🙈 Oculta'}
      </button>
    </div>

    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Nombre del Entrevistado</label>
        <input type="text" id="intNameInp" value="${esc(data.personName || '')}" placeholder="Ej: Profe. Alberto Gamero" />
      </div>
      <div class="field-group">
        <label>Rol / Cargo</label>
        <input type="text" id="intRoleInp" value="${esc(data.role || 'DIRECTOR TÉCNICO')}" placeholder="Ej: Director Técnico / Capitán" />
      </div>
      <div class="field-group">
        <label>Equipo / Organización</label>
        <input type="text" id="intTeamInp" value="${esc(data.teamName || '')}" />
      </div>
      <div class="field-group">
        <label>URL Escudo (Opcional)</label>
        <input type="text" id="intLogoInp" value="${esc(data.teamLogo || '')}" />
      </div>
      <div class="field-group" style="grid-column:1/-1;">
        <label>Tema / Pregunta en Pantalla</label>
        <input type="text" id="intTopicInp" value="${esc(data.topic || '')}" placeholder="Ej: Balance del primer tiempo" />
      </div>
    </div>

    <button class="btn btn-primary" style="width:100%;" id="intSaveBtn">💾 Guardar Entrevista</button>
  `;

  container.querySelector('#intVisBtn').onclick = () => patchData({ visible: !data.visible });

  container.querySelector('#intSaveBtn').onclick = () => {
    patchData({
      personName: container.querySelector('#intNameInp').value.trim(),
      role: container.querySelector('#intRoleInp').value.trim(),
      teamName: container.querySelector('#intTeamInp').value.trim(),
      teamLogo: container.querySelector('#intLogoInp').value.trim(),
      topic: container.querySelector('#intTopicInp').value.trim()
    });
    toast('🎙️ Entrevista actualizada');
  };
}
