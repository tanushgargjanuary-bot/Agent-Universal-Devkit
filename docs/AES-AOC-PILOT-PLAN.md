# AES + AOC Pilot Plan

## Objective

Demonstrate that Antigravity and OpenCode can independently discover and claim work in one repository, use isolated workspaces, exchange durable events, recover from agent failure, and submit verifiable results without manual coordination.

## Scope

- Pilot repository: Agent-Universal-Devkit.
- Secondary validation repository: Cybersecurity-Lab, only after its owner and project-specific governance gates are satisfied.
- Initial harnesses: Antigravity and OpenCode.
- Initial runtime: local SQLite coordination core.
- No production agent launcher, default-branch write credential, cross-repository execution, or cloud service in the first pilot.

Synapse remains paused. Arcade remains paused. Archived repositories are excluded. Empty repositories require explicit owner confirmation before onboarding.

## Pilot stages

| Stage | Deliverable | Exit condition |
|---|---|---|
| P0 | Contract/specification | Schemas validate and policy boundaries agree with DEVKIT |
| P1 | Durable local store | Agents, tasks, leases and events persist across restart |
| P2 | Scheduler | Concurrent claims never assign the same task |
| P3 | Reservations | Conflicting path claims are rejected conservatively |
| P4 | Recovery | Expired lease creates a safe requeue/checkpoint path |
| P5 | Antigravity adapter | Session and lifecycle events work on a tested version |
| P6 | OpenCode adapter | Session, plugin and worktree operations pass conformance |
| P7 | Dual-agent exercise | Two agents complete independent tasks without manual coordination |
| P8 | Verification | CI evidence and independent review bind to submitted commit |
| P9 | Host trust | Identity, key, audit and isolated executor pass adversarial tests |
| P10 | Controlled integration | Dedicated integration identity safely updates default branch |

## Required scenarios

1. Two agents claim different ready tasks concurrently.
2. Two agents request overlapping paths.
3. Agent disconnects and lease expires.
4. Stale agent attempts mutation after reassignment.
5. Dependent task remains blocked until prerequisite completes.
6. Agent receives duplicate event and processes it once.
7. Adapter disconnects, reconnects and replays pending events.
8. Base commit changes during integration.
9. Policy or audit provider becomes unavailable.
10. Repository content contains prompt injection.
11. A critical rubric gate fails despite high aggregate score.
12. Agent crashes after creating a partial artifact.

## Acceptance criteria

- No duplicate active task lease.
- No accepted stale fencing token.
- No shared writable workspace among concurrent agents.
- No event loss across coordinator restart after commit.
- Duplicate event acknowledgement is idempotent.
- Dependencies are enforced deterministically.
- Protected-path violations are blocked.
- Every submission is tied to repository, base SHA, task, agent, workspace and artifact digest.
- No integration without required checks, review and hard-gate pass.
- Recovery preserves uncertain work and does not blindly repeat side effects.
- Exact supported harness versions and limitations are recorded.

## Pilot metrics

Track verified task throughput, task success rate, human intervention rate, task conflict rate, rework rate, stale-lease attempts, event delivery/ack latency, crash recovery time, integration failure rate, model/tool cost per verified task, and false-positive block rate.

Do not increase concurrency until the two-agent pilot is stable. A higher agent count is not itself a success metric.

## Exit decision

Proceed to cloud/hybrid deployment only after the local two-agent pilot passes all safety scenarios. Proceed to default-branch integration only after Host Trust Integration and independent security review. Do not onboard the full repository portfolio in the pilot.
