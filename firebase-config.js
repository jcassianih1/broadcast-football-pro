// 1. Pega aquí la configuración gratuita de tu proyecto en Firebase Console
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBWT549Cdce3a8hZMhtpoMwfJxm5fkt4lY",
  authDomain: "lente-overlays.firebaseapp.com",
  databaseURL: "https://lente-overlays-default-rtdb.firebaseio.com",
  projectId: "lente-overlays",
  storageBucket: "lente-overlays.firebasestorage.app",
  messagingSenderId: "489517895337",
  appId: "1:489517895337:web:693fb2aed25b71ddc5e3b8",
  measurementId: "G-PXS2C6FBM9"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, update, onValue, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const DEFAULT_ROSTER_HOME = ['1 - Portero', '2 - Lat Der', '4 - Central', '5 - Central', '3 - Lat Izq', '6 - Volante', '8 - Mixto', '10 - Creativo', '7 - Extremo', '9 - Delantero', '11 - Extremo'];
const DEFAULT_ROSTER_AWAY = ['1 - Arquero', '2 - Defensa', '4 - Defensa', '5 - Defensa', '3 - Defensa', '6 - Volante', '8 - Volante', '10 - Volante', '7 - Volante', '9 - Punta', '11 - Punta'];

export function normalizeState(raw = {}, baseState = {}) {
  const clampInt = (v, min, max, fallback) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const safeStr = (v, maxLen, fallback) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, maxLen) : fallback);

  const rawStats = (raw.stats && typeof raw.stats === 'object') ? raw.stats : {};
  const safePair = (arr, def = [0, 0]) => Array.isArray(arr) && arr.length >= 2
    ? [clampInt(arr[0], 0, 999, def[0]), clampInt(arr[1], 0, 999, def[1])]
    : def;

  const rawRosters = (raw.rosters && typeof raw.rosters === 'object') ? raw.rosters : {};
  const normSideRoster = (sideObj, fallbackList, fallbackForm) => ({
    formation: ['4-3-3', '4-4-2', '3-5-2'].includes(sideObj?.formation) ? sideObj.formation : fallbackForm,
    players: Array.isArray(sideObj?.players)
      ? sideObj.players.filter(p => typeof p === 'string').map(p => p.slice(0, 45)).slice(0, 18)
      : fallbackList
  });

  return {
    ...baseState,
    roomPin: safeStr(raw.roomPin, 12, baseState.roomPin || '1234'),
    homeCode: safeStr(raw.homeCode, 24, baseState.homeCode || 'LOCAL'),
    awayCode: safeStr(raw.awayCode, 24, baseState.awayCode || 'VISITANTE'),
    homeC1: /^#[0-9A-Fa-f]{6}$/.test(raw.homeC1) ? raw.homeC1 : (baseState.homeC1 || '#0b1c48'),
    homeC2: /^#[0-9A-Fa-f]{6}$/.test(raw.homeC2) ? raw.homeC2 : (baseState.homeC2 || '#1d4ed8'),
    awayC1: /^#[0-9A-Fa-f]{6}$/.test(raw.awayC1) ? raw.awayC1 : (baseState.awayC1 || '#eab308'),
    awayC2: /^#[0-9A-Fa-f]{6}$/.test(raw.awayC2) ? raw.awayC2 : (baseState.awayC2 || '#fde047'),
    scoreFont: safeStr(raw.scoreFont, 60, baseState.scoreFont || "'Montserrat', sans-serif"),
    homeScore: clampInt(raw.homeScore, 0, 99, baseState.homeScore ?? 0),
    awayScore: clampInt(raw.awayScore, 0, 99, baseState.awayScore ?? 0),
    aggHome: clampInt(raw.aggHome, 0, 99, baseState.aggHome ?? 0),
    aggAway: clampInt(raw.aggAway, 0, 99, baseState.aggAway ?? 0),
    aggVisible: Boolean(raw.aggVisible),
    homeRed: clampInt(raw.homeRed, 0, 5, baseState.homeRed ?? 0),
    awayRed: clampInt(raw.awayRed, 0, 5, baseState.awayRed ?? 0),
    penVisible: Boolean(raw.penVisible),
    penHome: Array.isArray(raw.penHome) ? raw.penHome.filter(x => x === 'goal' || x === 'miss').slice(0, 15) : [],
    penAway: Array.isArray(raw.penAway) ? raw.penAway.filter(x => x === 'goal' || x === 'miss').slice(0, 15) : [],
    period: ['1T', 'HT', '2T', 'TE', 'PEN', 'FT'].includes(raw.period) ? raw.period : '1T',
    clockBaseSeconds: clampInt(raw.clockBaseSeconds, 0, 9000, baseState.clockBaseSeconds ?? 0),
    clockStartedAt: typeof raw.clockStartedAt === 'number' ? raw.clockStartedAt : null,
    running: Boolean(raw.running),
    addedTime: clampInt(raw.addedTime, 0, 20, baseState.addedTime ?? 0),
    scorebugVisible: raw.scorebugVisible !== undefined ? Boolean(raw.scorebugVisible) : true,
    portrait: Boolean(raw.portrait),
    brandLogo: safeStr(raw.brandLogo, 500, ''),
    homeCrest: safeStr(raw.homeCrest, 500, ''),
    awayCrest: safeStr(raw.awayCrest, 500, ''),
    sponsors: Array.isArray(raw.sponsors) ? raw.sponsors.filter(u => typeof u === 'string').slice(0, 12) : [],
    sponsorIdx: clampInt(raw.sponsorIdx, 0, 11, 0),
    sponsorCornerVis: Boolean(raw.sponsorCornerVis),
    sponsorBannerVis: Boolean(raw.sponsorBannerVis),
    sponsorAutoRotate: Boolean(raw.sponsorAutoRotate),
    sponsorBannerText: safeStr(raw.sponsorBannerText, 80, 'Patrocinador Oficial'),
    sbAlert: (raw.sbAlert && typeof raw.sbAlert === 'object') ? raw.sbAlert : null,
    h2hVisible: Boolean(raw.h2hVisible),
    h2hTourney: safeStr(raw.h2hTourney, 50, 'TORNEO OFICIAL'),
    h2hMeta: safeStr(raw.h2hMeta, 80, 'Estadio Principal • 16:00'),
    pitchVisible: Boolean(raw.pitchVisible),
    lineupSide: raw.lineupSide === 'away' ? 'away' : 'home',
    rosters: {
      home: normSideRoster(rawRosters.home, DEFAULT_ROSTER_HOME, '4-3-3'),
      away: normSideRoster(rawRosters.away, DEFAULT_ROSTER_AWAY, '4-4-2')
    },
    ltVisible: Boolean(raw.ltVisible),
    ltTitle: safeStr(raw.ltTitle, 60, 'Narración en Vivo'),
    ltSub: safeStr(raw.ltSub, 60, 'Transmisión Oficial'),
    tickerVisible: Boolean(raw.tickerVisible),
    tickerText: safeStr(raw.tickerText, 220, 'Sigue toda la emoción del fútbol en directo.'),
    statsVisible: Boolean(raw.statsVisible),
    stats: {
      possession: clampInt(rawStats.possession, 5, 95, 50),
      shots: safePair(rawStats.shots),
      onTarget: safePair(rawStats.onTarget),
      corners: safePair(rawStats.corners),
      fouls: safePair(rawStats.fouls)
    },
    videos: Array.isArray(raw.videos) ? raw.videos.slice(0, 20) : [],
    activeVideo: (raw.activeVideo && typeof raw.activeVideo === 'object') ? raw.activeVideo : null,
    auditLog: Array.isArray(raw.auditLog) ? raw.auditLog.slice(-15) : []
  };
}

