import { isSafeAssetUrl } from './state.js';
import { formatMMSS } from './clock.js';

let lastVideoTs = 0;
let chromaTimer = null;

function startOptimizedChroma(video, canvas, keyColor) {
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  chromaTimer = setInterval(() => {
    if (video.paused || video.ended || video.readyState < 2) return;
    ctx.drawImage(video, 0, 0, 640, 360);
    const frame = ctx.getImageData(0, 0, 640, 360);
    const d = frame.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (keyColor === 'green' && g > 110 && g > r * 1.35 && g > b * 1.35) d[i + 3] = 0;
      if (keyColor === 'blue' && b > 110 && b > r * 1.35 && b > g * 1.35) d[i + 3] = 0;
    }
    ctx.putImageData(frame, 0, 0);
  }, 33);
}

export function syncVideoOverlay(state) {
  const vStage = document.getElementById('videoStage');
  const vEl = document.getElementById('overlayVideoEl');
  const canvas = document.getElementById('chromaCanvas');
  const brbBox = document.getElementById('brbBoxOut');

  if (!state.activeVideo) {
    vStage.classList.remove('active', 'corner-loop');
    vEl.pause();
    vEl.removeAttribute('src');
    vEl.load();
    clearInterval(chromaTimer);
    return;
  }

  if (state.activeVideo.ts === lastVideoTs) return;
  lastVideoTs = state.activeVideo.ts;

  const clip = state.activeVideo;
  if (!isSafeAssetUrl(clip.url)) return;

  vEl.src = clip.url;
  vEl.loop = (clip.type === 'loop' || clip.type === 'brb');
  vStage.classList.add('active');
  vStage.classList.toggle('corner-loop', clip.type === 'loop');
  brbBox.style.display = clip.type === 'brb' ? 'block' : 'none';

  vEl.onerror = () => { vStage.classList.remove('active'); clearInterval(chromaTimer); };
  vEl.onended = () => {
    if (!vEl.loop) {
      vStage.classList.remove('active');
      clearInterval(chromaTimer);
    }
  };

  clearInterval(chromaTimer);
  if (clip.chroma !== 'none') {
    vEl.style.display = 'none';
    canvas.style.display = 'block';
    vEl.onloadeddata = () => startOptimizedChroma(vEl, canvas, clip.chroma);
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
    document.getElementById('videoStage').classList.remove('active');
    document.getElementById('overlayVideoEl').pause();
    clearInterval(chromaTimer);
    onAutoStop?.();
  }
}