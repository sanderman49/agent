import assert from "node:assert/strict";
import { test } from "node:test";
import extension from "../extensions/auto-approve.ts";

const permissionPackage = "npm:@gotgenes/pi-permission-system";
const settings = {
  name: "permission-system",
  source: "extension",
  sourceInfo: { scope: "user", source: permissionPackage },
};

function fixture({ commands = [settings], mode = "tui", idle = true } = {}) {
  const messages = [], notices = [];
  const shortcuts = new Map(), registered = new Map();
  extension({
    registerShortcut: (name, shortcut) => shortcuts.set(name, shortcut),
    registerCommand: (name, command) => registered.set(name, command),
    getCommands: () => commands,
    sendUserMessage: (...args) => messages.push(args),
  });
  const ctx = { mode, isIdle: () => idle, ui: { notify: (...args) => notices.push(args) } };
  return {
    messages,
    notices,
    shortcut: () => shortcuts.get("ctrl+/").handler(ctx),
    command: () => registered.get("auto-approve").handler("", ctx),
  };
}

test("shortcut and slash command open the package's session settings", async () => {
  const s = fixture();
  await s.shortcut();
  await s.command();
  assert.deepEqual(s.messages, [
    ["/permission-system", { expandPromptTemplates: true }],
    ["/permission-system", { expandPromptTemplates: true }],
  ]);
  assert.deepEqual(s.notices, []);
});

test("uses the package's invocation name when another extension registers the same command", async () => {
  const s = fixture({ commands: [
    { ...settings, sourceInfo: { ...settings.sourceInfo, scope: "project" } },
    { ...settings, name: "permission-system:2", sourceInfo: { scope: "user", source: `${permissionPackage}@46.1.0` } },
  ] });
  await s.shortcut();
  assert.deepEqual(s.messages, [["/permission-system:2", { expandPromptTemplates: true }]]);
});

for (const [scenario, options, warning] of [
  ["busy session", { idle: false }, /Wait for Pi/],
  ["RPC session", { mode: "rpc" }, /permission-system:auto-approve/],
  ["missing package", { commands: [] }, /Cannot find/],
  ["same-named prompt", { commands: [{ ...settings, source: "prompt" }] }, /Cannot find/],
]) {
  test(`does not dispatch in a ${scenario}`, async () => {
    const s = fixture(options);
    await s.shortcut();
    assert.deepEqual(s.messages, []);
    assert.equal(s.notices.length, 1);
    assert.match(s.notices[0][0], warning);
    assert.equal(s.notices[0][1], "warning");
  });
}
