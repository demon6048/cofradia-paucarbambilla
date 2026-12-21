/**
 * Inicialización de Firebase v11 (Firestore + Auth).
 */
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyA4qEMRGtMaHemRZ73pLIg0cJvjo-QcUSA',
  authDomain: 'cofradia-paucarbambilla.firebaseapp.com',
  projectId: 'cofradia-paucarbambilla',
  storageBucket: 'cofradia-paucarbambilla.firebasestorage.app',
  messagingSenderId: '99765788576',
  appId: '1:99765788576:web:4b1505d93d62983fe30ec5',
};

let app = null;
let db = null;
let auth = null;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
} catch (error) {
  console.error('Error al iniciar Firebase:', error);
}

export { app, db, auth };
