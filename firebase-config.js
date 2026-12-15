// Configuración del proyecto Firebase (plan Spark). No publicar reglas de escritura sin PIN.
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

export const safeStorage = {
  get(store, key, fallback = null) {
    try {
      const val = store.getItem(key);
      return val !== null ? val : fallback;
    } catch {
      return fallback;
    }
  },
  set(store, key, value) {
    try {
      store.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  parseJSON(raw, fallback = null) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
};

export function createSyncEngine(matchId, isReadOnlyOutput, onRemoteUpdate, onStatusChange) {
  const localChannel = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(`futbol_pro_${matchId}`)
    : null;
  const isConfigured = Boolean(
    FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL && !FIREBASE_CONFIG.apiKey.includes('TU_API_KEY')
  );

  let operatorId = safeStorage.get(sessionStorage, 'op_id');
  if (!operatorId) {
    operatorId = 'OP-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    safeStorage.set(sessionStorage, 'op_id', operatorId);
  }

  let db = null;
  let matchRef = null;
  let currentUid = null;
  let sdkConnected = false;
  let operatorAuthorized = false;
  let isRoomOwner = false;
  let fb = null;

  // Diferir el aviso: createSyncEngine todavía no retornó y app.js no asignó `sync`.
  const notifyStatus = (status) => {
    const meta = { operatorId, isRoomOwner };
    Promise.resolve().then(() => onStatusChange?.(status, meta));
  };

  async function authorizeOperator(pin) {
    if (!db || !currentUid || isReadOnlyOutput || !fb) return false;
    notifyStatus('authorizing');

    // match_pins no es legible: la propia escritura determina quién es el creador.
    // Si la sala ya existe y pertenece a otro uid, esta escritura es rechazada.
    try {
      await fb.dbMod.set(fb.dbMod.ref(db, `match_pins/${matchId}`), { ownerUid: currentUid, pin });
      isRoomOwner = true;
    } catch {
      isRoomOwner = false;
    }

    try {
      await fb.dbMod.set(fb.dbMod.ref(db, `operators/${matchId}/${currentUid}`), {
        pin,
        active: true,
        op: operatorId
      });
      operatorAuthorized = true;
      safeStorage.set(sessionStorage, `pin_${matchId}`, pin);
      notifyStatus(sdkConnected ? 'connected' : 'connecting');
      return true;
    } catch {
      operatorAuthorized = false;
      notifyStatus('pin-invalid');
      return false;
    }
  }

  if (isConfigured) {
    notifyStatus('initializing');
    // Carga dinámica: si gstatic está bloqueado (Streamlabs/OBS), el resto de la app sigue vivo.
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
        fb = { authMod, dbMod, auth };
        matchRef = dbMod.ref(db, `matches/${matchId}`);

        dbMod.onValue(dbMod.ref(db, '.info/connected'), (snap) => {
          sdkConnected = Boolean(snap.val());
          if (!sdkConnected) notifyStatus('offline');
          else if (isReadOnlyOutput || operatorAuthorized) notifyStatus('connected');
        });

        dbMod.onValue(matchRef, (snap) => {
          const data = snap.val();
          if (data) {
            safeStorage.set(localStorage, `futbol_state_${matchId}`, JSON.stringify(data));
            onRemoteUpdate(data, 'cloud');
          }
        }, (err) => notifyStatus(`db-error:${err && err.code ? err.code : 'denied'}`));

        if (isReadOnlyOutput) {
          // La salida solo lee: no autentica ni escribe.
          return;
        }

        notifyStatus('authenticating');
        const cred = await authMod.signInAnonymously(auth);
        currentUid = cred.user.uid;

        // La propiedad se confirma en authorizeOperator: match_pins no permite lectura pública.
        const savedPin = safeStorage.get(sessionStorage, `pin_${matchId}`, '1234');
        await authorizeOperator(savedPin);
      } catch (err) {
        const msg = err && err.message ? err.message : 'sdk';
        notifyStatus(`init-error:${msg}`);
      }
    })();
  } else {
    notifyStatus('local-only');
  }

  if (localChannel) {
    localChannel.onmessage = (e) => {
      if (e.data) onRemoteUpdate(e.data, 'local');
    };
  }

  return {
    operatorId,
    get isCloudActive() {
      return Boolean(matchRef && sdkConnected && (isReadOnlyOutput || operatorAuthorized));
    },
    get isRoomOwner() {
      return isRoomOwner;
    },
    authorizeOperator,
    async updateRoomPin(newPin) {
      if (!db || !currentUid || !isRoomOwner || !fb) return false;
      if (typeof newPin !== 'string' || newPin.length < 4 || newPin.length > 12) return false;
      try {
        await fb.dbMod.set(fb.dbMod.ref(db, `match_pins/${matchId}`), { ownerUid: currentUid, pin: newPin });
        await fb.dbMod.set(fb.dbMod.ref(db, `operators/${matchId}/${currentUid}`), {
          pin: newPin,
          active: true,
          op: operatorId
        });
        safeStorage.set(sessionStorage, `pin_${matchId}`, newPin);
        return true;
      } catch {
        return false;
      }
    },
    saveLocalSnapshot(fullState) {
      safeStorage.set(localStorage, `futbol_state_${matchId}`, JSON.stringify(fullState));
      localChannel?.postMessage(fullState);
    },
    patchState(partialData, fullStateSnapshot, logEntry = null, currentLog = []) {
      const nextLog = logEntry
        ? [...currentLog.slice(-14), {
            op: operatorId,
            msg: logEntry,
            at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          }]
        : currentLog;

      const payload = {
        ...partialData,
        ...(logEntry ? { auditLog: nextLog } : {}),
        _ts: Date.now()
      };

      const merged = { ...fullStateSnapshot, ...payload };
      this.saveLocalSnapshot(merged);

      if (this.isCloudActive) {
        fb.dbMod.update(matchRef, payload).catch(() => notifyStatus('permission-denied'));
      }
      return nextLog;
    },
    atomicIncrement(field, delta, min = 0, max = 99) {
      if (!this.isCloudActive || !fb) return;
      fb.dbMod.runTransaction(fb.dbMod.ref(db, `matches/${matchId}/${field}`), (val) => {
        const base = typeof val === 'number' ? val : 0;
        return Math.min(max, Math.max(min, base + delta));
      }).catch(() => notifyStatus('permission-denied'));
    },
    loadInitial() {
      return safeStorage.parseJSON(safeStorage.get(localStorage, `futbol_state_${matchId}`), null);
    }
  };
}
