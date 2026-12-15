import { FIREBASE_CONFIG } from '../../firebase-config.js';
import { OVERLAY_CATALOG } from '../../overlays/registry.js';
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInAnonymously,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  remove,
  onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
export const auth = getAuth(app);
export const db = getDatabase(app);

export function generateSecretId(prefix = 'ovl', bytesLen = 12) {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  const hex = Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    return await signInWithPopup(auth, provider);
  } catch (err) {
    // Fallback para navegadores integrados / móvil donde popup es bloqueado.
    if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
      return await signInWithRedirect(auth, provider);
    }
    throw err;
  }
}

export function logoutUser() {
  return signOut(auth);
}

export function watchGoogleUser(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user || user.isAnonymous) {
      callback(null, false);
      return;
    }
    let isAdmin = false;
    try {
      const adminSnap = await get(ref(db, `admins/${user.uid}`));
      isAdmin = adminSnap.val() === true;
    } catch {
      isAdmin = false;
    }
    callback(user, isAdmin);
  });
}

// --- GESTIÓN DE ADMINISTRADORES Y BIBLIOTECA OFICIAL DE ESCUDOS ---
export async function claimOrAddAdmin(targetUid) {
  await set(ref(db, `admins/${targetUid}`), true);
}

export async function addOfficialShield(shieldObj) {
  const id = generateSecretId('shd', 8);
  await set(ref(db, `official_shields/${id}`), {
    id,
    name: shieldObj.name.trim(),
    category: shieldObj.category || 'Clubes',
    dataUrl: shieldObj.dataUrl,
    createdAt: Date.now()
  });
  return id;
}

export async function deleteOfficialShield(shieldId) {
  await remove(ref(db, `official_shields/${shieldId}`));
}

export function subscribeOfficialShields(callback) {
  return onValue(ref(db, 'official_shields'), (snap) => {
    const val = snap.val() || {};
    callback(Object.values(val).sort((a, b) => a.name.localeCompare(b.name)));
  });
}

export async function addUserPrivateShield(uid, shieldObj) {
  const id = generateSecretId('ushd', 8);
  await set(ref(db, `users/${uid}/shields/${id}`), {
    id,
    name: shieldObj.name.trim(),
    dataUrl: shieldObj.dataUrl,
    createdAt: Date.now()
  });
  return id;
}

export async function deleteUserPrivateShield(uid, shieldId) {
  await remove(ref(db, `users/${uid}/shields/${shieldId}`));
}

