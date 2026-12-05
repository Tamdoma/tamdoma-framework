# Review B: site-build-test-audit

Date: 2026-12-05
Phase: check.review
Base: 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4
Reviewed head: 01dd8e641c15e924c09feb240a2f379ee0137e09
Verdict: fix

## Scope and evidence

Read the brief, design, plan including implementation notes, implementation report, U1-U9 verdict and objection records, affected test bodies and product paths, and kept plant/control evidence. Reviewed the full base-to-head diff and all five commits. No code was changed or committed in this review. No paid or outside operation was launched.

The protected lighthouse-floor, section-reader and site-capture-reuse files have an empty base-to-head diff. The changed paths contain no AREA.md. Grounding followed docs/reference-index.md, .claude/skills/AREA.md, .claude/guides/testing.md, dev-build-astro/kit/README.md and the existing verification/on-demand wiring. No documented product behavior changed.

The non-blocking portions of the deletion decisions are supported by the recorded reasons, objections and plants. In particular, the declined-import serializer catcher really goes red, the sitemap gate really fails on the planted noindex routes, the deleted nav-closure CLI case and its retained catcher both go red, and the same-file duplicate plants have retained catchers. The reversed analytics and forms-declaration cases remain. Whole-runner decisions are read as model choices, not approved by the completeness parser.

Read back with akrogon log:

- implementation/check-proof-a1-a2-a3-1796455967027-753744.log: all 90 file sections present, 66 runner sections. This checks the planned inventory, not whether that inventory covers the design's ownership boundary (F2).
- implementation/check-proof-a3-a8-rebased-1796455989366-758411.log: protected diff empty, no R flags, deletion order recorded, tracked size scan empty, 64 classified changed paths and 64 trailer paths. The auxiliary blank-count command reports "bc: command not found", so its blank printed count is not evidence of zero blanks. The records themselves carry the required reasons and objection fields.
- implementation/check-cheap-1796456031399-759096.log: implementation's final configured cheap result on the handed-off head is green. No merge suite was run in review.
- implementation/check-f1-sitemap-after2-1796455748479-636246.log: runtime-generated image is 12,098,733 bytes and is refused with SOCIAL_IMAGE_LARGE, then all four companion Bun cases pass.
- implementation/check-f1-remote-image-before-1796455541260-569559.log and implementation/check-f1-remote-image-after-1796455672167-605708.log: 359 [PASS] lines and the final all-assertions-passed summary in each. The proxy-control negative diagnostic is expected.
- The before/after fixture-reader logs and both motion-visibility retries named in F1 were read in full. They do not prove A6 green.

Independent static inventory:
`check review-b-runner-gaps: 0 implementation/check-review-b-runner-gaps-1796456331422-878937.log`
The log was read back. It confirms both F2 scripts exist and have zero mentions in all U1-U9 verdict tables, and confirms the protected diff and absence of changed AREA.md files.

## Fixes

### F1 — A6 fixture deletion proof is red, despite the completion claim

Source: the leaf's actual fixture deletion run over tracked readers of test-audit-design-impeccable/test/variant-review-fixtures. The diff removes exe-refused and ttf-allowed from that shared folder. motion-probe-visibility.test.ts reads its probe subfolder (line 24), so it is one of the readers the A6 deletion proof must cover.

Evidence:

- implementation/check-f1-fixture-readers-before-1796455576649-570334.log: 21 pass, 3 fail, 1 error.
- implementation/check-f1-fixture-readers-after-1796455709145-608317.log: 21 pass, 3 fail, 1 error.
- In both, "fade fixture: opacity-transition toggle records visible; hidden target records not_visible" times out at 5000ms. The other two motion-visibility cases then fail against the closed CDP endpoint.
- implementation/check-retry-motion-visibility-1796455934899-742102.log and implementation/check-base-motion-visibility-1796455954653-747855.log repeat the same three red cases. Each run reaches Bun's own final summary. The final implementation report nevertheless says no done-criterion depends on this reader and lists no unverified criteria.

Consequence today: the report accepts fixture deletions without the required green deletion run over every reader. The base reproduction can show that the deletion did not cause these failures, but it cannot satisfy this leaf's own A6 outcome. The report's "no done-criterion proof depends on it" is contradicted by the reader's presence in F1's own A6 proof.

Criterion: brief A6, shared-fixture design rule and plan D11(c)/A6(d), which require green reader runs before and after the deletion. Known-red cover never replaces a leaf's own done-criterion.

Repair: correct the proof command without dropping cases, retain a green before/after comparison over the same readers and expect counts, and correct the report. The normal test:motion-probe command already gives this file --timeout=150000; the kept failing runs instead show the 5000ms default. Check that command discrepancy before calling this a browser-launch defect. If the correctly scoped reader still fails, A6 remains unproven. This finding requests proof/report repair, not an unrelated product change.

### F2 — Two owned custom runners were omitted from the audit

