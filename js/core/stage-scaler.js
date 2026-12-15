export function initVirtualStage(stageEl) {
  if (!stageEl) return () => {};

  const DESIGN_W = 1920;
  const DESIGN_H = 1080;

  function applyScale() {
    const vw = window.innerWidth || document.documentElement.clientWidth || DESIGN_W;
    const vh = window.innerHeight || document.documentElement.clientHeight || DESIGN_H;
    const scale = Math.min(vw / DESIGN_W, vh / DESIGN_H);
    const offsetX = (vw - DESIGN_W * scale) / 2;
    const offsetY = (vh - DESIGN_H * scale) / 2;

    stageEl.style.width = `${DESIGN_W}px`;
    stageEl.style.height = `${DESIGN_H}px`;
    stageEl.style.transformOrigin = 'top left';
    stageEl.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
  }

  applyScale();
  window.addEventListener('resize', applyScale);
  window.addEventListener('orientationchange', () => setTimeout(applyScale, 120));

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(applyScale);
    ro.observe(document.documentElement);
  }

  return () => {
    window.removeEventListener('resize', applyScale);
    ro?.disconnect();
  };
}

export function applySlotTransform(slotEl, layout = {}) {
  if (!slotEl) return;
  const x = Number.isFinite(Number(layout.x)) ? Number(layout.x) : 50;
  const y = Number.isFinite(Number(layout.y)) ? Number(layout.y) : 50;
  const scale = Number.isFinite(Number(layout.scale)) ? Number(layout.scale) / 100 : 1;

  slotEl.style.left = `${x}%`;
  slotEl.style.top = `${y}%`;
  slotEl.style.transform = `translate(-50%, -50%) scale(${scale})`;

  if (layout.theme) slotEl.dataset.theme = layout.theme;
  if (layout.bg) slotEl.style.setProperty('--el-bg', layout.bg);
  if (layout.accent) slotEl.style.setProperty('--el-accent', layout.accent);
  if (layout.text) slotEl.style.setProperty('--el-text', layout.text);
}
