"use client";

import { useEffect, useRef, useState } from "react";
import PrivateZone from "./PrivateZone";
import styles from "./EnquiryForm.module.css";
import { siteConfig, telHref } from "@/lib/siteConfig";
import { enquiryEndpoint } from "@/lib/enquiryForm";
import { reportLead } from "@/lib/tracking";

const PROPERTY_OPTIONS = [
  "Owner-occupied premises",
  "Semi-commercial property",
  "Investment purchase",
];

// The browser checks these first; form-service/enquiry.mjs checks them again.
const NOT_BLANK = ".*\\S.*";
const PHONE = "[0-9 +().\\-]{7,30}";
const EMAIL = "[^@\\s]+@[^@\\s]+\\.[^@\\s]+";

export default function EnquiryForm() {
  return (
    // Sealed off so that Google tags cannot read what is typed here.
    <PrivateZone>
      <Fields />
    </PrivateZone>
  );
}

function Fields() {
  const [status, setStatus] = useState("idle"); // "idle" | "sending" | "sent" | "failed"
  const openedAt = useRef(0);
  const busy = useRef(false);
  const sentRef = useRef(null);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (status === "sent") sentRef.current?.focus();
  }, [status]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const entries = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("sending");

    try {
      if (!enquiryEndpoint) throw new Error("No form service is set up");
      // Details go in the body of the request, never in the web address.
      const response = await fetch(enquiryEndpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...entries, elapsed: Date.now() - openedAt.current }),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error("Not accepted");
      setStatus("sent");
      reportLead();
    } catch {
      // Nothing is cleared, so what the person typed stays on screen.
      setStatus("failed");
    } finally {
      busy.current = false;
    }
  }

  if (status === "sent") {
    return (
      <p className={styles.sent} role="status" tabIndex={-1} ref={sentRef}>
        Thank you. Your enquiry has been sent.
      </p>
    );
  }

  return (
    <form className={styles.form} method="post" onSubmit={handleSubmit}>
      <label className={styles.field}>
        Name
        <input name="name" type="text" autoComplete="name" maxLength={100} pattern={NOT_BLANK} required />
      </label>
      <label className={styles.field}>
        Telephone
        <input name="telephone" type="tel" autoComplete="tel" maxLength={30} pattern={PHONE} required />
      </label>
      <label className={`${styles.field} ${styles.wide}`}>
        Email
        <input name="email" type="email" autoComplete="email" maxLength={254} pattern={EMAIL} required />
      </label>
      <label className={`${styles.field} ${styles.wide}`}>
        Property
        <select name="property" defaultValue="" required>
          <option value="" disabled></option>
          {PROPERTY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Amount required
        <input name="amount" type="text" autoComplete="off" maxLength={50} />
      </label>
      <label className={styles.field}>
        Important deadline
        <input name="deadline" type="text" autoComplete="off" maxLength={100} />
      </label>

      {/* A trap for spam robots. People never see it or tab to it. */}
      <div className={styles.trap} aria-hidden="true">
        <input name="leave_blank" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button
        type="submit"
        className={`button button--accent ${styles.wide}`}
        aria-busy={status === "sending"}
        disabled={status === "sending"}
      >
        Discuss commercial finance
      </button>

      {status === "failed" && (
        <p className={`${styles.failed} ${styles.wide}`} role="alert">
          Sorry, your enquiry could not be sent. Please call{" "}
          <a href={telHref()}>{siteConfig.telephoneDisplay}</a>.
        </p>
      )}
    </form>
  );
}
