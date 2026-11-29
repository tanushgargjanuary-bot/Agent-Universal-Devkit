# AOC MCP Integration Guide — Six Requested Harnesses (+ Existing OpenCode)

**Status:** Configuration guidance for the six requested harnesses plus the pre-existing OpenCode configuration; transport connectivity is not equivalent to a conformant lifecycle adapter.
**AOC baseline:** local stdio MCP server, single-host SQLite, proposal-only integration.
**Compatibility:** Configuration formats below follow the cited vendor documentation. Runtime connectivity must still be tested on the exact installed harness version and operating system.

## 1. Shared invariants

Every harness that joins the same local coordination domain must use:

- The same absolute `AOC_DB_PATH` on the same host.
- The same `AOC_REPOSITORY_ID` for the same repository.
- A unique `AOC_AGENT_ID` and `AOC_SESSION_ID` for each independent worker/session.
- A distinct capability declaration that describes observed abilities, not desired permissions.
- A local DEVKIT checkout at the configured absolute server path.

Never share one agent/session identity between concurrently running harnesses. Do not point different machines at a local SQLite file. SQLite here is not a network database.

The MCP server is coordination metadata, not an authentication boundary, filesystem sandbox, process launcher, or GitHub integration. Path reservations are advisory. Keep workers in isolated worktrees and keep default-branch credentials away from workers.

## 2. Common server command

The server entry point is:

```text
/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js
```

Use Node.js >=22.13. Replace every placeholder. The example capability value is JSON encoded inside an environment variable:

```json
["read_files","edit_files","run_tests"]
```

Do not commit real local paths, personal tokens, or machine-specific database paths.

## 3. Antigravity

Workspace MCP file: `.agents/mcp_config.json`.

```json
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
        "AOC_CAPABILITIES": "[\"read_files\",\"edit_files\",\"run_tests\"]"
      }
    }
  }
}
```

This config connects the MCP tools. It does not install native lifecycle hooks or prove that Antigravity injects AOC events into every active session. Keep hook-based event delivery as a separate, version-tested adapter task.

## 4. OpenCode

Project config: `opencode.json` or `opencode.jsonc`.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "devkit-aoc": {
        "type": "local",
        "command": ["node", "/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"],
        "environment": {
          "AOC_DB_PATH": "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite",
          "AOC_AGENT_ID": "opencode-worker-01",
          "AOC_HARNESS": "opencode",
          "AOC_SESSION_ID": "opencode-session-01",
          "AOC_REPOSITORY_ID": "github:OWNER/REPOSITORY",
          "AOC_CAPABILITIES": "[\"read_files\",\"edit_files\",\"run_tests\"]"
        }
      }
    }
  }
}
```

Use a separate identity from Antigravity. OpenCode plugin, permission, session, and worktree lifecycle integration remains unimplemented until its own conformance suite passes.

## 5. Claude Code

Project config: `.mcp.json` at the repository root.

```json
{
  "mcpServers": {
    "devkit-aoc": {
      "type": "stdio",
      "command": "node",
      "args": ["/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"],
      "env": {
        "AOC_DB_PATH": "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite",
        "AOC_AGENT_ID": "claude-code-worker-01",
        "AOC_HARNESS": "claude-code",
        "AOC_SESSION_ID": "claude-code-session-01",
        "AOC_REPOSITORY_ID": "github:OWNER/REPOSITORY",
        "AOC_CAPABILITIES": "[\"read_files\",\"edit_files\",\"run_tests\"]"
      }
    }
  }
}
```

Verify the server appears in Claude Code's `/mcp` output. This enables MCP tool calls only. SessionStart/Stop hooks, tool interception, permission enforcement, and reliable event injection are not supplied by this config.

## 6. Codex

Project config: `.codex/config.toml` (project-scoped configuration is used only for trusted projects). User config is `~/.codex/config.toml`.

```toml
[mcp_servers.devkit-aoc]
command = "node"
args = ["/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"]
cwd = "/ABSOLUTE/PATH/Agent-Universal-Devkit"

[mcp_servers.devkit-aoc.env]
AOC_DB_PATH = "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite"
AOC_AGENT_ID = "codex-worker-01"
AOC_HARNESS = "codex"
AOC_SESSION_ID = "codex-session-01"
AOC_REPOSITORY_ID = "github:OWNER/REPOSITORY"
AOC_CAPABILITIES = '[ "read_files", "edit_files", "run_tests" ]'
```

Verify the MCP server in Codex's MCP server listing. Codex notification/turn-complete hooks are not an event-delivery substitute: they report lifecycle notifications but do not implement the full AOC adapter contract.

## 7. Hermes Agent

Add to `~/.hermes/config.yaml` under `mcp_servers`:

```yaml
mcp_servers:
  devkit-aoc:
    command: "node"
    args:
      - "/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"
    env:
      AOC_DB_PATH: "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite"
      AOC_AGENT_ID: "hermes-worker-01"
      AOC_HARNESS: "hermes"
      AOC_SESSION_ID: "hermes-session-01"
      AOC_REPOSITORY_ID: "github:OWNER/REPOSITORY"
      AOC_CAPABILITIES: '["read_files","edit_files","run_tests"]'
