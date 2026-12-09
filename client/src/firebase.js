import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBTs5x53KFyKe8JrlyZM0EkFVbBKrZvoF4",
  authDomain: "semcache-web.firebaseapp.com",
  projectId: "semcache-web",
  storageBucket: "semcache-web.firebasestorage.app",
  messagingSenderId: "256598073893",
  appId: "1:256598073893:web:0e4ba7e4bd64e80d4255cc",
  measurementId: "G-70L0EVLRDN",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

export default app;