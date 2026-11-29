```yaml
LOAD_CONTRACT:
  TARGET_INTERFACES: [All]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: false, VOICE_ONLY: false, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: none
  OUTPUT_CONTRACT: Route selection naming CORE_UNIVERSAL.md + 1 interfaces/0X_*.md path + optional skill pack
  VERIFICATION_PROOF: Loaded capability flags match exactly 1 row in the 7-boolean router table
```

# Playbook Router (AI-First Entry)

**DO** load `CORE_UNIVERSAL.md` as the mandatory base for every route.
**MUST** evaluate your live environment capabilities against the 7-Boolean Capability Router below and load **exactly one** `interfaces/0X_*.md` spoke.
**DO** load optional skill packs only when permitted by Section 2.

## 1. 7-Boolean Capability Router

| `FS_RW` | `SHELL` | `GIT` | `PREVIEW_DOM` | `VOICE_ONLY` | `STATELESS_API` | `NOCODE_GUI` | Route Target |
|---|---|---|---|---|---|---|---|
| `false` | `false` | `false` | `false` | `false` | `false` | `false` | `interfaces/01_web_chats.md` |
| `false` | `false` | `false` | `true` | `false` | `false` | `false` | `interfaces/02_browser_app_builders.md` |
| `true` | `true` | `true` | `true` | `false` | `false` | `false` | `interfaces/03_ide_copilots_agents.md` |
| `true` | `true` | `true` | `false` | `false` | `false` | `false` | `interfaces/04_terminal_clis.md` |
| `false` | `false` | `false` | `false` | `true` | `false` | `false` | `interfaces/05_mobile_voice.md` |
| `false` | `false` | `false` | `false` | `false` | `true` | `false` | `interfaces/06_api_custom_gpts.md` |
| `false` | `false` | `false` | `true` | `false` | `false` | `true` | `interfaces/07_nocode_builders.md` |

## 2. Skill Pack Load Rules

| Skill Pack | Allowed Interfaces | Excluded Interfaces |
|---|---|---|
| `skills/skills_universal.md` | `01`, `02`, `03`, `04`, `06` | `05_mobile_voice`, `07_nocode_builders` |
| `skills/skills_agentic_fs.md` | `03`, `04` | `01`, `02`, `05`, `06`, `07` |

## 3. Source Disposition Table

| Source Alias & Path | Lines | Disposition | Exact Destination / Action |
|---|---|---|---|
| `MASTER` (`scratch\vibe-research\VIBE_CODING_AGENT_MASTER_PLAYBOOK.md`) | 500 | `MODULARIZE + ARCHIVE` | Axioms/Intake/QC -> `CORE_UNIVERSAL`; PRP/API -> `03_`/`06_`; move to `archive/` (`STEP-13`). |
| `SKILLS` (`scratch\vibe-research\best_skills.md`) | 829 | `MODULARIZE + ARCHIVE` | 9 universalized skills -> `skills_universal.md`; CLI/FS skills -> `skills_agentic_fs.md`; move to `archive/` (`STEP-13`). |
| `CREATOR` (`scratch\vibe-research\creator_tips.md`) | 373 | `MODULARIZE + ARCHIVE` | Karpathy/Medin/Wrigley/Fireship -> `CORE`; Ras Mic -> `02_`; Brown -> `01_/`02_/`03_`; IndyDevDan -> `04_`; move to `archive/` (`STEP-13`). |
| `POCOCK` (`855354c8-...\MATT_POCOCK_AGENT_PLAYBOOK.md`) | 102 | `MODULARIZED_READONLY` | Universal engineering -> `CORE`; CLI/slashes -> `04_`/`skills_agentic_fs`; never modify/move `855354c8`. |
| `MASTER_DUP` (`855354c8-...\VIBE_CODING_AGENT_MASTER_PLAYBOOK.md`) | 500 | `RETIRED_DUPLICATE_READONLY` | Byte-identical SHA-256 (`BCB6579A...`) to `MASTER`; exclude & never touch. |
| `TRANSCRIPTS` (`855354c8-...\top_10_popular_shorts_transcripts.md`) | 86 | `RETIRED_SUBSUMED_READONLY` | 100% distilled into `POCOCK`; exclude & never touch. |

## 4. Human Entry Pointer

- Human users: start at [HUMAN_QUICKSTART.md](HUMAN_QUICKSTART.md) for the 3-step setup and interface picker.
