# Slot B review

Initial `check.review`, 2026-11-24. Verdict: **fix**.

- Base `4055186fd75299694419d32b64f1521391346843`
- Reviewed head `fc7d3737d4aec883c1be546052770987a66ec5c9`

## Fixes

- **F1. The C2 capture leaves two required sections without their sourced content.** The committed `spec-sections` run is the source. Its carried sports-injury spec names a patient testimonial, parking and distance from the station as required topics (lines 216–241), but has `reviews: []` and carries neither location fact (lines 56–64 and 89). The write handoff gives that worker two source paths, brand voice and customer-words research. Its allowed reads exclude the testimonial and location files. The worker filled the testimonial section with a phone line and left parking and distance out of the location section (recorded page lines 106–114 and 149–151). Both records existed in the consumer, as the real verify session documented. Its `website-spec-sections-verify-001/findings.json` records `verdict: fail` with both section IDs. All 18 markers and the checker replay pass, but the content fails the C2 review reading and the C5 rule to cover required topics when supported by records. Correct the capture inputs so the existing prep and write boundaries can deliver the required facts. Check those sections on a fresh bounded recording under the existing grant. The replay can continue checking spec facts mechanically.
- **F2. The legal worker gives conflicting hero instructions.** `writer-brief.md:29` reserves H1 plus brief-only copy for `hero-minimal`. The newly added `legal-page.md:127` applies that form to every legal hero. The real composition-spine write-content recording has a privacy spec that opens on literal `hero` and whose brief asks for only the policy name and effective date (`artifacts/unit-specs/privacy.yaml:55` and `:71`). This published input shape now gives its worker both “write the hook, value and CTA” and “write only the H1 and date.” The current legal render also injects quickref's “Run Always” check at `kit/quickref.md:74`, which tells a `hero-minimal` worker to treat its first post-H1 paragraph as the display line. In the C3 recording that paragraph is the date. Apply the #721 D1/D4 hero rule from § 4 and its C5 exemption consistently in the rendered worker. Keep the legal text placement in the remaining spec sections.
- **F3. The C6 heading-pointer proof excludes the live kits and their callers.** The planned root `rg … .` defaults to excluding hidden directories. `check review-b-pointer-coverage: 0 implementation/check-review-b-pointer-coverage-1795543816848-3740017.log` demonstrates that the same scan flags a known live line as absent, while the direct file scan finds it in `.claude/skills/write-content/kit/contracts.md`. The planned heading pattern also collapses three distinct national headings and two distinct ecommerce headings into slash-joined strings that match none of those headings. The independent tracked listing covered those names in `.claude`; the two hits are headings belonging to other skills, and the explicit contracts-to-templates scan is clean. Replace the planned root proof with a scan of the actual live files and actual heading names. Show that it catches a deliberately reintroduced reference through the same command.
- **F4. C4's CLI proof exercises only the missing-H1 case for the new contract.** `check-writing-pages.test.ts:496–503` removes `seo.h1` on a plain `hero` and checks CLI exit 1. The `hero-*` mismatch, equality and non-hero cases call `checkWritingPages` directly in the test process. The CLI test's existing clean fixture exercises equality for plain `hero`, but the plan's break for the `hero-*` match and its break for the non-hero exemption are demonstrated by the direct calls alone. C4 expressly asks for the checker's CLI proof across those cases with a deliberate break for each outcome. Exercise the missing CLI outcomes with the existing temp-project and CLI runner, and keep the red and green evidence.

## Verification

- Read all four rendered workers from the kept `render-service-page`, `render-location-page`, `render-legal-page` and `render-core-contact` logs. The unit templates and fixed IDs are gone, as are minimum link counts (C1). The shared § 4 clause has no word-ceiling instruction. The rendered contact unit copies offices, email, address and hours when present. Prep Step 2 includes core-contact in the same office instruction as custom-page. Contracts contain the exemption (C5), with the inconsistency in F2.
- Read the recorded service and legal pages. The service markers equal the 18-section spec in order. The legal hero has “Privacy Policy” and “Effective November 1, 2026” with no hook or CTA. The recorded checker ran clean. The broader content verify decision is the separate result cited in F1.
- Read capture and replay evidence. The recorded prep, write and verify sessions share one consumer and name source revision `8413031e01b9019405ad5702f04cab6f4b4b7df9`. The recording commit leaves the model-facing inputs and proof code untouched. Grant `readiness.yaml grants[0]` has no session or time bound. The one invocation ran three sessions for about 298 seconds and USD 1.733 total. The driver confirmed the case directory, evidence root and trust entries were absent. Review used the existing recording.
- Read `check-spine-spec-sections-1795543540840-3684981.log` (3 passed), `check-final-spine-1795543619880-3703706.log` (194 passed), `check-final-check-writing-pages-1795543620503-3710641.log` (58 passed), the C4 deliberate-break evidence in the plan and the current-head configured `cheap` output. The implementation report records the green leaf receipt for the reviewed head. The targeted Bun commands match the plan. No observed edit skips or disables the planned cases. See F3 and F4 for proof scope.
- Read the reference index and the live `content-writing-coverage.md` route. Its stated finding shape and exit mapping still agree with the checker. No `AREA.md` is in the diff. The locked custom-page child-list conflict and the out-of-scope validator requirements are documented in the plan.

