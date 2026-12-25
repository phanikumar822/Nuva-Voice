const test = require("node:test");
const assert = require("node:assert/strict");
const { validate } = require("../app/commands");
const { Guard, mutates } = require("../app/controls/guard");
const { Access } = require("../app/controls/platform");

test("drag action validates coordinates and counts as mutating", () => {
  const [step] = validate([
    { action: "drag", x: 100, y: 200, x2: 500, y2: 600, effect: "none" },
  ]);
  assert.equal(step.action, "drag");
  assert.equal(mutates(step), true);
  assert.throws(
    () => validate([{ action: "drag", x: 100, y: 200, effect: "none" }]),
    /Invalid drag destination/,
  );
  assert.throws(
    () =>
      validate([
        { action: "drag", x: 100, y: 200, x2: 1200, y2: 600, effect: "none" },
      ]),
    /Invalid drag destination/,
  );
});

test("hands-free guard.aim lets descriptive visual clicks proceed when no exact UIA match exists", async () => {
  const bounds = { x: 0, y: 0, width: 1000, height: 1000 };
  const controls = [
    {
      id: "profile-4",
      role: "button",
      name: "mycredits27@gmail.com",
      x: 640,
      y: 350,
      width: 120,
      height: 150,
    },
  ];
  const guard = new Guard({
    bounds: () => bounds,
    access: new Access(
      {
        snapshot: () => ({ window: "chrome", controls }),
        press: () => false,
        matches: () => true,
      },
      120,
    ),
    read: async () => "frame",
    patchMatches: () => true,
    approve: async () => true,
    showLabel: () => {},
    delay: async () => {},
    reviewMode: () => "never",
  });
  await guard.observe("frame");
  const aimed = await guard.aim({
    action: "click",
    x: 680,
    y: 420,
    target: "4th profile",
    effect: "none",
  });
  assert.equal(aimed.action, "click");
  assert.equal(aimed.x, 680);
  assert.equal(aimed.y, 420);
});

test("aim snaps slightly-above 'search bar' clicks into the center of the search field", () => {
  const { aim } = require("../app/controls/map");
  const bounds = { x: 0, y: 0, width: 1536, height: 864 };
  const items = [
    {
      name: "Search Google or type a URL",
      role: "field",
      left: 300,
      top: 400,
      w: 400,
      h: 44,
      x: 500,
      y: 422,
      target: { window: "chrome", control: { id: "omnibox" } },
    },
  ];
  // Model aimed slightly above the search box (y=360 instead of 422).
  const snapped = aim(items, { action: "click", x: 500, y: 360, target: "search bar" }, bounds);
  assert.ok(snapped);
  assert.equal(snapped.y, 422);
  assert.equal(snapped.named, true);
});
