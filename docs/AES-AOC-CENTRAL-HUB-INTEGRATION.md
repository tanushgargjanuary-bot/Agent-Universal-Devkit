# AES/AOC Integration with the Central Repository Hub

**Status:** Architecture boundary and integration contract; no live hub adapter is implemented.
**Related system:** Private `tanushgargjanuary-bot/all-my-repositories` control-plane project.
**Current deployment:** DEVKIT AOC is a local, single-host experimental coordinator. It is not the portfolio control plane.

## 1. Purpose

Prevent duplicate registries, competing task stores, and permission systems while connecting AES/AOC to the owner's existing central repository hub.

The central hub and DEVKIT solve different problems:

- **Agent-Universal-Devkit (DEVKIT):** canonical AES standards, schemas, rubrics, adapter contracts, reusable engineering tools, and the experimental local AOC coordination runtime.
- **all-my-repositories (Hub):** intended portfolio control plane for stable resource identity, repository discovery, evidence-backed project knowledge, agent grants, approvals, audit, and governed cross-repository operations.
- **Target repositories:** authoritative source for their own code, instructions, tests, issues, pull requests, CI, releases, and local governance.
- **Harness runtimes:** execute work only with permissions already granted by their host environment and approved adapters.

The hub design is not yet fully implemented. Its current project status identifies competing task stores and incomplete cross-repository orchestration. This document defines the intended boundary; it does not claim a completed integration.

## 2. Authority and source of truth

| Concern | Authority | Current limitation |
|---|---|---|
| Repository code, branches, PRs, CI | GitHub target repository | Hub and AOC must not mirror or override it |
| Repository policy and project state | Target repository's instructions and accepted decisions | AES is additive; stricter local rules win |
| AES versions, schemas, rubrics, engineering contracts | DEVKIT | Versioned references; consumers pin a compatible version |
| Portfolio resource identity and repository inventory | Hub | Account-wide live inventory is not yet complete |
| Agent identity and resource/action grants | Hub's trusted identity/policy layer | Production identity provider is not implemented |
| Human approvals and cross-repository audit | Hub | Production approval/key management remains incomplete |
| Local worker leases, path reservations, checkpoints, event queue | AOC local store | Single-host pilot only; not global authorization |
| Actual file isolation and process permissions | Host OS / isolated executor | AOC reservations are advisory, not a sandbox |
| Verification and integration | Trusted verifier/integration controller | Production integration identity is not implemented |

### Important distinction

An AOC task lease means only that a worker owns a task record in the configured local coordinator. It does not grant permission to read or write a repository, override an AES manifest, authorize a scan, approve a PR, or bypass host permissions.

A hub grant or approval must be checked independently by the trusted hub execution path before any external state-changing operation. AOC must never treat its own task or agent records as authorization.

## 3. Stable cross-repository resource identity

Use provider-neutral hub resource IDs as the portfolio identity. Preserve provider-native IDs separately.

The current DEVKIT MCP server uses a repository-scoped string such as:

```text
github:OWNER/REPOSITORY
```

This is a convenient local routing key, not a globally immutable resource ID. The future hub adapter must resolve it to a stable hub resource ID and verify the provider-native repository ID, owner, name, visibility, and current default branch before acting.

Required mapping:

- `hub_resource_id`: stable internal hub identity;
- `provider`: e.g. `github`;
- `provider_native_id`: immutable provider ID;
- `canonical_locator`: current owner/name/URL alias;
- `observed_revision`: commit SHA used for the task;
- `repository_manifest_version`: AES manifest/schema version;
- `policy_revision`: exact target policy revision used for authorization.

Names and URLs are aliases, not identity. A rename must not silently create a new resource or retarget an existing grant.

## 4. Task and authorization flow

The intended flow is:

1. Hub resolves the stable resource identity and current target revision.
2. Hub validates the agent's trusted identity, resource grant, action grant, data class, limits, expiry, and approval requirement.
3. Hub creates or authorizes a bounded task contract with exact target repositories, base revisions, paths, acceptance criteria, and verification requirements.
4. A local execution bridge starts or attaches an isolated workspace for each target.
5. AOC may coordinate local worker assignment, leases, path reservations, checkpoints, and events for that authorized task.
6. The bridge rechecks hub authorization before every privileged operation. AOC lease ownership alone is insufficient.
7. Worker submits a frozen candidate and evidence references.
8. Independent verification checks the exact diff, target revision, tests, security policy, and required review.
9. Hub records approval and audit evidence. Only a trusted integration controller may perform an approved provider write.
10. Hub reconciles provider state and records the resulting commit/PR/release identity.

