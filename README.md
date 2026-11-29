# ChatApp

ChatApp is an Expo and React Native messaging app. It uses Firebase Authentication for email/password accounts and Cloud Firestore for profiles, contacts, and one-to-one conversations. Current app version: **1.0.1**.

## What the app supports

- Create an account or sign in with email and password.
- Choose a unique username and edit the profile, including the display name, bio, and location.
- Share a personal QR code and scan another ChatApp user's code to add them as a contact.
- Send and receive live one-to-one messages over Firestore.
- See unread message counts in the conversation list and clear them by opening a conversation.
- Choose light or dark appearance and enable a sound for incoming messages while a conversation is open.
- Use the Home, Chats, Contacts, Profile, and Settings screens.

Group conversations are not connected to live message delivery yet. The Groups filter is present in the Chats screen, but the current messaging flow supports direct chats.

## Requirements

- Node.js 22 or newer (see the `engines` field in `package.json`).
- A Firebase project with Authentication and Cloud Firestore enabled.
- An Expo account and EAS CLI for cloud builds and over-the-air updates.

## Configure Firebase

1. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** and create a **Cloud Firestore** database.
2. Register a Firebase **Web app** in **Project settings → General → Your apps**.
3. Copy the Web app configuration into a root `.env` file. Use `.env.example` as the template:

   ```dotenv
   EXPO_PUBLIC_FIREBASE_API_KEY=your-web-app-api-key
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
   EXPO_PUBLIC_FIREBASE_APP_ID=your-web-app-id
   ```

   These are Firebase client configuration values. Do not put a Firebase service-account private key in `.env` or app code.

4. Deploy the Firestore security rules from the project root:

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules
   ```

   `.firebaserc` points the Firebase CLI at the `chatapp-30759` project. Confirm that is the intended project before deploying.

5. For Android, register the app in Firebase with package ID `com.chatapp.messenger`. Keep the downloaded `google-services.json` at the project root for local builds. It is ignored by Git. For EAS builds, upload it as a file environment variable named `GOOGLE_SERVICES_JSON` in each build environment.
6. Add the six `EXPO_PUBLIC_FIREBASE_*` values to the Expo project's `preview` and `production` environment variable sets. They are read during EAS builds and updates.

## Run locally

```bash
npm ci
npm start
```

Scan the Expo QR code with a development build or Expo Go where the installed native modules are supported. Authentication, contact sync, and direct messages connect to Firebase; the local Node server is not required for those features. `npm run server` starts the legacy prototype server in `backend/`.

## Build and distribute

The EAS profiles are defined in `eas.json`:

```bash
# Internal Android preview build (APK)
eas build --platform android --profile preview

# Android store build (AAB by default)
eas build --platform android --profile production
```

The app uses `runtimeVersion` policy `appVersion`. A new build is needed when native dependencies, native permissions/configuration, or the app version/runtime changes. Install the preview build on each test device before publishing preview OTA updates.

## Over-the-air updates

EAS Update is configured with separate `preview`, `production`, and `development` channels. Publish JavaScript, styling, or bundled asset changes to the channel used by the installed app:

```bash
eas update --channel preview --message "Describe the change" --environment preview
eas update --channel production --message "Describe the change" --environment production
```

The app must have been built with EAS Update enabled and must match both the update channel and runtime version. Native-code or app-version changes require a new build. Preview updates do not go to production-channel installs.

## Push notifications and free Firebase usage

The app can register Expo push tokens, and `functions/index.js` contains a Firestore-triggered function that forwards new-message alerts through Expo Push Service. Deploying Cloud Functions requires the Firebase **Blaze** plan (pay as you go), so function deployment is optional. On the Spark plan, Firebase Authentication, Firestore messaging, and unread counts can be used within their free quotas, but background push notifications will not be delivered by this function. In-chat sound applies to incoming messages while the conversation is open.

If you choose to deploy the notification function, use the Firebase CLI from the project root:

```bash
npx firebase-tools deploy --only functions
```

Android push delivery also needs valid FCM V1 credentials configured in EAS and the matching `google-services.json`. Keep the service-account private-key file (named `chatApp-Firebase.json` in this workspace) private and out of source control. Firebase client API keys are included in client builds; restrict them in Google Cloud to the APIs and app identifiers this project needs.

## Project structure

- `App.jsx` — authentication state, navigation, chat subscriptions, unread state, and app settings.
- `screens/` — Home, Chats, Contacts, Profile, Settings, and onboarding screens.
- `components/` — chat thread, conversation rows, navigation, QR code, and shared UI.
- `services/` — Firebase authentication, Firestore chat transport, and push-token registration.
- `firestore.rules` — Firestore access controls.
- `functions/` — optional message push-notification Cloud Function.
- `backend/` — legacy local prototype server; not used by the Firebase chat flow.
