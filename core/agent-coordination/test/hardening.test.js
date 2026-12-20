import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { CoordinationStore } from "../src/store.js";

async function fixture(options = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "aoc-hardening-"));
  let time = new Date("2026-12-01T12:00:00.000Z");
  const store = new CoordinationStore({
    dbPath: path.join(directory, "aoc.sqlite"),
    leaseMs: options.leaseMs ?? 10_000,
    clock: () => time
  });
  await store.open();
  const cleanup = async () => {
    store.close();
    await rm(directory, { recursive: true, force: true });
  };
  return { store, directory, setTime: (v) => { time = new Date(v); }, cleanup };
}

function makeAgent(id, extra = {}) {
  return {
    agent_id: id,
    harness: "antigravity",
    adapter_version: "0.1.0",
    session_id: "session-" + id,
    capabilities: ["read_files", "edit_files", "run_tests"],
    ...extra
  };
}

function makeTask(id, extra = {}) {
  return {
    task_id: id,
    repository_id: "github:owner/repo",
    title: "Task " + id,
    objective: "Verify boundaries for " + id,
    priority: 50,
    risk: "low",
    allowed_paths: ["src/**"],
    acceptance_criteria: ["Passes boundary tests"],
    ...extra
  };
}

test("rejects null bytes, absolute paths, dot segments, empty segments, and partial globs", async () => {
  const f = await fixture();
  try {
    f.store.registerAgent(makeAgent("a"));
    f.store.createTask(makeTask("t1"));
    const claim = f.store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    for (const badPath of [
      "src/a\0b.js",
      "/etc/passwd",
      "C:\\Windows\\System32",
      "\\\\server\\share\\file",
      "src/./a.js",
      "src//a.js",
      "src/../secret.js"
    ]) {
      assert.throws(
        () => f.store.reservePaths({
          task_id: "t1",
          repository_id: "github:owner/repo",
          agent_id: "a",
          lease_id: claim.lease_id,
          fencing_token: claim.fencing_token,
          paths: [badPath]
        }),
        /repository-relative/,
        "Expected rejection for path: " + JSON.stringify(badPath)
      );
    }
    assert.throws(() => f.store.createTask(makeTask("bad-glob", { allowed_paths: ["src/*.js"] })), /Only \*\* and directory\/\*\*/);
    assert.throws(() => f.store.createTask(makeTask("bad-nul", { allowed_paths: ["src/\0/**"] })), /repository-relative/);
  } finally {
    await f.cleanup();
  }
});

test("rejects invalid task creation, self/duplicate/unknown dependencies, and out-of-range fields", async () => {
  const f = await fixture();
  try {
    f.store.createTask(makeTask("base"));
    assert.throws(() => f.store.createTask(makeTask("self", { dependencies: ["self"] })), /Invalid task dependencies/);
    assert.throws(() => f.store.createTask(makeTask("dup", { dependencies: ["base", "base"] })), /Invalid task dependencies/);
    assert.throws(() => f.store.createTask(makeTask("unk", { dependencies: ["ghost"] })), /Unknown task dependency/);
    assert.throws(() => f.store.createTask(makeTask("p1", { priority: -1 })), /priority/);
    assert.throws(() => f.store.createTask(makeTask("p2", { priority: 101 })), /priority/);
    assert.throws(() => f.store.createTask(makeTask("p3", { priority: 1.5 })), /priority/);
    assert.throws(() => f.store.createTask(makeTask("r1", { risk: "extreme" })), /Unknown risk level/);
    assert.throws(() => f.store.createTask(makeTask("a1", { allowed_paths: [] })), /allowed path/);
    assert.throws(() => f.store.createTask(makeTask("c1", { acceptance_criteria: [] })), /acceptance criterion/);
  } finally {
    await f.cleanup();
  }
});

