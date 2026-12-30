import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, query, orderBy, limit, deleteDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const statusEl = () => document.getElementById("auth-status");
const setStatus = (message) => { if (statusEl()) statusEl().textContent = message; };
const validConfig = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("COLE_")
  && firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("SEU_");

let auth = null;
let db = null;
let currentUser = null;
window.EditQAuth = { currentUser: null, signOut: async () => { if (auth) await signOut(auth); } };
const historyCollection = uid => collection(db, "users", uid, "history");
async function saveCloudHistory(item) {
  if (!db || !currentUser) return false;
  const id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  await setDoc(doc(historyCollection(currentUser.uid), id), { ...item, createdAt: Date.now() });
  return true;
}
async function loadCloudHistory() {
  if (!db || !currentUser) return null;
  const snap = await getDocs(query(historyCollection(currentUser.uid), orderBy("createdAt", "desc"), limit(50)));
  return snap.docs.map(d => d.data()).map(x => ({ tool:x.tool||"", input:x.input||"", output:x.output||"", size:x.size||"", date:x.date||new Date(x.createdAt||Date.now()).toISOString() }));
}
async function migrateLocalHistory(uid) {
  if (!db || !uid) return;
  const key = "editq-history-" + uid;
  const marker = doc(db, "users", uid, "metadata", "historyMigration");
  if ((await getDoc(marker)).exists()) return;
  let items = [];
  try { items = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
  for (let i=0;i<items.slice(0,50).length;i++) {
    const item=items[i], stamp=Date.parse(item.date)||Date.now();
    await setDoc(doc(historyCollection(uid), "legacy-"+stamp+"-"+i), { ...item, createdAt:stamp });
  }
  await setDoc(marker, { completed: true, migratedAt: Date.now() });
}
async function clearCloudHistory() {
  if (!db || !currentUser) return;
  const snap = await getDocs(query(historyCollection(currentUser.uid), limit(100)));
  await Promise.all(snap.docs.map(d => deleteDoc(d.ref)));
}
window.EditQHistory = { save: saveCloudHistory, load: loadCloudHistory, migrate: migrateLocalHistory, clear: clearCloudHistory };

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
    db = getFirestore(app);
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
      if (user) {
        try { window.migrateGuestHistory?.(user.uid); await migrateLocalHistory(user.uid); }
        catch (error) { console.warn("Não foi possível sincronizar o histórico com a nuvem.", error); }
      }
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
