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
import { getDatabase, ref, update, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getStorage, ref as sRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

export function createSyncEngine(matchId, onRemotePatch) {
  const localChannel = new BroadcastChannel(`futbol_pro_${matchId}`);
  const isConfigured = FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.apiKey !== "TU_API_KEY_AQUI";
  let db = null;
  let storage = null;
  let matchRef = null;

  if (isConfigured) {
    try {
      const app = initializeApp(FIREBASE_CONFIG);
      db = getDatabase(app);
      storage = getStorage(app);
      matchRef = ref(db, `matches/${matchId}`);
      onValue(matchRef, (snapshot) => {
        const data = snapshot.val();
        if (data) onRemotePatch(data, 'cloud');
      });
    } catch (err) {
      console.warn("Error iniciando Firebase:", err);
    }
  }

  localChannel.onmessage = (e) => onRemotePatch(e.data, 'local');

  return {
    isCloudActive: Boolean(matchRef),
    patchState(partialData) {
      const payload = { ...partialData, _ts: Date.now() };
      const current = JSON.parse(localStorage.getItem(`futbol_state_${matchId}`) || '{}');
      const merged = { ...current, ...payload };
      localStorage.setItem(`futbol_state_${matchId}`, JSON.stringify(merged));
      localChannel.postMessage(merged);
      if (matchRef) {
        update(matchRef, payload).catch((e) => console.error("Error patch nube:", e));
      }
    },
    async uploadVideoToCloud(file) {
      if (!storage) throw new Error("Firebase Storage no configurado.");
      const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileRef = sRef(storage, `videos/${matchId}/${Date.now()}_${cleanName}`);
      await uploadBytes(fileRef, file);
      return await getDownloadURL(fileRef);
    },
    loadInitial() {
      const saved = localStorage.getItem(`futbol_state_${matchId}`);
      return saved ? JSON.parse(saved) : null;
    }
  };
}
