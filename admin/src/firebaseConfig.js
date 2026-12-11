import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage, connectStorageEmulator } from "firebase/storage";
const local = import.meta.env.VITE_USE_EMULATORS === "true";
if (local && !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) throw new Error("Local preview requires localhost");
const app = initializeApp(local ? {
  apiKey: "demo-digital-wall-key", projectId: "demo-digital-wall",
  authDomain: "demo-digital-wall.firebaseapp.com", storageBucket: "demo-digital-wall.appspot.com",
} : {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app), db = getFirestore(app), storage = getStorage(app);
export async function initializeSession() {
  if (!local) throw new Error("Configure an authenticated administrator session before using the dashboard");
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8081);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  const credential = await signInWithEmailAndPassword(auth, import.meta.env.VITE_LOCAL_ADMIN_EMAIL, import.meta.env.VITE_LOCAL_ADMIN_PASSWORD);
  const token = await credential.user.getIdTokenResult(true);
  if (token.claims.admin !== true) throw new Error("Administrator access required");
}
export { app, auth, db, storage };
