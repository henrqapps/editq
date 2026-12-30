import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const statusEl = () => document.getElementById("auth-status");
const setStatus = (message) => { if (statusEl()) statusEl().textContent = message; };
const validConfig = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("COLE_")
  && firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("SEU_");

let auth = null;
let currentUser = null;
window.EditQAuth = { currentUser: null, signOut: async () => { if (auth) await signOut(auth); } };

function downloadAfterLogin() {
  window.closeAuth?.();
  const processing = document.getElementById("processing-modal");
  if (processing?.classList.contains("show")) {
    window.updateProcessingAccess?.();
    return;
  }
  if (typeof window.downloadProcessedFile === "function") window.downloadProcessedFile();
}

if (validConfig) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    const google = new GoogleAuthProvider();

    document.getElementById("google-login")?.addEventListener("click", async () => {
      try { await signInWithPopup(auth, google); }
      catch (e) { setStatus("Falha no login Google: " + e.message); }
    });
    document.getElementById("email-login")?.addEventListener("click", async () => {
      try {
        const email = document.getElementById("auth-email").value.trim();
        const password = document.getElementById("auth-password").value;
        await signInWithEmailAndPassword(auth, email, password);
      } catch (e) { setStatus("Não foi possível entrar: " + e.message); }
    });
    document.getElementById("email-signup")?.addEventListener("click", async () => {
      try {
        const email = document.getElementById("auth-email").value.trim();
        const password = document.getElementById("auth-password").value;
        await createUserWithEmailAndPassword(auth, email, password);
      } catch (e) { setStatus("Não foi possível criar a conta: " + e.message); }
    });
    onAuthStateChanged(auth, async (user) => {
      const wasSignedOut = !currentUser;
      currentUser = user;
      window.EditQAuth.currentUser = user;
      if (user) window.migrateGuestHistory?.(user.uid);
      window.renderAccount?.();
      window.updateProcessingAccess?.();
      if (user) {
        setStatus("Conta autenticada: " + user.email + ". Seu download será liberado.");
        if (wasSignedOut && document.getElementById("auth-modal")?.classList.contains("show")) {
          downloadAfterLogin();
        }
      } else {
        setStatus("Entre com Google ou e-mail para liberar downloads.");
      }
    });
  } catch (e) {
    console.error(e);
    setStatus("Erro ao iniciar Firebase: " + e.message);
  }
} else {
  setStatus("Firebase ainda não configurado. Preencha firebase-config.js e ative os provedores Google e E-mail/Senha no console Firebase.");
  ["google-login","email-login","email-signup"].forEach(id => {
    document.getElementById(id)?.addEventListener("click", () => setStatus("Configure primeiro firebase-config.js e habilite o provedor de login no Firebase."));
  });
}

window.EditQAuth.currentUser = currentUser;
