import { createSyncEngine } from '../firebase-config.js';
import { DEFAULT_LAYOUT, isSafeAssetUrl, normalizeState } from './state.js';
import { formatMMSS, getElapsedSeconds, getMatchMinuteLabel } from './clock.js';
import { compressImageToWebP } from './image-compressor.js';
import { renderScorebug } from './render-scorebug.js';
import { applyElementLayouts, renderAuxiliaryOverlays } from './render-pitch.js';
import { syncVideoOverlay, tickBrbCountdown } from './video-engine.js';

const params = new URLSearchParams(window.location.search);
const path = (location.pathname.replace(/\/+$/, '') || '/');
const mode = params.get('mode') || ((path === '/output' || path.startsWith('/obs/')) ? 'output' : 'control');
const layer = params.get('layer') || (path === '/obs/score' ? 'score' : path === '/obs/lineup' ? 'lineup' : path === '/obs/h2h' ? 'h2h' : 'all');
const matchId = (params.get('match') || 'principal').replace(/[^a-zA-Z0-9_-]/g, '') || 'principal';

if (mode === 'output') {
  document.body.classList.add('output-mode');
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
}
if (['score', 'lineup', 'h2h'].includes(layer)) document.body.classList.add(`layer-${layer}`);
const roomLabel = document.getElementById('matchRoomLabel');
if (roomLabel) roomLabel.textContent = `SALA: ${matchId}`;

const safeGet = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} };
let state = normalizeState({ roomPin: safeGet(`pin_${matchId}`) || '1234' });

const sync = createSyncEngine(
  matchId,
  mode === 'output',
  (remoteRaw) => {
    state = normalizeState(remoteRaw, state);
    hydrateInputs();
    renderAll();
  },
  (status) => {
    const badge = document.getElementById('syncBadge');
    if (!badge) return;
    const labels = {
      'initializing': '● CONECTANDO…',
      'authenticating': '● AUTENTICANDO…',
      'authorizing': '● VALIDANDO PIN…',
      'connecting': '● CONECTANDO…',
      'connected': `● NUBE (${sync.operatorId})`,
      'offline': '● SIN CONEXIÓN',
      'local-only': '● MODO LOCAL',
      'pin-invalid': '● PIN INCORRECTO',
      'permission-denied': '● REVISAR REGLAS / PIN'
    };
    let text = labels[status];
    if (!text && status.startsWith('auth-error')) text = '● ACTIVAR AUTH ANÓNIMA EN FIREBASE';
    else if (!text && status.startsWith('db-error')) text = '● REVISAR REGLAS DB';
    else if (!text && status.startsWith('init-error')) text = '● SDK NO DISPONIBLE (LOCAL)';
    else if (!text) text = '● MODO LOCAL';
    badge.textContent = text;
    applyPinRole();
  }
);

const saved = sync.loadInitial();
if (saved) state = normalizeState(saved, state);

function patch(partial, logText = null) {
  state = normalizeState({ ...state, ...partial }, state);
  renderAll();
  const nextLog = sync.patchState(partial, state, logText, state.auditLog);
  if (logText && Array.isArray(nextLog)) {
    state = { ...state, auditLog: nextLog };
    sync.saveLocalSnapshot(state);
  }
}

function renderAll() {
  applyElementLayouts(state);
  renderScorebug(state);
  renderAuxiliaryOverlays(state);
  syncVideoOverlay(state);
  if (mode !== 'output') {
    document.getElementById('lblHome').textContent = state.homeCode;
    document.getElementById('lblAway').textContent = state.awayCode;
  }
}

setInterval(() => {
  document.getElementById('clockOut').textContent = formatMMSS(getElapsedSeconds(state));
  tickBrbCountdown(state, () => { if (mode !== 'output') patch({ activeVideo: null }); });
}, 500);

// En OBS/output no hay acciones del operador que disparen re-render al expirar la alerta.
// Este "heartbeat" asegura que el scorebug la oculte cuando vence su TTL (sin bucle de renders).
setInterval(() => {
  if (state.sbAlert && Date.now() - state.sbAlert.ts >= 5500) {
    state = { ...state, sbAlert: null };
    renderAll();
  }
}, 500);

