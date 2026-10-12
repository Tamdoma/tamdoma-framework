# Implementation report: source-fields

Base: `9a3e8312dfec4de563114474e708dbed98859c2c` (origin/main at pass start).
Head: `0f168bcc4`. Refresh: `git fetch origin && git rebase origin/main` —
branch already up to date; no rebase needed, no conflicts.

## Workers

| Unit | Brief | Worker commit | Landed as | Result |
|------|-------|---------------|-----------|--------|
| U1 library rule + snippet | brief-1.md | `08d97f47` | `11cf73907` | done, test_changed green |
| U2 formspark + form-integration docs | brief-2.md | `b252632` | `f4e81582d` | done, test_changed green |
| U3 mpa-navigation fixture | brief-3.md | `96972d27` | `ef5e18f4b` | done, 10 specs + 14 gates green |
| U4 botpoison fixture markup | brief-4.md | `c5e1e4a` | `d11d66b3e` | done, 3 specs green |

All four worktrees removed. No mismatches returned. One trailer-only commit
`0f168bcc4` cites `Test-Change:` for the four test-matched fixture files the
workers touched (both are `test/`/`fixtures/` segment matches under
`src/test-files.ts`).

## Changed files and reasons

- `.claude/skills/_shared/libraries/formspark/INDEX.md` — new rule row
  `source-fields | wiring | required | internal-contract` + `## source-fields`
  section (D1).
- `.claude/skills/_shared/libraries/formspark/source-fields.html` (new) —
  canonical snippet: seven hidden inputs, `%%PAGE_URL%%` token, `is:inline`
  fill script with single storage-fallback branch (D2).
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 3 instructs
  `source-fields` emission on every wired form; version 3.0.0 → 3.1.0 (D5, C7).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 3
  adds always-on `SOURCE_FIELDS_MISSING` beside `MIXED_SUBMISSION_OWNER`;
  version 2.1.0 → 2.2.0 (D4, C8).
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro`
  — emits marker, seven inputs (`page_url` static value via `pageUrl`), the
  verbatim fill script (C1-4, 6).
- `src/pages/index.astro`, `src/pages/about.astro` — mount `<FormsparkForm/>`
  so the capture script runs on every test landing page (Implementation notes,
  plan.md).
- `e2e/form-archetype.spec.ts` — five committed red source-fields cases, all
  green now (planning pass, `97faa85e5`).
- `fixtures/formspark/static-botpoison.html` — marker + inputs + verbatim
  script, `%%PAGE_URL%%` → `http://127.0.0.1:8123/static-botpoison.html` (C5).
- `test/offer-forms/run-fixtures.ts` — `SOURCE_FIELD_NAMES`, three new
  DOC_CONTRACTS entries, snippet-file emission in the wiring model, markup
  assertions (C7-8) — planning pass.
- `fixtures/formspark/formspark.spec.ts` — committed criterion-5 case
  (planning pass).

## Criterion proof

| # | Proof command | Result | Wall time |
|---|---------------|--------|-----------|
| 1 | `bun run test:mpa-navigation` (TMPDIR=/tmp) | pass — `landing params...` green | ~4 min |
| 2 | same | pass — `later page views...` green | same run |
| 3 | same | pass — `parameter-free landing...` green | same run |
| 4 | same | pass — `without JavaScript...` green, `page_url = http://localhost/contact` | same run |
| 5 | `cd .../fixtures/formspark && bunx playwright test` | 3 passed | ~10 s |
| 6 | same as 1 | pass — `storage-unavailable...` green | same run |
| 7 | `bun run test:sb-offer-forms` | all DOC_CONTRACTS + fixture cases PASS | ~2 s |
| 8 | same | `form-integration.md` contract PASS | same run |

Deliberate break (standing design): deleted the `utm_source` input from
`FormsparkForm.astro` → all five source-fields e2e cases red (fill script
throws on the missing input → nothing fills). Reverted; clean run after.

## checks results

- `parity` — exit 0 (23/23).
- `contracts` — exit 0 (pre-existing warns on backlink docs only).
- `test` (= parity + contracts) — covered by the two runs above.
- `test_changed` — exit 0 on final head.
- `selftest` — exit 0 (3667 pass / 0 fail, 347 s).
- `cheap` — exit 0.

One anomaly: a first `selftest` run exited 1 only because my deliberate-break
`sed` touched a tracked file while `run-with-checkout-guard` was mid-run —
checkout-guard, not the suite (3667/0 inside it). Clean rerun exit 0.
`test:mpa-navigation` requires `TMPDIR=/tmp` in this worktree (Chromium
singleton-socket path limit under `~/.akrogon/scratch/`); recorded in plan.md.

## Known limitations

- `landing_url` capture requires a form-bearing page: the script emits per
  Formspark form, so a landing on a page with no Formspark form anywhere in
  the site does not record a first URL. Real sites emit the form on every
  page via page-assembly; the fixture mirrors this (recorded in plan.md
  Implementation notes).
- `run-check` in worker worktrees needed `--leaf` explicitly (worktree paths
  aren't the registered leaf worktree) — worker-reported, non-blocking.

## Unverified criteria

None — all eight proven above.

## check.fix — 2026-10-11

Refresh: branch rebased `9a3e8312d` → `5a7718c10` (origin/main moved; sibling
leaves merged). Prior reviewed base/head: `9a3e8312d`/`0f168bcc4`. Handed-off
base/head: `5a7718c10`/`0782b5db0` at pass start; repair head `d7e27f79e`.

### Handed items from review-B

- F1 (site-wide capture): plan corrected in `## Implementation notes`
  (supersedes the earlier per-form note). Reproduction committed first:
  `e929afbed` reverts index/about mounts so landing pages carry no Formspark
  form — the criteria 1-3 reds reproduce B's browser evidence. Fix
  `d7e27f79e` moves the snippet script from `FormsparkForm.astro` to
  `BaseLayout.astro` end-of-body (once per page, all pages); INDEX.md and
  formspark.md now document page scope; form-integration.md checks "the
  rendered page" for the script; snippet comment updated.
- F2 expectation: `verify-aliases.test.ts` `fastBaseline` gains
  `test:sb-offer-forms` in the same commit `d7e27f79e` with `Test-Change`
  trailer citing B's routing repair.

### Evidence on repair head `d7e27f79e`

- `TMPDIR=/tmp bun run test:mpa-navigation` — exit 0; all five source-fields
  cases pass with landing pages carrying no Formspark form (F1 proven fixed);
  10 specs + 15 gates + both negative phases green (~4 min).
- `cd .../fixtures/formspark && bunx playwright test` — 3 passed.
- `bun run test:sb-offer-forms` — all PASS.
- checks: `test_changed` 0, `cheap` 0 (now includes test:sb-offer-forms line),
  `selftest` 0 (3667 pass / 348 s); parity/contracts covered by test_changed.
