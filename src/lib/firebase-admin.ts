import { initializeApp, getApps, getApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

export const ADMIN_EMAIL = "rajdeepbaruah010@gmail.com";

function getAdminApp() {
  if (getApps().length > 0) return getApp();
  return initializeApp({
    projectId: firebaseConfig.projectId,
    credential: applicationDefault(),
  });
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp(), firebaseConfig.firestoreDatabaseId);
}