function applyPinRole() {
  if (mode === 'output') return;
  const owner = Boolean(sync.isRoomOwner);
  const masterInput = document.getElementById('roomPinInput');
  const accessInput = document.getElementById('accessPinInput');
  const actionBtn = document.getElementById('pinActionBtn');
  const roleLabel = document.getElementById('pinRoleLabel');
  if (masterInput) masterInput.disabled = !owner;
  if (accessInput) accessInput.disabled = owner;
  if (actionBtn) actionBtn.textContent = owner ? '💾 GUARDAR PIN MAESTRO' : '🔑 VALIDAR PIN';
  if (roleLabel) {
    roleLabel.textContent = owner
      ? 'Rol: creador de la sala. Puedes cambiar el PIN maestro.'
      : 'Rol: operador. Ingresa el PIN de la sala para habilitar escrituras.';
  }
}

function hydrateInputs() {
  if (mode === 'output') return;
  document.getElementById('btnClockToggle').textContent = state.running ? '⏸ PAUSAR' : '▶ INICIAR';
  document.getElementById('periodSelect').value = state.period;
  document.getElementById('manualMinInput').value = Math.floor(getElapsedSeconds(state) / 60);
  document.getElementById('addedTimeInput').value = state.addedTime;
  document.getElementById('homeCodeIn').value = state.homeCode;
  document.getElementById('awayCodeIn').value = state.awayCode;
  document.getElementById('homeC1In').value = state.homeC1;
  document.getElementById('homeC2In').value = state.homeC2;
  document.getElementById('awayC1In').value = state.awayC1;
  document.getElementById('awayC2In').value = state.awayC2;
  document.getElementById('fontSelect').value = state.scoreFont;
  document.getElementById('themeSelect').value = state.theme;
  document.getElementById('aggHomeIn').value = state.aggHome;
  document.getElementById('aggAwayIn').value = state.aggAway;
  document.getElementById('h2hTourneyIn').value = state.h2hTourney;
  document.getElementById('h2hMetaIn').value = state.h2hMeta;
  document.getElementById('sponsorTextIn').value = state.sponsorBannerText;
  document.getElementById('roomPinInput').value = state.roomPin;
  document.getElementById('ltTitleInput').value = state.ltTitle;
  document.getElementById('ltSubInput').value = state.ltSub;
  document.getElementById('tickerInput').value = state.tickerText;
  document.getElementById('possessionSlider').value = state.stats.possession;
  document.getElementById('posValLabel').textContent = state.stats.possession;
  document.getElementById('posAwayLabel').textContent = 100 - state.stats.possession;
  loadLayoutEditor();
  renderVideoList();
  renderAuditLog();
  applyPinRole();
}

// EDITOR VISUAL DE POSICIÓN, TAMAÑO Y COLOR POR ELEMENTO
function loadLayoutEditor() {
  const target = document.getElementById('layoutTargetSelect').value;
  const cfg = state.layout[target] || DEFAULT_LAYOUT.scorebug;
  document.getElementById('layoutX').value = cfg.x;
  document.getElementById('layoutY').value = cfg.y;
  document.getElementById('layoutScale').value = cfg.scale;
  document.getElementById('layoutXVal').textContent = `${cfg.x}%`;
  document.getElementById('layoutYVal').textContent = `${cfg.y}%`;
  document.getElementById('layoutScaleVal').textContent = `${cfg.scale}%`;
  document.getElementById('layoutBg').value = cfg.bg;
  document.getElementById('layoutAccent').value = cfg.accent;
  document.getElementById('layoutText').value = cfg.text;
}
window.loadLayoutEditor = loadLayoutEditor;

window.updateElementLayout = () => {
  const target = document.getElementById('layoutTargetSelect').value;
  const updatedEl = {
    x: Number(document.getElementById('layoutX').value),
    y: Number(document.getElementById('layoutY').value),
    scale: Number(document.getElementById('layoutScale').value),
    bg: document.getElementById('layoutBg').value,
    accent: document.getElementById('layoutAccent').value,
    text: document.getElementById('layoutText').value
  };
  document.getElementById('layoutXVal').textContent = `${updatedEl.x}%`;
  document.getElementById('layoutYVal').textContent = `${updatedEl.y}%`;
  document.getElementById('layoutScaleVal').textContent = `${updatedEl.scale}%`;
  patch({ layout: { ...state.layout, [target]: updatedEl } });
};

