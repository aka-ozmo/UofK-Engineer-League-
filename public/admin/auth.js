// Firebase Authentication for the admin pages.
import { app } from '../js/firebase.js';
import { initializeAuth, browserSessionPersistence, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

// The sign-in lasts until the browser tab is closed.
const auth = initializeAuth(app, { persistence: browserSessionPersistence });

export const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);

// A current ID token for the signed-in user, or null. Firebase refreshes it as needed.
export async function getToken() {
    await auth.authStateReady();
    return auth.currentUser ? auth.currentUser.getIdToken() : null;
}
