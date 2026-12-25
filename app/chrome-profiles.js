const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const validDir = /^(?:Default|Profile \d+)$/;

const ordinals = {
  first: 1,
  one: 1,
  "1st": 1,
  pehla: 1,
  "पहला": 1,
  second: 2,
  two: 2,
  "2nd": 2,
  dusra: 2,
  doosra: 2,
  "दूसरा": 2,
  third: 3,
  three: 3,
  "3rd": 3,
  teesra: 3,
  "तीसरा": 3,
  fourth: 4,
  four: 4,
  "4th": 4,
  chautha: 4,
  "चौथा": 4,
  fifth: 5,
  five: 5,
  "5th": 5,
  panchwa: 5,
  "पांचवा": 5,
  sixth: 6,
  six: 6,
  "6th": 6,
  seventh: 7,
  seven: 7,
  "7th": 7,
  eighth: 8,
  eight: 8,
  "8th": 8,
  ninth: 9,
  nine: 9,
  "9th": 9,
  tenth: 10,
  ten: 10,
  "10th": 10,
};

function localStatePath(platform = process.platform, env = process.env) {
  if (platform === "win32" && env.LOCALAPPDATA)
    return path.join(env.LOCALAPPDATA, "Google", "Chrome", "User Data", "Local State");
  if (platform === "darwin" && env.HOME)
    return path.join(env.HOME, "Library", "Application Support", "Google", "Chrome", "Local State");
  if (platform === "linux" && env.HOME)
    return path.join(env.HOME, ".config", "google-chrome", "Local State");
  return "";
}

function chromeExecutable(platform = process.platform, env = process.env) {
  if (platform === "win32") {
    const candidates = [
      env.PROGRAMFILES && path.join(env.PROGRAMFILES, "Google", "Chrome", "Application", "chrome.exe"),
      env["PROGRAMFILES(X86)"] &&
        path.join(env["PROGRAMFILES(X86)"], "Google", "Chrome", "Application", "chrome.exe"),
      env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, "Google", "Chrome", "Application", "chrome.exe"),
    ].filter(Boolean);
    return candidates.find((file) => fs.existsSync(file)) || "";
  }
  if (platform === "darwin") {
    const app = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    return fs.existsSync(app) ? app : "";
  }
  return "";
}

// Reads only profile directory IDs and display names (never cookies, passwords, or tokens).
// Sorted alphabetically to match Chrome's "Who's using Chrome?" grid order.
function readChromeProfiles(filePath = localStatePath()) {
  if (!filePath || !fs.existsSync(filePath)) return [];
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return [];
  }
  const cache = data?.profile?.info_cache;
  if (!cache || typeof cache !== "object") return [];
  const profiles = [];
  for (const [dir, info] of Object.entries(cache)) {
    if (!validDir.test(dir) || !info || typeof info !== "object") continue;
    const name = String(info.name || info.shortcut_name || dir).trim();
    const shortcut = String(info.shortcut_name || name).trim();
    profiles.push({
      dir,
      name,
      shortcut,
      // Safe human label without leaking full email addresses.
      display: name.includes("@") ? name.split("@")[0] : name,
    });
  }
  profiles.sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
  return profiles.map((p, i) => ({ ...p, index: i + 1 }));
}