test("prevents hijacking an active agent session and enforces max_risk filtering", async () => {
  const f = await fixture();
  try {
    f.store.registerAgent(makeAgent("a", { session_id: "s1" }));
    f.store.createTask(makeTask("high-task", { risk: "high" }));
    assert.throws(() => f.store.claimTask({ agent_id: "a", repository_id: "github:owner/repo", max_risk: "extreme" }), /Unknown max_risk/);
    assert.equal(f.store.claimTask({ agent_id: "a", repository_id: "github:owner/repo", max_risk: "medium" }), null);

    const claimed = f.store.claimTask({ agent_id: "a", repository_id: "github:owner/repo", max_risk: "high" });
    assert.ok(claimed);
    assert.throws(
      () => f.store.registerAgent(makeAgent("a", { session_id: "s2" })),
      /AGENT_SESSION_HAS_ACTIVE_LEASE/
    );
  } finally {
    await f.cleanup();
  }
});

test("enforces denied_paths precedence, shared_read vs exclusive conflicts, and invalid modes", async () => {
  const f = await fixture();
  try {
    f.store.registerAgent(makeAgent("a"));
    f.store.registerAgent(makeAgent("b"));
    f.store.createTask(makeTask("t1", { allowed_paths: ["src/**"], denied_paths: ["src/secrets/**"] }));
    f.store.createTask(makeTask("t2", { allowed_paths: ["src/**"] }));
    const c1 = f.store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    const c2 = f.store.claimTask({ agent_id: "b", repository_id: "github:owner/repo" });

    assert.throws(
      () => f.store.reservePaths({
        task_id: c1.task.task_id, repository_id: "github:owner/repo", agent_id: "a",
        lease_id: c1.lease_id, fencing_token: c1.fencing_token, paths: ["src/secrets/key.pem"]
      }),
      /PATH_OUTSIDE_TASK_SCOPE/
    );
    assert.throws(
      () => f.store.reservePaths({
        task_id: c1.task.task_id, repository_id: "github:owner/repo", agent_id: "a",
        lease_id: c1.lease_id, fencing_token: c1.fencing_token, paths: []
      }),
      /At least one path/
    );
    assert.throws(
      () => f.store.reservePaths({
        task_id: c1.task.task_id, repository_id: "github:owner/repo", agent_id: "a",
        lease_id: c1.lease_id, fencing_token: c1.fencing_token, paths: ["src/index.js"], mode: "append"
      }),
      /Unknown reservation mode/
    );

    // shared_read + shared_read allowed across tasks; exclusive on same path conflicts.
    f.store.reservePaths({
      task_id: c1.task.task_id, repository_id: "github:owner/repo", agent_id: "a",
      lease_id: c1.lease_id, fencing_token: c1.fencing_token, paths: ["src/lib.js"], mode: "shared_read"
    });
    const shared2 = f.store.reservePaths({
      task_id: c2.task.task_id, repository_id: "github:owner/repo", agent_id: "b",
      lease_id: c2.lease_id, fencing_token: c2.fencing_token, paths: ["src/lib.js"], mode: "shared_read"
    });
    assert.equal(shared2.mode, "shared_read");
    assert.throws(
      () => f.store.reservePaths({
        task_id: c2.task.task_id, repository_id: "github:owner/repo", agent_id: "b",
        lease_id: c2.lease_id, fencing_token: c2.fencing_token, paths: ["src/lib.js"], mode: "exclusive"
      }),
      /RESERVATION_CONFLICT/
    );
  } finally {
    await f.cleanup();
  }
});

