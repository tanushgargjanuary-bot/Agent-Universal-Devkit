# Playbook Router (AI-First Entry)

**Mandatory:** load `CORE_UNIVERSAL.md` for every route. Select one primary interface guide based on actual environment capabilities. Optional skill packs are trigger- and capability-gated.

## Capability routing

The seven supplied routes are presets, not an exhaustive truth table. Hybrid and partial-capability environments must use the reconciliation rules in [DEVKIT integration contract](../../docs/PLAYBOOK-INTEGRATION.md).

| Environment preset | Primary interface |
|---|---|
| Plain web chat, no tools | `interfaces/01_web_chats.md` |
| Browser app builder with preview | `interfaces/02_browser_app_builders.md` |
| IDE agent with filesystem, shell, Git, preview | `interfaces/03_ide_copilots_agents.md` |
| Terminal CLI with filesystem, shell, Git | `interfaces/04_terminal_clis.md` |
| Voice-only mobile environment | `interfaces/05_mobile_voice.md` |
| Stateless API / custom GPT | `interfaces/06_api_custom_gpts.md` |
| No-code GUI builder | `interfaces/07_nocode_builders.md` |

Determine capabilities from the active harness and granted permissions. Do not infer them. If no preset matches, select the closest safe primary interface, record the fallback, and do not claim exact-match proof.

## Optional skills

| Skill pack | Intended interfaces |
|---|---|
| `skills/skills_universal.md` | 01, 02, 03, 04, 06 |
| `skills/skills_agentic_fs.md` | 03, 04, only when filesystem/shell/Git capability exists and is permitted |

The skill triggers in each file decide which individual skills apply. DEVKIT permission and security policy always take precedence.

## Human entry

Start with [HUMAN_QUICKSTART.md](HUMAN_QUICKSTART.md).
