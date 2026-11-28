# Plan: mockup-content-syncs-every-string

Slot A, plan.synthesis, 2026-11-24. Base 4055186fd7 (origin/main). Test commit 402a27f7d4.

## Notes for review

- N1. The leaf worktree opened on a stale base, 6e5e758549 (2026-11-19, 1271 commits behind origin/main), without the merged mockup-content-closes two-root resolve the design names. It also held uncommitted 2026-11-19 test edits from an earlier start of this slug. The branch had no commits of its own, so A saved the edits, fast-forwarded the branch to origin/main and re-applied them. `integrations/tests/lens-closure-proof.test.ts` conflicted and was rewritten against the two-root tests on main. `akrogon config` now prints `AKROGON_BASE: 4055186fd7…`. Lesson: akrogon `learnings/history/2026-11-24-leaf-worktree-stale-base.md`.
- N2. The brief names `client-voice-spine.test.ts` and `apply-change-routes.test.ts` as the replayers. The refine and repair assertions live in `website-writer-voice.test.ts`, and the write-content recording is replayed by `apply-change-recordings.test.ts` and `apply-change-proof.test.ts`. The criterion 2 proof command runs all five (proof-command rule: same results observed, more consumers run).
- N3. The brief and the design agree. Nothing overrides.

## Read first

- `docs/reference-index.md` (grounding index; it has no Lens or refine entry, a gap, not a blocker)
- `integrations/lens/closure-proof.ts` (`parseEntry`, `parseEditEvidence`, `verifyEditEvidence`, `locateEvidencePaths`)
- `integrations/lens/commands/closure-proof-input.ts` (`loadClosureProofInput`, `loadObservedContent`), `integrations/lens/commands/resolve.ts`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` Steps 7 and 8
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` and `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md`, `## Refine sync`
- `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` (recapture order) and `scripts/capture-website.ts` (`seedConsumer`, `runRefine`, `runRepair`)
- `.claude/workflow/scripts/run-apply-change-proof.ts` and `check-apply-change-proof.ts` (`--record` needs all three cases)
- `plan-sketch.patch` in this folder: the planning sketch of U1 and U2 that turned every criterion 1 case green (not committed)
- Lessons: framework `learnings/LESSONS.md` 2026-11-20 "capture inputs stranded by stamped page plan" (prep contract drift shows only at the paid capture). akrogon `learnings/LESSONS.md` "run-check tmpdir drops capture evidence" (pass `--evidence-root` outside the run TMPDIR).

## Decisions

- D1. A round is a mockup round when its `touched_files` holds a rendered surface (`.html`/`.htm`), the same signal E4 already uses. In a mockup round, an `applied_content` entry needs `replacements: [{replaced_text, applied_text}]`, non-empty, with non-blank strings. A mockup entry with no `replacements` is refused at parse, and the detail names `replacements` and says to rerun refine. A built-site round (no rendered surface) keeps its required single `applied_text` and its parse path is unchanged. The round decides this, not the entry's evidence, so a mockup entry with no `edit_evidence` still fails loud on the old shape.
- D2. Every listed literal is in evidence, checked at parse: each `replacements[i].applied_text` equals a `present` member, and each `replacements[i].replaced_text` lies inside some `absent` literal (equal, or widened around it under the existing widening rule). Resolve and verify-closures already parse first and then check every `present` and `absent` literal against the files (`verifyEditEvidence`), so every listed string reaches the file check.
- D3. The parsed entry type gets `replacements?: Replacement[]` beside `applied_text?: string`. `Replacement` is exported. `REQUIRED_FIELD_BY_DISPOSITION` keeps only `needs_operator: 'reason'`. The content claim is a discriminated union (`built_site` with `appliedText`, `mockup` with `replacements`), as in `plan-sketch.patch`.
- D4. `verify-refine-fixtures.ts` keeps its mirror of the parser and moves it to the new shape. An entry carrying `applied_text` or `replaced_text` fails its schema guard. An `applied_content` entry needs a non-empty, non-blank `replacements`. Every pair is checked against `present`/`absent`, and shared-string parity runs per `applied_text`. The fixture (already moved in the test commit) passes.
- D5. Refine prose (Step 7 and Step 8):
  - Each string an annotation changes is one replacement pair. Several changed strings make several pairs in one entry.
  - Each literal is text only, with no HTML tags and no markdown syntax, so one literal matches the decoded `final.html` and the markdown writer file.
  - `final.html` is relative to its own directory. The writer path in `paths` and `touched_files` is relative to `content_path`. This replaces "deliverable-relative" and "writer deliverable relative path".
  - Every rule that named `applied_text` now names each pair. The widening rule applies per pair.
  - The old single pair fails at parse and refine reruns.
