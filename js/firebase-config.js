/**
 * Firebase Configuration and Initialization
 * 
 * TODO: Replace the placeholder values below with your Firebase project credentials.
 * You can get these from the Firebase Console:
 * Project Settings -> General -> Your apps -> Web app -> Config
 * 
 * NOTE: It is completely safe and normal for these web keys to be public in client-side code.
 * Real security and authorization are strictly enforced by Cloud Firestore Security Rules (firestore.rules)
 * and Firebase Authentication rules.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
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

// TODO: Replace with your actual Firebase project config:
export const firebaseConfig = {
  apiKey: "AIzaSyYOUR_API_KEY_HERE",
  authDomain: "your-portfolio-id.firebaseapp.com",
  projectId: "your-portfolio-id",
  storageBucket: "your-portfolio-id.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

// Owner authorized email for portfolio administration
export const OWNER_EMAIL = "patilaakash0081@gmail.com";

// Check if credentials are still placeholder values
export const isConfigured = Boolean(
  firebaseConfig.apiKey && 
  !firebaseConfig.apiKey.includes("YOUR_API_KEY") &&
  !firebaseConfig.projectId.includes("your-portfolio-id")
);

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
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
  googleProvider, 
  signInWithPopup, 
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
