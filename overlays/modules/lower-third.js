import { esc } from '/overlays/index.js';

export function render(container, data) {
  if (!data.ltVisible && !data.tickerVisible) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="lt-stack">
      ${data.ltVisible ? `
        <div class="lt-banner">
          <div class="lt-title">${esc(data.ltTitle || '')}</div>
          <div class="lt-sub">${esc(data.ltSubtitle || '')}</div>
        </div>
      ` : ''}
      ${data.tickerVisible ? `
        <div class="ticker-bar">
          <div class="ticker-badge">EN VIVO</div>
          <div class="ticker-scroll-wrap">
            <div class="ticker-scroll-text">${esc(data.tickerText || '')}</div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">📰 Zócalos y Ticker Inferior</h2>
    </div>
    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group"><label>Título Zócalo</label><input type="text" id="ltTitleInp" value="${esc(data.ltTitle || '')}" /></div>
      <div class="field-group"><label>Subtítulo</label><input type="text" id="ltSubInp" value="${esc(data.ltSubtitle || '')}" /></div>
      <div class="field-group" style="grid-column:1/-1;"><label>Texto Ticker Deslizante</label><input type="text" id="ltTickInp" value="${esc(data.tickerText || '')}" /></div>
    </div>
    <div class="ctrl-row-3">
      <button class="btn btn-primary" id="ltSaveBtn">💾 Guardar Textos</button>
      <button class="btn ${data.ltVisible ? 'btn-cyan' : 'btn-ghost'}" id="ltToggleBanner">${data.ltVisible ? '👁️ Zócalo ON' : '🙈 Zócalo OFF'}</button>
      <button class="btn ${data.tickerVisible ? 'btn-cyan' : 'btn-ghost'}" id="ltToggleTicker">${data.tickerVisible ? '👁️ Ticker ON' : '🙈 Ticker OFF'}</button>
    </div>
  `;

  container.querySelector('#ltSaveBtn').onclick = () => {
    patchData({
      ltTitle: container.querySelector('#ltTitleInp').value.trim(),
      ltSubtitle: container.querySelector('#ltSubInp').value.trim(),
      tickerText: container.querySelector('#ltTickInp').value.trim()
    });
    toast('✅ Textos guardados');
  };
  container.querySelector('#ltToggleBanner').onclick = () => patchData({ ltVisible: !data.ltVisible });
  container.querySelector('#ltToggleTicker').onclick = () => patchData({ tickerVisible: !data.tickerVisible });
}
