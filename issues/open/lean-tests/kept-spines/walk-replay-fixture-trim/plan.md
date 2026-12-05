# Plan: walk-replay-fixture-trim

Slot A synthesis, plan.synthesis, implement mode inline. Sources: leaf `brief.md` + `design.md` (locked), standing-design, live checkout at worktree HEAD `731cdf04a8` (clean tree). No `Open for the plan:` questions exist in the design; no brief/design conflict found.

## Gap decisions

### D1 · "no test reads" is measured by the deletion run alone, no static reader scan

Operationally: delete every file in `unit-outcome/` that is not manifest-named, not a transcript and not excluded by the design, then run the six design readers; any red implicates a deleted file, which is restored and ledgered as read. A file that survives deletion with all readers green and per-case output identical is, by definition of the criterion, read by no test. Reason: the brief's own proof form is the deletion run, and readers consume most of this folder through hash-based seeding (`seedSite` copies input dirs verbatim; `materialize` walks `seeded-files.json` entries) rather than by name, so a `git grep` name scan misses real reads and over-protects unread verbatim copies. Rejected alternative: a static `git grep` reader list as the membership test (the sibling spine-trim leaves' method), which measures the wrong property here — fixture bytes flow through verbatim copies and manifest iteration, not through file names in test source.

### D2 · "the same per-case output" is a junit per-case diff, not stdout

