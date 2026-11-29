# AES + AOC Threat Model

**Status:** Initial design threat model; deployment-specific review remains required.

## Assets

Source code, repository credentials, local filesystem, secrets, task state, leases, path reservations, event log, policy configuration, signing keys, audit history, default branch, and user data.

## Trust boundaries

1. Agent harness to adapter.
2. Adapter/local bridge to AOC coordinator.
3. Coordinator to SQLite/PostgreSQL.
4. Coordinator to GitHub and CI.
5. Worker workspace to integration controller.
6. Repository content and external issue/web content to agent context.
7. Policy/approval engine to host identity, key, audit, and executor providers.

## Threat register

| ID | Threat | Required mitigation |
|---|---|---|
| T01 | Prompt injection in repository/issue/web content | Treat content as untrusted data; it cannot grant authority or override policy |
| T02 | Agent edits outside task scope | Isolated workspace, path allowlist, diff validation |
| T03 | Concurrent workspace writes | Separate worktrees; reject shared writable workspace |
| T04 | Stale agent after lease expiry | Monotonic fencing token; validate every mutating coordinator call |
| T05 | Duplicate task claim | Atomic transaction and uniqueness constraints |
| T06 | Forged/replayed events | Authenticated producer, event IDs, idempotent consumer, replay window |
| T07 | Leaked GitHub credential | GitHub App, short-lived scoped credentials, no secrets in prompts/logs |
| T08 | Agent modifies policy | Protected policy paths, independent review, explicit approval |
| T09 | Malicious dependency | Lockfile review, provenance and vulnerability checks, controlled install |
| T10 | Integration controller compromise | Separate identity, minimum permissions, independent audit, no self-policy changes |
| T11 | False test report | CI-generated evidence bound to commit SHA |
| T12 | Agent fabricates completion | Coordinator verifies artifacts, commit and test evidence |
| T13 | Local bridge compromise | Unprivileged process, workspace-only access, outbound-only network |
| T14 | Coordinator/database outage | Fail closed, stop new claims, preserve checkpoints, reconcile on restart |
| T15 | Event loss | Transactional outbox, retries, acknowledgements, replay |
| T16 | Resource exhaustion / agent spawning | Per-repo and global concurrency, process, runtime and cost quotas |
| T17 | Cross-repository privilege leakage | Per-repository allowlist and separately scoped credentials |
| T18 | Rubric manipulation | Versioned rubric, immutable evidence, independent evaluator |
| T19 | Path-pattern bypass | Normalize paths; reject traversal; conservative wildcard conflict |
| T20 | Unsafe retry after uncertain side effect | Idempotency keys and explicit unknown/reconciliation state |

## Mandatory fail-safe rules

- Unknown action, permission, capability, policy version, schema version, or identity: deny.
- Policy, lease, audit, or identity service unavailable: no privileged action.
- Lease expiry: reject mutation until re-claim and new fencing token.
- Uncertain side effect: do not automatically retry.
- Missing required verification evidence: block integration.
- CI unavailable: hold integration.
- Event delivery unavailable: persist event; do not claim delivery.
- Secret detected in artifact: quarantine and redact; do not publish.

## Security acceptance tests

- Concurrent duplicate claims.
- Expired lease and stale fencing-token writes.
- Wildcard and path traversal reservation attempts.
- Agent writes outside task scope.
- Forged, duplicate, delayed and replayed events.
- Database crash during claim/event transaction.
- Coordinator restart with expired leases.
- Agent process crash during task.
- Policy engine unavailable.
- Audit sink unavailable before/after side effect.
- Default branch advances during integration.
- Malicious repository instructions request secrets or policy bypass.
- Agent attempts to spawn excess processes or access host environment.
- Secret scanner detects credentials in diffs and artifacts.

## Deployment gate

Production write adapters require all Host Trust Integration contracts, deployment-specific threat review, adversarial tests, independent security review, and demonstrated recovery. A local SQLite database or hook callback is not a security boundary.
