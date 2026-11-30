import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";

const env = import.meta.env;

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

/** True when the Firebase web config is present (see .env.example). */
export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

let app: FirebaseApp | null = null;
let ai: AI | null = null;

/** The Firebase AI Logic instance, with App Check protecting the cloud calls. */
export function getAiInstance(): AI | null {
  if (!firebaseConfigured) return null;
  if (ai) return ai;
  app = initializeApp(config);
  if (env.VITE_RECAPTCHA_SITE_KEY) {
    if (env.DEV) {
      // localhost: a debug token registered in the Firebase console (App Check → Manage debug tokens)
      (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        env.VITE_APPCHECK_DEBUG_TOKEN || true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  } else {
    console.warn("[coach] App Check is not configured: set VITE_RECAPTCHA_SITE_KEY");
  }
  ai = getAI(app, { backend: new GoogleAIBackend() });
  return ai;
}
