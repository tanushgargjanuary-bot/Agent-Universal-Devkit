import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditCorePackages,
  parseArgs,
  parseNodeTestSummary,
  renderMarkdownScorecard
} from "./devkit-audit.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_PATH = fileURLToPath(new URL("./devkit-audit.mjs", import.meta.url));

async function withTempRepo(work) {
  const root = await mkdtemp(path.join(os.tmpdir(), "devkit-audit-test-"));
  try {
    return await work(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function writeJson(filePath, value) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
}

test("parseArgs validates flags and rejects unknown or incomplete options", () => {
  const parsed = parseArgs(["--root", "tmp", "--format", "json", "--run-tests", "--strict"]);
  assert.equal(parsed.format, "json");
  assert.equal(parsed.runTests, true);
  assert.equal(parsed.strict, true);
  assert.throws(() => parseArgs(["--format", "yaml"]), /json or markdown/);
  assert.throws(() => parseArgs(["--bogus"]), /Unknown argument/);
  assert.throws(() => parseArgs(["--root"]), /requires a directory/);
});

test("parseNodeTestSummary handles both TAP and spec reporter output", () => {
  assert.deepEqual(
    parseNodeTestSummary("# tests 12\n# pass 11\n# fail 1\n# skipped 0\n"),
    { tests: 12, pass: 11, fail: 1, skipped: 0 }
  );
  assert.deepEqual(
    parseNodeTestSummary("ℹ tests 7\nℹ pass 7\nℹ fail 0\nℹ skipped 0\n"),
    { tests: 7, pass: 7, fail: 0, skipped: 0 }
  );
});

test("audits synthetic core packages deterministically and flags real gaps", async () => {
  await withTempRepo(async (root) => {
    // Healthy package
    await writeJson(path.join(root, "core/alpha/package.json"), {
      name: "@test/alpha",
      version: "1.0.0",
      type: "module",
      engines: { node: ">=22" },
      scripts: { test: "node --test" }
    });
    await writeFile(path.join(root, "core/alpha/README.md"), "# alpha\n", "utf8");
    await mkdir(path.join(root, "core/alpha/test"), { recursive: true });
    await writeFile(
      path.join(root, "core/alpha/test/alpha.test.mjs"),
      'import test from "node:test"; import assert from "node:assert/strict"; test("ok", () => assert.equal(1, 1));\n',
      "utf8"
    );
    await writeJson(path.join(root, "core/alpha/schemas/item.schema.json"), { type: "object" });

    // Package with gaps: missing README, engines < 22, invalid schema, failing test
    await writeJson(path.join(root, "core/beta/package.json"), {
      name: "@test/beta",
      version: "0.1.0",
      type: "module",
      engines: { node: ">=20" },
      scripts: { test: "node --test" },
      dependencies: { "some-lib": "^1.0.0" }
    });
    await mkdir(path.join(root, "core/beta/test"), { recursive: true });
    await writeFile(
      path.join(root, "core/beta/test/beta.test.mjs"),
      'import test from "node:test"; import assert from "node:assert/strict"; test("boom", () => assert.equal(1, 2));\n',
      "utf8"
    );
    await mkdir(path.join(root, "core/beta/schemas"), { recursive: true });
    await writeFile(path.join(root, "core/beta/schemas/broken.schema.json"), "{ invalid json", "utf8");

    // Package with corrupt package.json and missing test script
    await mkdir(path.join(root, "core/gamma"), { recursive: true });
    await writeFile(path.join(root, "core/gamma/package.json"), "not-json", "utf8");

    // Shared invalid schema
    await mkdir(path.join(root, "schemas"), { recursive: true });
    await writeFile(path.join(root, "schemas/shared-array.schema.json"), "[]", "utf8");

    const first = auditCorePackages({ root, runTests: false });
    const second = auditCorePackages({ root, runTests: false });
    assert.deepEqual(first, second, "audit output must be byte-for-byte deterministic");
    assert.equal(first.summary.packagesAudited, 3);
    assert.equal(first.summary.packagesWithReadme, 1);
    assert.equal(first.summary.packagesWithEngines, 1);
    assert.equal(first.summary.schemasChecked, 3);
    assert.equal(first.summary.schemasValid, 1);
    assert.equal(first.summary.schemasInvalid, 2);

    const rules = new Set(first.findings.map((f) => f.rule));
    assert.ok(rules.has("README_MISSING"));
    assert.ok(rules.has("ENGINES_NODE_BELOW_BASELINE"));
    assert.ok(rules.has("SCHEMA_JSON_INVALID"));
    assert.ok(rules.has("PACKAGE_JSON_INVALID"));
    assert.ok(rules.has("EXTERNAL_DEPENDENCIES"));
    assert.ok(rules.has("TESTS_MISSING"));

    const md = renderMarkdownScorecard(first);
    assert.match(md, /# DEVKIT Core Engineering Health Scorecard/);
    assert.match(md, /\| alpha \| >=22 \| yes \| yes \| 1 \| 1\/1 \| not run \| pass \|/);
    assert.match(md, /\| beta \| >=20 \(warn\) \| missing \| yes \| 1 \| 0\/1 \| not run \| fail \|/);
    assert.match(md, /\| gamma \| missing \| missing \| missing \| 0 \| — \| not run \| fail \|/);

    // Execute tests via CLI --run-tests and confirm non-zero exit on beta failure
    const run = spawnSync(process.execPath, [SCRIPT_PATH, "--root", root, "--format", "json", "--run-tests"], {
      encoding: "utf8"
    });
    assert.equal(run.status, 1);
    const jsonReport = JSON.parse(run.stdout);
    assert.equal(jsonReport.summary.testsExecuted, 2);
    assert.equal(jsonReport.summary.testSuitesPassed, 1);
    assert.equal(jsonReport.summary.testSuitesFailed, 1);
    const alpha = jsonReport.packages.find((p) => p.name === "alpha");
    const beta = jsonReport.packages.find((p) => p.name === "beta");
    assert.equal(alpha.testRun.passed, true);
    assert.equal(alpha.testRun.pass, 1);
    assert.equal(beta.testRun.passed, false);
    assert.equal(beta.testRun.fail, 1);
  });
});

test("rejects missing root or missing core directory", async () => {
  await withTempRepo(async (root) => {
    assert.throws(() => auditCorePackages({ root }), /No core\/ directory/);
    assert.throws(() => auditCorePackages({ root: path.join(root, "missing") }), /existing directory/);
  });
});

test("audits real Agent-Universal-Devkit repository and flags known baseline gaps", () => {
  const report = auditCorePackages({ root: REPO_ROOT, runTests: false });
  assert.ok(report.summary.packagesAudited >= 9);
  assert.equal(report.summary.schemasInvalid, 0);
  const byName = new Map(report.packages.map((p) => [p.name, p]));
  assert.equal(byName.get("resource-engine").hasReadme, false);
  assert.equal(byName.get("resource-engine").enginesCompliant, false);
  assert.equal(byName.get("knowledge-engine").enginesNode, null);
  assert.equal(byName.get("orchestrator").enginesNode, null);
  assert.equal(byName.get("agent-coordination").enginesCompliant, true);
});
