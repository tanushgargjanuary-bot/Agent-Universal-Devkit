```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [01_web_chats, 02_browser_app_builders, 03_ide_copilots_agents, 04_terminal_clis, 06_api_custom_gpts]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: none
  OUTPUT_CONTRACT: 9 tool-free universal skills applied in deterministic stacking order
  VERIFICATION_PROOF: Zero tool-specific leakage and all 3-step protocols followed
```

# Universal Tool-Free Skills (9 Core Packs)

## 1. 9 Tool-Free Skills

### 1. `spec-to-plan`
- **Trigger:** Any request spanning >1 module or ambiguous requirements.
- **Trap:** Jumping straight to implementation causes scope drift and wasted turns.
- **Protocol:** (1) Ask 3–5 Socratic questions with defaults; (2) Write a 3-part execution plan (Goal, Target Slice, Observable Pass Proof); (3) Get confirmation before editing target artifacts.

### 2. `systematic-debugging`
- **Trigger:** Any runtime error, failed check, or unexpected behavior.
- **Trap:** Guessing fixes without reproducing the bug compounds the defect.
- **Protocol:** (1) Capture exact red repro + minimize input; (2) Rank 3 hypotheses; (3) Probe 1 variable at a time via direct error-log loop; revert to prior baseline state after 2 failed fixes.

### 3. `live-docs-grounding`
- **Trigger:** Using any external library, SDK, or framework API.
- **Trap:** Relying on stale training memory invents deprecated or non-existent signatures.
- **Protocol:** (1) Check project manifest, installed dependency types, or external doc lookup; (2) Verify exact signature and version; (3) Never guess unverified parameters.

### 4. `anti-ai-slop-ui`
- **Trigger:** Building or modifying any user-facing UI or layout.
- **Trap:** Generic gradients, inconsistent spacing, and unstyled raw elements look like AI slop.
- **Protocol:** (1) Use consistent design tokens and accessible component primitives; (2) Enforce clear visual hierarchy and responsive spacing; (3) Verify empty, loading, and error states.

### 5. `triple-pass-audit`
- **Trigger:** Before declaring any non-trivial task complete.
- **Trap:** Single-pass self-review misses edge cases and security gaps.
- **Protocol:** (1) Pass 1: Contract & completeness; (2) Pass 2: Edge cases, nulls, & concurrency; (3) Pass 3: Access-control rules, privacy, & maximum module size ceiling.

### 6. `no-placeholders`
- **Trigger:** Emitting any code, schema, or configuration block.
- **Trap:** Leaving placeholder markers or incomplete stubs breaks downstream callers.
- **Protocol:** (1) Emit complete, runnable logic; (2) Never use ellipsis (`...`) to skip unchanged lines in full outputs; (3) Implement every declared branch or fail closed.

### 7. `api-type-integrity`
- **Trigger:** Defining or consuming any API, webhook, or data boundary.
- **Trap:** Using untyped wildcards hides schema mismatches until runtime.
- **Protocol:** (1) Define explicit request/response contracts; (2) Enforce a runtime boundary validator at every external boundary; (3) Return structured error objects on invalid input.

### 8. `secret-guardrails`
- **Trigger:** Handling API keys, tokens, credentials, or user PII.
- **Trap:** Exposing secrets in public client bundle variables or logs causes immediate compromise.
- **Protocol:** (1) Keep secrets in a private secret vault; (2) Enforce public-exposure exclusion rules; (3) Never echo raw credentials in outputs or client responses.

### 9. `token-economy`
- **Trigger:** Every turn across all interfaces.
- **Trap:** Verbose preambles, redundant context, and unpruned history exhaust context budgets.
- **Protocol:** (1) State positive `DO`/`MUST` rules; (2) Request only the target slice; (3) Omit conversational filler and reset context cleanly on task switches.

## 2. Skill Stacking Order

- **Standard Order:** `spec-to-plan -> live-docs-grounding -> api-type-integrity -> no-placeholders -> triple-pass-audit`
