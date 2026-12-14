"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { basePath } from "@/lib/basePath";
import {
  OPEN_SETTINGS_EVENT,
  clearUnconsentedStorage,
  getConsentSnapshot,
  getServerConsentSnapshot,
  saveConsent,
  subscribeConsent,
} from "@/lib/tracking";
import styles from "./CookieConsent.module.css";

// Cookie notice. Analytics and advertising measurement are both off until the
// visitor allows them; Accept all and Reject all are equally prominent, each
// purpose can be chosen separately, and the choice can be changed or withdrawn
// at any time from the "Cookie settings" link in the footer.
export default function CookieConsent() {
  // "unknown" while the page loads, "none", or e.g. "10" (analytics, advertising).
  const status = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const [reopened, setReopened] = useState(false);
  const [choosing, setChoosing] = useState(false);
  // Tick boxes are unticked unless the visitor has previously allowed the purpose.
  const [ticked, setTicked] = useState({ analytics: false, advertising: false });
  const headingRef = useRef(null);

  useEffect(() => {
    clearUnconsentedStorage();
  }, []);

  useEffect(() => {
    const reopen = () => {
      const current = getConsentSnapshot();
      setTicked({ analytics: current[0] === "1", advertising: current[1] === "1" });
      setChoosing(true);
      setReopened(true);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  useEffect(() => {
    // Move focus to the notice only when it was opened on request, not on a first visit.
    if (reopened) headingRef.current?.focus();
  }, [reopened]);

  const visible = status === "none" || (status !== "unknown" && reopened);

  function choose(choice) {
    saveConsent(choice);
    setChoosing(false);

    if (reopened) {
      setReopened(false);
      document.getElementById("rg-cookie-settings")?.focus();
    }
  }

  if (!visible) return null;

  return (
    <section className={styles.notice} role="region" aria-labelledby="rg-cookie-heading">
      <h2 id="rg-cookie-heading" className={styles.heading} ref={headingRef} tabIndex={-1}>
        Cookies on this website
      </h2>
      <p className={styles.text}>
        We would like to use Google cookies and similar technologies for two optional purposes:
        analytics, to understand how visitors use this website, and advertising measurement, to
        see whether our Google adverts lead to booked calls. Both stay off unless you allow them.
        Our booking calendar (Calendly) may set its own cookies if you choose to use it. See our{" "}
        <a href={`${basePath}/privacy#website`}>Privacy Policy</a> for details.
      </p>

      {choosing && (
        <fieldset className={styles.options}>
          <legend className={styles.legend}>Choose what to allow</legend>
          <label className={styles.option}>
            <input
              type="checkbox"
              checked={ticked.analytics}
              onChange={(e) => setTicked({ ...ticked, analytics: e.target.checked })}
            />
            <span>
              <strong>Analytics</strong>: how visitors use this website
            </span>
          </label>
          <label className={styles.option}>
            <input
              type="checkbox"
              checked={ticked.advertising}
              onChange={(e) => setTicked({ ...ticked, advertising: e.target.checked })}
            />
            <span>
              <strong>Advertising measurement</strong>: whether our Google adverts lead to booked
              calls
            </span>
          </label>
        </fieldset>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className="button button--primary"
          onClick={() => choose({ analytics: true, advertising: true })}
        >
          Accept all
        </button>
        <button
          type="button"
          className="button button--primary"
          onClick={() => choose({ analytics: false, advertising: false })}
        >
          Reject all
        </button>
      </div>

      {choosing ? (
        <button
          type="button"
          className={`button button--outline ${styles.save}`}
          onClick={() => choose(ticked)}
        >
          Save my choices
        </button>
      ) : (
        <button type="button" className={styles.chooseLink} onClick={() => setChoosing(true)}>
          Choose which to allow
        </button>
      )}
    </section>
  );
}
