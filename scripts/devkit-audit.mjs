#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SCHEMA_VERSION = 1;
const MIN_NODE_MAJOR = 22;
const IGNORED_DIRS = new Set([".git", "node_modules", ".venv", "venv", "dist", "build", "coverage"]);
const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 };
const ENGINE_MAJOR_RE = /^>=?\s*(\d+)(?:\.(\d+))?/;
const TEST_FILE_RE = /\.test\.(?:mjs|cjs|js)$/;
const TAP_COUNT_RE = /^#\s*(tests|pass|fail|skipped)\s+(\d+)$/;
const SPEC_COUNT_RE = /^[ℹi]\s*(tests|pass|fail|skipped)\s+(\d+)$/;

function compareLex(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function toPosix(relPath) {
  return relPath.split(path.sep).join("/");
}

function isInsideRoot(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

export function parseArgs(argv) {
  const args = { root: process.cwd(), format: "markdown", runTests: false, strict: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") {
      const value = argv[++i];
      if (!value) throw new Error("--root requires a directory path");
      args.root = path.resolve(value);
    } else if (arg === "--format") {
      const value = argv[++i];
      if (!value) throw new Error("--format requires json or markdown");
      args.format = value;
    } else if (arg === "--run-tests") {
      args.runTests = true;
    } else if (arg === "--strict") {
      args.strict = true;
    } else if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else {
      throw new Error("Unknown argument: " + arg);
    }
  }
  if (!["json", "markdown"].includes(args.format)) {
    throw new Error("--format must be json or markdown");
  }
  return args;
}

function addFinding(findings, severity, rule, targetPath, message) {
  findings.push({ severity, rule, path: targetPath, message });
}

function walkFiles(baseDir, rootDir, onFile) {
  if (!fs.existsSync(baseDir)) return;
  const entries = fs.readdirSync(baseDir, { withFileTypes: true }).sort((a, b) => compareLex(a.name, b.name));
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(baseDir, entry.name);
    if (!isInsideRoot(rootDir, full)) continue;
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walkFiles(full, rootDir, onFile);
    } else if (entry.isFile()) {
      onFile(full, toPosix(path.relative(rootDir, full)), entry.name);
    }
  }
}

function validateJsonFile(fullPath, relPath, findings) {
  try {
    const raw = fs.readFileSync(fullPath, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      addFinding(findings, "error", "SCHEMA_JSON_INVALID", relPath, "JSON schema/contract must parse to an object.");
      return { path: relPath, valid: false, error: "Root JSON value is not an object" };
    }
    return { path: relPath, valid: true, error: null };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    addFinding(findings, "error", "SCHEMA_JSON_INVALID", relPath, "Invalid JSON: " + reason);
    return { path: relPath, valid: false, error: reason };
  }
}

