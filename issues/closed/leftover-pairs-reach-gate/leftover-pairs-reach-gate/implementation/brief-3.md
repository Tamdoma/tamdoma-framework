# Brief 3 — Unit 3: STATUS variety entries (gather-network-state.ts)

Worktree: `/home/ivan/.akrogon/worktrees/framework/leftover-pairs-reach-gate-u3`
Worker worktree creation commit: `04217cad5a` (detached HEAD).

## 1. Goal

Implement plan decision D6 of leaf `leftover-pairs-reach-gate` in the status report's state gather. Outcome: the pre-gate STATUS surfaces every `same_design: true` pair row of `<network artifact root>/08-review/variety-findings.json` — one `risks[]` entry of class `same_design_pair` per row naming both site ids and the row's page kind or state with the four aspect reasons in its evidence summary, plus warning text carrying the four aspect reasons on each member site's warnings. An absent file produces nothing at all (no risk, no partial). A present but unparsable file produces exactly one `risks[]` entry `{class: 'variety_findings_unparsable', severity: 'attention'}` and never a partial-render entry. No renderer edits, no state-model version bump.

## 2. Numbered acceptance criteria

1. Reading: in `gatherNetworkState`, the findings file is read at `varietyFindingsPath(networkArtifactRoot(ledger.network_id))` using the existing helpers `varietyFindingsPath` and `parseVarietyFindings` from `.claude/skills/_shared/libraries/satellite-review-records.ts` (both already exported). File absent → zero effect: no risk entries whose class starts with `variety` or `same_design`, no `partial_render` entries.
2. Unparsable: when the file exists but `JSON.parse` or `parseVarietyFindings` throws, exactly one entry is pushed to `risks[]` with `class: 'variety_findings_unparsable'`, `severity: 'attention'`, and a label/summary naming the path and the parse problem; `partial_render.sites` stays untouched. The gather never throws for this file.
3. Pair entries: for every pair row with `same_design: true`, one risk entry `{class: 'same_design_pair', severity: 'attention'}` whose `label` includes both site ids and the row's `page_kind` when present, otherwise its `state` (a desktop-chrome row's label includes the string `desktop-chrome`), and whose `evidence.summary` includes all four aspect reason texts (`reasons.composition`, `reasons.type`, `reasons.colour`, `reasons.imagery`). Rows with `same_design: false` produce nothing — their reason texts appear nowhere in risks, warnings or the rendered HTML.
4. Warnings: for each `same_design: true` row, each member site's `warnings` ends up holding text that includes all four aspect reason texts (one warning carrying all four, or one per aspect — your choice). Sites the row does not name get nothing from it.
5. Rendering: no renderer file is edited — the existing risk and warning rendering already surfaces these entries in the HTML (the test asserts the reason texts appear in the rendered STATUS.html). `_state_model_version` is not bumped; `network-state.schema.json` is not edited. The state you assemble must still pass `validateState` (it runs inside `gatherNetworkState` — match the `RiskEntry` schema exactly, including required `evidence` fields).
6. Order independence: entries appear regardless of whether a review envelope exists — the variety read is independent of `readReviewEnvelope`.

Planned tests proving this unit (already in the branch, red before your change — you write no test):

