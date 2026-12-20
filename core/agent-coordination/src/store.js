/**
 * @deprecated Experimental local SQLite AOC store. Do not add new integrations.
 * Retained for existing pilot compatibility and migration tests until Milestone 1
 * proves an authoritative replacement with equivalent lease/fencing/recovery gates.
 * See core/agent-coordination/DEPRECATED.md. No existing data is automatically removed.
 */
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const RISK = Object.freeze({ low: 0, medium: 1, high: 2, critical: 3 });
const DDL = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS agents (
  agent_id TEXT PRIMARY KEY,
  harness TEXT NOT NULL,
  adapter_version TEXT NOT NULL,
  session_id TEXT NOT NULL UNIQUE,
  capabilities_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('available','busy','paused','disconnected','quarantined')),
  registered_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  task_id TEXT PRIMARY KEY,
  repository_id TEXT NOT NULL,
  title TEXT NOT NULL,
  objective TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('ready','claimed','running','submitted','completed','blocked','failed','cancelled','quarantined')),
  priority INTEGER NOT NULL CHECK(priority BETWEEN 0 AND 100),
  risk TEXT NOT NULL CHECK(risk IN ('low','medium','high','critical')),
  dependencies_json TEXT NOT NULL,
  required_capabilities_json TEXT NOT NULL,
  allowed_paths_json TEXT NOT NULL,
  denied_paths_json TEXT NOT NULL,
  acceptance_criteria_json TEXT NOT NULL,
  checkpoint_json TEXT,
  artifact_digest TEXT,
  verification_id TEXT,
  integration_commit TEXT,
  assigned_agent_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_tasks_ready ON tasks(status, priority DESC, created_at);