export function parseNodeTestSummary(output) {
  const counts = { tests: null, pass: null, fail: null, skipped: null };
  for (const line of String(output ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    const match = trimmed.match(TAP_COUNT_RE) ?? trimmed.match(SPEC_COUNT_RE);
    if (!match) continue;
    counts[match[1]] = Number.parseInt(match[2], 10);
  }
  return counts;
}

function parseNodeEngineMajor(range) {
  if (typeof range !== "string") return null;
  const match = range.trim().match(ENGINE_MAJOR_RE);
  if (!match) return null;
  return { major: Number.parseInt(match[1], 10), minor: match[2] ? Number.parseInt(match[2], 10) : 0 };
}

function runPackageTests(pkgDir) {
  const { NODE_TEST_CONTEXT: _parentTestContext, ...childEnv } = process.env;
  const result = spawnSync(process.execPath, ["--test", "--test-reporter=tap"], {
    cwd: pkgDir,
    env: childEnv,
    encoding: "utf8",
    timeout: 60_000,
    maxBuffer: 4 * 1024 * 1024
  });
  const combined = [result.stdout ?? "", result.stderr ?? ""].join("\n");
  const summary = parseNodeTestSummary(combined);
  const exitCode = result.error ? 1 : (result.status ?? 1);
  return {
    ran: true,
    exitCode,
    passed: exitCode === 0,
    tests: summary.tests,
    pass: summary.pass,
    fail: summary.fail,
    skipped: summary.skipped,
    ...(result.error ? { error: result.error.message } : {})
  };
}

function auditSinglePackage(root, dirName, runTests, findings) {
  const pkgDir = path.join(root, "core", dirName);
  const relDir = "core/" + dirName;
  const pkgJsonPath = path.join(pkgDir, "package.json");
  const readmePath = fs.existsSync(path.join(pkgDir, "README.md"))
    ? path.join(pkgDir, "README.md")
    : (fs.existsSync(path.join(pkgDir, "README")) ? path.join(pkgDir, "README") : null);

  let manifest = null;
  let packageJsonValid = false;
  if (!fs.existsSync(pkgJsonPath)) {
    addFinding(findings, "error", "PACKAGE_JSON_MISSING", relDir + "/package.json", "Missing package.json manifest.");
  } else {
    try {
      const parsed = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        manifest = parsed;
        packageJsonValid = true;
      } else {
        addFinding(findings, "error", "PACKAGE_JSON_INVALID", relDir + "/package.json", "package.json must be a JSON object.");
      }
    } catch (error) {
      addFinding(findings, "error", "PACKAGE_JSON_INVALID", relDir + "/package.json", "Failed to parse package.json: " + (error instanceof Error ? error.message : String(error)));
    }
  }

  const enginesNode = typeof manifest?.engines?.node === "string" ? manifest.engines.node.trim() : null;
  let enginesCompliant = false;
  if (packageJsonValid) {
    if (!enginesNode) {
      addFinding(findings, "warning", "ENGINES_MISSING", relDir + "/package.json", "Missing engines.node constraint (recommended >=22 or >=22.13).");
    } else {
      const parsedEngine = parseNodeEngineMajor(enginesNode);
      if (!parsedEngine) {
        addFinding(findings, "warning", "ENGINES_UNPARSEABLE", relDir + "/package.json", "Could not parse engines.node range: " + enginesNode);
      } else if (parsedEngine.major < MIN_NODE_MAJOR) {
        addFinding(findings, "warning", "ENGINES_NODE_BELOW_BASELINE", relDir + "/package.json", `engines.node (${enginesNode}) is below the >=${MIN_NODE_MAJOR} baseline.`);
      } else {
        enginesCompliant = true;
      }
    }
  }

  const testScript = typeof manifest?.scripts?.test === "string" ? manifest.scripts.test.trim() : null;
  const hasTestScript = Boolean(testScript);
  if (packageJsonValid && !hasTestScript) {
    addFinding(findings, "warning", "TEST_SCRIPT_MISSING", relDir + "/package.json", "Missing scripts.test entry.");
  }

  const hasReadme = readmePath !== null;
  if (!hasReadme) {
    addFinding(findings, "warning", "README_MISSING", relDir + "/README.md", "Package is missing a README.md file.");
  }

  const depNames = manifest?.dependencies && typeof manifest.dependencies === "object" && !Array.isArray(manifest.dependencies)
    ? Object.keys(manifest.dependencies).sort(compareLex)
    : [];
  if (depNames.length > 0) {
    const installed = fs.existsSync(path.join(pkgDir, "node_modules"));
    const note = installed ? "node_modules present" : "node_modules not installed";
    addFinding(findings, "info", "EXTERNAL_DEPENDENCIES", relDir + "/package.json", `Declares external dependencies (${depNames.join(", ")}); ${note}.`);
  }

  let testFileCount = 0;
  const schemas = [];
  walkFiles(pkgDir, root, (full, rel, name) => {
    if (TEST_FILE_RE.test(name)) testFileCount += 1;
    if (name.endsWith(".schema.json") || (name.endsWith(".json") && rel.includes("/schemas/"))) {
      schemas.push(validateJsonFile(full, rel, findings));
    }
  });
  schemas.sort((a, b) => compareLex(a.path, b.path));

  if (testFileCount === 0) {
    addFinding(findings, "warning", "TESTS_MISSING", relDir, "No *.test.(js|mjs|cjs) files found.");
  }

  const testRun = runTests && hasTestScript && testFileCount > 0
    ? runPackageTests(pkgDir)
    : { ran: false, exitCode: null, passed: null, tests: null, pass: null, fail: null, skipped: null };

  if (testRun.ran && !testRun.passed) {
    addFinding(findings, "error", "TEST_SUITE_FAILED", relDir, `node --test exited with code ${testRun.exitCode}.`);
  }

  const invalidSchemas = schemas.filter((s) => !s.valid).length;
  const status = !packageJsonValid || invalidSchemas > 0 || (testRun.ran && !testRun.passed)
    ? "fail"
    : (!hasReadme || !enginesCompliant || !hasTestScript || testFileCount === 0 ? "warn" : "pass");

  return {
    name: dirName,
    path: relDir,
    packageName: typeof manifest?.name === "string" ? manifest.name : null,
    version: typeof manifest?.version === "string" ? manifest.version : null,
    packageJsonValid,
    enginesNode,
    enginesCompliant,
    hasTestScript,
    hasReadme,
    dependencies: depNames,
    testFileCount,
    schemas,
    testRun,
    status
  };
}

