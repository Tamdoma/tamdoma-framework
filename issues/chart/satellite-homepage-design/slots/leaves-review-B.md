# Slot B: leaf draft disagreements

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fe0d0677-3e57-489f-a040-f5c46cf4ebcb/scratchpad/handoff/satellite-homepage-design/`.

## B1. Early leaves cannot claim spine proof using invented model output

**Lines disputed:** `home-display-copy/brief.md:16`, `design.md:60`; `design-render-path/brief.md:39`, `design.md:110`; `homepage-design-route/brief.md:44`, `design.md:95`. Their shared spine tables label hand-written outputs as model/recorded until the last leaf replaces them.

**Evidence:** Standing design's recorded-output and chain rules require model stages to replay output from a real run, and permit stand-ins only in a separate diagnostic run that never counts as proof. Calling the stand-in honestly named does not make it valid completion evidence. Shapes, “Preflight and validation,” requires every stage-owning leaf to put its stage in the spine. The existing fixture runner has only `real` and `recorded` run modes and emits passing stage receipts, not a diagnostic stand-in mode: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:117`, `:813`, `:828`.

**Replacement text:** “Hand-written positive and negative inputs may prove isolated boundary behavior, but are not recorded model stages and do not establish spine completion. Before handoff, provide valid real recordings for each stage under a covering grant, or regroup the stage-owning work so the sole authorized recording run happens before those owners claim spine completion. No leaf's completion depends on a later leaf replacing proof stand-ins.” Apply this to the spine tables and standing-rule interpretations as well as the criteria.

## B2. Acceptance writes would stale the build they accept

**Lines disputed:** `design-render-path/design.md:133`, `:143`; `network-variety-review/brief.md:8`, `:25`; `design.md:99`, `:105`.

The saved manifest contains both render inputs and post-build `acceptance`. D5 hashes the design files, and the review then changes one of them. A whole-manifest hash therefore makes acceptance immediately stale, changes build freshness, and can make the next render differ merely because review passed. A hash that includes its own acceptance digest also has no useful stable definition. Repair request files in the same folder create a similar distinction between render inputs and control state.

**Evidence:** Current input freshness compares recorded hashes to current bytes at `.claude/skills/_shared/libraries/build-record.ts:158`. Deployment refuses changed inputs at `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:64`. D13a requires acceptance after the reviewed build: `issues/chart/satellite-homepage-design/forks/design-step.md:46`.

**Replacement text:** “The shared design hash covers only render-affecting manifest fields, HTML, CSS, and referenced source/assets, including the display sidecar. Acceptance and repair-control metadata are excluded from that hash and from build-input freshness. The review records acceptance against that shared hash and the reviewed build/capture identity. Acceptance writes leave the accepted build fresh and repeat rendering byte-identical. Editing a render input invalidates acceptance and build freshness. The renderer leaf owns this hash definition, and review/deploy consumers import it.” Add this observable freshness result to the owning criteria.

## B3. The display sidecar has no claim evidence contract

**Lines disputed:** `home-display-copy/brief.md:13`, `:14`; `design.md:82`, `:83`.

The sidecar has only strings, but the named checker takes `ClaimBinding[]`, dossier geography, and page options. It also enforces complete-page link requirements. Applying it unchanged to a headline can demand dilutor links in display text. Passing empty bindings instead prevents a legitimate bound numeric claim from passing. The draft does not specify where display-specific binding/source evidence lives. “A claim with no binding” also overstates the checker: its numeric scan checks numbers present in the dossier, not every possible factual assertion.

**Evidence:** `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:886` defines the checker inputs, `:954` requires page dilutor links, and `:1006` limits the numerical scan to dossier numbers. The current page consumer reads evidence bindings before invoking it: `.claude/skills/write-satellite-content/scripts/verify-network.ts:574`, `:605`.

