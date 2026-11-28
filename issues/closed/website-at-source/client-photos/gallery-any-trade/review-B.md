# Slot B review

Verdict: `fix`

- Target and reviewed base: `origin/main` at `f51388f168824a34a11b912df7ddbb784323cbc9`.
- Reviewed head: `565416ffc90fabe4d7639e0da57f3baaa904aa96`.
- Reviewed tree: `d797de8e2b3483555959e67f66c7c224ce64e5f5`.

## Fixes

### F1. Live component instructions keep the retired gallery trade gate

The normal local-business website blueprint dispatches `design-create-components` with the business scope, industry and IA pages (`.claude/workspaces/website/blueprints/local-business-website.md:123, 1587–1595`). The skill injects selected subroutine files verbatim (`.claude/skills/_shared/scripts/context-build.ts:322–334`). In that live instruction set, the input descriptions for `analysis/section-extraction`, `build/component-construction`, `phases/whole-skill-default`, `validation/markdown-field-coverage` and `validation/visual-validation` still say PLB/SAB coverage requires a supported industry, and call the four trades the trigger for the whole contract. The agent quick reference at `.claude/docs/llm-context.md:65` repeats the joint gate and adds a homepage prerequisite. These are current instructions for the Buffalo pest-control scenario from #838. Following them lets component generation or review treat a gallery-free library as complete, even when the IA includes a SERVICE page. This conflicts with C1's per-row rule and the design's requirement to correct the step that produces the defect. Refer to the row contract from these descriptions or align them with it.

### F2. The composer is instructed to omit the new feed from a base gallery

The new canonical example and the converted fixture both declare a gallery with `variant: "base"` and `images[]` (`.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md:43–55`, `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/positive-local-business.json:32–47`). The real `composition-maps` phase runs `design-compose-batch`. That worker injects the parent kit (`design-compose-batch/SKILL.md:49–55`, `context-build.ts:178–182, 250–256`) and its quick reference says images are only assigned to `variant: image` (`design-create-compositions/kit/quickref.md:60–65`). The custom page composition's normal assignment step also covers only image variants (`subroutines/build/page-composition.md:114–122`). On a Buffalo-style custom page with client photos and a base gallery, following those instructions leaves the gallery without the photo feed the leaf just made canonical. C3 and D7 need compatible authoring instructions for the base gallery.

### F3. C1's proof passes with three supported trades removed

The committed verifier has one positive case that expects the grid, for plumbing. PLB/SAB sites with SERVICE pages in HVAC, electrical or roofing are explicitly supported real inputs, but changing the grid row from the four trades to plumbing alone in a temporary checkout left all coverage cases green. This would remove the required grid for all three trades and pass the criterion command. Extend the existing coverage proof so it catches a missing supported trade while preserving the off-list and missing-industry cases. Probe: `implementation/check-review-b-proof-probes-1795493841022-3796637.log`.

### F4. C3's proof accepts a gallery that fails the documented image checks

The fixture runner at `verify-canonical-section-coherence-fixtures.js:112–146` never reads a gallery's `images`. On a temporary copy, `positive-local-business` stayed green with a numeric slot and no `media_path`, an input the live composition validator rejects at Gate 4. With the committed fixture, the entire runner also stayed green after restoring both old `mediaSource` reads and the base's associated fixtures. The report's planning red used a temporary marker that the committed positive test never presents. A green run of this fixture therefore establishes neither image validation nor a regression test for the retired reader. C3 needs a proof that exercises validation with a valid image-fed gallery and turns red on a deliberate break of the behavior it claims to prove. Use the existing validation boundary and keep the current planned cases. Probe: `implementation/check-review-b-proof-probes-1795493841022-3796637.log`.

## Verification

- C1 shipped evidence: `bun run test:local-business-coverage` exited 0, with six fixture passes and three aggregation tests. The planning red shows pest control and cleaning losing the gallery and missing industry throwing on `.toLowerCase()`. The off-list, absent-industry, no-SERVICE and B2B outcomes match the table. The complete four-trade proof still has F3.
- C2 passed its specified prose review. Writer Step 2.6c emits gallery framing for PLB/SAB plus SERVICE and requires industry only for the grid block. The proof is the instruction as specified by the brief.
- C3 shipped evidence: the planned Node verifier ran via `bun run test:canonical-section-coherence`, including `positive-local-business` and both aggregation tests, and `bun run contracts:verify` exited 0. Repository search found no live `mediaSource` reader outside the excluded recordings. Both shape contract copies use the required absence text. F2 and F4 remain.
- Read back the kept C1, C3, contracts and planning red logs with `akrogon log`. No changed test, helper, fixture, lockfile or runner configuration is newer than the reported green runs in the reviewed tree. There is no proof-command substitution. The green `checks.cheap` receipt `6607befe-91c5-4f6d-801b-63e553c2c6d7` tested `c426298bef`, whose tree is identical to the reviewed head. `git diff --check` passed.
- Read the repository reference index, skill area entry and affected live docs. The changed-file list contains no `AREA.md`. The two canonical component templates linked by the coverage table exist. No live model calls or external writes were needed.