Source: real verify commands at package.json:98 and package.json:228:

- test:image-prop-wiring runs dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js, present in framework:verify:rest-b.
- test:satellite-tokens runs design-create-design-system/scripts/generate-satellite-tokens.ts --self-test, present in framework:verify:rest-a.

Both script paths are within this leaf's owned skill folders. Neither is an excluded walk-control/N1 test, renderer sweep, kept spine or test:script-execution-gate. The image runner drives verify-composition-coverage over test/image-prop-wiring; the token command runs the generator's own self-test. Neither basename appears anywhere in the U1-U9 verdict records. The independent inventory log above records zero mentions for both.

Consequence today: the leaf marks its custom-runner audit complete while leaving these current verification costs and their fixture disposition unjudged. The parser cannot find the gap because its runner tokens are filled from the plan's reduced D13 list.

Criterion: brief A6 and the design's Leaf architecture ownership of custom runners whose script paths lie in these folders. Plan note N3's claim that 73 was a global chart count is also contradicted by issues/chart/lean-tests/slots/split-B.md:134,149,245, which assigns 73 to this leaf. A stale numeric estimate alone would not block. These two concrete missing owned runners do.

Repair: complete the missing runner choices with reasons and the required independent objection/answer, then apply only the dispositions the existing cut and plant rules permit. Reconcile the runner coverage proof against the live owned command surface, rather than merely the incomplete planned list. No particular keep/delete choice is prescribed.

## Nits

None held separately from the Fixes.

## Operator actions

None.

## Test-Change trailer assessment

Classification was checked against /home/ivan/Work/infra/akrogon/src/test-files.ts. Fixture paths and verify-on-demand.txt count as test paths. There are 64 distinct changed classified paths and 64 distinct trailer paths, with no missing or extra path. The five commit blocks below list every trailer in base..HEAD.

Judgment of cited sources:

- X1 trailers map to the corresponding final U1/U3/U6/U7 verdict rows and retained/reversed cases. The comment follow-up only removes the header claim for the already-deleted Buffalo fixture-integrity case.
- X2 trailers map to U1/U4/U5 final rows. Plant/control evidence supports the DUP/CAUGHT removals, and whole-case text removals cite the cut rule.
- X3 trailers map to U6-U9 final rows. Same-file catchers remain, whole-file removals follow the runner/test-only-subject decisions, and the protected files are absent.
- F1's ONDEMAND, RUNTIME and RECOMPRESS trailers cite the explicit plan/brief assignments and match the diff. ORPHAN trailers name the removed readers and matching folders, but their mechanical acceptance evidence is incomplete under F1 above. Trailer presence does not cure that Fix.


### 99fbdb77a9

test(lean-tests): site-build-test-audit X1 T1 deletions — 14 audit-verdicted cases removed across 6 files

- Test-Change: .claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U1.md
- Test-Change: .claude/skills/arch-create-analytics-config/test/open-event-items.test.ts DUP,TEXT — 2 cases removed per site-build-test-audit verdicts/U1.md
- Test-Change: .claude/skills/dev-build-astro/test/buffalo-pages.test.ts TEXT — 1 cases removed per site-build-test-audit verdicts/U3.md
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals.test.ts DUP,TEXT — 7 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts TEXT — 2 cases removed per site-build-test-audit verdicts/U3.md
- Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/e2e/extracted-gtm.spec.ts DUP — 1 cases removed per site-build-test-audit verdicts/U6.md

### 6c32004b1a

test(lean-tests): site-build-test-audit X1 follow-up — drop the header line naming the removed fixture-integrity case

- Test-Change: .claude/skills/dev-build-astro/test/buffalo-pages.test.ts comment only — header line named the TEXT-deleted fixture-integrity case removed in X1, no expectation changed

### 98470044fc

test(lean-tests): site-build-test-audit X2 T2 deletions — 9 audit-verdicted cases removed across 6 files

- Test-Change: .claude/skills/arch-create-analytics-config/test/click-selector.test.ts TEXT — 2 cases removed per site-build-test-audit verdicts/U1.md
- Test-Change: .claude/skills/arch-create-analytics-config/test/declined-import.test.ts CAUGHT — 2 cases removed per site-build-test-audit verdicts/U1.md
- Test-Change: .claude/skills/test-verify/test/file-format-capture.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U5.md
- Test-Change: .claude/skills/test-verify/test/file-url-lint.test.ts DUP,TEXT — 2 cases removed per site-build-test-audit verdicts/U5.md
- Test-Change: .claude/skills/test-verify/test/site-capture.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U4.md
- Test-Change: .claude/skills/test-verify/test/text-contrast-reuse.test.ts TEXT — 1 cases removed per site-build-test-audit verdicts/U4.md

### 167a6d24d2

test(lean-tests): site-build-test-audit X3 T2 deletions — 37 audit-verdicted cases removed across 19 files

