```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [02_browser_app_builders]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: true, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: skills_universal.md
  OUTPUT_CONTRACT: 1 vertical slice per credit turn inside Do-Not-Touch file fence
  VERIFICATION_PROOF: Live preview click-test + zero browser console/network errors
```

# Interface 02: Browser App-Builders (Bolt, Lovable, v0, Replit)

## 1. Environment Fence & Modes

- **Live Preview DOM:** `PREVIEW_DOM: true` — you can inspect rendered UI, console logs, and network responses in the browser preview, but you do not have local terminal/worktree control.
- **Credit-Turn Economy:** Every prompt consumes builder credits; bundle changes into 1 clean vertical slice per turn.

## 2. Core Execution Loop

1. **MUST** lock DB schema + Row-Level Security (`RLS`) policies **before** generating any UI components.
2. **MUST** ban private secrets in `NEXT_PUBLIC_` / `VITE_` client environment variables; keep secrets server-side only.
3. **DO** wrap every prompt with a `Do-Not-Touch` file fence listing working files that must remain unchanged.
4. **DO** build 1 vertical slice per credit turn and feed back screenshots for visual layout fixes.

## 3. Native Verification Proof

- **Live preview click-test + zero browser console/network errors** across 1 valid input and 1 invalid/empty input.

## 4. 2-Strike Rollback

- **Revert to built-in version snapshot after 2 failed fixes**; never burn credits on a third blind retry.

## 5. Graduation Trigger

- **Export to Git before complex auth, webhooks, or custom backend workers** (graduate to `interfaces/03_ide_copilots_agents.md` or `interfaces/04_terminal_clis.md`).

## 6. Copy-Paste Prompt Cards

### Card 1: Schema + RLS Lock Before UI
- **When to Use:** Starting any new Bolt, Lovable, v0, or Replit app with data.
- **Copy-Paste Prompt:** `MUST define DB schema + RLS policies first. MUST keep private keys out of NEXT_PUBLIC_ and VITE_ client variables.`
- **Fill-In [BLANKS]:** `[TABLES], [AUTH_ROLES]`
- **Green-Light Check:** Schema + RLS applied and zero secrets in client env vars.

### Card 2: Credit-Safe Slice with Do-Not-Touch Fence
- **When to Use:** Adding a feature without breaking working pages.
- **Copy-Paste Prompt:** `DO build only [SLICE]. MUST NOT modify [DO_NOT_TOUCH_FILES]. Verify in live preview with zero console errors.`
- **Fill-In [BLANKS]:** `[SLICE], [DO_NOT_TOUCH_FILES]`
- **Green-Light Check:** Live preview click-test passes with zero console/network errors.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Restore Version Snapshot immediately after 2 failed fixes.
```text
Build 1 small vertical slice for [GOAL].
Lock database schema and RLS rules first, and keep secrets out of client variables.
Do not touch working files outside this slice; confirm preview has zero console errors.
```
