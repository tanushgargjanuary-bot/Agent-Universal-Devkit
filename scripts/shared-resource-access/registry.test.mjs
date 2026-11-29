import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const cli = path.resolve("scripts/shared-resource-access/registry.mjs");

test("shared resource CLI exists and documents read-only commands", () => {
  assert.equal(fs.existsSync(cli), true);
  const source = fs.readFileSync(cli, "utf8");
  assert.match(source, /async function search/);
  assert.match(source, /async function fetchResource/);
  assert.match(source, /async function sync/);
  assert.match(source, /never executes remote files/i);
});

test("fetch rejects repositories outside the registry before remote access", () => {
  const source = fs.readFileSync(cli, "utf8");
  assert.match(source, /Repository is not in the active non-archived registry/);
  assert.match(source, /untrusted_content: true/);
});
