# Plan: review-suffix-promise

Pass status: plan.synthesis completed with the change and tests already landed and
verified in this pass. The checklist records the executed order; evidence is kept
under `implementation/check-*.log` and `plan/{base,head}/*.txt`.

## Read-first

- `issues/open/review-metadata-suffix/review-suffix-promise/brief.md`, `design.md` — locked scope.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — Process step 3, item 3 is the changed line.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `websitePage` record shape and `comparePage` website case; unchanged.
- `.claude/hooks/tests/review-copy-edit.test.ts` — website `LaneCase` and the new `website metadata suffix` describe.
- `.claude/skills/_shared/scripts/context-build.ts` — `## Subroutine: <id>` sections embed the doc verbatim (`readFileSync(...).trim()`).
- `.claude/skills/_shared/scripts/inject-context.ts` — CLI the criteria run.
- `docs/reference-index.md` → `.claude/skills/AREA.md` — grounding index; lessons read, none bind.
- Fixture inputs (read-only): `.claude/hooks/tests/fixtures/client-voice-spine/website/refine/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook`, and handoffs `review-website-001.json` (ecommerce/good) plus `review/{landing,pitch,satellite}/01-review/handoff.json`.

## Decisions

- D1. The lane edit is exactly item 3 of Process step 3: `the single ` + "`<!-- METADATA -->` delimiter" ` ` gains "the single `<!-- METADATA -->` delimiter" and loses " and everything the brief places after it". No other file's instruction text changes (design Q1 pick 1a; quickref's "proves it" line stays, D1 dissent carried to framework-check-review).
- D2. `check-review-edit.ts` is untouched. The website record keeps no copy of post-delimiter text, so a notes-only edit is clean by construction; the delimiter count keeps refusing a removed line as `metadata_delimiter`. Records written before this leaf still check identically (no script diff).
- D3. Criterion 3 is proven by two new cases in a `website metadata suffix` describe inside `review-copy-edit.test.ts`, run through the check's CLI on the real `hollow-brook` fixture copy — the same boundary the existing website case uses. Both state behavior already true at base, so no failing-before run exists; each gets a deliberate break instead (see Evidence).
- D4. Criteria 1 and 2 get no test file (standing design: a sentence-pinning test would freeze prose; the builder has its own tests). Proof is a real `inject-context.ts` run per route at base and head, captured to `plan/{base,head}/`, then diffed. Base captures were taken while the worktree HEAD equalled `AKROGON_BASE` `5d2862efd` with a clean tree.
- D5. The criterion-1 "lane text equals source" check compares `ctx` contains `"## Subroutine: lanes/website\n\n" + src.trim()` — matching `buildContext`'s exact splice — instead of pinning any sentence.
- D6. No model session, paid call, recording edit or env value runs in this leaf. `akrogon status` shows `env_names: []` and no `Missing:` lines; nothing to check.
- D7. Notes-only needle: the `## Handoff Notes` bullet "The other three services link nowhere until pages exist." in `core-pages/homepage.md`. It sits after the delimiter, outside every approved span (no fixture page carries an approved span below the delimiter), and the rest of the page is untouched, so the four recorded invariants all compare equal.

## Condition checks (decision vs done-criterion conditions)

- Criterion 3 vs D2's "record holds no post-delimiter text": case = the notes-only test; shown red under break 1 (record+compare `metadata_tail`), red output kept in `check-plan-c3-break1-notes-red`. A break that only drops a refusal could never redden an acceptance case, so this is the only shape that fails on the violation.
- Criterion 3 vs D2's "delimiter still refused": case = the missing-delimiter test; shown red under break 2 (count check removed from `comparePage`), kept in `check-plan-c3-break2-delimiter-red`.
- Criteria 1/2 vs D1: "no longer tells it to keep the text after the delimiter" is covered by the absence check (`! grep "everything the brief places after it"`) run on head website+default context; "rest same as before" by the base↔head diff showing exactly one line. "Approved text stays protected wherever it sits, below the delimiter included" holds by construction: `approved_spans` are collected over the whole file and the script has no diff; the design fixes criterion 3's surface at the two stated results, and no fixture page carries a below-delimiter span to exercise.

## Evidence (observed this pass)