function computeHealthScore({ packages, schemas, testSuitesFailed }) {
  const pkgTotal = packages.length;
  if (pkgTotal === 0) return 0;
  const totalChecks = pkgTotal * 4 + schemas.length;
  let passedChecks = 0;
  for (const pkg of packages) {
    if (pkg.packageJsonValid) passedChecks += 1;
    if (pkg.enginesCompliant) passedChecks += 1;
    if (pkg.hasTestScript && pkg.testFileCount > 0) passedChecks += 1;
    if (pkg.hasReadme) passedChecks += 1;
  }
  passedChecks += schemas.filter((s) => s.valid).length;
  const baseScore = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 100;
  return testSuitesFailed > 0 ? Math.max(0, baseScore - testSuitesFailed * 10) : baseScore;
}

export function auditCorePackages({ root = process.cwd(), runTests = false } = {}) {
  const resolvedRoot = path.resolve(root);
  if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
    throw new Error("Root must be an existing directory: " + resolvedRoot);
  }
  const coreDir = path.join(resolvedRoot, "core");
  if (!fs.existsSync(coreDir) || !fs.statSync(coreDir).isDirectory()) {
    throw new Error("No core/ directory found under: " + resolvedRoot);
  }

  const findings = [];
  const packageDirs = fs.readdirSync(coreDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.isSymbolicLink())
    .map((entry) => entry.name)
    .sort(compareLex);

  const packages = packageDirs.map((dirName) => auditSinglePackage(resolvedRoot, dirName, runTests, findings));

  const sharedSchemas = [];
  for (const sharedDir of ["schemas", "rubrics"]) {
    walkFiles(path.join(resolvedRoot, sharedDir), resolvedRoot, (full, rel, name) => {
      if (name.endsWith(".json")) {
        sharedSchemas.push(validateJsonFile(full, rel, findings));
      }
    });
  }
  sharedSchemas.sort((a, b) => compareLex(a.path, b.path));

  const allSchemas = [
    ...packages.flatMap((pkg) => pkg.schemas),
    ...sharedSchemas
  ].sort((a, b) => compareLex(a.path, b.path));

  findings.sort((a, b) =>
    SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
    compareLex(a.path, b.path) ||
    compareLex(a.rule, b.rule)
  );

  const testSuitesRan = packages.filter((pkg) => pkg.testRun.ran);
  const testSuitesPassed = testSuitesRan.filter((pkg) => pkg.testRun.passed).length;
  const testSuitesFailed = testSuitesRan.filter((pkg) => !pkg.testRun.passed).length;
  const schemasValid = allSchemas.filter((s) => s.valid).length;
  const schemasInvalid = allSchemas.length - schemasValid;

  const summary = {
    packagesAudited: packages.length,
    packagesWithReadme: packages.filter((pkg) => pkg.hasReadme).length,
    packagesWithEngines: packages.filter((pkg) => pkg.enginesCompliant).length,
    packagesWithTestScript: packages.filter((pkg) => pkg.hasTestScript).length,
    schemasChecked: allSchemas.length,
    schemasValid,
    schemasInvalid,
    testsExecuted: testSuitesRan.length,
    testSuitesPassed,
    testSuitesFailed,
    findings: {
      error: findings.filter((f) => f.severity === "error").length,
      warning: findings.filter((f) => f.severity === "warning").length,
      info: findings.filter((f) => f.severity === "info").length
    },
    healthScore: computeHealthScore({ packages, schemas: allSchemas, testSuitesFailed })
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    tool: "agent-universal-devkit-audit",
    summary,
    packages,
    schemas: allSchemas,
    findings
  };
}

