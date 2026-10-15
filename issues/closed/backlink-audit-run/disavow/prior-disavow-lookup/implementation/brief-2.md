# Brief 2 — prior-disavow-lookup U2: fixture lane migration

Worktree: /home/ivan/.akrogon/worktrees/framework/prior-disavow-lookup-u2 (detached at 341cf9cf0).

## 1. Goal

Plan D7: migrate `verify-disavow-tail-build-fixtures.py` and fixture cases 03–06 off the deleted `--prior-file` flag onto the fixed place `seo/<site>/disavow/`, using the `prior_place`/`decoy_run` spec keys that already exist in `materialize()`.

## 2. Acceptance criteria

1. `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` exits 0 — every case including migrated 03/04/05/06 and new 09/10.
2. No `--prior-file` remains anywhere in the verifier or fixtures; `materialize` writes prior content only into `seo/<site>/disavow/`.
3. Semantics preserved per case: 03 = verbatim carry + dedup by identity + header counts; 04 = malformed prior line halts `prior-disavow-malformed`, clean file recorded in manifest, protected-host prior line halts `protected`; 05 = malformed prior + over-limit URL + oversized prior halt (`per-url-line-length-exceeded`, `file-size-exceeded`), plus non-prior subcases unchanged; 06 = oversized prior drives `cumulative-line-limit-exceeded` (its expected key names `line-limit-exceeded` — keep the existing expected substring or correct it to match the real halt code `cumulative-line-limit-exceeded` if the current text is wrong; check the builder).
4. Each case's `prior.yaml` meta is `{status: uploaded, source: <fixture-string>, date: <iso>}` unless the case's purpose needs otherwise.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/disavow/prior-disavow-lookup/plan.md` D7.
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` — `materialize` `prior_place` block already written; delete the `prior`/`prior_*` → `--prior-file` block below it.
- `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts` — real halt codes.
- `kit/fixtures/disavow-tail-build/{03,04,05,06}-*/fixture.json` and `INDEX.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- `verify-disavow-tail-build-fixtures.py`: remove the old prior-file plumbing (`prior`, `prior_url_chars`, `prior_comment_lines`, `prior_padded_lines`, `--prior-file` args); extend `prior_place` so bulk content can be supplied as raw text (`txt_raw`) alongside `lines` (needed for the 100000-line case 06 and the 2100-char URL in 05 without giant JSON arrays).
- `03-cumulative-dedup/fixture.json`: `prior` → `prior_place {meta: {status: uploaded, source: "legacy upload", date: "2026-05-01"}, lines}`; drop the `manifest_contains` `prior-disavow.txt` needle if it no longer matches the new `prior_file` value (`prior.txt`) — check what the builder writes.
- `04-prior-override/fixture.json`, `05-failure-modes/fixture.json`, `06-banner-limits/fixture.json`: same migration; keep each subcase's halt expectation.
- `kit/fixtures/disavow-tail-build/INDEX.md`: update the 03–06 coverage strings so they describe fixed-place semantics, not `--prior-file`.

## 5. Do-not

- No changes outside `verify-disavow-tail-build-fixtures.py`, `kit/fixtures/disavow-tail-build/**`, `INDEX.md`.
- No new fixture cases and no behavior changes to the builder; a builder defect is a mismatch with evidence.
- Fixtures under `kit/fixtures/` are test-matched: your commit MUST carry `Test-Change: <path> <source and reason>` trailers for every changed fixture-matched file (each `fixture.json` and `INDEX.md`), one line per file, citing "prior-disavow-lookup D7: fixed-place migration".

Restated: mismatch over scope creep; trailers are mandatory.

## 6. Ordered steps

1. Rework the verifier's prior seeding + arg block.
2. Migrate 03, run it.
3. Migrate 04/05/06, run the file.
4. Update INDEX.md strings.
5. Full verifier run green.

Advisory: ~6 files, under 30 turns.

## 7. Commands

`bun install --frozen-lockfile --backend=copyfile` first if node_modules missing.

- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` — must exit 0.

## 8. Done-when, evidence and report

Commit on top of 341cf9cf0, message like `test(prior-disavow-lookup): migrate disavow fixtures to fixed place`, with the `Test-Change:` trailers from section 5.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
