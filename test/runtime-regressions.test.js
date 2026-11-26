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
