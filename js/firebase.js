/**
 * Couche Firebase optionnelle pour L'Archipel de l'IA
 * --------------------------------------------------
 * Sans configuration → tout reste en localStorage (démo / offline).
 * Avec config → sync cloud (reprise multi-appareils).
 *
 * Identifiant participant (v2) :
 *   accessKey = SHA-256( "archipel:v2|" + prenomNorm + "|" + sessionNorm + "|" + pin )
 *   Document Firestore : participants/{accessKey}
 *   → deux apprenants même session + même PIN mais prénoms différents = 2 parcours distincts.
 *   PIN jamais stocké en clair.
 *
 * Rétrocompat (v1) : participants/{CODE6}_{pinHash} encore lisible.
 */

window.FirebaseLayer = (function () {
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

  function normalizePart(s) {
    return String(s || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
  }

  async function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error(
        "Crypto indisponible : ouvrez l'app en HTTPS (ou localhost). Le hachage est requis."
      );
    }
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  /** Clé d'accès stable : prénom + code session + PIN */
  async function hashAccessKey(prenom, sessionId, pin) {
    const p = normalizePart(prenom);
    const s = normalizePart(sessionId || "demo") || "demo";
    const pinStr = String(pin || "").trim();
    if (!p) throw new Error("Prénom requis pour identifier le parcours.");
    if (pinStr.length < 4) throw new Error("PIN : 4 à 6 chiffres requis.");
    return sha256Hex(`archipel:v2|${p}|${s}|${pinStr}`);
  }

  /** Ancien hash PIN seul (rétrocompat lecture) */
  async function hashPin(pin) {
    return sha256Hex(`archipel:${String(pin || "").trim()}`);
  }

  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  }

  /** Code court affiché (6 car.) dérivé de l'accessKey — stable pour un même parcours */
  function shortCodeFromAccessKey(accessKey) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    if (!accessKey || accessKey.length < 12) return makeCode();
    let out = "";
    for (let i = 0; i < 6; i++) {
      const byte = parseInt(accessKey.substr(i * 2, 2), 16);
      out += alphabet[byte % alphabet.length];
    }
    return out;
  }

  async function connect() {
    const config = readConfig();
    if (!config) return null;

    if (!window.firebase || !window.firebase.app) {
      await loadScript(
        "https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js"
      );
      await loadScript(
        "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth-compat.js"
      );
      await loadScript(
        "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore-compat.js"
      );
    }

    var app;
    try {
      app =
        firebase.apps && firebase.apps.length
          ? firebase.app()
          : firebase.initializeApp(config);
    } catch (e) {
      app = firebase.initializeApp(config);
    }
    const auth = firebase.auth();
    if (!auth.currentUser) {
      await auth.signInAnonymously();
    }
    const db = firebase.firestore();

    return {
      async saveParticipant(p) {
        const id = p.accessKey || `${p.code}_${p.pinHash}`;
        if (!id) throw new Error("Identifiant participant manquant (accessKey).");
        await db
          .collection("participants")
          .doc(id)
          .set({ ...p }, { merge: true });
        if (p.sessionId && (p.code || p.accessKey)) {
          const oral =
            p.adaptation && p.adaptation.oralShare != null
              ? p.adaptation.oralShare
              : null;
          const profile = (p.adaptation && p.adaptation.profile) || {};
          const rosterId = p.code || String(p.accessKey).slice(0, 12);
          const roster = {
            code: p.code || rosterId,
            accessKeyPrefix: p.accessKey ? String(p.accessKey).slice(0, 12) : "",
            sessionId: p.sessionId,
            updatedAt: p.updatedAt || new Date().toISOString(),
            islandsDone: countDone(p.islandProgress),
            levels: p.competenceLevels || {},
            j30: !!p.j30,
            oralShare: oral,
            metier:
              (profile.quotidien_metier && profile.quotidien_metier.profile) ||
              "",
            frein:
              (profile.rapport_blocage && profile.rapport_blocage.profile) ||
              "",
            attente:
              (profile.objectif_attente && profile.objectif_attente.profile) ||
              "",
          };
          await db
            .collection("sessions")
            .doc(String(p.sessionId))
            .collection("roster")
            .doc(rosterId)
            .set(roster, { merge: true });
        }
      },

      async loadByAccessKey(accessKey) {
        if (!accessKey) return null;
        const snap = await db
          .collection("participants")
          .doc(String(accessKey))
          .get();
        return snap.exists ? snap.data() : null;
      },

      /** Rétrocompat v1 : CODE6_pinHash */
      async loadParticipant(code, pinHash) {
        const snap = await db
          .collection("participants")
          .doc(`${code}_${pinHash}`)
          .get();
        return snap.exists ? snap.data() : null;
      },

      async saveSessionMeta(sessionId, meta) {
        await db
          .collection("sessions")
          .doc(sessionId)
          .set(meta, { merge: true });
      },

      async listSessionProgress(sessionId) {
        try {
          const roster = await db
            .collection("sessions")
            .doc(String(sessionId))
            .collection("roster")
            .get();
          if (!roster.empty) {
            return roster.docs.map((d) => d.data());
          }
        } catch (e) {
          console.warn("roster", e);
        }
        const snap = await db
          .collection("participants")
          .where("sessionId", "==", sessionId)
          .get();
        return snap.docs.map((d) => {
          const data = d.data();
          const profile = (data.adaptation && data.adaptation.profile) || {};
          return {
            code: data.code,
            updatedAt: data.updatedAt,
            islandsDone: countDone(data.islandProgress),
            levels: data.competenceLevels || {},
            j30: !!data.j30,
            oralShare:
              data.adaptation && data.adaptation.oralShare != null
                ? data.adaptation.oralShare
                : null,
            metier:
              (profile.quotidien_metier && profile.quotidien_metier.profile) ||
              "",
            frein:
              (profile.rapport_blocage && profile.rapport_blocage.profile) ||
              "",
            attente:
              (profile.objectif_attente && profile.objectif_attente.profile) ||
              "",
          };
        });
      },
    };
  }

  function countDone(progress) {
    if (!progress) return 0;
    return Object.values(progress).filter((p) => p && p.status === "done")
      .length;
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

  async function cloudLoadByAccessKey(accessKey) {
    const c = await getClient();
    if (!c) return null;
    return c.loadByAccessKey(accessKey);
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

  return {
    status,
    cloudSave,
    cloudLoad,
    cloudLoadByAccessKey,
    cloudSessionProgress,
    hashPin,
    hashAccessKey,
    makeCode,
    shortCodeFromAccessKey,
    normalizePart,
    readConfig,
  };
})();

var FirebaseLayer = window.FirebaseLayer;