## Test-Change trailers

All changed existing test paths under `src/test-files.ts` have a citation across `origin/main..HEAD`. The paths and cited reasons below are grouped by commit.

### `fc7d3737d4`

Each listed file is a new output of the C2/C3 capture. Its source is the kept capture, which matches D10. No existing recording changed.

- `spec-sections/01-prep/captures/posttool-toolu_01ECtSfEFoyWA8auiMyv1yBV.json`
- `spec-sections/01-prep/captures/pretool-toolu_01ECtSfEFoyWA8auiMyv1yBV.json`
- `spec-sections/01-prep/captures/subagentstop-a57225650ad398dc6.json`
- `spec-sections/01-prep/claude-result.json`
- `spec-sections/01-prep/handoff.json`
- `spec-sections/01-prep/return.txt`
- `spec-sections/01-prep/session.json`
- `spec-sections/01-prep/transcript-child.jsonl`
- `spec-sections/02-write-1/captures/posttool-toolu_016CgprU5YbZVdERy2EmiKYM.json`
- `spec-sections/02-write-1/captures/pretool-toolu_016CgprU5YbZVdERy2EmiKYM.json`
- `spec-sections/02-write-1/captures/subagentstop-aa7e1243e6381800f.json`
- `spec-sections/02-write-1/claude-result.json`
- `spec-sections/02-write-1/handoff.json`
- `spec-sections/02-write-1/return.txt`
- `spec-sections/02-write-1/session.json`
- `spec-sections/02-write-1/transcript-child.jsonl`
- `spec-sections/03-verify/captures/posttool-toolu_0122ZeNUiiDyRr9nJCWR8Fdn.json`
- `spec-sections/03-verify/captures/pretool-toolu_0122ZeNUiiDyRr9nJCWR8Fdn.json`
- `spec-sections/03-verify/captures/subagentstop-a73cd0ab83ff71cb8.json`
- `spec-sections/03-verify/claude-result.json`
- `spec-sections/03-verify/handoff.json`
- `spec-sections/03-verify/return.txt`
- `spec-sections/03-verify/session.json`
- `spec-sections/03-verify/transcript-child.jsonl`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/privacy.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/unit-outcomes.json`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/unit-outcomes.json.lock`
- `spec-sections/artifacts/workspaces/website/logs/testing/test-verify/2026-11-24-hollow-brook-content-writing-verify.md`
- `spec-sections/artifacts/workspaces/website/logs/testing/test-verify/website-spec-sections-verify-001/findings.json`
- `spec-sections/artifacts/workspaces/website/logs/testing/test-verify/website-spec-sections-verify-001/repairs.json`
- `spec-sections/artifacts/workspaces/website/logs/writing/write-batch/2026-11-24-website-writing-r1-b1.md`
- `spec-sections/artifacts/workspaces/website/logs/writing/write-content/2026-11-24-hollow-brook-spec-sections-prep.md`
- `spec-sections/artifacts/workspaces/website/orchestrator/handoffs/website-spec-sections-prep-001.json`
- `spec-sections/artifacts/workspaces/website/orchestrator/handoffs/website-spec-sections-verify-001.json`
- `spec-sections/artifacts/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json`
- `spec-sections/meta.json`
- `spec-sections/scripts.json`

### `710c1323ff`

The three updated spec fixtures keep their existing H1 and carry it in the new field, as C4 requires. The driver add-on keeps happy's lane and existing arguments, and the README describes the new input and command. The cited driver suite ran after the driver changes, with existing behavior preserved.

