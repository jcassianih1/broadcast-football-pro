import { esc, safeUrl } from '/overlays/index.js';

function renderDots(arr = []) {
  const items = [];
  for (let i = 0; i < Math.max(5, arr.length); i++) {
    const v = arr[i];
    if (v === 'goal') items.push('<span class="pen-dot goal">✔</span>');
    else if (v === 'miss') items.push('<span class="pen-dot miss">✘</span>');
    else items.push('<span class="pen-dot"></span>');
  }
  return items.join('');
}

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : Boolean(data.visible);
  if (!visible) {
    container.innerHTML = '';
    return;
  }

  const hArr = Array.isArray(data.homePen) ? data.homePen : [];
  const aArr = Array.isArray(data.awayPen) ? data.awayPen : [];
  const hGoals = hArr.filter((x) => x === 'goal').length;
  const aGoals = aArr.filter((x) => x === 'goal').length;

  container.innerHTML = `
    <div class="pen-box">
      <div class="pen-team">
        ${safeUrl(data.homeLogo) ? `<img src="${safeUrl(data.homeLogo)}" alt="" />` : ''}
        <span class="pen-code">${esc(data.homeCode || 'LOCAL')}</span>
        <div class="pen-dots">${renderDots(hArr)}</div>
      </div>
      <div class="pen-total">${hGoals} - ${aGoals}</div>
      <div class="pen-team">
        <div class="pen-dots">${renderDots(aArr)}</div>
        <span class="pen-code">${esc(data.awayCode || 'VISITA')}</span>
        ${safeUrl(data.awayLogo) ? `<img src="${safeUrl(data.awayLogo)}" alt="" />` : ''}
      </div>
    </div>
  `;
}

export function mountControls(container, data, { patchData }) {
  const hArr = Array.isArray(data.homePen) ? data.homePen : [];
  const aArr = Array.isArray(data.awayPen) ? data.awayPen : [];

  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🥅 Tanda de Penales</h2>
      <button class="btn ${data.visible ? 'btn-primary' : 'btn-ghost'} btn-sm" id="penVis">
        ${data.visible ? '👁️ Mostrar Tanda' : '🙈 Ocultar Tanda'}
      </button>
    </div>
    <div class="ctrl-row" style="margin-bottom:12px;">
      <div class="team-subcard">
        <strong>${esc(data.homeCode || 'LOCAL')} (${hArr.filter((x) => x === 'goal').length})</strong>
        <div class="ctrl-row" style="margin-top:8px;">
          <button class="btn btn-primary btn-sm" id="hPenGoal">✔ Gol</button>
          <button class="btn btn-danger btn-sm" id="hPenMiss">✘ Falló</button>
        </div>
        <button class="btn btn-ghost btn-sm" style="width:100%; margin-top:6px;" id="hPenUndo">↩ Deshacer último</button>
      </div>
      <div class="team-subcard">
        <strong>${esc(data.awayCode || 'VISITA')} (${aArr.filter((x) => x === 'goal').length})</strong>
        <div class="ctrl-row" style="margin-top:8px;">
          <button class="btn btn-primary btn-sm" id="aPenGoal">✔ Gol</button>
          <button class="btn btn-danger btn-sm" id="aPenMiss">✘ Falló</button>
        </div>
        <button class="btn btn-ghost btn-sm" style="width:100%; margin-top:6px;" id="aPenUndo">↩ Deshacer último</button>
      </div>
    </div>
    <button class="btn btn-danger btn-sm" style="width:100%;" id="penResetAll">↺ Reiniciar Serie de Penales</button>
  `;

  container.querySelector('#penVis').onclick = () => patchData({ visible: !data.visible });
  container.querySelector('#hPenGoal').onclick = () => patchData({ homePen: [...hArr, 'goal'], visible: true });
  container.querySelector('#hPenMiss').onclick = () => patchData({ homePen: [...hArr, 'miss'], visible: true });
  container.querySelector('#hPenUndo').onclick = () => patchData({ homePen: hArr.slice(0, -1) });
  container.querySelector('#aPenGoal').onclick = () => patchData({ awayPen: [...aArr, 'goal'], visible: true });
  container.querySelector('#aPenMiss').onclick = () => patchData({ awayPen: [...aArr, 'miss'], visible: true });
  container.querySelector('#aPenUndo').onclick = () => patchData({ awayPen: aArr.slice(0, -1) });
  container.querySelector('#penResetAll').onclick = () => {
    if (confirm('¿Reiniciar toda la serie de penales?')) patchData({ homePen: [], awayPen: [] });
  };
}