// --- CREACIÓN, DUPLICACIÓN Y BORRADO DE OVERLAYS ---
export async function createOverlayInstance(uid, type, customTitle = null, overrideData = null, overrideLayout = null) {
  const template = OVERLAY_CATALOG[type];
  if (!template) throw new Error(`Tipo de overlay desconocido: ${type}`);

  const overlayId = generateSecretId('ovl', 12);
  const controlKey = generateSecretId('key', 16);
  const title = customTitle || template.name;

  const payload = {
    id: overlayId,
    ownerUid: uid,
    type,
    title,
    layout: structuredClone(overrideLayout || template.defaultLayout),
    data: structuredClone(overrideData || template.defaultData),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  await set(ref(db, `overlay_keys/${overlayId}`), { ownerUid: uid, key: controlKey });
  await set(ref(db, `overlays/${overlayId}`), payload);
  await set(ref(db, `users/${uid}/myOverlays/${overlayId}`), {
    id: overlayId,
    type,
    title,
    controlKey,
    createdAt: payload.createdAt
  });

  return { overlayId, controlKey, payload };
}

export async function createBatchOverlays(uid, selectedTypes) {
  const created = [];
  for (const type of selectedTypes) {
    const res = await createOverlayInstance(uid, type);
    created.push(res);
  }
  return created;
}

export async function duplicateOverlayInstance(uid, sourceOverlayId) {
  const snap = await get(ref(db, `overlays/${sourceOverlayId}`));
  const source = snap.val();
  if (!source) throw new Error('No se encontró el overlay original.');
  return createOverlayInstance(
    uid,
    source.type,
    `${source.title} (Copia)`,
    source.data,
    source.layout
  );
}

export async function deleteOverlayInstance(uid, overlayId) {
  await remove(ref(db, `users/${uid}/myOverlays/${overlayId}`));
  await remove(ref(db, `overlays/${overlayId}`));
  await remove(ref(db, `overlay_keys/${overlayId}`));
}

// --- APLICAR "PARTIDO ACTIVO" A OVERLAYS SELECCIONADOS ---
export async function applyActiveMatchToOverlays(activeMatch, targetOverlayIds) {
  const teamPatch = {
    homeCode: activeMatch.homeCode || 'LOCAL',
    awayCode: activeMatch.awayCode || 'VISITA',
    homeC1: activeMatch.homeC1 || '#1d4ed8',
    homeC2: activeMatch.homeC2 || '#ffffff',
    awayC1: activeMatch.awayC1 || '#dc2626',
    awayC2: activeMatch.awayC2 || '#ffffff',
    homeLogo: activeMatch.homeLogo || '',
    awayLogo: activeMatch.awayLogo || '',
    tournament: activeMatch.tournament || '',
    tournamentName: activeMatch.tournament || '',
    venue: activeMatch.venue || '',
    stadium: activeMatch.venue || ''
  };

  for (const ovlId of targetOverlayIds) {
    const snap = await get(ref(db, `overlays/${ovlId}`));
    const current = snap.val();
    if (!current || !current.data) continue;

    const mergedData = { ...current.data };
    for (const [k, v] of Object.entries(teamPatch)) {
      if (k in mergedData) mergedData[k] = v;
    }
    await update(ref(db, `overlays/${ovlId}`), {
      data: mergedData,
      updatedAt: Date.now()
    });
  }
}

// --- ESCENAS COMBINADAS (SUB-ESCENAS PARA STREAMLABS MOBILE) ---
export async function createCombinedScene(uid, title, overlayEntries) {
  const sceneId = generateSecretId('scn', 12);
  const controlKey = generateSecretId('skey', 16);

  const subScenes = {
    previa: { label: 'Previa del Partido', items: {} },
    partido: { label: 'Partido en Vivo', items: {} },
    entretiempo: { label: 'Entretiempo', items: {} },
    postpartido: { label: 'Postpartido', items: {} },
    penales: { label: 'Tanda de Penales', items: {} }
  };

  for (const entry of overlayEntries) {
    const tpl = OVERLAY_CATALOG[entry.type];
    const defaults = (tpl && tpl.defaultSubScenes) || ['partido'];
    for (const scKey of Object.keys(subScenes)) {
      subScenes[scKey].items[entry.id] = {
        overlayId: entry.id,
        enabled: defaults.includes(scKey),
        overridePos: false,
        x: 50,
        y: 50,
        scale: 100
      };
    }
  }

  const scenePayload = {
    id: sceneId,
    ownerUid: uid,
    title: title || 'Escena Streamlabs Principal',
    activeSubScene: 'partido',
    transitionOnSwitch: true,
    subScenes,
    createdAt: Date.now()
  };

  await set(ref(db, `scene_keys/${sceneId}`), { ownerUid: uid, key: controlKey });
  await set(ref(db, `scenes/${sceneId}`), scenePayload);
  await set(ref(db, `users/${uid}/myScenes/${sceneId}`), {
    id: sceneId,
    title: scenePayload.title,
    controlKey,
    createdAt: scenePayload.createdAt
  });

  return { sceneId, controlKey, scenePayload };
}

// --- CONEXIÓN DIRECTA POR LINK ÚNICO (SIN LOGIN GOOGLE PARA NARRADORES) ---
export async function connectControlSession(kind, resourceId, secretKey) {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
  const uid = auth.currentUser.uid;
  const sessionPath = kind === 'scene'
    ? `scene_sessions/${resourceId}/${uid}`
    : `control_sessions/${resourceId}/${uid}`;

  await set(ref(db, sessionPath), { key: secretKey, connectedAt: Date.now() });
}

export function subscribeOverlay(overlayId, callback) {
  return onValue(ref(db, `overlays/${overlayId}`), (snap) => {
    callback(snap.val());
  });
}

export async function updateOverlayState(overlayId, dataPatch, layoutPatch = null) {
  const updates = { updatedAt: Date.now() };
  if (dataPatch) {
    for (const [k, v] of Object.entries(dataPatch)) {
      updates[`data/${k}`] = v;
    }
  }
  if (layoutPatch) {
    for (const [k, v] of Object.entries(layoutPatch)) {
      updates[`layout/${k}`] = v;
    }
  }
  await update(ref(db, `overlays/${overlayId}`), updates);
}
