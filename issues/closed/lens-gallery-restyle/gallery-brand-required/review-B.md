# Review B: gallery-brand-required

Date: 2026-10-26
Phase: check.review
Base: `92702840eeb64e09b7a9e495794c41f131d338ed`
Reviewed head: `c79217763fd9990e4654d43e320721ae0c207126`
Verdict: **fix**

## Fixes

### F1: Google font notes pass without delivering the gallery font

Location: `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts:254`.

Real source: `design-create-mockup/subroutines/build/variant-builder.md` Step 3 permits `source: google` and records its `embed_url`. The recorded output `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-03-counter-and-trade.html:9` supplies Bricolage Grotesque with an actual Google stylesheet URL. Its variant loads that stylesheet at line 13. This is a recorded producer output, not an invented family.

Trace: copy that recorded note into a complete gallery presentation, select its Bricolage Grotesque family, then generate → stage → gate. All three commands exit 0. The generated gallery contains neither the note's stylesheet URL, an `@import`, nor an `@font-face`. `fontHeadLines` emits only provider-embed/local resources, while the gate accepts the Google note as family coverage.

Consequence: a client gallery silently renders its fallback although Step 2.9 reports success. Violates brief C5 and the binding design requirement that a named non-system font load from its recorded resources. Plan D4's choice to emit nothing for Google conflicts with that binding requirement.

Repair: deliver the recorded Google resources and cover this source in the existing generator/stage/gate proof. Keep stylesheet URLs valid in CSS raw text, including their query separators.

Evidence: `check review-B-font-pipeline: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-review-B-font-pipeline-1793045882031-4173246.log`, read back with `akrogon log`. The probe reports `has_embed_url=False, has_import=False, has_font_face=False` and Google gate exit 0.

### F2: Changing a later publish to system fonts retains a stale delivery note

Locations: `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts:421` and `scripts/stage-publish-set.ts:114`.

Real source: publishing successive rounds from the same variants directory, as publish Steps 1–2.5 prescribe. Start with the committed local-font presentation, then publish a complete system-stack presentation without `font_delivery`. A refine round supplies `final.html`.

Trace: round 1 writes `_font-delivery.json`. Round 2 generates a system-font gallery but leaves the old note. Staging unconditionally copies that existing note, while correctly omitting the now-unreferenced old font file. The gate then validates the old local entry and fails `FONT_INPUT_MISSING family=Fixture Sans input=files owner=operator`. Both generator invocations and staging exit 0.

Consequence: a valid system-font loop publish is blocked by resources belonging to the previous presentation. Violates C5's system-stack pass outcome, the every-publish scope, and the plan's side-output contract that the gallery note exists iff the presentation includes it.

Repair: make the generated gallery's delivery state reflect the current presentation on each invocation. Add the successive-round case to the existing pipeline proof. The current system-stack test copies only `system-index.html` into a fresh directory, which avoids the stale state.

Evidence: `check review-B-loop-round-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-review-B-loop-round-current-1793045991298-35717.log`, read back. Staged round 2 contains only `_font-delivery.json`, `final.html`, and `index.html`, and its gate exits 1. The same round-1 retry problem is also recorded in the F1 pipeline log.

### F3: A system stack containing Arial is incorrectly rejected

Location: `.claude/skills/_shared/scripts/check-font-delivery.ts:295`–300.

Real source: a gallery presentation using `Arial, sans-serif` without a delivery note. The committed presentation fixture itself classifies Arial as `source: system`. The required-input description makes a delivery note optional, and the design requires one for non-system families.

Trace: a fresh variants directory, complete six-value presentation, and no `font_delivery`. Generation and staging exit 0. The new index coverage check treats every non-generic family as requiring a note, so Arial produces `FONT_INPUT_MISSING family=Arial input=note owner=operator` and exit 1.

Consequence: a valid system stack cannot publish without an unnecessary font note. Violates the system-stack pass scenario explicitly named by C5. The existing proof exercises only generic CSS family keywords.

Repair: distinguish supported system families from fonts requiring delivered resources, preserving rejection of uncovered brand families, and cover a named system stack in the existing gate/pipeline proof.

