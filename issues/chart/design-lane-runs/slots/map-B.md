# Map: design-lane-runs, slot B

Source: two Explore passes over main, key lines spot-checked. Paths are under `.claude/` unless they start with another root.

## Root finding across #733, #735, #741

R0. The three path seeds share one cause: the flat `mockups/` layout. Every surface but one declares `mockups/[project]/`.
- Flat: the artifact-table row `workspaces/website/blueprints/local-business-website.md:1408`, and the same row in `national-brand-website.md:1342`, `ecommerce-website.md:1329`, `landing-pages/blueprints/advertising-landing-page.md:1108`. `.spec/schema.md` is generated from the blueprint and is not in this repo.
- Project: `local-business-website.md:974`, `design-create-mockup/subroutines/prep/variant-planner.md:407,412`, the regex at `skills/_shared/scripts/active-set.ts:64`, `workflow/scripts/select-mockup.ts:155-171` (`depth === 1`).
- Chain: #741 drops `output_path`, the orchestrator re-adds it from the flat row (#733 "Contributing"), then #733 and #735 fire. With `mockups/[project]/`, `validate-spec-path.ts:112` already allows underscore files through its `\/.+` tail (run against the current regex).

## Per seed

### #733 reproduces
- `active-set.ts:59-68` `resolveAssignmentsPath` returns `undefined` for a flat dir.
- Callers without an explicit path: `dev-lens-connector/scripts/check-review-evidence.ts:141`, `stage-publish-set.ts:105`. No Lens script takes an assignments argument.
- `mockup-paragraph-coverage/scripts/lib/coverage-core.ts:19-37` reads every field from the producer handoff reached through `inputs.phase_handoff_path`.
- A second lookup with the same gap: `select-mockup.ts:155-171`.
- Mismatch: an empty active set at `check-review-evidence.ts:141` leads to `REVIEW_EVIDENCE_STALE` (`:145`). `REVIEW_EVIDENCE_MISSING` is raised at `:89,101,133,139`. The plan reproduces the Lens halt on a fixture first.

Fork F1, which layout is declared:
- F1a: one layout, `mockups/[project]/`. Fix the four blueprint rows. Lookups stay as they are. A flat dir halts by name. Removes the class. Breaks Buffalo's flat tree until it moves its files (consumer side, signpost 6a).
- F1b: every lookup supports both layouts. Two projects in one workspace collide in a flat dir.
- F1c: carry `assignments_path` through every consumer (Lens scripts, gate handoff). Still leaves two layouts.
- Pick F1a.

Questions:
- Q1: which handoff does `mockups-content-verify` pass as `phase_handoff_path`? The report's third halt (no `inputs.content_path`) suggests the finalize handoff, while `coverage-core.ts:78` needs the prep-shaped one. Not inspected.
- Q2: does the resolver derive a default `output_path` from the artifact row? If yes, F1a fixes the default too.

Pitfall: the two plan lookups can drift. Removal: one flat-dir test per lookup.

### #741 reproduces
- `hooks/infrastructure/handoff-resolver.ts:826` tests only `entry.type === 'path'`. `:845-847` and `:1074-1075` skip the assignment, so the key is omitted.
- No exemption exists. `outputs.*` already get one (`:1206`, "the destination need not exist yet").
- `output_path` is a plain `type: path` input in `design-create-components/SKILL.md:77-79`, `design-create-design-system/SKILL.md:60-62`, `design-create-mockup/SKILL.md:25-27`.
- Contradicts the report: `hooks/pretool/pretool-skill.ts:516-529` creates only `outputs.deliverable_dir` and the log dir, never `inputs.output_path`.
- The resolver CLI only prints (`:1289-1293`). Where the keyless handoff file gets written was not found.

