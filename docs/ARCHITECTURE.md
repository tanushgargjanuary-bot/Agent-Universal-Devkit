# Architecture

## Goal

Build a central engineering problem-solving ecosystem with two equal priorities:

- **Resource Intelligence:** discover, evaluate, compare, relate, and maintain useful resources.
- **Agent Orchestration:** understand goals, plan, route, coordinate, execute, and verify engineering work.

The native Engineering Knowledge & Methods Library supports both systems.

## Current implementation

| Capability | Current state | Boundary |
|---|---|---|
| Project Intelligence | Initial read-only repository workflow | Discovers supported repository metadata and produces evidence-backed findings. Does not execute repository code or perform full source/security analysis. |
| Capability Engine | Initial deterministic selector | Filters and ranks validated capability declarations by problem type, domain, permissions, execution mode, and verification support. No persistence or execution. |
| Shared Schema Engine | Initial implementation | Validates the documented JSON Schema subset; not a complete JSON Schema implementation. |
| Shared Problem Engine | Initial contracts implemented | Versioned problem, evidence, finding, capability, plan, and verification records. No persistence, capability discovery, execution, or approval lifecycle yet. |
| Resource catalog | Implemented | Entries are candidates unless separately approved. |
| Resource comparison | Implemented | Hard constraints precede weighted ranking; evidence quality still limits conclusions. |
| Resource registry | Implemented | SQLite identity, metadata, GitHub sync, and human-reviewed deduplication. |
| Knowledge Engine | Implemented | Deterministic metadata matching; approved-only by default. |
| Technology Decision Engine | Implemented | Opt-in comparison of caller-supplied, evidence-backed candidates. |
| Orchestrator | Implemented foundation | Planning, dependency ordering, knowledge retrieval, technology assessment, and policy evaluation. |
| Agent Coordination | Experimental local core added | SQLite-backed agent/task registry, atomic claims, renewable leases, fencing tokens, conservative path reservations, checkpoints, durable events, and an experimental local MCP stdio server for Antigravity/OpenCode. No cloud API, isolated process launcher, sandbox, or production integration. |
| Policy Engine | Implemented decision core | Deny-by-default action catalogue and scoped approval verification callback. |
| Executor adapters | Not implemented as an execution system | No runtime action enforcement or agent process control. |
| Pack runtime | Not implemented | Manifest and governance contract only. |
| GitHub App | Source code exists | Not registered or deployed. |

## Shared problem contracts

The initial `core/problem-engine/` package defines versioned JSON contracts for problem, evidence, finding, capability, plan, and verification records. It rejects unknown fields and validates key cross-field rules, including plan dependency cycles and consistency between verification summaries and individual checks.

The reusable `core/schema-engine/` package validates the JSON Schema subset used by DEVKIT contracts. It is dependency-free and documents its supported keywords. It is not a full JSON Schema implementation.

These packages establish data contracts only. They do not provide a persistent record store, cross-record reference resolution, capability registry, capability selection, problem intake, execution, approval authentication, or runtime policy enforcement.

## Project intelligence and repo-scan

The initial `core/project-intelligence/` package provides bounded, read-only repository discovery and a small set of deterministic checks. It detects project manifests, languages, selected frameworks, documentation, tests, CI signals, license files, lockfiles, and malformed package manifests. It creates shared Evidence and Finding records for supported checks.

The scanner skips common generated/dependency directories, does not follow symlinks, applies file/depth/manifest/README-size limits, and suppresses absence-based findings when the inventory is incomplete. It also checks the root README for limited demonstration signals and reports likely entry-point candidates, launch scripts, top-level components, and workspace-layout hints. These are deterministic path/manifest signals, not a proven architecture graph. README demo detection is heuristic and does not validate visual quality or link availability. It does not run scripts, install dependencies, access the network, inspect source-code semantics, execute tests, check live vulnerability advisories, or prove security/compliance. Findings are limited to the checks listed in the package README.

## README demonstration standard

New repositories and major user-facing features must show real working behaviour in the README. Prefer a short, high-quality animated GIF for workflows. Use screenshots for static states, video for longer sequences, and working interactive demos when useful. CLI, library, API, data, and infrastructure projects may use terminal captures, runnable examples, request/response samples, notebooks, plots, or architecture views. Agents must follow `docs/README-DEMO-STANDARD.md`, protect private data, and record a justified alternative when a visual demo is unsuitable. The repo-scan check only detects limited Markdown/HTML signals; it cannot judge quality or verify functionality.

## Capability selection

The initial `core/capability-engine/` package filters and ranks validated capability declarations. It denies candidates with missing permissions, incompatible execution modes, unsupported problem types or domains, inactive status, duplicate IDs, or no declared verification method. Experimental capabilities require explicit opt-in. The selector returns a recommendation and alternatives; it does not invoke or install them.

The selector is deterministic and metadata-based. It does not prove capability quality, compatibility with a real runtime, or the correctness of a claimed verification method. Persistence, provenance review, compatibility testing, composition, and execution remain future work.

## Problem-solving lifecycle

1. Understand the request and derive constraints and acceptance criteria.
2. Retrieve relevant resources and native knowledge.
3. Gather evidence and apply hard requirements.
4. Compare individual resources and complete approaches.
5. Design a solution and explain trade-offs.
6. Plan tasks and match them to tested agent capabilities.
7. Evaluate each action against the versioned Policy Engine.
8. Obtain scoped human approval where policy requires it.
9. Execute through compatible adapters.
10. Verify outputs independently.
11. Record outcomes and diagnosed failure causes.

