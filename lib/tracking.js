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
// Two separate optional choices are offered:
//  - analytics               -> analytics_storage
//  - advertising measurement -> ad_storage and ad_user_data (lets Google Ads
//                               report whether an advert led to a booking)
// ad_personalization and personalization_storage always stay "denied": the site
// does no remarketing or personalised advertising. If that changes, update the
// notice and the privacy wording before granting them.

// The visitor's saved choice. Kept in the browser's local storage; this is
// the only thing the notice itself stores, and it is strictly necessary to
// remember their choice.
export const CONSENT_STORAGE_KEY = "rg_cookie_consent";
export const CONSENT_VERSION = 2; // bump to ask everyone again after a wording change
export const CONSENT_MAX_AGE_DAYS = 180; // ask again after about six months
export const OPEN_SETTINGS_EVENT = "rg:open-cookie-settings";

// The Consent Mode signals that follow from a visitor's two choices.
function consentSignals({ analytics, advertising }) {
  const state = (allowed) => (allowed ? "granted" : "denied");
  return {
    analytics_storage: state(analytics),
    ad_storage: state(advertising),
    ad_user_data: state(advertising),
    ad_personalization: "denied",
    personalization_storage: "denied",
  };
}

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
    gtag('consent', 'update', {
      analytics_storage: saved.analytics ? 'granted' : 'denied',
      ad_storage: saved.advertising ? 'granted' : 'denied',
      ad_user_data: saved.advertising ? 'granted' : 'denied'
    });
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
      return { analytics: Boolean(saved.analytics), advertising: Boolean(saved.advertising) };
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

// "none", or two digits: analytics then advertising (for example "10").
export function getConsentSnapshot() {
  const saved = readSavedConsent();
  if (!saved) return "none";
  return `${saved.analytics ? 1 : 0}${saved.advertising ? 1 : 0}`;
}

export const getServerConsentSnapshot = () => "unknown";

// When consent is withdrawn (or refused), remove the Google cookies this site
// may have set earlier. Consent Mode stops further use but does not delete them.
function removeGoogleStorage({ analytics, advertising }) {
  const patterns = [];
  if (!analytics) patterns.push(/^_ga($|_)/);
  if (!advertising) patterns.push(/^_gc(l|_)|^_gac_/);
  if (patterns.length === 0) return;

  const labels = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < labels.length - 1; i += 1) {
    domains.push(`; domain=.${labels.slice(i).join(".")}`);
  }

  document.cookie.split(";").forEach((pair) => {
    const name = pair.split("=")[0].trim();
    if (!patterns.some((pattern) => pattern.test(name))) return;
    domains.forEach((domain) => {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    });
  });

  if (!advertising) {
    try {
      window.localStorage.removeItem("_gcl_ls");
    } catch {
      // Storage blocked: nothing to remove.
    }
  }
}

export function saveConsent({ analytics, advertising }) {
  memoryChoice = { analytics, advertising };
  try {
    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        v: CONSENT_VERSION,
        analytics,
        advertising,
        ts: new Date().toISOString(),
      }),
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

  window.gtag("consent", "update", consentSignals({ analytics, advertising }));
  window.dataLayer.push({
    event: "rg_consent_update",
    rg_analytics_consent: analytics,
    rg_advertising_consent: advertising,
  });
  removeGoogleStorage({ analytics, advertising });

  listeners.forEach((callback) => callback());
}