- Test-Change: .claude/skills/design-bootstrap-image-slots/test/missing-version-json.test.js NOFAIL — file deleted per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js DUP — 1 cases removed per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js TEXT — 3 cases removed per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts GONE,TEXT — file deleted per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/design-create-compositions/test/aggregation.test.ts GONE — 1 cases removed per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/design-create-compositions/test/variant-component-lookup.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/design-create-mockup/test/variant-plan-runner.test.ts NOFAIL — file deleted per site-build-test-audit verdicts/U9.md
- Test-Change: .claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/kit/pattern-page-url.test.ts DUP — 4 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/committed-site-env.test.mjs TEXT — 3 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/link-style-rule.test.ts TEXT — 4 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts CAUGHT — 1 cases removed per site-build-test-audit verdicts/U6.md
- Test-Change: .claude/skills/dev-build-astro/test/nav-closure-cli.test.ts DUP — file deleted per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/scan-helpers-check2.test.js DUP,NOFAIL — 3 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/scan-helpers-check5.test.js DUP — 1 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js DUP — 1 cases removed per site-build-test-audit verdicts/U7.md
- Test-Change: .claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts TEXT — 1 cases removed per site-build-test-audit verdicts/U8.md
- Test-Change: .claude/skills/test-audit-design-impeccable/test/run-fixtures-aggregation.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U8.md
- Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts DUP — 1 cases removed per site-build-test-audit verdicts/U8.md

### 01dd8e641c

test(lean-tests): site-build-test-audit F1 finalization — script lines, on-demand runners, orphan fixtures, runtime og-image, hero.jpg recompress

- Test-Change: .claude/hooks/tests/verify-on-demand.txt ONDEMAND — lists the seven delete-verdict runners kept in the tree and taken out of framework:verify — plan D12(c)/D13, brief-F1 criteria 1-2
- Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/declined-import/clarity-enabled/analytics-apply-branch.json ORPHAN — only reader was the declined-import.test.ts case X2 removed, git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/declined-import/clarity-enabled/analytics-config.yaml ORPHAN — only reader was the declined-import.test.ts case X2 removed, git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/og-image.jpg RUNTIME — 9.9 MB fixture now generated in a temp copy by verify-sitemap.js --self-test — plan D12a, brief-F1 criterion 4
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/.build-published.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/analytics-config.yaml ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/dist/.build-origin.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/dist/gtag/js ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/dist/index.html ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/src/data/analytics.public.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/.build-published.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/analytics-config.yaml ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/dist/.build-origin.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/dist/gtag/js ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/dist/index.html ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/src/data/analytics.public.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/.build-published.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/analytics-config.yaml ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/dist/.build-origin.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/dist/gtag/js ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/dist/index.html ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/src/data/analytics.public.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/.build-published.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/analytics-config.yaml ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/dist/.build-origin.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/dist/gtag/js ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/dist/index.html ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/src/data/analytics.public.json ORPHAN — *-pass fixture no surviving consent-ad-signals.test.ts case reads (X1 removed it), git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg RECOMPRESS — 570,450 to 183,852 bytes at 1600x900, test:remote-image same PASS lines — plan D11b, brief-F1 criterion 5
- Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/exe-refused/assets/tool.exe ORPHAN — no review-variants.mjs case or other tracked file names this folder, git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/exe-refused/variant-01-exe.html ORPHAN — no review-variants.mjs case or other tracked file names this folder, git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/ttf-allowed/assets/font.ttf ORPHAN — no review-variants.mjs case or other tracked file names this folder, git grep finds no reader — plan D11c, brief-F1 criterion 3
- Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/ttf-allowed/variant-01-ttf.html ORPHAN — no review-variants.mjs case or other tracked file names this folder, git grep finds no reader — plan D11c, brief-F1 criterion 3


## check.repair — 2026-12-05

Routing before edits, head 01dd8e641c15e924c09feb240a2f379ee0137e09:

- F1 stays with B as a proof-command correction. Brief A6 and plan D11(c)/A6(d) require green reader runs; the normal configured motion-visibility invocation supplies --timeout=150000. B changes no product or test code permanently. Old before/after runs and retries remain the red evidence.
- F2 goes to A because it requires the missing recorded runner choices and independent objections. B does not make those choices during repair.

### Handed to A

- F2: complete the missing image-prop-wiring and satellite-tokens runner audits and reconcile command coverage. Exception: recorded model choice, owned by the writer under check-issue's repair split. See the initial finding for the actual unweighed inputs.

### F1 correction in progress

Old command: bun test --isolate over consent-ad-signals.test.ts, declined-import.test.ts, motion-probe-visibility.test.ts, playback-launch-failure.test.ts and hooks motion-probe-reasons.test.ts, without a timeout override. New command: the same five files and cases with --timeout=150000, matching package.json's motion-probe invocation. No filter, skip or assertion changes. The correction will retain paired before/after reader runs and a temporary product break, restored in finally.
