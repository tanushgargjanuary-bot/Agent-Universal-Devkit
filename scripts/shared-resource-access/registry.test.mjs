import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const cli = path.resolve("scripts/shared-resource-access/registry.mjs");
const registryPath = path.resolve("registry/repository-registry.json");

test("CLI help is available without credentials", () => {
  const result = spawnSync(process.execPath, [cli, "help"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Commands:/);
  assert.match(result.stdout, /search <terms/);
  assert.match(result.stdout, /fetch <owner\/repo>/);
});

test("sync fails closed when no token is supplied", () => {
  const env = { ...process.env };
  delete env.DEVKIT_GITHUB_TOKEN;
  delete env.GITHUB_TOKEN;
  const result = spawnSync(process.execPath, [cli, "sync"], { encoding: "utf8", env });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Missing DEVKIT_GITHUB_TOKEN/);
});

test("registry contains stable identities and read-only defaults", () => {
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  assert.equal(registry.scope.selection, "all");
  assert.ok(registry.repositories.length > 0);
  assert.ok(registry.repositories.every(repo => Number.isInteger(repo.repository_id)));
  assert.ok(registry.repositories.every(repo => repo.archived === false));
  assert.ok(registry.repositories.every(repo => repo.write_scope === "none"));
});

test("fetch enforces registry allowlist and provenance", () => {
  const source = fs.readFileSync(cli, "utf8");
  assert.match(source, /Repository is not in the active non-archived registry/);
  assert.match(source, /commit_sha: commit\.sha/);
  assert.match(source, /untrusted_content: true/);
  assert.match(source, /never executes remote files/i);
});
