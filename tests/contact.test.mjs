import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/contact.js";
const input = {
  formType: "sponsorship",
  name: "Test Visitor",
  email: "visitor@example.com",
  company: "Example",
  message: "A campaign inquiry",
  turnstileToken: "test-only",
  submissionId: "12345678-1234-1234-1234-123456789012",
};
const request = (payload = input, origin = "https://bradleyminnich.com") =>
  new Request("https://bradleyminnich.com/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(payload),
  });
const env = {
  RESEND_API_KEY: "test",
  CONTACT_FROM_EMAIL: "test@example.com",
  CONTACT_TO_EMAIL: "test@example.com",
  TURNSTILE_SECRET_KEY: "test",
  CONTACT_RATE_LIMITER: { limit: async () => ({ success: true }) },
};
test("rejects untrusted origins", async () =>
  assert.equal(
    (
      await onRequestPost({
        request: request(input, "https://other.example"),
        env,
      })
    ).status,
    403,
  ));
test("requires valid visitor email and message", async () =>
  assert.equal(
    (await onRequestPost({ request: request({ ...input, email: "bad" }), env }))
      .status,
    400,
  ));
test("rejects bots without reporting delivery", async () => {
  const r = await onRequestPost({
    request: request({ ...input, honeypot: "spam" }),
    env,
  });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).delivered, false);
});
test("fails closed if email or spam protection is unconfigured", async () => {
  const r = await onRequestPost({ request: request(), env: {} });
  assert.equal(r.status, 503);
  assert.equal((await r.json()).delivered, false);
});
test("enforces rate limiting before any email request", async () => {
  const r = await onRequestPost({
    request: request(),
    env: {
      ...env,
      CONTACT_RATE_LIMITER: { limit: async () => ({ success: false }) },
    },
  });
  assert.equal(r.status, 429);
});
test("provider errors never produce a successful state", async () => {
  const old = global.fetch;
  global.fetch = async (url) =>
    url.includes("turnstile")
      ? Response.json({ success: true, hostname: "bradleyminnich.com" })
      : Response.json({ error: "unavailable" }, { status: 503 });
  try {
    const r = await onRequestPost({ request: request(), env });
    assert.equal(r.status, 502);
    assert.equal((await r.json()).delivered, false);
  } finally {
    global.fetch = old;
  }
});
test("success requires verified spam check and a real provider message ID", async () => {
  const old = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return url.includes("turnstile")
      ? Response.json({ success: true, hostname: "bradleyminnich.com" })
      : Response.json({ id: "test-message-id" });
  };
  try {
    const r = await onRequestPost({ request: request(), env });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).delivered, true);
    assert.equal(
      calls[1].options.headers["Idempotency-Key"],
      "inquiry-" + input.submissionId,
    );
    assert.equal(JSON.parse(calls[1].options.body).to[0], "test@example.com");
  } finally {
    global.fetch = old;
  }
});
test("rejects mismatched Turnstile hostnames", async () => {
  const old = global.fetch;
  global.fetch = async () =>
    Response.json({ success: true, hostname: "attacker.example" });
  try {
    assert.equal(
      (await onRequestPost({ request: request(), env })).status,
      400,
    );
  } finally {
    global.fetch = old;
  }
});