function parseProfileQuery(input, { allowBare = true } = {}) {
  if (typeof input !== "string") return null;
  const raw = input.trim().toLowerCase().replace(/[.!?।]+$/u, "").replace(/\s+/g, " ");
  if (!raw) return null;
  // Direct numeric / ordinal value (only for explicit chrome_profile tool calls, never bare chat words)
  if (allowBare) {
    if (/^\d{1,2}$/.test(raw)) return { index: Number(raw) };
    if (Object.hasOwn(ordinals, raw)) return { index: ordinals[raw] };
  }

  // Voice / typed command patterns (English, Hindi, Hinglish)
  const ordKeys = Object.keys(ordinals).join("|");
  const idxMatch =
    new RegExp(
      `^(?:(?:please|can you|now|ab)\\s+)?(?:open|select|choose|pick|switch to|click|launch|use)\\s+(?:the\\s+)?(?:chrome\\s+)?(${ordKeys}|\\d{1,2})(?:st|nd|rd|th)?\\s+(?:chrome\\s+)?(?:account|profile|user|one)(?:\\s+in\\s+chrome)?$`,
      "i",
    ).exec(raw) ||
    new RegExp(
      `^(?:chrome\\s+)?(?:account|profile|user)\\s+(?:number\\s+)?(${ordKeys}|\\d{1,2})$`,
      "i",
    ).exec(raw) ||
    new RegExp(
      `^(${ordKeys}|\\d{1,2})(?:st|nd|rd|th)?\\s+(?:wala\\s+)?(?:chrome\\s+)?(?:account|profile)\\s+(?:kholo|khol do|select karo|choose karo|open karo|खोलो)$`,
      "i",
    ).exec(raw);
  if (idxMatch) {
    const token = idxMatch[1].toLowerCase();
    const index = /^\d+$/.test(token) ? Number(token) : ordinals[token];
    if (index >= 1) return { index };
  }

  // Named Chrome profile command: "open lucky profile", "select mycredits account"
  const nameMatch =
    /^(?:(?:please|can you|now|ab)\s+)?(?:open|select|choose|pick|switch to|click|launch|use)\s+(?:the\s+)?(?:chrome\s+)?(?:profile|account)\s+(.+)$/i.exec(
      raw,
    ) ||
    /^(?:(?:please|can you|now|ab)\s+)?(?:open|select|choose|pick|switch to|click|launch|use)\s+(?:the\s+)?(.+?)\s+(?:chrome\s+)?(?:profile|account)(?:\s+in\s+chrome)?$/i.exec(
      raw,
    );
  if (nameMatch) {
    const name = nameMatch[1].replace(/\s+in\s+chrome$/i, "").trim();
    if (name && !/^(?:new|a|an|my|this|that|another|other)$/.test(name)) {
      if (/^\d{1,2}$/.test(name)) return { index: Number(name) };
      if (Object.hasOwn(ordinals, name)) return { index: ordinals[name] };
      return { name };
    }
  }
  return null;
}

function findChromeProfile(query, profiles = readChromeProfiles()) {
  if (!profiles.length) return null;
  const parsed =
    typeof query === "object" && query !== null
      ? query
      : parseProfileQuery(String(query || "")) || {
          name: String(query || "").trim().toLowerCase(),
        };
  if (parsed.index != null) {
    if (parsed.index < 1 || parsed.index > profiles.length) return null;
    return profiles[parsed.index - 1];
  }
  const needle = (parsed.name || "").trim().toLowerCase();
  if (!needle) return null;
  return (
    profiles.find(
      (p) =>
        p.name.toLowerCase() === needle ||
        p.display.toLowerCase() === needle ||
        p.shortcut.toLowerCase() === needle,
    ) ||
    profiles.find(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.display.toLowerCase().includes(needle) ||
        p.shortcut.toLowerCase().includes(needle),
    ) ||
    null
  );
}

async function launchChromeProfile(profile, options = {}) {
  if (!profile || !validDir.test(profile.dir))
    throw Error("Invalid Chrome profile.");
  const exe = options.exe ?? chromeExecutable();
  if (!exe) throw Error("Google Chrome was not found on this computer.");
  const launcher = options.spawn ?? spawn;
  await new Promise((resolve, reject) => {
    const child = launcher(exe, [`--profile-directory=${profile.dir}`], {
      detached: true,
      stdio: "ignore",
    });
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref?.();
      resolve();
    });
  });
  return `Opened Chrome profile ${profile.index} (${profile.display}).`;
}

function parseChromeProfileCommand(input) {
  return parseProfileQuery(input, { allowBare: false });
}

module.exports = {
  readChromeProfiles,
  parseProfileQuery,
  parseChromeProfileCommand,
  findChromeProfile,
  launchChromeProfile,
  chromeExecutable,
  localStatePath,
};
