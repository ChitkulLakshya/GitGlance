// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC709NYR0kyLuTYadJUe3ZbjC0OqhfCejw",
  authDomain: "github-dash.firebaseapp.com",
  projectId: "github-dash",
  storageBucket: "github-dash.firebasestorage.app",
  messagingSenderId: "1034668389432",
  appId: "1:1034668389432:web:439c3a6da4c4d3bb74e2cd"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
