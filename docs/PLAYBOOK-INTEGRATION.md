# Vibe Coding 100X — DEVKIT Integration Contract

**Status:** Integration policy published. The supplied 12-file source package remains the authoritative content to import; this contract defines how it is governed inside DEVKIT.

## Canonical location and entry points

The modular package belongs at `playbooks/vibe-coding-100x/` with its original 12 filenames and directory layout preserved:

- `PLAYBOOK_ROUTER.md`
- `HUMAN_QUICKSTART.md`
- `CORE_UNIVERSAL.md`
- `interfaces/01_web_chats.md` through `interfaces/07_nocode_builders.md`
- `skills/skills_universal.md`
- `skills/skills_agentic_fs.md`

The router and core are the machine entry points. Human users start at the quickstart. The two existing VIBE-CODING playbook paths are compatibility pointers, not competing standards. The old monolithic master reference is retired from active instruction loading; retain historical material only as clearly labelled archive/reference where needed.

## Governance precedence

Apply the following precedence, from highest to lowest:

1. Applicable law, platform safety constraints, and explicit owner instructions.
2. Target repository's security policy, permissions, governance level, and project-specific instructions.
3. DEVKIT's P0–P4 Agent Operating Model, policy engine, approval store, and execution gate.
4. This modular playbook's universal core and exactly one best-fit interface guide.
5. Optional skill packs when their trigger and environment prerequisites match.

The playbook does not grant authority. A skill, CLI, subagent, browser, or connector being available does not authorise its use.

## Capability routing reconciliation

The supplied seven-row table is not exhaustive: hybrid environments and partial capability combinations are common. Treat its rows as canonical presets, not a total truth table.

- Evaluate capabilities independently from actual tool availability and current permissions.
- Select the interface whose workflow best matches the primary interaction surface.
- For hybrid IDE+terminal agents, select `03_ide_copilots_agents.md` as the primary interface and load terminal-specific procedures from the agentic-FS skill pack only when needed.
- For terminal-first agents, select `04_terminal_clis.md`.
- For an environment with file read/write but no shell or Git, do not misroute to a web-only profile; use the closest interface and explicitly record unavailable operations.
- If no row matches, use the closest safe interface, mark the route as a fallback, and do not claim a router exact-match proof.
- Never select an interface based on assumed capability. Confirm capabilities from the active harness.

Fallback order: (1) voice-only -> 05; (2) stateless API -> 06; (3) no-code GUI -> 07; (4) filesystem + shell + Git + preview -> 03; (5) filesystem + shell + Git without preview -> 04; (6) preview without filesystem/shell/Git -> 02; (7) otherwise -> 01. For partial filesystem/shell/Git combinations that do not match a preset, use 03 if an IDE agent is the primary surface, otherwise 04 if terminal-first; document unavailable capabilities and never assume they exist. For hybrids, choose the interface matching the primary interaction surface and consult other interface procedures only for discrete operations. Exactly one primary interface is loaded at a time.

## Module size and rollback reconciliation

The playbook's 300–500 scope-unit ceiling is a review heuristic, not a hard universal file-size limit. Apply existing project architecture and module cohesion. Split only when it improves responsibility boundaries and maintainability.

The playbook's two-strike rollback is a debugging stop condition, not permission to run blanket restore/checkout commands. Before rollback, inspect the diff and preserve user changes. Revert only speculative edits created by the current task. Never discard unrelated, uncommitted, or pre-existing work.

## Skill loading reconciliation

Nine universal skills are defined. Their triggers govern whether they apply; the five-item standard stack is a baseline sequence, not an exhaustive list. Use:

- Always: `token-economy`.
- On multi-module/ambiguous work: `spec-to-plan`.
- On external APIs/frameworks: `live-docs-grounding`.
- On API/data boundaries: `api-type-integrity`.
- On emitted code/config: `no-placeholders`.
- On UI work: `anti-ai-slop-ui`.
- On secrets/PII: `secret-guardrails`.
- On failures: `systematic-debugging`.
- Before non-trivial completion: `triple-pass-audit`.

Use `skills_agentic_fs.md` only when filesystem, shell, Git, or browser automation capabilities are actually present and permitted.

## Approval and verification

The playbook's intent/privacy/click-test gates are useful quality checks. They do not replace DEVKIT governance:

- DEVKIT P0–P4 risk classification and action catalogue decide authority.
- Target-specific scoped approvals remain mandatory for gated actions.
- Unknown actions and unknown permissions fail closed.
- Native verification proof is required, and DEVKIT's independent evidence/verification record remains authoritative.
- A human click-test is appropriate for user-facing flows; it is not a substitute for automated tests, security checks, or independent verification where those apply.

## Continuity mapping

Map playbook-local names to repository records:

| Playbook term | DEVKIT canonical record |
|---|---|
| `PLAN.md` / `TASKS.md` | Task plan in the project's established planning location |
| `STATE.md` | `docs/PROJECT-STATE.md` or established handoff record |
| `/compact` / `/handoff` | Harness-specific context operation plus durable project-state/work-log update |
| `/retro` | Record reusable lessons in the canonical instructions/skill location after review |

Do not create parallel state files when the project already has canonical continuity records.

## Source-specific portability correction

The supplied router's local Windows `file:///C:/Users/.../HUMAN_QUICKSTART.md` link is machine-specific. Replace it with a relative link to `HUMAN_QUICKSTART.md` after importing the source files. Do not preserve personal machine paths in canonical documentation.
