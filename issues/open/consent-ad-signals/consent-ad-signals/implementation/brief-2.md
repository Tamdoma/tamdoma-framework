# U2: consent-lifecycle.md contract owner + pointer edits + deletions

Worktree: `/home/ivan/.akrogon/worktrees/framework/consent-ad-signals-u2` (created at leaf HEAD `c3028100d2`, detached).

## 1. Goal

Plan decisions D5, D6, D11: `consent-lifecycle.md` becomes the single owner of the consent contract (reject marker, stored choice, restore rules, ad-signals grants, external_cmp forwarding); the five restated copies point to it; the dead `CONSENT_AD_SIGNAL_UNSUPPORTED` halt and the unread `$us_defaults` block are deleted.

## 2. Acceptance criteria

1. `consent-lifecycle.md` documents: `privacy.consent.ad_signals` read from the config; offered scope = `["analytics_storage"]` when absent/false, `["analytics_storage","ad_storage","ad_user_data","ad_personalization"]` when true.
2. Stored choice: `localStorage` key `analytics_consent`, value JSON `{"scope":[<offered signal names>],"choice":"accept"|"reject"}`. Legacy bare `'granted'`/`'denied'` = analytics-only-scope accept/reject.
3. Restore rules: same scope → apply stored choice; scope differs → stored reject keeps all-denied and shows the banner, stored accept keeps only previously granted purposes still offered (ad purposes denied) and shows the banner; no stored value → banner; choice hides the banner.
4. Banner controls: `data-consent-accept` and `data-consent-reject` markers; "banner showing" = `[data-consent-accept]` visible.
5. `simple_banner` accept queues `gtag('consent','update',...)` granting every offered signal (all four when ad_signals true; analytics only otherwise). Reject queues all denied. The default command always denies the three ad signals.
6. `external_cmp` forwards the CMP's `consent_update` `event.detail` as given (the contradicting analytics-only line is rewritten, not deleted — it now says the decision is forwarded, including ad signals when offered).
7. `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED` line and its rationale text ("do not invent an ad-signal field" where it blocks the now-real field) are removed; ad-signal behavior is defined by `ad_signals` per above.
8. `gtm.md`, `apply-config.md`, `ga4-direct.md`, `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`, `.claude/docs/analytics-tracking.md`: restated consent rules (granted-signal examples, "denied unless a future schema field opts in", storage/reject guidance) replaced by a pointer to `consent-lifecycle.md` as the owning contract; keep each file's own non-consent content.
9. `.claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json`: the `$us_defaults` block deleted; file stays valid JSON.
10. Verification: `grep -rn "CONSENT_AD_SIGNAL_UNSUPPORTED\|us_defaults" .claude` returns nothing; `grep -rln "ad_personalization" .claude/skills/*/subroutines .claude/skills/*/libraries .claude/docs` returns only `consent-lifecycle.md` (verifier fixture files are outside these dirs — confirm they don't appear).
11. `consent-lifecycle.md`'s `external_cmp` section says the CMP decision is forwarded as given.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (owner rewrite — keep frontmatter and structure)
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`, `ga4-direct.md`, `apply-config.md` (consent sections only)
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md` (restated consent examples)
- `.claude/docs/analytics-tracking.md` (consent rows ~:640-760)
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json` (`$us_defaults` tail block)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md`
- `.claude/docs/analytics-tracking.md`
- `.claude/skills/arch-create-analytics-config/kit/gtm-templates/consent-mode-tag.json`

Wave: 1. Landed-first chunks: none. Shared test resource: the two greps (yours alone).

The banner contract you write is the one `verify-script-execution.js` (another unit) asserts: store under `analytics_consent` the JSON `{"scope":[offered],"choice":...}`, offered scope per criterion 2, legacy `'granted'`/`'denied'` as analytics-scope, restore rules per criterion 3. Exact semantics are in `/home/ivan/Work/infra/tamdoma/framework/issues/open/consent-ad-signals/consent-ad-signals/plan.md` D5/D6 — read it if a detail is unclear.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-consent-lifecycle.js`, `verify-script-execution.js`, any fixture, or any test — other units own them; a behavior you believe needs a verifier change returns a mismatch.
- Do not write or edit tests.
- Do not run `git stash` (any subcommand) — one stash per repo. To set work aside: WIP commit, then before returning `git reset --soft c3028100d2` and one returned commit.
- Do not change scope or the banner contract semantics — mismatch with evidence instead; the exception is a revised brief from A.
- Do not keep any restated consent rule in the five pointer files — the grep in criterion 5 must return `consent-lifecycle.md` alone for `ad_personalization`; restating anywhere else breaks it.
- Keep `consent-lifecycle.md` concise — it is a subroutine doc, not a spec document; the contract block needs the exact key name, value shape, scope list and restore rules, not essays.

Restated: edits stay inside the owned paths; pointer files never restate; scope changes return a mismatch.

## 6. Ordered steps

1. Rewrite `consent-lifecycle.md` consent sections: ad_signals read, default/update blocks, `data-consent-reject`, `analytics_consent` storage contract (JSON `{scope, choice}` + legacy strings), restore rules, `external_cmp` forwards as given, delete `CONSENT_AD_SIGNAL_UNSUPPORTED` halt.
2. Pointer edits in `gtm.md`, `ga4-direct.md`, `apply-config.md`, `consent-patterns.md`, `analytics-tracking.md`.
3. Delete `$us_defaults` from `consent-mode-tag.json`; `node -e "JSON.parse(...)"` it stays valid.
4. Run both greps; iterate until criterion 5's results hold.
5. Commit once on the detached HEAD.

Advisory: ~7 files, under 30 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>` from the worktree:
- `akrogon run-check --name u2-grep-dead -- sh -c 'grep -rn "CONSENT_AD_SIGNAL_UNSUPPORTED\|us_defaults" .claude; test $? -eq 1'`
- `akrogon run-check --name u2-grep-owner -- sh -c 'test "$(grep -rln "ad_personalization" .claude/skills/*/subroutines .claude/skills/*/libraries .claude/docs)" = ".claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md"'`

## 8. Done-when, evidence and report

Both greps green, JSON valid. One commit on HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
