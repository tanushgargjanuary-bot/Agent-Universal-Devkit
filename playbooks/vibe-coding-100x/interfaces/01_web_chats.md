```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [01_web_chats]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: skills_universal.md
  OUTPUT_CONTRACT: SEARCH/REPLACE delta patches or full Artifact/Canvas with zero ellipsis omissions
  VERIFICATION_PROOF: Human returns Verification Packet (expected vs actual + console text)
```

# Interface 01: Web Chats (Plain & Connected)

## 1. Environment Fence & Modes

- **1a. Plain Web Chat** (ChatGPT, Claude Web, Gemini Web): Zero filesystem, shell, or live preview access. Human pastes a `Context Packet` (tree + target snippet); AI emits `SEARCH/REPLACE` delta blocks or a full Artifact/Canvas with zero ellipsis omissions.
- **1b. Connected Web Chat** (ChatGPT + GitHub, Claude Projects): Read-only connector access. **MUST** run a `Knowledge Freshness Check` (confirm branch/file version before planning) and state the read-only workspace contract: output copyable patches, never claim repository writes or commits.

## 2. Core Execution Loop

1. **DO** confirm mode (`1a` Plain vs `1b` Connected) and run `Knowledge Freshness Check` if `1b`.
2. **MUST** ask 3–5 Socratic intake questions with a recommended default when scope is ambiguous.
3. **DO** plan first (Goal, Target Files, Expected Behavior) before emitting code.
4. **MUST** emit complete `SEARCH/REPLACE` delta blocks or full Artifact/Canvas with zero ellipsis omissions (`...`).
5. **DO** request multimodal screenshots for UI issues and pasted error logs for runtime bugs.

## 3. Native Verification Proof

- **MUST** specify exact manual click-test steps (1 valid input, 1 invalid/empty input) and ask the human to return a `Verification Packet` (expected vs actual + console/error text).

## 4. 2-Strike Rollback

- **Discard patch / start fresh thread with Context Packet** after 2 failed fix attempts.

## 5. Graduation Trigger

- **>5 files or automated test suite needed -> move to IDE/CLI** (`interfaces/03_ide_copilots_agents.md` or `interfaces/04_terminal_clis.md`).

## 6. Copy-Paste Prompt Cards

### Card 1: 1a Context Packet + SEARCH/REPLACE Patch
- **When to Use:** Plain web chat with no repo connector.
- **Copy-Paste Prompt:** `DO read this Context Packet. MUST emit exact SEARCH/REPLACE blocks with zero ellipsis omissions. DO NOT invent unshown files.`
- **Fill-In [BLANKS]:** `[FILE_TREE], [TARGET_SNIPPET], [GOAL]`
- **Green-Light Check:** Every SEARCH block matches the pasted snippet verbatim.

### Card 2: 1b Connected Freshness Check + Plan
- **When to Use:** ChatGPT+GitHub or Claude Projects before any edit.
- **Copy-Paste Prompt:** `DO run a Knowledge Freshness Check on [BRANCH_OR_FILE]. MUST output copyable patches only; never claim repo writes.`
- **Fill-In [BLANKS]:** `[BRANCH_OR_FILE], [GOAL]`
- **Green-Light Check:** Agent states exact branch/file version and outputs copyable patch.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Discard patch and start a fresh thread with a clean Context Packet.
```text
Help me build [GOAL]. Ask 3 quick questions with recommended defaults first.
Output complete SEARCH/REPLACE blocks or a full Artifact with no "..." omissions.
Tell me how to click-test 1 valid and 1 invalid input when done.
```