- `.claude/hooks/tests/fixtures/check-writing-pages/ecom/unit-specs/linen-duvet-cover.yaml`
- `.claude/hooks/tests/fixtures/check-writing-pages/lbw/unit-specs/teeth-cleaning.yaml`
- `.claude/hooks/tests/fixtures/check-writing-pages/nbw/unit-specs/inventory-forecasting.yaml`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`

### `d57a9e8e0d`

C4 and design correction 5 justify replacing the slug-derived pass with a mismatch finding. The original retired-rule check for meta description remains. C2/C3 justify the new replay. Its proof limits are in F1 and F4.

- `.claude/hooks/tests/check-writing-pages.test.ts`
- `.claude/hooks/tests/client-voice-spine.test.ts`


## 2026-11-25 · check.repair

Repaired the findings on reviewed head `fc7d3737d4aec883c1be546052770987a66ec5c9`. Repair head `a0f02fe314`.

- **A-F1 · Contact facts** (`2110633ef8`). Removed “When none of these is present, write no contact detail and invent none.” The replacement ends with “Write each `phone` with its `label` when present.” The worker can use contact facts from the existing spec under writer-brief § 5, including the `business.email` and `location_details` fields in the recorded happy contact spec. The brief's four named contact fields remain used when present.
- **B-F2 · Legal hero** (`a0f02fe314`). Changed the legal step from “The hero holds the H1 … and only what its brief asks for” to “Put the H1 in the hero and the legal text in the remaining spec sections, in order.” The existing reference to § 4 supplies the variant rule. Deleted quickref's unconditional display-line row so the contract's `hero-minimal` exemption governs the date-only hero. The applicable source is design #721 D1/D4 plus the C5 exemption.
- **B-F4 · CLI proof** (`4430d9c23e`). C4 requires the checker CLI on synthetic pages. Previously its only explicit new assertion was a missing canonical H1 on plain `hero`. The existing temp-project runner now also checks equal, missing and different H1 on `hero-centered` and the mismatched H1 exemption on a non-hero first section. Existing assertions still run. The command for every break and the green run is `bun test ./.claude/hooks/tests/check-writing-pages.test.ts`. Each temporary checker edit was restored. The earlier green run had 58 passes.

| CLI outcome | Deliberate break | Kept exit 1 log in `implementation/` |
|---|---|---|
| Equal H1 passes | Reject equality for `hero-centered` | `check-repair-b-c4-break-equal-1795561063270-344905.log` |
| Missing canonical H1 gives a structure finding | Suppress the missing-H1 finding for `hero-centered` | `check-repair-b-c4-break-missing-1795561063737-345178.log` |
| Different H1 gives a structure finding | Accept a `hero-centered` page whenever its spec H1 exists | `check-repair-b-c4-break-differs-1795561064223-345432.log` |
| Non-hero page is unaffected | Apply the comparison to every first section | `check-repair-b-c4-break-non-hero-1795561064745-345975.log` |

### B-F3 · Pointer proof correction

C6 requires the live framework to have no pointer to the removed kit headings. The old command below excluded hidden files and combined separate title strings with slashes.

```bash
rg -n -F -e "Unit Templates (Quick Reference)" -e "Service Page Structure" -e "Location Page Structure" -e "Service Page Template" -e "Location Page Template" -e "Core Homepage Template" -e "Section Marker Reference" -e "Metadata Delimiter (All Scopes)" -e "National Templates" -e "Solution/Industry/Resource Page Template" -e "E-commerce Templates" -e "Product/Category Page Template" -e "Buying Guide Template" -e "Comparison Page Template" --glob '!**/fixtures/**' --glob '!learnings/**' --glob '!issues/**' .
```

The corrected command uses Git's tracked files and covers title text, heading slugs and direct kit paths. It keeps the original fixture and lifecycle exclusions. The reviewer reads the match lines to distinguish references from headings in other skills.

```bash
git grep -niE \
  -e 'Unit Templates \(Quick Reference\)|Service Page Structure|Location Page Structure|Service Page Template|Location Page Template|Core Homepage Template|Section Marker Reference|Metadata Delimiter \(All Scopes\)|National Templates|Solution Page Template|Industry Page Template|Resource Page Template|E-commerce Templates|Product Page Template|Category Page Template|Buying Guide Template|Comparison Page Template' \
  -e 'unit-templates-quick-reference|service-page-structure|location-page-structure|service-page-template|location-page-template|core-homepage-template|section-marker-reference|metadata-delimiter-all-scopes|national-templates|solution-page-template|industry-page-template|resource-page-template|e-commerce-templates|product-page-template|category-page-template|buying-guide-template|comparison-page-template' \
  -e 'write-content/kit/(quickref|templates)\.md' \
  -e 'templates\.md.*([#§][[:space:]]*(format|heading[- ]hierarchy))' \
  -- . ':!**/fixtures/**' ':!learnings/**' ':!issues/**'
