# Digital Art Wall

Use Node.js 24 LTS and Java 21 or later. Install dependencies from the repository root, `app`, `backend`, and `admin` using `npm ci` in each directory.

## Local development

Run `npm run local` from the repository root and open http://127.0.0.1:3001. This starts the drawing app, wall display, admin dashboard, API, and isolated Firebase Auth, Firestore, and Storage emulators. The admin dashboard is at http://127.0.0.1:5173/dashboard and the wall is at http://127.0.0.1:3001/display?theme=local-forest. It seeds a synthetic Forest theme and disables AI enhancement. Guest sessions and test accounts use only the local emulators; verification messages are available in the emulator output. No real email is sent.

Drawings can be saved without AI. New drawings are private and pending review. Only approved drawings appear on the shared display. Test accounts, drawings, and uploads persist under the ignored `.local/emulators` directory when services shut down normally. The local administrator uses a generated credential stored only in the ignored `admin/.env.local` file. The emulator UI is at http://127.0.0.1:4000. Never use real personal data or passwords in local testing.

Run `npm test` while local services are running to test API authentication, validation, ownership, storage, and moderation. Run `npm run build --prefix app` for a production build. Source components use `.jsx` extensions.

## Production

Configure `app/.env.example` values with your Firebase project's public web configuration and set `VITE_USE_EMULATORS=false` before building. Firebase web configuration identifies the project; access is enforced by Firebase security rules. Enable anonymous authentication for Guest access and email/password authentication for accounts. The local emulator configuration must never be used on a public host.

Deploy `firestore.rules`, `firestore.indexes.json`, and `storage.rules` to the intended Firebase project after reviewing the policy and migrating existing records. Profiles are keyed by Firebase UID. Drawing records use `owner_uid` and authenticated storage paths `drawings/{uid}/{drawingId}/{original|enhanced}.png`, rather than email addresses or public download-token URLs. Existing data needs a trusted migration before using these rules. Moderation requires a server-issued `admin` custom claim; a profile's `role` field grants no privileges. Never make a storage bucket public.

Set the backend environment using `backend/.env.example`. Use workload identity or Application Default Credentials for Firebase Admin and set `GOOGLE_CLOUD_PROJECT`. Do not set emulator environment variables in production. Build the frontend and run `npm run start:backend` to serve it with SPA route fallback and security headers. Deploy behind HTTPS, keep the backend private to its trusted ingress, and set `APP_ORIGIN` to the exact site origin. Rate limits are per server process; use a shared limiter before scaling horizontally.

AI enhancement is disabled by default. To enable it, set `AI_ENABLED=true`, an HTTPS `BASETEN_API_URL` on a Baseten host, and a server-only `BASETEN_API_KEY`. GPU model deployment is maintained separately from this repository. Store provider credentials outside Git and revoke any previously exposed credentials before enabling inference.

Do not commit environment files, emulator exports, installed dependencies, logs, or generated builds.

## Admin dashboard

The `admin/` directory contains the dashboard source. Its current login bootstrap supports isolated localhost emulators only. A production administrator sign-in flow must be configured before hosting it publicly; the Firebase `admin` custom claim is required. Never place provider API credentials in AI model documents.
