# Sub-brief 3 — audit: rendered client link must equal the planned URL

## 1. Goal

(plan D5) — `checkLinkPayload` in `audit-core.ts` fails a rendered client anchor whose full URL differs from the site's planned client link URL.

## 2. Numbered acceptance criteria

1. In `checkLinkPayload` (`audit-core.ts`, ~L1007), on each expected route where exactly one client-host anchor renders, add: the rendered anchor's `new URL(anchor.attributes.href).href` must equal `new URL(plannedUrl).href` where `plannedUrl = plannedLink?.url ?? plan.client_url` (`plannedLink = linkBySlug.get(entry.slug)`). On mismatch push `{ slug: entry.slug, route: entry.route, reason: 'link_target_mismatch', expected: new URL(plannedUrl).href, actual: new URL(anchor.attributes.href).href }`.
2. Add `'link_target_mismatch'` to the `ClientLinkViolationReason` union (~L941).
3. Only run the comparison when a `plannedLink` exists or `plan.client_url` is a valid URL — the `planned_link_missing` violation already covers a missing plan. A route where `expected` is false keeps only the `extra_link` check (no URL comparison).
4. `run-fixtures.ts` cases `client-link footer wrong-target` and `client-link footer subdomain` turn green (they expect `link_target_mismatch` rows naming expected/actual URLs); every other `client-link *` case stays green, including `footer clean`, `footer-text-mismatch` (whose row is `anchor_text_mismatch` with expected 'Client', actual 'Wrong text'), and `footer-position-in-plan` (`planned_position_mismatch` rows with expected 'footer', actual 'body').

## 3. Read-first

- `/home/ivan/.akrogon/worktrees/framework/site-client-target/.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLinkPayload` at L1007, `ClientLinkViolation` at L952, `ClientLinkViolationReason` at L941, `isClientHost` at L963.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `expectedFooterViolations`, `makeClientLinkSite` `'subdomain'`/`'wrong-target'` scenarios, `violationRows`.
- `.claude/skills/implement-issue/ponytail.md` — smallest-diff discipline.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` only.

Insert the URL check inside the existing `if (expected)` route block after the single-anchor and placement checks, comparing `anchors[0]` against `plannedLink?.url ?? plan.client_url`. Both sides go through `new URL(v).href` for normalization (host case, default port). Keep `isClientHost`, count, placement and text checks unchanged.

## 5. Do-not, reasons and exceptions

- Do NOT edit `run-fixtures.ts` or any test — a wrong expectation is a mismatch to return.
- Do NOT change `isClientHost` (subdomain selection stays) or any other check.
- Do NOT compare the rendered URL against `config.client.primary_site` — the plan's `client_url`/`client_link.url` is the source of truth.
- Exceptions: none beyond a revised brief.

## 6. Ordered steps

1. Read `checkLinkPayload`; add the union member and the comparison.
2. Install deps if needed: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
3. Run the targeted fixture command and iterate to green.
4. Commit only `audit-core.ts`.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "client-link"` — all footer/home/rank cases green.

Keep output you cite via `akrogon run-check --name client-target-u3 -- <cmd>`.

## 8. Done-when, evidence and report

`--only "client-link"` run exits 0 with `subdomain` and `wrong-target` failing via `link_target_mismatch` rows naming planned and rendered URLs; only `audit-core.ts` changed; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