Steps 6–10 describe the intended lifecycle. The current orchestrator does not yet complete the full execution path.

## Resource Intelligence

The resource lifecycle is discovery → inspection → evidence → evaluation → comparison → review → approval → monitoring.

The catalog stores metadata and evidence, not copies of every upstream repository. Automated discovery creates candidates only. Popularity, stars, and recency are discovery signals, not quality guarantees.

Apply mandatory constraints before weighted scoring. Keep unknown values unknown. Outcomes may be a single resource, a justified hybrid, a custom approach, neither, or insufficient evidence.

## Native Knowledge Library

The repository contains original study material. It is not merely a directory of external links.

Knowledge items cover algorithms, data structures, mathematical methods, formulas, patterns, protocols, and engineering procedures. Each item has a stable ID, type, path, prerequisites, activation signals, assumptions, limitations, status, and source references.

The current engine performs local deterministic retrieval using task metadata. It returns ranked results with reasons. It does not execute algorithms, understand arbitrary paraphrases, or prove suitability. Draft and review entries are excluded by default.

Do not copy third-party notes, textbooks, or proprietary course material. Write original explanations and cite sources used for verification.

## Agent Orchestration

The target orchestration flow is:

1. Inspect project and task context.
2. Establish requirements and acceptance criteria.
3. Decompose work into dependent tasks.
4. Discover agents and capabilities.
5. Retrieve suitable resources and knowledge.
6. Select compatible agents and tools.
7. Evaluate action policy and approval requirements.
8. Execute through tested adapters.
9. Verify results independently.
10. Report evidence, limitations, and failures.

The current planner supports task planning, dependency ordering, approved-knowledge retrieval, opt-in technology assessment, and policy decisions. It does not launch or control agent harnesses.

## Policy and trust boundaries

The Policy Engine loads its versioned runtime action catalogue from `core/orchestrator/policy.rules.json`. The human-readable `policy.yaml` points to that canonical file and no longer duplicates action rules. Unknown actions are denied. Approval-controlled actions require an explicitly approved record bound to the exact action, target, policy version, plan ID, and plan digest. A trusted `verifyApproval` callback must validate that record.

The plan digest covers repository identity and default branch, detected languages and frameworks, the technology decision, task descriptions and context, dependencies, required capabilities, preferred harness, tools, and action targets. Object keys and set-like arrays are canonicalised before hashing. A change to routing or technology selection therefore changes the approval binding. The policy version is part of the digest.

The core does not itself authenticate humans or provide an identity provider. The new SQLite Approval Store accepts a trusted authentication callback, signs approved records with an Ed25519 key, checks expiry, prevents repeated state transitions, and checks current stored status to make revocation effective. It does not provision or rotate keys, provide distributed storage, or enforce OS-level permissions. The Execution Gate is the standard adapter invocation path: it revalidates plan digests, evaluates policy per action, verifies current approvals, resolves adapters by harness/capability contract, requires audit events, and executes sequentially. It is not a sandbox and cannot stop a host from directly invoking an adapter if the host exposes that adapter outside the gate. Executor adapters must re-check policy immediately before action and apply least-privilege controls. Until those adapters exist, policy results are decisions for integration code, not an execution security boundary.

## Interoperability

Use open interfaces where they fit, including MCP for tool/data connections and A2A for agent-to-agent communication. Keep task and resource contracts independent of these protocols. Provide API, CLI, and file-based access where useful.

## Architecture boundaries

Capabilities do not automatically require separate services or packages. Split them only when independent testing, reuse, deployment, or ownership justifies it.

Use versioned structured records before adopting a graph database. Model relationships explicitly and attach evidence, provenance, confidence, and verification time. Do not treat inferred relationships as verified facts.

## DEVKIT Hub and cross-repository control plane

The proposed Hub is a configured control plane that uses DEVKIT Core to register and coordinate explicitly authorised repositories. It is distinct from the reusable core and must not treat repository registration, organisation membership, or Hub access as permission to modify a target.

The target architecture includes a repository registry with stable provider IDs and observed commit baselines, a portfolio-level planner, per-repository policy and approval checks, isolated execution adapters, a durable operation ledger, and independent per-target verification. Cross-repository operations are not atomic; the system must preserve per-target outcomes and support safe resume rather than assuming global rollback.

**Current status:** this control plane is not implemented. Existing repo-scan, bootstrap templates, and GitHub App source do not provide repository portfolio management or remote control. See `docs/CROSS-REPOSITORY-OPERATIONS.md` for the proposed workflow, phases, trust boundaries, and unresolved choices.

## Agent operation and context export

The portable agent lifecycle, P0–P4 permission levels, multi-agent coordination, and completion rules are defined in `docs/AGENT-OPERATING-MODEL.md`. The automated Context Exporter is specified in `docs/CONTEXT-EXPORT-SPEC.md` but is not implemented. Canonical project state and work logs remain the current manual source of continuity.

## Bootstrap and distribution

A new project receives a small bootstrap payload. It points to this repository and explains how compatible agents find relevant resources and instructions.

A pointer is not automatic integration. The agent must support the local instruction file, have repository or network access, and follow instructions. The GitHub App source code is not deployed and cannot force an arbitrary agent to read remote content.

## Security and verification

Treat catalog metadata, source repositories, remote instructions, and retrieved external content as untrusted. Never execute tools during discovery. Pin versions, use least privilege, isolate execution, and require approval for high-risk actions.

An agent's completion statement is not proof. Use tests, diffs, logs, and task-specific verification evidence.
