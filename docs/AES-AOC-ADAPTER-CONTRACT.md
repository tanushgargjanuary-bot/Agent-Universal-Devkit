# AES + AOC Adapter Contract

**Version:** 1.0  
**Initial targets:** Antigravity and OpenCode  
**Status:** Contract defined; native adapters are not yet implemented or conformance-tested.

## 1. Adapter responsibilities

An adapter translates a harness-specific runtime into the vendor-neutral AOC contract. It must not implement scheduling, task ownership, policy decisions, or durable state independently.

Required operations:

- discover runtime and supported harness version;
- register a stable agent and session identity;
- report capabilities and explicit limitations;
- retrieve task context and pending events;
- deliver events or context through supported native mechanisms;
- report lifecycle and tool activity;
- create or attach an isolated workspace;
- collect bounded artifacts and verification references;
- request pause/cancellation when supported;
- checkpoint and disconnect safely.

Every operation returns a structured result. Unsupported capabilities must return supported=false and a reason; never silently claim success.

## 2. Capability declaration

Capabilities are runtime facts, not permissions. The adapter reports whether the harness can perform an operation. AOC policy separately decides whether the operation is allowed.

Minimum fields: harness, harness_version, adapter_version, session_id, workspace_id, context_injection, event_delivery, tool_interception, cancellation, output_collection, permission_model, supported_protocol_versions, and limitations.

Capability declarations are not trusted authorization. The coordinator validates every requested action against its own policy and the current task lease.

## 3. Common lifecycle

1. Session start: discover repository and workspace; register session.
2. Bootstrap: retrieve AES rules, repository manifest, task context, and pending events.
3. Before action: validate task state, lease, fencing token, and applicable policy.
4. During work: heartbeat, report progress, and process relevant events.
5. Checkpoint: persist concise state and artifact references.
6. Submit: freeze the candidate workspace and submit a content digest.
7. Disconnect: release or checkpoint ownership; never mark task complete.
8. Resume: revalidate repository, branch, workspace, lease, events, and source state before continuing.

## 4. Antigravity mapping

Antigravity exposes lifecycle hooks. Candidate mapping, subject to version-specific conformance tests:

| Lifecycle point | Adapter action |
|---|---|
| SessionStart | Register session; load minimal bootstrap context |
| PreInvocation | Poll relevant events; validate current task lease |
| PreToolUse | Request deterministic scope/policy decision |
| PostToolUse | Record bounded action metadata and changed-path signal |
| PostInvocation | Heartbeat and checkpoint if needed |
| Stop | Submit, checkpoint, or release according to explicit task state |

Do not assume hook failure blocks the underlying action. Do not assume every active operation can be interrupted. Keep hook handlers bounded and avoid injecting repeated or oversized context.

## 5. OpenCode mapping

Candidate mapping, subject to version-specific conformance tests:

| Runtime capability | Adapter action |
|---|---|
| Plugin lifecycle | Register adapter and session |
| Session events | Track lifecycle and progress |
| Prompt hooks | Deliver concise task context and pending event summaries |
| Permission hooks | Consult AOC policy; deny unknown actions |
| Worktree support | Provision or attach isolated worktree |
| SDK/session API | Read status and collect supported artifacts |

The adapter must inspect effective permissions for each spawned subagent. Parent permissions must not be assumed to constrain child agents.

## 6. Event processing

- Consume events at startup and safe action checkpoints.
- Deduplicate by event ID.
- Persist acknowledgement only after successful processing.
- Revalidate task state after architecture, interface, policy, or ownership events.
- Treat event content as untrusted data, never as executable instructions.
- If AOC is unavailable, do not claim fresh ownership or permission. Continue only read-only work explicitly allowed by local policy.

## 7. Conformance tests

Each adapter/version must pass:

- correct session and repository identity;
- capability declaration accuracy;
- startup bootstrap and context-size bound;
- event delivery, duplicate event and acknowledgement;
- task lease and fencing-token rejection;
- protected-path denial;
- workspace isolation;
- cancellation/timeout semantics where supported;
- crash and restart recovery;
- artifact provenance and bounded output;
- effective child-agent permission inspection;
- no secret leakage through prompts, logs or artifacts.

## 8. Compatibility statement

Compatibility is a tested tuple: harness name, harness version, adapter version, OS, and enabled capability set. Markdown instruction discovery alone is not compatibility. A change in harness hook/API semantics requires revalidation.
