/**
 * Couche Firebase optionnelle pour L'Archipel de l'IA
 * --------------------------------------------------
 * Sans configuration → tout reste en localStorage (démo / offline).
 * Avec config → sync cloud (reprise multi-appareils).
 *
 * Console Firebase :
 *   1. Créer un projet
 *   2. Activer Authentication → Anonymous
 *   3. Activer Firestore (mode production) + coller les règles de firestore.rules
 *   4. Ajouter une app Web et copier la config
 *
 * Dans index.html, avant app.js, définir :
 *   window.__ARCHIPEL_FIREBASE__ = {
 *     apiKey: "...",
 *     authDomain: "...",
 *     projectId: "...",
 *     storageBucket: "...",
 *     messagingSenderId: "...",
 *     appId: "..."
 *   };
 *
 * Modèle de données :
 *   participants/{CODE}_{pinHash}  → document participant (jamais le PIN en clair)
 *   sessions/{sessionId}           → métadonnées de session + liste anonymisée (vue formateur)
 *
 * Règles de sécurité recommandées : voir firebase/firestore.rules (copié du projet Drive)
 */

// Exposé sur window pour être accessible depuis app.js (scripts classiques séparés)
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

  async function connect() {
    const config = readConfig();
    if (!config) return null;

    // Chargement dynamique du SDK (CDN) pour rester sans build
    if (!window.firebase || !window.firebase.app) {
      await loadScript("https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js");
      await loadScript("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth-compat.js");
      await loadScript("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore-compat.js");
    }

    // Réutiliser l'app si déjà initialisée (évite l'erreur "already exists")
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
        const id = `${p.code}_${p.pinHash}`;
        await db.collection("participants").doc(id).set({ ...p }, { merge: true });
        // Miroir formateur (sans pinHash) pour liste de session
        if (p.sessionId && p.code) {
          const oral =
            p.adaptation && p.adaptation.oralShare != null
              ? p.adaptation.oralShare
              : null;
          const profile = (p.adaptation && p.adaptation.profile) || {};
          const roster = {
            code: p.code,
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
            .doc(p.code)
            .set(roster, { merge: true });
        }
      },
      async loadParticipant(code, pinHash) {
        const snap = await db.collection("participants").doc(`${code}_${pinHash}`).get();
        return snap.exists ? snap.data() : null;
      },
      async saveSessionMeta(sessionId, meta) {
        await db.collection("sessions").doc(sessionId).set(meta, { merge: true });
      },
      async listSessionProgress(sessionId) {
        // Préférer le miroir roster (léger, sans pinHash)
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
        // Repli : query participants filtrée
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

  /** Hash PIN côté client (SHA-256) — le PIN n'est jamais stocké en clair */
  async function hashPin(pin) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error(
        "Crypto indisponible : ouvrez l'app en HTTPS (ou localhost). Le hachage du PIN est requis."
      );
    }
    const data = new TextEncoder().encode(`archipel:${pin}`);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  }

  return {
    status,
    cloudSave,
    cloudLoad,
    cloudSessionProgress,
    hashPin,
    makeCode,
    readConfig,
  };
})();

// Alias global pour scripts classiques (au cas où)
var FirebaseLayer = window.FirebaseLayer;
