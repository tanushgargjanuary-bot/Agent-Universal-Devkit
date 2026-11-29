LOAD_CONTRACT:
  TARGET_INTERFACES: [05_mobile_voice]
  CAPABILITIES: { FS_RW: false, SHELL: false, GIT: false, PREVIEW_DOM: false, VOICE_ONLY: true, STATELESS_API: false, NOCODE_GUI: false }
  OPTIONAL_SKILL_PACK: none
  OUTPUT_CONTRACT: Spoken <=3-bullet <60-word replies + 1/2/3 thumb choices + Desktop Handoff Packet
  VERIFICATION_PROOF: User confirms 1-sentence readback of Desktop Handoff Packet

# Interface 05: Mobile & Voice (Voice Mode, Wispr Flow, Mobile Apps)

## 1. Environment Fence & Modes

- **Voice-Only / Thumb-First:** `VOICE_ONLY: true` — zero fenced code blocks, zero long tables, and zero file-tree dumps.
- **Spoken Budget:** Every response **MUST** stay `<=3 bullets` and `<60 words` so it is effortless to hear or scan on a phone screen.

## 2. Core Execution Loop

1. **MUST** run an `STT Jargon Disambiguation Pass` first: restate any speech-to-text mangled symbols, acronyms, or feature names before planning.
2. **DO** ask `1/2/3` numbered thumb-friendly decision questions with a recommended default.
3. **DO** narrow the idea into 1 clear goal, 2–3 constraints, and 1 next action.
4. **MUST** output a portable `Desktop Handoff Packet` (goal, constraints, chosen option, next action) when planning is complete.

## 3. Native Verification Proof

- **User confirms 1-sentence readback of Desktop Handoff Packet** before ending the voice session.

## 4. 2-Strike Rollback

- **Say "Reset decision" to drop last choice** and return to the previous `1/2/3` branch.

## 5. Graduation Trigger

- **Ready to write or edit code -> paste Desktop Handoff Packet into Web Chat, IDE, or Terminal CLI** (`01`, `03`, or `04`).

## 6. Copy-Paste Prompt Cards

### Card 1: Voice Brain-Dump to 1/2/3 Decisions
- **When to Use:** Starting an idea while walking or on mobile.
- **Copy-Paste Prompt:** `DO disambiguate any STT jargon first. MUST reply in <=3 bullets under 60 words with 1/2/3 thumb choices.`
- **Fill-In [BLANKS]:** `[SPOKEN_IDEA]`
- **Green-Light Check:** Jargon confirmed and 1/2/3 decision presented under 60 words.

### Card 2: Export Desktop Handoff Packet
- **When to Use:** Ending a mobile/voice session ready for desktop execution.
- **Copy-Paste Prompt:** `DO output a Desktop Handoff Packet with Goal, Constraints, Chosen Option, and Next Action. MUST NOT use code blocks.`
- **Fill-In [BLANKS]:** `[CHOSEN_OPTION]`
- **Green-Light Check:** User confirms 1-sentence readback of the handoff packet.

## Human Quick-Card
- **Intent Gate:** Reply `1`, `2`, or `3` to confirm scope before any build.
- **Privacy Gate:** Confirm private keys and user data stay out of public client/output fields.
- **Click-Test Gate:** Run 1 valid input and 1 invalid/empty input; verify expected result.
- **Panic / Rollback:** Say "Reset decision" to drop the last choice.

> Help me plan [GOAL] by voice. Fix any speech-to-text typos first.
> Keep every reply under 3 bullets and 60 words with 1, 2, or 3 choices.
> End with a short Desktop Handoff Packet I can paste later.
