"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { basePath } from "@/lib/basePath";
import {
  OPEN_SETTINGS_EVENT,
  getConsentSnapshot,
  getServerConsentSnapshot,
  saveConsent,
  subscribeConsent,
} from "@/lib/tracking";
import styles from "./CookieConsent.module.css";

// Cookie notice. Analytics is off until the visitor accepts; Accept and Reject
// are equally prominent, and the choice can be changed at any time from the
// "Cookie settings" link in the footer.
export default function CookieConsent() {
  // "unknown" while the page loads, then "none", "accepted" or "rejected".
  const status = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const [reopened, setReopened] = useState(false);
  const headingRef = useRef(null);

  useEffect(() => {
    const reopen = () => setReopened(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  useEffect(() => {
    // Move focus to the notice only when it was opened on request, not on a first visit.
    if (reopened) headingRef.current?.focus();
  }, [reopened]);

  const visible = status === "none" || (status !== "unknown" && reopened);

  function choose(analytics) {
    saveConsent({ analytics });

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
        We would like to use analytics cookies and similar technologies, set through Google Tag
        Manager, to understand how visitors use this website and to improve it. They stay off
        unless you accept. Our booking calendar (Calendly) may set its own cookies if you choose
        to use it. See our{" "}
        <a href={`${basePath}/privacy#website`}>Privacy Policy</a> for details.
      </p>
      {status !== "none" && (
        <p className={styles.current}>
          Your current choice: analytics {status === "accepted" ? "accepted" : "rejected"}.
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className="button button--primary" onClick={() => choose(true)}>
          Accept analytics
        </button>
        <button type="button" className="button button--primary" onClick={() => choose(false)}>
          Reject analytics
        </button>
      </div>
    </section>
  );
}