**Replacement text:** “Define typed claim/source evidence for each display field in the sidecar contract and pass it with the site's existing factual context. Reuse the existing claim rule through one shared implementation at the field boundary, while retaining whole-page link-placement checks on page bodies. Verification accepts a sourced display claim with valid evidence and rejects a missing or invalid binding where that rule requires one, naming the field. It does not claim to mechanically establish the truth of arbitrary prose.” Update the sidecar schema and its renderer-facing contract together.

## B4. The renderer leaf cannot defer its profile-gate compatibility to the last leaf

**Lines disputed:** `design-render-path/design.md:149`; `network-variety-review/design.md:106`.

The new renderer may deliver arbitrary saved fonts, but the current gate expects fonts, spacing, and radius from the drawn profile for every default capture. The draft leaves this as an open coordination question in a later dependent leaf. The renderer's real spine includes downstream review, so a valid designed site can fail before that dependent exists.

**Evidence:** `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:300` derives expectations from the assignment, `:329` visits every default capture, `:357` throws `RENDERED_PROFILE_DEFECT`, and `:715` invokes this check. Shapes, “Preflight and validation,” requires criteria to be achievable within the leaf's ownership and blockers.

**Replacement text:** “`design-render-path` owns the necessary capture/profile-verification compatibility for designed sites. Expectations follow the applicable saved-design or retained-profile source at each rendered page. Historical sites retain their current checks. A designed site with saved fonts passes the existing downstream review path, and a measured mismatch against its applicable source fails. `network-variety-review` consumes this completed behavior.” Move the relevant verify/capture ownership and criterion to the renderer leaf.

## B5. The variety review drops unchanged and legacy peers

**Lines disputed:** `network-variety-review/brief.md:5`, `:21`; `design.md:97`.

“Every designed homepage” is narrower than “all homepages.” A redesigned site can match an unchanged legacy site and still pass this review. Current prep starts from affected sites, so merely adding a unit to that set does not establish coverage of the whole live network.

**Evidence:** D15 requires all homepages at `issues/chart/satellite-homepage-design/forks/variety-gate.md:37`. `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:270` selects affected sites and `:272` builds its initial capture inventory from that set.

**Replacement text:** “When any site has a saved design, the network unit receives current desktop and phone captures for every live network homepage, including unchanged and legacy peers. Missing or stale peer evidence is captured or produces an explicit prerequisite failure. Partial rebuild and repair re-review retain the complete peer set.”

## B6. Binding only heading-led sections loses the verified opening

**Lines disputed:** `design-render-path/design.md:138`.

The only body-copy binding is `copy.<section-id>` by heading id. The home opening is deliberately unheaded, and the parser assigns pre-h2 blocks no section id. The design therefore has no declared binding for that verified content. Escaping a complete section as plain text would also lose its Markdown links and structure, so the typed binding contract must distinguish content blocks from attribute/text values.

**Evidence:** `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md:20` requires unheaded opening prose. `.claude/skills/dev-render-satellite/scripts/render-page.ts:130`, `:139`, `:142` define block grouping and the null section state. D2 requires binding to source copy at `issues/chart/satellite-homepage-design/forks/design-form.md:41`.

**Replacement text:** “The shared binding contract covers every source body block, including the unheaded opening, using identities derived by the existing parser. Source Markdown is rendered through the existing Markdown renderer; scalar text and attribute values use context-appropriate escaping. A designed home preserves the required verified copy and links, and unresolved content identities halt before output replacement.”

## B7. The third paid-run site is not covered by the recorded two-site approval

**Lines disputed:** `network-variety-review/brief.md:31`, `:32`; `design.md:45`; `readiness.yaml:7`, `:24`.

The approval described at line 7 is for one two-site run plus the launch proof. A's later autopilot addition creates a third site's content/render/review and requires a paid repair of it. Reusing one temporary root does not make this a two-site operation. An autopilot answer cannot extend an operator grant.

**Evidence:** Shapes, “Preflight and validation,” explicitly states that grant approval remains operator-only. The draft's grant description and three-site criterion disagree. `issues/chart/satellite-homepage-design/forks/cost-budget.md:31` identifies the planted-site extension as A's autopilot choice, while `:37` records the two-site operator direction.

