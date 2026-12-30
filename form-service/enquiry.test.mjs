// Run with: node --test form-service/enquiry.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { checkEnquiry, createEnquiryHandler } from "./enquiry.mjs";

const good = {
  name: "Test Person",
  telephone: "07000 000000",
  email: "test@example.com",
  property: "Investment purchase",
  amount: "",
  deadline: "",
  leave_blank: "",
  elapsed: 9000,
};
const ORIGIN = "https://rockgatecapital.co.uk";
const request = (input, over = {}) => ({
  method: "POST", origin: ORIGIN, contentType: "application/json",
  body: JSON.stringify(input), visitor: "a", ...over,
});
const setup = (send = async () => {}) => {
  const sent = [];
  const handle = createEnquiryHandler({
    allowedOrigins: [ORIGIN],
    send: async (email) => { sent.push(email); await send(email); },
  });
  return { handle, sent };
};

test("a good enquiry is sent, with reply-to set to the customer", async () => {
  const { handle, sent } = setup();
  const result = await handle(request(good));
  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(result.body), { ok: true });
  assert.equal(sent[0].replyTo, "test@example.com");
  assert.ok(!sent[0].subject.includes("Test Person"));
});

test("success is not reported when the email service refuses", async () => {
  const { handle } = setup(async () => { throw new Error("no"); });
  const result = await handle(request(good));
  assert.equal(result.status, 502);
  assert.deepEqual(JSON.parse(result.body), { ok: false });
});

for (const [label, change] of [
  ["missing name", { name: "   " }],
  ["bad email", { email: "nobody@nowhere" }],
  ["two email addresses", { email: "a@example.com, b@example.com" }],
  ["bad phone", { telephone: "call me" }],
  ["phone with too few digits", { telephone: "+ ( ) - - 1" }],
  ["unknown property", { property: "Castle" }],
  ["very long amount", { amount: "9".repeat(51) }],
  ["spam trap filled", { leave_blank: "http://spam.example" }],
  ["filled in too fast", { elapsed: 300 }],
  ["no timing", { elapsed: undefined }],
]) {
  test(`refused: ${label}`, async () => {
    const { handle, sent } = setup();
    assert.equal((await handle(request({ ...good, ...change }))).status, 400);
    assert.equal(sent.length, 0);
  });
}

test("line breaks cannot add lines or headers to the email", () => {
  const enquiry = checkEnquiry({ ...good, name: "A\r\nBcc: x@example.com" });
  assert.equal(enquiry.name, "A Bcc: x@example.com");
});

test("other websites, other methods and huge requests are refused", async () => {
  const { handle, sent } = setup();
  assert.equal((await handle(request(good, { origin: "https://evil.example" }))).status, 403);
  assert.equal((await handle(request(good, { method: "GET" }))).status, 405);
  assert.equal((await handle(request(good, { method: "OPTIONS" }))).status, 204);
  assert.equal((await handle(request(good, { contentType: "text/plain" }))).status, 415);
  assert.equal((await handle(request(good, { body: "x".repeat(6000) }))).status, 413);
  assert.equal((await handle(request(good, { body: "{not json" }))).status, 400);
  assert.equal(sent.length, 0);
});

test("one visitor cannot send more than five in ten minutes", async () => {
  const { handle, sent } = setup();
  const statuses = [];
  for (let i = 0; i < 6; i += 1) statuses.push((await handle(request(good))).status);
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
  assert.equal(sent.length, 5);
});
