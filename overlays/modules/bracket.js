import { esc } from '/overlays/index.js';
import { AI_PROMPTS } from '/overlays/registry.js';

function renderMatchBox(m = {}, label = '') {
  return `
    <div class="bracket-match">
      ${label ? `<div style="font-size:11px; color:#94a3b8; margin-bottom:4px;">${esc(label)}</div>` : ''}
      <div class="bracket-row">
        <span>${esc(m.home || 'POR DEFINIR')}</span>
        <span style="color:var(--el-accent,#00ff87);">${esc(m.homeScore ?? '-')}</span>
      </div>
      <div class="bracket-row" style="border-top:1px solid rgba(255,255,255,0.08);">
        <span>${esc(m.away || 'POR DEFINIR')}</span>
        <span style="color:var(--el-accent,#00ff87);">${esc(m.awayScore ?? '-')}</span>
      </div>
    </div>
  `;
}

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const quarters = Array.isArray(data.quarters) ? data.quarters : [];
  const semis = Array.isArray(data.semis) ? data.semis : [];
  const finalMatch = data.final || { home: 'FINALISTA 1', homeScore: '-', away: 'FINALISTA 2', awayScore: '-' };

  container.innerHTML = `
    <div class="data-board">
      <div class="data-board-title">${esc(data.title || 'LLAVES DE ELIMINATORIA')}</div>
      <div class="bracket-grid">
        <div class="bracket-col">
          <div style="font-family:'Oswald',sans-serif; font-size:18px; color:#94a3b8; text-align:center;">CUARTOS DE FINAL</div>
          ${quarters.map((q, i) => renderMatchBox(q, q.id || `CUARTOS ${i + 1}`)).join('')}
        </div>
        <div class="bracket-col">
          <div style="font-family:'Oswald',sans-serif; font-size:18px; color:#94a3b8; text-align:center;">SEMIFINALES</div>
          ${semis.map((s, i) => renderMatchBox(s, s.id || `SEMIFINAL ${i + 1}`)).join('')}
        </div>
        <div class="bracket-col">
          <div style="font-family:'Oswald',sans-serif; font-size:20px; color:var(--el-accent,#00ff87); text-align:center;">GRAN FINAL</div>
          ${renderMatchBox(finalMatch, 'FINAL')}
        </div>
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  const quarters = Array.isArray(data.quarters) ? data.quarters : [];
  const semis = Array.isArray(data.semis) ? data.semis : [];
  const fin = data.final || { home: '', homeScore: '-', away: '', awayScore: '-' };

  const matchInputs = (group, idx, m, label) => `
    <div data-br-group="${group}" data-br-idx="${idx}" style="background:var(--bg-card); padding:8px; border-radius:8px; border:1px solid var(--border-subtle);">
      <div style="font-size:11px; color:var(--cyan); font-weight:700; margin-bottom:4px;">${esc(label)}</div>
      <div style="display:grid; grid-template-columns: 3fr 1fr; gap:6px; margin-bottom:4px;">
        <input type="text" data-f="home" value="${esc(m.home || '')}" placeholder="Local" />
        <input type="text" data-f="homeScore" value="${esc(m.homeScore ?? '-')}" placeholder="Gol" />
      </div>
      <div style="display:grid; grid-template-columns: 3fr 1fr; gap:6px;">
        <input type="text" data-f="away" value="${esc(m.away || '')}" placeholder="Visitante" />
        <input type="text" data-f="awayScore" value="${esc(m.awayScore ?? '-')}" placeholder="Gol" />
      </div>
    </div>
  `;

  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🔀 Llaves de Eliminatoria</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="brVisBtn">
        ${data.visible ? '👁️ Visible' : '🙈 Ocultas'}
      </button>
    </div>

    <div class="team-subcard" style="margin-bottom:14px; border-color:var(--border-accent);">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
        <strong style="font-size:12px; color:var(--accent); text-transform:uppercase;">🤖 Llenado Rápido con IA</strong>
        <button class="btn btn-cyan btn-sm" id="brCopyAiBtn">📋 Copiar Prompt para IA</button>
      </div>
      <textarea id="brJsonInp" rows="4" placeholder="Pega aquí el JSON de llaves devuelto por la IA..."></textarea>
      <button class="btn btn-primary btn-sm" style="width:100%; margin-top:8px;" id="brImportJsonBtn">📥 Importar Llaves desde JSON</button>
    </div>

    <div class="field-group" style="margin-bottom:12px;">
      <label>Título del Cuadro</label>
      <input type="text" id="brTitleInp" value="${esc(data.title || '')}" />
    </div>

    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
      ${quarters.map((q, i) => matchInputs('quarters', i, q, q.id || `QF${i + 1}`)).join('')}
      ${semis.map((s, i) => matchInputs('semis', i, s, s.id || `SF${i + 1}`)).join('')}
      ${matchInputs('final', 0, fin, 'GRAN FINAL')}
    </div>

    <button class="btn btn-primary" style="width:100%;" id="brSaveBtn">💾 Guardar Llaves</button>
  `;

  container.querySelector('#brVisBtn').onclick = () => patchData({ visible: !data.visible });

  container.querySelector('#brCopyAiBtn').onclick = () => {
    navigator.clipboard?.writeText(AI_PROMPTS.bracket)
      .then(() => toast('📋 Prompt de llaves copiado para tu IA'))
      .catch(() => prompt('Copia este prompt para tu IA:', AI_PROMPTS.bracket));
  };

  container.querySelector('#brImportJsonBtn').onclick = () => {
    const raw = container.querySelector('#brJsonInp').value.trim();
    if (!raw) return toast('⚠️ Pega primero el JSON de la IA');
    try {
      const cleanJson = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleanJson);
      patchData({
        title: String(parsed.title || data.title || 'FASE FINAL'),
        quarters: Array.isArray(parsed.quarters) ? parsed.quarters : quarters,
        semis: Array.isArray(parsed.semis) ? parsed.semis : semis,
        final: parsed.final || fin
      });
      toast('✅ Llaves importadas correctamente');
    } catch (err) {
      alert(`Formato JSON inválido: ${err.message}`);
    }
  };

  container.querySelector('#brSaveBtn').onclick = () => {
    const nextQuarters = [...quarters];
    const nextSemis = [...semis];
    let nextFinal = { ...fin };

    container.querySelectorAll('[data-br-group]').forEach((box) => {
      const grp = box.dataset.brGroup;
      const idx = Number(box.dataset.brIdx);
      const item = {
        id: grp === 'quarters' ? `QF${idx + 1}` : grp === 'semis' ? `SF${idx + 1}` : 'FINAL',
        home: box.querySelector('[data-f="home"]').value.trim(),
        homeScore: box.querySelector('[data-f="homeScore"]').value.trim() || '-',
        away: box.querySelector('[data-f="away"]').value.trim(),
        awayScore: box.querySelector('[data-f="awayScore"]').value.trim() || '-'
      };
      if (grp === 'quarters') nextQuarters[idx] = item;
      else if (grp === 'semis') nextSemis[idx] = item;
      else nextFinal = item;
    });

    patchData({
      title: container.querySelector('#brTitleInp').value.trim(),
      quarters: nextQuarters,
      semis: nextSemis,
      final: nextFinal
    });
    toast('✅ Llaves guardadas');
  };
}
