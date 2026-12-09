import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

import { auth } from "./firebase";

const googleProvider = new GoogleAuthProvider();

// Create a new account using email and password
export function signupWithEmail(email, password) {
  return createUserWithEmailAndPassword(auth, email, password);
}

// Login using an existing email and password
export function loginWithEmail(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

// Login using Google
export function loginWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

// Logout the current user
export function logout() {
  return signOut(auth);
}

// Detect whether a user is logged in or logged out
export function observeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function getIdToken() {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Sign in to access your conversation history.");
  }
  return currentUser.getIdToken();
}
