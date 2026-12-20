import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { ApprovalStore } from "../src/approval-store.js";
import { ExecutionGate } from "../src/execution-gate.js";
import { createPlan, orderTasks } from "../src/index.js";
import { createApprovalRequest, createPlanDigest, evaluatePolicy, POLICY_VERSION } from "../src/policy-engine.js";
import { evaluateTechnologyArchitecture, inspectLocalRepository } from "../src/technology-decision.js";

function makeKeys() {
  return generateKeyPairSync("ed25519");
}

function makeScope(overrides = {}) {
  return createApprovalRequest({
    planId: "hardening-plan",
    planDigest: "a".repeat(64),
    action: "install_dependency",
    target: "package:example@1.0.0",
    ...overrides
  });
}

function makeStore(keys = makeKeys(), extra = {}) {
  return new ApprovalStore({
    dbPath: ":memory:",
    privateKey: keys.privateKey,
    publicKey: keys.publicKey,
    authenticateApprover: async (credential) => {
      if (credential === "throw") throw new Error("idp outage");
      if (credential === "blank") return { subject: "   " };
      return credential === "ok" ? { subject: "reviewer:1" } : null;
    },
    ...extra
  });
}

function makePlan({ risk = "low", action = { type: "run_tests", target: "suite:unit" }, task = {} } = {}) {
  return createPlan({
    task_id: "hardening-gate-plan",
    goal: "Verify negative boundaries",
    repository: { full_name: "owner/repo", default_branch: "main", languages: ["JavaScript"], frameworks: ["Node"] },
    risk,
    tasks: [{ id: "step-1", description: "Run check", actions: [action], ...task }]
  });
}

function makeAdapter(overrides = {}) {
  return {
    id: "test-adapter",
    version: "1.0.0",
    harnessId: "node",
    capabilities: ["test"],
    supportedActions: ["run_tests", "install_dependency"],
    execute: async () => ({ ok: true }),
    ...overrides
  };
}

test("evaluatePolicy denies inherited Object.prototype action names (default-deny bypass guard)", () => {
  for (const protoAction of ["toString", "constructor", "valueOf", "hasOwnProperty", "__proto__"]) {
    const result = evaluatePolicy({
      risk: "low",
      actions: [{ type: protoAction, target: "src/" }]
    });
    assert.equal(result.allowed, false, `Expected inherited property '${protoAction}' to be denied`);
    assert.match(result.reasons[0], /Unknown action/);
  }
});

test("evaluatePolicy denies array-coerced and non-string action types", () => {
  for (const badType of [["read_repository"], 123, {}, null, true]) {
    const result = evaluatePolicy({
      risk: "low",
      actions: [{ type: badType, target: "src/" }]
    });
    assert.equal(result.allowed, false, `Expected non-string action type ${JSON.stringify(badType)} to be denied`);
  }
});

test("evaluatePolicy fails closed on unknown/inherited risk levels and malformed inputs", () => {
  for (const badRisk of ["toString", "constructor", "hasOwnProperty", "extreme", null]) {
    const result = evaluatePolicy({ risk: badRisk, actions: [{ type: "read_repository", target: "src/" }] });
    assert.equal(result.allowed, false);
    assert.equal(result.approval_required, true);
  }
  assert.equal(evaluatePolicy({ actions: "not-an-array" }).allowed, false);
  assert.equal(evaluatePolicy({ actions: [], verifyApproval: "yes" }).allowed, false);
  assert.equal(evaluatePolicy({ actions: [], approvals: "bad" }).allowed, false);

  const scope = makeScope();
  const approvedRecord = {
    ...scope,
    status: "approved",
    approved_by: "reviewer:1",
    approved_at: "2026-12-01T00:00:00.000Z"
  };
  // Missing planId/planDigest must block approval-controlled action.
  const unbound = evaluatePolicy({
    risk: "medium",
    actions: [{ type: scope.action, target: scope.target }]
  });
  assert.equal(unbound.allowed, false);
  assert.equal(unbound.approval_requests[0].status, "blocked_missing_plan_binding");

  // Truthy non-boolean and throwing verifiers must fail closed.
  for (const verifier of [() => 1, () => "true", () => ({}), () => { throw new Error("boom"); }]) {
    const res = evaluatePolicy({
      risk: "medium",
      actions: [{ type: scope.action, target: scope.target }],
      planId: scope.plan_id,
      planDigest: scope.plan_digest,
      approvals: [null, "bad", approvedRecord],
      verifyApproval: verifier
    });
    assert.equal(res.allowed, false);
  }
});

