import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBRBD2KNpKDAqlW7dMuvjWE6_2G3l0DVWw",
  authDomain: "revalidatie-website.firebaseapp.com",
  projectId: "revalidatie-website",
  storageBucket: "revalidatie-website.firebasestorage.app",
  messagingSenderId: "995908785664",
  appId: "1:995908785664:web:4bb2145d1b0f5617cdaae5",
  measurementId: "G-L3GJ1Y7YWZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Configure auth persistence
setPersistence(auth, browserLocalPersistence);

export default app;
