// Optional Cloudflare deployment only. GitHub Pages serves contact links without a form.
const reply = (message, status = 200, delivered = false) =>
  new Response(JSON.stringify({ message, delivered }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
const fields = {
  name: 120,
  email: 180,
  company: 180,
  website: 240,
  inquiryType: 80,
  collaborationType: 120,
  budget: 120,
  timeline: 120,
  message: 5000,
  honeypot: 180,
};
export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin !== (env.SITE_ORIGIN || "https://bradleyminnich.com"))
    return reply("This request is not allowed.", 403);
  if (!request.headers.get("Content-Type")?.includes("application/json"))
    return reply("Please send JSON.", 415);
  if (Number(request.headers.get("Content-Length") || 0) > 20000)
    return reply("Your inquiry is too long.", 413);
  let payload;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 20000)
      return reply("Your inquiry is too long.", 413);
    payload = JSON.parse(raw);
  } catch {
    return reply("Please send a valid inquiry.", 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    return reply("Please send a valid inquiry.", 400);
  for (const [key, max] of Object.entries(fields)) {
    if (
      payload[key] != null &&
      (typeof payload[key] !== "string" || payload[key].length > max)
    )
      return reply("Please check the " + key + " field.", 400);
  }
  const values = Object.fromEntries(
    Object.keys(fields).map((key) => [key, (payload[key] || "").trim()]),
  );
  if (values.honeypot) return reply("Your inquiry could not be accepted.", 400);
  if (
    !["general", "sponsorship", "collaboration"].includes(payload.formType) ||
    !values.name ||
    !values.message ||
    !/^\S+@\S+\.\S+$/.test(values.email)
  )
    return reply(
      "Please include your name, a valid email, and a message.",
      400,
    );
  if (values.website) {
    try {
      const u = new URL(values.website);
      if (!["https:", "http:"].includes(u.protocol)) throw new Error();
    } catch {
      return reply("Please enter a valid website URL.", 400);
    }
  }
  if (
    !env.RESEND_API_KEY ||
    !env.CONTACT_FROM_EMAIL ||
    !env.CONTACT_TO_EMAIL ||
    !env.TURNSTILE_SECRET_KEY ||
    !env.CONTACT_RATE_LIMITER?.limit
  )
    return reply(
      "The inquiry service is unavailable. Please use the email link.",
      503,
    );
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const allowed = await env.CONTACT_RATE_LIMITER.limit({ key: ip });
    if (!allowed.success)
      return reply("Too many inquiries. Please try again later.", 429);
    if (
      typeof payload.turnstileToken !== "string" ||
      payload.turnstileToken.length > 4000
    )
      return reply("Please complete the spam check.", 400);
    const verification = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: payload.turnstileToken,
          remoteip: ip,
        }),
      },
    );
    const check = await verification.json();
    if (
      !check.success ||
      check.hostname !==
        new URL(env.SITE_ORIGIN || "https://bradleyminnich.com").hostname
    )
      return reply("Please complete the spam check again.", 400);
    if (
      typeof payload.submissionId !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(payload.submissionId)
    )
      return reply("Please reload the page and try again.", 400);
    const destinations = {
      sponsorship: env.PARTNERSHIP_TO_EMAIL,
      merch: env.MERCH_TO_EMAIL,
    };
    const to =
      payload.formType === "sponsorship"
        ? destinations.sponsorship
        : values.inquiryType === "Merchandise support"
          ? destinations.merch
          : null;
    const text = Object.entries(values)
      .filter(([key, value]) => key !== "honeypot" && value)
      .map(([key, value]) => key + ": " + value)
      .join("\n\n");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "inquiry-" + payload.submissionId,
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: [to || env.CONTACT_TO_EMAIL],
        reply_to: values.email,
        subject: "Website inquiry: " + payload.formType,
        text,
      }),
    });
    if (!response.ok)
      return reply(
        "Your inquiry could not be delivered. Please use the email link.",
        502,
      );
    const result = await response.json();
    if (!result.id)
      return reply(
        "Delivery could not be confirmed. Please use the email link.",
        502,
      );
    return reply(
      "Thanks — your inquiry was accepted by our email service.",
      200,
      true,
    );
  } catch {
    return reply(
      "Your inquiry could not be delivered. Please use the email link.",
      502,
    );
  }
}
