# For Claude Code

When the user asks to **build, set up, wire up, configure, connect, resume, fix, troubleshoot, or reset** this invoice generator (for example "build my invoice generator"), read `invoice-generator-guide/SKILL.md` and follow it exactly. It is the guided setup: it walks the user from this fresh clone to a working invoice generator on their own Lark or Feishu Base, one verified step at a time.

Non negotiable while doing so: never ask the user to paste a secret (App Secret, Gmail app password) into the chat, never read `.env` into the conversation, and never commit `.env`. The secret handling rules are spelled out at the top of that SKILL.md; treat them as hard constraints.
