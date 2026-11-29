import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: '***REMOVED_FIREBASE_CLIENT_KEY***',
  authDomain: 'chatapp-30759.firebaseapp.com',
  projectId: 'chatapp-30759',
  storageBucket: 'chatapp-30759.firebasestorage.app',
  messagingSenderId: '951696437513',
  appId: '1:951696437513:android:8dcf1bda212479769e63d8',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
let auth;
if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (error) {
    if (error.code !== 'auth/already-initialized') throw error;
    auth = getAuth(app);
  }
}

export { app, auth, getFirestore };
export const db = getFirestore(app);
