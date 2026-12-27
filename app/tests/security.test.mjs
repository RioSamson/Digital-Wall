import test from "node:test";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signOut,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  terminate,
} from "firebase/firestore";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytes,
  getBytes,
} from "firebase/storage";
const clients = [];
function client(name) {
  const app = initializeApp(
    {
      apiKey: "demo-key",
      projectId: "demo-digital-wall",
      storageBucket: "demo-digital-wall.appspot.com",
    },
    name,
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8081);
  const storage = getStorage(app);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  const value = { app, auth, db, storage };
  clients.push(value);
  return value;
}
const a = client("owner-" + Date.now()),
  b = client("other-" + Date.now()),
  publicClient = client("public-" + Date.now());
await test("isolated auth, database, storage and API protections", async (t) => {
  try {
    await signInAnonymously(a.auth);
    await signInAnonymously(b.auth);
    const uid = a.auth.currentUser.uid,
      id = "test-" + crypto.randomUUID();
    const drawing = {
      owner_uid: uid,
      created_at: serverTimestamp(),
      original_drawing: `drawings/${uid}/${id}/original.png`,
      enhanced_drawings: [`drawings/${uid}/${id}/original.png`],
      theme_id: doc(a.db, "Themes", "local-forest"),
      displayArea: "top",
      isReviewed: false,
    };
    await t.test(
      "authenticated themes readable; public reads denied",
      async () => {
        assert.equal(
          (await getDoc(doc(a.db, "Themes", "local-forest"))).exists(),
          true,
        );
        await assert.rejects(
          getDoc(doc(publicClient.db, "Themes", "local-forest")),
        );
      },
    );
    await t.test(
      "owner can create and read own unpublished drawing",
      async () => {
        await setDoc(doc(a.db, "Drawings", id), drawing);
        assert.equal(
          (await getDoc(doc(a.db, "Drawings", id))).data().owner_uid,
          uid,
        );
      },
    );
    await t.test("cross-user unpublished read denied", async () => {
      await assert.rejects(getDoc(doc(b.db, "Drawings", id)));
    });
    await t.test("spoofed owner and self approval denied", async () => {
      await assert.rejects(
        setDoc(doc(b.db, "Drawings", "spoof-" + id), drawing),
      );
      await assert.rejects(
        updateDoc(doc(a.db, "Drawings", id), { isReviewed: true }),
      );
    });
    await t.test("theme edits and role escalation denied", async () => {
      await assert.rejects(
        updateDoc(doc(a.db, "Themes", "local-forest"), {
          Name: "Unauthorized",
        }),
      );
      await assert.rejects(
        setDoc(doc(a.db, "Users", uid), {
          role: "Admin",
          name: "Test",
          email: "test@example.invalid",
        }),
      );
    });
    await t.test("public unbounded drawing query denied", async () => {
      await assert.rejects(getDocs(collection(a.db, "Drawings")));
      await getDocs(
        query(collection(a.db, "Drawings"), where("owner_uid", "==", uid)),
      );
    });
    await t.test(
      "storage accepts own PNG and denies cross-user or HTML upload",
      async () => {
        const bytes = Uint8Array.from([137, 80, 78, 71]);
        const own = ref(a.storage, `drawings/${uid}/${id}/original.png`);
        await uploadBytes(own, bytes, { contentType: "image/png" });
        await assert.rejects(getBytes(ref(b.storage, own.fullPath)));
        await assert.rejects(
          uploadBytes(ref(b.storage, own.fullPath + "bad"), bytes, {
            contentType: "image/png",
          }),
        );
        await assert.rejects(
          uploadBytes(
            ref(a.storage, `drawings/${uid}/${id}/enhanced.png`),
            bytes,
            { contentType: "text/html" },
          ),
        );
      },
    );
    await t.test(
      "approved drawing image is readable by another authenticated viewer",
      async () => {
        const require = createRequire(
          new URL("../../package.json", import.meta.url),
        );
        process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8081";
        const adminApp = require("firebase-admin/app").initializeApp(
          { projectId: "demo-digital-wall" },
          "rules-test-" + Date.now(),
        );
        await require("firebase-admin/firestore")
          .getFirestore(adminApp)
          .doc("Drawings/" + id)
          .update({ isReviewed: true });
        assert.equal(
          (await getDoc(doc(b.db, "Drawings", id))).data().isReviewed,
          true,
        );
        assert.equal(
          (await getBytes(ref(b.storage, `drawings/${uid}/${id}/original.png`)))
            .byteLength,
          4,
        );
        await require("firebase-admin/firestore")
          .getFirestore(adminApp)
          .doc("Drawings/" + id)
          .delete();
        await require("firebase-admin/app").deleteApp(adminApp);
      },
    );
    await t.test("account signup, UID profile, signout and login", async () => {
      const account = client("account-" + Date.now());
      const email = `tester-${Date.now()}@example.invalid`;
      await createUserWithEmailAndPassword(
        account.auth,
        email,
        "Synthetic-Local-Only-912!",
      );
      const profile = doc(account.db, "Users", account.auth.currentUser.uid);
      await setDoc(profile, {
        name: "Local Tester",
        email,
        role: "Drawer",
        CreatedOn: serverTimestamp(),
        LastActivity: serverTimestamp(),
      });
      await signOut(account.auth);
      await signInWithEmailAndPassword(
        account.auth,
        email,
        "Synthetic-Local-Only-912!",
      );
      await updateDoc(profile, { LastActivity: serverTimestamp() });
    });
    await t.test(
      "API rejects absent or forged authentication and cross-origin requests",
      async () => {
        for (const headers of [{}, { Authorization: "Bearer forged" }])
          assert.equal(
            (
              await fetch("http://127.0.0.1:8080/api/enhance", {
                method: "POST",
                headers,
              })
            ).status,
            401,
          );
        assert.equal(
          (
            await fetch("http://127.0.0.1:8080/api/status", {
              headers: { Origin: "https://untrusted.invalid" },
            })
          ).status,
          403,
        );
      },
    );
    await t.test(
      "authenticated API enforces JSON, image validation and disabled AI",
      async () => {
        const token = await a.auth.currentUser.getIdToken();
        const headers = {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        };
        let response = await fetch("http://127.0.0.1:8080/api/enhance", {
          method: "POST",
          headers,
          body: JSON.stringify({
            prompt: "test",
            base64Img: "http://127.0.0.1/private",
          }),
        });
        assert.equal(response.status, 400);
        response = await fetch("http://127.0.0.1:8080/api/enhance", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "text/plain",
          },
          body: "test",
        });
        assert.equal(response.status, 415);
        const { createRequire } = await import("node:module");
        const sharp = createRequire(
          new URL("../../backend/package.json", import.meta.url),
        )("sharp");
        const image = await sharp({
          create: { width: 16, height: 16, channels: 3, background: "white" },
        })
          .png()
          .toBuffer();
        response = await fetch("http://127.0.0.1:8080/api/enhance", {
          method: "POST",
          headers,
          body: JSON.stringify({
            prompt: "test",
            base64Img: `data:image/png;base64,${image.toString("base64")}`,
          }),
        });
        assert.equal(response.status, 503);
        assert.match((await response.json()).error, /unavailable/);
      },
    );
    await t.test("API body limits and rate limiting", async () => {
      process.env.NODE_ENV = "test";
      process.env.GOOGLE_CLOUD_PROJECT = "demo-digital-wall";
      process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
      const { app } = await import("../../backend/server.mjs");
      const server = app.listen(0, "127.0.0.1");
      await new Promise((resolve) => server.once("listening", resolve));
      const origin = `http://127.0.0.1:${server.address().port}`;
      try {
        const token = await a.auth.currentUser.getIdToken();
        const large = await fetch(origin + "/api/enhance", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt: "x",
            base64Img: "x".repeat(8_000_000),
          }),
        });
        assert.equal(large.status, 413);
        let limited = false;
        for (let i = 0; i < 61; i++) {
          const response = await fetch(origin + "/api/status");
          if (response.status === 429) limited = true;
          await response.text();
        }
        assert.equal(limited, true);
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    });
    await t.test("administrator capabilities exclude stored credentials and normal-user escalation", async () => {
      const require = createRequire(new URL("../../package.json", import.meta.url));
      process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
      process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8081";
      const adminApp = require("firebase-admin/app").initializeApp({ projectId: "demo-digital-wall" }, "admin-policy-" + Date.now());
      const viewer = client("administrator-" + Date.now());
      await signInAnonymously(viewer.auth);
      await require("firebase-admin/auth").getAuth(adminApp).setCustomUserClaims(viewer.auth.currentUser.uid, { admin: true });
      await viewer.auth.currentUser.getIdToken(true);
      const modelId = "policy-" + crypto.randomUUID();
      const metadata = { name: "Local model", url: "https://model.api.baseten.co/predict", credentialRef: "BASETEN_API_KEY" };
      try {
        await getDocs(collection(viewer.db, "Users"));
        await setDoc(doc(viewer.db, "AIModels", modelId), metadata);
        await assert.rejects(setDoc(doc(a.db, "AIModels", modelId + "-unauthorized"), metadata));
        await assert.rejects(updateDoc(doc(viewer.db, "AIModels", modelId), { apiKey: "synthetic-test-value" }));
        await assert.rejects(updateDoc(doc(viewer.db, "AIModels", modelId), { url: "http://127.0.0.1/private" }));
        await assert.rejects(getDocs(collection(a.db, "Users")));
      } finally {
        await require("firebase-admin/firestore").getFirestore(adminApp).doc("AIModels/" + modelId).delete();
        await require("firebase-admin/app").deleteApp(adminApp);
      }
    });
  } finally {
    await Promise.all(
      clients.map(async (c) => {
        await terminate(c.db);
        await deleteApp(c.app);
      }),
    );
  }
});
