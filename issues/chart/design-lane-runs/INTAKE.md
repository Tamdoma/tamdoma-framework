# Intake: design-lane-runs

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #733, #734, #735, #736, #737, #741. #736 moved from completion-log-stops to design-lane-runs at the signposts round (it edits only test-audit-design-impeccable files, slots/signposts-C.md). Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#733
- GitHub: Tamdoma/tamdoma-framework#734
- GitHub: Tamdoma/tamdoma-framework#735
- GitHub: Tamdoma/tamdoma-framework#736
- GitHub: Tamdoma/tamdoma-framework#737
- GitHub: Tamdoma/tamdoma-framework#741
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#733

# Mockup plan lookup finds _variant-assignments.yaml only under mockups/<project>/, so content verify and Lens publish halt when designs sit in mockups/

Source: Tamdoma/tamdoma-framework#733
URL: https://github.com/Tamdoma/tamdoma-framework/issues/733

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, in the Buffalo Exterminators website run, the mockups were planned and built with `output_path` and `deliverable_dir` set to `/.spec/workspaces/website/deliverables/design/mockups/`, with no project subfolder. The plan was written to `/.spec/workspaces/website/context/design/buffalo-exterminators/unit-specs/_variant-assignments.yaml`. Three later steps could not find that plan:

1. **mockups-content-verify** (`test-verify`, `verify/mockup-content-coverage`). `run-coverage.ts` halted with `MISSING_INPUT: no declared active set`. The gate handoff's `assignments_path` is not read, because the script reads `assignments_path` only from the producer (mockups-prep) handoff, and that handoff has none. Two runs passed only because the verifier made a temp copy of the producer handoff with `assignments_path` added.
2. **lens-client-review** (`dev-lens-connector`, `connectors/publish`). It halted `REVIEW_EVIDENCE_MISSING`, and the gallery generator found no designs to stage. The design review was accepted (`_variant-review/summary.json` `accepted: true`). Nothing was uploaded.
3. The first content-verify attempt also halted because the finalize handoff carries no `inputs.content_path`. The coverage script requires a design-create-mockup handoff with `content_path`, `output_path` and `deliverable_dir` (`coverage-core.ts:76-101`).

## Location

