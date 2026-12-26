import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDummyKeyForInitialRender00000',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'https://firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'remotejowi',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'remotejowi.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '429756623180',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:429756623180:web:674600105c1c4275a4c7e9'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const functions = getFunctions(app);
