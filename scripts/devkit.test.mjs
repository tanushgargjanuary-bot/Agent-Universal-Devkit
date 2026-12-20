import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "devkit.mjs");

test("devkit doctor reports engines, workflows, and synapse contract", async () => {
  const { stdout } = await execFileAsync(process.execPath, [CLI, "doctor"]);
  const report = JSON.parse(stdout);
  assert.equal(report.has_synapse_contract, true);
  assert.equal(report.has_synapse_consumer, true);
  assert.ok(report.core_engine_count >= 10);
});

test("devkit synapse-validate and synapse-render work end-to-end", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "devkit-cli-"));
  try {
    const packetPath = path.join(dir, "packet.json");
    const packet = {
      schema_version: "synapse.context_packet.v1",
      generated_at: "2026-12-20T07:00:00Z",
      query: "demo",
      trust: "untrusted_evidence",
      redacted: true,
      redaction_labels: [],
      token_budget: 100,
      estimated_tokens: 5,
      truncated: false,
      source_count: 1,
      items: [
        {
          source_id: "markdown:abc",
          source_sha256: "b".repeat(64),
          adapter: "markdown",
          conversation_id: "c1",
          conversation_title: "Demo",
          message_id: "m1",
          role: "user",
          timestamp: null,
          excerpt: "hello synapse bridge",
          estimated_tokens: 5,
          score: 1,
        },
      ],
      warnings: [],
    };
    await writeFile(packetPath, JSON.stringify(packet), "utf8");
    const v = await execFileAsync(process.execPath, [CLI, "synapse-validate", packetPath]);
    assert.equal(JSON.parse(v.stdout).ok, true);
    const r = await execFileAsync(process.execPath, [CLI, "synapse-render", packetPath, "--budget", "50"]);
    assert.match(r.stdout, /<synapse_evidence/);
    assert.match(r.stdout, /hello synapse bridge/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
