"use client";

import { useEffect } from "react";

// Tells Tag Manager when a booking has actually been made.
//
// Calendly's embedded calendar (both the one in the contact section and the one
// in the booking assistant) posts "calendly.event_scheduled" to the page only
// after a booking succeeds. Button clicks, page views, choosing a time and form
// errors send other messages or none, so they are ignored.
//
// Nothing from the Calendly message is passed on: the event carries no name,
// email, phone number or booking details.
export default function BookingConversion() {
  useEffect(() => {
    // Booking references already reported. Held in memory only, and used only
    // so that a repeated message cannot count one booking twice.
    const reported = new Set();

    function onMessage(message) {
      if (message.origin !== "https://calendly.com") return;
      if (message.data?.event !== "calendly.event_scheduled") return;

      const reference = message.data.payload?.invitee?.uri;
      if (reference) {
        if (reported.has(reference)) return;
        reported.add(reference);
      }

      // Without permission Tag Manager is not loaded. Do not queue the event,
      // or it would be sent if the visitor accepted later.
      if (!window.rgGtmLoaded) return;

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "generate_lead" });
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return null;
}