window.resetElementLayout = () => {
  const target = document.getElementById('layoutTargetSelect').value;
  patch({ layout: { ...state.layout, [target]: { ...DEFAULT_LAYOUT[target] } } });
  loadLayoutEditor();
};

window.changeTheme = () => patch({ theme: document.getElementById('themeSelect').value }, 'Tema visual cambiado');

// SUBIDA DIRECTA DESDE GALERÍA CON COMPRESIÓN WEBP (< 25 KB)
window.uploadCompressedImage = async (event, field, isSponsor = false) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const opts = isSponsor ? { maxW: 240, maxH: 110, maxBytes: 24000 } : { maxW: 150, maxH: 150, maxBytes: 22000 };
    const { dataUrl, sizeKB } = await compressImageToWebP(file, opts);
    if (isSponsor) {
      patch({ sponsors: [...state.sponsors, dataUrl], sponsorCornerVis: true }, `Sponsor subido (${sizeKB} KB)`);
    } else {
      patch({ [field]: dataUrl }, `Imagen ${field} optimizada (${sizeKB} KB)`);
    }
    event.target.value = '';
  } catch (err) {
    alert(err.message);
  }
};

// NAVEGACIÓN Y OPERACIÓN EN VIVO
window.switchTab = (tabId, btn) => {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab-${tabId}`).classList.add('active');
  btn.classList.add('active');
};

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    alert(successMsg);
  } catch {
    prompt('Copia manualmente el texto:', text);
  }
  document.body.removeChild(ta);
}

function copyTextSafe(text, successMsg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => alert(successMsg))
      .catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

window.toggleAspect = () => patch({ portrait: !state.portrait });
window.copyOutputUrl = () => {
  const url = `${window.location.origin}/output?match=${matchId}`;
  copyTextSafe(url, `URL de Salida Limpia:\n${url}`);
};

window.copyObsLayers = () => {
  const base = window.location.origin;
  const urls = [
    `Marcador: ${base}/obs/score?match=${matchId}`,
    `Cancha Táctica: ${base}/obs/lineup?match=${matchId}`,
    `Cara a Cara: ${base}/obs/h2h?match=${matchId}`
  ].join('\n');
  copyTextSafe(urls, `Rutas OBS copiadas al portapapeles:\n\n${urls}`);
};

window.addGoal = (side) => {
  const field = side === 'home' ? 'homeScore' : 'awayScore';
  const teamName = side === 'home' ? state.homeCode : state.awayCode;
  const scorer = document.getElementById('scorerManual').value.trim() || document.getElementById('scorerSelect').value || 'Gol del Encuentro';
  document.getElementById('scorerManual').value = '';

  const alertPayload = {
    ts: Date.now(),
    isGoal: true,
    sweepColor: side === 'home' ? state.homeC2 : state.awayC1,
    color: '#00ff87',
    tag: `¡GOOOL DE ${teamName}!`,
    main: scorer,
    sub: `Minuto ${getMatchMinuteLabel(state)}'`
  };

  if (sync.isCloudActive) {
    state = normalizeState({ ...state, [field]: Math.min(99, state[field] + 1), sbAlert: alertPayload }, state);
    sync.saveLocalSnapshot(state);
    renderAll();
    sync.atomicIncrement(field, 1, 0, 99);
    sync.patchState({ sbAlert: alertPayload }, state, `Gol ${teamName} (${scorer})`, state.auditLog);
  } else {
    patch({ [field]: Math.min(99, state[field] + 1), sbAlert: alertPayload }, `Gol ${teamName} (${scorer})`);
  }
  setTimeout(() => renderAll(), 5600);
};

window.changeScore = (side, d) => {
  const field = side === 'home' ? 'homeScore' : 'awayScore';
  const nextVal = Math.min(99, Math.max(0, state[field] + d));
  if (sync.isCloudActive) {
    state = normalizeState({ ...state, [field]: nextVal }, state);
    sync.saveLocalSnapshot(state);
    renderAll();
    sync.atomicIncrement(field, d, 0, 99);
    sync.patchState({}, state, `Ajuste ${side} (${d > 0 ? '+1' : '-1'})`, state.auditLog);
  } else {
    patch({ [field]: nextVal }, `Ajuste ${side}`);
  }
};