## Test-Change trailers

Listed from `origin/main..HEAD`.

```text
565416ffc9 test(gallery-any-trade): cite verifier registry change
.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts e698829d4d changed industry to optional and per-row evaluation on top of the recorded test-side registry; product change required by criterion 1

c426298bef docs(gallery-any-trade): split step 2.6c preconditions per section

234d44fc09 feat(gallery-any-trade): delete mediaSource everywhere it is read (U2)
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/media-empty-negative.json deleted; CANONICAL_MEDIA_MANIFEST_EMPTY reader removed with mediaSource
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/unsafe-manifest-path-negative.json deleted; manifest path-safety reader removed with mediaSource
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/unsafe-manifest-external-url-negative.json deleted; manifest path-safety reader removed with mediaSource
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/unsafe-manifest-public-path-negative.json deleted; manifest path-safety reader removed with mediaSource
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/framing-missing-negative.json mediaManifests key removed; dead once the reader is gone
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/framing-literal-negative.json mediaManifests key removed; dead once the reader is gone
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/framing-unresolved-negative.json mediaManifests key removed; dead once the reader is gone
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/links-empty-negative.json mediaManifests key removed; dead once the reader is gone
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/positive-framing-no-eyebrow.json mediaManifests key removed; dead once the reader is gone

e698829d4d feat(gallery-any-trade): gallery row accepts any industry, grid keeps trade gate

8d6a2ab0d1 test(gallery-any-trade): cite removed fixture paths
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-cleaning-negative-industry/expected.json renamed to plb-cleaning-positive-gallery in the preceding commit
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-cleaning-negative-industry/handoff.json renamed to plb-cleaning-positive-gallery in the preceding commit

62299dfc70 test(gallery-any-trade): gallery required for off-list and absent industry
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-pest-control-positive/handoff.json new PLB pest-control fixture expects gallery only
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-pest-control-positive/expected.json new fixture expects comp-section-client-gallery
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-no-industry-positive/handoff.json new PLB fixture with absent industry expects gallery only
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-no-industry-positive/expected.json new fixture expects comp-section-client-gallery
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/plb-cleaning-positive-gallery/ renamed from plb-cleaning-negative-industry, expected flipped to gallery only
.claude/skills/design-create-components/kit/fixtures/local-business-coverage/README.md documents per-row industry gating
.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts registers the three fixtures and derives the negative set from expected emptiness
.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/positive-local-business.json gallery fed by images[] for criterion 3
.claude/skills/design-create-compositions/test/aggregation.test.ts second broken seed moves to framing-literal-negative ahead of media-empty-negative deletion

```

### Trailer source review

- `565416ffc9` cites C1 and D2–D3 for the tracked verifier's post-planning edits. The existing coverage registry and outcomes still run.
- `234d44fc09` cites the reader removal specified by the brief and D7. The four removed cases exercised only the retired manifest field, and the five changed fixtures drop a key they no longer use. Other framing, links and variant expectations remain intact.
- `8d6a2ab0d1` and the cleaning rename trailer in `62299dfc70` correspond to C1 and D5. The renamed handoff is byte-identical and the old empty expected result directly contradicts the required gallery for a cleaning PLB with SERVICE.
- The four new pest-control and absent-industry fixture files and the registry/README trailers in `62299dfc70` correspond to C1 and D4–D5. The gallery fixture trailer corresponds to C3 and D6, with its proof gap tracked in F4. The aggregation seed trailer corresponds to D8 and the deleted manifest case. The retained aggregation test still breaks two different fixtures and requires both failures before accepting the nonzero exit.
- The changed and deleted test paths under the installed `src/test-files.ts` rule have citations. The frozen executable's additional trailer separately cites the product change.

## 2026-11-24 check.repair

Reviewed head `565416ffc9`. Slot B repair head `a4d8751447`. Review A's F1 is the same finding as review B's F1.

