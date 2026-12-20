# DEVKIT Project State and Agent Handoff

> This is the current handoff entry point. Verify every important claim against source and tests before acting.

## 1. Project identity
- **Name:** Agent-Universal-Devkit (DEVKIT)
- **Purpose:** A modular, vendor-neutral engineering ecosystem that helps people and AI agents discover engineering resources, use validated knowledge, plan work, apply policy decisions, and verify results.
- **Primary users:** Developers, project owners, and AI agents working across software and engineering projects.
- **Intended outcome:** Make complex project work safer, easier to plan, easier to verify, and recoverable across tools, models, and agent environments.
- **Non-goals:** No claim of fully autonomous secure execution, universal harness compatibility, or automatic correctness.
- **Project status:** Active development; foundations exist, full end-to-end execution is not implemented.
- **Governance level:** L2 baseline; policy/execution and connected-repository use may require L3 controls.

## 2. Current implementation truth

| Capability | Status | Evidence | Limitations |
|---|---|---|---|
| Read-only project discovery and repo-scan | Initial MVP implemented | `core/project-intelligence/` | Bounded metadata scan with path/manifest entry-point candidates; no code execution, semantic source analysis, vulnerability feeds, or persistent scan history |
| README runnable-example signal | Initial heuristic implemented | `core/project-intelligence/src/index.js` | Recognises known CLI commands inside Demo/Examples sections; does not prove the command works |
| README demonstration guidance | Standard and bootstrap instructions implemented; scanner heuristic implemented | `docs/README-DEMO-STANDARD.md`, `bootstrap/template/AGENTS.md`, `core/project-intelligence/` | Does not judge visual quality or prove media/demo functionality |
| Repo-scan CLI and report rendering | Initial read-only CLI with JSON and Markdown output | `core/project-intelligence/bin/`, `src/report.js` | Local package CLI only; stdout output; no persistent history or full audit |
| Architecture and entry-point signals | Initial deterministic path/manifest heuristics | `core/project-intelligence/` | Candidate paths and workspace hints only; not a verified runtime architecture graph |
| Capability filtering and ranking | Initial deterministic selector implemented | `core/capability-engine/` | In-memory metadata filter/ranker; no persistence, runtime compatibility proof, composition, or execution |
| Shared schema and problem contracts | Initial foundation implemented | `core/schema-engine/`, `core/problem-engine/` | Six versioned record types; no persistence, cross-record store, capability registry, or end-to-end workflow |
| Resource catalog and comparison | Implemented foundation | `catalog/`, `core/resource-engine/`, subsystem docs | Evidence quality, freshness, and breadth remain incomplete |
| Daily and weekly trending resource intake | Implemented in PR #16; Python compilation, 5 unit tests, repository hygiene, continuity, secret-history scan, and CodeQL passed | `.github/workflows/resource-discovery.yml`, `scripts/discover_trending_repositories.py`, `docs/TRENDING-RESOURCE-DISCOVERY.md` | Metadata-only filters include public visibility and repository identity checks; candidates remain unapproved; GitHub Trending HTML can change |
| Resource registry | Implemented foundation; pagination, bounded search, blocked deduplication, lifecycle-preserving metadata refresh, CLI entry point, and dedicated CI added in the latest hardening pass | `core/resource-registry/`, `.github/workflows/resource-registry-tests.yml` | Heuristic deduplication still needs labelled benchmarks; metadata sync is not source or dependency auditing |
| Native knowledge library | Implemented foundation | `knowledge/`, `core/knowledge-engine/` | Retrieval is deterministic metadata matching, not semantic understanding |
| Task planning | Implemented foundation | `core/orchestrator/` | Does not launch agent processes |
| Policy Engine | Canonical JSON action rules, routing-complete plan digest, and strict approval verification | `core/orchestrator/src/policy-engine.js`, `core/orchestrator/policy.rules.json`, `core/orchestrator/policy.yaml` | No production identity provider or key rotation |
| Approval Store | SQLite approval lifecycle, Ed25519 signatures, expiry, rejection/revocation, and one-time consumption | `core/orchestrator/src/approval-store.js` | Requires host identity verifier and protected key management |
| Execution Gate | Per-action policy enforcement, digest/dependency validation, approval consumption, adapter routing, audit callback, sequential execution | `core/orchestrator/src/execution-gate.js` | No built-in adapters or OS sandbox; host must prevent direct adapter bypass |
| Repository governance and quality rubrics | Implemented guidance and checker | `docs/REPOSITORY-GOVERNANCE.md`, `rubrics/`, `bootstrap/template/` | Governance-level policy enforcement remains incomplete |
| Project intelligence and continuity protocol | Guidance, templates, static checks, and diff-based CI enforcement implemented | `docs/PROJECT-INTELLIGENCE-AND-CONTINUITY.md`, `bootstrap/template/docs/`, repository-hygiene scripts | Checks cannot prove semantic accuracy or recover uncommitted work after a hard environment loss |
| Vibe Coding Playbook and bootstrap pointer | Canonical shared playbook, preserved master reference, lightweight local pointer, agent instructions, GitHub App allow-list, and regression coverage added; GitHub App bootstrap tests passed (run 45826349663); repository hygiene/continuity passed (run 45826402008) | `playbooks/VIBE-CODING-PLAYBOOK.md`, `playbooks/VIBE-CODING-AGENT-MASTER-PLAYBOOK.md`, `bootstrap/template/VIBE-CODING-PLAYBOOK.md`, `integrations/github-app/` | Existing repositories are not automatically updated; new repository delivery requires the GitHub App to be deployed and installed |
| Pack runtime | Planned | `docs/PACK-MODEL.md`, roadmap | Dependency resolution, activation, and safe removal are not implemented |
| Harness adapters and execution | Mostly planned | `agents/`, `integrations/`, architecture docs | No complete, validated multi-harness execution path |

