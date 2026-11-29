import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

test("MCP stdio server exposes tools and binds calls to configured repository/agent", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "aoc-mcp-"));
  const serverPath = fileURLToPath(new URL("../bin/mcp-server.js", import.meta.url));
  const child = spawn(process.execPath, [serverPath.pathname], {
    env: {
      ...process.env,
      AOC_DB_PATH: path.join(directory, "aoc.sqlite"),
      AOC_AGENT_ID: "mcp-test-agent",
      AOC_HARNESS: "antigravity",
      AOC_SESSION_ID: "mcp-test-session",
      AOC_REPOSITORY_ID: "github:owner/repo",
      AOC_CAPABILITIES: "read_files,edit_files,run_tests"
    },
    stdio: ["pipe", "pipe", "pipe"]
  });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  const pending = [];
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { stderr += chunk; });
  child.on("exit", code => {
    if (code !== 0) while (pending.length) pending.shift().reject(new Error("MCP server exited " + code + ": " + stderr));
  });
  lines.on("line", line => {
    const message = JSON.parse(line);
    const waiter = pending.shift();
    if (waiter) waiter.resolve(message);
  });
  let nextId = 1;
  const request = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timeout = setTimeout(() => reject(new Error("MCP response timeout; stderr: " + stderr)), 5000);
    pending.push({
      resolve: message => { clearTimeout(timeout); resolve(message); },
      reject: error => { clearTimeout(timeout); reject(error); }
    });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
  try {
    const initialized = await request("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "1" } });
    assert.equal(initialized.result.protocolVersion, "2025-03-26");
    const listed = await request("tools/list");
    assert.ok(listed.result.tools.some(tool => tool.name === "aoc_claim_task"));

    const created = await request("tools/call", { name: "aoc_create_task", arguments: {
      task_id: "MCP-1", title: "MCP test", objective: "Test task creation and claiming",
      allowed_paths: ["src/**"], acceptance_criteria: ["Task can be claimed safely"], required_capabilities: ["edit_files"]
    }});
    assert.equal(created.result.isError, false);

    const claimed = await request("tools/call", { name: "aoc_claim_task", arguments: {} });
    const claim = JSON.parse(claimed.result.content[0].text);
    assert.equal(claim.task.task_id, "MCP-1");
    assert.equal(claim.task.assigned_agent_id, "mcp-test-agent");

    const started = await request("tools/call", { name: "aoc_start_task", arguments: {
      task_id: "MCP-1", lease_id: claim.lease_id, fencing_token: claim.fencing_token
    }});
    assert.equal(started.result.isError, false);

    const reserved = await request("tools/call", { name: "aoc_reserve_paths", arguments: {
      task_id: "MCP-1", lease_id: claim.lease_id, fencing_token: claim.fencing_token, paths: ["src/api"]
    }});
    assert.equal(reserved.result.isError, false);

    const outOfScope = await request("tools/call", { name: "aoc_reserve_paths", arguments: {
      task_id: "MCP-1", lease_id: claim.lease_id, fencing_token: claim.fencing_token, paths: ["secrets"]
    }});
    assert.equal(outOfScope.result.isError, true);
    assert.match(outOfScope.result.content[0].text, /PATH_OUTSIDE_TASK_SCOPE/);
  } finally {
    child.stdin.end();
    if (child.exitCode === null) await new Promise(resolve => child.once("exit", resolve));
    lines.close();
    await rm(directory, { recursive: true, force: true });
  }
});
