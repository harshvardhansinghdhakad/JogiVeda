'use client';

import { initializeApp } from '@firebase/app';
import { initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signOut } from '@firebase/auth';
import { firebaseProjectId } from '../lib/firebase-project';

let auth;
export async function googleIdToken() {
  if (!auth) {
    const app = initializeApp({
      apiKey: 'AIzaSyAE5I7cuUXPOcU0h4R3dVPi4cjF3O0yNfY',
      authDomain: 'jogiveda-in.firebaseapp.com',
      projectId: firebaseProjectId,
      appId: '1:300094223887:web:961990f24d0aeb754d957a',
    });
    auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  }
  try {
    const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
    try { return await user.getIdToken(); } finally { await signOut(auth); }
  } catch (error) {
    const messages = {
      'auth/popup-closed-by-user': 'Google login band kar diya gaya.',
      'auth/popup-blocked': 'Google login ke liye browser me popup allow karein.',
      'auth/unauthorized-domain': 'Is website ke pate par Google login abhi chalu nahi hai. Email se login karein.',
    };
    throw Error(messages[error.code] || 'Google login poora nahi hua. Dobara koshish karein.');
  }
}
