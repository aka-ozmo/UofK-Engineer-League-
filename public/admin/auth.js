// Firebase Authentication for the admin pages.
import { app } from '../js/firebase.js';
import { initializeAuth, browserSessionPersistence, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js';

// The sign-in lasts until the browser tab is closed.
const auth = initializeAuth(app, { persistence: browserSessionPersistence });

export const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);

// Throws unless the signed-in user has a document in the "admins" collection.
// This only decides what to show. firestore.rules is what protects the data.
export async function requireAdmin() {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) throw Object.assign(new Error('Please sign in'), { status: 401 });
    const admin = await getDoc(doc(getFirestore(app), 'admins', user.uid));
    if (!admin.exists()) throw Object.assign(new Error(`This account is not an administrator. In Firestore, the admins collection needs a document with the ID: ${user.uid}`), { status: 403 });
}