- `bun test --isolate ./.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — the full fixture run, which includes the four new cases:
  - `VARIETY_PAIRS_LISTED`: a findings fixture with one `same_design: true` pair (site-1/site-2, `state: 'desktop-chrome'`, four marker reasons) and one `same_design: false` pair (site-2/site-3) produces exactly one `same_design_pair` risk; label includes `site-1`, `site-2`, `desktop-chrome`; summary includes all four reason markers; site-1 and site-2 warnings each include all four markers; site-3 has no warning containing `section-stack`; the rendered HTML includes all four markers and not `different-section-stack`.
  - `VARIETY_NO_SAME_DESIGN_NO_ENTRY`: only false pairs → zero `same_design_pair` risks, no member warnings, no reason text in the HTML.
  - `VARIETY_ABSENT_FILE`: no file → zero variety/same_design risks, empty `partial_render.sites`, no `partial_render_active` in the HTML.
  - `VARIETY_UNPARSABLE`: file content `{bad` → exactly one `variety_findings_unparsable` risk at severity `attention`, empty `partial_render.sites`, no partial banner in the HTML.

If a planned test is wrong or stays red once your product code is correct, return it as a mismatch — never edit a test.

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — `gatherNetworkState` (state assembly around lines 148–195: `risks: readRiskDefaults()`, `partial_render: { sites: partials }`), `readReviewEnvelope` at ~243 for the tolerant-read pattern, `readRiskDefaults` at ~424.
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` — `RiskEntry`, `NetworkState`, `PartialRenderSite` shapes.
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — the four variety cases (search `VARIETY_PAIRS_LISTED`, around lines 560–645) and the `writeVarietyFindingsFixture` input shape.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `parseVarietyFindings` (~line 1255), `varietyFindingsPath` (~line 1114), the `VarietyFindings` type.
- Pattern to copy: how the drip `proposal` read uses `readOptionalArtifact` with partials — except your read never writes partials; the absent/unparsable semantics are the design's correction, not that pattern.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`

Chunks that must land first: none (wave 1). Parallel workers own `verify-rendered-review.ts` plus its doc (unit 1) and `design-prep.ts` plus replay readers plus the runbook row (unit 2). Shared test resources: none — your test file is yours alone in this wave.

Implementation shape (guidance, not a required literal form): inside `gatherNetworkState`, after `partials` is initialized and before/after the site mapping, read the findings file once: `existsSync` false → nothing; otherwise try `parseVarietyFindings(JSON.parse(readFileSync(...)))` inside a narrow try that catches parse/validation failure and records the single unparsable risk. For each parsed pair with `same_design === true`, push the `same_design_pair` risk into the risks array and append the warning text(s) into the matching member site states' `warnings` arrays after the sites are built (the site objects are built by `gatherSite`; appending to their `warnings` arrays before state assembly is the simple path — check `warnings` is a mutable array on `SiteState`, and match how other warnings are phrased). Compose the label and summary so the exact assertions of criterion 3 hold. Reasons text: each aspect reason is a string in `pair.reasons` keyed `composition`/`type`/`colour`/`imagery` — verify the exact shape in `satellite-review-records.ts` before composing.

`RiskEntry` note: read the schema/state-types first — `evidence` with `summary` and `source_links` may be required; `source_links` items need `label`/`anchor`. Use whatever shape existing entries (e.g. in `readRiskDefaults` or network-state.schema.json) use; an empty `source_links` array is acceptable if the schema allows it.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. Planned tests red or wrong once your code is correct are a mismatch returned to A — the exception is a revised brief from A authorizing the change. Reason: tests are the planner's locked proof of the done-criteria.
- Do not edit any renderer (`render-network.ts` or whatever renders risks/warnings), `network-state.schema.json`, or any file outside `gather-network-state.ts` — the design binds rendering to the existing `risks[]`/`warnings[]` surfaces with no version bump. Exception: none. If the existing renderers genuinely cannot surface these entries, that is a mismatch returned to A, not a renderer edit.
- Do not put anything into `partial_render` for the variety file — the design correction binds an unparsable file to `risks[]` only, because partial entries require site ids matching `^site-[1-9][0-9]*$` and a network-level file has none. Exception: none.
- Do not touch files owned by the parallel workers: `verify-rendered-review.ts`, `rendered-review-verify.md`, `design-prep.ts`, `record-homepage-chain.ts`, `run-satellite-live-replay.ts`, `runbook.md`. Exception: none.
- Do not bump `_state_model_version` — the new entries use existing fields only.
- Do not run `git stash` in any form — every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior, create a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 04217cad5a` and make the unit's single returned commit, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human, write no poll or sleep loop, run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity (simpler single command, configured runner, your own read/edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch, not a workaround. No human answers a seat's command and you read only your brief, so this rule reaches you only here; there is no exception.
- Stop no process by command-line pattern (`pkill -f`, `killall`); the pattern matches sibling workers' runs. Use `akrogon stop-run <run-id>` with the id the run line printed; report a run you cannot stop as stuck.

## 6. Ordered steps

1. Read `gatherNetworkState`, `state-types.ts` (`RiskEntry`), the schema's risk entry shape, and the four test cases (criteria 1–5).
2. Read `parseVarietyFindings` and `varietyFindingsPath` in `satellite-review-records.ts` and the `VarietyFindings` pair/reasons shape.
3. Implement the variety read and entry assembly in `gather-network-state.ts` (criteria 1–6).
4. Install dependencies in your worktree (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`), then run `bun test --isolate ./.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — all cases green required, not only the four variety ones (the run exercises the whole gather; your change must not break existing cases).
5. Commit once on the detached HEAD, e.g. `feat(leftover-pairs-reach-gate): STATUS lists same_design pairs from variety findings`. You change no test file — no `Test-Change:` trailer.

Advisory size: about 1 file and under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```
bun test --isolate ./.claude/skills/cast-satellite-status-report/test/run-fixtures.ts
```

Run it as written from your worktree root. You never run `akrogon verify` or the full changed-tests command — those belong to A.

## 8. Done-when, evidence and report

Done when: every acceptance criterion is met, the section 7 command passes with all four variety cases green (paste the case lines and exit code), and one commit exists on the detached HEAD containing the whole unit. Report through `hc send t4qy` with your worker name in the subject, including the commit id, the report contents below, and any mismatch. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log. At most a short excerpt is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