- **F1** repaired in `8d8c716cba`. The five subroutines no longer say coverage needs a supported industry. Their scope descriptions point to the per-row contract and their industry descriptions say the gallery row applies regardless of industry. In `llm-context.md` the old combined rule required a supported industry and homepage. The new summary requires the gallery for PLB/SAB with SERVICE and links to the table for the grid's industry trigger. Verified the link, heading and updated subroutines in the committed tree.
- **F2** repaired in `e3b08165c2`. The injected quick reference formerly said “Only assign images to sections using `variant: image`.” It now explicitly permits `images[]` on the base client gallery. Custom-page Step 5 uses the existing photo inputs for gallery entries and Step 6b preserves those assignments during mockup enrichment. This implements the brief's feed without changing photo selection or assignment code.
- **F3** repaired in `a4d8751447`. C1 now runs the existing verifier with copies of the known PLB/SERVICE handoff for HVAC, electrical and roofing. All previous cases and assertions remain. The previous probe `implementation/check-review-b-proof-probes-1795493841022-3796637.log` was green for a plumbing-only contract. With the three new cases, the same edit on an isolated copy made only those three cases fail with the grid missing (`check repair-b-grid-red: 1`, `implementation/check-repair-b-grid-red-1795494063521-217041.log`). The planned coverage command on the committed four-trade contract passed all cases (`check repair-b-grid-green: 0`, `implementation/check-repair-b-grid-green-1795494063433-217038.log`).

The existing coherence command and contracts verification both returned 0 on the repair head (`implementation/check-repair-b-coherence-1795494063516-217037.log`, `implementation/check-repair-b-contracts-1795494064344-217042.log`). The coherence pass still has the F4 gap. Writer Step 2.6c remains consistent with the per-row contract. The committed repair diff passes `git diff --check`.

### Handed to A

- **F4** requires changing the existing coherence verifier to exercise image-entry validation and adding proof that catches broken gallery image handling. The current program accepts malformed entries and no unchanged proof covers the missing behavior. Keep the planned runner and cases, show the valid image-fed gallery passes and malformed entries fail as documented, and use a temporary legacy-field input to demonstrate that restoring the old reader makes the regression case red. Slot B will review the verifier change and its proof together.

## 2026-11-24 check.review after repair

Verdict: `ready`

Base `f51388f168824a34a11b912df7ddbb784323cbc9`. Prior reviewed head `565416ffc9`, slot B repair head `a4d8751447`, reviewed head `71f1780d17a22b044d465f29335e90ed345ec21a`. The range-diff shows the four repair commits and no changes to the original six commits.

- **F1 and F2 closed.** The component instructions use the per-row rule. The composer instructions permit the base gallery's `images[]` feed and preserve its assignments during mockup enrichment. The new repair commit does not touch these files, and the writer's Step 2.6c still applies scope and SERVICE to the gallery.
- **F3 closed.** The existing coverage command passed on slot B's repair head, and its test, helpers and fixtures are unchanged in A's repair. The temporary plumbing-only edit failed all three added grid cases.
- **F4 closed.** `71f1780d17` validates scalar image entries for the custom gallery fixtures. The valid `images[]` gallery passes, and the malformed slot, traversal path and duplicate slot cases each produce their expected halt. A's deliberate removal of the new check failed those three cases in `implementation/check-fixf4-images-validation-break-1795494258448-483362.log`. A's restored legacy read failed the image-fed gallery with a temporary legacy field in `implementation/check-fixf4-legacy-reader-break-1795494263431-489606.log`. B reran the full `bun run test:canonical-section-coherence` on the reviewed head, including both aggregation tests (`check recheck-b-coherence: 0`, `implementation/check-recheck-b-coherence-1795494449688-787566.log`). B also confirmed the current verifier passes with the legacy field present on a temporary copy of the gallery fixture (`check recheck-b-legacy-ignored: 0`, `implementation/check-recheck-b-legacy-ignored-1795494449688-787577.log`). No legacy reader or fixture key is committed.

The green leaf receipt `22715e08-cc0d-4494-946b-ada261afaeb4` matches the reviewed head and tree. The kept cheap-check output includes successful contracts verification (`implementation/check-cheap-1795494377507-632331.log`). No planned test was skipped or replaced. The image proof exercises custom compositions with scalar slots. Template `by_page` handling is outside this fixture set. The changed-file list contains no area index edits and the repair diff passes `git diff --check`.

New `Test-Change:` trailers since the initial review:

- `a4d8751447` `.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts` adds HVAC, electrical and roofing cases for C1 using the unchanged verifier and plumbing fixture expectations. The trailer matches the added cases and the four-trade criterion.
- `71f1780d17` `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` cites F4 for the image checks and registration of the three cases. The change traces to the documented image shape and path checks.
- `71f1780d17` `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/images-malformed-negative.json` cites F4 and exercises rejection of a numeric slot.
- `71f1780d17` `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/images-unsafe-path-negative.json` cites F4 and exercises rejection of a traversal path.
- `71f1780d17` `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/images-duplicate-slot-negative.json` cites F4 and exercises rejection of two entries sharing a slot.