test("orderTasks, createPlan, and createPlanDigest reject cycles and malformed inputs", () => {
  assert.throws(() => orderTasks([{ id: "a", depends_on: ["a"] }]), /cycle/);
  assert.throws(
    () => orderTasks([
      { id: "a", depends_on: ["b"] },
      { id: "b", depends_on: ["c"] },
      { id: "c", depends_on: ["a"] }
    ]),
    /cycle/
  );
  assert.throws(() => orderTasks([{ id: "a", depends_on: ["missing"] }]), /unknown task/);
  assert.throws(() => orderTasks([{ id: "a" }, { id: "a" }]), /present and unique/);
  assert.throws(() => orderTasks([{}]), /present and unique/);

  assert.throws(() => createPlan({ task_id: "p", goal: "g", repository: { full_name: "a/b" }, tasks: [{ id: "t" }] }), /required/);
  assert.throws(() => createPlan({ task_id: "p", goal: "g", repository: { full_name: "a/b", default_branch: "main" }, risk: "bogus", tasks: [{ id: "t" }] }), /Unsupported risk/);
  assert.throws(() => createPlan({ task_id: "p", goal: "g", repository: { full_name: "a/b", default_branch: "main" }, tasks: [] }), /At least one task/);

  assert.throws(() => createPlanDigest({ taskId: "p", goal: "g", repository: { full_name: "a/b", default_branch: "main" }, risk: "toString", tasks: [] }), /complete plan identity/);
  assert.throws(() => createPlanDigest({ taskId: "p", goal: "g", repository: { full_name: "a/b", default_branch: "main", languages: [42] }, tasks: [] }), /non-empty strings/);
  assert.throws(() => createPlanDigest({ taskId: "p", goal: "g", repository: { full_name: "a/b", default_branch: "main" }, tasks: [{ id: "t", description: 99 }] }), /must be a string/);
});

test("ApprovalStore enforces lifecycle, open/close state, auth errors, expiry tampering, and consumption rules", async () => {
  assert.throws(() => new ApprovalStore({ ttlMs: 999 }), /ttlMs/);
  assert.throws(() => new ApprovalStore({ ttlMs: 100_000_000 }), /ttlMs/);
  assert.throws(() => new ApprovalStore({ clock: "now" }), /clock/);
  assert.throws(() => new ApprovalStore({ authenticateApprover: "bad" }), /authenticateApprover/);

  const unopened = makeStore();
  assert.throws(() => unopened.listPending(), /Open the approval store/);

  const keys = makeKeys();
  let now = new Date("2026-12-01T12:00:00.000Z");
  const store = await makeStore(keys, { ttlMs: 60_000, clock: () => now }).open();
  try {
    const scope = makeScope();
    store.requestApproval(scope);
    await assert.rejects(() => store.approve(scope.request_id, "throw"), /authentication failed/);
    await assert.rejects(() => store.approve(scope.request_id, "blank"), /authentication failed/);
    await assert.rejects(() => store.revoke(scope.request_id, "ok"), /Only an approved request/);
    assert.throws(() => store.consumeApproval(scope.request_id, "sig", "exec-1"), /not valid for consumption/);

    const approved = await store.approve(scope.request_id, "ok");
    // Tampering signed fields must fail verification.
    assert.equal(store.verifyApproval({ ...approved, expires_at: "2099-01-01T00:00:00.000Z" }, scope), false);
    assert.equal(store.verifyApproval({ ...approved, policy_version: "0.0.0" }, scope), false);
    assert.equal(store.verifyApproval({ ...approved, key_id: "deadbeef" }, scope), false);
    assert.equal(store.verifyApproval({ ...approved, approved_by: "   " }, scope), false);
    assert.throws(() => store.consumeApproval(scope.request_id, "wrong-sig", "exec-1"), /not valid for consumption/);
    assert.throws(() => store.consumeApproval(scope.request_id, approved.signature, "  "), /executionId/);

    // Advance past expiry -> verifyApproval and consumeApproval must fail.
    now = new Date(now.getTime() + 61_000);
    assert.equal(store.verifyApproval(approved, scope), false);
    assert.throws(() => store.consumeApproval(scope.request_id, approved.signature, "exec-1"), /expired/);

    // Store without private key cannot sign approvals.
    const readonlyStore = await new ApprovalStore({
      dbPath: ":memory:",
      publicKey: keys.publicKey,
      authenticateApprover: async () => ({ subject: "reviewer:1" })
    }).open();
    try {
      readonlyStore.requestApproval(scope);
      await assert.rejects(() => readonlyStore.approve(scope.request_id, "ok"), /signing key is not configured/);
    } finally {
      readonlyStore.close();
    }
  } finally {
    store.close();
  }
  assert.throws(() => store.listPending(), /Open the approval store/);
});

