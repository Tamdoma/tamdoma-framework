# Slot B leaf review: check-accuracy

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ca/`. Repository evidence is relative to `/home/ivan/Work/infra/tamdoma/framework`. Reviewed at `916a0e59b5f0fe6819f6a55d217bc443bb12a777`. No drafts or implementation files changed.

## coverage-roles

**F1 — The binding input and finding propagation have no implementation owner.** Draft: `coverage-roles/design.md:41`, `:47`, `:55`; criteria `brief.md:13`, `:15`.

The owned extractor receives only `projectPath` (`.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:24`). Its real caller supplies only `context.project_path` (`scripts/lib/coverage-core.ts:13`). `CoverageContext` has no composition binding (`scripts/lib/types.ts:44`), and its loader returns only handoff/log/project/dist paths (`scripts/lib/handoff.ts:39`). The report currently fails solely on paragraphs with status `MISSING` (`scripts/lib/coverage-core.ts:26`). Reading shown props and emitting an effective unclassified-field failure therefore require changes outside the listed surfaces.

**Change wanted:** give this leaf ownership of the coverage context, caller and report/exit propagation, plus any producer input binding needed to reach the correct composition. Name the bound source and missing-required-input behavior. Do not leave the implementer to discover a composition by filesystem guessing. Prove the noncanonical prop and unclassified-field criteria through the production entry. Use an existing Bun test with temporary inputs if the current fixture interface cannot carry them, rather than extend proof machinery contrary to standing-design.md:10.

## meta-summary-table

agree

## template-faq-headings

**F2 — The proposed extraction comparison names a different producer.** Draft: `template-faq-headings/brief.md:14`; `design.md:23`, `:25`.

The cited stage-6 recording is a `dev-extract-batch` model run (`.claude/hooks/tests/fixtures/composition-spine/recordings/stage-6/meta.json:3`, `:11`). The changed script identifies itself as deterministic Mode A extraction (`.claude/skills/dev-build-astro/scripts/extract-template-family.ts:3`). The spine stage only reads the recorded model output (`.claude/hooks/tests/composition-spine.test.ts:1303`, `:1330`). Replaying that artifact cannot demonstrate that the changed deterministic extraction ran, and its JSON is not an established exact-output oracle for that script.

**Change wanted:** retain the spine as a downstream compatibility case, but replace criterion 5's recorded-output equality with preservation of unaffected source content through the actual deterministic extractor. Name the real writer/composition inputs for that invocation. Feed the new output to the existing consumer check. Do not hand-edit the model recording to resemble the new script output. The FAQ and bold-lead variations may remain explicitly synthetic.

## schema-guide-types

agree

## font-variables

**F3 — The missing-property rule also rejects a valid fallback.** Draft: `font-variables/brief.md:4`, `:11`, `:13`; `design.md:17`. The same conflict is now in `issues/chart/check-accuracy/forks/font-variables.md:24`.

The requested nested-fallback support includes the ordinary case `font-family: var(--not-declared, "Fraunces")`: the missing property is why the fallback is used. The blanket criterion says to halt on that same missing property. B's withdrawal of the browser option kept nested-fallback support (`slots/forks-rebuttal-B.md:16`), and did not establish a producer rule requiring fallback variables to be declared. The real Fraunces delivery note exists in `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-01-first-batch.html:7`; the fallback example itself is synthetic.

**Change wanted:** keep the bounded resolver, but make the named missing-property failure apply when resolution has no usable fallback. Correct the binding line and criteria together. Add a delivered fallback with an absent primary variable as a passing case, and the same unresolved reference without a usable fallback as the failing case. This does not reopen the browser fork.

**F4 — The new error code's callers are outside ownership.** Draft: `font-variables/design.md:39`, `:41`, `:43`.

The draft says the new code is among the assembler's HALT literals, but `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md:195` allows only `FONT_INPUT_MISSING` and `FONT_NOTE_STALE`. `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:79` has the same two-code instruction. Listing callers for later confirmation does not own the necessary change.

**Change wanted:** include the affected caller instructions in this leaf and require the new failure to propagate through finalize and publish with its diagnostic intact. Keep existing note/file/license/provider outcomes unchanged.

## noindex-dist-root

**F5 — Missing and empty prep behavior remains a decision for the implementer.** Draft: `noindex-dist-root/design.md:39`; `brief.md:13`, `:14`.

Main already documents prep without a local output directory: it does not claim an all-noindex skip and still requires the finalizer pair (`.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md:110`). An empty directory also currently enforces that pair (`test/deploy-core.test.ts:2798`, `:2808`). The draft recognizes a separate unmeasured state but leaves whether prep may continue unresolved. That choice changes deploy eligibility, not just path resolution.

**Change wanted:** settle the phase behavior in the design. Preserve prep's conservative finalizer requirement when no local HTML evidence is available, record an explicit not-scanned/empty state rather than an indexable verdict, and keep an absent required post-build root a failure. State what each consumer does with zero HTML. If A intends instead to require a local build before every static prep, record that changed contract explicitly and update the producer procedure in the owned scope. Do not leave these alternatives to planning.

## mockup-dependency-kinds

**F6 — An existing extensionless resource must pass.** Draft: `mockup-dependency-kinds/brief.md:12`.

“An extensionless resource … still fail[s]” rejects a valid resource by filename shape. The file check uses existence, file type and containment, not extension (`.claude/skills/_shared/scripts/mockup-dependencies.ts:54`, `:58`, `:63`). The settled classification is by reference role (`slots/forks-merged.md:17`).

**Change wanted:** require an existing contained extensionless resource to enter closure and import successfully. Deleting that resource must fail. Keep the escaping-symlink failure as a separate case.

## motion-probe-scroll

**F7 — Criterion 1 specifies a test count.** Draft: `motion-probe-scroll/brief.md:10`.

“On each of three runs” is a test count, which this review brief explicitly excludes from done-criteria (`issues/chart/check-accuracy/slots/leaf-review-brief-B.md:8`).

**Change wanted:** state the behavior: root/nested smooth scrolling and the initial offscreen position do not change the working control's effect verdict. Leave repetitions to the proof design.

**F8 — The named Playwright path does not run the changed positioning code.** Draft: `motion-probe-scroll/design.md:25`, `:29`, `:37`.

The existing spec imports only `itemVisibilityExpr` (`.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts:7`) and positions through wheel events or Playwright clicks (`:61`). The changed expressions are private functions at `kit/scripts/lib/motion-probe.mjs:162`, `:180`, `:214`. The full product probe instead uses page-measure/browser-core operations (`:32`, `:318`, `:334`), so passing a Playwright browser to it is not an existing integration. Trace is also off by default in `test/motion-probe/playwright.config.ts:35`, contrary to the bound standing design at line 9.

**Change wanted:** name a concrete proof that executes the real positioning expressions and effect judgment in the existing Playwright test. A small product export of those expressions is sufficient if it avoids copying their implementation into the test. Include the needed product/test/config surfaces and keep trace on for this proof. If the proof instead requires a new browser adapter or runner, give that machinery a prerequisite owner rather than building it in this leaf. Do not use the independent wheel observer as proof that the three product calls were fixed.

## component-loader

**F9 — The leaf reverses the locked root rule without establishing a replacement contract.** Draft: `component-loader/design.md:14`, `:16`, `:37`.

Line 14 binds D1 to the project root, then line 16 keeps Gate 12 rooted beside the map because no report contradicts it. The current code indeed uses that directory (`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:202`, `:275`), but current behavior is not producer authority. The actual build writes components under the project (`.claude/skills/dev-build-astro/subroutines/phases/component-build.md:152`), while map examples include relative category paths (`.claude/skills/design-create-components/kit/contracts.md:406`, `:413`). The real proof map has only empty unbuilt entries (`.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json:5`, `:13`), so it cannot prove either nonempty path convention.

**Change wanted:** explicitly define the base of a nonempty `astroComponent` and bind that base at Gate 12, instead of retaining map-location inference. Keep the loader parameterized, but make the caller's root contract part of this leaf. If different lifecycle stages intentionally use different bases, record that exception with producer evidence and a matched-file case for each supported form. The extracted-entries caller's final project-root wiring can remain in its dependent leaf.

## gate-anchors-labels

agree

## media-identity

**F10 — The negative criterion permits a wrong hash to succeed.** Draft: `media-identity/brief.md:11`.

The criterion groups a wrong derivative hash, an outside identity and basename collisions under “either resolve … or fail.” A correct path is not enough to accept a wrong assigned hash. The binding requires hash checks to stay (`design.md:17`), and main rejects that mismatch explicitly (`.claude/skills/dev-build-astro/scripts/site-media-publisher.ts:394`).

**Change wanted:** split the outcomes. A wrong derivative hash and an outside-bundle identity must fail by name. Two valid distinct identities sharing a basename must retain their separate exact assets, with no basename/hash-only matching. This preserves the settled rule rather than allowing the proof to accept either outcome for every input.

## fidelity-wrapper-root

**F11 — Count matching roots, not every descendant marker.** Draft: `fidelity-wrapper-root/brief.md:12`; `design.md:25`.

The contract permits section content with block children (`.claude/skills/design-create-components/kit/contracts.md:141`) and gives block roots their own `data-section` (`:148`). It identifies the wrapper's semantic root by the exact root-name value (`:158`). A legitimate section with its own marker and a nested block marker can therefore have two descendants carrying `data-section` without an ambiguous section root. The merged decision likewise says the *declared* root (`slots/forks-merged.md:22`).

**Change wanted:** fail when zero or multiple candidate descendants match the wrapper's declared root value. A nested descendant with a different root value must not make the section ambiguous. Update the synthetic variation accordingly, retaining both tag and class checks.

## extracted-entries

**F12 — Real writer copy does not make constructed extraction data a real extraction recording.** Draft: `extracted-entries/design.md:26`, read with `:14` and `:25`.

The landing provenance can be resolved now: `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/meta.json:44` records a real `write-draft-landing-copy` execution, and its output is under `happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/`. That proves writer provenance. It does not prove that a hand-built composition, integrated images, component map and extracted entries were produced by the landing pipeline. The proposed “else labelled synthetic” makes the whole assembled case appear real whenever just its copy is real.

**Change wanted:** name the real writer artifact explicitly, label every constructed downstream artifact synthetic regardless of the writer's provenance, and retain the actual stage-6 extraction recording as the producer-to-reader baseline. If the leaf claims to reproduce the affected project's six reported findings on actual extracted output, supply that output's provenance or capture it through existing machinery. Otherwise call the constructed case a synthetic reproduction of the mechanism. Do not relabel it as real landing extraction.

## body-links

**F13 — The selected good case is generated fixture prose, not a recorded worker body.** Draft: `body-links/design.md:23`; criterion `brief.md:13`.

The cited network README calls content recorded (`.claude/workspaces/seo/satellite-network/test/fixture-network/README.md:26`), but its generator builds bodies from a fixed `PROSE` bank and programmatically inserts links (`tools/record-model-artifacts.ts:36`, `:59`, `:87`). The named site also contains “Fixture copy for Service Hours” (`sites/site-1/04-content/pages/service-hours.md:14`). That does not establish a real worker run.

**Change wanted:** use `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` for the real baseline. Its `meta.json:4`, `:9`, `:10`, `:38` records capture command, revision, time and session. Its README at `../README.md:31` explains the real writer, finalization and verification chain, and `:49` distinguishes bodies from assembled pages. Replay an appropriate recorded body and its matching brief/evidence through assembly, then exercise finalization and verification as criterion 1 requires. Keep the old fixture and parenthesized variations labelled synthetic. No new recording machinery is needed.