```

Restart Hermes and confirm the server tools are discovered. Hermes lifecycle hooks are a separate integration layer; do not assume that MCP connectivity automatically delivers AOC events to every session surface (CLI, TUI, gateway, or desktop).

## 8. Gemini CLI

Project config: `.gemini/settings.json`; user config: `~/.gemini/settings.json`.

Merge this server entry into the existing top-level `mcpServers` object:

```json
{
  "mcpServers": {
    "devkit-aoc": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"],
      "cwd": "/ABSOLUTE/PATH/Agent-Universal-Devkit",
      "env": {
        "AOC_DB_PATH": "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite",
        "AOC_AGENT_ID": "gemini-cli-worker-01",
        "AOC_HARNESS": "gemini-cli",
        "AOC_SESSION_ID": "gemini-cli-session-01",
        "AOC_REPOSITORY_ID": "github:OWNER/REPOSITORY",
        "AOC_CAPABILITIES": "[\\"read_files\\",\\"edit_files\\",\\"run_tests\\"]"
      },
      "trust": false
    }
  }
}
```

Keep `trust: false` so tool calls retain the harness's normal confirmation behavior. Confirm discovery with Gemini CLI's MCP listing command. Gemini hooks can provide lifecycle integration, but no AOC-specific hook package or conformance test is included here.

## 9. GitHub Copilot CLI

User config: `~/.copilot/mcp-config.json`. Project-level `.mcp.json` or `.github/mcp.json` may be used where repository policy permits.

```json
{
  "mcpServers": {
    "devkit-aoc": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/Agent-Universal-Devkit/core/agent-coordination/bin/mcp-server.js"],
      "env": {
        "AOC_DB_PATH": "/ABSOLUTE/PATH/Agent-Universal-Devkit/data/agent-coordination.sqlite",
        "AOC_AGENT_ID": "copilot-cli-worker-01",
        "AOC_HARNESS": "github-copilot-cli",
        "AOC_SESSION_ID": "copilot-cli-session-01",
        "AOC_REPOSITORY_ID": "github:OWNER/REPOSITORY",
        "AOC_CAPABILITIES": "[\"read_files\",\"edit_files\",\"run_tests\"]"
      },
      "tools": ["*"]
    }
  }
}
```

Use Copilot CLI's MCP listing to confirm discovery. This guide targets Copilot CLI, not every Copilot product surface. Cloud agent sessions and IDE integrations have different configuration and lifecycle behavior; do not infer compatibility from CLI connectivity.

## 10. Mandatory worker protocol

1. Read the repository's `AGENTS.md`, AES manifest, governance, and handoff files first.
2. Call `aoc_list_tasks`; claim only a task assigned to the configured repository.
3. Resume only after validating the active lease and fencing token.
4. Start the task and reserve paths before editing. Reservations do not replace worktree isolation.
5. Poll events at startup and safe checkpoints. Deduplicate by event ID. Acknowledge only after processing.
6. Heartbeat while working. Checkpoint before context compaction, interruption, or handoff.
7. Submit only a frozen candidate with an artifact digest and verification references.
8. Never treat submission as verification, approval, merge, or task completion.

If the coordinator is unavailable, do not claim fresh ownership or privileged permission. Follow repository-local fail-closed rules.

## 11. Adapter maturity matrix

| Harness | MCP configuration documented | MCP connectivity verified here | Native lifecycle adapter conformant |
|---|---:|---:|---:|
| Antigravity | Yes | No | No |
| OpenCode (existing) | Yes | No | No |
| Claude Code | Yes | No | No |
| Codex | Yes | No | No |
| Hermes Agent | Yes | No | No |
| Gemini CLI | Yes | No | No |\n| GitHub Copilot CLI | Yes | No | No |

"Configuration documented" means a vendor-documented config shape has been provided. It does not mean a live installation was available for testing. No harness should be advertised as production-ready on this evidence.

## 12. Required conformance gates before enabling autonomous writes

For each exact harness version and OS, test:

- MCP startup, tool discovery, clean shutdown, and restart;
- correct repository, agent, and session identity;
- cross-repository read, event, lease, and acknowledgement isolation;
- duplicate event delivery and acknowledgement recovery;
- stale lease and fencing-token rejection;
- protected path denial and repository policy precedence;
- isolated worktree enforcement;
- context injection size and prompt-injection resistance;
- hook timeout, crash, restart, and cancellation behavior;
- output provenance, secret redaction, and bounded logs.

Until these pass, use MCP for controlled coordination and read-only discovery or manually supervised work only. Production autonomous writes additionally require Host Trust Integration, independent security review, an isolated executor, and a dedicated integration identity.

## 13. Vendor references

- Antigravity: workspace MCP configuration and lifecycle hooks in the official Antigravity documentation.
- OpenCode: [MCP servers](https://opencode.ai/docs/mcp-servers/).
- Claude Code: [MCP configuration](https://docs.anthropic.com/en/docs/claude-code/mcp).
- Codex: [MCP configuration](https://developers.openai.com/codex/mcp/).
- Hermes Agent: [MCP guide](https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp).
- Gemini CLI: [MCP server configuration](https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/mcp-server.md).
- GitHub Copilot CLI: [Add MCP servers](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers).

This guide intentionally separates configuration syntax from claims about hook behavior. Revalidate vendor documentation when upgrading a harness.