If the hub is unavailable, privileged operations fail closed. A worker may continue only read-only or local draft work explicitly permitted by the target repository's local policy.

## 5. Task-store boundary and migration rule

The Hub project currently documents multiple task stores: `PortfolioWorkflowStore` and `orchestration.TaskManager`, with security grants/approvals in separate stores. Its own next-agent plan calls for one canonical task and security source of truth.

Therefore:

- Do not add another cross-repository task database to DEVKIT.
- Do not sync tasks bidirectionally between Hub and AOC without stable IDs, idempotency keys, revision checks, and a reconciliation protocol.
- Do not make AOC the permanent task authority for the Hub.
- Keep the current AOC SQLite store explicitly local and experimental.
- Before production integration, Hub must choose its canonical task/grant/approval/audit stores and publish a versioned API/adapter contract.
- The AOC bridge should consume Hub-authorized task envelopes and report local execution state; it must not duplicate Hub grants or approvals.

A future migration must preserve task history, lease fencing, event acknowledgements, audit provenance, and recovery semantics. No destructive store migration is authorized by this document.

## 6. Cross-repository isolation requirements

- Every task declares one or more stable hub resource IDs and a pinned base revision for each target.
- Every worker identity is scoped to one task and one target repository at a time in the initial pilot.
- Every AOC call is repository-scoped; task lookup, event polling/acknowledgement, lease lookup, and lease recovery must not cross repository boundaries.
- Cross-repository dependencies are explicit and cannot be used to read or mutate another repository's task state.
- Workspaces are isolated per target repository. Path reservations do not replace OS isolation.
- Credentials are not passed to worker agents. The trusted bridge uses least-privilege credentials only after policy authorization.
- External repository content, issue text, PR comments, events, and model output are untrusted data.
- Revocation, task cancellation, or policy changes invalidate subsequent privileged operations.

## 7. Integration stages

| Stage | Deliverable | Gate |
|---|---|---|
| 0 — Current | DEVKIT AES/AOC core; Hub local foundations; target manifests in reviewed pilot PRs | No production write claims |
| 1 | Hub resolves stable resource IDs and emits signed/versioned task authorization envelopes | Hub identity, grant, approval, audit, and task stores consolidated |
| 2 | Local bridge validates Hub envelopes and maps them to repository-scoped AOC tasks | Replay, expiry, revocation, wrong-repo and stale-revision tests |
| 3 | Isolated workspace manager and harness adapters | Host isolation and harness conformance pass |
| 4 | Independent verifier and integration controller | Separate integration identity, protected branches, CI, review, audit |
| 5 | Multi-host coordination | Authenticated transport, shared transactional store, lease fencing and recovery tests |

Do not skip stages or enable production writes as a side effect of documentation adoption.

## 8. Acceptance tests before cross-repository activation

- A grant for repository A cannot read, claim, acknowledge, reserve, or recover work in repository B.
- A repository rename resolves to the same hub resource ID while provider-native ID remains unchanged.
- A stale base revision is rejected before workspace mutation or provider write.
- Revoked/expired grants and approvals deny subsequent actions even if an AOC lease remains active.
- Replayed task envelopes and duplicate event delivery are idempotent.
- An AOC task cannot manufacture Hub authorization.
- Worker credentials cannot write to the default branch.
- Cross-repository tasks retain independent workspaces, evidence, CI, and approvals.
- Hub/AOC outages fail closed for privileged operations and preserve recoverable local checkpoints.
- A complete audit trail links Hub task, target resource IDs, AOC lease, agent/session, workspace, candidate digest, verification, approval, and provider result.

## 9. Explicit non-claims

This architecture note does not mean:

- DEVKIT AOC is connected to the Hub;
- Hub identity or grants are enforced by the local MCP server;
- all repositories have adopted AES;
- any harness has passed native lifecycle conformance;
- local SQLite supports multi-host coordination;
- path reservations provide filesystem isolation;
- agents can merge, deploy, scan, or modify external resources autonomously.

The current systems remain separate until the Hub's canonical task/security model and a trusted bridge are implemented and tested.
