# ChatApp

A small Expo and React Native chat UI prototype with local mock conversations.

## Run

Install dependencies with `npm install`, then start Expo with `npm start`. Use `npm run ios` to launch the iOS Simulator with a tunnel connection, or `npm run android` and `npm run web` to launch those targets. The tunnel avoids LAN IPs that the simulator cannot reach.

## Mock data

`chats.json` contains the sample conversations, profile details, unread counts, and initial message history used by the app. Sending a message updates the in-memory screen state for the current session.
