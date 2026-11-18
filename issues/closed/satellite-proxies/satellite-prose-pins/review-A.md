# Review A: satellite-prose-pins

Base `7aa04d702b`, reviewed head `f9475f379f` (one commit, test-only, five files +31/−260). `akrogon verify` green on head; implementation report and `check impl-*` logs read back via `akrogon log`.

## Scope check

Diff touches only the five named test files; `keyword-intent.test.ts` untouched per design; no guidance `.md` or product `.ts` in the committed diff (transient proof edits all reverted — `git status` clean, full-dir 890-test suite green at `check plan-revert-confirm: 0` planning-side and `check impl-final-green: 0` head-side).

## Deletion batch vs plan

Spot-checked every deleted line in the diff against plan.md's DEL inventory: chrome tests 6–7 incl. the `\b22\b` docs check (D N2), contact prose pins + dead constants, cross-site wording pins + `RETIRED`/bare words, display verbatim + clause test, reader wording tests + dead helpers — all present in the diff and all listed in `implementation/report.md` with the `proxy for wording` reason (criterion 2 satisfied in substance). Surviving asserts match the KEEP rule: typed codes, file-name pointers, section markers, fixed formats (`PAGE_LEVEL_LINE`, `## Chrome facts`/`Label limit:`), live-derived splices (`readFileSync(...).trim()` / per-line `includes`), behavior (patch test, base-delta), and the brief-JSON `no.?reply` scan. No surviving verbatim-sentence assert found.

## Evidence check (criterion 1)

Reword: `check impl-e1-reword: 0` — green, reverted. Breaks: B1–B5, B6c, B8–B27 each recorded red with failing `expect` excerpts; B6/B6b recorded as non-covering attempts. `check impl-final-green: 0` on head; `git status`/`git diff --name-only` clean of non-test paths.

## Findings

- **F1 (Fix)** — Criterion 1's "each kept assertion on a structured field or behavior still fails on a deliberate break" is unproven for a class of kept guards:
  - `expect(contactBriefs.length).toBeGreaterThan(0)`, `expect(contactItem).toBeDefined()`, `expect(thankYouItem).toBeDefined()` (contact-no-reply.test.ts): the recorded trace (B7/B7b) shows two product-side breaks halt the producer earlier (`DIRECTION_INVALID`, `PREP_SITEMAP_PAGE_MISSING`), which proves the asserts are unreachable *via those product edits* — but a fixture-side break producing zero contact units (e.g., a seeded network without a contact page, so prep completes and the guard itself goes red) was not tried. The criterion's scenario is named, so it blocks until each guard is shown red or deleted with a cited reason.
  - `expect(render.exitCode).toBe(0)` (×2 in contact-no-reply) and `expect(result.status === 'fail' ? result.reason : 'ok').toBe('ok')` (chrome tests 1–3 and the delta test's live/base asserts): these assert the inject/build pipeline succeeds. The recorded breaks dropped splices via filtering (builds stayed ok); a missing-file break — e.g., temporarily rename a spliced `.md` the handoff needs so `buildContext`/`inject-context` returns fail or exits nonzero — flips these asserts and was not run. Reachable, unproven.
  - `expect(existsSync(RULE_FILE))` and `expect(ruleText.length).toBeGreaterThan(0)` (display), `expect(existsSync(PROCEDURE_FILE))` (display page-repair test): rename/empty the named file flips each; `existsSync(RULE)` in cross-site is already covered by B11 (missing file also emptied `rulesSection`/`exemptSection`, covering the `> 0` guards there).
  - Realistic source not required — this blocks by the criterion's own named scenario. Repair: apply each missing break (missing-file/empty-file plus a fixture-side no-contact-units variant), record the red assert lines through `akrogon run-check`, revert; or delete a guard that genuinely cannot fail with its reason and update plan.md `## Implementation notes` to record the resolution (the B7 limitation currently lives only in the report).

- **N1 (Nit)** — Report's B20 row lists `toContain('start')` under its coverage, but that assert lives in check-link-payload.md and was proven by B21; the top-N file's `start` assert was deleted with its pin test. Assert is proven red elsewhere, so this is a report-precision note only.

- **N2 (Nit)** — `toContain('start')` in `check-link-payload.md` is a lone word keyed on the `{start, length}` field name. It stays under the typed-token rule, but a guidance reword that drops the bare word while still naming the field would go red. Deferred: no rewording has failed today; promotion evidence would be a real rewording that removes the token while keeping field semantics.

- **N3 (Nit)** — `expect(contactSub/thankYouSub).not.toBe('')` duplicates the `## Subroutine:` contains asserts (a dropped splice fails both). Harmless redundancy; no work.

## Verdict

`fix` — one criterion-scope Fix (F1); Nits N1–N3.
