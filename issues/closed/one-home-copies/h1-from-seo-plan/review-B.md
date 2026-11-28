# Slot B review

Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`. Reviewed head `c6f4765f6588a999b6c4e020effb0ea90de0ad06`. Verdict **fix**.

## Fixes

- **F1. The SEO plan is missing from the site-client-review repair handoff.** A client annotating copy on a derived page uses the local-business website's fix loop (`.claude/workspaces/website/blueprints/local-business-website.md:292` and `:1354`). That phase binds writer content and compositions but has no `meta_mapping_path`. `batch-lane.ts:489–515` copies the key only if it exists on the gate or envelope, and the documented envelope includes no plan. `targeted/apply-site-annotations.md:78–86` rebuilds from those inputs before appending proof. On a `write-content` site that rebuild reaches `META_MAPPING_REQUIRED` and the repair cannot close. This breaks the brief's every-website-build wiring and D10 while the criterion 4b halt correctly does its job. The same runner on Buffalo's real manifest without the plan produced that exact halt in `check-b-buffalo-legal-and-no-plan-1795620637964-3358495.log`. The existing annotation dispatch proof ran green but its seeded gate and build command have no plan and its blueprint assertion checks only the previous inputs. Carry the binding into the gate and repair unit, and extend that boundary proof so the real build requires and receives it.
- **F2. The framework still writes `meta-lookup.json`.** `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` executes `writeFixture` at line 264, which writes the old file with `fs.writeFileSync` at lines 38–42. That file is passed through the real extraction batch handoff and appears again in its repair fixture. This is an active framework test write, so brief criterion 5 remains false even though the product prepass step and its direct consumers are gone. Replace that fixture input with an appropriate context file and preserve the existing context forwarding assertions. `check-b-annotation-and-batch-proof-1795620601815-3349031.log` shows the two affected batch cases executed. Historical transcripts are retained evidence and are outside this finding.
- **F3. The secondary replace-or-insert proof is missing its deliberate-break run.** Plan D6 adds a new operation and the criterion 1 suite exercises both branches. The plan's condition notes and implementation report give a by-construction argument and green executions. The planning red stopped at missing meta input, before it could exercise replacement or duplicate insertion. Record one run of the current criterion 1 proof turning red when the secondary replacement deliberately inserts a duplicate, then a green run with the product restored. This closes the standing-design requirement for new mechanical behavior with the existing test.

## Verification

- Read the implementation report and kept logs. `check-final-harness-full-1795620232837-3252883.log` shows 22/22 including criteria 1, 2, 3, 4a and 4b. The worker ran the five planned filters and the terminal full-file run re-exercised the same cases after the code and test changes. The Buffalo conversion suites show 20/20 and 26/26. `check-final-offer-fixtures-1795620195081-3247596.log` shows both offer fixture scripts and the extraction fixtures passed. The direct offer scripts are already in the plan and execute the same case bodies Bun loads during module evaluation, so Bun's zero-registered-test summaries drop no case.
- `check-cheap-1795620326161-3278757.log` is green at `d54b064327`. That commit and the reviewed head have the same Git tree `624772142c1130ac3057326dff8739247fc97081`. The two later commits contain citations only. `git diff --check origin/main...HEAD` is clean.
- `check b-annotation-and-batch-proof: 0 …/check-b-annotation-and-batch-proof-1795620601815-3349031.log`. Both boundary suites passed, 26 tests. The current annotation proof has the scope gap in F1.
- `check b-buffalo-legal-and-no-plan: 0 …/check-b-buffalo-legal-and-no-plan-1795620637964-3358495.log`. Direct extraction over Buffalo's real plan and unchanged writer inputs produced `# Privacy Policy` and `# Terms of Service`. The runner without the mapping stopped at the expected absolute manifest path. An exploratory full-census run with the plan stopped in unchanged membership validation on the client's historical wireframe schema (`check-b-buffalo-source-retry-1795620541718-3335855.log`). That run supplies no full-build evidence. The initial direct status attempt found those units absent from the live writer manifest, while the committed status fixtures cover them.
- Read the reference index, linked area files, current build/derivation, repair and meta-slice docs, and affected blueprint routes. No AREA.md or index changed. Prepass Step 4 and its live lookup instructions are removed. F1 and F2 record the live gaps. No live mutation, paid session or credential use.

## Test-Change trailers

`origin/main..HEAD` contains the 17 trailers below. Every existing modified or deleted test path covered by `src/test-files.ts` has a trailer. Added fixtures carry citations too. The brief and plan support the interface-bound changes below.

