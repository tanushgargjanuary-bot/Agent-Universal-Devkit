```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [03_ide_copilots_agents]
  CAPABILITIES: { FS_RW: true, SHELL: true, GIT: true, PREVIEW_DOM: true, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: skills_universal.md + skills_agentic_fs.md
  OUTPUT_CONTRACT: Hunk-by-hunk diff + IDE terminal test/lint pass
  VERIFICATION_PROOF: IDE terminal test/typecheck exit 0 + live preview DOM check
```

# Interface 03: IDE Copilots & Agents (Cursor, Windsurf, Copilot, Antigravity)

## 1. Environment Fence & Modes

- **3-Mode Routing Matrix:**
  - `Tab`: Single-line or small-block inline completion.
  - `Chat`: `@file` Q&A, Mini-PRP planning, and architectural review.
  - `Agent / Composer`: Multi-file PRP execution + IDE terminal verification.
- **Rule Scoping:** Keep `.mdc` / `.cursorrules` glob-scoped and `<=100L` per rule file.

## 2. Core Execution Loop

1. **DO** write a 3-part Mini-PRP (Goal, Target Files, Verification) in `Chat` before launching `Agent`.
2. **MUST** keep modules within the 300–500 line ceiling; enforce deep TypeScript modules (e.g., `dependency-cruiser` boundaries).
3. **DO** use MCP docs/checkpoints for external libraries instead of guessing APIs.
4. **MUST** require hunk-by-hunk diff approval before accepting Composer/Agent edits.
5. **DO** run a screenshot-to-DOM repair loop for visual/UI regressions.

## 3. Native Verification Proof

- **IDE terminal test/typecheck exit 0** + **live preview DOM/screenshot check** on affected routes.

## 4. 2-Strike Rollback

- **Reject diff / IDE local history / `git restore`** after 2 failed fix attempts.

## 5. Graduation Trigger

- **Multi-worktree parallel batch or headless CI script -> Terminal CLI** (`interfaces/04_terminal_clis.md`).

## 6. Copy-Paste Prompt Cards

### Card 1: Chat @file Mini-PRP
- **When to Use:** Planning a multi-file change in IDE Chat before Agent mode.
- **Copy-Paste Prompt:** `DO read @[TARGET_FILE]. MUST write a 3-part Mini-PRP (Goal, Target Files, Verification) under 500 lines per module.`
- **Fill-In [BLANKS]:** `[TARGET_FILE], [GOAL]`
- **Green-Light Check:** Mini-PRP approved before any Composer/Agent file write.

### Card 2: Agent Screenshot-to-DOM + Diff Gate
- **When to Use:** Fixing UI or multi-file logic in Agent/Composer mode.
- **Copy-Paste Prompt:** `DO implement [SLICE], run tests in IDE terminal, and pause for hunk-by-hunk diff approval.`
- **Fill-In [BLANKS]:** `[SLICE], [TEST_CMD]`
- **Green-Light Check:** Terminal test/typecheck exits 0 and all diff hunks reviewed.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Reject diff, use IDE local history, or run `git restore`.
```text
Read @[TARGET_FILE] and propose a 3-part Mini-PRP for [GOAL].
Wait for my approval, then implement in small hunks and run tests in the IDE terminal.
Pause for hunk-by-hunk diff review before finalizing.
```