- `.claude/skills/_shared/scripts/active-set.ts` lines 56-68, `resolveAssignmentsPath`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts`
- `dev-lens-connector` publish gallery and staging scripts, which do not accept an assignments path
- `.spec/schema.md` line 1276 (artifact table: `design-create-mockup` → `/.spec/workspaces/[workspace]/deliverables/design/mockups/`) against line 846 and 1279 (`mockups/[project]/`)

## Reproduction

1. Run mockups-prep with `output_path` and `deliverable_dir` set to `deliverables/design/mockups/`, as in the schema artifact table at line 1276. The plan lands in `context/design/<project>/unit-specs/`.
2. Run mockups-content-verify, or publish in lens-client-review.

Frequency: every run with this layout (3 of 3 attempts here).

## Expected behavior

The active set resolves the same way for every consumer, whichever mockup directory layout the schema declares. Content verify and Lens publish find the declared plan without temp copies or workspace links.

## Urgency

High for client review. Lens publish is blocked, so the client cannot see the design.

Workaround: none is applied yet. Candidates are a link at `mockups/_variant-assignments.yaml` pointing to the unit-specs plan, or recording a selection in state, but the selection would be untrue because the client has not chosen.

## Suspected cause

Supported hypothesis: `resolveAssignmentsPath` looks in three places:
- an explicit path
- `<variantsDir>/_variant-assignments.yaml`
- a derived `context/design/<project>/unit-specs/` path, but only when `variantsDir` matches `deliverables/design/mockups/<project>`

A flat `mockups/` dir matches neither default. Callers that cannot pass an explicit path (the Lens gallery and staging scripts, and the coverage script, which reads the path only from the producer handoff) then see an empty active set.

Contributing: `.spec/schema.md` declares both layouts. The orchestrator re-added `output_path: mockups/` after the handoff resolver dropped it, following line 1276.

Whose view: agent.

Files read:
- `active-set.ts` 50-75
- `coverage-core.ts` 70-120
- `.spec/schema.md` lines 198, 846, 1276 and 1279
- the test-verify and dev-lens-connector replies and logs from 2026-11-19

Not inspected: the Lens gallery and staging script internals beyond the connector's report that they take no assignments-path option.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "active-set variant-assignments" (limit 8) and "REVIEW_EVIDENCE_MISSING" (limit 5).

## Source: Tamdoma/tamdoma-framework#734

# Design skills cannot run on Claude Fable 5.2: no Fable batch slot or oracle model, and recorded-session tests break on any pin change

Source: Tamdoma/tamdoma-framework#734
URL: https://github.com/Tamdoma/tamdoma-framework/issues/734

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Run `design-create-design-system` and `design-variant-batch` on `claude-fable-5-2` at `medium`, through a dedicated Fable batch slot. Planning, finalize, audits and the Lens upload stay on their current pins. The change below was applied locally and used for a full design phase (design system, one homepage variant, two redesign rounds, finalize, content verify, audit, Lens publish). Ship it as is:

- `.claude/skills/_shared/constants/batch-slot-pool.json`: new group `{"name":"fable","model":"claude-fable-5-2","effort":"medium","members":["meta-batch-slot-11"],"capacity":1}`. Slot files regenerated with `.claude/skills/_shared/scripts/make-batch-slots.sh`, so every slot description reads "of 11", and `meta-batch-slot-11/SKILL.md` is new.
- `design-create-design-system/SKILL.md` and `design-variant-batch/SKILL.md` frontmatter: `model: claude-fable-5-2`, `effort: medium`.
- `.claude/workflow/effort-pins/design-fable.md`: the pin basis record.
- `.claude/workflow/scripts/contracts-verify.ts`: `ExpectedModel` gains `'claude-fable-5-2'`. `EFFORT_ORACLE` entries for the two skills and `meta-batch-slot-11` are `paired_check` against `design-fable.md`.
- `.claude/hooks/tests/skill-effort-pins.test.ts`: the slot count is 11.
- Recorded-session tests check each recording against the pin it was recorded at, not the live skill pin:
  - `declared-surfaces.test.ts`: per-stage `recordedPin`. The `skillPin` helper was removed.
  - `media-intake-spine.test.ts`: uses `session.tier_check`.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated with `scan-context-loading.ts`.

Done when: `bun run hooks:verify` passes with the Fable pins, and a design-variant-batch round dispatches on `meta-batch-slot-11` without `slot-worker-pin-mismatch`.

## Observation

The operator asked for the design system and homepage to be made by Claude Fable 5.2 Medium.

- The framework had no batch slot with that model, so `design-variant-batch` could not dispatch (the effort guard enforces `slot-worker-pin-mismatch`).
- `contracts-verify.ts` `ExpectedModel` did not include a Fable model.
- After the pins changed, `hooks:verify` failed in recorded-session tests (`media-intake-spine` stages 4 and 5, and `declared-surfaces` design-system), because they compared old recordings with the live skill pin. Context-loading coverage also drifted.

## Location

The batch slot pool, the design skill frontmatter, `contracts-verify.ts` `EFFORT_ORACLE`, and `.claude/hooks/tests/` (declared-surfaces, media-intake-spine, skill-effort-pins).

## Reproduction

Change any recorded skill's pin and run `bun run hooks:verify`. Or dispatch design-variant-batch at a model no slot group carries.

## Expected behavior

A pin change needs only the pin, its basis record and, for batch workers, a slot group. Recorded sessions stay valid at the pin they were recorded at.

## Urgency

Medium. A model choice for one phase needs framework edits in about 20 files. The local change works and is in use.

## Suspected cause

Supported hypothesis: recorded-session tests read the live frontmatter pin instead of the pin stored with the recording. The slot pool has no group for models outside opus and sonnet.

Whose view: agent.

Files read: the files listed in the decision, plus `.claude/hooks/infrastructure/effort-guard.ts`.

Not inspected: other recorded-session tests that may read live pins.

Related reports: Tamdoma/tamdoma-framework#729. It holds the same recorded-pin change for the write-review-copy tests, for a different skill. Searched Tamdoma/tamdoma-framework, all states: "batch slot fable" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: Tamdoma/tamdoma-framework#735

# validate-spec-path refuses underscore-prefixed deliverable names, so mockups-finalize cannot write _variant-notes.md and its other notes files

Source: Tamdoma/tamdoma-framework#735
URL: https://github.com/Tamdoma/tamdoma-framework/issues/735

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Accept an optional leading underscore in the name segment of the workspace deliverable pattern in `.claude/hooks/validation/validate-spec-path.ts`:

```diff
-      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
+      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/(_?[a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
```

This was applied locally and verified. The hook tests pass, and two later finalize runs wrote `_variant-notes.md`, `_mockup-notes.md` and `_photo-treatments.yaml`.

Done when: a design-create-mockup finalize run writes its underscore-named notes files under `deliverables/design/mockups/` with no spec-path refusal.

## Observation

On 2026-11-19, mockups-finalize (`design-create-mockup`, handoff `0889dd04-8f1b-434b-8679-c16dddf9df95`) ended PARTIAL. The spec-path hook refused its writes of `_variant-notes.md`, `_mockup-notes.md` and `_photo-treatments.yaml` under `/.spec/workspaces/website/deliverables/design/mockups/`. The skill's contract names these files with a leading underscore.

## Location

`.claude/hooks/validation/validate-spec-path.ts`, `buildWorkspaceOutputPatterns`, workspace deliverable pattern (around line 112). The workflow is local-business-website, phase mockups-finalize.

## Reproduction

Write any `_name.ext` file directly under `.spec/workspaces/<ws>/deliverables/<category>/<skill>/`.

## Expected behavior

Framework-named underscore files in a deliverable dir pass the spec-path check.

## Urgency

High while unfixed. Finalize cannot complete, which blocks content verify, the audit and the Lens client review. There is no workaround besides the fix.

## Suspected cause

Supported hypothesis: the name group `[a-z0-9-]+` has no underscore, while several skills name side files with a leading `_` (`_variant-notes.md`, `_batch-assignments.yaml`, `_coverage-report.json`).

Whose view: agent.

Files read: `validate-spec-path.ts`, and the finalize log for handoff 0889dd04.

Not inspected: other spec-path patterns, such as context and shared, for the same gap.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "validate-spec-path underscore" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: Tamdoma/tamdoma-framework#736

# Impeccable audit default route ends LOG_RESIDUE on a design system because step 6 requires 1440/390 screenshots of a Markdown/YAML artifact

Source: Tamdoma/tamdoma-framework#736
URL: https://github.com/Tamdoma/tamdoma-framework/issues/736

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Scope the default-route screenshot step to HTML artifacts.

In both `.claude/skills/test-audit-design-impeccable/SKILL.md` (Process step 6 and the checklist line) and `subroutines/phases/whole-skill-default.md` (step 6 and line 118):
- Desktop and mobile evidence is captured "of each audited HTML artifact".
- Add: "When no audited artifact is HTML (a design system's Markdown and YAML), capture nothing; this is complete coverage, not residue."

This was applied locally. The rerun audit of the design system passed with `coverage: complete`.

Done when: design-system-impeccable-audit on a Markdown and YAML design system ends DONE with complete coverage and no screenshots.

## Observation

On 2026-11-19, design-system-impeccable-audit (handoff `a040f8f0`) audited `.spec/shared/deliverables/design/design-system/` (design-system.md, tokens.yaml, promotion.yaml) and found 0 findings. It still ended PARTIAL, and the completion hook blocked it with LOG_RESIDUE. The run had skipped the 1440px and 390px screenshots, because nothing in the audited set renders in a browser.

## Location

The test-audit-design-impeccable default route, step 6, in local-business-website phase design-system-impeccable-audit.

## Reproduction

Run the default route on a design system deliverable that holds only Markdown and YAML.

## Expected behavior

The audit completes when it has audited every artifact. Screenshots apply only to renderable artifacts.

## Urgency

Medium. Every design-system audit blocks and needs a manual rerun or an override.

## Suspected cause

Supported hypothesis: step 6 requires the desktop and mobile capture with no condition on artifact type, so the agent must either invent a render or record the capture as residue.

Whose view: agent.

Files read: `SKILL.md` step 6, `whole-skill-default.md` step 6, and the audit logs for handoffs a040f8f0 and 66cd8352.

Not inspected: the `composition-slots` route.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "impeccable screenshot design system" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: Tamdoma/tamdoma-framework#737

# Motion vocabulary check fails a reveal script that calls querySelectorAll through a document alias (d.querySelectorAll)

Source: Tamdoma/tamdoma-framework#737
URL: https://github.com/Tamdoma/tamdoma-framework/issues/737

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, mockups-finalize (handoff `0889dd04-8f1b-434b-8679-c16dddf9df95`) failed the motion check on `variant-01-lakeshore-modern.html`. The variant's reveal script bound `document` to a local (`d`) and called `d.querySelectorAll(...)` near line 1099. The behaviour was correct in the browser. After the designer rewrote the call as a literal `document.querySelectorAll`, the check passed (finalize 6450248b and 89fb4b47).

## Location

`.claude/skills/_shared/libraries/motion-vocabulary/index.js`, `unwrapQuery` (around lines 405-419). It returns null unless the callee object is the bare identifier `document`.

## Reproduction

A mockup script that does `const d = document; d.querySelectorAll('[data-animate]')...` fails the motion check. `document.querySelectorAll(...)` passes.

Frequency: every time.

## Expected behavior

Not provided. Either the check accepts an unshadowed alias of `document`, or the design kit states the literal form as a rule so designers write it the first time.

## Urgency

Low to medium. It costs one designer round (a full Fable fork here).

Workaround: tell the designer to use a literal `document.querySelectorAll`.

## Suspected cause

Supported hypothesis: the syntactic matcher accepts only the literal `document` identifier, and no authoring rule in the design kit tells the designer this.

Whose view: agent.

Files read: `motion-vocabulary/index.js` 405-425, and the finalize logs.

Not inspected: whether the design-variant-batch kit already names the literal form somewhere.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "motion-vocabulary querySelectorAll" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: Tamdoma/tamdoma-framework#741

# handoff-resolver drops a not-yet-created output_path overlay as AMBIGUOUS (invalid_overlay_missing_on_disk), so producer handoffs lose their output directory

Source: Tamdoma/tamdoma-framework#741
URL: https://github.com/Tamdoma/tamdoma-framework/issues/741

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, `bun .claude/hooks/infrastructure/handoff-resolver.ts draft design-create-components --mode blueprint --phase design-components --overlay <file>` returned `status: AMBIGUOUS`. The overlay set `inputs.output_path` to `/.spec/workspaces/website/deliverables/design/components/buffalo-exterminators/`, a directory the skill is about to create. The drafted handoff had no `output_path`:

```
'ambiguous_fields': [{'key': 'output_path', 'status': 'AMBIGUOUS', 'source': 'user_overlay', ..., 'reason': 'invalid_overlay_missing_on_disk'}],
'verification_actions': [{'key': 'output_path', 'action': 'glob', ..., 'reason': 'user overlay path must exist before spawn'}]
```

The same thing happened earlier in this run on the design-create-design-system and design-create-mockup (mockups-prep) drafts, where `output_path` (and once `design_system_path`) was missing from the draft. Each time the orchestrator re-added the path by hand before dispatch. `pretool-skill` then created the declared output directory and the skill ran normally.

## Location

`.claude/hooks/infrastructure/handoff-resolver.ts`:
- `checkOverlayEntryPath` (around lines 819-835) treats every `type: path` overlay value that is not on disk as AMBIGUOUS.
- `addOverlayMissingAmbiguity` is at around lines 562-580.

The flagged inputs are output directories declared as manifest inputs: `output_path` on design-create-components, design-create-mockup and design-create-design-system.

## Reproduction

Draft any producer skill whose manifest declares `output_path` as a `type: path` input, with an overlay pointing at a directory that does not exist yet.

Frequency: every first run of a producer (3 of 3 here).

## Expected behavior

An overlay path that names the skill's own output location resolves, because the directory is created at dispatch. Input paths that must already exist stay checked.

## Urgency

Medium. A dropped `output_path` is easy to miss. The draft's `status` reads AMBIGUOUS, but the handoff file is still written without the key, and the skill then halts or writes to a default location.

Workaround: re-add `output_path` to the drafted handoff before dispatch.

## Suspected cause

Supported hypothesis: the resolver's existence check does not tell producer-owned output paths (declared in `produces` or used in `spec_path_pattern`) apart from consumed input paths. It applies "must exist before spawn" to both.

Whose view: agent.

Files read: `handoff-resolver.ts` 545-600 and 808-835, the resolver output for the design-components draft, and `design-create-mockup/SKILL.md` lines 25, 117-119 (`spec_path_pattern: "[output_path]/"`).

Not inspected: how `requiresVerification` and the manifest `produces` metadata could mark output inputs.

Related reports: Tamdoma/tamdoma-framework#733 (open). It is the same run's mockup directory layout problem, which is a different defect. Searched Tamdoma/tamdoma-framework, all states: "invalid_overlay_missing_on_disk" and "handoff-resolver output_path" (limit 6 each), plus the filer's reports since 2026-11-17 (limit 40).

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.
