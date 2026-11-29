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


## 9. Shared local MCP transport

The first harness integration is a shared MCP stdio server at core/agent-coordination/bin/mcp-server.js. Both Antigravity and OpenCode support local stdio MCP servers, so one protocol adapter exposes the same task/lease/event tools to both. This avoids separate harness-specific scheduling logic.

Configure both clients to use the same absolute SQLite database path and repository ID. Use a distinct AOC_AGENT_ID and AOC_SESSION_ID per agent runtime. Keep the session ID stable when resuming the same runtime identity; use a new agent/session identity for a genuinely separate worker. The server binds calls to its configured agent ID and repository.

### Antigravity workspace MCP configuration

Place a workspace-level configuration in .agents/mcp_config.json. Replace all absolute paths and repository identity:

    {
      "mcpServers": {
        "devkit-aoc": {
          "command": "node",
          "args": ["/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"],
          "env": {
            "AOC_DB_PATH": "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite",
            "AOC_AGENT_ID": "antigravity-worker-01",
            "AOC_HARNESS": "antigravity",
            "AOC_SESSION_ID": "antigravity-session-01",
            "AOC_REPOSITORY_ID": "github:OWNER/REPOSITORY",
            "AOC_CAPABILITIES": "[\\"read_files\\",\\"edit_files\\",\\"run_tests\\"]"
          }
        }
      }
    }

Antigravity documents workspace MCP configuration under .agents/mcp_config.json and supports local stdio processes.

### OpenCode project configuration

Add the equivalent local server to opencode.json or opencode.jsonc. Use the same DB path and repository ID, but a different agent/session identity:

    {
      "$schema": "https://opencode.ai/config.json",
      "mcp": {
        "servers": {
          "devkit-aoc": {
            "type": "local",
            "command": ["node", "/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"],
            "cwd": "/ABSOLUTE/PATH/Agent-Universal-Devkit",
            "environment": {
              "AOC_DB_PATH": "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite",
              "AOC_AGENT_ID": "opencode-worker-01",
              "AOC_HARNESS": "opencode",
              "AOC_SESSION_ID": "opencode-session-01",
              "AOC_REPOSITORY_ID": "github:OWNER/REPOSITORY",
              "AOC_CAPABILITIES": "[\\"read_files\\",\\"edit_files\\",\\"run_tests\\"]"
            }
          }
        }
      }
    }

OpenCode documents local MCP servers under mcp.servers with type=local, command, cwd, and environment.

### MCP tool workflow

1. Call aoc_list_tasks before starting work.
2. Call aoc_claim_task to atomically claim one eligible task.
3. Call aoc_get_my_active_lease when resuming the same configured session.
4. Call aoc_start_task and aoc_reserve_paths before editing.
5. Heartbeat and poll aoc_list_events at safe checkpoints.
6. Acknowledge events only after processing them.
7. Save checkpoints before context compaction or interruption.
8. Call aoc_submit_task when work is frozen and its artifact digest is known.
9. Submission is not verification or integration; only the trusted coordinator can complete the task.

### Local trust limitation

The local MCP server is a coordination interface, not an authentication boundary or sandbox. Anyone able to launch a process with the same local configuration can impersonate its configured identity. Do not expose it over a network, place credentials in repository config, or grant it production write credentials. OS isolation and Host Trust Integration remain mandatory for production.


## 10. Six-harness configuration reference

Vendor-specific MCP stdio configuration examples and the maturity matrix for Antigravity, Claude Code, Codex, Hermes Agent, Gemini CLI, GitHub Copilot CLI, and the existing OpenCode configuration are maintained in [AES-AOC-SIX-HARNESS-INTEGRATION.md](AES-AOC-SIX-HARNESS-INTEGRATION.md).

The examples configure MCP tool access only. They do not claim native lifecycle delivery, event injection, tool interception, workspace isolation, or conformance. Each harness/version/OS tuple must pass the conformance suite before it is treated as an adapter.


## 11. Central Hub integration boundary

See [AES-AOC-CENTRAL-HUB-INTEGRATION.md](AES-AOC-CENTRAL-HUB-INTEGRATION.md) for the authority split between DEVKIT, the private all-my-repositories Hub, target repositories, and local AOC. AOC leases are not authorization. The Hub bridge remains unimplemented until its task/security stores are consolidated and a versioned authorization envelope exists.
