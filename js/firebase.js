/**
 * Couche Firebase optionnelle pour L'Archipel de l'IA
 * Sans configuration → localStorage. Avec config → sync cloud.
 */
const FirebaseLayer = (function () {
  let clientPromise = null;

  function readConfig() {
    const c = window.__ARCHIPEL_FIREBASE__;
    if (!c || !c.apiKey || !c.projectId || !c.appId) return null;
    return {
      apiKey: c.apiKey,
      authDomain: c.authDomain || `${c.projectId}.firebaseapp.com`,
      projectId: c.projectId,
      storageBucket: c.storageBucket || `${c.projectId}.appspot.com`,
      messagingSenderId: c.messagingSenderId || "",
      appId: c.appId,
    };
  }

  function status() {
    return readConfig() ? "cloud" : "local";
  }

  async function connect() {
    const config = readConfig();
    if (!config) return null;

    if (!window.firebase && !window.__firebase_app__) {
      await loadScript("https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js");
      await loadScript("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth-compat.js");
      await loadScript("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore-compat.js");
    }

    const app = firebase.initializeApp(config);
    const auth = firebase.auth();
    if (!auth.currentUser) {
      await auth.signInAnonymously();
    }
    const db = firebase.firestore();

    return {
      async saveParticipant(p) {
        const id = `${p.code}_${p.pinHash}`;
        await db.collection("participants").doc(id).set({ ...p }, { merge: true });
      },
      async loadParticipant(code, pinHash) {
        const snap = await db.collection("participants").doc(`${code}_${pinHash}`).get();
        return snap.exists ? snap.data() : null;
      },
      async saveSessionMeta(sessionId, meta) {
        await db.collection("sessions").doc(sessionId).set(meta, { merge: true });
      },
      async listSessionProgress(sessionId) {
        const snap = await db
          .collection("participants")
          .where("sessionId", "==", sessionId)
          .get();
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            code: data.code,
            updatedAt: data.updatedAt,
            islandsDone: countDone(data.islandProgress),
            levels: data.competenceLevels || {},
            j30: !!data.j30,
          };
        });
      },
    };
  }

  function countDone(progress) {
    if (!progress) return 0;
    return Object.values(progress).filter((p) => p && p.status === "done").length;
  }

  function getClient() {
    if (!clientPromise) {
      clientPromise = connect().catch((err) => {
        console.warn("[Archipel] Firebase indisponible, mode local:", err);
        return null;
      });
    }
    return clientPromise;
  }

  async function cloudSave(p) {
    const c = await getClient();
    if (!c) return false;
    await c.saveParticipant(p);
    return true;
  }

  async function cloudLoad(code, pinHash) {
    const c = await getClient();
    if (!c) return null;
    return c.loadParticipant(code, pinHash);
  }

  async function cloudSessionProgress(sessionId) {
    const c = await getClient();
    if (!c) return [];
    return c.listSessionProgress(sessionId);
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function hashPin(pin) {
    const data = new TextEncoder().encode(`archipel:${pin}`);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    let out = "";
    for (let i = 0; i < 6; i++) out += alphabet[bytes[i] % alphabet.length];
    return out;
  }

  return {
    status,
    cloudSave,
    cloudLoad,
    cloudSessionProgress,
    hashPin,
    makeCode,
  };
})();
