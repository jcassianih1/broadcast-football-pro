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
  let fb = { ref: null, update: null, runTransaction: null };
  let pollTimer = null;
  let sdkConnected = false;
  let authFailed = false;

  const stopPolling = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };

  const startRestPolling = () => {
    const base = (FIREBASE_CONFIG.databaseURL || '').replace(/\/$/, '');
    if (!base || pollTimer) return;
    let lastJson = null;
    const poll = async () => {
      if (sdkConnected) return; // SDK ya entrega realtime
      try {
        const res = await fetch(`${base}/matches/${encodeURIComponent(matchId)}.json`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;
        const json = JSON.stringify(data);
        if (json !== lastJson) {
          lastJson = json;
          onRemoteUpdate(data, 'cloud-rest');
        }
        onStatusChange?.(authFailed ? 'auth-error' : 'cloud');
      } catch {
        // red bloqueada/offline: mantener estado local
      }
    };
    poll();
    pollTimer = setInterval(poll, 1500);
  };

  if (isConfigured) {
    // Fallback REST polling: mantiene Streamlabs/OBS funcionando aunque gstatic esté bloqueado.
    startRestPolling();

    // Carga dinámica: si gstatic falla (Streamlabs/offline), la app sigue en modo local + polling REST.
    (async () => {
      try {
        const [appMod, authMod, dbMod] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
          import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js')
        ]);
        const app = appMod.initializeApp(FIREBASE_CONFIG);
        const auth = authMod.getAuth(app);
        db = dbMod.getDatabase(app);
        fb = { ref: dbMod.ref, update: dbMod.update, runTransaction: dbMod.runTransaction };
        matchRef = dbMod.ref(db, `matches/${matchId}`);

        authMod.signInAnonymously(auth)
          .then(() => {
            sdkConnected = true;
            stopPolling();
            onStatusChange?.('cloud');
            // Reconciliar: subir estado local por si hubo cambios antes de conectar.
            const local = safeParse(localStorage.getItem(`futbol_state_${matchId}`));
            if (local && matchRef && fb.update) fb.update(matchRef, local).catch(() => {});
          })
          .catch(() => {
            // Sin auth no hay writes SDK, pero el polling REST (lectura pública) mantiene la salida al día.
            authFailed = true;
            onStatusChange?.('auth-error');
          });

        dbMod.onValue(matchRef, (snap) => {
          const data = snap.val();
          if (data) onRemoteUpdate(data, 'cloud');
        }, () => onStatusChange?.('permission-denied'));
      } catch (err) {
        console.warn('Firebase SDK no disponible, usando polling REST/local:', err);
        onStatusChange?.('local');
      }
    })();
  }

  localChannel.onmessage = (e) => onRemoteUpdate(e.data, 'local');

  return {
    operatorId,
    get isCloudActive() { return Boolean(matchRef); },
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

      if (matchRef && fb.update) {
        fb.update(matchRef, payload).catch(() => onStatusChange?.('pin-rejected'));
      } else if (isConfigured) {
        // Sin SDK (ej. Streamlabs): escribir por REST (requiere reglas que permitan el write).
        const base = (FIREBASE_CONFIG.databaseURL || '').replace(/\/$/, '');
        if (base) {
          fetch(`${base}/matches/${encodeURIComponent(matchId)}.json`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }).catch(() => {});
        }
      }
      return nextLog;
    },
    atomicIncrement(field, delta, min = 0, max = 99) {
      if (!matchRef || !fb.runTransaction || !fb.ref) {
        // Fallback REST: read-modify-write (best-effort, sin transacción).
        const base = (FIREBASE_CONFIG.databaseURL || '').replace(/\/$/, '');
        if (!base) return;
        fetch(`${base}/matches/${encodeURIComponent(matchId)}/${encodeURIComponent(field)}.json`, { cache: 'no-store' })
          .then(r => r.ok ? r.json() : null)
          .then((val) => {
            const cur = typeof val === 'number' ? val : 0;
            const next = Math.min(max, Math.max(min, cur + delta));
            return fetch(`${base}/matches/${encodeURIComponent(matchId)}.json`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ [field]: next, _ts: Date.now() })
            });
          }).catch(() => {});
        return;
      }
      fb.runTransaction(fb.ref(db, `matches/${matchId}/${field}`), (val) => {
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