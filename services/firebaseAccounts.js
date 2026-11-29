import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  deleteUser,
} from 'firebase/auth';
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export function observeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function registerAccount({ name, username, email, password }) {
  const cleanName = name.trim().replace(/\s+/g, ' ');
  const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) throw new Error('Choose a username with 3–20 letters, numbers, dots, or underscores.');

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const uid = credential.user.uid;
  const userProfile = {
    uid,
    name: cleanName,
    username: cleanUsername,
    email: cleanEmail,
    bio: '',
    location: '',
    avatarColor: '#D9B8A8',
    createdAt: serverTimestamp(),
  };
  try {
    await runTransaction(db, async (transaction) => {
      const usernameRef = doc(db, 'usernames', cleanUsername);
      const existingUsername = await transaction.get(usernameRef);
      if (existingUsername.exists()) throw new Error('That username is already taken. Try another one.');
      transaction.set(doc(db, 'users', uid), userProfile);
      transaction.set(usernameRef, {
        uid,
        username: cleanUsername,
        name: cleanName,
        avatarColor: userProfile.avatarColor,
      });
    });
  } catch (error) {
    await deleteUser(credential.user).catch(() => {});
    throw error;
  }
  return { ...userProfile, createdAt: new Date().toISOString() };
}

export async function loginAccount({ email, password }) {
  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  const snapshot = await getDoc(doc(db, 'users', credential.user.uid));
  if (!snapshot.exists()) {
    await signOut(auth);
    throw new Error('Your profile is missing. Contact support to restore this account.');
  }
  return { ...snapshot.data(), email: credential.user.email || snapshot.data().email };
}

export async function loadAccountProfile(user) {
  const snapshot = await getDoc(doc(db, 'users', user.uid));
  return snapshot.exists() ? { ...snapshot.data(), email: user.email || snapshot.data().email } : null;
}

export async function updateAccountProfile(uid, updates) {
  const cleanName = updates.name.trim().replace(/\s+/g, ' ');
  const cleanUsername = updates.username.trim().replace(/^@+/, '').toLowerCase();
  if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) throw new Error('Use 3–20 characters for your username.');
  await runTransaction(db, async (transaction) => {
    const userRef = doc(db, 'users', uid);
    const userSnapshot = await transaction.get(userRef);
    if (!userSnapshot.exists()) throw new Error('Your profile could not be found.');
    const previous = userSnapshot.data();
    const nextUsernameRef = doc(db, 'usernames', cleanUsername);
    const nextUsernameSnapshot = await transaction.get(nextUsernameRef);
    if (nextUsernameSnapshot.exists() && nextUsernameSnapshot.data().uid !== uid) {
      throw new Error('That username is already taken. Try another one.');
    }
    if (previous.username !== cleanUsername) transaction.delete(doc(db, 'usernames', previous.username));
    transaction.set(nextUsernameRef, {
      uid,
      username: cleanUsername,
      name: cleanName,
      avatarColor: updates.avatarColor || previous.avatarColor || '#D9B8A8',
    });
    transaction.update(userRef, {
      name: cleanName,
      username: cleanUsername,
      bio: updates.bio || '',
      location: updates.location || '',
      avatarColor: updates.avatarColor || previous.avatarColor || '#D9B8A8',
      updatedAt: serverTimestamp(),
    });
  });
  return { ...updates, uid, name: cleanName, username: cleanUsername };
}

export async function signOutAccount() {
  await signOut(auth);
}

export function authErrorMessage(error) {
  if (error.message?.startsWith('That username')) return error.message;
  switch (error.code) {
    case 'auth/email-already-in-use': return 'An account with this email already exists. Sign in instead.';
    case 'auth/invalid-email': return 'Enter a valid email address.';
    case 'auth/weak-password': return 'Choose a stronger password with at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Email or password is incorrect.';
    case 'auth/too-many-requests': return 'Too many attempts. Please wait a little and try again.';
    case 'auth/operation-not-allowed': return 'Enable Email/Password sign-in in Firebase Console, then try again.';
    case 'auth/network-request-failed': return 'Check your internet connection and try again.';
    case 'permission-denied': return 'Firebase blocked this request. Deploy the Firestore security rules, then try again.';
    default: return error.message || 'Something went wrong. Please try again.';
  }
}
