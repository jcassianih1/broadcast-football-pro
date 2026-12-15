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

export function createSyncEngine(matchId, onRemoteUpdate, onStatusChange) {
  const localChannel = ('BroadcastChannel' in window)
    ? new BroadcastChannel(`futbol_pro_${matchId}`)
    : { postMessage() {}, onmessage: null };

  const safeParse = (s) => { try { return JSON.parse(s); } catch { return null; } };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* cuota/privado: ignorar */ }
  };

  const isConfigured = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL && FIREBASE_CONFIG.apiKey.includes("AIzaSyBWT549Cdce3a8hZMhtpoMwfJxm5fkt4lY"));
  const operatorId = sessionStorage.getItem('op_id') || ('OP-' + Math.random().toString(36).slice(2, 6).toUpperCase());
  try { sessionStorage.setItem('op_id', operatorId); } catch {}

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

      onValue(matchRef, (snap) => {
        const data = snap.val();
        if (data) onRemoteUpdate(data, 'cloud');
      }, () => onStatusChange?.('permission-denied'));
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

      const current = safeParse(localStorage.getItem(`futbol_state_${matchId}`)) || {};
      const merged = { ...current, ...payload };
      safeSet(`futbol_state_${matchId}`, merged);
      try { localChannel.postMessage(merged); } catch {}

      if (matchRef) {
        update(matchRef, payload).catch(() => onStatusChange?.('pin-rejected'));
      }
      return nextLog;
    },
    atomicIncrement(field, delta, min = 0, max = 99) {
      if (!matchRef) return;
      runTransaction(ref(db, `matches/${matchId}/${field}`), (val) => {
        const base = typeof val === 'number' ? val : 0;
        return Math.min(max, Math.max(min, base + delta));
      }).catch(() => onStatusChange?.('permission-denied'));
    },
    loadInitial() {
      const saved = localStorage.getItem(`futbol_state_${matchId}`);
      return saved ? safeParse(saved) : null;
    }
  };
}