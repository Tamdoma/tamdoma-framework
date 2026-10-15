# Plan: prior-disavow-lookup

## Decisions

D1. One fixed place, derived from the manifest path: `seo/<site_slug>/disavow/` = sibling of `backlink-pulls/`, reached by walking three levels up from `seo/<slug>/backlink-pulls/<run_id>/manifest.json`. A new helper `scripts/lib/prior-disavow.ts` owns that derivation and repeats resolve-run-identity's `seo / <slug> / backlink-pulls / <run> / manifest.json` segment check; a manifest path failing the shape halts `prior-place-unresolvable`. The place holds `prior.txt` plus `prior.yaml` `{status, source, date}`; `status` is `uploaded`, `draft-not-submitted`, or `none`. `none` records an answered question so later runs never re-ask (this settles "asks ... every later run" reading: the brief's "asks" fires only when nothing is recorded; a recorded `none` is the explicit baseline).

D2. The builder derives and reads the place itself; `--prior-file` is deleted. A caller-supplied path is the fragile seam that recreated silent-drop semantics (skip the resolve, silently baseline) and cannot carry status/source. Single read path: `prior.txt` present with valid `prior.yaml` → validate + carry lines verbatim; `prior.yaml` `status: none` or place absent → explicit baseline; inconsistency halts `prior-meta-malformed` (yaml unparseable, unknown status, status `none` with `prior.txt` present, status non-none with `prior.txt` absent, missing keys). This supersedes disavow-evidence-scope's produced interface "builder reads a single prior file path supplied by the caller"; review note.

D3. Header and manifest carry the status. `disavow-cumulative.txt` header gains `# prior status: <status|absent>` and `# prior source: <source>` (absent place renders `absent`/`none recorded` and stays a baseline, the only legitimate no-prior state before the first record). `disavow_summary` gains `prior_status`, `prior_source`; `prior_file`/`prior_lines` stay (`prior_file` = `prior.txt` or null).

D4. Three thin scripts over the shared lib, each one job:
- `scripts/resolve-prior-disavow.ts --manifest <mp>` → stdout JSON `{state: present|absent|none, place, prior_file?, status?, source?, date?}`. `absent` = no `prior.txt` and no `prior.yaml` (files absent entirely); a half-written place reports `present` and lets the builder's `prior-meta-malformed` surface it.
- `scripts/record-prior-list.ts --manifest <mp> --status uploaded|draft-not-submitted|none [--file <path>] --source <s> --date <iso>` → writes the place atomically: `none` writes `prior.yaml` only and deletes a stale `prior.txt`; other statuses copy `--file` to `prior.txt` (missing file on non-none → nonzero `MISSING_PRIOR_FILE`).
- `scripts/record-prior-upload.ts --manifest <mp>` → copies `<run_root>/disavow-cumulative.txt` to `prior.txt`, writes `prior.yaml {status: uploaded, source: "backlink-pulls/<run_id>", date: today}`; missing cumulative → `MISSING_CUMULATIVE`.

D5. `disavow-tail-build.md`: drop `prior_disavow` input and `--prior-file` from the invocation; the procedure becomes: run `resolve-prior-disavow.ts`; on `absent` ask the operator once — last uploaded list, last reviewed draft, or "none" — and run `record-prior-list.ts`; on `present`/`none` no question; then invoke the builder with `--manifest` only. `whole-skill-analysis.md` step 12 gains one clause naming the resolve step so the ordering is pinned at phase level too. `SKILL.md` disavow-tail-build row drops `prior_disavow?`.

D6. `whole-skill-review.md`: after approval and before `finalize/promote-deliverable`, ask the operator whether they uploaded this run's `disavow-cumulative.txt`; on confirmation run `record-prior-upload.ts`; without confirmation the place is untouched (script not called). Blueprint `backlink-portfolio-audit.md` gains one line under `backlink-review`/`backlink-promote` naming the confirmation question.

D7. Fixture lane: `verify-disavow-tail-build-fixtures.py` `materialize()` gains `prior_place` spec seeding `seo/<site>/disavow/prior.txt` + generated `prior.yaml`; the old `prior`/`prior_*` → `--prior-file` plumbing is deleted and cases `03/04/05` are re-expressed as `prior_place` seeds (validation, carry, protected-conflict, malformed-meta halts). New cases: `09-fixed-place-prior` (carry + header names status/source + decoy sibling run folder ignored) and `10-prior-statuses` (draft labels the header until replaced, `none` baseline, `prior-meta-malformed` subcases). `check_docs` gains assertions: `resolve-prior-disavow.ts`/`record-prior-list.ts` in `disavow-tail-build.md`, `record-prior-upload.ts` in `whole-skill-review.md` after a confirmation mention, `--prior-file` absent from both docs, and `readdir`/`backlink-pulls` scan absent from `build-disavow.ts` (grep guard pins discovery deletion). Fixture `INDEX.md` trailing note and rows updated.

