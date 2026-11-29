# ChatApp

An Expo messaging app with Firebase Authentication, Firestore chat and contacts, QR-based contact adding, and Expo push notifications.

## Firebase setup

1. In Firebase Console, enable **Authentication → Sign-in method → Email/Password**.
2. Create a **Cloud Firestore** database in the same project as this app.
3. Register a **Web app** in Firebase Console (**Project settings → General → Your apps → Add app → Web**). Copy its Firebase config values into the `EXPO_PUBLIC_FIREBASE_*` fields in your local `.env` file. The Firebase JS SDK needs the Web app's `appId`; `google-services.json` is the separate Android FCM configuration.
4. Add those same six `EXPO_PUBLIC_FIREBASE_*` values to the **preview** and **production** environments in the Expo project's Environment variables page. These values identify the Firebase app and are not the service-account private key.
5. Confirm that the Android Firebase app uses package `com.chatapp.messenger` and that its `google-services.json` is in the project root.
6. Install the Firebase CLI and sign in:

   ```bash
   npm install -g firebase-tools
   firebase login
   ```

7. Deploy the included Firestore access rules and the push-notification function:

   ```bash
   firebase deploy --only firestore:rules,functions
   ```

   Cloud Functions deployment may require enabling billing for the Firebase project. The Functions runtime sends an Expo push notification when a new Firestore chat message is created.

8. Build and install a new app build after Firebase is configured:

   ```bash
   eas build --platform android --profile preview
   ```

Firebase Authentication stores sign-in credentials. Firestore stores profile records, unique username reservations, contacts, conversation messages, and device push tokens. The app uses the authenticated Firebase user ID as the account identity; usernames are only public handles. Firestore rules restrict profile, contact, conversation, and message access.

## Local development

```bash
npm install
npm start
```

The app connects directly to Firebase for authentication, contact sync, and live conversation updates. It no longer needs the local Node chat server for those features. The legacy `backend/` server remains for local prototype reference only.

## Push notifications

The app registers Expo push tokens in each signed-in user's Firestore profile. The deployed Cloud Function forwards incoming-message notifications through Expo Push Service. Android builds also require the FCM V1 service-account credential configured in EAS and the matching `google-services.json`. Keep `chatApp-Firebase.json` (the service-account private key) out of source control.
