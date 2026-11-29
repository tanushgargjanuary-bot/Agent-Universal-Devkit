```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [07_nocode_builders]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: true, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: true }
  OPTIONAL_SKILL_PACK: none
  OUTPUT_CONTRACT: 7a Data Type + Privacy Rule + Click-Path Card OR 7b Node-Graph + Webhook JSON + Circuit-Breaker
  VERIFICATION_PROOF: Preview-mode test or single-run webhook test with expected payload and zero runaway loops
```

# Interface 07: No-Code Builders (App/DB & Automation Routers)

## 1. Environment Fence & Modes

- **7a. App/UI & DB Builders** (Bubble, FlutterFlow, Webflow, Retool): Visual property panels and database privacy rules; zero raw code files.
- **7b. Automation Routers** (Zapier, Make.com, n8n): Visual node-graphs, webhook JSON payloads, and task/credit limits.

## 2. Core Execution Loop

1. **7a — Data & Privacy First:** **MUST** define a `[Data Type + Privacy Rule]` table before building any UI screens.
2. **7a — GUI Click-Path Card:** **DO** output step-by-step `Panel -> Element -> Property -> Expression` instructions.
3. **7b — Node-Graph & Contract:** **DO** map `[Trigger]->[Filter]->[Transform]->[Action]->[Error Branch]` and define a sample `Webhook JSON Payload Contract` first.
4. **7b — Circuit-Breaker:** **MUST** include a loop/credit circuit-breaker (max iterations + deduplication key) on every router.

## 3. Native Verification Proof

- **7a:** Preview-mode test with 1 valid record and 1 unauthorized/empty record.
- **7b:** Single-run webhook test showing expected JSON payload and error-branch handling.

## 4. 2-Strike Rollback

- **Restore platform savepoint / disable workflow toggle** after 2 failed runs.

## 5. Graduation Trigger

- **Custom SDKs, complex relational queries, or high-volume compute needed -> export/rebuild in Browser App-Builder or IDE** (`02` or `03`).

## 6. Copy-Paste Prompt Cards

### Card 1: 7a Data Type + Privacy Rule + Click-Path
- **When to Use:** Building in Bubble, FlutterFlow, Webflow, or Retool.
- **Copy-Paste Prompt:** `DO define [Data Type + Privacy Rule] first, then give Panel -> Element -> Property -> Expression click-paths.`
- **Fill-In [BLANKS]:** `[APP_FEATURE], [USER_ROLES]`
- **Green-Light Check:** Privacy rule blocks unauthorized access in preview mode.

### Card 2: 7b Node-Graph + Webhook JSON + Circuit-Breaker
- **When to Use:** Building in Zapier, Make.com, or n8n.
- **Copy-Paste Prompt:** `DO output [Trigger]->[Filter]->[Transform]->[Action]->[Error Branch], sample Webhook JSON, and max-loop circuit-breaker.`
- **Fill-In [BLANKS]:** `[TRIGGER_EVENT], [ACTION_TARGET]`
- **Green-Light Check:** Single-run webhook test passes with deduplication key active.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Restore platform savepoint or disable the workflow toggle immediately.
```text
Help me build [GOAL] in my no-code builder.
Define the Data Type + Privacy Rule table (or Trigger->Filter->Action->Error Branch) first.
Give exact Panel -> Element -> Property click-paths and a preview test plan.
```