## 3. Architecture map

| Component/path | Responsibility | Documentation |
|---|---|---|
| `catalog/` | External resource candidates and discovery metadata | `docs/RESOURCE-INTELLIGENCE.md` |
| `knowledge/` | Original engineering knowledge and registry | `docs/KNOWLEDGE-LIBRARY.md` |
| `core/schema-engine/` | Shared validation for the supported JSON Schema subset | `core/schema-engine/README.md` |
| `core/project-intelligence/` | Read-only repository discovery and initial repo-scan findings | `core/project-intelligence/README.md` |
| `core/capability-engine/` | Filters/ranks capability records using problem context and explicit permissions | `core/capability-engine/README.md` |
| `core/problem-engine/` | Problem, evidence, finding, capability, plan, and verification contracts | `core/problem-engine/README.md` |
| `core/knowledge-engine/` | Deterministic knowledge retrieval and validation | `core/knowledge-engine/README.md` |
| `core/resource-engine/` | Requirement-based resource evaluation | Package and tests |
| `core/resource-registry/` | SQLite resource identity, metadata, and review history | `core/resource-registry/README.md` |
| `core/orchestrator/` | Task planning, technology assessment, policy evaluation, signed approval lifecycle, and the in-process Execution Gate | `core/orchestrator/README.md` |
| `agents/` | Shared agent guidance and harness entry points | `agents/universal/INSTRUCTIONS.md` |
| `integrations/` | External system integrations | Subsystem READMEs |
| `bootstrap/template/` | Small local governance, continuity, and Vibe Coding Playbook entry points | `docs/REPOSITORY-GOVERNANCE.md`, `playbooks/VIBE-CODING-PLAYBOOK.md` |
| `schemas/` | Machine-readable contracts | Schema files |
| `scripts/` | Discovery and repository maintenance | Script docs |
| `docs/` | Product, architecture, security, quality, continuity, README demo standard, and roadmap records | This directory |
| `rubrics/` | Universal and specialist project quality criteria | `rubrics/PROJECT-RUBRICS.md` |

## 4. Setup and operation
- **Runtime:** Node.js 22+ is required by several subsystems; resource registry documents Node.js 22.13+.
- **Hygiene check:** `node scripts/repository-hygiene/check.mjs`
- **Repo scan:** `node core/project-intelligence/bin/repo-scan.js . --format markdown` (JSON is the default)
- **Subsystem tests:** Run `npm test` from each subsystem package directory where defined. Shared contract tests run in `.github/workflows/problem-engine-tests.yml`.
- **Build/deploy:** No single full-product build or deployment path is established.
- **External state:** GitHub App registration/deployment and repository protection settings require owner-side verification.
- **Configuration:** Never record secret values here. Record variable names and secret-management locations only.

## 5. Decisions and constraints
| Decision/constraint | Reason | Evidence | Revisit when |
|---|---|---|---|
| Keep one small universal core with optional packs | Avoid monolithic scope and unnecessary coupling | `docs/PRODUCT-PRINCIPLES.md`, `docs/PACK-MODEL.md` | Real workloads prove a boundary is needed |
| Resource Intelligence and Agent Orchestration have equal priority | Both are central product pillars | `README.md`, `docs/VISION-AND-SCOPE.md` | Explicit product strategy changes |
| Deny unknown policy actions by default | Prevent implicit permission grants | `core/orchestrator/README.md`, policy source | Only after a reviewed policy redesign |
| Keep current repo on `main`; use branches only when useful | Reduce integration overhead and branch drift | Repository workflow and owner direction | Parallel or isolated work requires it |
| Preserve clear limits between policy decisions and runtime enforcement | Avoid false security claims | `docs/ARCHITECTURE.md`, `docs/SECURITY-AUDIT.md` | Executor enforcement is implemented and tested |

## 6. Active work and next actions
1. **Expand repo-scan fixture validation.** The labelled synthetic corpus now covers Node, Python, Rust, Go, JVM (Maven and Gradle), .NET, PHP, Ruby, and a mixed Node/Python/Rust workspace. Next validate entry-point and workspace signals, then measure precision, recall, and false-positive rates against independently labelled repositories.
2. **Build project context assembly.** Produce a bounded, evidence-linked context pack with project purpose, architecture signals, entry-point candidates, package/workspace layout, test/build commands, conventions, and known limitations. Never invent commands or infer unverified runtime behaviour.
3. **Expand deterministic checks.** Add dependency, test, CI, configuration, and documentation checks only where source evidence is available. Keep read-only defaults and bounded file access.
4. **Complete capability infrastructure.** Add provenance, compatibility validation, registry persistence, and safe composition. The current selector is in-memory and metadata-based only.
5. **Complete the trusted approval lifecycle.** The plan digest now binds repository and task routing fields, technology decisions, and policy version; runtime action rules now load from one canonical JSON catalogue referenced by `policy.yaml`. SQLite approval storage, Ed25519 signatures, expiry, authenticated-decision callbacks, rejection, revocation, and one-time consumption are now implemented. The Approval Store is now connected to a new Execution Gate. The gate revalidates plan digests, checks policy and live approval status per action, routes only to adapters that meet harness/capability contracts, requires an audit callback, and executes sequentially. Next integrate a production identity provider, protected key management, durable audit storage, production least-privilege adapters, and process isolation. The gate is not a sandbox; keep unrestricted execution disabled.
6. **Improve Resource Registry evidence quality.** Add labelled deduplication benchmarks and review-consistency tests. The dedicated registry workflow now passes 12/12 tests; this does not validate semantic accuracy or production-scale performance.
7. **Improve resource and knowledge quality.** Review initial knowledge entries, improve hybrid resource selection, and add benchmarks.
8. **Review automated trending candidates.** Inspect each daily/weekly discovery PR, verify source/dependencies/security/license/project fit, and approve only reviewed resources.
9. **Complete distribution and repository maintenance.** Build safe updates for existing repositories, validate GitHub App runtime, review stale branches and Dependabot PRs, and verify owner-only protection settings.