window.toggleClock = () => {
  if (!state.running) patch({ running: true, clockStartedAt: Date.now() }, 'Reloj iniciado');
  else patch({ running: false, clockBaseSeconds: getElapsedSeconds(state), clockStartedAt: null }, 'Reloj pausado');
  hydrateInputs();
};
window.resetClock = () => { patch({ running: false, clockBaseSeconds: 0, clockStartedAt: null }, 'Reloj reiniciado'); hydrateInputs(); };
window.toggleScorebug = () => patch({ scorebugVisible: !state.scorebugVisible });

window.setManualMinute = () => {
  const val = parseInt(document.getElementById('manualMinInput').value, 10);
  if (isNaN(val) || val < 0 || val > 130) return alert('Minuto válido: 0 a 130.');
  patch({ clockBaseSeconds: val * 60, clockStartedAt: state.running ? Date.now() : null }, `Minuto ${val}'`);
};

window.updateRoomPin = async () => {
  const owner = Boolean(sync.isRoomOwner);
  const inputId = owner ? 'roomPinInput' : 'accessPinInput';
  const p = (document.getElementById(inputId)?.value || '').trim();
  if (p.length < 4 || p.length > 12) return alert('El PIN debe tener entre 4 y 12 caracteres.');

  if (owner) {
    const ok = await sync.updateRoomPin(p);
    if (!ok) return alert('No se pudo actualizar el PIN maestro.');
    safeSet(`pin_${matchId}`, p);
    state = normalizeState({ ...state, roomPin: p }, state);
    alert('PIN maestro actualizado en la nube.');
  } else {
    const ok = await sync.authorizeOperator(p);
    if (!ok) return alert('PIN incorrecto para esta sala.');
    safeSet(`pin_${matchId}`, p);
    const accessInput = document.getElementById('accessPinInput');
    if (accessInput) accessInput.value = '';
    alert('PIN verificado. Escritura en sala habilitada.');
  }
  applyPinRole();
};

window.syncControls = () => {
  patch({
    period: document.getElementById('periodSelect').value,
    addedTime: Math.max(0, parseInt(document.getElementById('addedTimeInput').value, 10) || 0),
    homeCode: document.getElementById('homeCodeIn').value.trim() || 'LOCAL',
    awayCode: document.getElementById('awayCodeIn').value.trim() || 'VISITANTE',
    homeC1: document.getElementById('homeC1In').value,
    homeC2: document.getElementById('homeC2In').value,
    awayC1: document.getElementById('awayC1In').value,
    awayC2: document.getElementById('awayC2In').value,
    scoreFont: document.getElementById('fontSelect').value,
    aggHome: Math.max(0, parseInt(document.getElementById('aggHomeIn').value, 10) || 0),
    aggAway: Math.max(0, parseInt(document.getElementById('aggAwayIn').value, 10) || 0),
    sponsorBannerText: document.getElementById('sponsorTextIn').value.trim() || 'Patrocinador Oficial'
  });
};

window.toggleAgg = () => patch({ aggVisible: !state.aggVisible });
window.togglePenalties = () => patch({ penVisible: !state.penVisible });
window.addPen = (side, res) => {
  const key = side === 'home' ? 'penHome' : 'penAway';
  patch({ [key]: [...state[key], res], penVisible: true }, `Penal ${side}: ${res}`);
};
window.clearPen = (side) => patch({ [side === 'home' ? 'penHome' : 'penAway']: [] });

window.triggerEvent = (type) => {
  const side = document.getElementById('eventTeamSelect').value;
  const player = document.getElementById('eventPlayerInput').value.trim() || (side === 'home' ? state.homeCode : state.awayCode);
  const isRed = type === 'ROJA';
  const redField = side === 'home' ? 'homeRed' : 'awayRed';

  const alertPayload = {
    ts: Date.now(),
    color: isRed ? '#ef4444' : '#facc15',
    tag: `TARJETA ${type} — ${side === 'home' ? state.homeCode : state.awayCode}`,
    main: player,
    sub: `Minuto ${getMatchMinuteLabel(state)}'`
  };

  if (isRed && sync.isCloudActive) {
    state = normalizeState({ ...state, [redField]: Math.min(5, state[redField] + 1), sbAlert: alertPayload }, state);
    sync.saveLocalSnapshot(state);
    renderAll();
    sync.atomicIncrement(redField, 1, 0, 5);
    sync.patchState({ sbAlert: alertPayload }, state, `Tarjeta ROJA: ${player}`, state.auditLog);
  } else {
    patch({
      ...(isRed ? { [redField]: Math.min(5, state[redField] + 1) } : {}),
      sbAlert: alertPayload
    }, `Tarjeta ${type}: ${player}`);
  }
  setTimeout(() => renderAll(), 5600);
};

