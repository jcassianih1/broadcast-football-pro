import { esc, safeUrl } from '/overlays/index.js';
import { compressImageToWebP } from '/js/core/image-compressor.js';

export function render(container, data, layout, ctx) {
  const visible = ctx.inScene ? true : data.visible !== false;
  const items = Array.isArray(data.items) ? data.items : [];

  if (!visible || !items.length) {
    container.dataset.sponsorRenderKey = '';
    container.innerHTML = '';
    return;
  }

  const intervalMs = Math.max(3, Number(data.intervalSec || 15)) * 1000;
  const idx = data.autoRotate !== false && items.length > 1
    ? Math.floor(Date.now() / intervalMs) % items.length
    : Math.min(Math.max(0, Number(data.manualIdx || 0)), items.length - 1);

  const sp = items[idx];
  const imgUrl = safeUrl(sp?.img);
  const renderKey = `${idx}|${sp?.name || ''}|${sp?.tier || ''}|${imgUrl}`;

  if (container.dataset.sponsorRenderKey === renderKey) return;
  container.dataset.sponsorRenderKey = renderKey;

  const isBanner = sp.tier === 'banner';
  container.innerHTML = `
    <div class="sponsor-card" style="${isBanner ? 'min-width:520px; justify-content:center;' : ''}">
      ${imgUrl ? `<img src="${imgUrl}" alt="${esc(sp.name || 'Patrocinador')}" />` : ''}
      ${(!imgUrl || isBanner) && sp.name ? `
        <div>
          <div style="font-size:11px; letter-spacing:1.2px; color:var(--el-accent,#00ff87); font-weight:700; text-transform:uppercase;">Patrocinador Oficial</div>
          <div style="font-family:'Oswald',sans-serif; font-size:24px; font-weight:700;">${esc(sp.name)}</div>
        </div>
      ` : ''}
    </div>
  `;
}

export function mountControls(container, data, { patchData, toast }) {
  const items = Array.isArray(data.items) ? data.items : [];

  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🤝 Gestión de Patrocinadores</h2>
      <button class="btn ${data.visible !== false ? 'btn-primary' : 'btn-ghost'} btn-sm" id="spVisBtn">
        ${data.visible !== false ? '👁️ Visible' : '🙈 Oculto'}
      </button>
    </div>

    <div class="form-grid" style="margin-bottom:12px;">
      <div class="field-group">
        <label>Nombre de la Marca</label>
        <input type="text" id="spNameInp" placeholder="Ej: Deportes Caribe" />
      </div>
      <div class="field-group">
        <label>Formato</label>
        <select id="spTierSel">
          <option value="corner">Logo Esquina</option>
          <option value="banner">Banner con Texto</option>
        </select>
      </div>
      <div class="field-group">
        <label>Subir Logo (PNG/JPG/WebP)</label>
        <input type="file" id="spFileInp" accept="image/*" style="font-size:12px; padding-top:7px;" />
      </div>
      <div class="field-group" style="justify-content:flex-end;">
        <button class="btn btn-primary" id="spAddBtn">+ Agregar Marca</button>
      </div>
    </div>

    <div class="form-grid" style="margin-bottom:14px; background:var(--bg-card); padding:10px; border-radius:10px;">
      <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:700; cursor:pointer;">
        <input type="checkbox" id="spAutoChk" ${data.autoRotate !== false ? 'checked' : ''} style="width:17px; height:17px; accent-color:var(--accent);" />
        <span>Rotación Automática</span>
      </label>
      <div class="field-group">
        <label>Segundos por Patrocinador</label>
        <select id="spSecSel">
          ${[5, 10, 15, 20, 30].map((s) => `<option value="${s}" ${Number(data.intervalSec || 15) === s ? 'selected' : ''}>${s} segundos</option>`).join('')}
        </select>
      </div>
    </div>

    <div id="spListWrap" style="display:flex; flex-direction:column; gap:8px;">
      ${items.length ? items.map((sp, i) => `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; background:var(--bg-card); border:1px solid var(--border-subtle); padding:8px 12px; border-radius:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            ${safeUrl(sp.img) ? `<img src="${safeUrl(sp.img)}" style="width:42px; height:42px; object-fit:contain; background:#060913; border-radius:8px; padding:3px;" alt="" />` : ''}
            <div>
              <div style="font-weight:700; font-size:13px;">${esc(sp.name || `Marca #${i + 1}`)}</div>
              <div style="font-size:11px; color:var(--text-muted);">${sp.tier === 'banner' ? 'Banner con Texto' : 'Logo Esquina'}</div>
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-cyan btn-sm" data-sp-show="${i}">Fijar</button>
            <button class="btn btn-danger btn-sm" data-sp-del="${i}">🗑️</button>
          </div>
        </div>
      `).join('') : '<p class="panel-sub">No hay patrocinadores cargados todavía.</p>'}
    </div>
  `;

  container.querySelector('#spVisBtn').onclick = () => patchData({ visible: data.visible === false });

  container.querySelector('#spAutoChk').onchange = (e) => {
    patchData({ autoRotate: e.target.checked });
  };

  container.querySelector('#spSecSel').onchange = (e) => {
    patchData({ intervalSec: Number(e.target.value) });
  };

  container.querySelector('#spAddBtn').onclick = async () => {
    const name = container.querySelector('#spNameInp').value.trim();
    const tier = container.querySelector('#spTierSel').value;
    const file = container.querySelector('#spFileInp').files[0];

    if (!name && !file) return toast('⚠️ Escribe el nombre o sube el logo del patrocinador');

    let img = '';
    if (file) {
      try {
        const res = await compressImageToWebP(file, { maxW: 260, maxH: 130, maxBytes: 25000 });
        img = res.dataUrl;
      } catch (err) {
        return alert(err.message);
      }
    }

    const next = [...items, { name: name || 'Patrocinador', img, tier }];
    patchData({ items: next, visible: true });
    toast('✅ Patrocinador agregado');
  };

  container.querySelectorAll('[data-sp-show]').forEach((btn) => {
    btn.onclick = () => {
      patchData({ autoRotate: false, manualIdx: Number(btn.dataset.spShow), visible: true });
      toast('📌 Patrocinador fijado en pantalla');
    };
  });

  container.querySelectorAll('[data-sp-del]').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.spDel);
      patchData({ items: items.filter((_, i) => i !== idx), manualIdx: 0 });
      toast('🗑️ Patrocinador eliminado');
    };
  });
}
