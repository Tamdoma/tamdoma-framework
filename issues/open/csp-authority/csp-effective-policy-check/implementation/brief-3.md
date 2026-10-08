# Sub-brief 3: security-audit doc oracle replacement (plan U3, D9)

## 1. Goal

Replace the analytics CSP oracle in `security-audit.md` with the effective-policy check, and remove stale `security.csp_hints` claims from the two parent docs. Doc-only unit — no code edits.

## 2. Acceptance criteria

1. `security-audit.md` "Analytics CSP Completeness Check" section (~lines 149-161, plus its findings table and fixtures table) is replaced by an "Effective CSP Policy Check" section that instructs: codebase mode runs `bun .claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts --built --dist-root <published build root> --base-url <site origin>` over the published build identity; live-site mode evaluates the served `Content-Security-Policy` (all header policies + meta CSPs) against the external requests the page makes; findings name route, request URL, request kind, directive, policy source; a review-only origin (Lens `lens.tamdoma.ai`, `*.workers.dev` review origins) anywhere in the production policy is a High finding naming origin and directive.
2. The subroutine frontmatter `inputs` block drops `analytics_config_path` (the `security.csp_hints` oracle it fed no longer exists) and adds `dist_root` (path, optional, description: published build root whose `_headers`/`csp-policy.json` hold the compiled policy of the build identity).
3. `test-audit-technical-seo/SKILL.md` line ~66 `analytics_config_path` description updated the same way (or the input row replaced by `dist_root`, matching whatever pattern that catalog uses — verify how the row reads).
4. `whole-skill-validation.md` line ~77 updated: no longer says the audit reads `security.csp_hints`; names the effective-policy check over the published build identity instead.
5. `grep -rn "csp_hints" .claude/skills/test-audit-technical-seo/` returns no matches.

## 3. Read-first

- `plan.md` D9 — binding.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` — whole file; replace only the CSP-completeness section, keep the rest (required-headers table, live-site curl, codebase checks, status/redirect sections) untouched.
- `.claude/skills/test-audit-technical-seo/SKILL.md` ~:66 and `subroutines/phases/whole-skill-validation.md` ~:77 — exact stale claims.
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts` — landed CLI; quote its real flags, not invented ones.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`

No code interfaces; you are writing agent-facing instructions. Match the existing doc's table/heading style. Keep it terse — one section, one input change, one findings table row pattern consistent with the file.

## 5. Do-not

- Do not touch code, tests, or any other doc.
- Do not delete the generic "Security Headers Analysis" table — CSP stays in the required-headers list; only the analytics-hints oracle goes.
- Do not reference `csp_hints`, `csp_contributions` internals, or `analytics-config.yaml` as an audit input — the check reads the built/served policy, not producer configs.
- Do not invent CLI flags; copy them from the landed script's usage text.
- Exceptions only via a revised brief from A; on conflict return a mismatch with evidence.

## 6. Ordered steps (advisory: 3 files, under 20 turns)

1. Read the landed CLI's usage and the three docs.
2. Rewrite the CSP section of `security-audit.md`; update its inputs block and the input table row.
3. Fix the two stale claims.
4. Run the grep acceptance check, then the changed-test command below (contracts:verify validates subroutine frontmatter — fix any schema complaint it reports).

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
grep -rn "csp_hints" .claude/skills/test-audit-technical-seo/   # expect: no output
```

## 8. Done-when, evidence and report

All ACs green, contracts:verify clean, ONE commit with only the three owned docs. (No Test-Change trailer: no existing test file changed.)

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