`1935eb39ea`. Brief criteria 1–4 support the added cases and secondary section markers. Existing assertions stay.

- `.claude/hooks/tests/page-data-build-entry.test.ts`. added the h1-from-seo-plan suite (criterion 1-4 cases) and section markers in the scratch secondary fixture; no existing expectation changed.

`61f0f3377a`. The planning test used a `readonly` modifier TypeScript rejects. The fix preserves the readonly array and its assertions.

- `.claude/hooks/tests/page-data-build-entry.test.ts`. syntax fix of the planning-added H1 type annotations (readonly removed from a non-array type at line 813); no expectation changed.

`e760d7dcb2`. Brief’s direct plan input and D9 support the fixture/flag conversion. The Buffalo status flag assertion checks the new literal invocation contract. The scoped-file assertion still checks the same boundary.

- `.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts`. plan D9 conversion of the meta-lookup invocation to --meta-mapping; no existing expectation changed beyond the rename.
- `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts`. plan D9 conversion of meta-lookup invocations to --meta-mapping; the status meta oracle now parses the plan markdown to the same {title, description} rows; the planted missing-row input converts from JSON to markdown with identical missing-route shape; the flag-validation test asserts the renamed halt message '--kind status requires --meta-mapping' per brief criterion 4; no other expectation changed.
- `.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts`. plan D9 conversion of the generated meta.json into a generated meta-mapping.md Quick Reference row whose h1 is the shared writer content's own '#' line; the derive invocation flag renamed; no assertion changed.
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`. plan D9 conversion of the planted meta-lookup.json to a planted meta-mapping.md and the matching scoped-output existence assertion; no assertion added or dropped.

`99f9ea4d81`. Brief criterion 5 and D9 support retiring the two JSON lookups and renaming test-only path canaries. The offer-scope fixtures retain the context and write-window checks.

- `.claude/skills/dev-build-astro/test/buffalo-snapshot/README.md`. plan D9 conversion; layout line renamed meta-lookup.json to meta-mapping.md, no expectation changed.
- `.claude/skills/dev-build-astro/test/buffalo-snapshot/meta-lookup.json`. plan D9 deletion; content converted verbatim into meta-mapping.md (h1s from the writer `#` lines).
- `.claude/skills/dev-build-astro/test/check-extracted-entries/offer-census/manifest.yaml`. plan D9 conversion; context_paths entries renamed to meta-mapping.md, no expectation changed.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/offer-census/output/src/offers/offer-a/data/meta-lookup.json`. plan D9 conversion; renamed to meta-mapping.md, content unchanged in shape.
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/fixture.json`. plan D9 conversion; metaLookup key renamed metaMapping, goldens byte-identical.
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/meta-lookup.json`. plan D9 deletion; content converted verbatim into meta-mapping.md.
- `.claude/skills/dev-build-astro/test/offer-scoping/two-offer-chain/fixture.json`. plan D9 conversion; planted meta-lookup.json becomes meta-mapping.md, no expectation changed.
- `.claude/skills/dev-build-astro/test/offer-scoping/two-offer-media/fixture.json`. plan D9 conversion; planted meta-lookup.json becomes meta-mapping.md, no expectation changed.

`c6f4765f65`. D9 and the old fixture rows support the converted plan artifacts and writer-derived H1s. The census artifact remains a test-only path canary.

- `.claude/skills/dev-build-astro/test/buffalo-snapshot/meta-mapping.md`. plan D9 addition; carries the converted lookup rows with h1s verbatim from the writer `#` lines.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/offer-census/output/src/offers/offer-a/data/meta-mapping.md`. plan D9 addition; rename of the deleted meta-lookup.json, same row content.
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/meta-mapping.md`. plan D9 addition; carries the converted lookup rows with h1s verbatim from the writer `#` lines.

## 2026-11-25 — check.repair

Incoming head `c6f4765f6588a999b6c4e020effb0ea90de0ad06`. Outgoing head `b80b61c44501c7ddf276cba487901abd0a0c846f`. Review A listed no Fixes or operator actions.

