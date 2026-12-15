import { isSafeAssetUrl } from './state.js';
import { formatMMSS } from './clock.js';

let lastVideoTs = 0;
let chromaTimer = null;

function stopChromaLoop() {
  if (chromaTimer) {
    clearInterval(chromaTimer);
    chromaTimer = null;
  }
}

function startOptimizedChroma(video, canvas, keyColor, onCorsFallback) {
  stopChromaLoop();
  const isMobile = window.innerWidth <= 768;
  const targetW = isMobile ? 320 : 640;
  const ratio = (video.videoWidth && video.videoHeight) ? (video.videoWidth / video.videoHeight) : (16 / 9);
  const targetH = Math.max(120, Math.round(targetW / ratio));

  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  chromaTimer = setInterval(() => {
    if (video.paused || video.ended || video.readyState < 2) return;
    try {
      ctx.drawImage(video, 0, 0, targetW, targetH);
      const frame = ctx.getImageData(0, 0, targetW, targetH);
      const d = frame.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (keyColor === 'green' && g > 110 && g > r * 1.35 && g > b * 1.35) d[i + 3] = 0;
        if (keyColor === 'blue' && b > 110 && b > r * 1.35 && b > g * 1.35) d[i + 3] = 0;
      }
      ctx.putImageData(frame, 0, 0);
    } catch {
      stopChromaLoop();
      onCorsFallback?.();
    }
  }, isMobile ? 45 : 33);
}

export function syncVideoOverlay(state) {
  const vStage = document.getElementById('videoStage');
  const vEl = document.getElementById('overlayVideoEl');
  const canvas = document.getElementById('chromaCanvas');
  const brbBox = document.getElementById('brbBoxOut');

  if (!state.activeVideo) {
    lastVideoTs = 0;
    stopChromaLoop();
    vStage.classList.remove('active', 'corner-loop');
    vEl.pause();
    vEl.removeAttribute('src');
    vEl.load();
    return;
  }

  if (state.activeVideo.ts === lastVideoTs) return;
  lastVideoTs = state.activeVideo.ts;

  const clip = state.activeVideo;
  if (!isSafeAssetUrl(clip.url)) return;

  stopChromaLoop();
  // Solo exigir CORS cuando hay chroma (se necesita leer píxeles).
  if (clip.chroma !== 'none') vEl.crossOrigin = 'anonymous';
  else vEl.removeAttribute('crossorigin');

  vEl.muted = (clip.type === 'loop');
  vEl.src = clip.url;
  vEl.loop = (clip.type === 'loop' || clip.type === 'brb');
  vStage.classList.add('active');
  vStage.classList.toggle('corner-loop', clip.type === 'loop');
  brbBox.style.display = clip.type === 'brb' ? 'block' : 'none';

  vEl.onerror = () => {
    stopChromaLoop();
    vStage.classList.remove('active');
  };

  vEl.onended = () => {
    if (!vEl.loop) {
      stopChromaLoop();
      vStage.classList.remove('active');
    }
  };

  if (clip.chroma !== 'none') {
    vEl.style.display = 'none';
    canvas.style.display = 'block';
    vEl.onloadeddata = () => startOptimizedChroma(vEl, canvas, clip.chroma, () => {
      canvas.style.display = 'none';
      vEl.style.display = 'block';
    });
  } else {
    canvas.style.display = 'none';
    vEl.style.display = 'block';
  }
  vEl.play().catch(() => {});
}

export function tickBrbCountdown(state, onAutoStop) {
  if (!state.activeVideo || state.activeVideo.type !== 'brb') return;
  const rem = Math.max(0, Math.floor((state.activeVideo.brbEndAt - Date.now()) / 1000));
  document.getElementById('brbTimerOut').textContent = formatMMSS(rem);
  if (rem === 0) {
    stopChromaLoop();
    document.getElementById('videoStage').classList.remove('active');
    document.getElementById('overlayVideoEl').pause();
    onAutoStop?.();
  }
}