```

- Baseline `implementation/check-repair-b-c6-pointer-proof-1795561521467-513488.log` returned six candidates. Two assert the kit files exist, three belong to other skills and one is the generic skill migration guide. I read their source context and found no live pointer to the deleted headings.
- On a temporary copy of the committed tree, I planted links to the deleted “Service Page Structure” and “Solution Page Template” headings in `.claude/skills/write-content/kit/quickref.md`. The old scan exited 1 for no matches. The corrected scan reported both links, so the C6 result with the deliberate break was red. `implementation/check-repair-b-c6-planted-pointers-1795561522809-513478.log` kept the two observations and exited 0 because the probe found the expected difference. The scratch tree was removed.
- The second C6 command remains `rg -n "templates\.md" .claude/skills/write-content/kit/contracts.md`. `implementation/check-repair-b-c6-contracts-pointer-1795561520743-513484.log` exited 1 for no match.

### Current-head verification

- C1/C5. Reused the existing render commands and handoffs for service `implementation/check-repair-b-render-service-page-1795561521467-362214.log`, location `implementation/check-repair-b-render-location-page-1795561521340-362211.log`, legal `implementation/check-repair-b-render-legal-page-1795561521340-362219.log` and contact `implementation/check-repair-b-render-core-contact-1795561521342-362220.log`. All four exited 0. Read the generated worker instructions. The legal worker follows § 4's variant rule and the contact worker retains access to the facts in the unit spec.
- C4. `implementation/check-repair-b-c4-cli-final-1795561521900-362213.log` exited 0 with 58 tests passing through the unchanged checker.
- C2/C3. `implementation/check-repair-b-c2-c3-replay-1795561521638-362215.log` exited 0 with all three recorded replay tests passing. This confirms the existing recording's markers and deterministic checker. The fresh model-facing evidence remains with B-F1 below.

### Handed to A

- **B-F1 · C2 capture.** The required testimonial and location topics failed content verification on the committed case. This is a recorded model outcome and requires a new capture after correcting the inputs the writer receives. Prep already reads route-assigned rows via `carry-page-reviews.ts`. Give the synthetic run the records needed for its section briefs through the existing prep and writer boundary, preserving the 18-section service and hero-minimal legal setup. Prove the input correction without a paid call first, then use the planned `capture-website.ts --case spec-sections` grant and re-read the affected sections. The fresh capture also covers the repaired legal prompt. B ran the offline replay only.


## 2026-11-25 · check.review after repair

Verdict **ready** on `6f9bc0712d15292f87b78b2014af7df16f345afa`, base `1d019a39dc002b15d1e7fa823624f59ccce8fea7`.

I ran `git range-diff 4055186fd7..fc7d3737d4 1d019a39dc..6f9bc0712d`. All seven original patches are equivalent. The five added patches are B's CLI, contact and legal repairs (`0019588e62`, `4b577f7e7f`, `8f9746c8b4)) and A's input correction and recapture (`b54c4ca49d`, `6f9bc0712d`).

- **B-F1 closed.** The synthetic service brief now cites the route-assigned review record and asks for the address and phone prep carries. The 18 service section IDs and their order are unchanged. The offline carrier proof passed (`check-f1-free-repro-2-1795561718060-769132.log`). In the refreshed recording, the spec carries J.T.'s quote and both location fields. The service page uses the quote word for word and includes both contact details. The verifier recorded `verdict: pass` with empty findings. The privacy page opens with a `hero-minimal` section holding “Privacy Policy” and the effective date, with no hook or CTA. The input correction is limited to the synthetic case. The general prep limitation for uncaptured facts such as parking remains in the report.
- **A-F1 and B-F2 closed.** Read the current service, location, legal and contact render logs (the four `check-fix-render-*` files in `implementation/`). The contact worker can still use facts in the spec when the four preferred inputs are absent. The legal worker follows § 4's variant rule with the `hero-minimal` exemption. All four renders exited 0.
- **B-F3 closed.** `check-fix-c6-pointer-proof-1795562167056-847632.log` returns the same six previously read candidates. They point to surviving kit files, belong to other skills, or describe generic migration guidance. `check-fix-c6-contracts-pointer-1795562167150-847748.log` has no matches. The prior planted-link proof remains applicable.
- **B-F4 closed.** `check-fix-check-writing-pages-1795562125607-826433.log` records 58 passed. The rebased CLI patch still has all four added outcomes and the same checker code as the recorded deliberate breaks.
- **Receipt and scope.** `check-fix-spine-1795562125085-823951.log` records 197 passed, including all three spec-sections cases. Leaf receipt `e783ae4c-36e9-4d18-9b17-0f1671c73683` is complete and green for `6f9bc0712d`. The rebase left the live writing verification route's finding format and exit mapping intact. No `AREA.md` is part of the repair.
- **Paid evidence.** `check-capture-website-spec-sections-fix-1795562097204-786667.log` matches the planned operation in `grants[0]`. Prep, write and verify ran in one consumer in order and cost USD 1.95 together. Across both captures the leaf used six sessions and USD 3.68. The new recording names `b54c4ca49d`, and the recording commit changes no capture inputs. The driver reported the case directory, evidence root and trust entries absent.