test("rejects invalid lifecycle transitions, digests, checkpoints, queries, and closed stores", async () => {
  assert.throws(() => new CoordinationStore({ leaseMs: 100 }), /leaseMs/);
  const unopened = new CoordinationStore({ dbPath: ":memory:" });
  assert.throws(() => unopened.listEvents(), /not open/);

  const f = await fixture();
  try {
    f.store.registerAgent(makeAgent("a"));
    f.store.registerAgent(makeAgent("b"));
    f.store.createTask(makeTask("t1"));
    const claim = f.store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    assert.throws(
      () => f.store.checkpoint({ task_id: "t1", agent_id: "b", lease_id: claim.lease_id, fencing_token: claim.fencing_token, checkpoint: {} }),
      /LEASE_INVALID_OR_STALE/
    );
    assert.throws(
      () => f.store.checkpoint({ task_id: "t1", agent_id: "a", lease_id: claim.lease_id, fencing_token: claim.fencing_token, checkpoint: null }),
      /must be an object/
    );
    assert.throws(
      () => f.store.submitTask({ task_id: "t1", agent_id: "a", lease_id: claim.lease_id, fencing_token: claim.fencing_token, artifact_digest: "not-sha" }),
      /SHA-256/
    );
    assert.throws(
      () => f.store.completeTask({ task_id: "t1", verification_id: "v1", integration_commit: "a".repeat(40) }),
      /TASK_NOT_SUBMITTED_WITH_ARTIFACT/
    );
    f.store.submitTask({ task_id: "t1", agent_id: "a", lease_id: claim.lease_id, fencing_token: claim.fencing_token, artifact_digest: "a".repeat(64) });
    assert.throws(
      () => f.store.completeTask({ task_id: "t1", verification_id: "v1", integration_commit: "bad" }),
      /valid Git commit SHA/
    );
    assert.throws(() => f.store.listEvents({ after: -1 }), /Invalid event cursor/);
    assert.throws(() => f.store.listEvents({ limit: 501 }), /Invalid event cursor/);
    assert.throws(() => f.store.listTasks({ repository_id: "" }), /repository_id is required/);
    assert.throws(() => f.store.listTasks({ repository_id: "github:owner/repo", status: "bogus" }), /Unknown task status/);
    assert.throws(() => f.store.acknowledgeEvent({ event_id: "missing", agent_id: "a" }), /EVENT_NOT_FOUND/);
  } finally {
    await f.cleanup();
  }
  assert.throws(() => f.store.listEvents(), /not open/);
});

test("MCP server rejects missing env vars, malformed AOC_CAPABILITIES, and invalid tool calls", async () => {
  const serverPath = fileURLToPath(new URL("../bin/mcp-server.js", import.meta.url));
  const missingEnv = spawnSync(process.execPath, [serverPath], {
    env: { PATH: process.env.PATH },
    encoding: "utf8"
  });
  assert.equal(missingEnv.status, 2);

  const directory = await mkdtemp(path.join(os.tmpdir(), "aoc-mcp-hardening-"));
  try {
    const badCaps = spawnSync(process.execPath, [serverPath], {
      env: {
        ...process.env,
        AOC_DB_PATH: path.join(directory, "bad.sqlite"),
        AOC_AGENT_ID: "a",
        AOC_HARNESS: "antigravity",
        AOC_SESSION_ID: "s",
        AOC_REPOSITORY_ID: "github:owner/repo",
        AOC_CAPABILITIES: '["ok", 42]'
      },
      encoding: "utf8"
    });
    assert.equal(badCaps.status, 2);

    const child = spawn(process.execPath, [serverPath], {
      env: {
        ...process.env,
        AOC_DB_PATH: path.join(directory, "good.sqlite"),
        AOC_AGENT_ID: "a",
        AOC_HARNESS: "antigravity",
        AOC_SESSION_ID: "s",
        AOC_REPOSITORY_ID: "github:owner/repo",
        AOC_CAPABILITIES: "read_files, edit_files"
      },
      stdio: ["pipe", "pipe", "pipe"]
    });
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
    const pending = [];
    lines.on("line", (line) => {
      const waiter = pending.shift();
      if (waiter) waiter(JSON.parse(line));
    });
    const call = (id, method, params) => new Promise((resolve) => {
      pending.push(resolve);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
    try {
      const unknown = await call(1, "tools/call", { name: "aoc_nonexistent", arguments: {} });
      assert.equal(unknown.result.isError, true);
      assert.match(unknown.result.content[0].text, /Unknown tool/);

      const stale = await call(2, "tools/call", {
        name: "aoc_heartbeat",
        arguments: { task_id: "missing", lease_id: "missing", fencing_token: 99 }
      });
      assert.equal(stale.result.isError, true);
      assert.match(stale.result.content[0].text, /LEASE_INVALID_OR_STALE/);
    } finally {
      child.stdin.end();
      if (child.exitCode === null) await new Promise((resolve) => child.once("exit", resolve));
      lines.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
