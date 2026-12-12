// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDbmEtokc2ifFkSgU5GfDZE9ORhaBcufSY",
  authDomain: "exampro-8c316.firebaseapp.com",
  projectId: "exampro-8c316",
  storageBucket: "exampro-8c316.firebasestorage.app",
  messagingSenderId: "388831935306",
  appId: "1:388831935306:web:b242ae4da28e716ac59fb3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export default app;
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export const auth = getAuth(app);
export const db = getFirestore(app);