Evidence: `check review-B-font-pipeline: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-review-B-font-pipeline-1793045882031-4173246.log`, read back. Arial generation/staging exit 0 and gate exit 1.

## Scope and contract review

Reviewed the complete 23-file diff against brief, design and plan. No code edits or commits were made. No peer review was read or peer contacted.

C1/C2: required six-token parsing, emitted values, on-accent chip color, CLI refusal and removal of defaults agree with the planned behavior. C3: publish frontmatter and the skill variant require the complete presentation, Step 2 always passes `--presentation`, and Startup steps 4–5 own the agent-driven `INVALID_HANDOFF` halt. This is the locked design's contract-text boundary, not a claim of admission-layer enforcement. C4: all four Lens phase Input bullets name token resolution, six values, source-path logging and the font note. C5 is blocked by F1–F3.

Opened the changed publish/SKILL contracts, the skills area from `docs/reference-index.md`, and the unchanged variant-builder/component-construction font contracts. No AREA.md is changed or deleted, so no changed-area pointer listing is applicable. Schema additions remain optional at the shared route schema as designed. Staging and review-evidence changes are within the planned generated-gallery furniture scope. No lesson line is changed.

No live Lens request, model launch, credential operation or external fixture was used. Probes used temporary local directories and removed them through `TemporaryDirectory` on success and failure. No operator action is required.

## Verification evidence

The report's final criterion runs were inspected through `akrogon log`:

- `check lens-connector: 0 implementation/check-lens-connector-1793045651860-4074639.log`: 65/65 cases, including all named gallery cases.
- `check font-inputs: 0 implementation/check-font-inputs-1793045651979-4075324.log`: all font fixtures, including four new index cases.
- `check selection-tests: 0 implementation/check-selection-tests-1793045654090-4075398.log`: 8 tests passed.
- `check contracts-verify: 0 implementation/check-contracts-verify-1793045657073-4077366.log`: contracts ok, existing warnings.
- `check skills-scan: 0 implementation/check-skills-scan-1793045657294-4077659.log`: zero failures.
- Required `akrogon verify` evidence: `implementation/check-cheap-1793045676192-4078283.log`, inspected. It ran on `74c3330ef`. The reviewed head adds only an empty trailer commit and has the identical tree `db92910ef15127615f179e8a24fa15b1afa1e2df`. No code/test change has invalidated those runs.

All relative log paths above resolve under this leaf. Required checks were not rerun because there is no intervening tree change. No planned runner/config was skipped, filtered or disabled. Targeted extra probes were justified by the font-delivery concerns and followed the configured setup under the install lock.

The original pre-product logs were also inspected: `check-lens-connector-1793044765035-3644472.log` shows unsupported new presentation fields and the then-invalid admission expectation, and `check-font-inputs-1793044764125-3644462.log` shows the uncovered gallery incorrectly passing. These are followed by the current green runs above. The current tests miss the three reachable C5 failures demonstrated here.

Review receipts, all read back with `akrogon log`:

- `check review-B-diff: 0 implementation/check-review-B-diff-1793045744689-4119982.log`.
- `check review-B-font-code: 0 implementation/check-review-B-font-code-1793045760614-4123912.log`.
- `check review-B-font-sources: 0 implementation/check-review-B-font-sources-1793045805441-4129434.log`.
- `check review-B-proof-policy: 0 implementation/check-review-B-proof-policy-1793045831062-4144159.log`.
- `check review-B-final-inspection: 0 implementation/check-review-B-final-inspection-1793045910433-4186221.log`: clean worktree and clean diff whitespace.
- `check review-B-head-evidence: 0 implementation/check-review-B-head-evidence-1793046013070-47500.log`: reviewed SHA, tree equality and admission-test correction.

An initial round-2 probe was invalid because it retained round-1 display-name keys. Its log `check-review-B-loop-round-1793045981900-32123.log` is superseded by the valid current round-2 probe above and establishes no product finding. Early search-only logs contain absent-path/symlink search errors and are not test evidence.

## Test changes and correction judgment

The trailers below are listed from `92702840e..HEAD`. Changes threading a required presentation through existing callers preserve their old intent and are justified by C1/C2 and plan D1. The existing gallery fixture now supplies on-accent and delivery resources for C1/C5. The valid handoff fixture reflects C3. Added cases/fixtures exercise the new behavior without deleting past regression assertions.

