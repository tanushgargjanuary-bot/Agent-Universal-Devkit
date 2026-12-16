/**
 * @deprecated Local compatibility MCP facade over the experimental SQLite AOC store.
 * Do not expose it to networks or use it as the global approval/task authority.
 * See ../DEPRECATED.md; removal waits for Milestone 1 migration and acceptance tests.
 */
import readline from "node:readline";
import { CoordinationStore } from "../src/store.js";

const agentId = process.env.AOC_AGENT_ID;
const harness = process.env.AOC_HARNESS;
const sessionId = process.env.AOC_SESSION_ID;
const repositoryId = process.env.AOC_REPOSITORY_ID;
function parseCapabilities(raw) {
  if (raw == null || raw.trim() === "") return ["read_files", "edit_files", "run_tests"];
  if (raw.trimStart().startsWith("[")) {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some(value => typeof value !== "string" || !value.trim())) {
      throw new Error("AOC_CAPABILITIES JSON must be an array of non-empty strings");
    }
    return [...new Set(parsed.map(value => value.trim()))];
  }
  return [...new Set(raw.split(",").map(value => value.trim()).filter(Boolean))];
}
let capabilities;
try {
  capabilities = parseCapabilities(process.env.AOC_CAPABILITIES);
} catch (error) {
  process.stderr.write(String(error?.message ?? error) + "\n");
  process.exit(2);
}
const store = new CoordinationStore({ dbPath: process.env.AOC_DB_PATH ?? "data/agent-coordination.sqlite" });

if (!agentId || !harness || !sessionId || !repositoryId) {
  process.stderr.write("AOC MCP requires AOC_AGENT_ID, AOC_HARNESS, AOC_SESSION_ID, and AOC_REPOSITORY_ID.\n");
  process.exit(2);
}
if (!Array.isArray(capabilities) || capabilities.some(value => typeof value !== "string")) {
  process.stderr.write("AOC_CAPABILITIES must be a JSON array of strings.\n");
  process.exit(2);
}

const tools = [
  { name: "aoc_list_tasks", description: "List tasks for this configured repository. Check this before claiming work.", inputSchema: { type: "object", properties: { status: { type: "string", enum: ["ready","claimed","running","submitted","completed","blocked","failed","cancelled","quarantined"] }, limit: { type: "integer", minimum: 1, maximum: 200 } } } },
  { name: "aoc_create_task", description: "Create a bounded task in this configured repository. Include explicit allowed_paths and acceptance criteria in the objective.", inputSchema: { type: "object", required: ["task_id","title","objective","allowed_paths","acceptance_criteria"], properties: { task_id: { type: "string" }, title: { type: "string" }, objective: { type: "string" }, priority: { type: "integer", minimum: 0, maximum: 100 }, risk: { type: "string", enum: ["low","medium","high","critical"] }, dependencies: { type: "array", items: { type: "string" } }, required_capabilities: { type: "array", items: { type: "string" } }, allowed_paths: { type: "array", minItems: 1, items: { type: "string" } }, acceptance_criteria: { type: "array", minItems: 1, items: { type: "string" } }, denied_paths: { type: "array", items: { type: "string" } } } } },
  { name: "aoc_claim_task", description: "Atomically claim the highest-priority eligible task for this agent. Returns a lease and fencing token.", inputSchema: { type: "object", properties: { max_risk: { type: "string", enum: ["low","medium","high","critical"] } } } },
  { name: "aoc_get_my_active_lease", description: "Recover this agent's current active lease after a session restart.", inputSchema: { type: "object", properties: {} } },
  { name: "aoc_heartbeat", description: "Renew a task lease. Must be called before expiry with the exact lease ID and fencing token.", inputSchema: { type: "object", required: ["task_id","lease_id","fencing_token"], properties: { task_id: { type: "string" }, lease_id: { type: "string" }, fencing_token: { type: "integer" } } } },
  { name: "aoc_start_task", description: "Transition a claimed task to running.", inputSchema: { type: "object", required: ["task_id","lease_id","fencing_token"], properties: { task_id: { type: "string" }, lease_id: { type: "string" }, fencing_token: { type: "integer" } } } },
  { name: "aoc_reserve_paths", description: "Reserve repository-relative paths under this task's explicit allowlist. Conflicts are rejected.", inputSchema: { type: "object", required: ["task_id","lease_id","fencing_token","paths"], properties: { task_id: { type: "string" }, lease_id: { type: "string" }, fencing_token: { type: "integer" }, paths: { type: "array", minItems: 1, items: { type: "string" } }, mode: { type: "string", enum: ["exclusive","shared_read"] } } } },
  { name: "aoc_checkpoint_task", description: "Save a structured checkpoint tied to the active lease.", inputSchema: { type: "object", required: ["task_id","lease_id","fencing_token","checkpoint"], properties: { task_id: { type: "string" }, lease_id: { type: "string" }, fencing_token: { type: "integer" }, checkpoint: { type: "object" } } } },
  { name: "aoc_submit_task", description: "Submit work for independent verification. Supply a SHA-256 digest of the frozen artifact; submission is not completion.", inputSchema: { type: "object", required: ["task_id","lease_id","fencing_token","artifact_digest"], properties: { task_id: { type: "string" }, lease_id: { type: "string" }, fencing_token: { type: "integer" }, artifact_digest: { type: "string", pattern: "^[a-fA-F0-9]{64}$" }, summary: { type: "string" } } } },
  { name: "aoc_release_task", description: "Release a task lease and return the task to ready without claiming completion.", inputSchema: { type: "object", required: ["task_id","lease_id","fencing_token"], properties: { task_id: { type: "string" }, lease_id: { type: "string" }, fencing_token: { type: "integer" }, reason: { type: "string" } } } },
  { name: "aoc_get_task", description: "Read task state and checkpoint.", inputSchema: { type: "object", required: ["task_id"], properties: { task_id: { type: "string" } } } },
  { name: "aoc_list_events", description: "Poll durable repository events after a sequence cursor. Process and acknowledge relevant events before continuing.", inputSchema: { type: "object", properties: { after: { type: "integer", minimum: 0 }, limit: { type: "integer", minimum: 1, maximum: 500 } } } },
  { name: "aoc_acknowledge_event", description: "Acknowledge an event only after its contents have been processed.", inputSchema: { type: "object", required: ["event_id"], properties: { event_id: { type: "string" } } } },
  { name: "aoc_recover_expired_leases", description: "Reconcile expired leases and requeue their tasks while preserving checkpoints.", inputSchema: { type: "object", properties: {} } }
];