window.resetReds = () => patch({ homeRed: 0, awayRed: 0 });

window.triggerSub = () => {
  const side = document.getElementById('eventTeamSelect').value;
  const outP = document.getElementById('subOutInput').value.trim() || 'Sale';
  const inP = document.getElementById('subInInput').value.trim() || 'Entra';
  patch({
    sbAlert: {
      ts: Date.now(), color: '#00ff87',
      tag: `CAMBIO — ${side === 'home' ? state.homeCode : state.awayCode}`,
      main: `▲ ${inP}`, sub: `▼ ${outP} (${getMatchMinuteLabel(state)}')`
    }
  }, `Cambio: ${inP} x ${outP}`);
  setTimeout(() => renderAll(), 5600);
};

window.loadRosterEditor = () => {
  const side = document.getElementById('lineupSideSelect').value;
  const r = state.rosters[side];
  document.getElementById('formationSelect').value = r.formation;
  document.getElementById('rosterTextarea').value = r.players.join('\n');
  refreshScorerDropdown();
};

window.saveRoster = () => {
  const side = document.getElementById('lineupSideSelect').value;
  patch({
    rosters: {
      ...state.rosters,
      [side]: {
        formation: document.getElementById('formationSelect').value,
        players: document.getElementById('rosterTextarea').value.split('\n').map(l => l.trim()).filter(Boolean)
      }
    }
  }, `Plantilla ${side} actualizada`);
  refreshScorerDropdown();
};

function refreshScorerDropdown() {
  const sel = document.getElementById('scorerSelect');
  sel.replaceChildren();
  const def = document.createElement('option'); def.value = ''; def.textContent = 'Elegir jugador...';
  sel.appendChild(def);
  [...state.rosters.home.players, ...state.rosters.away.players].forEach(p => {
    const opt = document.createElement('option'); opt.value = p; opt.textContent = p;
    sel.appendChild(opt);
  });
}

window.togglePitch = () => patch({ lineupSide: document.getElementById('lineupSideSelect').value, pitchVisible: !state.pitchVisible });
window.toggleH2H = () => patch({
  h2hTourney: document.getElementById('h2hTourneyIn').value,
  h2hMeta: document.getElementById('h2hMetaIn').value,
  h2hVisible: !state.h2hVisible
});

window.toggleSponsorCorner = () => patch({ sponsorCornerVis: !state.sponsorCornerVis });
window.toggleSponsorBanner = () => patch({
  sponsorBannerText: document.getElementById('sponsorTextIn').value || 'Patrocinador Oficial',
  sponsorBannerVis: !state.sponsorBannerVis
});
window.toggleSponsorRotation = () => patch({ sponsorAutoRotate: !state.sponsorAutoRotate });
window.clearSponsors = () => patch({ sponsors: [], sponsorIdx: 0, sponsorCornerVis: false, sponsorBannerVis: false });

setInterval(() => {
  if (state.sponsorAutoRotate && state.sponsors.length > 1 && mode !== 'output') {
    patch({ sponsorIdx: (state.sponsorIdx + 1) % state.sponsors.length });
  }
}, 15000);

window.updatePossession = (val) => {
  const p = Number(val);
  document.getElementById('posValLabel').textContent = p;
  document.getElementById('posAwayLabel').textContent = 100 - p;
  patch({ stats: { ...state.stats, possession: p } });
};