test("ExecutionGate rejects malformed plans, invalid adapters, aborts, and consume failures", async () => {
  assert.throws(() => new ExecutionGate({ approvalStore: {} }), /approvalStore must implement/);
  assert.throws(() => new ExecutionGate({ audit: "bad" }), /audit must be a function/);

  const gate = new ExecutionGate({ audit: async () => {} });
  assert.throws(() => gate.registerAdapter(null), /Adapter must be an object/);
  assert.throws(() => gate.registerAdapter(makeAdapter({ supportedActions: [] })), /at least one supported action/);
  assert.throws(() => gate.registerAdapter(makeAdapter({ capabilities: ["ok", 42] })), /non-empty strings/);
  assert.throws(() => gate.registerAdapter(makeAdapter({ harnessId: "  " })), /harnessId/);
  gate.registerAdapter(makeAdapter());

  const valid = makePlan();
  await assert.rejects(
    () => gate.executePlan({ ...valid, policy_version: "0.0.0" }),
    (error) => error.code === "INVALID_PLAN"
  );
  await assert.rejects(
    () => gate.executePlan({ ...valid, goal: "tampered goal" }),
    (error) => error.code === "PLAN_DIGEST_MISMATCH"
  );
  await assert.rejects(
    () => gate.executePlan({ ...valid, repository: { ...valid.repository, default_branch: "evil" } }),
    (error) => error.code === "PLAN_DIGEST_MISMATCH"
  );
  await assert.rejects(
    () => gate.executePlan(valid, { dryRun: "yes" }),
    (error) => error.code === "INVALID_EXECUTION_OPTIONS"
  );

  // Pre-aborted signal must halt before invoking any adapter.
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () => gate.executePlan(valid, { signal: controller.signal }),
    (error) => error.code === "EXECUTION_ABORTED"
  );

  // Race where approval fails consumption between verify and consume must fail closed with audit event.
  const events = [];
  let executed = 0;
  const store = await makeStore().open();
  try {
    const privileged = makePlan({ risk: "medium", action: { type: "install_dependency", target: "package:x@1.0.0" } });
    const raceStore = {
      requestApproval: (req) => store.requestApproval(req),
      getApproval: (id) => store.getApproval(id),
      verifyApproval: (rec, req) => store.verifyApproval(rec, req),
      consumeApproval: () => { throw new Error("already consumed concurrently"); }
    };
    const raceGate = new ExecutionGate({ approvalStore: raceStore, audit: async (ev) => events.push(ev) });
    raceGate.registerAdapter(makeAdapter({ execute: async () => { executed += 1; } }));
    const req = raceGate.requestApprovals(privileged)[0];
    await store.approve(req.request_id, "ok");
    await assert.rejects(() => raceGate.executePlan(privileged), (error) => error.code === "APPROVAL_REPLAYED");
    assert.equal(executed, 0);
    assert.ok(events.some((ev) => ev.event === "approval_consumption_failed"));
    assert.equal(privileged.policy_version, POLICY_VERSION);
  } finally {
    store.close();
  }
});

test("technology-decision rejects invalid costs, weights, and scan limits and abstains without evidence", async () => {
  assert.throws(
    () => evaluateTechnologyArchitecture({
      repository: { full_name: "owner/repo" },
      workload: { required_capabilities: ["api"] },
      candidates: [
        { id: "a", languages: ["JS"], capabilities: ["api"], integration_complexity: 9, evidence: ["ok"] },
        { id: "b", languages: ["Go"], capabilities: ["api"], evidence: ["ok"] }
      ]
    }),
    /between 0 and 5/
  );
  assert.throws(
    () => evaluateTechnologyArchitecture({
      repository: { full_name: "owner/repo" },
      workload: { required_capabilities: ["api"] },
      weights: { migration: -1 },
      candidates: [
        { id: "a", languages: ["JS"], capabilities: ["api"], evidence: ["ok"] },
        { id: "b", languages: ["Go"], capabilities: ["api"], evidence: ["ok"] }
      ]
    }),
    /non-negative/
  );
  const noEvidence = evaluateTechnologyArchitecture({
    repository: { full_name: "owner/repo" },
    workload: { required_capabilities: ["api"] },
    candidates: [
      { id: "a", languages: ["JS"], capabilities: ["api"], evidence: [] },
      { id: "b", languages: ["Go"], capabilities: ["api"], evidence: [] }
    ]
  });
  assert.equal(noEvidence.decision, "insufficient_evidence");
  assert.equal(noEvidence.status, "provisional");
  await assert.rejects(() => inspectLocalRepository(".", { maxFiles: 0 }), /maxFiles/);
  await assert.rejects(() => inspectLocalRepository(".", { maxManifestBytes: 0 }), /maxManifestBytes/);
});
