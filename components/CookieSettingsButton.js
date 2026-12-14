"use client";

import { OPEN_SETTINGS_EVENT } from "@/lib/tracking";
import styles from "./CookieSettingsButton.module.css";

// Footer link that reopens the cookie notice so a visitor can change their choice.
export default function CookieSettingsButton() {
  return (
    <button
      type="button"
      id="rg-cookie-settings"
      className={styles.link}
      onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
    >
      Cookie settings
    </button>
  );
}
