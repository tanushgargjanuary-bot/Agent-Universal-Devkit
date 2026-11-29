```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [03_ide_copilots_agents, 04_terminal_clis]
  CAPABILITIES: { FS_RW: true, SHELL: true, GIT: true, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: none
  OUTPUT_CONTRACT: Agentic filesystem, git, verification, and slash-command protocols
  VERIFICATION_PROOF: All referenced CLI/IDE commands executed with exit code 0
```

# Agentic Filesystem, Git & CLI Skills

## 1. Core FS, Git & Verification Skills (2, 4, 5, 6, 7, 10, 12)

### Skill 2: `tdd-loop`
- **Trigger:** Implementing any new function, bug fix, or refactor.
- **Trap:** Writing implementation first leads to untestable code and false confidence.
- **Protocol:** (1) Write a failing test (Red); (2) Run test runner to confirm failure; (3) Write minimal code to pass (Green); (4) Refactor and re-run to confirm exit code 0.

### Skill 4: `subagent-dispatch`
- **Trigger:** >=3 independent research or disjoint write domains.
- **Trap:** Running everything sequentially in one context bloats tokens and slows execution.
- **Protocol:** (1) Define clear scope and output contract per subagent; (2) Dispatch in parallel; (3) Synthesize results; (4) Verify combined output in main workspace.

### Skill 5: `git-guardrails`
- **Trigger:** Any multi-file edit, refactor, or branch operation.
- **Trap:** Editing `main` directly without checkpoints makes rollback painful.
- **Protocol:** (1) Isolate risky work in a `git worktree` or feature branch; (2) Inspect `git diff` before staging; (3) Never force-push or rewrite shared history; (4) Use `git restore` after 2 failed fixes.

### Skill 6: `context-compaction`
- **Trigger:** Context usage reaches ~40% or switching between major subtasks.
- **Trap:** Pushing to 90% context causes model amnesia and rule-following decay.
- **Protocol:** (1) Write crisp handoff state (done, files, next steps); (2) Run `/compact` or `/clear`; (3) Re-anchor on the active `PLAN.md` or `STATE.md`.

### Skill 7: `browser-testing`
- **Trigger:** Verifying any web UI, form, or client-side flow.
- **Trap:** Assuming "build succeeded" means the UI works in a real browser.
- **Protocol:** (1) Start local server; (2) Run Playwright/headless check or inspect DOM + console; (3) Verify 1 valid and 1 invalid flow; (4) Capture zero console/network errors.

### Skill 10: `pr-creation`
- **Trigger:** Preparing completed, verified work for review or merge.
- **Trap:** Opening PRs with unverified tests or vague descriptions wastes reviewer time.
- **Protocol:** (1) Run full test/lint/typecheck suite; (2) Review `git diff` for stray debug code; (3) Summarize what changed, why, and exact verification proof.

### Skill 12: `db-schema-hygiene`
- **Trigger:** Any database schema change, migration, or RLS policy update.
- **Trap:** Destructive column drops or missing RLS policies cause data loss or leaks.
- **Protocol:** (1) Use a **3-phase migration** (expand -> backfill -> contract); (2) Verify RLS/access policies; (3) Test rollback path before applying to production.

## 2. Terminal, Meta-Rule & CLI Skill Variants (14, 18 + CLI 1, 3, 8, 16)

### Skill 14: `terminal-hygiene`
- **Trigger:** Running shell commands in IDE terminal or CLI.
- **Protocol:** Chain dependent commands with `&&`, bound output with `head`/`Select-Object -First`, and guard destructive commands with `PreToolUse` hooks.

### Skill 18: `meta-skill-creator`
- **Trigger:** Repeating the same multi-step workflow or correction across sessions.
- **Protocol:** Distill into a concise `<100L` `SKILL.md` with positive `DO`/`MUST` rules, trigger condition, and verification step.

### CLI Variants of Universal Skills (1, 3, 8, 16)

- **CLI-1 (`spec-to-plan`):** Write `PLAN.md` / `TASKS.md` in repo; get approval before mutating files.
- **CLI-3 (`systematic-debugging`):** Capture exact terminal stderr + exit code; probe with `git bisect` or targeted test runs; `git restore` after 2 failed fixes.
- **CLI-8 (`live-docs-grounding`):** Query `package.json`, `node_modules/**/*.d.ts`, `<cli> --help`, or Context7 MCP before writing library calls.
- **CLI-16 (`secret-guardrails`):** Keep secrets in `.env*`, verify `.gitignore` excludes `.env*`, and never print env vars to stdout.

## 3. Pocock Slash Commands

- `/grill-me`: Interactive frontier interview asking 3–5 architectural questions with recommended defaults before planning.
- `/wayfinder`: Map the codebase entry points, boundaries, and test commands before editing.
- `/tdd`: Enforce strict Red-Green-Refactor vertical tracer-bullet slicing.
- `/code-review`: Two-axis review checking both **Standards** (simplicity, deep modules) and **Spec** (acceptance criteria).
- `/retro`: Post-task retrospective distilling lessons into thin `AGENTS.md` / `SKILL.md` pointers.
- `/handoff`: Write a crisp `STATE.md` / `.session.log` checkpoint before `/compact` or ending a session.