- Break 1 (`metadata_tail` captured and compared): `check plan-c3-break1-notes-red: 1` — notes-only test fails `Expected 0, Received 1` via `metadata_tail_changed`.
- Break 2 (delimiter count removed): `check plan-c3-break2-delimiter-red: 1` — missing-delimiter test fails `Expected 1, Received 0`.
- Both breaks reverted; `git diff` on `check-review-edit.ts` is empty.
- Criterion-3 tests green: `check plan-c3-tests-green: 0` — 2 pass, 12 filtered out.
- Criterion 1: `check c1-lane-text-equals-source: 0`, `check c1-promise-line-absent: 0`, `check c1-default-delivers-same-lane: 0` (default and website outputs byte-identical), `check c1-website-rest-same: 1` showing a one-line diff — only the promised removal.
- Criterion 2: `check c2-{landing,pitch,satellite}-identical: 0` each — head outputs byte-identical to base captures.
- Builder runs kept: `check ctx-base-{website,default,landing,pitch,satellite}: 0`, `check ctx-head-{...}: 0`; outputs at `plan/base/*.txt`, `plan/head/*.txt`.

## Needed interfaces (unchanged)

- `check-review-edit.ts record|check website <pages dir> <record.json> [--units ...]`; `REVIEW_EDIT_FINDING <kind> <page> <detail>`; exit 0 clean / 1 findings.
- `inject-context.ts <skill> <handoff> <route>` → full context text on stdout, exit 0.
- `bun test --test-name-pattern <re> ./<file>` (bun 1.4.4) for scoped test runs.

## Checklist

Serial-solo: every wave holds one unit (test-before-product ordering; a single
total unit). No shared live resource; fixtures are read-only and copied into
`os.tmpdir()`.

- Wave 1 — U1 (owns `.claude/hooks/tests/review-copy-edit.test.ts`):
  - [x] Add `website metadata suffix` describe with the notes-only clean case and the missing-delimiter refusal.
  - [x] Run `bun test --test-name-pattern "metadata suffix" ./.claude/hooks/tests/review-copy-edit.test.ts` → green.
  - [x] Show break 1 red (`metadata_tail` record+compare), revert; show break 2 red (delimiter count removed), revert.
  - [x] Commit tests with `Test-Change` trailer — `1ddac7d0`.
- Wave 2 — U2 (owns `.claude/skills/write-review-copy/subroutines/lanes/website.md`):
  - [x] Edit Process step 3 item 3 to `the single ` + "`<!-- METADATA -->` delimiter" ` alone`.
  - [x] Run `inject-context` for all five routes at head; diff against `plan/base/` captures.
  - [x] Commit the lane line — `494d930f`.

Docs affected: none beyond the owned lane file. SKILL.md, quickref, sibling
lanes, writer brief and contracts keep their text (design). Agent-facing docs:
`kit/quickref.md` unchanged (D1 dissent carried to framework-check-review).

## Criterion → proof map

1. Website + default contexts instruct keep-identical for frontmatter, section markers, single delimiter and approved spans only; lane text = source; rest unchanged.
   - Boundary: real `inject-context.ts` on `review-website-001.json`, routes `website` and `default`. Before: `plan/base/{website,default}.txt`; after: `plan/head/{website,default}.txt`. Catches: freeze leaking back in, or collateral context drift.
   - Commands: `bun -e` lane-equality check, `! grep "everything the brief places after it"` on both head outputs, `diff` head website vs default (exit 0), `diff` base vs head website (exactly the one removed line). Size: seconds. Rerun: `inject-context.ts` full output is the model-facing input a review worker replays; re-run the five captures after any lane or builder change.
2. Landing/pitch/satellite contexts byte-identical to base.
   - Boundary: same builder, `review/<route>/01-review/handoff.json`. Before `plan/base/<route>.txt`, after `plan/head/<route>.txt`. Catches: shared-context or fingerprint drift. Command: `diff -q` per route, exit 0. Size: seconds. Rerun: same as above.
3. Notes-only website edit → `check` exit 0, no finding; missing delimiter line → `metadata_delimiter` finding, exit 1.
   - Boundary: `check-review-edit.ts record|check` on a copied `hollow-brook` fixture. Before: `record` JSON at fixture state; after: edited copy. Catches: a future post-delimiter comparison (report #597's suggested shape) and delimiter-loss acceptance.
   - Command: `bun test --test-name-pattern "metadata suffix" ./.claude/hooks/tests/review-copy-edit.test.ts` — part of `hooks:selftest`. Size: seconds. Rerun: on any change to `websitePage`/`comparePage` or the fixture.
