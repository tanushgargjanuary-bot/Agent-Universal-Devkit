# DEVKIT Shared Policy Bundle v1

**Bundle version:** 1.0.0  
**Status:** Provisional baseline; review and test in each consumer before enforcing.  
**Sources:** DEVKIT repository governance, security policy, pre-commit checks, orchestration policy catalogue, repository hygiene checker, and the experimental AOC path-reservation implementation.

This bundle extracts reusable engineering checks into a versioned, copyable unit. It does not replace a repository's own security review, owner approval, branch protection, CI, or runtime authority.

## Contents

- \`manifest.yaml\`: immutable bundle identity, tool versions, source lineage and enforcement limits.
- \`.pre-commit-config.yaml\`: basic whitespace/format checks, YAML/JSON/TOML validation, private-key detection and the local Semgrep hook.
- \`.semgrep.yml\`: conservative patterns for shell execution, dynamic evaluation and command-execution APIs.
- \`deny.toml\`: SPDX license allowlist, dependency-version policy and registry/source restrictions for Rust workspaces.
- \`path-policy.yaml\`: repository-relative scope normalization, allow/deny semantics, reservations and protected-path review requirements.

## Pinned tools

- Semgrep CLI: \`1.189.0\`.
- cargo-deny: \`0.22.3\`.
- pre-commit-hooks: v5.0.0, pinned to commit \`cef0300fd0fc4d2a87a85fa2093c6b283ea36f4b\`.

Tool pins describe the baseline used to validate the bundle. Consumers should adopt updates through a reviewed bundle-version change, not by silently following floating tags.

## Use

From a consumer repository after copying or vendoring this version:

\`\`\`bash
python -m pip install 'semgrep==1.189.0'
cargo install cargo-deny --version 0.22.3 --locked
pre-commit install
pre-commit run --all-files
semgrep --validate --config policy-bundle/v1/.semgrep.yml
cargo deny check --config policy-bundle/v1/deny.toml
\`\`\`

The local pre-commit hook expects the pinned Semgrep CLI to be installed. The cargo-deny configuration applies only to Rust workspaces.

## Enforcement status and limitations

- The Semgrep rules are pattern-based review gates. They flag risky APIs; they are not a taint-analysis proof that data is attacker-controlled.
- The SPDX allowlist is intentionally conservative. A license not in the allowlist requires an explicit, documented review/exception. Do not add blanket copyleft approval to silence a finding.
- The path policy is declarative. DEVKIT's current SQLite AOC store contains a local path-normalization and reservation implementation, but the shared policy bundle is not yet a runtime enforcement adapter.
- Wildcard reservations are deliberately conservative. The current prototype treats wildcard overlap as a conflict rather than attempting an optimistic glob intersection.
- Protected-path declarations are policy inputs. They become effective only when a consumer's trusted gate enforces approvals before writes.
- These files do not authenticate a human, issue GitHub permissions, sandbox code, or prevent a host from bypassing its checks.

## Upstream policy sources

- \`docs/REPOSITORY-GOVERNANCE.md\`
- \`policies/SECURITY.md\`
- \`docs/REPOSITORY-HYGIENE-CHECKER.md\`
- \`core/orchestrator/policy.yaml\`
- \`core/orchestrator/policy.rules.json\`
- \`core/agent-coordination/src/store.js\` (legacy local reference implementation; deprecated for new integrations)
