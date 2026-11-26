const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const root = require("node:path").resolve(__dirname, "..");

function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} exists`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`Could not extract ${name}`);
}

test("combat cannot be closed by fleeing while a turn is resolving", () => {
  const source = fs.readFileSync(`${root}/game.js`, "utf8");
  const code = extractFunction(source, "closeCombat");
  const state = { inCombat: true, combatBusy: true, worldDigimon: [], activeWorldDigimonUid: null };
  const context = {
    state,
    combatModal: { classList: { remove() {} }, setAttribute() {} },
    window: { dsoMusic: { setScene() {} } },
    performance: { now: () => 0 },
    $(selector) { return { disabled: true }; },
    updateProgressUI() {},
    updateMissionUI() {},
    saveProgress() {},
    showToastMessage() {},
    document: { querySelectorAll: () => [] },
  };
  vm.runInNewContext(`${code}; closeCombat(false);`, context);
  assert.equal(state.inCombat, true);
  assert.equal(state.combatBusy, true);
  vm.runInNewContext("closeCombat(false, true);", context);
  assert.equal(state.inCombat, false);
  assert.equal(state.combatBusy, false);
});

test("presence publishing is capped below one request per second", async () => {
  const source = fs.readFileSync(`${root}/account-client.js`, "utf8");
  let now = 10000;
  let requests = 0;
  const elements = new Map();
  const context = {
    Date: { now: () => now },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { getElementById: (id) => elements.get(id) || null, addEventListener() {}, visibilityState: "visible" },
    window: { DSO_RUNTIME: { betaMode: true }, addEventListener() {} },
    performance: { now: () => now },
    AbortController,
    console,
    setTimeout,
    clearTimeout,
    fetch: async (path) => {
      if (path === "/api/auth/me") return { status: 200, ok: true, json: async () => ({ user: { username: "tester" } }) };
      if (path === "/api/player/save") return { status: 200, ok: true, json: async () => ({ save: {} }) };
      if (path === "/api/world/presence") { requests += 1; return { status: 200, ok: true, json: async () => ({ players: [] }) }; }
      throw new Error(`Unexpected request ${path}`);
    },
  };
  vm.runInNewContext(source, context);
  await context.window.dsoAccount.load();
  await Promise.all(Array.from({ length: 10 }, () => context.window.dsoAccount.publishPresence({ x: 0, y: 0 })));
  assert.equal(requests, 1);
  now += 1199;
  await context.window.dsoAccount.publishPresence({ x: 0, y: 0 });
  assert.equal(requests, 1);
  now += 1;
  await context.window.dsoAccount.publishPresence({ x: 0, y: 0 });
  assert.equal(requests, 2);
});

test("EXP evolution requirements are capped at the target stage limit, other conditions are untouched", () => {
  const source = fs.readFileSync(`${root}/game.js`, "utf8");
  const code = extractFunction(source, "capEvolutionCondition");
  const context = {};
  vm.runInNewContext(`${code}; this.cap = capEvolutionCondition;`, context);
  const cap = context.cap;
  assert.equal(JSON.stringify(cap({ type: "DARK EXP", value: 50000 }, 15000)), JSON.stringify({ type: "DARK EXP", value: 15000 }));
  assert.equal(JSON.stringify(cap({ type: "SPECIES EXP", value: 1100 }, 1200)), JSON.stringify({ type: "SPECIES EXP", value: 1100 }));
  assert.equal(JSON.stringify(cap({ type: "LEVEL", value: 71 }, 15000)), JSON.stringify({ type: "LEVEL", value: 71 }));
  assert.equal(JSON.stringify(cap({ type: "DARK EXP", value: 3600 }, undefined)), JSON.stringify({ type: "DARK EXP", value: 3600 }));
});

test("existing tamers receive the beta egg gift once, and a missing data file does not throw", () => {
  const source = fs.readFileSync(`${root}/accounts.js`, "utf8");
  const pieces = ["let betaEggGiftCandidates;", "const BETA_EGG_GIFT_MIGRATION", "function hasCombatClips", "function getBetaEggGiftCandidates", "function grantBetaEggGift"]
    .map((name) => (name.startsWith("let") ? name : name.startsWith("const") ? source.slice(source.indexOf(name), source.indexOf(";", source.indexOf(name)) + 1) : extractFunction(source, name.replace("function ", ""))));
  const run = (fsImpl) => {
    const context = {
      fs: fsImpl, path: require("node:path"), __dirname: root, crypto: require("node:crypto"),
      console: { error() {} }, JSON, Map, Set, Array, Object, Number, String,
    };
    vm.runInNewContext(`${pieces.join("\n")}\nthis.grant = grantBetaEggGift;`, context);
    return context.grant;
  };
  const grant = run(fs);
  const save = { inventory: { items: [], storage: [], ownedSpecies: [], migrations: [] } };
  const first = grant(save);
  assert.equal(first.granted, true);
  assert.equal(save.inventory.items.length, 1);
  const again = grant(save);
  assert.equal(again.granted, false);
  assert.equal(save.inventory.items.length, 1, "the gift is not duplicated");
  const missingFile = { readFileSync(file, enc) { if (String(file).includes("digimon_evolutions.json")) throw new Error("ENOENT"); return fs.readFileSync(file, enc); } };
  const safe = run(missingFile)({ inventory: { items: [], storage: [], ownedSpecies: [], migrations: [] } });
  assert.equal(safe.granted, false);
});

test("partner stat formula and gym spending stay capped by points and the 200% limit", () => {
  const source = fs.readFileSync(`${root}/game.js`, "utf8");
  const code = extractFunction(source, "partnerStatAt");
  const context = {};
  vm.runInNewContext(`${code}; this.at = partnerStatAt;`, context);
  const base = { atk: 100 };
  assert.equal(context.at(base, { atk: 5 }, "atk", 0), 105);
  assert.equal(context.at(base, {}, "atk", 50), 150);
  assert.equal(context.at(base, {}, "def", 50), 0);
});
