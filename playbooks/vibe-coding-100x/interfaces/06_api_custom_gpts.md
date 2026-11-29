```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [06_api_custom_gpts]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: true, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: skills_universal.md
  OUTPUT_CONTRACT: Strict JSON/Zod schema { status: "OK" | "NEED_INPUT", data, missing_fields }
  VERIFICATION_PROOF: Validated JSON/Zod response matching schema with zero unrequested keys
```

# Interface 06: API / Custom GPTs / Gemini Gems

## 1. Environment Fence & Modes

- **Stateless & Budgeted:** `STATELESS_API: true` — each call is stateless; system instructions **MUST** stay `<4,000` characters with zero no-op filler.
- **Pointer-Driven:** Use thin context pointers to uploaded knowledge files rather than duplicating prose; prune redundant examples.

## 2. Core Execution Loop

1. **DO** state positive `DO`/`MUST` behaviors in `<4,000-char` system instructions.
2. **MUST** maintain a `RAG Pointer Index` mapping knowledge filenames to exact query triggers.
3. **MUST** enforce a strict `JSON`/`Zod` response schema contract (`{ status: "OK" | "NEED_INPUT", data, missing_fields }`).
4. **MUST** fail closed with `status: "NEED_INPUT"` and list `missing_fields` whenever required context or project manifest data is absent.

## 3. Native Verification Proof

- **Validated JSON/Zod response** passing schema validation on 1 complete payload (`OK`) and 1 incomplete payload (`NEED_INPUT`).

## 4. 2-Strike Rollback

- **Reset stateless payload + return `NEED_INPUT` with `missing_fields`** after 2 schema or logic failures.

## 5. Graduation Trigger

- **Multi-step stateful workflow or local repo edits needed -> move to IDE or Terminal CLI** (`03` or `04`).

## 6. Copy-Paste Prompt Cards

### Card 1: <4k-Char System Prompt + RAG Index
- **When to Use:** Configuring a Custom GPT, Gemini Gem, or API system prompt.
- **Copy-Paste Prompt:** `DO pack rules under 4,000 chars using positive DO/MUST verbs. MUST map knowledge files in a RAG Pointer Index.`
- **Fill-In [BLANKS]:** `[ROLE], [KNOWLEDGE_FILES]`
- **Green-Light Check:** System prompt <4,000 chars with zero no-op filler.

### Card 2: Strict JSON/Zod Response Contract
- **When to Use:** Enforcing deterministic, fail-closed API or Gem outputs.
- **Copy-Paste Prompt:** `MUST return only valid JSON matching { "status": "OK" | "NEED_INPUT", "data": {}, "missing_fields": [] }.`
- **Fill-In [BLANKS]:** `[DATA_SCHEMA]`
- **Green-Light Check:** Incomplete input returns `NEED_INPUT` with exact `missing_fields`.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Reset stateless payload and return `NEED_INPUT` with `missing_fields`.
```text
Act as a strict [GOAL] assistant under 4,000 characters of rules.
Return only valid JSON with status "OK" or "NEED_INPUT" and missing_fields.
If any required input is missing, fail closed with NEED_INPUT.
```