The `55d1ed7ca` deletion removes a newly added assertion against the wrong boundary: `resolveReceivingManifest` at `subroutine-registry.ts:294` uses the default route's first entry, doctor. That committed source contradicts the admission expectation. The locked design already assigns C3/C4 to contract inspection plus existing scans. I accept this as correction of an invalid new test, not as proof that admission now checks publish or as an equivalent executable replacement for that deleted case. Generator refusal remains separately tested. The report discloses this limit. No proof-command arguments were changed to filter a planned remaining test.

The installed `src/test-files.ts` rule matches fixture/test path segments and test/spec/e2e basenames. It does not classify ordinary scripts merely because they contain a self-test. The extra script trailers are harmless descriptions, and do not substitute for proof.


```text
1c3830f82
Test-Change: .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts adds gallery-brand-token-values (exact six --gallery-* values, chip on-accent, no source fallbacks), gallery-cli-requires-presentation and gallery-cli-refuses-partial-presentation (non-zero, names every field, no index.html), gallery-font-delivery-{covered,uncovered,system-stack} (stage+gate end-to-end), handoff-publish-missing-presentation (INVALID_HANDOFF), required-brand-token parse rejections, and threads --presentation/MIN_BRAND_TOKENS through every existing gallery caller
Test-Change: .claude/skills/dev-lens-connector/test/selection-publish.test.ts passes --presentation to both generate-gallery.ts spawns with an inline six-token presentation
Test-Change: .claude/skills/dev-lens-connector/fixtures/gallery/presentation.json gains on_accent plus a font_delivery note (Fixture Sans local + Arial system) for criteria 1 and 5
Test-Change: .claude/skills/dev-lens-connector/fixtures/gallery/variants/assets/fonts/fixture-sans.woff2 stages the fixture note's local file
Test-Change: .claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json carries a complete gallery_presentation so the valid-handoff case stays valid once publish requires it
Test-Change: .claude/skills/dev-lens-connector/fixtures/handoffs/invalid-missing-presentation.json adds the default-route handoff missing only gallery_presentation for the INVALID_HANDOFF proof
Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts SELF_TEST_CASES gains four gallery-index-* cases (uncovered FONT_INPUT_MISSING, local-covered, system-stack, embed-missing kit-access)
Test-Change: .claude/skills/_shared/scripts/fixtures/font-delivery/gallery-index-{uncovered,local-covered,system-stack,embed}/ new index.html-plus-note fixtures for those cases

55d1ed7ca
Test-Change: .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts removes handoff-publish-missing-presentation (expectation contradicted by the committed admission semantics at .claude/hooks/infrastructure/subroutine-registry.ts resolveReceivingManifest — first-entry manifest only)
Test-Change: .claude/skills/dev-lens-connector/fixtures/handoffs/invalid-missing-presentation.json deleted with the case it fed

4d1f60fb9

30591595a

fe54cc800

74c3330ef
Test-Change: .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts createPublishFixture passes MIN_PRESENTATION to generateGalleryHtml (caller missed in the planning test commit; signature is required by plan D1)

c79217763
Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts parseNote exported as parseFontDeliveryNote, FontFile fields extended, htmlFiles admits index.html, dirFamilies coverage added (plan D5: the file hosts both the gate and its SELF_TEST_CASES, so the recorded path is test-matched; behavior changes are product, no existing expectation altered)
```

## Nits and operator actions

None.

## check.repair — 2026-10-26

Started from reviewed head `c79217763fd9990e4654d43e320721ae0c207126`.
Repaired head: `d27563167c8b0f835dc842f12c885ba4f52d80f2`.
Result: **F1, F2 and F3 repaired. Ready for merge.**

Read every available review finding. No `review-A.md` exists in the authoritative leaf. The command dispatched this B repair pass. No operator action or handoff remains.

### Repairs and commits

