# Brief 6: audit (post-build per-route counts)

## 1. Goal

Land plan D10-audit: post-build audit counts every sitemap route per the
one-link-per-site rule, `checkLinkPayload` compares the planned set against the
rendered set, and the QA density check is gone. Prerequisite: brief-1 landed
(0.2.0 shape to read).

## 2. Numbered acceptance criteria

- AC1: `AuditConfig` drops `link_payload_config`; `checkQaLinkPlan` and the QA
  density check are deleted; client-position uses of `auditRuleFor` are
  removed; the `AUDIT_RULES` table itself stays (entity checks still use it).
- AC2: post-build per-route counts over every sitemap route, matching I5 (host
  equals client host or a subdomain, repeats included): footer site = every
  route exactly one `<a>` inside `<footer>` with the planned anchor text; home
  site = homepage route exactly one, all other routes none; rank site =
  planned top-N route exactly one inside the first item of the numbered
  `ranked-list` section with the client name as text, all other routes none.
- AC3: `checkLinkPayload` compares planned set vs rendered set (extra links
  fail, not just missing ones); every failure names the site and each
  offending route.
- AC4: audit fixtures/tests green, including negatives for an extra route link
  and a missing planned link.
- AC5: `test-audit-satellite-network/SKILL.md` and
  `subroutines/validation/check-link-payload.md` describe the planned-only
  comparison and per-route counts with no QA density remnant.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (`checkLinkPayload`, `checkQaLinkPlan`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-rules.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
  (pattern to copy for audit fixture runs)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/test-audit-satellite-network/`):

- `scripts/audit-core.ts` (AC1–AC3). Read first: the `LinkPlan` interface
  (page `client_link` becomes optional), `plannedClientLink`,
  `evaluateClientLink`, `checkLinkPayload`, `checkQaLinkPlan`, and the QA
  position-violation block near old `:1441`.
- `test/` fixtures + runners the audit tests need (0.2.0-shaped link plans:
  `site_placement`, `rank_topn_slug`, optional per-page links).
- `SKILL.md`, `subroutines/validation/check-link-payload.md`.

0.2.0 read shape: `site_placement`, `rank_topn_slug` (rank), `client_url` for
I5 host matching, per-page optional `client_link` with planned `anchor_text`.

Chunks that must land first: brief-1. Consumed by: brief-8 (e2e audits).

## 5. Do-not, reasons and exceptions

- Do not touch `scripts/audit-rules.ts`: the table stays for entity checks.
  Exception: a revised brief from B.
- Do not change entity/schema/lighthouse checks: out of scope.
  Exception: none.
- Do not touch the 0.2.0 schema file or any other skill: owned elsewhere.
  Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: rules table kept, audit scope only, contracts owned elsewhere —
  mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. `audit-core.ts` types + deletions (AC1).
2. `checkLinkPayload` rewrite + per-route counts (AC2, AC3): tests first
   (placement matrix, extra-link and missing-link negatives), then code.
3. Fixtures + remaining audit tests (AC4).
4. Docs (AC5) with a grep sweep for `qa_client_cta|density` in the skill.
5. Section 7 command + targeted audit tests.

Advisory size: about 6 files, under 25 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the audit tests. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results. Limitations and unverified
criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
