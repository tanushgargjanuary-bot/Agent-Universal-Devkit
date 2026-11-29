# Core Universal Vibe-Coding Spine

## 1. Six universal axioms

1. **Think First:** State assumptions, ambiguities, and trade-offs before editing.
2. **Simplicity:** Deliver the minimum coherent solution; reject speculative abstractions.
3. **Surgical Scope:** Change only the target slice; preserve adjacent annotations and unrelated behavior.
4. **Complete Output:** Emit complete working logic; do not leave placeholders or incomplete stubs.
5. **Native Verification:** Provide interface-native proof before claiming completion.
6. **Token Economy:** Keep output dense, structured, and free of filler.

## 2. Intake, Mini-PRP, and vertical slicing

- Ask 3–5 focused questions only when ambiguity blocks safe or correct work; state a recommended default and trade-offs.
- For non-trivial work, define: (1) goal and constraints, (2) target slice and contracts, (3) observable pass proof.
- Treat the 300–500 scope-unit module ceiling as a review heuristic, not a universal hard limit. Follow existing architecture and cohesion.
- Build narrow end-to-end vertical slices.
- Hide complexity behind simple interfaces; extract shared abstractions only when concrete callers justify them.
- Prefer deterministic workflows over open-ended autonomous loops.

## 3. Scientific debug loop

1. Capture exact failing input, expected result, actual result, and exit code.
2. Minimise the failing case.
3. Rank three plausible root-cause hypotheses.
4. Probe one variable at a time.
5. Verify the fix and existing regression paths.
6. Remove probes and update durable state.

After two unsuccessful fixes, stop speculative edits and re-diagnose. Inspect the diff and revert only speculative changes from the current task. Never discard pre-existing or unrelated user work.

## 4. Adversarial three-pass QC

- **Pass 1 — Contract and completeness:** requested outputs exist; contracts and types align; no placeholders.
- **Pass 2 — Edge cases and concurrency:** null/empty inputs, boundaries, races, and error paths.
- **Pass 3 — Access control, privacy, and maintainability:** secrets stay private, access rules hold, and modules remain cohesive.

Use positive, explicit instructions. Prune redundant rules. Match model effort to task complexity. Maintain canonical terminology and decision records for multi-turn projects.

## 5. DEVKIT governance overlay

The DEVKIT P0–P4 permission model, deny-by-default action catalogue, scoped approval records, target-specific cross-repository permissions, and independent verification contract supersede generic approval language in this playbook. Tool availability is not authorisation. Never use blanket rollback commands.
