import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDbmEtokc2ifFkSgU5GfDZE9ORhaBcufSY",
  authDomain: "exampro-8c316.firebaseapp.com",
  projectId: "exampro-8c316",
  storageBucket: "exampro-8c316.firebasestorage.app",
  messagingSenderId: "388831935306",
  appId: "1:388831935306:web:b242ae4da28e716ac59fb3"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
