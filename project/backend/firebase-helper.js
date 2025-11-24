// backend/firebase-helper.js
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";

let db;

export function initFirebase() {
  // Option A: service account JSON via env path
  const saPath = process.env.FIREBASE_SERVICE_ACCOUNT || "./serviceAccountKey.json";
  if (fs.existsSync(saPath)) {
    const sa = JSON.parse(fs.readFileSync(saPath));
    initializeApp({ credential: cert(sa) });
  } else {
    // Option B: rely on GOOGLE_APPLICATION_CREDENTIALS env
    initializeApp();
  }
  db = getFirestore();
}

export async function saveReceipt(receipt) {
  if (!db) initFirebase();
  const docRef = await db.collection("receipts").add(receipt);
  return { id: docRef.id };
}

export async function getReceipts() {
  if (!db) initFirebase();
  const snap = await db.collection("receipts").orderBy("date", "desc").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
