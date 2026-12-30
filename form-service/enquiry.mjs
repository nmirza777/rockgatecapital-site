// Checks a website enquiry and emails it on. Nothing is saved and nothing the
// visitor typed is ever written to a log. This file does not care which company
// hosts it; see aws-lambda.mjs for the adapter.

const PROPERTY_OPTIONS = [
  "Owner-occupied premises",
  "Semi-commercial property",
  "Investment purchase",
];

const MAX_BODY = 5000;
const MIN_FILL_MS = 2500; // robots submit faster than a person can
const PER_VISITOR = 5; // enquiries from one address...
const WINDOW_MS = 10 * 60 * 1000; // ...in ten minutes

// Removes line breaks and other control characters, so nothing typed into the
// form can add extra lines or headers to the email.
const clean = (value) =>
  typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim() : "";

export function checkEnquiry(input) {
  if (!input || typeof input !== "object") return null;
  if (input.leave_blank) return null;
  if (!(Number(input.elapsed) >= MIN_FILL_MS)) return null;

  const enquiry = {
    name: clean(input.name),
    telephone: clean(input.telephone),
    email: clean(input.email),
    property: clean(input.property),
    amount: clean(input.amount),
    deadline: clean(input.deadline),
  };

  const digits = enquiry.telephone.replace(/\D/g, "").length;
  const valid =
    enquiry.name.length >= 1 &&
    enquiry.name.length <= 100 &&
    /^[0-9 +().-]{7,30}$/.test(enquiry.telephone) &&
    digits >= 7 &&
    enquiry.email.length <= 254 &&
    /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(enquiry.email) &&
    PROPERTY_OPTIONS.includes(enquiry.property) &&
    enquiry.amount.length <= 50 &&
    enquiry.deadline.length <= 100;

  return valid ? enquiry : null;
}

export function buildEmail(enquiry) {
  return {
    replyTo: enquiry.email,
    // No personal details in the subject line.
    subject: "Website enquiry: Commercial finance",
    text: [
      `Name: ${enquiry.name}`,
      `Telephone: ${enquiry.telephone}`,
      `Email: ${enquiry.email}`,
      `Property: ${enquiry.property}`,
      `Amount required: ${enquiry.amount || "-"}`,
      `Important deadline: ${enquiry.deadline || "-"}`,
    ].join("\n"),
  };
}

// send(email) must only resolve once the email service has accepted the message.
export function createEnquiryHandler({ send, allowedOrigins, now = Date.now }) {
  const recent = new Map(); // held in memory only, for a few minutes

  function tooMany(visitor) {
    const cutoff = now() - WINDOW_MS;
    for (const [key, times] of recent) {
      if (times.every((time) => time < cutoff)) recent.delete(key);
    }
    const times = (recent.get(visitor) || []).filter((time) => time >= cutoff);
    times.push(now());
    recent.set(visitor, times);
    return times.length > PER_VISITOR;
  }

  return async function handle({ method, origin, contentType, body, visitor }) {
    const allowed = allowedOrigins.includes(origin);
    const headers = {
      "content-type": "application/json",
      "cache-control": "no-store",
      vary: "Origin",
      ...(allowed && {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST",
        "access-control-allow-headers": "content-type",
      }),
    };
    const reply = (status, ok) => ({ status, headers, body: JSON.stringify({ ok }) });

    if (!allowed) return reply(403, false);
    if (method === "OPTIONS") return { status: 204, headers, body: "" };
    if (method !== "POST") return reply(405, false);
    if (!String(contentType || "").startsWith("application/json")) return reply(415, false);
    if (typeof body !== "string" || body.length > MAX_BODY) return reply(413, false);

    let input;
    try {
      input = JSON.parse(body);
    } catch {
      return reply(400, false);
    }

    const enquiry = checkEnquiry(input);
    if (!enquiry) return reply(400, false);
    if (tooMany(visitor || "unknown")) return reply(429, false);

    try {
      await send(buildEmail(enquiry));
    } catch (error) {
      console.error("Email not accepted:", error?.name || "Error"); // never the details
      return reply(502, false);
    }
    return reply(200, true);
  };
}
