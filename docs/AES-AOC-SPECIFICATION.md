# AES + AOC Specification

**Status:** Proposed implementation baseline; local coordination core is experimental until tests and host integration gates pass.  
**Version:** 1.0.0

## 1. Product boundary

AES defines portable engineering policy, repository profiles, contracts, rubrics, and adapter conformance. AOC is the coordination runtime: agent/session registry, task scheduling, leases, path reservations, durable events, workspace lifecycle, verification, and integration orchestration.

Keep both inside DEVKIT's existing modular monolith. Do not create a second repository or split services without measured operational need. Reuse the existing orchestrator, policy engine, approval store, execution gate, schema engine, and project-intelligence components. AOC must not create a parallel approval or policy system.

## 2. Authority and source of truth

- GitHub is authoritative for committed source, branch history, and repository metadata.
- AOC's local durable store is authoritative only for experimental single-host execution metadata: local task leases, reservations, sessions, events, and acknowledgements. It is not a portfolio authorization or global task authority.
- The private all-my-repositories Hub is the intended portfolio authority for stable cross-repository resource identity, agent grants, approvals, and cross-repository audit. Its task/security stores are not yet consolidated; no live DEVKIT-Hub bridge exists.
- AES releases are authoritative for standards and rubric versions.
- A workspace is temporary execution state, never proof of integration.
- Agent conversation history is ephemeral and non-authoritative.
- CI output and independently collected artifacts are verification evidence.
- Human owner retains authority over global policy, credentials, destructive actions, and exceptional approvals.

## 3. Deployment model

**Hybrid:** central coordination service plus local execution bridges. The first implementation is a single-host SQLite coordination core. It is not yet a cloud service or multi-host coordinator. PostgreSQL, authenticated API, remote bridge registration, and multi-host leases are later stages.

Local bridge responsibilities: discover supported harness sessions, provision isolated workspaces, deliver native lifecycle events, collect status, and checkpoint interrupted work. Cloud control plane must never require inbound access to a developer workstation; bridges initiate authenticated outbound connections.

## 4. Core invariants

1. One active lease per task.
2. One active task per agent session in the initial implementation.
3. Claims are atomic and dependency-aware.
4. Every lease has an expiry and monotonically increasing fencing token.
5. Stale fencing tokens are rejected by the coordinator.
6. Path reservations are conservative and repository-scoped.
7. Workspace isolation is required for concurrent writers; reservations alone are advisory.
8. Event writes are durable before delivery; delivery is at-least-once and consumers deduplicate by event ID.
9. Unknown capabilities, actions, policy versions, or states fail closed.
10. Agent-reported completion is not verification.
11. Only the integration controller may update the default branch.
12. No production write-capable adapter is enabled before Host Trust Integration passes.

## 5. Task lifecycle

draft -> validated -> ready -> claimed -> running -> submitted -> verifying -> integration_eligible -> integrated

Exceptional states: blocked, failed, cancelled, needs_rework, quarantined.

A task is ready only when its dependencies are completed or explicitly waived by a recorded policy decision. Submission releases the worker lease but preserves the workspace/artifact until verification and integration resolve it. Only the coordinator may mark a task completed after independent verification and integration evidence exist.

## 6. Scheduling and parallelism

The planner decomposes goals into a dependency DAG. The deterministic scheduler may assign only ready tasks whose declared capabilities are present, risk is within policy, and workspace can be isolated. It considers priority, workload, dependencies, path overlap, shared interfaces, and estimated coordination cost. If work is tightly coupled, serialize it. Never increase concurrency merely to maximize agent count.

Initial claim algorithm: SQLite BEGIN IMMEDIATE, select an eligible task, validate dependencies and agent availability, increment task fencing counter, create lease, update task and append event in one transaction. Concurrent claims must not return the same task.

## 7. Lease and reservation protocol

Initial defaults: 15-second heartbeat, 60-second lease, 3 missed heartbeats, and a 30-second recovery grace period. These are tunable and require workload tests. Renewals require the current lease ID and fencing token. Expired leases are reconciled before reassignment. A stale owner cannot renew, submit, reserve paths, or alter task state.

Path overlap is conservative. Exact paths and ancestor/descendant directories conflict. Any wildcard reservation conflicts conservatively until a tested glob-overlap engine exists. Shared-read reservations may coexist; exclusive reservations may not.

## 8. Event protocol