export function createSyncEngine(matchId, onRemoteUpdate, onStatusChange) {
  const localChannel = new BroadcastChannel(`futbol_pro_${matchId}`);
  const isConfigured = FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.apiKey !== "AIzaSyBWT549Cdce3a8hZMhtpoMwfJxm5fkt4lY";
  const operatorId = sessionStorage.getItem('op_id') || ('OP-' + Math.random().toString(36).slice(2, 6).toUpperCase());
  sessionStorage.setItem('op_id', operatorId);

  let db = null;
  let matchRef = null;

  if (isConfigured) {
    try {
      const app = initializeApp(FIREBASE_CONFIG);
      const auth = getAuth(app);
      db = getDatabase(app);
      matchRef = ref(db, `matches/${matchId}`);

      signInAnonymously(auth)
        .then(() => onStatusChange?.('cloud'))
        .catch(() => onStatusChange?.('auth-error'));

      onValue(matchRef, (snapshot) => {
        const data = snapshot.val();
        if (data) onRemoteUpdate(data, 'cloud');
      }, (err) => {
        console.warn('Error lectura Firebase:', err.message);
        onStatusChange?.('permission-denied');
      });
    } catch (err) {
      console.warn("Error iniciando Firebase:", err);
    }
  }

  localChannel.onmessage = (e) => onRemoteUpdate(e.data, 'local');

  return {
    operatorId,
    isCloudActive: Boolean(matchRef),
    patchState(partialData, currentPin, logEntry = null, currentLog = []) {
      const nextLog = logEntry
        ? [...currentLog.slice(-14), { op: operatorId, msg: logEntry, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }]
        : currentLog;

      const payload = {
        ...partialData,
        roomPin: currentPin,
        ...(logEntry ? { auditLog: nextLog } : {}),
        _ts: Date.now()
      };

      const current = JSON.parse(localStorage.getItem(`futbol_state_${matchId}`) || '{}');
      const merged = { ...current, ...payload };
      localStorage.setItem(`futbol_state_${matchId}`, JSON.stringify(merged));
      localChannel.postMessage(merged);

      if (matchRef) {
        update(matchRef, payload).catch((e) => {
          console.error("Error de escritura (verifica el PIN de sala):", e.message);
          onStatusChange?.('pin-rejected');
        });
      }
    },
    atomicIncrement(field, delta, min = 0, max = 99) {
      if (!matchRef) return;
      const fieldRef = ref(db, `matches/${matchId}/${field}`);
      runTransaction(fieldRef, (currentVal) => {
        const base = typeof currentVal === 'number' ? currentVal : 0;
        return Math.min(max, Math.max(min, base + delta));
      });
    },
    loadInitial() {
      const saved = localStorage.getItem(`futbol_state_${matchId}`);
      return saved ? JSON.parse(saved) : null;
    }
  };
}