The previous targeted audit remains relevant. Its P1 correctness and policy findings are blockers before real executor adapters. The README Demonstration Standard is included in bootstrap instructions and templates; new repositories must include a real demo artifact or a justified, runnable alternative.

## 7. Verification record
| Date | Commit | Check | Result |
|---|---|---|---|
| 2026-11-10 | `2625ded` | GitHub tree inventory and selected documentation/source inspection | Completed; full repository audit still pending |
| 2026-11-10 | `2625ded` | Automated test suite / CI | Not run in that remote editing session |
| 2026-11-10 | `62c4907` | Shared Schema Engine tests | Failed: 5 passed, 1 failed; the test exposed that Date objects passed the object type check |
| 2026-11-10 | `62c4907` | Shared Problem Engine tests | Skipped because the schema-engine step failed first |
| 2026-11-10 | `de0ea26` | Shared contract workflow | Passed: schema engine 6/6, problem engine 7/7, knowledge engine 30/30 |
| 2026-11-10 | `de0ea26` | Repository hygiene and continuity diff | Passed: 142 files, 0 errors, 0 warnings, 0 notes; continuity diff passed |
| 2026-11-10 | `de0ea26` | Secret history scan | Passed |
| 2026-11-10 | `cf35039` | Shared Contract Tests | Passed: schema engine 6/6, problem engine 7/7, capability engine 8/8, knowledge engine 30/30 |
| 2026-11-10 | `cf35039` | Repository hygiene and continuity diff | Passed: 142 files, zero errors, warnings, or notes; continuity diff passed |
| 2026-11-10 | `cf35039` | Secret history scan | Passed |
| 2026-11-10 | `cf35039` | CodeQL | Still running at handoff update |
| 2026-11-10 | `05d15fd` | Shared Contract Tests | Passed: schema 6/6, problem 7/7, capability 9/9, knowledge 30/30 |
| 2026-11-10 | `d5bfb45` | Project Intelligence tests | Passed: 7/7 |
| 2026-11-10 | `cf2e593` | Repository hygiene | Passed |
| 2026-11-10 | `cf2e593` | Secret history scan | Passed |
| 2026-11-10 | `cf2e593` | CodeQL | Passed |
| 2026-11-10 | `af9bee8` | Repository hygiene | Passed |
| 2026-11-10 | `af9bee8` | GitHub bootstrap app tests | Passed |
| 2026-11-10 | `af9bee8` | Secret history scan | Passed |
| 2026-11-10 | `af9bee8` | Shared Contract Tests | Failed: schema and problem suites passed; Project Intelligence failed to parse due to an async README read block placed inside a synchronous framework detector |
| 2026-11-10 | `51b0cfc` | Shared Contract Tests | Passed: schema 6/6, problem 7/7, project intelligence 10/10, capability 9/9, knowledge 30/30 |
| 2026-11-10 | `51b0cfc` | Repository hygiene and continuity diff | Passed: 152 files, zero errors, warnings, or notes; continuity diff passed |
| 2026-11-10 | `51b0cfc` | Secret history scan | Passed |
| 2026-11-10 | `51b0cfc` | CodeQL | In progress at verification update |
| 2026-11-10 | `be4768b` | Shared Contract Tests | Passed: schema 6/6, problem 7/7, project intelligence 17/17, capability 9/9, knowledge 30/30 |
| 2026-11-10 | `be4768b` | Repository hygiene | Failed continuity diff because implementation changes lacked updated project state and work log; hygiene unit tests passed, repository scan was skipped |
| 2026-11-10 | `be4768b` | Secret history scan | Passed |
| 2026-11-10 | `be4768b` | CodeQL | In progress at verification update |
| 2026-11-10 | `9ffeea2` | Repository hygiene and continuity diff | Passed: 155 files, zero errors, warnings, or notes; continuity diff passed |
| 2026-11-10 | `9ffeea2` | Secret history scan | Passed |
| 2026-11-10 | `9ffeea2` | CodeQL | In progress at verification update |
| 2026-11-10 | `c0ebcbc` | Shared Contract Tests | Failed: schema 6/6 and problem 7/7 passed; Project Intelligence exposed a Markdown renderer syntax error and a fixture expectation for a file under the intentionally skipped `dist/` directory |
| 2026-11-10 | `c0ebcbc` | Repository hygiene | Passed; continuity diff passed |
| 2026-11-10 | `c0ebcbc` | Secret history scan | Passed |
| 2026-11-10 | `c0ebcbc` | CodeQL | In progress at verification update |
| 2026-11-10 | `0a3faa4` | Shared Contract Tests | Failed: schema 6/6, problem 7/7, CLI tests 7/7 passed; one Project Intelligence fixture assertion still referenced the old `dist/index.js` path after it was moved to `lib/index.js` |
| 2026-11-10 | `0a3faa4` | Repository hygiene | Pending result |