Each reader runs twice per side (before-deletion tree, after-deletion tree) through `bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=<path> ./<file>`; the junit rows are normalized (time/host attributes stripped) into sorted `name:pass|fail` lines and the two sides must diff empty. Whole files are run, never `-t` filters (lesson 2026-12-05: the joiner trap can select zero cases green). Reason: console output carries timing noise, while a case set change (a deleted input silently filtering a case out of `satellite-review-spine`'s `specCases` enumeration) is exactly the failure this criterion exists to catch and only a per-case comparison sees it. Rejected alternative: green-before green-after with no case-level comparison.

### D3 · Folder size is measured as byte-sum of tracked files, both measures recorded

`git ls-files -z .claude/hooks/tests/fixtures/unit-outcome/ | xargs -0 stat --printf=%s | awk '{s+=$1} END {print s}'` is the keyed measure (matches the brief's 67.8 MB figure); `du -sb` is recorded alongside. Reason: du's block size inflates to 77 MB on this machine and depends on the filesystem, while the criterion compares before/after, so it needs a measure independent of the checkout. Rejected alternative: du alone.

### D4 · Recording README.md files follow the criterion's letter: deletable

They are not manifests, not transcripts, not manifest-named and read by no test (`evidence.json` carries the capture command that fixtures.md's stamp rule requires; the re-derivation history lives in git history). They go in with the rest of the candidates; the deletion run confirms no reader fails. Reason: the brief names exactly what stays (manifests, transcripts, manifest-named paths) and READMEs are none of those. Rejected alternative: keeping them as documentation — nothing else in this leaf is protected by a documentation argument, and the brief's exclusion list is closed.

## Proof form per criterion (first form that holds, in proof order)

- **Criterion 1** (no candidate remains; every manifest/transcript/manifest-named path stays): recorded run. No kept end-to-end test proves it (nothing runs the candidate scan), no step can join one, and the result is a one-time tree state — the leaf's product is the deletion itself, so the deletion run is the record. Evidence not in tests: below.
- **Criterion 2** (readers pass before and after with same per-case output, recorded): recorded run. The readers run under `framework:verify` as a suite, but the before/after pair on this leaf's exact tree states exists only in this leaf's recorded runs. Evidence not in tests: below.
- **Criterion 3** (folder size before and after recorded, zero savings acceptable): recorded run. A size observation cannot be a test. Evidence not in tests: below.

No criterion needs new proof machinery: `bun test` junit reporter (verified in installed Bun 1.4.5 `--help`), git, stat and awk all exist at AKROGON_BASE. No new test file, no test edit, no product code — consistent with the design's leaf architecture (owned: fixture files only) and standing-design's records-not-tests line for this chart.

## Evidence not in tests

### C1 — deletion-run record

- Real boundary: `git rm` inside `.claude/hooks/tests/fixtures/unit-outcome/` on the leaf branch.
- State before/after: before = full tree at the leaf's pre-deletion commit; after = tree with candidates removed and every red-implicated file restored.
- Product failure it catches: a deleted file a reader actually consumes turns a reader red in the criterion-2 after-run (the same pair of runs is one operation); a manifest, transcript or manifest-named path touched shows up in the exclusions audit below.
- Observation commands, recorded in `implementation/report.md`:
  1. the candidate scan re-run on the post-deletion tree (a shell/python one-liner inside the recorded command, not committed machinery) printing every survivor with its protection class — output must show no file outside the protected classes (manifest-named mirror entry, capture-manifest-named capture file, transcript, restored-as-read ledger entry);
  2. `git diff --stat` of the deletion commit restricted to the folder, cross-checked so every deletion path is outside `rendered-review/*/recording/seeded-files.json` entries, outside `agent-*.jsonl`, outside capture-manifest names — the exclusions audit.
- Size: seconds for the scan and audit; minutes for the reader runs it shares with C2.
- Rerun trigger: any change to the fixture folder or to a reader test.

### C2 — reader before/after record

- Real boundary: the six design readers as whole-file `bun test` runs (the runner idiom the repo lanes use per file; the junit flag verified present).
  - `.claude/hooks/tests/unit-outcome-spine.test.ts` — covers the walk-control replay surface: it materializes each recording's `seeded-files.json` mirror and asserts `skipped` empty, so a deleted mirror file fails it.
  - `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — the second walk-control replay surface (throws on a missing mirror entry; also checks the recorded review result against each case's expected result).
  - `.claude/hooks/tests/satellite-review-spine.test.ts`
  - `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts`
  - `.claude/hooks/tests/rendered-review-case-labels.test.ts`
  - `.claude/hooks/tests/removal-pins.test.ts` — a negative reader: it asserts `unit-outcome/extraction-review` absent; it cannot go red from this leaf's deletions but runs for the record.
- State before/after: junit-normalized per-case pass/fail maps on the pre-deletion commit vs the deletion commit; empty diff required.
- Product failure it catches: deleting a file any of these readers consumes, including silent case-dropout (`loadRenderedReviewCase` throw or the spine's `specCases` filter shifting).
- Observation commands: the six `bun test --isolate --timeout=30000 --reporter=junit --reporter-outfile=<path> ./<file>` runs per side plus the normalization/diff one-liner, all verbatim in report.md. `photo-carry` runs whole-file rather than through `test:audit-satellite-network:unit` because that lane is a multi-file aggregate; the lane composes the same runner per file.
- Size: seconds to minutes per file (selftest timings record 297 ms for unit-outcome-spine, 3.8 s for satellite-review-spine; photo-carry and check-unit-outcome-proof unknown, expect minutes at most). Restart boundary: each file's run is independent.
- Rerun trigger: any change to the fixture folder, a reader test, or `lib/rendered-review-case.ts` seeding.

### C3 — size record

- Real boundary: the tracked fixture folder.
- State before/after: keyed byte-sum and `du -sb` on the pre-deletion commit and on the deletion commit, both recorded in report.md with zero savings recorded as-is.
- Observation commands: the D3 commands, verbatim. Size: seconds. Rerun trigger: any deletion change.

## Conditions traced

- C1 "every manifest, transcript and manifest-named path stays": a decision-violating deletion is reachable only through the candidate computation; the exclusions audit (C1 observation 2) compares the deletion paths against `seeded-files.json` entries, `agent-*.jsonl` and capture-manifest names in the same run that produces the record — the scan and audit run over the final tree, where the kept state lives. Verified at planning: mirror content matches `seeded-files.json` exactly in all five recordings (0 extra, 0 missing), and capture dirs carry zero files unnamed by their capture manifest — so the manifest-protected classes are exact and the audit is computable.
- C2 "passes before and after with the same per-case output": the before-runs execute on the pre-deletion commit in the implement session, before any deletion lands; a before-run already red blocks the leaf as-is (the criterion's evidence is then unobtainable and the red-check rule applies).
- C2 "no test file changes": the only commit is the deletion; `git show --stat` of it, recorded, shows fixture paths only.
- No freshness, retry, refusal or time-window conditions in the criteria. No model-choice criterion exists in this leaf: candidate membership is mechanical under D1 (the deletion run decides), and no count, share or text match decides anything.
- Time-dependence: none — no expectation depends on calendar time.

## Environment and grants

`akrogon status walk-replay-fixture-trim` shows no `Missing:` lines; the declared `GOOGLE_OAUTH_*` env names are repo-wide config and no proof command here uses them — every run is local, headless and over committed recordings. `grants: []` empty, none needed; no paid call anywhere in the leaf (standing-design spine rule).

## Docs

No agent or human doc affected: `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/docs/`, `.claude/guides/` and the repo READMEs name neither the folder nor its inventory (verified by grep). The READMEs inside the fixture folder are covered by D4 — they are deletion candidates, not docs to update.

## Red command

`Red run: none` — no new test file is planned and no step is added to a kept test; the design forbids both (leaf architecture: fixture files only) and every proof form is a recorded run, so there is nothing to run red at planning. No recorded run in this leaf is a bug-fix red-before either: the leaf is a trim, not a repair.

## Notes for review

- Expected savings are small and possibly zero (criterion 3 anticipates this): of the 67.8 MB, the mirror (29.1 MB) is manifest-named, capture files (25.5 MB) are capture-manifest-named, and transcripts (8.9 MB) stay by the brief — the unprotected surface is at most the case-side build/input content plus small metadata (~4 MB), and the deletion run decides how much of that survives.
- The brief line "the replay hashes manifest-named PNGs by path" matches the live surfaces: `seeded-files.json` names the consumer-relative capture paths and both replay tests hash every entry's bytes.
- "The walk-control replays" in the design's reader list resolves to the two existing replay tests (`unit-outcome-spine.test.ts`, `check-unit-outcome-proof.test.ts`); the design's `Consumers:` paragraph speaks of lean-walk-control's future consumption, which is out of scope here and needs no action.
- Real open limitation preserved: whatever survives the trim is pinned until lean-walk-control rebuilds walk control (D3 correction); this leaf does not shrink transcripts even where a compact form would be smaller.

## Implementation notes

2026-12-05: plan D3's keyed byte-sum command `stat --printf=%s` does not produce the stated result — GNU stat `--printf` emits no newline separator, so awk sums one concatenated digit string (`+inf`). Replaced with `stat --format='%s'` (same inputs measured, before sum 67,784,346 matches the brief figure and both du readings; before/after differ by exactly the deleted bytes). Both du variants printed the same value as the keyed sum on this machine, so the correction carries no measure change beyond restoring function. Evidence: implementation/report.md "Proof-command correction".