D8. `test/disavow-build.test.ts` `writeRun` gains `priorPlace` seeding; the prior cases migrate to it (the `--prior-file` flag path is deleted with the flag). Spine: `fixtures/backlink-audit-spine/replay.ts` exports `PRIOR_TXT`/`PRIOR_YAML` constants plus `seedPriorPlace(workspaceRoot)`; `backlink-audit-spine.test.ts` gains a prior-list case — seed the place plus a decoy `backlink-pulls/2027-01-01T00-00-00Z/disavow.txt`, run the real builder, assert carry + `prior status: uploaded` + decoy excluded + `disavow_summary.prior_status`, and assert the recorded transcript shows `resolve-prior-disavow.ts` (binds the re-record). `capture-audit.ts` seeds the same constants into the consumer before launch and gains `resolve-prior-disavow.ts` in its required-token list; the recording's output manifest will carry `prior_status`.

D9. Review-stage capture per standing design ("a leaf changing an agent stage's instructions runs one real `claude -p` call of that stage"): new `kit/fixtures/recordings/prior-disavow-lookup/capture.ts` modeled on `coverage-unavailable-guard/capture.ts`, launching route `review` on a consumer seeded with a completed run (canonical-pull shape so `disavow-cumulative.txt` exists) and approval recorded; records `recordings/prior-disavow-lookup/review-upload-confirm/` with input/output/prior-place, transcript, session, meta. `test/coverage-unavailable.test.ts` gains a `prior-disavow-lookup` recordings describe asserting the transcript calls `record-prior-upload.ts` and `output/prior-place/prior.yaml` carries `status: uploaded`. README for the recording dir documents the stage.

D10. Waves. W1 = U1 (lib + three scripts + builder edit + the five doc surfaces). W2 = U2 (verifier + fixture migration, depends on U1 semantics), U3 (spine capture edit + re-capture, needs committed U1 — `createReplayConsumer` refuses a dirty tree; shared live resource: operator Claude Code login, ~10 min), U4 (review recording capture, same live resource; U3 and U4 run the same login serially — sequence them, never concurrently). W3 = U5 (spine test green pass + final full check). Not serial-solo: W2 holds three units.

## Read-first list

- `scripts/build-disavow.ts` — prior-read block :640-670, `headerOf` :672, cumulative assembly :695-712, `disavow_summary` :756-770.
- `scripts/lib/pull-rebuild.ts` — `readJsonFile`, `writeJsonAtomic`, `writeTextAtomic`, `RebuildRefusal` conventions.
- `scripts/resolve-run-identity.ts` — the `seo/<slug>/backlink-pulls/<run>/manifest.json` tail-segment shape check the helper repeats (:141-160).
- `subroutines/analysis/disavow-tail-build.md`, `subroutines/phases/whole-skill-analysis.md` :55-58, `subroutines/phases/whole-skill-review.md` — owned docs.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` :133-138, :189-199 — review/promotion contract lines.
- `.claude/hooks/tests/backlink-audit-spine.test.ts`, `fixtures/backlink-audit-spine/{replay.ts,scripts/capture-audit.ts,README.md}` — spine surfaces.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/{capture.ts,README.md}` and `test/coverage-unavailable.test.ts` :209-310 — the leaf-recording pattern U4 follows.
- `scripts/verify-disavow-tail-build-fixtures.py`, `kit/fixtures/disavow-tail-build/**`, `test/disavow-build.test.ts` — fixture lanes.
- `learnings/LESSONS.md` — leaf artifacts live in the registered repo's issues tree; `bun test` needs `./` prefix; tmp fixtures use `mkdtemp` outside the repo.

## Interfaces needed

- `priorDisavowDir(manifestPath) → seo/<slug>/disavow/` + `readPriorMeta(dir)` in `scripts/lib/prior-disavow.ts` — new.
- `js-yaml` — already imported by `build-disavow.ts`.
- `createReplayConsumer`, `launchSkillSession`, `checkChildTier` — exist (`.claude/workflow/scripts/lib/`).
- Produced for siblings: `disavow_summary.prior_status`/`prior_source`; the fixed place `seo/<slug>/disavow/prior.{txt,yaml}`.
- Credentials: none — design names no env values, `akrogon status` prints no `Missing:` lines; the two captures reuse the operator Claude Code login grant proven in `state.yaml` proofs (`claude -p`, 2026-10-12).

