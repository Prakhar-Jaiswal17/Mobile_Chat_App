# ChatApp

A small Expo and React Native chat app with QR contacts and a simple real-time chat backend.

## Configure chat between devices

1. Install dependencies: `npm install`.
2. Copy the example config: `cp .env.example .env`.
3. Set `EXPO_PUBLIC_CHAT_SERVER_URL` to the computer or hosted server that both app installs can reach.
4. Start the backend in one terminal with `npm run server`.
5. Start Expo in another terminal with `npm start`. Restart Expo after changing `.env`.
6. Create accounts with different usernames. One person scans the other’s profile QR from Contacts; the server then adds each person to the other’s contacts.

Choose a URL based on where the apps run:

- Web or iOS Simulator on the server computer: `http://localhost:3001`.
- Android emulator: `http://10.0.2.2:3001`.
- Physical phones on the same Wi-Fi: the computer’s LAN address, for example `http://192.168.1.25:3001`. Both phones and the computer must be on that network, and the computer’s firewall must allow port `3001`.
- Users on different networks: deploy the backend to a public host and use its HTTPS URL. The app opens the matching WSS connection automatically. Use storage that survives server restarts because contact links and messages are saved under `backend/data/`.

The app sends messages to `POST /webhooks/messages`; the backend saves them and pushes them over WebSockets. It creates mutual contacts through `POST /webhooks/contacts` and restores them to users when they reconnect. Conversation history is available from `GET /conversations?userId=...&with=...`; live events use `/realtime?userId=...`.

This lightweight prototype identifies people by their QR username and does not authenticate accounts. Add account authentication before using the public server with real users. Group chat delivery is not connected yet.
