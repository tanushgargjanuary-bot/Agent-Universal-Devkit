# Human Quickstart — Vibe Coding 100X

## 1. Three-step start

1. Select the primary tool/environment from the [interface picker](PLAYBOOK_ROUTER.md).
2. Load `CORE_UNIVERSAL.md` plus one primary interface guide into the AI tool's instructions or task context.
3. Copy the starter prompt from the selected interface guide and replace its goal with the task.

## 2. Interface picker

| Tool | Interface | Optional skills |
|---|---|---|
| ChatGPT, Claude Web, Gemini Web | `interfaces/01_web_chats.md` | Universal |
| Bolt, Lovable, v0, Replit | `interfaces/02_browser_app_builders.md` | Universal |
| Cursor, Windsurf, Copilot, Antigravity | `interfaces/03_ide_copilots_agents.md` | Universal + Agentic FS |
| Claude Code, Codex, Gemini CLI, OpenCode | `interfaces/04_terminal_clis.md` | Universal + Agentic FS |
| Voice/mobile apps | `interfaces/05_mobile_voice.md` | None |
| OpenAI API, Custom GPTs, Gemini Gems | `interfaces/06_api_custom_gpts.md` | Universal |
| Bubble, FlutterFlow, Zapier, Make, n8n | `interfaces/07_nocode_builders.md` | None |

## 3. Three human decision gates

- **Intent:** confirm scope before the AI builds when scope is ambiguous or consequential.
- **Privacy:** confirm private keys and user data stay out of public client/output fields.
- **Click test:** test one valid input and one invalid/empty input before accepting a user-facing feature.

## 4. Panic rule

After two failed fixes, stop repeated prompting. Inspect the diff and use the tool's safe undo/version mechanism only for the current speculative changes. Preserve unrelated user work. Follow DEVKIT's target-specific approval and rollback rules.
