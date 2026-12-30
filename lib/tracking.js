// Google Tag Manager and cookie consent (Basic Consent Mode, Consent Mode v2).
//
// "Basic" means no Google tag is loaded until the visitor allows it:
//  1. consentDefaultScript() runs first in <head>. It sets every optional
//     consent signal to "denied", re-applies the visitor's saved choice, and
//     strips personal details from the page address.
//  2. gtmLoaderScript() runs second. It loads Tag Manager only if the saved
//     choice allows a purpose the container is used for.
//  3. components/CookieConsent.js shows the notice. saveConsent() loads Tag
//     Manager when permission is first given, and reloads the page to remove it
//     when permission is withdrawn.
//
// Two separate optional choices are offered:
//  - analytics               -> analytics_storage
//  - advertising measurement -> ad_storage and ad_user_data (lets Google Ads
//                               report whether an advert led to a booking)
// ad_personalization and personalization_storage always stay "denied": the site
// does no remarketing or personalised advertising. If that changes, update the
// notice and the privacy wording before granting them.

import { siteConfig } from "./siteConfig";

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

// True if this choice allows a purpose that the Tag Manager container is used for.
function needsGtm(choice) {
  return siteConfig.gtmPurposes.some((purpose) => Boolean(choice?.[purpose]));
}

// Page address parameters that could carry personal or financial details, for
// example if a booking or form tool redirects back with them. They are removed
// before any Google tag can read the address.
const PRIVATE_PARAMS =
  "^(name|full_name|first_name|last_name|email|phone|telephone|mobile|invitee_.*|answer_\\d+|a\\d+|text_reminder_number)$";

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
gtag('set', 'allow_ad_personalization_signals', false);
try {
  var url = new URL(window.location.href);
  var privateParam = new RegExp(${JSON.stringify(PRIVATE_PARAMS)}, 'i');
  var found = [];
  url.searchParams.forEach(function (value, key) {
    if (privateParam.test(key) || value.indexOf('@') > -1) found.push(key);
  });
  if (found.length) {
    found.forEach(function (key) { url.searchParams.delete(key); });
    window.history.replaceState(window.history.state, '', url.toString());
  }
} catch (e) {}
try {
  var saved = JSON.parse(window.localStorage.getItem('${CONSENT_STORAGE_KEY}'));
  var maxAge = ${CONSENT_MAX_AGE_DAYS} * 24 * 60 * 60 * 1000;
  if (saved && saved.v === ${CONSENT_VERSION} && Date.now() - Date.parse(saved.ts) < maxAge) {
    window.rgConsent = { analytics: !!saved.analytics, advertising: !!saved.advertising };
    gtag('consent', 'update', {
      analytics_storage: saved.analytics ? 'granted' : 'denied',
      ad_storage: saved.advertising ? 'granted' : 'denied',
      ad_user_data: saved.advertising ? 'granted' : 'denied'
    });
  }
} catch (e) {}
`;
}

// Defines window.rgLoadGtm() (Google's standard Tag Manager snippet, unchanged
// apart from the container ID) and calls it straight away only if the visitor
// has already allowed a purpose the container is used for.
export function gtmLoaderScript(gtmId) {
  return `window.rgLoadGtm = function () {
if (window.rgGtmLoaded) return;
window.rgGtmLoaded = true;
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');
};
if (${JSON.stringify(siteConfig.gtmPurposes)}.some(function (p) { return window.rgConsent && window.rgConsent[p]; })) {
  window.rgLoadGtm();
}`;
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
  // A choice changed in another tab applies to this one too.
  const onStorage = (event) => {
    if (event.key !== CONSENT_STORAGE_KEY) return;
    const saved = readSavedConsent();
    if (saved) applyConsent(saved);
    callback();
  };
  listeners.add(callback);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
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

// Puts a choice into effect on this page.
function applyConsent({ analytics, advertising }) {
  const previous = window.rgConsent;
  const withdrawn =
    previous &&
    ((previous.analytics && !analytics) || (previous.advertising && !advertising));
  window.rgConsent = { analytics, advertising };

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

  if (withdrawn && window.rgGtmLoaded) {
    // A loaded tag cannot be unloaded, so start the page again without it.
    window.location.reload();
    return;
  }
  if (needsGtm({ analytics, advertising })) window.rgLoadGtm?.();
}

// A website enquiry that was sent successfully. Records nothing unless the
// visitor allowed advertising cookies. No details of the enquiry are passed on.
export function reportLead() {
  if (!window.rgGtmLoaded || !window.rgConsent?.advertising) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: "generate_lead" });
}

// Run once on each page: clears Google cookies the current choice does not allow.
export function clearUnconsentedStorage() {
  removeGoogleStorage(readSavedConsent() || { analytics: false, advertising: false });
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

  applyConsent({ analytics, advertising });
  listeners.forEach((callback) => callback());
}
