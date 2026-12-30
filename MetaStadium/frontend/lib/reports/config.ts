const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

/** Null until a Firebase project exists. The app then shows "No reports yet" and hides reporting. */
export const firebaseConfig = apiKey && authDomain && projectId && appId ? { apiKey, authDomain, projectId, appId } : null;

export const reportingOpen = firebaseConfig !== null;