export function renderMarkdownScorecard(report) {
  const s = report.summary;
  const lines = [
    "# DEVKIT Core Engineering Health Scorecard",
    "",
    `- **Health Score:** ${s.healthScore}/100`,
    `- **Core Packages:** ${s.packagesAudited} (README: ${s.packagesWithReadme}/${s.packagesAudited}, Node >=${MIN_NODE_MAJOR} engines: ${s.packagesWithEngines}/${s.packagesAudited}, test script: ${s.packagesWithTestScript}/${s.packagesAudited})`,
    `- **JSON Schemas/Contracts:** ${s.schemasValid}/${s.schemasChecked} valid (${s.schemasInvalid} invalid)`,
    `- **Test Suites Executed:** ${s.testsExecuted} (${s.testSuitesPassed} passed, ${s.testSuitesFailed} failed)`,
    `- **Findings:** ${s.findings.error} error, ${s.findings.warning} warning, ${s.findings.info} info`,
    "",
    "| Package | Engines | README | Test Script | Test Files | Schemas | Tests | Status |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |"
  ];

  for (const pkg of report.packages) {
    const enginesLabel = pkg.enginesNode ? (pkg.enginesCompliant ? pkg.enginesNode : `${pkg.enginesNode} (warn)`) : "missing";
    const schemaLabel = pkg.schemas.length > 0
      ? `${pkg.schemas.filter((x) => x.valid).length}/${pkg.schemas.length}`
      : "—";
    const testsLabel = pkg.testRun.ran
      ? (pkg.testRun.passed ? `pass (${pkg.testRun.pass ?? "?"}/${pkg.testRun.tests ?? "?"})` : `fail (exit ${pkg.testRun.exitCode})`)
      : "not run";
    lines.push(`| ${pkg.name} | ${enginesLabel} | ${pkg.hasReadme ? "yes" : "missing"} | ${pkg.hasTestScript ? "yes" : "missing"} | ${pkg.testFileCount} | ${schemaLabel} | ${testsLabel} | ${pkg.status} |`);
  }

  lines.push("", "## Findings", "");
  if (report.findings.length === 0) {
    lines.push("No findings.");
  } else {
    for (const f of report.findings) {
      lines.push(`- [${f.severity.toUpperCase()}] \`${f.rule}\` \`${f.path}\` — ${f.message}`);
    }
  }
  lines.push("");
  return lines.join("\n");
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("Usage: node scripts/devkit-audit.mjs [--root PATH] [--format json|markdown] [--run-tests] [--strict]\n");
    return;
  }
  const report = auditCorePackages({ root: args.root, runTests: args.runTests });
  if (args.format === "json") {
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } else {
    process.stdout.write(renderMarkdownScorecard(report));
  }
  if (report.summary.testSuitesFailed > 0 || (args.strict && report.summary.findings.error > 0)) {
    process.exitCode = 1;
  }
}

const isEntrypoint = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  try {
    main();
  } catch (error) {
    process.stderr.write("DEVKIT audit failed: " + (error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 2;
  }
}
