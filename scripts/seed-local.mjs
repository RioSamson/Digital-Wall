import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
import { getFirestore } from "firebase-admin/firestore";
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8081" || process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099") throw new Error("Local emulator required");
initializeApp({ projectId: "demo-digital-wall" });
await getFirestore().doc("Themes/local-forest").set({ Name: "Forest", background_img: "/local-forest.png", topAreaName: "Sky", centerAreaName: "Trees", bottomAreaName: "Forest floor", aiPrompts: "A woodland illustration", onlyReviewedDrawings: true, coordinates: [
  {area:"top",x:25,y:20},{area:"top",x:70,y:20},{area:"center",x:30,y:50},{area:"center",x:70,y:50},{area:"bottom",x:25,y:80},{area:"bottom",x:75,y:80}
] });
if (existsSync(new URL("../admin/", import.meta.url))) {
  const password = randomBytes(32).toString("base64url");
  let uid = "local-dashboard-admin";
  const auth = getAuth();
  try { const user = await auth.getUserByEmail("dashboard@example.invalid"); uid = user.uid; await auth.updateUser(uid, { password }); }
  catch (error) { if (error.code !== "auth/user-not-found") throw error; await auth.createUser({ uid, email: "dashboard@example.invalid", password }); }
  await auth.setCustomUserClaims(uid, { admin: true });
  writeFileSync(new URL("../admin/.env.local", import.meta.url), `VITE_USE_EMULATORS=true\nVITE_LOCAL_ADMIN_EMAIL=dashboard@example.invalid\nVITE_LOCAL_ADMIN_PASSWORD=${password}\n`, { mode: 0o600 });
}
console.log("Local test data ready");
