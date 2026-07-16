# ANEAR Robotics Monitoring

A dual-project repository for the ANEAR robot babysitter monitoring system.
This repository contains an Expo-based React Native mobile app and an Express backend API for hazard alerts, user authentication, and child monitoring.

## Repository Structure

- `anear_mobile/anear_mobile/` — mobile application source code and Expo config
- `anear_mobile/anear_backend/` — backend REST API server and database integration

### Key details
- Framework: Expo
- Router: `expo-router`
- React Native version: `0.81.5`
- App entry: `anear_mobile/anear_mobile/app`

## Backend API

The backend server lives in `anear_mobile/anear_backend`.

### Key details
- Runtime: Node.js
- Framework: Express
- Database: PostgreSQL
- Main entry: `anear_mobile/anear_backend/src/server.js`
- Auth: JWT and bcrypt

### Production run
```bash
npm start
```

### Tests
```bash
npm test
```

## Setup Notes

- The mobile app uses an `.env` file for app-specific environment configuration. Ensure it is configured before running.
- The backend requires PostgreSQL credentials and secret keys in its `.env` file.
- If the backend uses a local database, make sure PostgreSQL is running and accessible.

## Recommended workflow

1. Start the backend API.
2. Start the mobile app with Expo.
3. Verify the app connects to the backend and test login, alerts, and robot control flows.