- **F2 repaired** in `b80b61c445`. Brief criterion 5 rules out the old `dx/data/shared/meta-lookup.json` fixture write. The same create/repair cases now use `dx/components/Hero.astro`, a context-file type named by `prep/compute-content-batch-assignments.md`. All existing assertions and cases remain. The pre-repair `check b-annotation-and-batch-proof: 0 …/check-b-annotation-and-batch-proof-1795620601815-3349031.log` passed while writing the obsolete lookup. With the new fixture, `check b-f2-context-deliberate-break: 1 …/check-b-f2-context-deliberate-break-1795620815858-3405141.log` temporarily dropped the second `context_paths` entry in real batch handoff output and failed the create assertion at line 312. `check b-f2-context-restored: 0 …/check-b-f2-context-restored-1795620819907-3407550.log` passed all 24 cases after restoring the emitter. The repository search now finds old lookup references only in historical fixtures. The prepass lookup step is gone.
- **F3 repaired** with criterion 1 evidence. The existing `bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts -t "criterion 1: every page kind takes the plan h1"` command used Bun, the build entry and the same scratch site in both runs. Replacing the leading writer line with two copies of the SEO H1 made the exact-count assertion at line 893 receive 2 instead of 1. `check b-f3-secondary-deliberate-break: 1 …/check-b-f3-secondary-deliberate-break-1795620821778-3409926.log`. Restoring the original replacement made the same case pass with all 13 assertions. `check b-f3-secondary-restored: 0 …/check-b-f3-secondary-restored-1795620823596-3405121.log`. Both temporarily changed product files match HEAD. This proof required no commit.

### Handed to A

- **F1.** Bind the SEO plan on the `site-client-review` annotation repair route and prove it reaches the actual build through the emitted repair unit. The production binding and its accepting regression proof must change together. The existing dispatch test seeds a gate without the SEO plan and runs a manifest that permits planless builds, so it passes on the broken product. Use the existing dispatch fixture boundary and a `write-content` manifest. The initial F1 trace and live fixture evidence above identify the failure.

## 2026-11-25 — check.review after repair

Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`. Prior reviewed head `c6f4765f6588a999b6c4e020effb0ea90de0ad06`. Reviewed head `9fc908d221a431b3377fb78eb37c9abf66d7e5f9`. Reviewed the two repair commits on the same base. Verdict **ready**.

- **F1 closed.** The `site-client-review` phase now binds the same SEO plan path as the site's build phases. The handoff input contract copies that binding into the gate inputs, `batch-lane.ts` forwards it to the repair unit, and `targeted/apply-site-annotations.md` passes it to the build entry. Read the kept `check-f1-red-before-1795621010402-3442126.log` (missing blueprint binding), `check-f1-deliberate-break-1795621031252-3443810.log` (real build exits 1 with the flag omitted), and `check-f1-green-after-1795621053046-3446577.log` (2/2). The regression proof keeps the prior cases and exercises a write-content census, repair dispatch, changed copy, SEO H1 in page data and successful Astro build. The blueprint check independently covers the gate's binding.
- **F2 closed.** The extraction create and repair fixtures use the component context file and retain their assertions. Read the kept `check-b-f2-context-deliberate-break-1795620815858-3405141.log` (missing context path fails) and `check-b-f2-context-restored-1795620819907-3407550.log` (24/24). The tracked active-file search returned zero lookup references, with historical transcripts and issue/lesson records outside that search.
- **F3 closed.** Read the kept `check-b-f3-secondary-deliberate-break-1795620821778-3409926.log` (the duplicate H1 fails the criterion 1 assertion) and `check-b-f3-secondary-restored-1795620823596-3405121.log` (green after restoring the product). The repair commits leave that test and the secondary derivation untouched.

The final `check-fix-harness-rerun-1795621091127-3447916.log` shows all 22 cases pass, including criteria 1–4. The kept `check-cheap-1795621120537-3468395.log` supports the green `akrogon verify` receipt on the reviewed head. The repair diff passes `git diff --check`. The plan's F1 note adds the annotation build path to D10 and preserves the existing criterion proofs. The review reused the current logs. No live calls or paid sessions were used. No AREA or reference index changed. The updated blueprint binding agrees with the documented input and annotation build contracts.

### Test-Change trailers added since initial review

The 17 trailers above still apply. These two additional trailers cover both changed test files under `src/test-files.ts`.

- `b80b61c445` — `.claude/hooks/tests/batch-lane-fixtures.test.ts`, “Brief criterion 5 forbids the obsolete lookup write. The extraction context fixture now uses a component file, as described by compute-content-batch-assignments, and preserves the same context forwarding assertions.” The brief and existing context contract support the input substitution. Both existing cases still run.
- `9fc908d221` — `.claude/hooks/tests/page-data-annotations-dispatch.test.ts`, “review finding F1 (realistic source: a client copy annotation on a write-content site, consequence META_MAPPING_REQUIRED halting the repair round); the seeded fixture becomes a write-content census with a real plan, emission/build/blueprint assertions extended; no existing expectation dropped”. The client review fix loop and the brief's build-wiring requirement support the additions. Both existing cases and assertions remain.

No new findings.
