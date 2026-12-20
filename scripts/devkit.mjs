#!/usr/bin/env node
/**
 * Unified zero-dependency CLI for Agent-Universal-Devkit.
 *
 * Commands:
 *   doctor                         Inspect Node version, core engines, workflows, and schemas
 *   synapse-validate <packet.json> Validate a synapse.context_packet.v1 packet (fail-closed)
 *   synapse-render <packet.json> [--budget N]
 *                                  Render prompt-injection-fenced evidence for an agent
 */

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderFencedEvidence,
  validateContextPacket,
} from "../core/synapse-context/src/index.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function listEntries(relDir) {
  try {
    return (await readdir(path.join(ROOT, relDir))).sort();
  } catch {
    return [];
  }
}

async function cmdDoctor() {
  const coreEngines = await listEntries("core");
  const workflows = (await listEntries(".github/workflows")).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));
  const schemas = await listEntries("schemas");
  const report = {
    node: process.version,
    root: ROOT,
    core_engine_count: coreEngines.length,
    core_engines: coreEngines,
    workflow_count: workflows.length,
    workflows,
    has_synapse_contract: schemas.includes("synapse-context-packet.schema.json"),
    has_synapse_consumer: coreEngines.includes("synapse-context"),
  };
  console.log(JSON.stringify(report, null, 2));
  return report.has_synapse_contract && report.has_synapse_consumer ? 0 : 1;
}

async function readJsonFile(filePath) {
  const raw = await readFile(path.resolve(filePath), "utf8");
  return JSON.parse(raw);
}

async function main(argv) {
  const [cmd, target, ...rest] = argv;
  if (!cmd || cmd === "--help" || cmd === "-h") {
    console.log(
      "Usage:\n  node scripts/devkit.mjs doctor\n  node scripts/devkit.mjs synapse-validate <packet.json>\n  node scripts/devkit.mjs synapse-render <packet.json> [--budget N]",
    );
    return cmd ? 0 : 2;
  }
  if (cmd === "doctor") {
    return cmdDoctor();
  }
  if (cmd === "synapse-validate") {
    if (!target) {
      console.error("devkit: missing <packet.json>");
      return 2;
    }
    const packet = await readJsonFile(target);
    const verdict = validateContextPacket(packet);
    console.log(JSON.stringify(verdict, null, 2));
    return verdict.ok ? 0 : 1;
  }
  if (cmd === "synapse-render") {
    if (!target) {
      console.error("devkit: missing <packet.json>");
      return 2;
    }
    let maxTokens;
    const budgetIdx = rest.indexOf("--budget");
    if (budgetIdx !== -1 && rest[budgetIdx + 1]) {
      maxTokens = Number.parseInt(rest[budgetIdx + 1], 10);
    }
    const packet = await readJsonFile(target);
    process.stdout.write(renderFencedEvidence(packet, { maxTokens }));
    return 0;
  }
  console.error(`devkit: unknown command: ${cmd}`);
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }).catch((err) => {
    console.error(`devkit: ${err.message}`);
    process.exitCode = 1;
  });
}

export { main };
