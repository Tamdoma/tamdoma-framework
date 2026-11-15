# Brief U2: decline-stop subroutine doc corrections

Worktree: `/home/ivan/.akrogon/worktrees/framework/decline-stop-u2` (detached HEAD `72bf649ef2`).

## 1. Goal

The two subroutine docs say what the command does after the leaf lands (plan D6): a fresh workflow `failed` read stops the run `CF_REGISTRATION_REJECTED`; a `failed` log from an earlier run is site-scoped; no automatic supersede happens anywhere.

## 2. Numbered acceptance criteria

1. `per-site.md` step 3 describes the real behavior: a `failed` log halts that site `CF_REGISTRATION_REJECTED` naming its `_purchase_run_id` and the recorded cause, the run continues to the next site, and the log stays until the operator moves it to `08-domain/superseded-<domain>-<utc>.json`; the command performs no automatic supersede.
2. `per-network.md` `## Halts`: the run-scoped list includes `PURCHASE_CAPS_MISSING` (present in code, missing from the doc today) and `CF_REGISTRATION_REJECTED` qualified as run-scoped when the run reads a workflow `failed`; the site-scoped parenthetical no longer lists `workflow failures` without qualification; a sentence states a `failed` log from an earlier run is site-scoped, and that a declined charge reports as `CF_REGISTRATION_REJECTED` with Cloudflare's code.
3. No other doc line changes; frontmatter untouched.

## 3. Read-first list

- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` — step 3 is the only numbered step to rewrite.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — the `## Halts` section (one paragraph) is the only section to rewrite.
- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` — read the `RUN_SCOPED_HALTS` set literal and the stale `failed` branch (~line 371) on this HEAD to copy the exact code names; the doc must match the run-scoped set (`PURCHASE_LEGACY_CONTRACT`, `PURCHASE_APPROVAL_MISSING`, `PURCHASE_APPROVAL_STALE`, `PURCHASE_LOCK_HELD`, `PURCHASE_LOG_INVALID`, `PURCHASE_LOG_MISSING`, `PURCHASE_LOG_OCCUPIED`, `PURCHASE_COST_UNKNOWN`, `CF_BILLING_CURRENCY_MISMATCH`, `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, `SATELLITE_ILLEGAL_SITE_TRANSITION`, `PURCHASE_CAPS_MISSING`) plus `CF_REGISTRATION_REJECTED` for a fresh `failed` read.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` and `subroutines/phases/per-network.md` only. Nothing must land first; no shared test resource.

Current `per-site.md` step 3: `A 'failed' log for this site supersedes to '08-domain/superseded-<filename>.json' only when a newer log for the same site exists; otherwise it halts 'CF_REGISTRATION_REJECTED' naming its '_purchase_run_id'.` — this describes a supersede the command does not do; rewrite to the real flow above.

Current `per-network.md` `## Halts` lists site-scoped halts as "(availability, caps, workflow failures, log conflicts)" and omits `PURCHASE_CAPS_MISSING` and `CF_REGISTRATION_REJECTED` from the run-scoped list — rewrite per criterion 2, in the same single-paragraph style.

## 5. Do-not, reasons and exceptions

- Do not mention `action_required` stopping the run, automatic supersede, or card advice: CHART.md Off route, excluded.
- Do not claim `CF_REGISTRATION_REJECTED` is only run-scoped: for a `failed` log from an earlier run it is site-scoped (design Q2 2a).
- Do not edit any other file or add frontmatter fields.
- Mismatch return is the exception to every exclusion above: name the conflicting requirement, evidence, smallest brief correction.

## 6. Ordered steps

1. Read the code's `RUN_SCOPED_HALTS` literal and the stale branch.
2. Rewrite `per-site.md` step 3 and `per-network.md` `## Halts` (criteria 1–3).
3. Commit on the detached HEAD, message `decline-stop U2: halt docs match run-scoped fresh failure and site-scoped stale log`.

Advisory size: 2 files, under ~10 turns.

## 7. Commands

No changed-test runner applies to Markdown-only edits; no test commands are named. Verify only that the two files' new text satisfies criteria 1–3 and no other lines changed: `git diff` before commit.

## 8. Done-when, evidence and report

Both rewrites committed; diff shows only step 3 and the Halts paragraph changed. Report quotes the final wording of both passages verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
