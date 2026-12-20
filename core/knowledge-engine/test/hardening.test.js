import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  selectKnowledge,
  validateKnowledgeContent,
  validateKnowledgeRegistry
} from "../src/index.js";
import {
  validateApprovalAttestation,
  validatePullRequestApproval
} from "../src/approval.js";

function baseDraft(id = "item.one", overrides = {}) {
  return {
    id,
    title: "Item " + id,
    kind: "algorithm",
    path: `knowledge/${id}.md`,
    version: "1.0.0",
    status: "draft",
    domains: ["algorithms"],
    tags: ["graph"],
    prerequisites: [],
    related: [],
    limitations: [],
    activation: { any_tags: ["graph"], any_phrases: [] },
    ...overrides
  };
}

function makeApproved(id = "approved.one", content = "# Verified\n", overrides = {}) {
  const digest = createHash("sha256").update(content, "utf8").digest("hex");
  return baseDraft(id, {
    status: "approved",
    review: {
      approved_by: "trusted-reviewer",
      approved_at: "2026-11-10T00:04:00Z",
      reviewed_version: "1.0.0",
      content_sha256: digest,
      approval_pr: 42,
      approval_review_id: 9001,
      approval_commit: "a".repeat(40),
      sources: [{ title: "Ref", url: "https://example.com/ref", purpose: "Verification" }]
    },
    ...overrides
  });
}

test("rejects backslash traversal, null bytes, dot segments, and double slashes in paths", () => {
  const badPaths = [
    "knowledge\\..\\secrets.md",
    "knowledge/sub\\file.md",
    "knowledge/evil\0.md",
    "knowledge/./item.md",
    "knowledge//item.md",
    "knowledge/../item.md",
    "other/item.md",
    "knowledge/item.txt"
  ];
  for (const badPath of badPaths) {
    assert.throws(
      () => validateKnowledgeRegistry({ items: [baseDraft("item.bad", { path: badPath })] }),
      /Unsafe or invalid knowledge path/,
      "Expected rejection for path: " + JSON.stringify(badPath)
    );
  }
});

test("rejects null, primitive, and blank review.sources entries without throwing TypeError", () => {
  const badSourcesCases = [
    [null],
    ["https://example.com"],
    [{ title: "   ", url: "https://example.com", purpose: "Verify" }],
    [{ title: "Ref", url: 123, purpose: "Verify" }],
    [{ title: "Ref", url: "https://example.com", purpose: "" }]
  ];
  for (const sources of badSourcesCases) {
    const approved = makeApproved("approved.bad-source");
    approved.review.sources = sources;
    assert.throws(
      () => validateKnowledgeRegistry({ items: [approved] }),
      /needs reviewer/,
      "Expected validation error for sources: " + JSON.stringify(sources)
    );
  }
});

test("rejects invalid approved metadata fields and non-lowercase SHA-256 digests", () => {
  const cases = [
    { approved_at: "not-a-date" },
    { reviewed_version: "2.0.0" },
    { content_sha256: "A".repeat(64) },
    { content_sha256: "abc123" },
    { approval_pr: 0 },
    { approval_review_id: -1 },
    { approval_commit: "short" }
  ];
  for (const patch of cases) {
    const approved = makeApproved("approved.meta");
    approved.review = { ...approved.review, ...patch };
    assert.throws(
      () => validateKnowledgeRegistry({ items: [approved] }),
      /needs reviewer|Invalid approval date/
    );
  }
  assert.throws(
    () => validateKnowledgeRegistry({ items: [baseDraft("Upper")] }),
    /Invalid knowledge ID/
  );
  assert.throws(
    () => validateKnowledgeRegistry({ items: [baseDraft("a", { path: "knowledge/same.md" }), baseDraft("b", { path: "knowledge/same.md" })] }),
    /Duplicate knowledge path/
  );
});

test("rejects self-cycles and 3-node prerequisite cycles while allowing related cycles", () => {
  assert.throws(
    () => validateKnowledgeRegistry({ items: [baseDraft("a", { prerequisites: ["a"] })] }),
    /prerequisite cycle/
  );
  assert.throws(
    () => validateKnowledgeRegistry({
      items: [
        baseDraft("a", { prerequisites: ["b"] }),
        baseDraft("b", { prerequisites: ["c"] }),
        baseDraft("c", { prerequisites: ["a"] })
      ]
    }),
    /prerequisite cycle/
  );
  const relatedCycle = validateKnowledgeRegistry({
    items: [
      baseDraft("a", { related: ["b"] }),
      baseDraft("b", { related: ["a"] })
    ]
  });
  assert.equal(relatedCycle.valid, true);
});

