const { slots } = require("./providers");

// Fast screenshot + native tool-calling providers, ordered for quick handoff.
const order = [
  "openrouter",
  "openai",
  "google",
  "vercel",
  "deepseek",
  "trustedrouter",
  "custom",
];

const labels = {
  openai: "OpenAI",
  api: "OpenAI Realtime",
  google: "Google Gemini",
  gemini: "Gemini Live",
  openrouter: "OpenRouter",
  routerlive: "Gemini via OpenRouter",
  vercel: "Vercel AI Gateway",
  deepseek: "DeepSeek",
  trustedrouter: "TrustedRouter",
  custom: "Custom server",
};

const variables = {
  openai: "OPENAI_API_KEY",
  api: "OPENAI_API_KEY",
  google: "GEMINI_API_KEY",
  gemini: "GEMINI_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  routerlive: "OPENROUTER_API_KEY",
  vercel: "AI_GATEWAY_API_KEY",
  deepseek: "DEEPSEEK_API_KEY",
  trustedrouter: "TRUSTEDROUTER_API_KEY",
  custom: "OPENSKY_CUSTOM_API_KEY",
};

function hasKey(id, config = {}, env = process.env) {
  if (id === "custom") {
    return Boolean(
      config.customBaseUrl && (config.customSecret || env[variables.custom]),
    );
  }
  const slot = slots[id];
  const variable = variables[id];
  return Boolean((slot && config[slot]) || (variable && env[variable]));
}

// All distinct saved/env API key providers (one entry per shared key slot).
function configuredProviders(config = {}, env = process.env) {
  const seenSlots = new Set();
  const list = [];
  for (const id of order) {
    if (!hasKey(id, config, env)) continue;
    const slot = slots[id] || id;
    if (seenSlots.has(slot)) continue;
    seenSlots.add(slot);
    list.push({ id, name: labels[id] || id, slot });
  }
  return list;
}

// Backup providers that use a DIFFERENT key slot than the currently failing one.
function failoverTargets(activeId, config = {}, env = process.env) {
  const activeSlot = slots[activeId] || activeId;
  return configuredProviders(config, env).filter((p) => p.slot !== activeSlot);
}

const nonRecoverable =
  /cancel|you took|stop|duplicate|target changed|unsupported tool|invalid tool|no action taken|screen changed/i;

const recoverable =
  /\b(?:401|402|403|429|500|502|503|504)\b|rate limit|quota|over its limit|credits?|billing|temporarily unavailable|isn[’']t answering|overloaded|timed out|timeout|connection (?:was reset|failed)|could not reach|ended early|request failed|check your .*api key|model access/i;

function isRecoverableError(message) {
  if (typeof message !== "string" || !message.trim()) return false;
  if (nonRecoverable.test(message)) return false;
  return recoverable.test(message);
}

function shortReason(message) {
  const clean = String(message || "provider error")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  if (/rate limit|429|quota|over its limit/i.test(clean)) return "rate limit";
  if (/credit|402|billing/i.test(clean)) return "out of credits";
  if (/timed? ?out/i.test(clean)) return "timeout";
  if (/500|502|503|504|unavailable|overloaded|isn[’']t answering/i.test(clean))
    return "server unavailable";
  if (/401|403|api key/i.test(clean)) return "key/access error";
  return clean;
}

// Compact handoff payload (~<=1200 chars) so the backup model resumes smoothly
// without repeating completed actions or losing the user's goal.
function buildHandoff({ request, from, reason, actions = [], lastReply = "" }) {
  const goal = String(request || "").trim().slice(0, 400);
  const recent = (Array.isArray(actions) ? actions : [])
    .map((a) => String(a).replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(-6)
    .map((a) => `- ${a.slice(0, 120)}`)
    .join("\n");
  const lines = [
    `Continue this task automatically. ${labels[from] || from} stopped (${shortReason(reason)}).`,
    `User request: ${goal}`,
    `Completed so far:\n${recent || "- No confirmed actions yet."}`,
  ];
  const note = String(lastReply || "").replace(/\s+/g, " ").trim().slice(0, 180);
  if (note) lines.push(`Last note: ${note}`);
  lines.push(
    "Check the current screenshot and finish only the remaining steps. Do not repeat completed actions.",
  );
  return lines.join("\n\n").slice(0, 1200);
}

class FailoverState {
  constructor() {
    this.tried = new Set();
  }
  reset() {
    this.tried.clear();
  }
  next(activeId, errorMessage, config, env = process.env) {
    if (!isRecoverableError(errorMessage)) return null;
    const activeSlot = slots[activeId] || activeId;
    this.tried.add(activeSlot);
    const candidate = failoverTargets(activeId, config, env).find(
      (target) => !this.tried.has(target.slot),
    );
    if (!candidate) return null;
    this.tried.add(candidate.slot);
    return candidate;
  }
  backupHint(activeId, config, env = process.env) {
    return failoverTargets(activeId, config, env).length
      ? ""
      : "Tip: Add a backup API key in Connections so Nuva auto-switches on rate limits.";
  }
}

module.exports = {
  FailoverState,
  configuredProviders,
  failoverTargets,
  isRecoverableError,
  shortReason,
  buildHandoff,
  labels,
};
