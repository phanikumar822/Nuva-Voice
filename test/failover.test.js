const test = require("node:test");
const assert = require("node:assert/strict");
const {
  FailoverState,
  configuredProviders,
  failoverTargets,
  isRecoverableError,
  shortReason,
  buildHandoff,
} = require("../app/failover");

test("configuredProviders deduplicates shared key slots and requires base URL for custom", () => {
  const list = configuredProviders(
    {
      geminiSecret: "g",
      routerSecret: "r",
      secret: "o",
      customSecret: "c",
    },
    {},
  );
  assert.deepEqual(
    list.map((p) => p.id),
    ["openrouter", "openai", "google"],
  );
  const withCustom = configuredProviders(
    {
      geminiSecret: "g",
      customSecret: "c",
      customBaseUrl: "https://example.com/v1",
    },
    {},
  );
  assert.deepEqual(
    withCustom.map((p) => p.id),
    ["google", "custom"],
  );
});

test("failoverTargets skips the same exhausted key slot (gemini never fails over to google)", () => {
  const config = { geminiSecret: "g", routerSecret: "r", secret: "o" };
  assert.deepEqual(
    failoverTargets("gemini", config, {}).map((p) => p.id),
    ["openrouter", "openai"],
  );
  assert.deepEqual(
    failoverTargets("api", config, {}).map((p) => p.id),
    ["openrouter", "google"],
  );
});

test("isRecoverableError distinguishes rate limits/outages from user stops and safety pauses", () => {
  for (const msg of [
    "Gemini Live rate limit reached. Try again shortly.",
    "OpenRouter needs more credits.",
    "OpenAI returned 503. Check model availability.",
    "Google timed out. Try again.",
    "Check your OpenRouter API key.",
    "Gemini Live request failed. Check model access and quota.",
    "HTTP 429",
  ])
    assert.equal(isRecoverableError(msg), true, msg);

  for (const msg of [
    "Cancelled",
    "Action cancelled",
    "Paused. You took over.",
    "Paused · You took control",
    "Paused · The target changed. Ask again.",
    "Paused · Duplicate tool request.",
    "Unsupported tool request.",
    "No action taken.",
  ])
    assert.equal(isRecoverableError(msg), false, msg);
});

test("FailoverState cascades once per distinct provider and never loops", () => {
  const config = { geminiSecret: "g", routerSecret: "r", secret: "o" };
  const state = new FailoverState();
  const first = state.next("gemini", "Gemini Live rate limit reached.", config, {});
  assert.equal(first.id, "openrouter");
  const second = state.next("openrouter", "OpenRouter returned 429.", config, {});
  assert.equal(second.id, "openai");
  const third = state.next("openai", "OpenAI timed out.", config, {});
  assert.equal(third, null);
  state.reset();
  assert.equal(
    state.next("gemini", "Gemini Live rate limit reached.", config, {}).id,
    "openrouter",
  );
});

test("FailoverState ignores non-recoverable errors and prompts for backup keys when missing", () => {
  const single = { geminiSecret: "g" };
  const state = new FailoverState();
  assert.equal(state.next("gemini", "Cancelled", single, {}), null);
  assert.match(state.backupHint("gemini", single, {}), /backup API key/i);
  assert.equal(
    state.backupHint("gemini", { geminiSecret: "g", routerSecret: "r" }, {}),
    "",
  );
});

test("buildHandoff stays compact and preserves the goal and recent completed steps", () => {
  const handoff = buildHandoff({
    request: "Open Chrome and search for weather in Hyderabad",
    from: "gemini",
    reason: "Gemini Live rate limit reached. Try again shortly.",
    actions: ["open: chrome", "click: Search", "type: weather"],
    lastReply: "Opened Chrome.",
  });
  assert.match(handoff, /Gemini Live stopped \(rate limit\)/);
  assert.match(handoff, /Open Chrome and search for weather in Hyderabad/);
  assert.match(handoff, /- open: chrome/);
  assert.match(handoff, /Do not repeat completed actions/);
  assert.equal(shortReason("OpenRouter needs more credits."), "out of credits");
  assert(handoff.length <= 1200);
});
