export function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url, fallback = '') {
  const raw = String(url ?? '').trim();
  if (!raw) return fallback;
  if (
    raw.startsWith('https://') ||
    raw.startsWith('http://') ||
    raw.startsWith('data:image/') ||
    raw.startsWith('blob:') ||
    raw.startsWith('/')
  ) {
    return raw;
  }
  return fallback;
}

const moduleCache = new Map();

export async function loadOverlayModule(type) {
  const cleanType = String(type || '').replace(/[^a-z0-9-]/gi, '');
  if (!cleanType) throw new Error('Tipo de overlay inválido');
  if (moduleCache.has(cleanType)) return moduleCache.get(cleanType);

  const mod = await import(`/overlays/modules/${cleanType}.js`);
  moduleCache.set(cleanType, mod);
  return mod;
}