### Repair Test-Change trailers

The CLI trailer cites brief C4 and preserves the prior assertions. The four fixture input trailers cite B-F1 and the prior verifier findings. The 40 recapture trailers cover the changed or replaced driver artifacts, including the new paths of five renamed captures. They cite the same failed verification and the input correction that required a fresh recording. No existing replay assertion was removed.

#### `0019588e62`

- `.claude/hooks/tests/check-writing-pages.test.ts`

#### `b54c4ca49d`

- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/spec-sections/business/customers/google-reviews-by-page.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/spec-sections/wireframes/_section-source-map/service.yaml`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/spec-sections/wireframes/wireframes/briefs/service.yaml`

#### `6f9bc0712d`

- `spec-sections/01-prep/captures/posttool-toolu_01ECtSfEFoyWA8auiMyv1yBV.json`
- `spec-sections/01-prep/captures/posttool-toolu_01Ub483dDkkMag3WEqt3hZxE.json`
- `spec-sections/01-prep/captures/pretool-toolu_01Ub483dDkkMag3WEqt3hZxE.json`
- `spec-sections/01-prep/captures/subagentstop-a57225650ad398dc6.json`
- `spec-sections/01-prep/captures/subagentstop-ab1d07cf1d9b788ad.json`
- `spec-sections/01-prep/claude-result.json`
- `spec-sections/01-prep/return.txt`
- `spec-sections/01-prep/session.json`
- `spec-sections/01-prep/transcript-child.jsonl`
- `spec-sections/02-write-1/captures/posttool-toolu_016mYsKGT3APwQ6b1ctP3oh9.json`
- `spec-sections/02-write-1/captures/pretool-toolu_016mYsKGT3APwQ6b1ctP3oh9.json`
- `spec-sections/02-write-1/captures/subagentstop-a0d8cdb5b8f2b7a8f.json`
- `spec-sections/02-write-1/claude-result.json`
- `spec-sections/02-write-1/session.json`
- `spec-sections/02-write-1/transcript-child.jsonl`
- `spec-sections/03-verify/captures/posttool-toolu_0122ZeNUiiDyRr9nJCWR8Fdn.json`
- `spec-sections/03-verify/captures/posttool-toolu_01JAoYXpnQgfw16wqzbSgQ9H.json`
- `spec-sections/03-verify/captures/pretool-toolu_01JAoYXpnQgfw16wqzbSgQ9H.json`
- `spec-sections/03-verify/captures/subagentstop-a73cd0ab83ff71cb8.json`
- `spec-sections/03-verify/captures/subagentstop-adee18b1b0cabf2bc.json`
- `spec-sections/03-verify/claude-result.json`
- `spec-sections/03-verify/return.txt`
- `spec-sections/03-verify/session.json`
- `spec-sections/03-verify/transcript-child.jsonl`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/privacy.yaml`
- `spec-sections/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/legal-pages/privacy.md`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md`
- `spec-sections/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/unit-outcomes.json`
- `spec-sections/artifacts/workspaces/website/logs/testing/test-verify/2026-11-24-hollow-brook-content-writing-verify.md`
- `spec-sections/artifacts/workspaces/website/logs/testing/test-verify/website-spec-sections-verify-001/findings.json`
- `spec-sections/artifacts/workspaces/website/logs/testing/test-verify/website-spec-sections-verify-001/repairs.json`
- `spec-sections/artifacts/workspaces/website/logs/writing/write-batch/2026-11-24-website-writing-r1-b1.md`
- `spec-sections/artifacts/workspaces/website/logs/writing/write-content/2026-11-24-hollow-brook-spec-sections-prep.md`
- `spec-sections/meta.json`
