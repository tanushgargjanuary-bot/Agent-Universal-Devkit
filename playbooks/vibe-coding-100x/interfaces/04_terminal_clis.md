```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [04_terminal_clis]
  CAPABILITIES: { FS_RW: true, SHELL: true, GIT: true, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: skills_universal.md + skills_agentic_fs.md
  OUTPUT_CONTRACT: Tested code diff + clean git status + exit code 0 proof
  VERIFICATION_PROOF: Test runner + linter + typecheck exit code 0
```

# Interface 04: Terminal CLIs (Claude Code, Codex, Gemini CLI, OpenCode)

## 1. Environment Fence & Modes

- **Why Terminal-Native (IndyDevDan):** Terminal CLIs expose real filesystem, shell, and `git` state directly, enabling deterministic TDD, `git worktree` isolation, and automated verification without copy-paste friction.
- **Cross-CLI Harness:** Maintain thin root pointers (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`) rather than bloated `MEMORY.md` dumps; prune unused tools/MCPs.
- **Effort-Tier Table:**
  - `Low`: Exploration, bounded single-file edits, grep/read lookups.
  - `High`: Architecture design, multi-file refactors, hard debugging.

## 2. Core Execution Loop

1. **DO** isolate parallel or risky work in a `git worktree`.
2. **MUST** run TDD (Red -> Green -> Refactor) and guard destructive shell calls with a `PreToolUse` safety hook.
3. **DO** compact/reset context at `40%` capacity (`/compact` or `/clear`) with a crisp handoff state.
4. **DO** run `/retro` after complex sessions to capture lessons into thin rules.

## 3. Native Verification Proof

- **Test runner + linter + typecheck exit code 0** observed in terminal output after the final edit.

## 4. 2-Strike Rollback

- **`git diff` + `git restore` / `git checkout` after 2 failed fixes**; never stack speculative patches.

## 5. Graduation Trigger

- **Visual DOM/layout debugging needed -> open in IDE** (`interfaces/03_ide_copilots_agents.md`).

## 6. Copy-Paste Prompt Cards

### Card 1: Cross-CLI Harness Bootstrap
- **When to Use:** Initializing or auditing a CLI repo (`AGENTS.md`/`CLAUDE.md`/`GEMINI.md`).
- **Copy-Paste Prompt:** `DO keep AGENTS.md/CLAUDE.md/GEMINI.md as thin pointers (<80L). MUST use Low effort for exploration and High for design.`
- **Fill-In [BLANKS]:** `[REPO_GOAL], [TEST_CMD]`
- **Green-Light Check:** Thin harness committed and unused MCP/tools pruned.

### Card 2: Worktree TDD + 40% Checkpoint
- **When to Use:** Implementing a feature or fix in a terminal CLI.
- **Copy-Paste Prompt:** `DO isolate in a git worktree, run Red-Green-Refactor TDD, and /compact at 40% context with exact verification proof.`
- **Fill-In [BLANKS]:** `[BRANCH_NAME], [TEST_CMD]`
- **Green-Light Check:** Test runner + linter + typecheck exit code 0.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Run `git diff` and `git restore` / `git checkout` after 2 failed fixes.
```text
Work in an isolated branch/worktree to build [GOAL].
Write a failing test first, implement the minimal fix, and show exit code 0 proof.
Stop after 2 failed attempts and revert cleanly.
```
