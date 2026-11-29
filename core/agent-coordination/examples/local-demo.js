import { CoordinationStore } from "../src/store.js";

const store = new CoordinationStore({ dbPath: ":memory:" });
await store.open();

try {
  store.registerAgent({
    agent_id: "demo-antigravity",
    harness: "antigravity",
    adapter_version: "0.1.0",
    session_id: "demo-session-a",
    capabilities: ["read_files", "edit_files", "run_tests"]
  });
  store.registerAgent({
    agent_id: "demo-opencode",
    harness: "opencode",
    adapter_version: "0.1.0",
    session_id: "demo-session-b",
    capabilities: ["read_files", "edit_files", "run_tests"]
  });

  store.createTask({
    task_id: "DEMO-API",
    repository_id: "github:example/project",
    title: "Implement API module",
    objective: "Implement the API module in its assigned scope.",
    priority: 80,
    allowed_paths: ["src/api/**"],
    acceptance_criteria: ["API module behavior is implemented and tested."]
  });
  store.createTask({
    task_id: "DEMO-DOCS",
    repository_id: "github:example/project",
    title: "Update API documentation",
    objective: "Document the API contract in its assigned scope.",
    priority: 70,
    allowed_paths: ["docs/api/**"],
    acceptance_criteria: ["API documentation matches the implemented contract."]
  });

  const api = store.claimTask({ agent_id: "demo-antigravity", repository_id: "github:example/project" });
  const docs = store.claimTask({ agent_id: "demo-opencode", repository_id: "github:example/project" });

  store.reservePaths({
    task_id: api.task.task_id, repository_id: api.task.repository_id,
    agent_id: "demo-antigravity", lease_id: api.lease_id,
    fencing_token: api.fencing_token, paths: ["src/api"]
  });
  store.reservePaths({
    task_id: docs.task.task_id, repository_id: docs.task.repository_id,
    agent_id: "demo-opencode", lease_id: docs.lease_id,
    fencing_token: docs.fencing_token, paths: ["docs/api"]
  });

  console.log(JSON.stringify({
    assignments: [
      { harness: "antigravity", task: api.task.task_id, workspace_required: true },
      { harness: "opencode", task: docs.task.task_id, workspace_required: true }
    ],
    event_count: store.listEvents({ limit: 100 }).length,
    note: "Separate task claims and reservations demonstrated; this example does not launch either harness."
  }, null, 2));
} finally {
  store.close();
}
