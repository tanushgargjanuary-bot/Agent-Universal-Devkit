from __future__ import annotations

import re
import tomllib
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
BUNDLE = ROOT / "policy-bundle" / "v1"


class SharedPolicyBundleTests(unittest.TestCase):
    def load_yaml(self, name: str):
        with (BUNDLE / name).open("r", encoding="utf-8") as stream:
            return yaml.safe_load(stream)

    def test_manifest_pins_tool_versions_and_sources(self):
        manifest = self.load_yaml("manifest.yaml")
        self.assertEqual(manifest["bundle"]["version"], "1.0.0")
        self.assertEqual(manifest["tools"]["semgrep"]["version"], "1.189.0")
        self.assertEqual(manifest["tools"]["cargo_deny"]["version"], "0.22.3")
        hook = manifest["tools"]["pre_commit_hooks"]
        self.assertEqual(hook["release"], "v5.0.0")
        self.assertRegex(hook["commit"], r"^[0-9a-f]{40}$")
        for source in manifest["source_lineage"]:
            self.assertTrue((ROOT / source).is_file(), source)

    def test_semgrep_rules_have_unique_ids_and_supported_shape(self):
        config = self.load_yaml(".semgrep.yml")
        rules = config["rules"]
        ids = [rule["id"] for rule in rules]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertGreaterEqual(len(rules), 4)
        for rule in rules:
            self.assertRegex(rule["id"], r"^[a-z0-9-]+$")
            self.assertTrue(rule["languages"])
            self.assertIn(rule["severity"], {"ERROR", "WARNING", "INFO"})
            self.assertTrue(rule["message"])
            self.assertTrue(any(key in rule for key in ("pattern", "patterns", "pattern-either", "mode")))

    def test_cargo_deny_configuration_is_explicit_and_conservative(self):
        with (BUNDLE / "deny.toml").open("rb") as stream:
            deny = tomllib.load(stream)
        self.assertGreater(deny["licenses"]["confidence-threshold"], 0.9)
        self.assertTrue({"MIT", "Apache-2.0", "BSD-3-Clause"}.issubset(set(deny["licenses"]["allow"])))
        self.assertFalse(deny["licenses"]["private"]["ignore"])
        self.assertEqual(deny["bans"]["wildcards"], "deny")
        self.assertEqual(deny["sources"]["unknown-registry"], "deny")
        self.assertEqual(deny["sources"]["unknown-git"], "deny")

    def test_path_policy_is_repository_relative_and_fenced(self):
        policy = self.load_yaml("path-policy.yaml")
        normalization = policy["normalization"]
        self.assertIn("absolute_posix_path", normalization["reject"])
        self.assertIn("windows_drive_path", normalization["reject"])
        self.assertIn("parent_path_segment", normalization["reject"])
        self.assertEqual(policy["scope"]["explicit_allowlist_required"], True)
        self.assertEqual(policy["reservations"]["fencing_token_required"], True)
        self.assertTrue(policy["reservations"]["wildcard_overlap"] == "conflict-with-all")
        protected = {item["path"] for item in policy["protected_paths"]["approval_required"]}
        self.assertIn(".github/workflows/**", protected)
        self.assertIn("policy-bundle/**", protected)
        self.assertIn("Cargo.lock", protected)

    def test_pre_commit_hook_is_immutable_and_semgrep_is_opt_in_installed(self):
        config = self.load_yaml(".pre-commit-config.yaml")
        hook_repo = config["repos"][0]
        self.assertRegex(hook_repo["rev"], r"^[0-9a-f]{40}$")
        self.assertIn("detect-private-key", {item["id"] for item in hook_repo["hooks"]})
        self.assertTrue(any(item["id"] == "devkit-semgrep-policy-v1" for item in config["repos"][1]["hooks"]))


if __name__ == "__main__":
    unittest.main()
