# Human Quickstart — 100X Vibe Coding Playbook

## 1. 3-Step Start

1. **Pick your tool** from the 7-Interface Picker below.
2. **Paste `CORE_UNIVERSAL.md` + 1 Interface File** into your AI tool's instructions or first message.
3. **Copy the Starter Prompt** from the `## Human Quick-Card` at the bottom of your chosen Interface File and replace `[GOAL]`.

## 2. 7-Interface Picker

| Tool You Use | File to Load | Optional Skill Pack | Paste Method |
|---|---|---|---|
| ChatGPT, Claude Web, Gemini Web | `interfaces/01_web_chats.md` | `skills/skills_universal.md` | Paste into chat or Project instructions |
| Bolt.new, Lovable, v0, Replit | `interfaces/02_browser_app_builders.md` | `skills/skills_universal.md` | Paste into builder prompt / system rules |
| Cursor, Windsurf, Copilot, Antigravity | `interfaces/03_ide_copilots_agents.md` | `skills/skills_universal.md` + `skills/skills_agentic_fs.md` | Add to IDE rules / `@` mention in chat |
| Claude Code, Codex, Gemini CLI, OpenCode | `interfaces/04_terminal_clis.md` | `skills/skills_universal.md` + `skills/skills_agentic_fs.md` | Load via instruction harness |
| Voice Mode, Wispr Flow, Mobile Apps | `interfaces/05_mobile_voice.md` | None | Speak or paste into mobile custom instructions |
| OpenAI API, Custom GPTs, Gemini Gems | `interfaces/06_api_custom_gpts.md` | `skills/skills_universal.md` | Paste into System Prompt / Gem instructions |
| Bubble, FlutterFlow, Zapier, Make, n8n | `interfaces/07_nocode_builders.md` | None | Paste into your planning chat alongside builder |

## 3. 3 Human Decision Gates

- **Intent Gate:** Always confirm scope (`1`, `2`, or `3`) before letting the AI build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Test 1 valid input and 1 invalid/empty input before accepting any feature.

## 4. Universal Panic Rule

- **Stop after 2 failed fixes.** Do not keep prompting the AI to "try again."
- Revert immediately using your tool's **Undo**, **Version Snapshot**, **Disable Toggle**, or **Start a New Thread** with a clean summary.
