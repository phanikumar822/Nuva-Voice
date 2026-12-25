const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { EventEmitter } = require("node:events");
const {
  readChromeProfiles,
  parseProfileQuery,
  findChromeProfile,
  launchChromeProfile,
} = require("../app/chrome-profiles");
const { local, validate } = require("../app/commands");

test("readChromeProfiles sorts alphabetically like Chrome's picker and skips unsafe dirs", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nuva-chrome-"));
  const file = path.join(tmp, "Local State");
  fs.writeFileSync(
    file,
    JSON.stringify({
      profile: {
        info_cache: {
          Default: { name: "Your Chrome", shortcut_name: "Home" },
          "Profile 1": { name: "Lucky", shortcut_name: "Lucky" },
          "Profile 4": { name: "iare.ac.in", shortcut_name: "Work" },
          "Profile 7": { name: "mycredits27@gmail.com", shortcut_name: "mycredits" },
          "Profile 10": { name: "e-DAM IARE", shortcut_name: "e-DAM IARE" },
          "../evil": { name: "Bad" },
        },
      },
    }),
  );
  const profiles = readChromeProfiles(file);
  assert.deepEqual(
    profiles.map((p) => [p.index, p.dir, p.display]),
    [
      [1, "Profile 10", "e-DAM IARE"],
      [2, "Profile 4", "iare.ac.in"],
      [3, "Profile 1", "Lucky"],
      [4, "Profile 7", "mycredits27"],
      [5, "Default", "Your Chrome"],
    ],
  );
  assert.equal(findChromeProfile("select the 4th account", profiles).dir, "Profile 7");
  assert.equal(findChromeProfile("open fourth profile", profiles).dir, "Profile 7");
  assert.equal(findChromeProfile("4th wala account kholo", profiles).dir, "Profile 7");
  assert.equal(findChromeProfile("open lucky profile", profiles).dir, "Profile 1");
  assert.equal(findChromeProfile("99", profiles), null);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("parseProfileQuery handles ordinals, numbers, names, and ignores unrelated phrases", () => {
  assert.deepEqual(parseProfileQuery("select the 4th account"), { index: 4 });
  assert.deepEqual(parseProfileQuery("open 2nd profile in chrome"), { index: 2 });
  assert.deepEqual(parseProfileQuery("switch to Lucky profile"), { name: "lucky" });
  assert.deepEqual(parseProfileQuery("4"), { index: 4 });
  assert.equal(parseProfileQuery("open Chrome"), null);
  assert.equal(parseProfileQuery("open a new tab"), null);
});

test("launchChromeProfile passes --profile-directory without a shell and rejects unsafe dirs", async () => {
  let called;
  await launchChromeProfile(
    { index: 4, dir: "Profile 7", display: "mycredits27" },
    {
      exe: "C:\\Chrome\\chrome.exe",
      spawn: (exe, args, opts) => {
        called = { exe, args, opts };
        const proc = new EventEmitter();
        proc.unref = () => {};
        queueMicrotask(() => proc.emit("spawn"));
        return proc;
      },
    },
  );
  assert.equal(called.exe, "C:\\Chrome\\chrome.exe");
  assert.deepEqual(called.args, ["--profile-directory=Profile 7"]);
  assert.equal(called.opts.shell, undefined);
  await assert.rejects(
    launchChromeProfile({ dir: "Profile 1; calc" }, { exe: "chrome.exe" }),
    /Invalid Chrome profile/,
  );
});

test("local() and validate() recognize chrome_profile commands", () => {
  assert.deepEqual(local("select the 4th account"), {
    action: "chrome_profile",
    text: "4",
  });
  const [step] = validate([
    { action: "chrome_profile", text: "4", effect: "none" },
  ]);
  assert.equal(step.action, "chrome_profile");
  assert.equal(step.text, "4");
  assert.throws(
    () => validate([{ action: "chrome_profile", text: "  ", effect: "none" }]),
    /Invalid Chrome profile/,
  );
});
