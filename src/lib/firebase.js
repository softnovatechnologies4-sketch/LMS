// Firebase connection. The keys come from .env (see .env.example).
// They are safe in the browser: the security rules in firestore.rules decide who can read and write.
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Names of the settings that are still empty, shown on the setup screen.
export const missingSettings = [
  ...Object.entries({
    VITE_FIREBASE_API_KEY: config.apiKey,
    VITE_FIREBASE_AUTH_DOMAIN: config.authDomain,
    VITE_FIREBASE_PROJECT_ID: config.projectId,
    VITE_FIREBASE_APP_ID: config.appId,
    VITE_CLOUDINARY_CLOUD_NAME: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
    VITE_CLOUDINARY_UPLOAD_PRESET: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
  }),
]
  .filter(([, value]) => !value)
  .map(([name]) => name);

const ready = missingSettings.length === 0;
const app = ready ? initializeApp(config) : null;
export const auth = ready ? getAuth(app) : null;
export const db = ready ? getFirestore(app) : null;

// A second, separate sign-in used only when the admin creates a student account.
// Creating an account signs that account in, so doing it here keeps the admin signed in.
let helperAuth = null;
export function getHelperAuth() {
  helperAuth ??= getAuth(initializeApp(config, 'admin-helper'));
  return helperAuth;
}
