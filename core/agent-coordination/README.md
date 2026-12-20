# Agent Coordination Core — Deprecated

This package is the first local, single-host AOC coordination core. It provides durable agent/task records, atomic task claims, renewable leases, fencing tokens, conservative path reservations, checkpoints, and an at-least-once event log using Node's built-in SQLite API.

## Deprecation status

This experimental SQLite store and its MCP stdio facade are deprecated for new integrations. They are retained for compatibility and migration testing only until the Milestone 1 replacement passes the removal gates in [DEPRECATED.md](DEPRECATED.md). Do not create new production workflows or databases on this package. Do not delete existing database files automatically.

## Status and limits

- Experimental local core; not a production cloud control plane.
- A shared experimental MCP stdio server is included for Antigravity and OpenCode. Harness-specific lifecycle hooks and native worktree adapters are not included or conformance-tested.
- No agent process launcher or OS sandbox is included.
- No network API is exposed by this package. The MCP server is local stdio only.
- No GitHub integration or default-branch writer is included.
- It does not replace DEVKIT's Policy Engine, Approval Store, Execution Gate, or Host Trust Integration.
- SQLite is single-host coordination only. Multi-host deployment requires a shared transactional database and a separately reviewed lease implementation.

Do not expose this store to an untrusted network or use it to authorize production writes.

## Requirements

Node.js >=22.13 with built-in node:sqlite.

## MCP integration

The local MCP server is at bin/mcp-server.js. Configure Antigravity and OpenCode using the examples in ../../docs/AES-AOC-ADAPTER-CONTRACT.md. Both must point to the same absolute SQLite database path and repository ID, with different agent/session IDs. The server exposes task discovery/creation/claiming, leases, reservations, checkpoints, submissions, and event acknowledgement. It does not launch the harness or verify/integrate submitted work.

## Demo

Run from the repository root:

    node core/agent-coordination/examples/local-demo.js

The demo registers two simulated harness sessions, creates independent tasks, atomically assigns them, and reserves disjoint paths. It does not launch Antigravity or OpenCode.

## Test

    npm test
    npm run lint

## Core invariants

- Claims use an immediate SQLite transaction.
- One active lease per task and one active task per agent session.
- Lease renewals and task mutations require the current fencing token.
- Expired leases are recovered before reassignment.
- Reservations are conservative; wildcard paths conflict with all reservations in the repository.
- Events are stored in the same transaction as state transitions.
- Event delivery is at-least-once; consumers must deduplicate by event ID.
- Only a trusted coordinator may mark a submitted task complete after independent verification.
