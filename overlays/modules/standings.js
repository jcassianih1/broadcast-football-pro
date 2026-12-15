import { esc } from '/overlays/index.js';
import { AI_PROMPTS } from '/overlays/registry.js';

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const rows = Array.isArray(data.rows) ? data.rows : [];
  const qualifyTop = Number(data.qualifyTop || 2);

  container.innerHTML = `
    <div class="data-board">
      <div class="data-board-title">${esc(data.title || 'TABLA DE POSICIONES')}</div>
      <table class="standings-table">
        <thead>
          <tr>
            <th>#</th>
            <th>EQUIPO</th>
            <th>PJ</th>
            <th>PG</th>
            <th>PE</th>
            <th>PP</th>
            <th>DG</th>
            <th>PTS</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r, i) => {
            const pos = Number(r.pos || i + 1);
            return `
              <tr class="${pos <= qualifyTop ? 'qualify' : ''}">
                <td>${pos}</td>
                <td>${esc(r.team || '')}</td>
                <td>${Number(r.pj || 0)}</td>
                <td>${Number(r.pg || 0)}</td>
                <td>${Number(r.pe || 0)}</td>
                <td>${Number(r.pp || 0)}</td>
                <td>${esc(r.dg ?? '0')}</td>
                <td style="color:var(--el-accent,#00ff87); font-weight:800;">${Number(r.pts || 0)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  const rows = Array.isArray(data.rows) ? data.rows : [];

  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🏆 Tabla de Posiciones</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="stVisBtn">
        ${data.visible ? '👁️ Visible' : '🙈 Oculta'}
      </button>
    </div>

    <div class="team-subcard" style="margin-bottom:14px; border-color:var(--border-accent);">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
        <strong style="font-size:12px; color:var(--accent); text-transform:uppercase;">🤖 Llenado Rápido con IA</strong>
        <button class="btn btn-cyan btn-sm" id="stCopyAiBtn">📋 Copiar Prompt para IA</button>
      </div>
      <textarea id="stJsonInp" rows="4" placeholder="Pega aquí el JSON devuelto por la IA..."></textarea>
      <button class="btn btn-primary btn-sm" style="width:100%; margin-top:8px;" id="stImportJsonBtn">📥 Importar Tabla desde JSON</button>
    </div>

    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Título de la Tabla</label>
        <input type="text" id="stTitleInp" value="${esc(data.title || '')}" />
      </div>
      <div class="field-group">
        <label>Puestos Clasificados (Verde)</label>
        <input type="text" id="stQualInp" value="${Number(data.qualifyTop || 2)}" />
      </div>
    </div>

    <div id="stRowsEditor" style="display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
      ${rows.map((r, idx) => `
        <div data-st-row="${idx}" style="display:grid; grid-template-columns: 2fr repeat(6, 1fr) auto; gap:5px; align-items:center; background:var(--bg-card); padding:6px; border-radius:8px;">
          <input type="text" data-f="team" value="${esc(r.team || '')}" placeholder="Equipo" />
          <input type="text" data-f="pj" value="${Number(r.pj || 0)}" title="PJ" />
          <input type="text" data-f="pg" value="${Number(r.pg || 0)}" title="PG" />
          <input type="text" data-f="pe" value="${Number(r.pe || 0)}" title="PE" />
          <input type="text" data-f="pp" value="${Number(r.pp || 0)}" title="PP" />
          <input type="text" data-f="dg" value="${esc(r.dg ?? '0')}" title="DG" />
          <input type="text" data-f="pts" value="${Number(r.pts || 0)}" title="PTS" />
          <button class="btn btn-danger btn-sm" style="padding:6px 8px;" data-del-row="${idx}">✕</button>
        </div>
      `).join('')}
    </div>

    <div class="ctrl-row-3">
      <button class="btn btn-ghost" id="stAddRowBtn">+ Equipo</button>
      <button class="btn btn-cyan" id="stSortBtn">⇅ Ordenar PTS</button>
      <button class="btn btn-primary" id="stSaveBtn">💾 Guardar</button>
    </div>
  `;

  function readRowsFromDom() {
    return Array.from(container.querySelectorAll('[data-st-row]')).map((el, i) => ({
      pos: i + 1,
      team: el.querySelector('[data-f="team"]').value.trim() || `EQUIPO ${i + 1}`,
      pj: parseInt(el.querySelector('[data-f="pj"]').value, 10) || 0,
      pg: parseInt(el.querySelector('[data-f="pg"]').value, 10) || 0,
      pe: parseInt(el.querySelector('[data-f="pe"]').value, 10) || 0,
      pp: parseInt(el.querySelector('[data-f="pp"]').value, 10) || 0,
      dg: el.querySelector('[data-f="dg"]').value.trim() || '0',
      pts: parseInt(el.querySelector('[data-f="pts"]').value, 10) || 0
    }));
  }

  container.querySelector('#stVisBtn').onclick = () => patchData({ visible: !data.visible });

  container.querySelector('#stCopyAiBtn').onclick = () => {
    navigator.clipboard?.writeText(AI_PROMPTS.standings)
      .then(() => toast('📋 Prompt copiado. Pégalo en tu IA con los datos de la tabla'))
      .catch(() => prompt('Copia este prompt para tu IA:', AI_PROMPTS.standings));
  };

  container.querySelector('#stImportJsonBtn').onclick = () => {
    const raw = container.querySelector('#stJsonInp').value.trim();
    if (!raw) return toast('⚠️ Pega primero el JSON de la IA');
    try {
      const cleanJson = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleanJson);
      if (!Array.isArray(parsed.rows) || !parsed.rows.length) {
        throw new Error('El JSON debe contener un arreglo "rows" con los equipos.');
      }
      const normalizedRows = parsed.rows.map((r, i) => ({
        pos: Number(r.pos || i + 1),
        team: String(r.team || `EQUIPO ${i + 1}`),
        pj: Number(r.pj || 0),
        pg: Number(r.pg || 0),
        pe: Number(r.pe || 0),
        pp: Number(r.pp || 0),
        dg: String(r.dg ?? '0'),
        pts: Number(r.pts || 0)
      }));
      patchData({
        title: String(parsed.title || data.title || 'TABLA DE POSICIONES'),
        qualifyTop: Number(parsed.qualifyTop ?? data.qualifyTop ?? 2),
        rows: normalizedRows
      });
      toast(`✅ Tabla importada (${normalizedRows.length} equipos)`);
    } catch (err) {
      alert(`Formato JSON inválido: ${err.message}`);
    }
  };

  container.querySelector('#stAddRowBtn').onclick = () => {
    const next = [...readRowsFromDom(), { pos: rows.length + 1, team: 'NUEVO EQUIPO', pj: 0, pg: 0, pe: 0, pp: 0, dg: '0', pts: 0 }];
    patchData({ rows: next });
  };

  container.querySelector('#stSortBtn').onclick = () => {
    const sorted = readRowsFromDom()
      .sort((a, b) => (b.pts - a.pts) || (parseInt(b.dg, 10) || 0) - (parseInt(a.dg, 10) || 0))
      .map((r, i) => ({ ...r, pos: i + 1 }));
    patchData({ rows: sorted });
    toast('⇅ Tabla ordenada por puntos y DG');
  };

  container.querySelector('#stSaveBtn').onclick = () => {
    patchData({
      title: container.querySelector('#stTitleInp').value.trim(),
      qualifyTop: Math.max(0, parseInt(container.querySelector('#stQualInp').value, 10) || 0),
      rows: readRowsFromDom()
    });
    toast('✅ Tabla guardada');
  };

  container.querySelectorAll('[data-del-row]').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.delRow);
      const next = readRowsFromDom().filter((_, i) => i !== idx).map((r, i) => ({ ...r, pos: i + 1 }));
      patchData({ rows: next });
    };
  });
}
