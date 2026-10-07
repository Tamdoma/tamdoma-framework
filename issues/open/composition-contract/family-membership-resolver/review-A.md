# Review A — family-membership-resolver

Base `09f8b8047`, reviewed head `3d15e2a55` (12 commits + trailer commit). Verdict: **nits**.

## Verified against plan/design

- `family-membership.ts` (`resolveFamilies` + `check` CLI) implements the locked contract: `pages[]` authority, `unit_id` join, explicit secondary list, generated-marker exclusion, all 8 named errors with producer routing. Re-ran the unassigned-page fixture: exit 1, correct `{error, unit, producer, detail}`.
- `extract-template-family.ts` takes `--members` + `--writer-manifest`; the `page_type`/`walkMarkdown` membership scan is gone. Decoy fixture proves the Stopsol shape.
- `verify-composition-coverage.js` scopes family data-file validation to `pages[]` and flags stale member files (criterion 7); `verify-composition-rules-fixtures.js` enforces non-empty `pages[]` (`PAGES_REQUIRED`).
- Planner→composer handoff: `page-planner.md` `members` + `design-compose-batch` `reads.create` + `template-composition.md` `pages[]` example + validator Gate 0 are mutually consistent.
- Spine test is real: stage 1 replays committed planner recording (meta carries capture argv, full sha, ISO time, `skip_permissions: false`); stage 4 runs the resolver CLI on the live census and cross-checks recorded `pages[]`; `checkChildTier` replayed per dispatch (`claude-opus-5-5`/medium pass).
- Reader sweep: `grep page_type` leftovers are metadata reads or the hero-field gate (keyed on writer attribute, not membership) — none decide membership.
- Selftest 2235/0; parity 17/0; contracts:verify ok; extract fixtures 6/6; rules fixtures pass. No AREA.md touched; no `.env` contact; no credentials needed.

## Nits

- N1 — `composition-validator.md` Gate 0 documents exit-1 error JSON on **stderr**; `family-membership.ts` prints errors on **stdout** (verified by run). Deferred: agents capture combined output and exit code is the gate; promotes to Fix if a consumer stream-separates.
- N2 — `loadCompositions` treats every `*.json` in `templates/`/`custom/` as a composition; a stray non-composition JSON there would read as `EMPTY_FAMILY`. No such file exists today (aux files live at `output_path` root). Promotes to Fix when a real aux file lands in those dirs.
- N3 — `pageCount`/`pages.length` consistency is a validator checklist line, not enforced in code. Drift is cosmetic; `pages` is the authority.
- N4 — secondary entries not in the census are silently dropped from `secondary` output. Harmless today (the list is producer-staged); a misspelled unit_id on the secondary list also appears as `UNASSIGNED_PAGE`, so it surfaces anyway.
- N5 — stage-4 test couples `fixtures/live/` census to recorded compositions; a future stage-2 re-record on a different census must update `live/` together. Documented in meta; acceptable.
- N6 — `members: null` on custom units is a `check-batch-reads` required-key accommodation; documented in page-planner.md and SKILL.md Turn 1.

## Fixes

None.

## Evidence

- `bun run hooks:selftest` — 2235 pass, 0 fail (incl. `composition-spine.test.ts` 15 tests, `family-resolver.test.ts` 14).
- `AKROGON_BASE=09f8b8047… bun run hooks:parity` — 17 pass; `bun run contracts:verify` — ok.
- `verify-extract-template-family-fixtures.ts` — 6/6 PASS; `verify-composition-rules-fixtures.js` — all PASS.
- Recordings under `.claude/hooks/tests/fixtures/composition-spine/recordings/` (page-planner, design-compose-batch) with meta + transcripts.
