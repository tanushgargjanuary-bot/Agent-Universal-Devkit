# Agent Coordination Core

This package is the first local, single-host AOC coordination core. It provides durable agent/task records, atomic task claims, renewable leases, fencing tokens, conservative path reservations, checkpoints, and an at-least-once event log using Node's built-in SQLite API.

## Status and limits

- Experimental local core; not a production cloud control plane.
- No Antigravity or OpenCode adapter is included yet.
- No agent process launcher or OS sandbox is included.
- No network API is exposed by this package.
- No GitHub integration or default-branch writer is included.
- It does not replace DEVKIT's Policy Engine, Approval Store, Execution Gate, or Host Trust Integration.
- SQLite is single-host coordination only. Multi-host deployment requires a shared transactional database and a separately reviewed lease implementation.

Do not expose this store to an untrusted network or use it to authorize production writes.

## Requirements

Node.js >=22.13 with built-in node:sqlite.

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
