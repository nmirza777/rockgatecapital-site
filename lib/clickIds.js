// Keeps a Google Ads click ID in the page address while a visitor moves around
// the site, so it is still there if they later allow advertising measurement.
//
// Nothing is saved (no cookie or browser storage) and nothing is sent anywhere:
// the ID is only copied from the current address onto an internal link at the
// moment that link is used. Google's tags stay unloaded without consent, and
// once a visitor refuses advertising measurement the ID is no longer copied.
import { readSavedConsent } from "./tracking";

const CLICK_ID_PARAMS = ["gclid", "gbraid", "wbraid"];
// Click IDs are opaque codes. Anything else (an email address, say) is ignored.
const CLICK_ID_VALUE = /^[A-Za-z0-9_-]{1,512}$/;
const ORIGINAL_HREF = "data-rg-href";

function updateLink(event) {
  const link = event.target?.closest?.("a[href]");
  if (!link) return;

  // Always work from the link as written, so an earlier copy can be undone.
  const original = link.getAttribute(ORIGINAL_HREF) ?? link.getAttribute("href");
  const here = new URL(window.location.href);
  const target = new URL(original, here);
  if (target.origin !== here.origin) return; // never add it to other websites

  const saved = readSavedConsent();
  const refused = saved !== null && !saved.advertising;
  let added = false;

  if (!refused) {
    CLICK_ID_PARAMS.forEach((name) => {
      const value = here.searchParams.get(name);
      if (value && CLICK_ID_VALUE.test(value) && !target.searchParams.has(name)) {
        target.searchParams.set(name, value);
        added = true;
      }
    });
  }

  if (added) {
    link.setAttribute(ORIGINAL_HREF, original);
    link.setAttribute("href", `${target.pathname}${target.search}${target.hash}`);
  } else if (link.hasAttribute(ORIGINAL_HREF)) {
    link.setAttribute("href", original);
    link.removeAttribute(ORIGINAL_HREF);
  }
}

// Watches links inside "root". pointerdown covers mouse and touch (including
// "open in new tab"), focusin covers the keyboard, click covers the rest.
export function keepClickIdsOn(root) {
  const events = ["pointerdown", "focusin", "click"];
  events.forEach((type) => root.addEventListener(type, updateLink, true));
  return () => events.forEach((type) => root.removeEventListener(type, updateLink, true));
}