CREATE INDEX IF NOT EXISTS idx_tasks_repository ON tasks(repository_id, status);
CREATE TABLE IF NOT EXISTS task_fences (
  task_id TEXT PRIMARY KEY REFERENCES tasks(task_id),
  last_token INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS leases (
  lease_id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  agent_id TEXT NOT NULL REFERENCES agents(agent_id),
  fencing_token INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','released','expired')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(task_id, fencing_token)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_lease_per_task
  ON leases(task_id) WHERE status = 'active';
CREATE TABLE IF NOT EXISTS reservations (
  reservation_id TEXT PRIMARY KEY,
  repository_id TEXT NOT NULL,
  task_id TEXT NOT NULL REFERENCES tasks(task_id),
  agent_id TEXT NOT NULL REFERENCES agents(agent_id),
  lease_id TEXT NOT NULL REFERENCES leases(lease_id),
  paths_json TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('exclusive','shared_read')),
  fencing_token INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_reservations_repo_active ON reservations(repository_id, active);
CREATE TABLE IF NOT EXISTS events (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  source TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS event_acks (
  event_id TEXT NOT NULL REFERENCES events(event_id),
  agent_id TEXT NOT NULL REFERENCES agents(agent_id),
  acknowledged_at TEXT NOT NULL,
  PRIMARY KEY(event_id, agent_id)
);
`;

function parseJson(value, fallback = []) {
  try { return JSON.parse(value); } catch { return fallback; }
}
function normalizePath(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Reservation paths must be non-empty strings");
  const normalized = value.trim().replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/+$/, "");
  if (!normalized || normalized.startsWith("/") || /^[A-Za-z]:/.test(normalized) ||
      normalized.split("/").some(part => part === ".." || part === "." || part === "")) {
    throw new Error("Reservation path must be a normalized repository-relative path");
  }
  return normalized;
}
function normalizeScopePattern(value) {
  const normalized = normalizePath(value);
  if ((normalized.includes("*") || normalized.includes("?")) && normalized !== "**" && !normalized.endsWith("/**")) {
    throw new Error("Only ** and directory/** scope patterns are supported");
  }
  return normalized;
}
function overlaps(a, b) {
  if (a.includes("*") || a.includes("?") || b.includes("*") || b.includes("?")) return true;
  return a === b || a.startsWith(b + "/") || b.startsWith(a + "/");
}
function pathsConflict(left, right, leftMode, rightMode) {
  if (leftMode === "shared_read" && rightMode === "shared_read") return false;
  return left.some(a => right.some(b => overlaps(a, b)));
}
function pathMatchesScope(filePath, pattern) {
  if (pattern === "**") return true;
  if (pattern.includes("*") || pattern.includes("?")) {
    if (pattern.endsWith("/**")) {
      const prefix = pattern.slice(0, -3).replace(/\/$/, "");
      return filePath === prefix || filePath.startsWith(prefix + "/");
    }
    return false;
  }
  return filePath === pattern || filePath.startsWith(pattern + "/");
}
function asTask(row) {
  if (!row) return null;
  return {
    task_id: row.task_id, repository_id: row.repository_id, title: row.title,
    objective: row.objective, status: row.status, priority: row.priority, risk: row.risk,
    dependencies: parseJson(row.dependencies_json), required_capabilities: parseJson(row.required_capabilities_json),
    allowed_paths: parseJson(row.allowed_paths_json), denied_paths: parseJson(row.denied_paths_json),
    acceptance_criteria: parseJson(row.acceptance_criteria_json),
    checkpoint: row.checkpoint_json ? parseJson(row.checkpoint_json, null) : null,
    artifact_digest: row.artifact_digest ?? null,
    verification_id: row.verification_id ?? null,
    integration_commit: row.integration_commit ?? null,
    assigned_agent_id: row.assigned_agent_id, created_at: row.created_at,
    updated_at: row.updated_at, version: row.version
  };
}

export class CoordinationStore {
  constructor({ dbPath = "data/agent-coordination.sqlite", leaseMs = 60_000, clock = () => new Date() } = {}) {
    if (!Number.isSafeInteger(leaseMs) || leaseMs < 5_000 || leaseMs > 15 * 60_000) {
      throw new Error("leaseMs must be between 5000 and 900000");
    }
    if (typeof clock !== "function") throw new Error("clock must be a function");
    this.dbPath = dbPath;
    this.leaseMs = leaseMs;
    this.clock = clock;
    this.db = null;
  }

  now() {
    const date = this.clock();
    const parsed = date instanceof Date ? date : new Date(date);
    if (!Number.isFinite(parsed.getTime())) throw new Error("Clock returned an invalid timestamp");
    return parsed;
  }

  async open() {
    if (this.db) return this;
    if (this.dbPath !== ":memory:") await mkdir(path.dirname(path.resolve(this.dbPath)), { recursive: true });
    this.db = new DatabaseSync(this.dbPath);
    try {
      this.db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
      this.db.exec(DDL);
      return this;
    } catch (error) {
      this.db.close();
      this.db = null;
      throw error;
    }
  }

  close() {
    this.db?.close();
    this.db = null;
  }

  assertOpen() {
    if (!this.db) throw new Error("CoordinationStore is not open");
  }

  transaction(callback) {
    this.assertOpen();
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = callback();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  appendEvent(type, aggregateId, payload, source = "aoc.local") {
    const eventId = randomUUID();
    const createdAt = this.now().toISOString();
    this.db.prepare(`INSERT INTO events(event_id,type,source,aggregate_id,payload_json,created_at)
      VALUES(?,?,?,?,?,?)`).run(eventId, type, source, aggregateId, JSON.stringify(payload), createdAt);
    return { event_id: eventId, type, source, aggregate_id: aggregateId, data: payload, created_at: createdAt };
  }

  registerAgent({ agent_id, harness, adapter_version, session_id, capabilities = [] }) {
    this.assertOpen();
    for (const [key, value] of Object.entries({ agent_id, harness, adapter_version, session_id })) {
      if (typeof value !== "string" || !value.trim()) throw new Error(key + " is required");
    }
    if (!Array.isArray(capabilities) || capabilities.some(x => typeof x !== "string" || !x.trim())) {
      throw new Error("capabilities must be an array of non-empty strings");
    }
    return this.transaction(() => {
      const now = this.now().toISOString();
      const existing = this.db.prepare("SELECT session_id FROM agents WHERE agent_id=?").get(agent_id);
      const activeLease = this.db.prepare("SELECT 1 FROM leases WHERE agent_id=? AND status='active' AND expires_at>?").get(agent_id, now);
      if (activeLease && existing && existing.session_id !== session_id) {
        throw new Error("AGENT_SESSION_HAS_ACTIVE_LEASE");
      }
      const status = activeLease ? "busy" : "available";
      this.db.prepare(`INSERT INTO agents(agent_id,harness,adapter_version,session_id,capabilities_json,status,registered_at,last_seen_at)
        VALUES(?,?,?,?,?,?,?,?)
        ON CONFLICT(agent_id) DO UPDATE SET harness=excluded.harness, adapter_version=excluded.adapter_version,
        session_id=excluded.session_id, capabilities_json=excluded.capabilities_json, status=excluded.status, last_seen_at=excluded.last_seen_at`)
        .run(agent_id, harness, adapter_version, session_id, JSON.stringify([...new Set(capabilities)]), status, now, now);
      this.appendEvent("aoc.agent.registered", agent_id, { agent_id, harness, adapter_version, session_id });
      return this.db.prepare("SELECT * FROM agents WHERE agent_id=?").get(agent_id);
    });
  }

  createTask({ task_id, repository_id, title, objective, priority = 50, risk = "low",
    dependencies = [], required_capabilities = [], allowed_paths = [], denied_paths = [], acceptance_criteria = [] }) {
    this.assertOpen();
    for (const [key, value] of Object.entries({ task_id, repository_id, title, objective })) {
      if (typeof value !== "string" || !value.trim()) throw new Error(key + " is required");
    }
    if (!Number.isInteger(priority) || priority < 0 || priority > 100) throw new Error("priority must be 0..100");
    if (!Object.hasOwn(RISK, risk)) throw new Error("Unknown risk level");
    for (const [key, value] of Object.entries({ dependencies, required_capabilities, allowed_paths, denied_paths, acceptance_criteria })) {
      if (!Array.isArray(value) || value.some(x => typeof x !== "string" || !x.trim())) throw new Error(key + " must be an array of non-empty strings");
    }
    if (!allowed_paths.length) throw new Error("At least one allowed path pattern is required");
    if (!acceptance_criteria.length) throw new Error("At least one acceptance criterion is required");
    allowed_paths = [...new Set(allowed_paths.map(normalizeScopePattern))];
    denied_paths = [...new Set(denied_paths.map(normalizeScopePattern))];
    if (dependencies.includes(task_id) || new Set(dependencies).size !== dependencies.length) throw new Error("Invalid task dependencies");
    return this.transaction(() => {
      for (const dependency of dependencies) {
        const dependencyTask = this.db.prepare("SELECT repository_id FROM tasks WHERE task_id=?").get(dependency);
        if (!dependencyTask) throw new Error("Unknown task dependency: " + dependency);
        if (dependencyTask.repository_id !== repository_id) throw new Error("CROSS_REPOSITORY_DEPENDENCY");
      }
      const now = this.now().toISOString();
      this.db.prepare(`INSERT INTO tasks(task_id,repository_id,title,objective,status,priority,risk,dependencies_json,
        required_capabilities_json,allowed_paths_json,denied_paths_json,acceptance_criteria_json,created_at,updated_at)
        VALUES(?,?,?,?, 'ready',?,?,?,?,?,?,?,?,?)`)
        .run(task_id, repository_id, title, objective, priority, risk, JSON.stringify(dependencies),
          JSON.stringify([...new Set(required_capabilities)]), JSON.stringify(allowed_paths),
          JSON.stringify(denied_paths), JSON.stringify(acceptance_criteria), now, now);
      this.db.prepare("INSERT INTO task_fences(task_id,last_token) VALUES(?,0)").run(task_id);
      this.appendEvent("aoc.task.created", task_id, { task_id, repository_id, priority, risk, dependencies });
      return asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id));
    });
  }

  claimTask({ agent_id, repository_id, max_risk = "critical" }) {
    this.assertOpen();
    if (!Object.hasOwn(RISK, max_risk)) throw new Error("Unknown max_risk");
    this.recoverExpiredLeases({ repository_id });
    return this.transaction(() => {
      const now = this.now();
      const nowIso = now.toISOString();
      const agent = this.db.prepare("SELECT * FROM agents WHERE agent_id=?").get(agent_id);
      if (!agent || agent.status !== "available") return null;
      const active = this.db.prepare("SELECT 1 FROM leases WHERE agent_id=? AND status='active' AND expires_at>?").get(agent_id, nowIso);
      if (active) return null;
      const capabilities = new Set(parseJson(agent.capabilities_json));
      const candidates = this.db.prepare(`SELECT t.* FROM tasks t
        WHERE t.repository_id=? AND t.status='ready'
        AND NOT EXISTS (SELECT 1 FROM leases l WHERE l.task_id=t.task_id AND l.status='active' AND l.expires_at>?)
        ORDER BY t.priority DESC, t.created_at ASC`).all(repository_id, nowIso);
      const task = candidates.find(candidate => {
        if (RISK[candidate.risk] > RISK[max_risk]) return false;
        if (!parseJson(candidate.dependencies_json).every(id =>
          this.db.prepare("SELECT status FROM tasks WHERE task_id=?").get(id)?.status === "completed")) return false;
        return parseJson(candidate.required_capabilities_json).every(capability => capabilities.has(capability));
      });
      if (!task) return null;
      const leaseId = randomUUID();
      const token = this.db.prepare("SELECT last_token FROM task_fences WHERE task_id=?").get(task.task_id).last_token + 1;
      const expires = new Date(now.getTime() + this.leaseMs).toISOString();
      this.db.prepare("UPDATE task_fences SET last_token=? WHERE task_id=?").run(token, task.task_id);
      this.db.prepare("INSERT INTO leases(lease_id,task_id,agent_id,fencing_token,status,expires_at,created_at) VALUES(?,?,?,?,'active',?,?)")
        .run(leaseId, task.task_id, agent_id, token, expires, nowIso);
      this.db.prepare("UPDATE tasks SET status='claimed',assigned_agent_id=?,updated_at=?,version=version+1 WHERE task_id=?")
        .run(agent_id, nowIso, task.task_id);
      this.db.prepare("UPDATE agents SET status='busy',last_seen_at=? WHERE agent_id=?").run(nowIso, agent_id);
      this.appendEvent("aoc.task.claimed", task.task_id, { task_id: task.task_id, agent_id, lease_id: leaseId, fencing_token: token, expires_at: expires });
      return { task: asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task.task_id)),
        lease_id: leaseId, fencing_token: token, expires_at: expires };
    });
  }

  assertLease({ task_id, agent_id, lease_id, fencing_token }) {
    const lease = this.db.prepare("SELECT * FROM leases WHERE lease_id=? AND task_id=? AND agent_id=?").get(lease_id, task_id, agent_id);
    if (!lease || lease.status !== "active" || lease.expires_at <= this.now().toISOString() ||
        lease.fencing_token !== fencing_token) throw new Error("LEASE_INVALID_OR_STALE");
    return lease;
  }

  heartbeat({ task_id, agent_id, lease_id, fencing_token }) {
    this.assertOpen();
    return this.transaction(() => {
      const lease = this.assertLease({ task_id, agent_id, lease_id, fencing_token });
      const expires = new Date(this.now().getTime() + this.leaseMs).toISOString();
      this.db.prepare("UPDATE leases SET expires_at=? WHERE lease_id=?").run(expires, lease_id);
      this.db.prepare("UPDATE agents SET last_seen_at=? WHERE agent_id=?").run(this.now().toISOString(), agent_id);
      this.db.prepare("UPDATE reservations SET expires_at=? WHERE lease_id=? AND active=1").run(expires, lease_id);
      return { lease_id, fencing_token, expires_at: expires };
    });
  }

  startTask({ task_id, agent_id, lease_id, fencing_token }) {
    this.assertOpen();
    return this.transaction(() => {
      this.assertLease({ task_id, agent_id, lease_id, fencing_token });
      const task = this.db.prepare("SELECT status FROM tasks WHERE task_id=?").get(task_id);
      if (!task || task.status !== "claimed") throw new Error("TASK_NOT_CLAIMED");
      const now = this.now().toISOString();
      this.db.prepare("UPDATE tasks SET status='running',updated_at=?,version=version+1 WHERE task_id=?").run(now, task_id);
      this.appendEvent("aoc.task.started", task_id, { task_id, agent_id, lease_id });
      return asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id));
    });
  }

  reservePaths({ task_id, repository_id, agent_id, lease_id, fencing_token, paths, mode = "exclusive" }) {
    this.assertOpen();
    if (!Array.isArray(paths) || paths.length === 0) throw new Error("At least one path is required");
    if (!["exclusive", "shared_read"].includes(mode)) throw new Error("Unknown reservation mode");
    const normalized = [...new Set(paths.map(normalizePath))];
    return this.transaction(() => {
      const lease = this.assertLease({ task_id, agent_id, lease_id, fencing_token });
      if (lease.task_id !== task_id) throw new Error("LEASE_TASK_MISMATCH");
      const task = this.db.prepare("SELECT repository_id,allowed_paths_json,denied_paths_json FROM tasks WHERE task_id=?").get(task_id);
      if (!task || task.repository_id !== repository_id) throw new Error("TASK_REPOSITORY_MISMATCH");
      const allowed = parseJson(task.allowed_paths_json);
      const denied = parseJson(task.denied_paths_json);
      if (!allowed.length || normalized.some(filePath =>
        !allowed.some(pattern => pathMatchesScope(filePath, pattern)) ||
        denied.some(pattern => pathMatchesScope(filePath, pattern)))) {
        throw new Error("PATH_OUTSIDE_TASK_SCOPE");
      }
      const active = this.db.prepare("SELECT * FROM reservations WHERE repository_id=? AND active=1 AND expires_at>?")
        .all(repository_id, this.now().toISOString());
      for (const existing of active) {
        if (existing.task_id === task_id) continue;
        if (pathsConflict(normalized, parseJson(existing.paths_json), mode, existing.mode)) {
          throw new Error("RESERVATION_CONFLICT");
        }
      }
      const reservationId = randomUUID();
      this.db.prepare(`INSERT INTO reservations(reservation_id,repository_id,task_id,agent_id,lease_id,paths_json,mode,fencing_token,expires_at,active)
        VALUES(?,?,?,?,?,?,?,?,?,1)`).run(reservationId, repository_id, task_id, agent_id, lease_id,
          JSON.stringify(normalized), mode, fencing_token, lease.expires_at);
      this.appendEvent("aoc.reservation.created", task_id, { reservation_id: reservationId, repository_id, task_id, agent_id, paths: normalized, mode });
      return { reservation_id: reservationId, paths: normalized, mode, expires_at: lease.expires_at };
    });
  }

  checkpoint({ task_id, agent_id, lease_id, fencing_token, checkpoint }) {
    this.assertOpen();
    if (!checkpoint || typeof checkpoint !== "object" || Array.isArray(checkpoint)) throw new Error("checkpoint must be an object");
    return this.transaction(() => {
      this.assertLease({ task_id, agent_id, lease_id, fencing_token });
      const now = this.now().toISOString();
      this.db.prepare("UPDATE tasks SET checkpoint_json=?,updated_at=?,version=version+1 WHERE task_id=?")
        .run(JSON.stringify(checkpoint), now, task_id);
      this.appendEvent("aoc.task.checkpointed", task_id, { task_id, agent_id, lease_id });
      return asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id));
    });
  }

  submitTask({ task_id, agent_id, lease_id, fencing_token, artifact_digest, summary = "" }) {
    this.assertOpen();
    if (typeof artifact_digest !== "string" || !/^[a-f0-9]{64}$/i.test(artifact_digest)) {
      throw new Error("A SHA-256 artifact_digest is required");
    }
    return this.transaction(() => {
      this.assertLease({ task_id, agent_id, lease_id, fencing_token });
      const task = this.db.prepare("SELECT status FROM tasks WHERE task_id=?").get(task_id);
      if (!task || !["claimed", "running"].includes(task.status)) throw new Error("TASK_NOT_SUBMITTABLE");
      const now = this.now().toISOString();
      this.db.prepare("UPDATE tasks SET status='submitted',artifact_digest=?,updated_at=?,version=version+1 WHERE task_id=?").run(artifact_digest.toLowerCase(), now, task_id);
      this.db.prepare("UPDATE leases SET status='released' WHERE lease_id=?").run(lease_id);
      this.db.prepare("UPDATE reservations SET active=0 WHERE lease_id=?").run(lease_id);
      this.db.prepare("UPDATE agents SET status='available',last_seen_at=? WHERE agent_id=?").run(now, agent_id);
      this.appendEvent("aoc.task.submitted", task_id, { task_id, agent_id, artifact_digest, summary });
      return asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id));
    });
  }

  completeTask({ task_id, verification_id, integration_commit }) {
    this.assertOpen();
    if (typeof verification_id !== "string" || !verification_id.trim() ||
        typeof integration_commit !== "string" || !/^[a-f0-9]{7,40}$/i.test(integration_commit)) {
      throw new Error("A verification ID and valid Git commit SHA are required");
    }
    return this.transaction(() => {
      const task = this.db.prepare("SELECT status,artifact_digest FROM tasks WHERE task_id=?").get(task_id);
      if (!task || task.status !== "submitted" || !task.artifact_digest) throw new Error("TASK_NOT_SUBMITTED_WITH_ARTIFACT");
      const now = this.now().toISOString();
      this.db.prepare("UPDATE tasks SET status='completed',verification_id=?,integration_commit=?,updated_at=?,version=version+1 WHERE task_id=?")
        .run(verification_id, integration_commit, now, task_id);
      this.appendEvent("aoc.task.completed", task_id, { task_id, verification_id, integration_commit });
      return asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id));
    });
  }

  releaseTask({ task_id, agent_id, lease_id, fencing_token, reason = "released" }) {
    this.assertOpen();
    return this.transaction(() => {
      this.assertLease({ task_id, agent_id, lease_id, fencing_token });
      const now = this.now().toISOString();
      this.db.prepare("UPDATE tasks SET status='ready',assigned_agent_id=NULL,updated_at=?,version=version+1 WHERE task_id=?").run(now, task_id);
      this.db.prepare("UPDATE leases SET status='released' WHERE lease_id=?").run(lease_id);
      this.db.prepare("UPDATE reservations SET active=0 WHERE lease_id=?").run(lease_id);
      this.db.prepare("UPDATE agents SET status='available',last_seen_at=? WHERE agent_id=?").run(now, agent_id);
      this.appendEvent("aoc.task.released", task_id, { task_id, agent_id, reason });
      return asTask(this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id));
    });
  }

  recoverExpiredLeases({ repository_id = null } = {}) {
    this.assertOpen();
    return this.transaction(() => {
      const now = this.now().toISOString();
      const expired = repository_id
        ? this.db.prepare("SELECT l.* FROM leases l JOIN tasks t ON t.task_id=l.task_id WHERE l.status='active' AND l.expires_at<=? AND t.repository_id=?").all(now, repository_id)
        : this.db.prepare("SELECT * FROM leases WHERE status='active' AND expires_at<=?").all(now);
      for (const lease of expired) {
        this.db.prepare("UPDATE leases SET status='expired' WHERE lease_id=?").run(lease.lease_id);
        this.db.prepare("UPDATE reservations SET active=0 WHERE lease_id=?").run(lease.lease_id);
        this.db.prepare("UPDATE tasks SET status='ready',assigned_agent_id=NULL,updated_at=?,version=version+1 WHERE task_id=? AND status IN ('claimed','running')")
          .run(now, lease.task_id);
        this.db.prepare("UPDATE agents SET status='available' WHERE agent_id=? AND NOT EXISTS (SELECT 1 FROM leases WHERE agent_id=? AND status='active' AND expires_at>?)")
          .run(lease.agent_id, lease.agent_id, now);
        this.appendEvent("aoc.lease.expired", lease.task_id, { task_id: lease.task_id, agent_id: lease.agent_id, lease_id: lease.lease_id, fencing_token: lease.fencing_token });
      }
      return expired.length;
    });
  }

  listEvents({ repository_id = null, after = 0, limit = 100 } = {}) {
    this.assertOpen();
    if (!Number.isSafeInteger(after) || after < 0 || !Number.isSafeInteger(limit) || limit < 1 || limit > 500) {
      throw new Error("Invalid event cursor or limit");
    }
    const rows = repository_id
      ? this.db.prepare("SELECT e.* FROM events e JOIN tasks t ON t.task_id=e.aggregate_id WHERE t.repository_id=? AND e.sequence>? ORDER BY e.sequence LIMIT ?").all(repository_id, after, limit)
      : this.db.prepare("SELECT * FROM events WHERE sequence>? ORDER BY sequence LIMIT ?").all(after, limit);
    return rows.map(row => ({ sequence: row.sequence, event_id: row.event_id, type: row.type, source: row.source,
      aggregate_id: row.aggregate_id, data: parseJson(row.payload_json, {}), created_at: row.created_at }));
  }

  acknowledgeEvent({ event_id, agent_id, repository_id = null }) {
    this.assertOpen();
    return this.transaction(() => {
      const event = repository_id
        ? this.db.prepare("SELECT e.event_id FROM events e JOIN tasks t ON t.task_id=e.aggregate_id WHERE e.event_id=? AND t.repository_id=?").get(event_id, repository_id)
        : this.db.prepare("SELECT event_id FROM events WHERE event_id=?").get(event_id);
      if (!event) throw new Error("EVENT_NOT_FOUND");
      if (!this.db.prepare("SELECT 1 FROM agents WHERE agent_id=?").get(agent_id)) throw new Error("AGENT_NOT_FOUND");
      const result = this.db.prepare("INSERT OR IGNORE INTO event_acks(event_id,agent_id,acknowledged_at) VALUES(?,?,?)")
        .run(event_id, agent_id, this.now().toISOString());
      return { acknowledged: true, duplicate: result.changes === 0 };
    });
  }

  listTasks({ repository_id, status = null, limit = 50 } = {}) {
    this.assertOpen();
    if (!repository_id || typeof repository_id !== "string") throw new Error("repository_id is required");
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw new Error("limit must be 1..200");
    if (status && !["ready","claimed","running","submitted","completed","blocked","failed","cancelled","quarantined"].includes(status)) {
      throw new Error("Unknown task status");
    }
    const rows = status
      ? this.db.prepare("SELECT * FROM tasks WHERE repository_id=? AND status=? ORDER BY priority DESC,created_at LIMIT ?").all(repository_id,status,limit)
      : this.db.prepare("SELECT * FROM tasks WHERE repository_id=? ORDER BY priority DESC,created_at LIMIT ?").all(repository_id,limit);
    return rows.map(asTask);
  }

  getActiveLease(agent_id, repository_id = null) {
    this.assertOpen();
    const now = this.now().toISOString();
    const lease = repository_id
      ? this.db.prepare("SELECT l.* FROM leases l JOIN tasks t ON t.task_id=l.task_id WHERE l.agent_id=? AND t.repository_id=? AND l.status='active' AND l.expires_at>? ORDER BY l.created_at DESC LIMIT 1").get(agent_id, repository_id, now)
      : this.db.prepare("SELECT * FROM leases WHERE agent_id=? AND status='active' AND expires_at>? ORDER BY created_at DESC LIMIT 1").get(agent_id, now);
    return lease ? { lease_id: lease.lease_id, task_id: lease.task_id, agent_id: lease.agent_id,
      fencing_token: lease.fencing_token, expires_at: lease.expires_at } : null;
  }

  getTask(task_id, repository_id = null) {
    this.assertOpen();
    const row = repository_id
      ? this.db.prepare("SELECT * FROM tasks WHERE task_id=? AND repository_id=?").get(task_id, repository_id)
      : this.db.prepare("SELECT * FROM tasks WHERE task_id=?").get(task_id);
    return asTask(row);
  }
}
