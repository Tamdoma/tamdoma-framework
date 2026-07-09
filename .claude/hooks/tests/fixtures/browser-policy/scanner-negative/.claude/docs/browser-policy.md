# Browser Policy

Forbidden: node ~/.claude/skills/browser-core/scripts/browser-core.mjs navigate ABC https://example.com

Allowed command: node ~/.claude/skills/browser-core/scripts/browser-core.mjs list_tabs

Forbidden: import { chromium } from 'playwright';

Never use .claude/services/browser-automation for framework work.