Use versioned JSON envelopes with unique IDs, type, source, aggregate, UTC timestamp, schema version, and data. Persist event and state transition atomically (transactional outbox). Deliver at least once, acknowledge explicitly, deduplicate by ID, retry with bounded exponential backoff, and retain a dead-letter record. Events are untrusted data, never policy instructions. Do not put secrets, tokens, full prompts, or unnecessary source contents in events.

## 9. Integration policy

Desired operator mode is autonomous task execution with controlled direct integration. Worker agents never receive default-branch write credentials. A dedicated integration identity is the sole default-branch writer. It validates current base SHA, candidate commit, policy, hard gates, CI evidence, independent review, and expected diff. Update must be fast-forward/non-force and compare against the expected base. If base changes, rebase/rebuild and rerun checks. Rollback is a new audited revert, never history rewriting.

Until the integration identity, branch rules, durable audit, isolated executor, and independent security review exist, integration remains proposal-only. The current GitHub connector is not a production AOC integration service.

## 10. Policy and autonomy

Autonomous means agents may plan, claim, edit within an isolated workspace, run approved tests, checkpoint, retry safe operations, and submit work without per-task chat approval. It does not grant unrestricted host, network, repository, credential, settings, deployment, or destructive permissions.

Reuse DEVKIT P0-P4 permissions and the canonical Policy Engine. Unknown actions deny. Policy-engine outage denies privileged actions. Host Trust Integration is mandatory before production adapters: authenticated identity, protected signing keys, acknowledged durable audit, isolated least-privilege executor, adversarial tests, and independent security review.

## 11. AES repository profiles

- Lite: basic correctness, tests, scope, secret hygiene, handoff.
- Standard: architecture, security, compatibility, reliability, integration and evidence.
- Advanced: full applicable rubric catalogue, threat model, contracts, observability, recovery and release governance.
- Paused/frozen: no implementation without explicit owner resumption.
- Archived: read-only; no routine onboarding writes.

A repository may strengthen controls but cannot weaken global security gates.

## 12. Adapter contract

Each adapter declares harness/version, session identity, capabilities, instruction precedence, context injection, event delivery, tool interception, cancellation, workspace support, permission semantics, output collection, and known limitations. Unsupported methods return an explicit unsupported result. Compatibility is claimed only for tested harness versions. Initial pilots: Antigravity and OpenCode.

## 13. Rubric engine

Rubrics are versioned, evidence-based, and evaluated at task, change, and system levels. Hard gates cannot be averaged away. NOT_EVALUATED is not pass. Author agents cannot be sole reviewers. Deterministic tools evaluate deterministic properties; independent reviewers evaluate reasoning-dependent properties.

## 14. Operational requirements

Audit all claims, ownership changes, policy decisions, workspace actions, event acknowledgements, verification and integration. Measure task success, intervention rate, conflict/rework rate, recovery time, event latency, integration failures, cost per verified task, and scheduler fairness. Optimize verified throughput, not concurrent agent count.

## 15. Delivery stages

1. Local durable coordination core and contract tests.
2. Scheduler, leases, fencing, reservations and event recovery.
3. Antigravity and OpenCode adapters in observe/checkpoint mode.
4. Isolated worktree manager and adapter conformance tests.
5. Host Trust Integration and security review.
6. Authenticated cloud API, PostgreSQL and outbound local bridges.
7. Controlled integration identity and branch-rule validation.
8. Additional harness adapters only after the first two pass conformance.

## 16. Explicit non-claims

This specification and the local core do not constitute a production cloud control plane, secure sandbox, universal agent adapter, live-session interrupt mechanism, GitHub App deployment, or unrestricted autonomous execution system. Those require implementation and deployment evidence.


## 17. Central Hub integration boundary

The intended portfolio-level control plane is the private all-my-repositories Hub. DEVKIT owns AES standards, schemas, rubrics, adapter contracts, and the experimental local AOC runtime. Target repositories remain authoritative for source and local policy. The Hub is intended to own stable portfolio resource identities, trusted agent grants, approvals, and cross-repository audit.

AOC leases and capability declarations are coordination metadata, not authorization. AOC must not duplicate Hub grants/approvals or become the permanent global task authority. The Hub's current implementation audit identifies competing task stores; production integration is blocked until it selects canonical task/security stores and publishes a versioned authorization envelope.

See [AES-AOC-CENTRAL-HUB-INTEGRATION.md](AES-AOC-CENTRAL-HUB-INTEGRATION.md) for resource identity mapping, task flow, isolation rules, integration stages, and acceptance tests.