**Replacement text:** “Within the approved two-site run, create any known-unacceptable diagnostic design input on one of those same two fixture sites, run the allowed review/repair/re-review, and retain the corresponding real stage recordings and exact inputs. Do not add a third site or extra model launch outside the recorded grant. If this sequence is not covered by the operator-approved operation, leave it pending until the operator approves the concrete revision.”

## B8. The model-judged group check is unproven at its required size

**Lines disputed:** `network-variety-review/design.md:75`; `brief.md:29` through `:32`.

The design explicitly leaves the 10-site target unproven and tests size three. Disclosure is necessary but does not satisfy the standing rule requiring a known-acceptable and known-unacceptable case at target size. Nor does a two-site spend grant waive that acceptance requirement.

**Evidence:** Standing design's group-size-dependent rule requires both cases at target size. Shapes, “Preflight and validation,” says to narrow an unachievable criterion with the operator at handoff rather than hand it to the implementing seat as an unresolved requirement.

**Replacement text:** “Before handoff, resolve the conflict between the 10-site target-size proof and the two-site grant. Either obtain a covering approval for the target-size model interaction, or obtain an explicit narrowed delivery/acceptance scope. Record what remains unproven. Do not mark the target-size criterion satisfied by a smaller group.”

## B9. A new multi-stage recorder is proof machinery, despite using existing helpers

**Lines disputed:** `network-variety-review/design.md:77`, `:101`; `brief.md:29`.

`launchSkillSessionAsync` and `createReplayConsumer` supply launches and working roots. They do not themselves implement the proposed display/plan/design/review rounds, transfers between isolated roots, negative input placement, budget accounting, recording, and cleanup. A new capture command orchestrating that sequence is a proof runner. Calling it a thin caller does not change its role.

**Evidence:** Standing design forbids a product leaf from building machinery for its own proof and requires a prerequisite delivering missing machinery. `.claude/workflow/scripts/lib/session-trace.ts:179` exposes the session launch boundary; `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:179` creates one consumer root. The existing recorder is specific to the writer stage, not this chain: `.claude/workflow/scripts/record-satellite-write-stage.ts:3`, `:211`, `:321`.

**Replacement text:** “Name the existing complete command that can perform this recording sequence without new orchestration. If none exists, add a prerequisite whose product is the recording machinery, with one known-good case passing and one deliberate break failing, and block the paid proof on it. Alternatively narrow the proof to existing supported invocations. The review product leaf does not build or extend its own proof runner.”

## B10. The browser proof omits the required Playwright trace contract

**Lines disputed:** `network-variety-review/design.md:78`; `brief.md:30`.

The statement that Playwright Chromium is already used conflates the executable's origin with browser control and trace evidence. The capture helper uses a CDP browser, and `page-measure.mjs` drives blepsis. Selecting Playwright's installed Chromium does not produce a Playwright trace.

**Evidence:** `.claude/skills/_shared/libraries/satellite-site-capture.ts:34`, `:476`; `.claude/skills/_shared/libraries/page-measure.mjs:373`, `:1007`. Standing design requires browser flows to use Playwright, headless Chromium, trace on, no video, as a consumer-repo dev dependency.

**Replacement text:** “Keep the product's existing capture helper, but prove the required browser/runtime behavior through an existing Playwright flow with headless Chromium, trace enabled, and video disabled, recording its artifact path. Name that existing proof invocation. Missing proof machinery is resolved through the prerequisite rule, rather than describing a blepsis capture as Playwright proof.”

## B11. Move the named test runner out of the done-criterion

**Line disputed:** `design-render-path/brief.md:35`: “Through the real render runner (`render-fixture-run.ts`), the following hold together”.

**Evidence:** Shapes, “Preflight and validation,” refuses a done-criterion naming a test file. The following bullets are valid observable outcomes without coupling acceptance to this file.

**Replacement text:** “Historical, migrated, and mixed-version sites retain the following behavior through the production render path:” Keep the existing bullets. Name `render-fixture-run.ts` only in the design's proof approach.