function buildStatsControls() {
  const container = document.getElementById('statsControlsContainer');
  [['shots','Remates'],['onTarget','Al Arco'],['corners','Córners'],['fouls','Faltas']].forEach(([k, lbl]) => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;';
    const b1 = document.createElement('button'); b1.className = 'btn-top'; b1.textContent = '+1 Loc';
    b1.onclick = () => { const arr = [...state.stats[k]]; arr[0]++; patch({ stats: { ...state.stats, [k]: arr } }); };
    const sp = document.createElement('span'); sp.style.cssText = 'font-size:12px; font-weight:700;'; sp.textContent = lbl;
    const b2 = document.createElement('button'); b2.className = 'btn-top'; b2.textContent = '+1 Vis';
    b2.onclick = () => { const arr = [...state.stats[k]]; arr[1]++; patch({ stats: { ...state.stats, [k]: arr } }); };
    row.append(b1, sp, b2);
    container.appendChild(row);
  });
}

window.toggleLowerThird = () => patch({
  ltTitle: document.getElementById('ltTitleInput').value.trim() || 'Narración en Vivo',
  ltSub: document.getElementById('ltSubInput').value.trim() || '',
  ltVisible: !state.ltVisible
});
window.toggleTicker = () => patch({ tickerText: document.getElementById('tickerInput').value, tickerVisible: !state.tickerVisible });
window.toggleStatsScreen = () => patch({ statsVisible: !state.statsVisible });
window.resetStats = () => {
  const cleanStats = { possession: 50, shots: [0, 0], onTarget: [0, 0], corners: [0, 0], fouls: [0, 0] };
  document.getElementById('possessionSlider').value = 50;
  document.getElementById('posValLabel').textContent = '50';
  document.getElementById('posAwayLabel').textContent = '50';
  patch({ stats: cleanStats }, 'Estadísticas reiniciadas');
};


window.addVideoClip = () => {
  const url = document.getElementById('vidExternalUrl').value.trim();
  if (!isSafeAssetUrl(url)) return alert('Ingresa una ruta /videos/... o URL HTTPS válida.');
  const clip = {
    id: 'v_' + Date.now(),
    name: document.getElementById('vidNameInput').value.trim() || 'Clip Video',
    type: document.getElementById('vidTypeSelect').value,
    chroma: document.getElementById('vidChromaSelect').value,
    url,
    brbMins: Math.min(60, Math.max(1, parseInt(document.getElementById('brbMinutesIn').value, 10) || 5))
  };
  patch({ videos: [...state.videos, clip] });
  document.getElementById('vidNameInput').value = '';
  document.getElementById('vidExternalUrl').value = '';
  renderVideoList();
};

function renderVideoList() {
  const box = document.getElementById('videoListContainer');
  if (!box) return;
  box.replaceChildren();
  state.videos.forEach((clip) => {
    if (!clip || typeof clip !== 'object') return;
    const item = document.createElement('div');
    item.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:#1d2233; padding:8px 12px; border-radius:9px;';
    const info = document.createElement('div');
    const t = document.createElement('div'); t.style.cssText = 'font-size:13px; font-weight:800;'; t.textContent = clip.name || 'Clip';
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:11px; color:#94a3b8;'; sub.textContent = `${String(clip.type || 'clip').toUpperCase()} | Chroma: ${clip.chroma || 'none'}`;
    info.append(t, sub);
    const playBtn = document.createElement('button');
    playBtn.className = 'btn-top accent'; playBtn.textContent = '▶ DISPARAR';
    playBtn.onclick = () => patch({ activeVideo: { ...clip, ts: Date.now(), brbEndAt: Date.now() + (clip.brbMins || 5) * 60000 } }, `Video: ${clip.name || 'Clip'}`);
    item.append(info, playBtn);
    box.appendChild(item);
  });
}
window.stopVideoOverlay = () => patch({ activeVideo: null });

function renderAuditLog() {
  const box = document.getElementById('auditLogList');
  if (!box) return;
  box.replaceChildren();
  [...(state.auditLog || [])].reverse().forEach(item => {
    const div = document.createElement('div');
    div.textContent = `[${item.at}] ${item.op}: ${item.msg}`;
    box.appendChild(div);
  });
}

// INICIO
loadRosterEditor();
buildStatsControls();
hydrateInputs();
renderAll();

if ('serviceWorker' in navigator) {
  if (mode === 'output') {
    // En OBS/Streamlabs evitar SW viejo que sirva archivos rotos o interfiera con transparencia/carga.
    navigator.serviceWorker.getRegistrations?.().then((regs) => {
      regs.forEach((r) => r.unregister().catch(() => {}));
    }).catch(() => {});
  } else {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}