- D6. Refine sync prose. write-content: for each entry and each pair, find an `absent` literal on the page's content region that contains `replaced_text`, and replace `replaced_text` with `applied_text` inside it. `approved: true` wraps each `applied_text`. A pair whose literal is not on the page changes nothing and is listed in `## Handoff Notes`. The landing apply-change gets the same, minus the marker. The four blueprints' `**Writer sync:**` line changes "each entry's `applied_text`" to "each entry's `replacements`" (no recording carries the blueprints, per design decision 2).
- D7. Capture commands (answers the design's "Open for the plan"). Run on a clean committed tree, each through `akrogon run-check`, with `--evidence-root` under the session scratchpad (local evidence path only, same operation):
  1. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case refine --evidence-root <scratch>/cvs-refine`, label `capture-website-refine`. Then commit the `website/refine/` recording.
  2. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case repair --evidence-root <scratch>/cvs-repair`, label `capture-website-repair`. It seeds from the committed refine recording (`restoreWorkspace(consumer, 'refine')`) and the driver refuses a dirty tree, so step 1's commit comes first. Then commit the `website/repair/` recording.
  3. `bun .claude/workflow/scripts/run-apply-change-proof.ts --case write-content`, label `capture-write-content`. It writes `.temp/apply-change-proof/evidence/cases/write-content/`.
- D8. Recording the single write-content case. `check-apply-change-proof.ts --record` refuses an evidence dir missing a case, and the grant covers only `--case write-content`. A stages `compositions` and `write-content-no-change` into the same evidence dir from their committed recordings with the mapping `apply-change-proof.test.ts` `stageEvidence` uses, runs `check-apply-change-proof.ts --evidence-dir .temp/apply-change-proof/evidence --record` (label `record-write-content`), and requires `git diff --exit-code -- .claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions .claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content-no-change`. The round trip leaves those two byte-identical, so only `write-content/` changes. The staging script lives in the scratchpad and is deleted.
- D9. `write-content-no-change` is not re-recorded. Its rendered input holds the changed `## Refine sync` text, but that section applies only "when `applied_annotations_path` is present", and the no-change handoff has none (`grep -c applied_annotations` = 0). So the edit cannot reach the no-change property (worker changes no file). Lifecycle grant rule: a wording change that cannot reach the proven property needs no fresh run. The grant names only `--case write-content`.
- D10. The connector fixture `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` keeps its `applied_text` entry. `enumerateResolvableIds` reads only ids and never calls the closure parser, so no consumer reads that shape.

## Interfaces

```ts
export interface Replacement { replaced_text: string; applied_text: string }
// AppliedAnnotationsEntry gains: replacements?: Replacement[]   (mockup applied_content)
// applied_text?: string stays                                   (built-site applied_content)
```

Manifest entry (mockup): `{"id","fingerprint","disposition":"applied_content","approved"?,"replacements":[{"replaced_text","applied_text"}...],"section_ids"?,"edit_evidence":{"paths":["final.html","<path relative to content_path>"],"present":[every applied_text...],"absent":[a literal holding each replaced_text...]}}`.

## Credentials and grant

- The design names no credential by variable. `akrogon status mockup-content-syncs-every-string` prints no `Missing:` line. Nothing blocks.
- Grant (readiness.yaml `grants[0]`, `by: standing`, bounds none): operations are the three capture commands of D7, each wrapped in run-check. Effects: paid sessions on the operator's logged-in claude CLI, writes only fixture recordings in the leaf worktree. Stop line: no consumer-repo capture, no hand-patched recording, no paid API call. Implement A records the grant reference, the run-check line, cost and session ids per launch in `implementation/report.md`.
- Budgets: neither driver takes a session or minute limit parameter, so no budget is passed. History: `u5-refine-repair` 160 s, `u6-refine-repair-capture` 232 s, `capture-write-content` 36 s. Size: minutes.
- One paid launch per operation first. A red launch stops further launches of that operation until a free reproduction of the cause passes (lifecycle grant rule).

## Waves

Wave 1 (parallel, disjoint paths, no shared test resource, no prerequisites):

- U1, parser. Owns `integrations/lens/closure-proof.ts`. Implements D1–D3 (start from `plan-sketch.patch`). Done when `bun test ./integrations/tests/lens-closure-proof.test.ts` is green and `bun run hooks:typecheck` passes.
- U2, fixture runner. Owns `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`. Implements D4 (sketch in `plan-sketch.patch`). Done when `bun run test:mockup-refine` passes.
- U3, prose. Owns `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`, `.claude/skills/write-content/subroutines/targeted/apply-change.md`, `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md`, and the `**Writer sync:**` line of `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. Implements D5 and D6. Done when `bun run contracts:verify` and `bun run skills:scan` pass (both in `cheap`).

Wave 2 (A, solo, paid). Needs U1 and U3 landed and committed, because the captures archive HEAD and the replays parse with U1:

- U4, re-records. Owns `.claude/hooks/tests/fixtures/client-voice-spine/website/{refine,repair}/`, `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content/` and `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` (the refine annotation line becomes three annotations, `hb-a3` renaming four headings). Runs D7 then D8. Every commit touching a recording path carries one `Test-Change:` trailer per changed fixture file citing the real capture run label (brief criterion 2). Shared test resource: the operator's claude login, used by U4 only.

Restart boundaries: after each of D7.1, D7.2 and D8 is committed. A rerun starts at the first uncommitted step.

## Criteria, observations and tests

### Criterion 1: parse, resolve, mockup-refine

- Boundary: `parseAppliedAnnotationsManifest`, and the `resolve` command with `--deliverable-dir` and `--content-dir` (fetch mocked, PATCH observed).
- Before: a mockup `replacements` list is refused (`applied_text` required), the single pair parses, and only `applied_text` is matched to `present`. After: the list parses, the single pair is refused, each pair's literals are checked, and the built-site pair still parses.
- Product failure caught: an 11-heading annotation closing with one heading checked, or an in-flight old manifest passing silently.
- Command: `akrogon run-check --name criterion-1 -- sh -c 'bun test ./integrations/tests/lens-closure-proof.test.ts && bun run test:mockup-refine'`. Size: seconds. Rerun trigger: any change to `closure-proof.ts`, `closure-proof-input.ts`, `verify-refine-fixtures.ts` or the refine fixture.
- Tests (commit 402a27f7d4): describe `Lens closure mockup replacements (11-string hand manifest)` (6 cases), the mockup cases moved to `replacements`, built-site cases `parses a built-site round…`, `regression: a built-site content closure…` and `Lens closure scripted round`, and `test:mockup-refine` on the moved fixture.
- Red first: `check red-criterion-1-closure: 1 …/implementation/check-red-criterion-1-closure-1795545497099-8928.log` (32 fail, 38 pass). The new 11-string cases fail, including `refuses the mockup single-pair shape` (it parses). `check red-criterion-1-mockup-refine: 1 …/check-red-criterion-1-mockup-refine-1795545505626-18592.log` (`round 1 a2: applied_content entry is missing applied_text`).
- Sketch green: `check sketch-green: 0 …/check-sketch-green-1795545548108-27273.log` (70 pass, fixture PASS). `check sketch-typecheck-2: 0 …/check-sketch-typecheck-2-1795546024527-384801.log`.

Conditions checked (each break was a temporary edit of the sketch, discarded before the test commit):

| Condition | Decision | Case | Break and red |
|---|---|---|---|
| Every replacement's applied text is in `present` | D2 | `refuses a mockup entry whose 11th applied_text is missing from present` | only the first pair checked: `check break-v1-first-pair-only: 1 …/check-break-v1-first-pair-only-1795545557109-27973.log` (11th applied and 11th replaced cases red) |
| Every replacement's replaced text is in `absent` | D2 | `refuses a mockup entry whose 11th replaced_text lies in no absent literal` | replaced check removed: `check break-v4-replaced-unchecked: 1 …/check-break-v4-replaced-unchecked-1795545557762-28316.log` |
| Mockup single pair refused (no fallback) | D1 | `refuses the mockup single-pair shape and names replacements` | fallback to `applied_text` when `replacements` is absent: `check break-v2-single-pair-fallback: 1 …/check-break-v2-single-pair-fallback-1795545557324-28073.log` |
| Built-site single pair still parses and resolves | D1 | built-site parse, built-site resolve regression, three scripted-round cases | every round read as mockup: `check break-v3-built-site-as-mockup: 1 …/check-break-v3-built-site-as-mockup-1795545557549-28184.log` (5 red) |
| Resolve checks every listed literal against the files | D2 (existing verifier) | `resolve refuses, without PATCH, while the 11th replaced string survives in the writer file` | verifier checks only the first `absent`: `check break-v5-resolve-first-absent-only: 1 …/check-break-v5-resolve-first-absent-only-1795545967013-37693.log` |
| Old-shape fixture fails `test:mockup-refine` | D4 | `test:mockup-refine` | old fixture restored under the sketch runner: `check break-v6-mockup-refine-old-shape: 1 …/check-break-v6-mockup-refine-old-shape-1795545967181-375698.log` (schema guard) |

### Criterion 2: re-recorded refine, repair and write-content

- Boundary: the committed recordings, read by the real replay consumers. The closure check uses resolve's own loaders (`loadClosureProofInput`, `loadObservedContent` with the recorded mockups dir as deliverable root and the recorded content dir as content root) and then `authorizeClosure(..., contentRootSupplied: true)`. This is the resolve path minus Lens HTTP.
- Before: the round has hb-a1 and hb-a2 with single pairs and no hb-a3, and the writer page keeps the four old headings. After: the round lists hb-a3's four quoted pairs as approved replacements. `final.html`, the refine writer page and the repair writer page hold every applied heading and no replaced one, and every applied entry authorizes.
- Product failure caught: the multi-string sync writing one string, refine recording one pair, or repair seeded from the old refine state.
- Model-facing inputs: the refine skill and subroutine text, the write-content apply-change text, `inputs/refine/annotations.json` (hb-a3), and the driver handoffs. Recordings: `website/refine/`, `website/repair/`, `apply-change-routes/recordings/write-content/`. Real consumers: `website-writer-voice.test.ts`, `client-voice-spine.test.ts` (case `(e)` recording order), `apply-change-recordings.test.ts`, `apply-change-proof.test.ts`, `apply-change-routes.test.ts`.
- Command: `akrogon run-check --name criterion-2 -- bun test ./.claude/hooks/tests/website-writer-voice.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/apply-change-recordings.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts`. Size: minutes for the captures, seconds for the replay. Rerun trigger for a fresh capture: a change to the refine or apply-change text, the refine inputs, or the happy recording (rebase).
- One-right-answer source: the client's exact pairs quoted in hb-a3's comment ("exactly: … to …"). The tests derive the expected pairs from the input, so they are not a model-choice reading. The marker placement and the wording of derived edits stay unproven by script, and the reviewing seat reads them.
- Tests (commit 402a27f7d4) in `website-writer-voice.test.ts`: `the round block records the literal…`, `an extending edit…` (moved to `replacements`), `the multi-string annotation's round entry lists every quoted pair…`, `final.html and the writer page hold every applied heading…`, `resolve accepts the recorded round…`, `repair starts from the refine recording…`.
- Red first, on the current recordings: `check red-criterion-2-writer-voice-final: 1 …/check-red-criterion-2-writer-voice-final-1795546034126-388289.log` (6 fail, 16 pass).
- "Never hand-patched" is a process bound. Each recording's `meta.json` names its capture command and source revision, and the reviewing seat compares them with the run-check lines in `implementation/report.md`.

Conditions checked:

| Condition | Decision | Case or traced reason |
|---|---|---|
| Repair is seeded from the new refine recording | D7 order | `repair starts from the refine recording…`. It is red on the current repair recording, which lacks the hb-a3 headings, and would stay red if repair were captured before the refine commit. |
| Recordings are newer than happy | D7 | existing `client-voice-spine.test.ts (e)` |
| Compositions and no-change recordings are unchanged by D8 | D8 | `git diff --exit-code` on both folders after `--record`, recorded in the report |

### Criterion 3: landing refine sync

- Read by the reviewing seat. No recording carries `write-draft-landing-copy/subroutines/targeted/apply-change.md`. Model prose cannot be proven by script (design). It must state D6's per-pair loop and the not-on-page note. Nothing is proven by run.

## Docs checklist

- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: agent doc, U3.
- `.claude/skills/write-content/subroutines/targeted/apply-change.md`: agent doc, U3.
- `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md`: agent doc, U3.
- Four blueprints' `**Writer sync:**` line: agent docs, U3.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md` refine annotation line: human doc, U4.
- `dev-build-astro/subroutines/targeted/apply-site-annotations.md`: excluded by design (built-site keeps its pair).
- `integrations/lens/README.md`: unaffected (no manifest shape there).

## Open limitations

- L1. A `present` literal that holds inline markup still cannot match the markdown writer file. D5 tells refine to pick text-only literals, and the parser does not enforce it (model choice).
- L2. The built-site manifest keeps one pair per annotation (design exclusion, CHART.md Off route).
- L3. Risk: another leaf (writers-write-the-spec-sections) captured `website/happy` today. If it lands before this leaf merges, the rebase brings a newer happy, and test `(e)` goes red until refine and repair are re-recorded (rerun trigger above).

## Implementation notes

- 2026-11-24 (check.repair B): The design’s fail-loud rerun requires a matching accepted variant, pre-refine writer copy and saved round snapshots. Rebuild and verify in a separate workspace before replacing active artifacts. Keep them in place when any recovery input is missing.

- 2026-11-24 (check.repair B): Update the refine parity row in `.claude/skills/design-create-mockup/SKILL.md` as well as the subroutine, as required by design decision 7 and D5's one-pair-per-changed-string contract.

### 2026-11-24 (implement A)

- D6 refined: both `## Refine sync` sections add "Make every page change with `Edit` and write the log with `Write`. Never write either through `Bash`: Bash writes bypass the write hooks." The first refine re-record's sync wrote the page through Bash python, skipping `preWriteValidation` (`.claude/hooks/index.ts:141`), and `website-writer-voice.test.ts` "the writer sync does" went red. Same rule shape as `admin-amend-business-records/SKILL.md:68`. Commit a849d15af1.
- Criterion 2 proof command corrected (record in `implementation/report.md`): the same five files, run with `bun test --isolate`, the repo runner's semantics.
- Model-choice reading: none added. hb-a3's pairs have a named source (the client's quoted words), and the marker placement stays read by the reviewing seat.

### 2026-11-24 (check.fix A)

- State changes and consumers ("old shape fails loud, refine reruns") refined: for a pre-upgrade mockup manifest, "refine reruns" means a round-1 restart. Move `final.html` and `_applied-annotations.json` out of the mockup folder. Then run refine at round 1 from the original chosen variant with the newest round snapshot. An appended round cannot recover: refine Step 4 records each known annotation `already_applied`, and the parser refuses the whole manifest while any round holds the old shape. The parser refusal (`integrations/lens/closure-proof.ts` `parseReplacements`) and connector `resolve.md` name this restart. The executable check is the reproduction case in `lens-closure-proof.test.ts` "Lens closure pre-upgrade mockup manifest".
- Scope note for review-B F2: the final-line reply contract lives only in `.claude/skills/write-batch/SKILL.md`, outside the owned surfaces. Its one added sentence ("Write nothing after the last of those lines") is the smallest change that gives the repair re-record a new observation under the paid-retry rule.
