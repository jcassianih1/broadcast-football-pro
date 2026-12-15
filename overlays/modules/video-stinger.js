import { esc, safeUrl } from '/overlays/index.js';
import {
  saveLocalVideoBlob,
  getLocalVideoObjectUrl,
  listLocalVideos,
  deleteLocalVideo
} from '/js/core/video-vault.js';

let chromaInterval = null;

function stopChroma() {
  if (chromaInterval) {
    clearInterval(chromaInterval);
    chromaInterval = null;
  }
}

function startChromaLoop(video, canvas, keyColor, onFallback) {
  stopChroma();
  const isMobile = window.innerWidth <= 900;
  const w = isMobile ? 320 : 640;
  const ratio = (video.videoWidth && video.videoHeight) ? (video.videoWidth / video.videoHeight) : (16 / 9);
  const h = Math.max(120, Math.round(w / ratio));

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  chromaInterval = setInterval(() => {
    if (video.paused || video.ended || video.readyState < 2) return;
    try {
      ctx.drawImage(video, 0, 0, w, h);
      const frame = ctx.getImageData(0, 0, w, h);
      const d = frame.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (keyColor === 'green' && g > 110 && g > r * 1.35 && g > b * 1.35) d[i + 3] = 0;
        if (keyColor === 'blue' && b > 110 && b > r * 1.35 && b > g * 1.35) d[i + 3] = 0;
      }
      ctx.putImageData(frame, 0, 0);
    } catch {
      stopChroma();
      onFallback?.();
    }
  }, isMobile ? 45 : 33);
}

export async function render(container, data) {
  const clip = data.activeClip;

  if (!clip || !clip.ts) {
    if (container.dataset.lastClipTs) {
      stopChroma();
      container.dataset.lastClipTs = '';
      container.innerHTML = '';
    }
    return;
  }

  const tsStr = String(clip.ts);

  // Si ya está montado este disparo, solo actualiza la cuenta regresiva BRB sin reiniciar el video
  if (container.dataset.lastClipTs === tsStr) {
    if (clip.type === 'brb') {
      const cdEl = container.querySelector('#brbCountdownVal');
      if (cdEl) {
        const rem = Math.max(0, Math.floor((Number(clip.brbEndAt || Date.now()) - Date.now()) / 1000));
        const mm = String(Math.floor(rem / 60)).padStart(2, '0');
        const ss = String(rem % 60).padStart(2, '0');
        cdEl.textContent = `${mm}:${ss}`;
        if (rem === 0) {
          stopChroma();
          container.innerHTML = '';
        }
      }
    }
    return;
  }

  container.dataset.lastClipTs = tsStr;
  stopChroma();

  // 1. Buscar primero en la Bóveda Local del teléfono transmisor; si no existe, usar URL externa
  let resolvedSrc = await getLocalVideoObjectUrl(clip.vaultKey);
  const isBlob = Boolean(resolvedSrc);
  if (!resolvedSrc) {
    resolvedSrc = safeUrl(clip.fallbackUrl);
  }

  if (!resolvedSrc) {
    container.innerHTML = '';
    return;
  }

  const isLoop = clip.type === 'loop';
  const isBrb = clip.type === 'brb';

  container.innerHTML = `
    <div class="video-layer-box ${isLoop ? 'corner-loop' : ''}" style="position:relative;">
      <video id="stageVideoPlayer" playsinline></video>
      <canvas id="stageChromaCanvas" style="display:none;"></canvas>
      ${isBrb ? `
        <div style="position:absolute; bottom:90px; left:50%; transform:translateX(-50%); background:rgba(2,6,23,0.92); border:2px solid var(--el-accent,#00ff87); border-radius:16px; padding:14px 34px; text-align:center; box-shadow:0 16px 40px rgba(0,0,0,0.85);">
          <div style="font-size:15px; letter-spacing:2px; color:var(--el-accent,#00ff87); font-weight:700;">VOLVEMOS EN BREVE</div>
          <div id="brbCountdownVal" style="font-family:'Oswald',sans-serif; font-size:52px; font-weight:700; line-height:1.1;">00:00</div>
        </div>
      ` : ''}
    </div>
  `;

  const vEl = container.querySelector('#stageVideoPlayer');
  const canvas = container.querySelector('#stageChromaCanvas');

  if (clip.chroma && clip.chroma !== 'none' && !isBlob) {
    vEl.crossOrigin = 'anonymous';
  }

  vEl.muted = isLoop;
  vEl.loop = isLoop || isBrb;
  vEl.src = resolvedSrc;

  vEl.onerror = () => {
    stopChroma();
    container.innerHTML = '';
  };

  vEl.onended = () => {
    if (!vEl.loop) {
      stopChroma();
      container.innerHTML = '';
    }
  };

  if (clip.chroma && clip.chroma !== 'none') {
    vEl.style.display = 'none';
    canvas.style.display = 'block';
    vEl.onloadeddata = () => {
      startChromaLoop(vEl, canvas, clip.chroma, () => {
        canvas.style.display = 'none';
        vEl.style.display = 'block';
      });
    };
  }

  vEl.play().catch(() => {
    // Si Streamlabs/navegador bloquea autoplay con audio, reintenta silenciado
    vEl.muted = true;
    vEl.play().catch(() => {});
  });
}