Fork F2, how the resolver knows a path is the skill's own output:
- F2a: an explicit flag on the manifest entry (one frontmatter word on each producer's `output_path`). The `:826` branch skips flagged entries. A wrong output path is still caught by `validate-spec-path` at write time.
- F2b: derive from `spec_path_pattern` or `produces`. Incomplete: only mockup has `spec_path_pattern` (`:117`), only components has `produces` (`:112-114`), design-system has neither.
- F2c: exempt the key name `output_path`. Smallest, but a name rule hides a consumed `output_path` of another skill.
- Pick F2a. The plan greps every skill declaring `output_path` as an input and flags the producers.

Fork F3, the silent drop: the seed's urgency is that an AMBIGUOUS draft still becomes a handoff without the key. F3a leaves that alone (F2 removes the trigger). F3b makes the writer refuse an AMBIGUOUS draft. Pick F3a. F3b needs the writer located first.

### #735 reproduces (lock)
- `hooks/validation/validate-spec-path.ts:112` has no `_?`. The lock's diff applies as written.
- Same name group, untouched by the lock: `:228` (category deliverable), `:332` (shared deliverable). No underscore file under `shared/` was found.
- No test in `hooks/tests/validate-spec-path.test.ts` asserts an underscore name either way.

Finding against the lock's done-test, Fix-bar: the done-when names a finalize run writing under flat `deliverables/design/mockups/`. Under F1a that layout is no longer declared, so the leaf could not run its own done-test on a valid project. Consequence: the leaf blocks or forces F1b. Remedy inside the lock: keep the regex verbatim and prove it with a hook test on `deliverables/design/mockups/_variant-notes.md`, `_photo-treatments.yaml` and `_variant-review/summary.json`. The consumer's two finalize runs are the live evidence (seed-decision-735.md). No paid run.

### #734 does not exist on main (lock)
Current state:
- `skills/_shared/constants/batch-slot-pool.json` has two groups and ten slots.
- `workflow/scripts/contracts-verify.ts:422` `ExpectedModel` has no Fable id. `EFFORT_ORACLE` (`:435-464`) has no entry for either design skill. They take the default at `:590`.
- `workflow/effort-pins/design-fable.md` is absent.
- `make-batch-slots.sh:9,14` derives "of N" from the pool and creates new dirs.
- `hooks/tests/skill-effort-pins.test.ts:107-124,169` hard-codes slots 1-10.
- Live-pin readers: `declared-surfaces.test.ts:71-76,128`, `media-intake-spine.test.ts:862-866,1004,1158`. The media-intake recordings already carry `tier_check` (`fixtures/mockup-bundle/recordings/mockups-b1/session.json:27-32`). The declared-surfaces `design-system/meta.json` holds no child pin, so its `recordedPin` is a constant in the test, checked against the child transcript.
- `hooks/tests/scan-context-loading.ts --check` runs in `hooks:verify-libraries` (`package.json:195`).

Findings, none at the Fix bar:
- X1: `design-create-design-system` has no `batch:` line (`SKILL.md:12` `context: fork`). It runs at its own pin, not through slot 11. The slot serves `design-variant-batch` only.
- X2: `hooks/infrastructure/effort-guard.ts:83` `modelFamily` matches opus, sonnet, haiku only. A host whose `availableModels` lists family names blocks the Fable pin as `model-not-available` (`:131-133`). An exact id passes. Outside the lock's file list. Open: whether that setting has a Fable family name.
- X3: nine more tests read live pins (`composition-spine.test.ts:152`, `csp-spine.test.ts:126`, `schema-spine.test.ts:105`, `finished-site-review.test.ts:85`, `writer-proof.test.ts:74`, `video-intake-recordings.test.ts:123`, `motion-probe-judgment.test.ts:65`, `check-shape-inline-trace.test.ts:29`, `backlink-audit-spine.test.ts:204`). None names the two skills, so `hooks:verify` passes with the lock as written. They break on the next pin change (#729 hits `writer-proof`).
- X4: recorders hard-code opus for these skills (`workflow/scripts/record-mockup-bundle.ts:81,986`, `record-mockup-video.ts:1315`). A later re-record would launch or label at the old pin. Removal: the recorder reads the live pin. Outside the lock.

Key part: the exact consumer diff lives in the Buffalo working tree, made against an older release. The plan re-applies the listed changes on main.

### #736 reproduces (lock)
- `skills/test-audit-design-impeccable/SKILL.md:144` and `subroutines/phases/whole-skill-default.md:85` require 1440 and 390 captures with no artifact-type condition.
- The lock's "checklist line" and "line 118" are `SKILL.md:177` and `whole-skill-default.md:118`. On main these are connector-routing lines without 1440/390 wording. The worker places the lock's sentences by intent, not line number.
- No hook, script or test requires screenshot files for the default route. The fix is text only.

### #737 reproduces
- `skills/_shared/libraries/motion-vocabulary/index.js:414-418` `unwrapQuery` accepts only the unshadowed identifier `document`.
- The library already tracks bindings (`collectBindingContext`, `:514-525`).
- No kit file states the literal form as a rule. Examples only: `design-create-mockup/kit/pattern-mockup-template.html:101`, `libraries/motion-reference.md:221`.

Fork F4:
- F4a: accept a `const` alias whose initializer is the global `document`, using the existing binding context. Removes the class. Bound it to `const`, direct initializer, unshadowed.
- F4b: a kit rule telling the designer to write the literal form. It fails again whenever the model ignores it, at one Fable round each.
- Pick F4a. It loosens a check and adds none (signpost 3a).
- Proof: new cases in `motion-vocabulary/fixtures/corpus.json` (alias passes, reassigned `let` alias fails, the existing shadowed-parameter case at `:389` still fails).

## Leaf split

Six leaves, one per seed, no blocked-by edges (no leaf consumes another's output):
- L1 fable-design-pins (#734)
- L2 underscore-deliverable-names (#735)
- L3 impeccable-html-captures (#736)
- L4 motion-document-alias (#737)
- L5 resolver-keeps-output-path (#741)
- L6 one-mockup-layout (#733)

## Done-tests and what they rest on

| Leaf | Zero-cost proof | Needs a paid model run |
|---|---|---|
| L1 | `bun run hooks:verify` green. Slot 11 dispatch through the existing `slot-dispatch.test.ts` and `effort-guard.test.ts` paths with a Fable worker pin. | The lock's "a design-variant-batch round dispatches on meta-batch-slot-11". One Fable launch. The host must offer `claude-fable-5-2`. |
| L2 | Hook test on three underscore paths. | None, if A accepts the consumer runs as the live evidence. |
| L3 | None. No script reads this text. | One impeccable audit on a Markdown and YAML design system. If a recording of this route exists, re-record it (Q3: does one exist?). |
| L4 | Corpus fixtures through `scripts/verify-fixtures.ts`. | None. |
| L5 | `hooks/tests/handoff-resolver.test.ts` case: an overlay `output_path` missing on disk stays in the draft, a missing consumed path stays AMBIGUOUS (`:363-382`). | None. |
| L6 | Blueprint rows fixed. A flat-dir fixture halts by name in `readActiveSet` and `select-mockup`. | None. |

To observe before handoff:
- the consumer diff for L1 is readable
- the host model list includes the Fable id
- Q1 and Q2 answered from main
- the Lens halt reproduced on a fixture
