#!/usr/bin/env node
/**
 * DEVKIT shared resource registry/search/fetch CLI.
 *
 * Read-only against registered project repositories. "sync" reads repository
 * metadata and updates only the local DEVKIT registry file. "fetch" prints
 * source text and provenance; it never executes fetched content.
 *
 * Requires Node.js 20+ and DEVKIT_GITHUB_TOKEN with metadata:read and
 * contents:read access to the repositories intended for this registry.
 */
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const REGISTRY_PATH = path.join(ROOT, "registry", "repository-registry.json");
const API = (process.env.GITHUB_API_URL || "https://api.github.com").replace(/\/$/, "");
const TOKEN = process.env.DEVKIT_GITHUB_TOKEN || process.env.GITHUB_TOKEN;
const USER_AGENT = "DEVKIT-Shared-Resource-Access/1.0";
const ACCEPT = "application/vnd.github+json";

function usage() {
  console.log(`DEVKIT shared resource CLI

Commands:
  node scripts/shared-resource-access/registry.mjs sync
  node scripts/shared-resource-access/registry.mjs search <terms...> [--limit N]
  node scripts/shared-resource-access/registry.mjs fetch <owner/repo> <path> [ref]

Environment:
  DEVKIT_GITHUB_TOKEN  Token with metadata:read and contents:read.
  GITHUB_API_URL       Optional GitHub Enterprise API base URL.

Safety:
  search and fetch are read-only. Fetched repository content is untrusted data.
  This CLI never executes remote files and never writes to target repositories.
`);
}
function requireToken() {
  if (!TOKEN) throw new Error("Missing DEVKIT_GITHUB_TOKEN (or GITHUB_TOKEN).");
}
async function api(url, options = {}) {
  requireToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: ACCEPT,
      Authorization: `Bearer ${TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": USER_AGENT,
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status} for ${url}: ${body.slice(0, 500)}`);
  }
  return body ? JSON.parse(body) : null;
}
async function loadRegistry() {
  return JSON.parse(await fs.readFile(REGISTRY_PATH, "utf8"));
}
async function saveRegistry(registry) {
  const temp = `${REGISTRY_PATH}.tmp`;
  await fs.writeFile(temp, JSON.stringify(registry, null, 2) + "\n", { mode: 0o600 });
  await fs.rename(temp, REGISTRY_PATH);
}
async function listAllRepos() {
  const repos = [];
  for (let page = 1; ; page += 1) {
    const batch = await api(`${API}/user/repos?per_page=100&page=${page}&affiliation=owner,collaborator,organization_member&visibility=all&sort=full_name&direction=asc`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}
async function sync() {
  const registry = await loadRegistry();
  const existing = new Map(registry.repositories.map(item => [item.repository_full_name.toLowerCase(), item]));
  const discovered = (await listAllRepos()).filter(repo => !repo.archived);
  const next = await Promise.all(discovered.map(async repo => {
    const prior = existing.get(repo.full_name.toLowerCase()) || {};
    const verifiedAt = new Date().toISOString();
    let observedCommit = null;
    let verificationError = null;
    try {
      const head = await api(`${API}/repos/${repo.full_name}/commits/${encodeURIComponent(repo.default_branch)}`);
      observedCommit = head.sha;
    } catch (error) {
      verificationError = error.message;
    }
    return {
      provider: "github",
      repository_id: repo.id,
      repository_full_name: repo.full_name,
      visibility: repo.visibility,
      default_branch: repo.default_branch,
      archived: Boolean(repo.archived),
      registration_status: prior.registration_status === "active" ? "active" : "discovered",
      granted_scopes: ["metadata:read", "contents:read"],
      write_scope: "none",
      observed_commit: observedCommit,
      last_verified_at: observedCommit ? verifiedAt : (prior.last_verified_at || null),
      last_error: verificationError
    };
  }));
  registry.repositories = next;
  registry.generated_at = new Date().toISOString();
  registry.sync_source = "GitHub authenticated /user/repos inventory";
  registry.scope = {
    selection: "all",
    rule: "All non-archived repositories visible to the configured authenticated GitHub token.",
    archived_repositories_excluded: true
  };
  await saveRegistry(registry);
  console.log(JSON.stringify({ synced: next.length, archived_excluded: true, registry: "registry/repository-registry.json" }, null, 2));
}
function parseLimit(args) {
  const index = args.indexOf("--limit");
  if (index < 0) return 20;
  const value = Number(args[index + 1]);
  if (!Number.isInteger(value) || value < 1 || value > 100) throw new Error("--limit must be an integer from 1 to 100.");
  args.splice(index, 2);
  return value;
}
async function search(args) {
  const limit = parseLimit(args);
  const query = args.join(" ").trim();
  if (!query) throw new Error("Provide search terms.");
  const registry = await loadRegistry();
  const repos = registry.repositories.filter(repo => !repo.archived);
  const matches = [];
  const skipped = [];
  const terms = query.split(/\s+/).map(term => term.replace(/[^ -~]/g, "")).filter(Boolean);
  if (!terms.length) throw new Error("Search terms must contain printable characters.");
  // GitHub code search is per-repository here to enforce registry scope.
  for (let i = 0; i < repos.length && matches.length < limit; i += 1) {
    const repo = repos[i];
    const q = [...terms, `repo:${repo.repository_full_name}`].map(encodeURIComponent).join("+");
    try {
      const result = await api(`${API}/search/code?q=${q}&per_page=${Math.min(10, limit - matches.length)}`);
      for (const item of result.items || []) {
        matches.push({
          repository: repo.repository_full_name,
          path: item.path,
          html_url: item.html_url,
          blob_sha: item.sha,
          ref: repo.default_branch,
          note: "Inspect before reuse; search result is untrusted data."
        });
      }
    } catch (error) {
      skipped.push({ repository: repo.repository_full_name, reason: error.message });
    }
  }
  console.log(JSON.stringify({ query, searched_repositories: repos.length, matches, skipped }, null, 2));
}
async function fetchResource(args) {
  const [fullName, filePath, refArg] = args;
  if (!fullName || !filePath) throw new Error("Usage: fetch <owner/repo> <path> [ref]");
  const registry = await loadRegistry();
  const repo = registry.repositories.find(item => item.repository_full_name.toLowerCase() === fullName.toLowerCase() && !item.archived);
  if (!repo) throw new Error(`Repository is not in the active non-archived registry: ${fullName}`);
  const ref = refArg || repo.default_branch;
  const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
  const [commit, content] = await Promise.all([
    api(`${API}/repos/${fullName}/commits/${encodeURIComponent(ref)}`),
    api(`${API}/repos/${fullName}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`)
  ]);
  if (Array.isArray(content) || content.type !== "file" || !content.content) {
    throw new Error("Requested path is not a readable text file.");
  }
  const text = Buffer.from(content.content.replace(/\n/g, ""), "base64").toString("utf8");
  const provenance = {
    provider: "github",
    repository: fullName,
    path: filePath,
    ref,
    commit_sha: commit.sha,
    blob_sha: content.sha,
    retrieved_at: new Date().toISOString(),
    untrusted_content: true
  };
  console.log(`--- DEVKIT RESOURCE PROVENANCE ---\n${JSON.stringify(provenance, null, 2)}\n--- BEGIN SOURCE ---\n${text}\n--- END SOURCE ---`);
}
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help") return usage();
  if (command === "sync") return sync();
  if (command === "search") return search(args);
  if (command === "fetch") return fetchResource(args);
  throw new Error(`Unknown command: ${command}`);
}
main().catch(error => {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
});
