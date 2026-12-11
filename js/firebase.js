/**
 * Couche Firebase — L'Archipel de l'IA
 * ------------------------------------
 * Participants (apprenants) : auth anonyme + accessKey SHA-256(prénom|session|PIN)
 * Formateurs : Auth email/mot de passe + profil trainers/{uid}
 * Sessions : sessions/{code} créées uniquement par un formateur connecté
 * Code démo public : ESSAI (parcours restreint côté app)
 */

window.FirebaseLayer = (function () {
  let clientPromise = null;
  let authPromise = null;
  const DEMO_CODE = "ESSAI";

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

  function normalizeSessionCode(s) {
    return String(s || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9\-]/g, "")
      .slice(0, 24);
  }

  async function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error(
        "Crypto indisponible : ouvrez l'app en HTTPS (ou localhost)."
      );
    }
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function hashAccessKey(prenom, sessionId, pin) {
    const p = normalizePart(prenom);
    const s = normalizePart(sessionId || DEMO_CODE) || DEMO_CODE.toLowerCase();
    const pinStr = String(pin || "").trim();
    if (!p) throw new Error("Prénom requis pour identifier le parcours.");
    if (pinStr.length < 4) throw new Error("PIN : 4 à 6 chiffres requis.");
    return sha256Hex(`archipel:v2|${p}|${s}|${pinStr}`);
  }

  async function hashPin(pin) {
    return sha256Hex(`archipel:${String(pin || "").trim()}`);
  }

  function makeCode(len) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const n = len || 6;
    const bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  }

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

  function isDemoCode(code) {
    return normalizeSessionCode(code) === DEMO_CODE;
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

  async function ensureFirebase() {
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
    try {
      if (!firebase.apps || !firebase.apps.length) {
        firebase.initializeApp(config);
      }
    } catch (e) {
      try {
        firebase.initializeApp(config);
      } catch (e2) {}
    }
    return {
      auth: firebase.auth(),
      db: firebase.firestore(),
    };
  }

  /** Client apprenant : auth anonyme (ou conserve un formateur déjà connecté) */
  async function connect() {
    const fb = await ensureFirebase();
    if (!fb) return null;
    const { auth, db } = fb;
    if (!auth.currentUser) {
      await auth.signInAnonymously();
    }
    return buildDbApi(db, auth);
  }

  function buildDbApi(db, auth) {
    return {
      auth,
      db,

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

      async getSession(sessionId) {
        const id = normalizeSessionCode(sessionId);
        if (!id) return null;
        if (id === DEMO_CODE) {
          return {
            code: DEMO_CODE,
            label: "Démo publique",
            active: true,
            isDemo: true,
            maxDiscoveryItems: 4,
            allowedIslands: ["comprendre"],
            trainerEmail: null,
            trainerName: "Archipel IA",
          };
        }
        const snap = await db.collection("sessions").doc(id).get();
        if (!snap.exists) return null;
        return Object.assign({ code: id }, snap.data());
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

  // ---------- Auth formateur ----------
  async function getAuth() {
    const fb = await ensureFirebase();
    if (!fb) return null;
    return fb.auth;
  }

  function currentTrainerUser() {
    if (!window.firebase || !firebase.auth) return null;
    const u = firebase.auth().currentUser;
    if (!u || u.isAnonymous) return null;
    return u;
  }

  async function registerTrainer(email, password, displayName) {
    const fb = await ensureFirebase();
    if (!fb) throw new Error("Firebase non configuré.");
    const { auth, db } = fb;
    const cred = await auth.createUserWithEmailAndPassword(
      String(email).trim(),
      String(password)
    );
    const user = cred.user;
    if (displayName) {
      try {
        await user.updateProfile({ displayName: String(displayName).trim() });
      } catch (e) {}
    }
    const profile = {
      email: user.email,
      displayName: String(displayName || "").trim() || user.email,
      createdAt: new Date().toISOString(),
      uid: user.uid,
    };
    await db.collection("trainers").doc(user.uid).set(profile, { merge: true });
    return profile;
  }

  async function loginTrainer(email, password) {
    const fb = await ensureFirebase();
    if (!fb) throw new Error("Firebase non configuré.");
    const cred = await fb.auth.signInWithEmailAndPassword(
      String(email).trim(),
      String(password)
    );
    const user = cred.user;
    const snap = await fb.db.collection("trainers").doc(user.uid).get();
    if (snap.exists) return snap.data();
    const profile = {
      email: user.email,
      displayName: user.displayName || user.email,
      createdAt: new Date().toISOString(),
      uid: user.uid,
    };
    await fb.db.collection("trainers").doc(user.uid).set(profile, { merge: true });
    return profile;
  }

  async function logoutTrainer() {
    const fb = await ensureFirebase();
    if (!fb) return;
    await fb.auth.signOut();
    // Repasse en anonyme pour les apprenants
    try {
      await fb.auth.signInAnonymously();
    } catch (e) {}
    clientPromise = null;
  }

  async function getTrainerProfile() {
    const user = currentTrainerUser();
    if (!user) return null;
    const fb = await ensureFirebase();
    if (!fb) return null;
    const snap = await fb.db.collection("trainers").doc(user.uid).get();
    if (snap.exists) return snap.data();
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.email,
    };
  }

  async function createSession({ label, code, maxParticipants }) {
    const user = currentTrainerUser();
    if (!user) throw new Error("Connectez-vous en formateur pour créer une session.");
    const fb = await ensureFirebase();
    if (!fb) throw new Error("Firebase non configuré.");
    let sessionCode = normalizeSessionCode(code) || makeCode(6);
    if (sessionCode === DEMO_CODE) {
      throw new Error("Le code ESSAI est réservé à la démo publique.");
    }
    const existing = await fb.db.collection("sessions").doc(sessionCode).get();
    if (existing.exists) {
      const data = existing.data() || {};
      if (data.trainerId && data.trainerId !== user.uid) {
        throw new Error("Ce code session est déjà utilisé. Choisissez-en un autre.");
      }
    }
    const profile = await getTrainerProfile();
    const meta = {
      code: sessionCode,
      label: String(label || sessionCode).trim(),
      trainerId: user.uid,
      trainerEmail: (profile && profile.email) || user.email || "",
      trainerName:
        (profile && profile.displayName) || user.displayName || user.email || "",
      active: true,
      isDemo: false,
      maxParticipants: maxParticipants || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await fb.db.collection("sessions").doc(sessionCode).set(meta, { merge: true });
    return meta;
  }

  async function listMySessions() {
    const user = currentTrainerUser();
    if (!user) return [];
    const fb = await ensureFirebase();
    if (!fb) return [];
    const snap = await fb.db
      .collection("sessions")
      .where("trainerId", "==", user.uid)
      .get();
    return snap.docs.map((d) => Object.assign({ code: d.id }, d.data()));
  }

  async function setSessionActive(sessionCode, active) {
    const user = currentTrainerUser();
    if (!user) throw new Error("Non connecté.");
    const fb = await ensureFirebase();
    const id = normalizeSessionCode(sessionCode);
    const ref = fb.db.collection("sessions").doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data().trainerId !== user.uid) {
      throw new Error("Session introuvable ou non autorisée.");
    }
    await ref.set(
      { active: !!active, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  }

  /**
   * Valide un code session pour un apprenant.
   * ESSAI → toujours OK (démo).
   * Sinon doit exister, active, non expirée.
   */
  async function validateSessionForLearner(sessionCode) {
    const id = normalizeSessionCode(sessionCode) || DEMO_CODE;
    if (id === DEMO_CODE) {
      return {
        ok: true,
        session: {
          code: DEMO_CODE,
          label: "Démo publique",
          active: true,
          isDemo: true,
          maxDiscoveryItems: 4,
          allowedIslands: ["comprendre"],
          trainerEmail: null,
          trainerName: "Archipel IA",
        },
      };
    }
    const c = await getClient();
    if (!c) {
      // Mode local sans Firebase : on accepte tout (dev)
      return {
        ok: true,
        session: {
          code: id,
          label: id,
          active: true,
          isDemo: false,
          trainerEmail: null,
        },
        localFallback: true,
      };
    }
    const session = await c.getSession(id);
    if (!session) {
      return {
        ok: false,
        error:
          "Code session inconnu. Demandez le code à votre formateur (ou utilisez ESSAI pour la démo).",
      };
    }
    if (session.active === false) {
      return {
        ok: false,
        error: "Cette session est désactivée. Contactez votre formateur.",
      };
    }
    if (session.expiresAt) {
      const exp = new Date(session.expiresAt).getTime();
      if (!isNaN(exp) && Date.now() > exp) {
        return {
          ok: false,
          error: "Cette session a expiré. Contactez votre formateur.",
        };
      }
    }
    return { ok: true, session };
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

  async function getSessionInfo(sessionId) {
    const c = await getClient();
    if (!c) {
      if (isDemoCode(sessionId)) {
        return {
          code: DEMO_CODE,
          isDemo: true,
          maxDiscoveryItems: 4,
          allowedIslands: ["comprendre"],
          label: "Démo publique",
        };
      }
      return null;
    }
    return c.getSession(sessionId);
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
    normalizeSessionCode,
    readConfig,
    DEMO_CODE,
    isDemoCode,
    // Formateur
    registerTrainer,
    loginTrainer,
    logoutTrainer,
    currentTrainerUser,
    getTrainerProfile,
    createSession,
    listMySessions,
    setSessionActive,
    validateSessionForLearner,
    getSessionInfo,
  };
})();

var FirebaseLayer = window.FirebaseLayer;