| Finding | Reproduction commit | Repair commit | Result |
|---|---|---|---|
| F1 | `508d831ed` | `19188d04c` | Google notes emit their recorded stylesheet through CSS `@import`. CSS string escaping preserves query separators and prevents an HTML style terminator. A Google note without its URL fails `FONT_INPUT_MISSING input=embed-url`. |
| F2 | `72ee7a5a8` | `f995a2504` | A presentation without `font_delivery` removes the generator's obsolete directory note. The round-1 local → round-2 system reproduction now stages and passes without that note. |
| F3 | `b89bd64eb` | `683e8632f` | The index gate recognizes standard system families, including Arial. Uncovered Fixture Sans still fails. The exemption applies only to `index.html`, preserving variant/final per-file family checks. |

F3 documentation commit `d27563167` corrects the gate header from “a non-generic family scanned in” to “a non-system family scanned in”. The before/after change is one comment word matching the repaired behavior.

Each bug received one reproduction test committed while red before its separate product fix. Only those reproduction tests were added, in `test/gallery-fonts.test.ts`. Test-Change trailers name the exact path and each finding's source. No existing test expectation was corrected. The real recorded Google note, existing local presentation fixture and publish round flow are reused.

Before implementation, three dated lines were appended under plan.md's `Implementation notes`, each naming the binding brief/design requirement it completes. No other plan text or locked brief/design was changed. The repair changes only the generator, gate and reproduction test file.

### Red-before / green-after

All six logs below were read back using `akrogon log`. Every reproduction used the same command:
`bun test ./.claude/skills/dev-lens-connector/test/gallery-fonts.test.ts`.

- F1 red: `check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-F1-red-1793046246017-177126.log`. The recorded Google stylesheet import is absent.
- F1 green: `check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-F1-green-1793046260250-179143.log`.
- F2 red: `check repair-B-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-F2-red-1793046271919-180848.log`. The staged system-font round's gate exits 1.
- F2 green: `check repair-B-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-F2-green-1793046287026-183796.log`.
- F3 red: `check repair-B-F3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-F3-red-1793046300846-186526.log`. The Arial-only gallery's gate exits 1.
- F3 green: `check repair-B-F3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-F3-green-1793046331125-190591.log`.

These reds are caused by the reviewed product defects, not unrelated checks. No retry or known-red disposition is needed.

### Planned proof on the repaired head

All applicable planned commands were rerun after the latest source/test change. The original A-authored connector fixture proof and font self-tests pass unchanged, independently of B's new reproduction tests. All cited final logs were read back.

- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`: 65/65 pass.
  `check repair-B-lens-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-lens-final-1793046403375-208038.log`.
- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test`: all font fixtures pass.
  `check repair-B-font-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-font-final-1793046402589-208037.log`.
- `bun test ./.claude/skills/dev-lens-connector/test/`: 11 pass, 0 fail, including all three reproductions.
  `check repair-B-tests-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-tests-final-1793046404710-208039.log`.
- `akrogon verify`: green on `d27563167c8b0f835dc842f12c885ba4f52d80f2`.
  `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-cheap-1793046429505-209728.log`.
  Includes typecheck, lint, contracts and skill scans. No merge_checks command was run.
- `check repair-B-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-brand-required/implementation/check-repair-B-final-state-1793046435628-240963.log`: clean worktree, expected committed head, clean diff whitespace, three changed code/test files.

The configured install command ran under the install lock before dependency-using proofs. All temporary test directories are disposed in `finally`. No live/model action, credential operation, fixture retention, new dependency or reusable Nit was introduced.

### Final citation and receipt

The first move to merge was refused with `Changed test files need a citation: Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts <source and reason>`. The lifecycle tracks the frozen self-test host even though its filename does not match src/test-files.ts.

Added empty citation commit `3e9bdef93cb5d0d9cf1657cdc55c30c4040e818c` for F1/F3, naming the recorded Google note, fixture Arial system entry and brief C5. No code or test expectation changed. This is the final repaired head. Its tree equals the verified d27563167 tree: `8434a8bf79a2c78fbdea23d43d8d949f9a54b240`. Running `akrogon verify` on this head returned `reuse receipt c7232c80-dbe3-42c0-b81a-c6fc50fda767 tree=8434a8bf79a2c78fbdea23d43d8d949f9a54b240`. The final planned proof runs above remain current because the tree is unchanged.