export async function mountControls(container, data, { patchData, toast }) {
  const clips = Array.isArray(data.clips) ? data.clips : [];
  const localVault = await listLocalVideos();

  container.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">🎬 Reproductor Multimedia y Cortinillas</h2>
      <button class="btn btn-danger btn-sm" id="vidStopLiveBtn">⏹️ DETENER VIDEO EN VIVO</button>
    </div>

    <div class="team-subcard" style="margin-bottom:14px; border-color:rgba(56,189,248,0.35);">
      <strong style="font-size:12px; color:var(--cyan); text-transform:uppercase;">📱 Bóveda Local en este Teléfono (Cero Consumo de Datos)</strong>
      <p class="panel-sub" style="margin:4px 0 10px;">Guarda los videos .mp4 pesados directamente en el celular que transmite con Streamlabs.</p>
      <div class="ctrl-row">
        <input type="file" id="vaultFileInp" accept="video/*" style="font-size:12px;" />
        <button class="btn btn-cyan btn-sm" id="vaultSaveBtn">💾 Guardar en Teléfono</button>
      </div>
      <div style="margin-top:10px; display:flex; flex-direction:column; gap:6px;">
        ${localVault.length ? localVault.map((v) => `
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-deep); padding:6px 10px; border-radius:8px; font-size:12px;">
            <span>🎞️ <strong>${esc(v.name)}</strong> (${esc(v.sizeMB)} MB)</span>
            <button class="btn btn-danger btn-sm" style="padding:3px 8px;" data-del-vault="${esc(v.key)}">🗑️</button>
          </div>
        `).join('') : '<span style="font-size:11px; color:var(--text-muted);">Sin videos guardados localmente en este dispositivo.</span>'}
      </div>
    </div>

    <div class="form-grid" style="margin-bottom:14px;">
      <div class="field-group">
        <label>Nombre del Clip</label>
        <input type="text" id="vidTitleInp" placeholder="Ej: Intro El Lente / Gol Stinger" />
      </div>
      <div class="field-group">
        <label>Modo de Reproducción</label>
        <select id="vidTypeSel">
          <option value="stinger">Stinger Pantalla Completa (1 vez)</option>
          <option value="loop">Loop Esquina (Bucle continuo)</option>
          <option value="brb">Volvemos Pronto (Con reloj)</option>
        </select>
      </div>
      <div class="field-group">
        <label>Chroma Key (Fondo)</label>
        <select id="vidChromaSel">
          <option value="none">Sin Chroma (Normal)</option>
          <option value="green">Quitar Fondo Verde</option>
          <option value="blue">Quitar Fondo Azul</option>
        </select>
      </div>
      <div class="field-group">
        <label>Video de Bóveda Local</label>
        <select id="vidVaultSel">
          <option value="">-- Ninguno (usar URL) --</option>
          ${localVault.map((v) => `<option value="${esc(v.key)}">${esc(v.name)} (${esc(v.sizeMB)} MB)</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label>URL Respaldo HTTPS / Repo</label>
        <input type="text" id="vidUrlInp" placeholder="/videos/logo-final.mp4 o https://..." />
      </div>
      <div class="field-group">
        <label>Minutos BRB (solo Volvemos Pronto)</label>
        <input type="text" id="vidBrbMinInp" value="15" />
      </div>
    </div>
    <button class="btn btn-primary" style="width:100%; margin-bottom:16px;" id="vidAddClipBtn">+ Registrar Clip en Escaleta</button>

    <div style="display:flex; flex-direction:column; gap:8px;">
      ${clips.length ? clips.map((c, idx) => `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; background:var(--bg-card); border:1px solid var(--border-subtle); padding:10px 12px; border-radius:10px; flex-wrap:wrap;">
          <div>
            <div style="font-weight:700; font-size:13px;">🎬 ${esc(c.title)}</div>
            <div style="font-size:11px; color:var(--text-muted);">Tipo: ${esc(c.type.toUpperCase())} · Chroma: ${esc(c.chroma)} ${c.vaultKey ? '· 📱 Local' : ''}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-primary btn-sm" data-play-clip="${idx}">▶️ DISPARAR</button>
            <button class="btn btn-danger btn-sm" data-del-clip="${idx}">🗑️</button>
          </div>
        </div>
      `).join('') : '<p class="panel-sub">No hay clips registrados todavía.</p>'}
    </div>
  `;

  container.querySelector('#vidStopLiveBtn').onclick = () => {
    patchData({ activeClip: null });
    toast('⏹️ Video detenido');
  };

  container.querySelector('#vaultSaveBtn').onclick = async () => {
    const file = container.querySelector('#vaultFileInp').files[0];
    if (!file) return toast('⚠️ Selecciona un archivo de video primero');
    const key = `vid_${Date.now()}`;
    try {
      await saveLocalVideoBlob(key, file);
      toast('✅ Video guardado en la bóveda local del teléfono');
      mountControls(container, data, { patchData, toast });
    } catch (err) {
      alert(`No se pudo guardar localmente: ${err.message}`);
    }
  };

  container.querySelectorAll('[data-del-vault]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteLocalVideo(btn.dataset.delVault);
      toast('🗑️ Video eliminado de este teléfono');
      mountControls(container, data, { patchData, toast });
    };
  });

  container.querySelector('#vidAddClipBtn').onclick = () => {
    const title = container.querySelector('#vidTitleInp').value.trim();
    const type = container.querySelector('#vidTypeSel').value;
    const chroma = container.querySelector('#vidChromaSel').value;
    const vaultKey = container.querySelector('#vidVaultSel').value;
    const fallbackUrl = container.querySelector('#vidUrlInp').value.trim();
    const brbMin = Math.max(1, parseInt(container.querySelector('#vidBrbMinInp').value, 10) || 15);

    if (!title || (!vaultKey && !fallbackUrl)) {
      return toast('⚠️ Escribe un nombre y elige un video local o URL');
    }

    const next = [...clips, { id: `c_${Date.now()}`, title, type, chroma, vaultKey, fallbackUrl, brbMin }];
    patchData({ clips: next });
    toast('✅ Clip agregado a la escaleta');
  };

  container.querySelectorAll('[data-play-clip]').forEach((btn) => {
    btn.onclick = () => {
      const clip = clips[Number(btn.dataset.playClip)];
      if (!clip) return;
      patchData({
        activeClip: {
          ...clip,
          ts: Date.now(),
          brbEndAt: clip.type === 'brb' ? Date.now() + (Number(clip.brbMin || 15) * 60000) : null
        }
      });
      toast(`🎬 Reproduciendo: ${clip.title}`);
    };
  });

  container.querySelectorAll('[data-del-clip]').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.delClip);
      patchData({ clips: clips.filter((_, i) => i !== idx) });
      toast('🗑️ Clip eliminado');
    };
  });
}
