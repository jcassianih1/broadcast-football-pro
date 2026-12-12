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
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

export function createSyncEngine(matchId, onRemoteUpdate) {
  const localChannel = new BroadcastChannel(`futbol_pro_${matchId}`);
  const isConfigured = FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.apiKey !== "TU_API_KEY_AQUI";
  let dbRef = null;

  if (isConfigured) {
    try {
      const app = initializeApp(FIREBASE_CONFIG);
      const db = getDatabase(app);
      dbRef = ref(db, `matches/${matchId}`);
      onValue(dbRef, (snapshot) => {
        const data = snapshot.val();
        if (data) onRemoteUpdate(data, 'cloud');
      });
    } catch (err) {
      console.warn("Error iniciando Firebase, usando modo local:", err);
    }
  }

  localChannel.onmessage = (e) => onRemoteUpdate(e.data, 'local');

  return {
    isCloudActive: Boolean(dbRef),
    pushState(state) {
      const payload = { ...state, _updatedAt: Date.now() };
      localStorage.setItem(`futbol_state_${matchId}`, JSON.stringify(payload));
      localChannel.postMessage(payload);
      if (dbRef) {
        set(dbRef, payload).catch((e) => console.error("Error sync nube:", e));
      }
    },
    loadInitial() {
      const saved = localStorage.getItem(`futbol_state_${matchId}`);
      return saved ? JSON.parse(saved) : null;
    }
  };
}

