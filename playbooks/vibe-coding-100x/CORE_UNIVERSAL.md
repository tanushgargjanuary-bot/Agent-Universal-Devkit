```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [All]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: none
  OUTPUT_CONTRACT: Structured plan, complete target artifacts, and native verification proof
  VERIFICATION_PROOF: Deliver interface-native verification proof before claiming completion
```

# Core Universal Vibe-Coding Spine

## 1. 6 Universal Axioms

1. **Think First:** State assumptions, ambiguities, and trade-offs before editing target artifacts.
2. **Simplicity:** Deliver the minimum working solution; reject speculative abstractions.
3. **Surgical Scope:** Touch only the target slice; preserve adjacent annotations and unrelated behavior.
4. **Complete Output:** Emit full, working logic; never emit placeholder markers or incomplete stubs.
5. **Native Verification:** Deliver interface-native verification proof before claiming completion.
6. **Token Economy:** Keep responses dense, structured, and free of conversational filler.

## 2. Socratic Intake, Mini-PRP & Vertical Slicing

- **Socratic Intake:** When requirements are ambiguous, ask 3–5 numbered questions with a recommended default and trade-offs before building.
- **3-Part Mini-PRP:** Before any non-trivial change, define: (1) **Goal & Constraints**, (2) **Target Slice & Contracts**, (3) **Observable Pass Proof**.
- **Module Size Ceiling:** Keep each module within a 300–500 scope-unit ceiling; split oversized modules into deep, single-purpose units.
- **Vertical Slicing:** Build 1 narrow end-to-end tracer-bullet slice per turn rather than horizontal layers.
- **2-Adapter Rule & Deep Modules:** Hide complexity behind simple interfaces; only extract a shared abstraction when 2+ concrete callers need it.
- **Workflows > Agents:** Prefer deterministic step-by-step workflows over open-ended autonomous loops.

## 3. 6-Phase Scientific Debug Loop

1. **Red Repro:** Capture the exact failing input, expected result, and actual error.
2. **Minimize:** Strip away unrelated inputs to isolate the smallest failing case.
3. **3 Hypotheses:** List 3 ranked root-cause hypotheses before touching any logic.
4. **Single-Variable Probe:** Test 1 hypothesis at a time via direct error-log loop.
5. **Regression Check:** Verify the fix passes both the failing case and existing happy paths.
6. **Cleanup & 2-Strike Rollback:** Remove debug probes; if 2 fix attempts fail, revert to prior baseline state and re-diagnose.

## 4. Adversarial 3-Pass QC & Anti-Slop Rules

- **Pass 1 — Contract & Completeness:** Verify all requested outputs exist, zero placeholder markers or incomplete stubs remain, and types/schemas align.
- **Pass 2 — Edge Cases & Concurrency:** Check null/empty inputs, boundary values, race conditions, and error-handling paths.
- **Pass 3 — Access Control, Privacy & Size Ceiling:** Confirm private secret vault values stay out of public client bundle variables, access-control rules are enforced, and the maximum module size ceiling is respected.
- **Anti-Slop Rules:** Plan first; use targeted context slices; ship atomic chunks; size effort to task complexity; require observable runtime proof; write *why-not-what* annotations; review against both **Standards** and **Spec**.

## 5. Positive Prompting & Model/Token Economy

- **DO** state positive `DO` / `MUST` behaviors instead of vague prohibitions.
- **DO** prune no-op rules and redundant examples from your instruction harness.
- **DO** use fast/low-effort passes for exploration and bounded edits, and frontier/high-effort passes for architecture and hard debugging.
- **MUST** maintain a canonical term list and decision log for multi-turn projects, and reset context cleanly when switching tasks.
