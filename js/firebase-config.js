/**
 * Firebase Configuration and Initialization
 * 
 * TODO: Replace the placeholder values below with your Firebase project credentials.
 * You can get these from the Firebase Console:
 * Project Settings -> General -> Your apps -> Web app -> Config
 * 
 * NOTE: It is completely safe and normal for these web keys to be public in client-side code.
 * Real security and authorization are strictly enforced by Cloud Firestore Security Rules (firestore.rules)
 * and Firebase Authentication.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserSessionPersistence,
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  deleteDoc, 
  collection, 
  getDocs,
  enableIndexedDbPersistence 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Firebase project config for aakash-portfolio-88c4e (Spark free plan)
export const firebaseConfig = {
  apiKey: "AIzaSyBT6IPqjTeoWmVYoWWsYZDF5EwIe75IQR8",
  authDomain: "aakash-portfolio-88c4e.firebaseapp.com",
  projectId: "aakash-portfolio-88c4e",
  storageBucket: "aakash-portfolio-88c4e.firebasestorage.app",
  messagingSenderId: "217784595109",
  appId: "1:217784595109:web:9ca680abdb6c8ddac1534c"
};

/**
 * Authorized admin UID(s) allowed to edit content.
 * Copy your User UID from Firebase Console -> Authentication -> Users tab.
 */
export const ADMIN_UIDS = [
  "9NgLGJbw5UegIT0SUt0X0PK2lQj2"
];

// Check if credentials are still placeholder values
export const isConfigured = Boolean(
  firebaseConfig.apiKey && 
  !firebaseConfig.apiKey.includes("YOUR_API_KEY") &&
  !firebaseConfig.projectId.includes("your-portfolio-id")
);

let app = null;
let auth = null;
let db = null;

if (isConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    // Session persistence: user is automatically logged out when the browser tab closes
    setPersistence(auth, browserSessionPersistence).catch((err) => {
      console.warn("Could not set session persistence:", err);
    });
  } catch (error) {
    console.warn("Firebase initialization warning:", error);
  }
} else {
  console.info("Firebase is running with placeholder config. Default local data will be served.");
}

export { 
  app, 
  auth, 
  db, 
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserSessionPersistence,
  signOut, 
  onAuthStateChanged,
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  collection, 
  getDocs 
};