## Criterion → proof map

C1 (uploaded list carried, header names status+source, no folder names read): `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py` — cases 09 (+ migrated 03/04/05). `bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` — prior-place describe asserts carry + header + decoy sibling ignored. `check_docs` grep pins the deletion. Size: seconds. Catches: wrong read path, missing status carry, residual discovery.

C2 (ask once + write supplied list; draft labelled until replaced; none → explicit baseline): `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/` — `prior-disavow.test.ts` asserts resolve `absent`/`present`/`none`, record-list writes for all three statuses, and missing-file refusal. Fixture case 10 asserts draft/not-submitted header and `none` baseline through the real builder. Size: seconds. Catches: silent baseline, status drift, ask-skip regressions. The literal "asks once" is agent behavior pinned by doc order (D5) plus the resolve `absent` gate; no deterministic operator simulation exists — real limitation, recorded.

C3 (upload confirmation copies as `uploaded`+date; unchanged without confirmation): `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/` — record-upload copies cumulative and stamps `status: uploaded` + date; `check_docs` pins confirm-before-record ordering in `whole-skill-review.md`. `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — the review recording proves the real stage calls the script after confirmation. Size: seconds. Catches: missing copy, wrong status, unconditional write.

C4 (spine: real fixed-place read feeds downstream; discovery deleted): `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — prior-list case green only after re-capture (`resolve-prior-disavow.ts` transcript token + carried lines). Re-capture `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` runs on the clean committed tree (~10 min, real `claude -p`). Size: spine test seconds; capture minutes — restart boundary is the single capture run (its own cleanup deletes a failed evidence dir; re-run whole).

Whole run: the leaf `checks` command `akrogon run-check --name verify -- sh -c '… bun run framework:verify'` (merge lane already names it); size tens of minutes; rerun on any commit.

## Test-file changes in this pass

Committed before product code, `Test-Change:` trailer per matched path:

- `kit/fixtures/disavow-tail-build/09-fixed-place-prior/fixture.json` — new; intended red: builder ignores the fixed place.
- `kit/fixtures/disavow-tail-build/10-prior-statuses/fixture.json` — new; intended red: no status plumbing / halt codes.
- `scripts/verify-disavow-tail-build-fixtures.py` — `prior_place` seeding + `check_docs` additions; red on missing docs tokens until D5/D6 land.
- `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` — `priorPlace` helper + prior-place describe; red.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/prior-disavow.test.ts` — new; red on missing scripts.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` + `fixtures/backlink-audit-spine/replay.ts` — prior-list case + `seedPriorPlace`; red.
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — review-recording describe; red until U4 lands.

## Intended reds observed (2026-10-14)

- `python3 scripts/verify-disavow-tail-build-fixtures.py`: FAIL docs (missing resolve/record contract), FAIL 09 (`domain:earlier-spam.test` not carried), FAIL 10 (`domain:draft-spam.test` not carried) — run-check `red-fixture-verifier` 5f8f54da.
- `bun test test/disavow-build.test.ts -t "fixed prior place"`: 2 fail / 1 pass — no `# prior status:`/`# prior source:` lines, prior.txt ignored; `--prior-file` still silently accepted — run-check `red-disavow-build`.
- `bun test scripts/test/prior-disavow.test.ts`: 6 fail / 2 pass — `Module not found` for the three new scripts; refusal negatives pass vacuously (scripts absent) — run-check `red-prior-scripts`.
- `bun test .claude/hooks/tests/backlink-audit-spine.test.ts -t prior-list`: 1 fail — prior count 0, fixed place ignored — run-check `red-spine-prior`.
- `bun test test/coverage-unavailable.test.ts -t prior-disavow-lookup`: 1 fail — `review-upload-confirm/` recording absent — run-check `red-review-recording`.
- Tests committed as 8244ce4cb on the leaf branch before any product code.

## Doc checklist (one line each)

- `subroutines/analysis/disavow-tail-build.md` — resolve/ask/record procedure, flag removed.
- `subroutines/phases/whole-skill-analysis.md` — step 12 resolve clause.
- `subroutines/phases/whole-skill-review.md` — upload confirmation + record call.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — disavow-tail-build table row input change.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — review-stage confirmation line.
- `kit/fixtures/disavow-tail-build/INDEX.md` — case table + ownership note.
- `kit/fixtures/recordings/prior-disavow-lookup/README.md` — new recording doc.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` — seeded-place note (if the recording layout text drifts).