function requiredString(args, key) {
  if (typeof args?.[key] !== "string" || !args[key].trim()) throw new Error(key + " is required");
  return args[key];
}
function requiredInteger(args, key) {
  if (!Number.isSafeInteger(args?.[key])) throw new Error(key + " must be an integer");
  return args[key];
}
function leaseArgs(args) {
  return { task_id: requiredString(args,"task_id"), agent_id: agentId,
    lease_id: requiredString(args,"lease_id"), fencing_token: requiredInteger(args,"fencing_token") };
}
async function callTool(name, args = {}) {
  switch (name) {
    case "aoc_list_tasks":
      return store.listTasks({ repository_id: repositoryId, status: args.status ?? null, limit: args.limit ?? 50 });
    case "aoc_create_task":
      return store.createTask({ ...args, repository_id: repositoryId });
    case "aoc_claim_task":
      return store.claimTask({ agent_id: agentId, repository_id: repositoryId, max_risk: args.max_risk ?? "medium" });
    case "aoc_get_my_active_lease":
      return store.getActiveLease(agentId, repositoryId);
    case "aoc_heartbeat":
      return store.heartbeat(leaseArgs(args));
    case "aoc_start_task":
      return store.startTask(leaseArgs(args));
    case "aoc_reserve_paths":
      return store.reservePaths({ ...leaseArgs(args), repository_id: repositoryId, paths: args.paths, mode: args.mode ?? "exclusive" });
    case "aoc_checkpoint_task":
      return store.checkpoint({ ...leaseArgs(args), checkpoint: args.checkpoint });
    case "aoc_submit_task":
      return store.submitTask({ ...leaseArgs(args), artifact_digest: args.artifact_digest, summary: args.summary ?? "" });
    case "aoc_release_task":
      return store.releaseTask({ ...leaseArgs(args), reason: args.reason ?? "agent released task" });
    case "aoc_get_task":
      return store.getTask(requiredString(args,"task_id"), repositoryId);
    case "aoc_list_events":
      return store.listEvents({ repository_id: repositoryId, after: args.after ?? 0, limit: args.limit ?? 100 });
    case "aoc_acknowledge_event":
      return store.acknowledgeEvent({ event_id: requiredString(args,"event_id"), agent_id: agentId, repository_id: repositoryId });
    case "aoc_recover_expired_leases":
      return { recovered: store.recoverExpiredLeases({ repository_id: repositoryId }) };
    default:
      throw new Error("Unknown tool: " + name);
  }
}

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}
function success(id, result) {
  send({ jsonrpc: "2.0", id, result });
}
function failure(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

await store.open();
store.registerAgent({
  agent_id: agentId, harness, adapter_version: "0.1.0",
  session_id: sessionId, capabilities
});
process.stderr.write("AOC local MCP connected for " + agentId + " (" + harness + ").\n");

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on("line", async line => {
  if (line.length > 1_000_000) return;
  let request;
  try { request = JSON.parse(line); }
  catch { return; }
  if (!request || request.jsonrpc !== "2.0" || typeof request.method !== "string") return;
  const hasId = Object.hasOwn(request, "id");
  if (request.method === "notifications/initialized" || request.method === "notifications/cancelled") return;
  if (request.method === "initialize") {
    success(request.id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "devkit-aoc-local", version: "0.1.0" }
    });
    return;
  }
  if (request.method === "ping") { if (hasId) success(request.id, {}); return; }
  if (request.method === "tools/list") { success(request.id, { tools }); return; }
  if (request.method === "tools/call") {
    try {
      const result = await callTool(request.params?.name, request.params?.arguments ?? {});
      success(request.id, { content: [{ type: "text", text: JSON.stringify(result) }], isError: false });
    } catch (error) {
      success(request.id, { content: [{ type: "text", text: String(error?.message ?? error) }], isError: true });
    }
    return;
  }
  if (hasId) failure(request.id, -32601, "Method not found");
});

input.on("close", () => {
  store.close();
  process.exit(0);
});