| 2026-11-10 | `5d58845` | Daily/weekly trending discovery | Merged after Python tests, repository hygiene, continuity, secret-history scan, and CodeQL passed. Live discovery remains pending. |
| 2026-11-10 | `7223d57` | Consolidated dependency maintenance (PR #17) | Merged Actions checkout v7.0.1, setup-node v7.1.0, setup-python v7.1.0, and Probot ^14.3.7 after repository hygiene, all subsystem tests, CodeQL, and secret-history scan passed. External Kilo review could not run because the account lacked credits; CodeRabbit skipped review. |

Do not report checks as passed unless they ran and passed.

| 2026-11-10 | `3246000` | Shared Contract Tests | Passed: schema 6/6, problem 7/7, project intelligence 19/19, capability 9/9, knowledge 30/30 |
| 2026-11-10 | `3246000` | Repository hygiene and continuity diff | Passed: 155 files, zero errors, warnings, or notes; continuity diff passed |
| 2026-11-10 | `3246000` | Secret history scan | Passed |
| 2026-11-10 | `3246000` | CodeQL | Passed |

| 2026-11-10 | `56d2d5a` | GitHub bootstrap app tests | Failed: 6 passed, 1 failed; the new test over-matched the standard's warning text rather than an actual placeholder link |
| 2026-11-10 | `11cba99` | GitHub bootstrap app tests | Passed: 7/7 |
| 2026-11-10 | `11cba99` | Repository hygiene and continuity diff | Passed: 155 files, zero errors/warnings/notes; continuity diff passed |
| 2026-11-10 | `11cba99` | Secret history scan | Passed |
| 2026-11-10 | `11cba99` | CodeQL | Passed |
| 2026-11-10 | pending | Repo-scan ecosystem fixture and README runnable-example tests | Awaiting CI |

| 2026-11-10 | `013e056` | Project Intelligence tests | Failed: 22 passed, 1 failed; the runnable README command detector did not recognise the fenced CLI example. The labelled ecosystem corpus passed. |
| 2026-11-10 | pending | Corrected README command detector | Awaiting CI rerun |
| 2026-11-10 | `a55d779` | Trending discovery implementation | Added daily/weekly feeds, metadata filters, candidate catalog append, and unit tests |\n| 2026-11-10 | PR #16 | Trending discovery validation | Python compile, 5 unit tests, repository hygiene scan, continuity diff, secret history scan, and CodeQL passed |

| 2026-11-10 | `02b7a2f` | Project Intelligence tests | Failed: 22 passed, 1 failed; the new test fixture used literal `\\n` text instead of newline characters, so the README heading parser received one line. |
| 2026-11-10 | pending | Corrected README test fixture | Awaiting CI rerun |

| 2026-11-10 | `0587f93` | Project Intelligence tests | Failed: 22 passed, 1 failed; the generic H1 title `# Example` was misclassified as a demo section, so the installation command under H2 was counted. |
| 2026-11-10 | pending | Restrict README demo sections to H2 or deeper | Awaiting CI rerun |

| 2026-11-11 | `a28d9ae` | Resource Registry hardening | Pagination, bounded search, category/capability candidate blocking, CLI import correction, and approval-status preservation implemented. Regression tests and dedicated CI added; workflow result pending. |

| 2026-11-11 | `407679a` | Resource Registry tests | Failed: 11/12 passed. The remaining failure was a legacy test fixture with no shared tags; corrected in `012837e`. |
| 2026-11-11 | `012837e` | Resource Registry Tests | Passed: syntax check and 12/12 tests. |
| 2026-11-11 | `9272cc0` | Repository hygiene and continuity diff | Passed: hygiene tests, trending-discovery tests, continuity diff, and repository scan. Secret-history scan passed; CodeQL still running at this handoff update. |

| 2026-11-11 | `1d2b92e` | Policy Engine hardening | Canonical action rules moved to policy.rules.json; policy.yaml references it. Plan digest includes routing fields and technology decision. Latest orchestrator core CI passed 35/35 tests; orchestration quality, hygiene, continuity, and secret-history checks passed. CodeQL pending. |

| 2026-11-11 | `450f020` | Policy CI | First orchestrator run: 33/34 tests passed. One existing integration fixture used pending status; corrected to approved. Critical-risk mutation coverage expanded. Awaiting rerun. |

| 2026-11-11 | `89891a5` | Approval Store | First CI run exposed a DDL separator error. Fixed. Latest Orchestrator Core Tests passed 43/43; Orchestration quality, repository hygiene, and secret-history scan passed. CodeQL pending. |

| 2026-11-11 | `90a5e92` | Execution Gate | Passed 61/61 tests. Orchestration quality, repository hygiene, continuity checks, and secret-history scan passed. CodeQL pending. |

| 2026-11-11 | `c5565a1` | One-time approval consumption | Orchestrator Core Tests passed 63/63. Orchestration quality, repository hygiene, continuity diff, and secret-history scan passed. CodeQL pending. |

| 2026-11-11 | `7217234` | CodeQL, repository hygiene, secret-history scan | Passed on reviewed main HEAD `72172341b537e320db22eb11fd94e57efcd36e12`. |

| 2026-11-11 | `80bbaae` | Orchestrator Core Tests | Passed: 63/63. Orchestration quality, repository hygiene/continuity, and secret-history scan passed. CodeQL was still running at the last check. |

## 8. Risks, known issues, and unknowns
- **Next engineering milestone:** Project Context Assembly. The bounded scanner does not yet produce a complete reusable evidence-backed project context. Follow the staged acceptance criteria in `docs/AGENT-ONBOARDING.md`.
- **Following milestone:** Implement the automated Context Exporter specified in `docs/CONTEXT-EXPORT-SPEC.md` and pass the clean-room handoff test.
- **Security prerequisite:** Host Trust Integration remains mandatory before production adapters or write-capable execution. See `docs/HOST-TRUST-INTEGRATION.md`; a contract document is not implementation.
- **Product direction:** A DEVKIT Hub should coordinate explicitly registered repositories using DEVKIT Core. The cross-repository control plane is not implemented. See `docs/CROSS-REPOSITORY-OPERATIONS.md`.
- **Verified:** The initial shared contract layer defines six record types.
- **Verified:** The initial repo-scan is a bounded metadata scanner. It does not inspect source semantics, run tests, access the network, or prove security.
- **Verified:** The README demo standard is guidance; the repo-scan demo heuristic does not validate media quality or functionality.
- **Verified:** The capability selector filters and ranks metadata declarations only. It does not prove runtime compatibility or execute capabilities. It does not provide storage, cross-record integrity, capability discovery, execution, or approvals.
- **Verified:** The orchestrator does not launch or coordinate real agent processes. The Execution Gate invokes registered adapters but supplies no production adapters.
- **Verified:** Policy Engine is not a complete execution security boundary.
- **Verified:** Harness adapters are not all validated against real harness versions.
- **Verified:** Continuity presence, structure, placeholder completion, review-date freshness, and changed-file update requirements are checked by CI. The diff check requires a new dated work-log entry; L2–L4 cannot disable the checks or lower governance in the same change set. Semantic accuracy remains an agent/human responsibility.
- **Verified audit findings (partly remediated in latest main commits):** Resource Registry CLI import, filter-before-pagination, metadata status preservation, bounded search, and deduplication workload limits have code changes and regression tests; dedicated CI passed 12/12 tests on 2026-11-11. Orchestration plan-digest coverage and canonical action-rule loading have regression tests. Orchestrator Core Tests passed 63/63 on `c5565a1` and again on handoff commit `80bbaae`. Approval storage, expiry, revocation, one-time consumption, and the policy-enforcing Execution Gate are implemented. Production identity-provider integration, protected key provisioning/rotation, durable audit storage, production adapters, and OS/container isolation remain unimplemented.
- **Verified branch audit:** Six non-main branches are fully behind `main` with zero unique commits. Three squash-merged branches retain unique commit ancestry, but their changed content was checked against `main`: PR #17 dependency/workflow files match, PR #16 discovery code/tests/docs match and its workflow pins are older, and PR #5 technology-decision code matches while its schema/tests/docs on `main` contain later changes. All nine non-main branches are safe to delete; no branch-deletion action is available in the connected GitHub interface, so owner-side deletion remains.
- **Owner action:** Re-check the nine non-main branches against live `main` before deletion; verify branch protection, required status checks, GitHub App registration, deployment configuration, and repository visibility. Live GitHub metadata currently reports `public`, despite the earlier instruction that the repository had been made private.
- **Audit gap:** Documentation and agent instructions were reviewed. Core source, tests, manifests, workflows, GitHub App, and branch/PR state received a targeted static audit. Full package test execution, live webhook validation, dependency audit, and owner-only settings remain unverified.

## 9. Canonical agent and portfolio documents

| Document | Authority | Status |
|---|---|---|
| `docs/AGENT-OPERATING-MODEL.md` | Agent lifecycle, P0–P4 permissions, multi-agent coordination, failure states, completion | Policy/guidance; runtime enforcement depends on host |
| `docs/CROSS-REPOSITORY-OPERATIONS.md` | DEVKIT Hub direction, repository registry contract, cross-repo plan and trust model | Proposed architecture; runtime not implemented |
| `docs/CONTEXT-EXPORT-SPEC.md` | Automated handoff package, manifest, redaction, validation, clean-room test | Specification; exporter not implemented |
| `docs/DECISION-REGISTER.md` | Recorded decisions, current constraints, unknown historical context | Documentation index; full ADR history remains incomplete |

The DEVKIT Hub is distinct from DEVKIT Core. Repository registration must not grant write permission. Every target needs its own access check, allowlist, policy decision, and approval. Cross-repository operations are non-atomic and must preserve per-target state.

The automated Context Exporter is not available. Until it is implemented and passes a clean-room test, agents must maintain the canonical handoff files manually.

## 10. Handoff metadata
- **Last reviewed:** 2026-12-16
- **Reviewed code baseline:** `853b142f5035f239780ae380d1684f3811a38d83` (current `main` at the start of the 2026-12-16 workflow-hardening review). The current changes are on an unmerged branch for PR #31; verify live refs and checks before promotion.
- **Updated by:** ChatGPT GitHub integration; playbook bootstrap integration on 2026-11-26
- **Working tree:** GitHub commit-based editing; no local working tree was available for inspection.
- **External state:** CI, branch protection, GitHub App deployment, and external service state require direct verification.

## Recovery checklist
- [ ] Read root `HANDOFF.md`, then `AGENTS.md` and `docs/AGENT-ONBOARDING.md`.
- [ ] Read `docs/AGENT-OPERATING-MODEL.md` and this file.
- [ ] Read `docs/DECISION-REGISTER.md`.
- [ ] Read `docs/PROJECT-INTELLIGENCE-AND-CONTINUITY.md`.
- [ ] Read `docs/CROSS-REPOSITORY-OPERATIONS.md` before multi-repository work.
- [ ] Read `docs/CONTEXT-EXPORT-SPEC.md` before changing handoff/export behaviour.
- [ ] Read recent `docs/WORKLOG.md` entries.
- [ ] Verify current branch, commit, and working tree.
- [ ] Confirm implementation and tests for the task.
- [ ] Preserve all existing work and obtain required approvals.
- [ ] Update this file and the work log before handoff.


## 2026-11-29 update — Playbook and cross-repository resource access

### Completed documentation/configuration foundation
- Added `registry/repository-registry.json` as an all-connected, non-archived repository discovery snapshot (45 repositories observed in the inventory response; archived repositories excluded). Entries are marked `discovered`, not `active`; live freshness and identity checks are still required.
- Added `docs/SHARED-RESOURCE-ACCESS.md` and bootstrap pointer/config for read-only resource discovery. DEVKIT remains the canonical shared resource repository. Cross-repository writes remain denied by default and require target-specific DEVKIT approval.
- Added `docs/PLAYBOOK-INTEGRATION.md` to reconcile the supplied playbook with DEVKIT's P0–P4 permissions, policy engine, approval store, verification contract, continuity records, and safety rules.
- Added modular playbook router, core, and quickstart entry files under `playbooks/vibe-coding-100x/`. Root README, AGENTS, baseline, and bootstrap guidance now point toward this modular structure.

### Incomplete / not claimed
- The supplied 12-file playbook is **not yet fully migrated**. Seven interface files and two skill files remain to be imported verbatim. The new package README records this incomplete state. The old playbook files remain in place; no wholesale Devkit replacement occurred.
- Registry is a static snapshot, not a live service. Search/retrieval broker, automatic pointer rollout to existing repositories, and production cross-repo orchestration are not implemented.
- No project repositories outside DEVKIT were changed. The all-scope registry does not grant write permissions.

### Verification
- GitHub file creation and updates returned successful commit SHAs.
- Local tests, repository hygiene, CI, and a clean-room harness acceptance test were not run in this session.

### Next actions
1. Import the remaining nine supplied source files verbatim and validate all relative links/router rules.
2. Run repository hygiene and relevant documentation/CI checks from a local checkout.
3. Implement live registry synchronization and read-only search/retrieval with provenance.
4. Roll out pointer/config to existing eligible repositories using non-overwriting installation; report conflicts and access failures.
5. Pilot Antigravity and OpenCode read-only resource retrieval before expanding adapters.


## 2026-11-29 follow-up — 12-file import and read-only CLI

- All 12 supplied playbook source files are now present under `playbooks/vibe-coding-100x/`; the source package layout is preserved. The router's local Windows quickstart path was changed to a relative link. DEVKIT-specific hybrid routing and precedence are documented separately in `docs/PLAYBOOK-INTEGRATION.md`.
- Added read-only GitHub registry/search/fetch CLI at `scripts/shared-resource-access/registry.mjs`. It requires an authenticated token, restricts fetch to the registry allowlist, records commit/blob provenance, and never executes remote content or writes to target repositories.
- Added CLI tests and GitHub Actions workflow. GitHub Actions run 46272567654 passed syntax check and all four tests.
- Added Antigravity and OpenCode adapter guidance. Both remain unvalidated drafts until their native harness behavior is tested.
- Static registry snapshot contains 45 non-archived repositories with stable IDs; one archived repository excluded. Scheduled sync requires owner-configured `DEVKIT_REGISTRY_TOKEN` secret.
- Existing project repositories remain untouched. Pointer distribution needs a separate non-overwriting, target-specific write approval.


## 11. AES + AOC multi-agent coordination foundation

- **Specification:** Added AES/AOC architecture, trust boundaries, task lifecycle, scheduler invariants, lease/fencing protocol, reservation model, event contract, integration policy, adapter contract, rubric model, threat model, and pilot plan.
- **Schemas:** Added versioned JSON contracts for repository manifests, agents, tasks, events, handoffs, leases, reservations, and rubric evaluations.
- **Rubrics:** Added 30 versioned rubric identifiers, ten non-compensable hard gates, evidence requirements, and explicit evaluation outcomes.
- **Runtime:** Added experimental single-host SQLite coordination package at core/agent-coordination. It supports agent registration, task creation, dependency-aware atomic claims, renewable leases, monotonically increasing fencing tokens, conservative path reservations, task checkpoints, submission digests, completion evidence references, event listing/acknowledgements, and expired-lease recovery.
- **Tests:** Added package tests for concurrent distinct claims, duplicate-claim prevention, dependency gating, lease expiry/fencing, path overlap, path traversal, task scope, event acknowledgement idempotency, and checkpoint ownership. A dedicated GitHub Actions workflow was added. Previous feature-branch CI passed the coordination, hygiene, orchestration, secret-history, and CodeQL workflows. The rebased/current-main branch must pass its own CI before merge.
- **Not implemented:** Harness-specific lifecycle/worktree adapters, process launcher, isolated executor, cloud API, PostgreSQL deployment, multi-host lease service, GitHub App integration, production identity/key/audit providers, and default-branch integration controller.
- **Security boundary:** The local SQLite store is not an authorization boundary or sandbox. Do not expose it to an untrusted network or use it to authorize production writes. Existing Host Trust Integration remains mandatory.
- **Integration policy:** Desired mode is autonomous task execution with controlled direct integration. Worker agents must not receive default-branch credentials. Until a dedicated integration identity and required trust controls exist, the implementation remains proposal-only.
- **Repository scope:** The implementation stays inside DEVKIT's existing modular monolith. No second repository was created. Synapse and Arcade remain paused; archived repositories remain untouched.
- **Next:** Re-run all relevant CI on the current-main branch. Fix failures before merge. Then implement Antigravity and OpenCode adapters in observe/checkpoint mode, followed by workspace isolation and Host Trust Integration.



## 2026-11-29 current-main transplant and security review

- Rebased the AES/AOC work onto the latest main without dropping the newer playbook integration or shared-resource-access work. The replacement PR is zero commits behind main; the stale PR was closed as superseded.
- Review found and fixed cross-repository isolation gaps in task lookup, event listing/acknowledgement, active-lease lookup, expired-lease recovery, and task dependency validation. Added regression tests.
- Corrected the AOC event type schema pattern.
- Current-main CI is running again. Do not merge until coordination tests, repository hygiene, orchestration tests, secret-history scan, and CodeQL all pass.
- No other repository was modified.


## 2026-11-29 — AES/AOC merged

- PR #21 merged into main as `5118a17fac66a6c86b59f4240eb66a292e12d277`.
- Current-main validation passed: Agent Coordination Core Tests (12/12), Orchestrator Core Tests, orchestration quality, repository hygiene, secret-history scan, and CodeQL.
- The first PR #20 was closed as superseded after preserving the newer main-branch playbook and shared-resource-access work in PR #21.
- Repository-scoped task/event/lease reads and recovery are enforced by the MCP surface; regression tests cover cross-repository isolation.
- Remaining rollout: install per-repository AES manifests and harness configuration only after each repository's existing governance and active/paused status are checked. Paused, archived, and empty repositories remain untouched.


## 2026-11-29 — Six-harness integration documentation and capability parser correction

- Added `docs/AES-AOC-SIX-HARNESS-INTEGRATION.md` with vendor-specific local MCP configuration for the six requested harnesses (Antigravity, Claude Code, Codex, Hermes Agent, Gemini CLI, GitHub Copilot CLI) plus the pre-existing OpenCode configuration.
- The guide explicitly distinguishes configuration guidance from verified connectivity and native lifecycle adapter conformance. No harness is marked verified.
- Found a configuration/runtime mismatch: examples supplied JSON arrays for `AOC_CAPABILITIES`, while the server parsed only comma-separated strings. The server now accepts JSON arrays and legacy CSV; the MCP subprocess regression test now exercises JSON arrays.
- PR #22: https://github.com/tanushgargjanuary-bot/Agent-Universal-Devkit/pull/22
- CI on head `5ee9e1cbdb8ead4d40685f7054296f986ef839bf`: repository hygiene continuity gate failed because this state/worklog update was missing; secret-history scan passed; coordination tests and CodeQL were still running at the time of this entry.
- Next: complete continuity updates, rerun/inspect CI, and merge only after all required checks pass. Native lifecycle adapters, real harness connectivity, worktree isolation, Host Trust Integration, cloud coordination, and downstream repository adoption remain incomplete.


## 2026-11-29 — Central Hub authority boundary

- Inspected the private all-my-repositories Hub's current architecture, security, agent policy, orchestration contract, project status, and next-agent plan.
- The Hub already intends to own portfolio identity, grants, approvals, and cross-repository audit; its current plan also identifies competing task stores and incomplete cross-repository orchestration.
- Added `docs/AES-AOC-CENTRAL-HUB-INTEGRATION.md` and aligned AES/AOC specification authority: local AOC leases are coordination metadata only, not authorization or global portfolio task authority.
- No changes were made to the Hub repository. Its policy requires main-only work and canonical task-store consolidation before a bridge can be safely implemented.
- Cross-system bridge remains not implemented. The next prerequisite is a canonical Hub task/security source of truth and a versioned authorization envelope.


## 2026-11-30 — Selective AES portfolio rollout

- Added [AES/AOC Portfolio Rollout Status](AES-AOC-PORTFOLIO-ROLLOUT.md) with merged, pending, deferred, and unassessed repository states.
- Merged downstream adoption: Cybersecurity-Lab PR #4, ThumbForge PR #10, and win2lin PR #2. Win2Lin CI exposed pre-existing Pester 5 test-runner defects; the tests and runner were fixed and all 12 Pester safety tests passed, along with ShellCheck and the PowerShell job.
- ULTRON PR #52 (Antigravity CLI handoff) merged. ULTRON AES adoption PR #53 remains open; Linux full verification passed and Windows was still running at the time of the rollout snapshot.
- Do not mass-modify all 46 repositories. Paused, archived, empty, planning-only, dormant, and higher-risk projects retain their own status and need individual assessment.
- Six harnesses have configuration guidance only; no local runtime connectivity or native lifecycle conformance is claimed. The central Hub bridge remains blocked on canonical task/security store consolidation.


## 2026-12-16 update — CI workflow hardening and credential-dependent sync

- **Action pinning:** Audited all 16 GitHub Actions workflow files. Two shared-resource workflows had mutable action tags; both now pin checkout and setup-node to immutable commit SHAs with version comments. The remaining workflows already use 40-character action SHAs and explicit least-privilege permission blocks.
- **CodeQL Dependabot:** Added a GitHub Actions dependency group for all `github/codeql-action/*` components so `init` and `analyze` update together. This controls future Dependabot pull requests; existing PRs #29 and #30 remain separate and must not be merged independently while their action versions differ.
- **Resource Discovery:** Replaced the fixed automation branch and force-with-lease update with a unique run-scoped work branch and a draft PR. The workflow does not update `main`.
- **Shared Resource Registry:** Replaced direct `main` pushes with a unique work branch and draft PR. If `DEVKIT_REGISTRY_TOKEN` is absent, the workflow now emits an explicit warning and skips the sync instead of failing with an empty credential. Actual registry sync remains unavailable until the owner provisions the fine-grained read-only secret (Metadata: read, Contents: read).
- **Verification:** On branch `fdf710d990fbcf63e14ef50ce3019309036e2605`, secret-history scan passed and Shared Resource Access Tests passed. Repository-hygiene checker tests passed (13/13), trending-discovery tests passed (5/5), but continuity enforcement failed because this state and work log had not yet been updated. CodeQL was still running at the time of this handoff.
- **Not verified:** No live registry sync was possible because the secret is absent. No default-branch write or agent execution was tested. These changes remain in PR #31 and are not yet part of `main`.


### 2026-12-16 follow-up — Retry-safe publishers and unified CodeQL pin

- **Retry safety:** Resource Discovery and Shared Resource Registry now include both `GITHUB_RUN_ID` and `GITHUB_RUN_ATTEMPT` in generated branch names. A rerun therefore creates a new branch instead of colliding with a partially published previous attempt.
- **CodeQL Dependabot:** Both `github/codeql-action/init` and `github/codeql-action/analyze` are now pinned to the same immutable v4.39.6 commit in this combined PR. Dependabot's separate PRs #29 and #30 remain open and should not be merged individually; they are superseded by the paired update in PR #31 once that PR is promoted.
- **Not verified:** New workflow checks for this follow-up commit are pending. No registry sync was run because `DEVKIT_REGISTRY_TOKEN` remains unconfigured.


### 2026-12-16 — Run continuity gate on integration paths

- **Finding:** the continuity-diff checker passed for the PR event but a duplicate feature-branch push event failed on a documentation-only intermediate commit. Both push and pull-request events were running the same continuity check with different diff ranges.
- **Change:** the workflow now runs the continuity check for pull requests and direct pushes to `main`. Feature-branch commits remain fully checked by the PR event before integration; main pushes retain the post-integration check.
- **Verification:** pending on the updated PR head. This change does not disable continuity enforcement on pull requests or main.


### 2026-12-16 — Align continuity PR path coverage

- **Finding:** the pull-request trigger omitted implementation paths covered by the push trigger, allowing PRs that changed only those paths to bypass the continuity gate.
- **Change:** added the missing core, integrations, agents, schemas, catalog, knowledge, rubrics, manifest, and `.github/**` paths to the pull-request trigger. Existing discovery-specific paths remain.
- **Verification:** a content-level comparison confirmed every push path is also covered by the pull-request trigger. GitHub Actions did not expose a run for the connector-created commit; full workflow execution remains unverified.


### 2026-12-16 security follow-up — CodeQL v4.39.7

- **Finding:** the previously selected v4.39.6 pin was superseded by the official v4.39.7 security release.
- **Change:** CodeQL `init` and `analyze` now use the same immutable commit `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` (v4.39.7).
- **Source verification:** the official `github/codeql-action` v4.39.7 annotated tag resolves to that commit. The tag object is unsigned; the workflow pins the resolved commit SHA rather than the tag name. Release notes identify fixes for GHSA-r4rr-x8p7-qv2x and GHSA-xxjw-29hm-5vc9.
- **Verification limitation:** no Actions run was observable for connector-created commits; workflow execution on this head remains unverified.

## 2026-12-16 — Shared policy bundle and legacy AOC deprecation

- Added a provisional versioned shared policy bundle under `policy-bundle/v1` with immutable pre-commit hook reference, Semgrep rules, cargo-deny SPDX/source policy, and repository-relative path policy.
- The rules are extracted from existing governance/security guidance, the canonical orchestrator action policy, and local path-reservation code. Semgrep is pattern-based; path policy is declarative and is not itself a runtime authorization mechanism.
- Marked `core/agent-coordination` (SQLite store and MCP facade) deprecated for new integrations pending Milestone 1. The code, tests and existing databases are retained; no migration or deletion occurred.
- Added bundle structure tests plus Semgrep CLI config validation in Repository Hygiene CI. PR checks are pending.
- No license exceptions, production sandbox, global task authority migration or cross-host SQLite migration is claimed.
