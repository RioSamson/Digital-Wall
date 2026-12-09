import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage, connectStorageEmulator } from "firebase/storage";

export const localMode = import.meta.env.VITE_USE_EMULATORS === "true";
if (
  localMode &&
  !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
) {
  throw new Error("Firebase emulators require localhost");
}
const config = localMode
  ? {
      apiKey: "demo-digital-wall-key",
      projectId: "demo-digital-wall",
      authDomain: "demo-digital-wall.firebaseapp.com",
      storageBucket: "demo-digital-wall.appspot.com",
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
if (localMode) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8081);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
}
export { app, auth, db, storage };