test("rejects tampered approved content and invalid content readers", () => {
  const content = "# Exact bytes\nLine 2\n";
  const item = makeApproved("approved.digest", content);
  assert.throws(
    () => validateKnowledgeContent({ items: [item] }, () => "# Exact bytes\r\nLine 2\r\n"),
    /digest mismatch/
  );
  assert.throws(
    () => validateKnowledgeContent({ items: [item] }, () => null),
    /must return text/
  );
  assert.throws(
    () => validateKnowledgeContent({ items: [item] }, "not-a-function"),
    /must be a function/
  );
});

test("validateApprovalAttestation rejects Bot reviewers and malformed attestation evidence", () => {
  const item = makeApproved("approved.attest");
  const pullRequest = {
    number: 42,
    state: "closed",
    merged: true,
    merged_at: "2026-11-10T00:05:00Z",
    base: { ref: "main" },
    head: { sha: "a".repeat(40), repo: { full_name: "owner/repo" } },
    user: { login: "author" }
  };
  const review = {
    id: 9001,
    state: "APPROVED",
    commit_id: "a".repeat(40),
    submitted_at: "2026-11-10T00:04:00Z",
    author_association: "COLLABORATOR",
    user: { login: "trusted-reviewer", type: "User" }
  };
  const baseArgs = { pullRequest, review, changedFiles: ["knowledge/registry.json", item.path], repository: "owner/repo" };
  assert.deepEqual(validateApprovalAttestation(item, baseArgs), { valid: true, errors: [] });

  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, review: { ...review, user: { ...review.user, type: "Bot" } } }).valid,
    false
  );
  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, review: { ...review, author_association: "CONTRIBUTOR" } }).valid,
    false
  );
  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, pullRequest: { ...pullRequest, merged: false } }).valid,
    false
  );
  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, pullRequest: { ...pullRequest, base: { ref: "develop" } } }).valid,
    false
  );
  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, repository: "other/repo" }).valid,
    false
  );
  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, review: { ...review, submitted_at: "2026-11-10T00:06:00Z" } }).valid,
    false
  );
  assert.equal(
    validateApprovalAttestation(item, { ...baseArgs, changedFiles: ["knowledge/registry.json"] }).valid,
    false
  );
});

test("validatePullRequestApproval rejects Bot approvals and non-main PR targets", () => {
  const pullRequest = {
    number: 7,
    state: "open",
    merged: false,
    base: { ref: "main" },
    head: { sha: "c".repeat(40), repo: { full_name: "owner/repo" } },
    user: { login: "author" }
  };
  const botReview = {
    id: 1,
    state: "APPROVED",
    commit_id: "c".repeat(40),
    submitted_at: "2026-11-10T00:04:00Z",
    author_association: "COLLABORATOR",
    user: { login: "review-bot", type: "Bot" }
  };
  assert.equal(validatePullRequestApproval(pullRequest, [botReview], "owner/repo").valid, false);
  assert.equal(
    validatePullRequestApproval(
      { ...pullRequest, base: { ref: "release" } },
      [{ ...botReview, user: { login: "human", type: "User" } }],
      "owner/repo"
    ).valid,
    false
  );
});

test("selectKnowledge marks approved items with transitive unapproved prerequisites as not ready and validates inputs", () => {
  const rootDraft = baseDraft("prereq.draft", { tags: ["internal"], activation: { any_tags: ["internal"], any_phrases: [] } });
  const midApproved = makeApproved("prereq.mid", "# Mid\n", {
    prerequisites: ["prereq.draft"],
    tags: ["internal"],
    activation: { any_tags: ["internal"], any_phrases: [] }
  });
  const topApproved = makeApproved("item.top", "# Top\n", {
    prerequisites: ["prereq.mid"],
    tags: ["target"],
    activation: { any_tags: ["target"], any_phrases: [] }
  });
  const result = selectKnowledge({ items: [rootDraft, midApproved, topApproved] }, { tags: ["target"] });
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].id, "item.top");
  assert.equal(result.matches[0].ready_to_apply, false);
  assert.deepEqual(result.matches[0].unresolved_prerequisites, ["prereq.draft"]);

  assert.throws(() => selectKnowledge({ items: [] }, null), /task context object/);
  assert.throws(() => selectKnowledge({ items: [] }, []), /task context object/);
  assert.throws(() => selectKnowledge({ items: [] }, {}, { minimumScore: 0 }), /minimumScore/);
  assert.throws(() => selectKnowledge({ items: [] }, {}, { minimumScore: Number.NaN }), /minimumScore/);
  assert.throws(() => selectKnowledge({ items: [] }, {}, { limit: 0 }), /limit/);
  assert.throws(() => selectKnowledge({ items: [] }, {}, { limit: 51 }), /limit/);
});
