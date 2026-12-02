# CLI usage strings drift when flag semantics change

## Case

dedicated-profile changed `--port` from "pin discovery to any CDP port" to "verify the port belongs to the dedicated-profile browser, else `incompatible_override`". The plan's doc-correction decision (D8) covered SKILL.md and the connector doc, and both were updated — but the two CLI usage strings (`browser-core.mjs:289`, `cdp-core.mjs` USAGE block) still described the old semantics.

## Evidence

Review A N1: `browser-core.mjs:289` reads "pin discovery to CDP port N (control path; writes runtime DevToolsActivePort)" and the cdp-core USAGE `--port` line reads "Pin discovery to CDP port N: fetch /json/version, write runtime DevToolsActivePort, then run command" — neither mentions profile verification or `incompatible_override`, while SKILL.md:114 documents both.

## Learning

When a change alters what a flag or env var *means* (not just adds one), grep the flag name across the whole surface — usage strings, help text, error messages — not only the docs the plan names. CLI help is user-facing documentation and drifts silently because no test reads it.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Start from the changed behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue opens the doc page, not usage strings in code; the usage-string part stays
