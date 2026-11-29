import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CoordinationStore } from "../src/store.js";

async function fixture(options = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "aoc-store-"));
  let time = new Date("2026-11-29T12:00:00.000Z");
  const store = new CoordinationStore({
    dbPath: path.join(directory, "coordination.sqlite"),
    leaseMs: options.leaseMs ?? 10_000,
    clock: () => time
  });
  await store.open();
  const setTime = value => { time = new Date(value); };
  const cleanup = async () => { store.close(); await rm(directory, { recursive: true, force: true }); };
  return { store, setTime, cleanup };
}

function agent(id, capabilities = ["read_files", "edit_files", "run_tests"]) {
  return {
    agent_id: id, harness: id === "a" ? "antigravity" : "opencode",
    adapter_version: "0.1.0", session_id: "session-" + id, capabilities
  };
}

function task(id, extra = {}) {
  return {
    task_id: id, repository_id: "github:owner/repo", title: id, objective: "Test " + id,
    priority: 50, risk: "low", allowed_paths: ["**"], acceptance_criteria: ["Task meets its objective"], ...extra
  };
}

test("two agents atomically claim different ready tasks", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.registerAgent(agent("b"));
    store.createTask(task("one"));
    store.createTask(task("two"));
    const first = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    const second = store.claimTask({ agent_id: "b", repository_id: "github:owner/repo" });
    assert.ok(first);
    assert.ok(second);
    assert.notEqual(first.task.task_id, second.task.task_id);
  } finally { await f.cleanup(); }
});

test("a task cannot be claimed twice and one agent cannot hold two active tasks", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.registerAgent(agent("b"));
    store.createTask(task("one"));
    store.createTask(task("two"));
    assert.ok(store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" }));
    assert.equal(store.claimTask({ agent_id: "b", repository_id: "github:owner/repo" })?.task.task_id, "two");
    assert.equal(store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" }), null);
  } finally { await f.cleanup(); }
});

test("dependencies block claims until prerequisite is verified and integrated", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("parent"));
    store.createTask(task("child", { dependencies: ["parent"] }));
    const parent = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    assert.equal(parent.task.task_id, "parent");
    store.startTask({ task_id: "parent", agent_id: "a", lease_id: parent.lease_id, fencing_token: parent.fencing_token });
    store.submitTask({ task_id: "parent", agent_id: "a", lease_id: parent.lease_id,
      fencing_token: parent.fencing_token, artifact_digest: "a".repeat(64) });
    assert.equal(store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" }), null);
    store.completeTask({ task_id: "parent", verification_id: "verify-1", integration_commit: "a".repeat(40) });
    const child = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    assert.equal(child.task.task_id, "child");
  } finally { await f.cleanup(); }
});

test("expired lease is recovered and stale fencing token is rejected", async () => {
  const f = await fixture({ leaseMs: 5_000 });
  try {
    const { store, setTime } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("one"));
    const claim = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    setTime("2026-11-29T12:00:06.000Z");
    assert.equal(store.recoverExpiredLeases(), 1);
    assert.throws(() => store.heartbeat({ task_id: "one", agent_id: "a", lease_id: claim.lease_id,
      fencing_token: claim.fencing_token }), /LEASE_INVALID_OR_STALE/);
    const replacement = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    assert.equal(replacement.fencing_token, claim.fencing_token + 1);
  } finally { await f.cleanup(); }
});

test("exclusive reservations reject ancestor and wildcard overlaps", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.registerAgent(agent("b"));
    store.createTask(task("one"));
    store.createTask(task("two"));
    const one = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    const two = store.claimTask({ agent_id: "b", repository_id: "github:owner/repo" });
    store.reservePaths({ task_id: "one", repository_id: "github:owner/repo", agent_id: "a",
      lease_id: one.lease_id, fencing_token: one.fencing_token, paths: ["src/auth/service.js"] });
    assert.throws(() => store.reservePaths({ task_id: "two", repository_id: "github:owner/repo", agent_id: "b",
      lease_id: two.lease_id, fencing_token: two.fencing_token, paths: ["src/auth"] }), /RESERVATION_CONFLICT/);
    assert.throws(() => store.reservePaths({ task_id: "two", repository_id: "github:owner/repo", agent_id: "b",
      lease_id: two.lease_id, fencing_token: two.fencing_token, paths: ["docs/**"] }), /RESERVATION_CONFLICT/);
  } finally { await f.cleanup(); }
});

