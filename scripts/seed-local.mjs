import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8081") throw new Error("Local emulator required");
initializeApp({ projectId: "demo-digital-wall" });
await getFirestore().doc("Themes/local-forest").set({ Name: "Forest", background_img: "/local-forest.png", topAreaName: "Sky", centerAreaName: "Trees", bottomAreaName: "Forest floor", aiPrompts: "A woodland illustration", onlyReviewedDrawings: true, coordinates: [
  {area:"top",x:25,y:20},{area:"top",x:70,y:20},{area:"center",x:30,y:50},{area:"center",x:70,y:50},{area:"bottom",x:25,y:80},{area:"bottom",x:75,y:80}
] });
console.log("Local sample theme ready");
