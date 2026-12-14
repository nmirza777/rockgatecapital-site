// Google Tag Manager and cookie consent (Google Consent Mode v2).
//
// How it fits together:
//  1. consentDefaultScript() runs first in <head>. It sets every consent
//     signal to "denied" (except strictly necessary ones), then re-applies
//     the visitor's saved choice, if they have made one.
//  2. gtmHeadScript() is the standard Google Tag Manager loader. It runs
//     second, so the container always sees the consent state before any tag
//     can fire.
//  3. components/CookieConsent.js shows the notice and, when the visitor
//     chooses, saves the choice and sends a consent "update" to Tag Manager.
//
// Only analytics consent is offered. This site runs no advertising, so the
// advertising signals (ad_storage, ad_user_data, ad_personalization,
// personalization_storage) stay "denied". If advertising tags are ever added,
// add a separate advertising choice to the notice and to this file first.

// The visitor's saved choice. Kept in the browser's local storage; this is
// the only thing the notice itself stores, and it is strictly necessary to
// remember their choice.
export const CONSENT_STORAGE_KEY = "rg_cookie_consent";
export const CONSENT_VERSION = 1; // bump to ask everyone again after a wording change
export const CONSENT_MAX_AGE_DAYS = 180; // ask again after about six months
export const OPEN_SETTINGS_EVENT = "rg:open-cookie-settings";

export function consentDefaultScript() {
  return `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  personalization_storage: 'denied',
  functionality_storage: 'granted',
  security_storage: 'granted'
});
gtag('set', 'ads_data_redaction', true);
try {
  var saved = JSON.parse(window.localStorage.getItem('${CONSENT_STORAGE_KEY}'));
  var maxAge = ${CONSENT_MAX_AGE_DAYS} * 24 * 60 * 60 * 1000;
  if (saved && saved.v === ${CONSENT_VERSION} && Date.now() - Date.parse(saved.ts) < maxAge) {
    gtag('consent', 'update', { analytics_storage: saved.analytics ? 'granted' : 'denied' });
  }
} catch (e) {}
`;
}

// Google's standard Tag Manager snippet, unchanged apart from the container ID.
export function gtmHeadScript(gtmId) {
  return `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');`;
}

// Kept in memory too, so the notice can still be dismissed if the browser
// blocks local storage.
let memoryChoice = null;
const listeners = new Set();

export function readSavedConsent() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY));
    const maxAge = CONSENT_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
    if (saved && saved.v === CONSENT_VERSION && Date.now() - Date.parse(saved.ts) < maxAge) {
      return { analytics: Boolean(saved.analytics) };
    }
  } catch {
    // Storage blocked or unreadable: fall back to the in-memory choice.
  }
  return memoryChoice;
}

// For React's useSyncExternalStore: lets the notice follow the saved choice.
export function subscribeConsent(callback) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

export function getConsentSnapshot() {
  const saved = readSavedConsent();
  if (!saved) return "none";
  return saved.analytics ? "accepted" : "rejected";
}

export const getServerConsentSnapshot = () => "unknown";

export function saveConsent({ analytics }) {
  memoryChoice = { analytics };
  try {
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ v: CONSENT_VERSION, analytics, ts: new Date().toISOString() }),
    );
  } catch {
    // Storage blocked: the choice still applies for this page view.
  }

  window.dataLayer = window.dataLayer || [];
  // Tag Manager needs the real `arguments` object, so this cannot be an arrow function.
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  window.gtag("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    personalization_storage: "denied",
  });
  window.dataLayer.push({ event: "rg_consent_update", rg_analytics_consent: analytics });

  listeners.forEach((callback) => callback());
}