test("reservations must remain inside the task allowlist", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("one", { allowed_paths: ["tests/auth/**"] }));
    const claim = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    assert.throws(() => store.reservePaths({ task_id: "one", repository_id: "github:owner/repo", agent_id: "a",
      lease_id: claim.lease_id, fencing_token: claim.fencing_token, paths: ["src/auth.js"] }), /PATH_OUTSIDE_TASK_SCOPE/);
    assert.throws(() => store.reservePaths({ task_id: "one", repository_id: "github:other/repo", agent_id: "a",
      lease_id: claim.lease_id, fencing_token: claim.fencing_token, paths: ["tests/auth/test.js"] }), /TASK_REPOSITORY_MISMATCH/);
  } finally { await f.cleanup(); }
});

test("task reads, events, acknowledgements, and dependencies are repository-scoped", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("repo-a"));
    store.createTask(task("repo-b", { repository_id: "github:other/repo" }));
    const repoAEvents = store.listEvents({ repository_id: "github:owner/repo" });
    const repoBEvents = store.listEvents({ repository_id: "github:other/repo" });
    const eventA = repoAEvents.find(event => event.type === "aoc.task.created");
    const eventB = repoBEvents.find(event => event.type === "aoc.task.created");
    assert.ok(eventA);
    assert.ok(eventB);
    assert.equal(repoAEvents.some(event => event.aggregate_id === "repo-b"), false);
    assert.equal(store.getTask("repo-b", "github:owner/repo"), null);
    assert.throws(() => store.acknowledgeEvent({
      event_id: eventB.event_id, agent_id: "a", repository_id: "github:owner/repo"
    }), /EVENT_NOT_FOUND/);
    assert.throws(() => store.createTask(task("cross-dep", { dependencies: ["repo-b"] })), /CROSS_REPOSITORY_DEPENDENCY/);
  } finally { await f.cleanup(); }
});

test("expired lease recovery can be scoped to one repository", async () => {
  const f = await fixture({ leaseMs: 5_000 });
  try {
    const { store, setTime } = f;
    store.registerAgent(agent("a"));
    store.registerAgent(agent("b"));
    store.createTask(task("repo-a"));
    store.createTask(task("repo-b", { repository_id: "github:other/repo" }));
    const a = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    const b = store.claimTask({ agent_id: "b", repository_id: "github:other/repo" });
    setTime("2026-11-29T12:00:06.000Z");
    assert.equal(store.recoverExpiredLeases({ repository_id: "github:owner/repo" }), 1);
    assert.equal(store.getTask("repo-a").status, "ready");
    assert.equal(store.getTask("repo-b").status, "claimed");
    assert.equal(store.recoverExpiredLeases({ repository_id: "github:other/repo" }), 1);
    assert.equal(store.getTask("repo-b").status, "ready");
    assert.notEqual(a.lease_id, b.lease_id);
  } finally { await f.cleanup(); }
});

test("path traversal is rejected", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("one"));
    const claim = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    assert.throws(() => store.reservePaths({ task_id: "one", repository_id: "github:owner/repo", agent_id: "a",
      lease_id: claim.lease_id, fencing_token: claim.fencing_token, paths: ["../secrets"] }), /repository-relative/);
  } finally { await f.cleanup(); }
});

test("events are durable and acknowledgements are idempotent", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("one"));
    const events = store.listEvents({ after: 0, limit: 20 });
    const created = events.find(event => event.type === "aoc.task.created");
    assert.ok(created);
    assert.deepEqual(store.acknowledgeEvent({ event_id: created.event_id, agent_id: "a" }),
      { acknowledged: true, duplicate: false });
    assert.deepEqual(store.acknowledgeEvent({ event_id: created.event_id, agent_id: "a" }),
      { acknowledged: true, duplicate: true });
  } finally { await f.cleanup(); }
});

test("checkpoint is tied to the active lease", async () => {
  const f = await fixture();
  try {
    const { store } = f;
    store.registerAgent(agent("a"));
    store.createTask(task("one"));
    const claim = store.claimTask({ agent_id: "a", repository_id: "github:owner/repo" });
    const result = store.checkpoint({ task_id: "one", agent_id: "a", lease_id: claim.lease_id,
      fencing_token: claim.fencing_token, checkpoint: { next_action: "run tests" } });
    assert.deepEqual(result.checkpoint, { next_action: "run tests" });
  } finally { await f.cleanup(); }
});
