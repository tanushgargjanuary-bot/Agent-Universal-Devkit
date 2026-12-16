# Deprecated: experimental local SQLite coordination

**Status:** Deprecated for new integrations. Retained as a compatibility and migration reference until Milestone 1 acceptance gates pass.

This package is the early local, single-host coordination prototype. Its SQLite store, lease/fencing state, reservations, event log and MCP stdio facade are not the canonical cross-repository task/grant/approval authority.

## Migration target

Milestone 1 must reconcile ownership between the Hub and DEVKIT before replacing this prototype:

- Hub remains authoritative for portfolio identity, global task/grant/approval state and cross-repository audit evidence.
- DEVKIT remains authoritative for engineering policies, schemas, harness contracts, path conventions and conformance tests.
- Runtime leases and path reservations must be backed by an approved, durable coordination service with tested fencing, expiry, crash recovery, idempotency and isolation.
- The execution gate must check current authority immediately before mutating effects.

## Compatibility rules until migration

- Do not add new production integrations or create new SQLite databases for new workflows.
- Existing pilot databases and callers may continue to be read for migration and rollback planning.
- Do not delete or migrate existing database files automatically.
- Do not expose the MCP server to a network or treat it as a production authorization boundary.
- Keep the tests while the replacement is designed; add migration tests before decommissioning.

## Removal gates

This package can be removed only after all of the following are demonstrated:

1. All consumers and configured harness sessions are inventoried.
2. Task, agent, lease, fencing, reservation, checkpoint and event data have an export/reconciliation plan.
3. The replacement passes concurrent-claim, stale-fence, lease-expiry, restart, crash, idempotency and audit-integrity tests.
4. No active workflow depends on this SQLite store.
5. Rollback and data-retention decisions are documented and approved.

No database, code path or active data was deleted as part of this deprecation notice.
