# Review B: prior-disavow-lookup

Date: 2026-10-14
Phase: check.review (initial, blind)
Base: 0823424ea96e6b55165a76c9be95a7f5020c87f8
Reviewed head: 462d969586495fd581e50b2b92f092f4873d562e
Verdict: fix

## Fixes

### F1. Criterion 2 has no proof of the absent-place operator-answer stage

Criterion: brief done-criterion 2 requires analysis to ask once when no prior list is recorded, write the supplied list/status, and retain that answer on later runs. Standing design explicitly requires the operator-answer stage to be replayed from a real re-recording.

Evidence: `fixtures/backlink-audit-spine/scripts/capture-audit.ts:158-163` always seeds an uploaded prior place before launch. `replay.ts:139` seeds the same place on every replay. Consequently the re-recorded analysis exercises only the present branch. `scripts/test/prior-disavow.test.ts` invokes resolve and record CLIs independently on a handcrafted manifest; it never executes analysis, asks for an answer, or runs a subsequent analysis using that answer. Fixture 10 pre-seeds draft/none metadata. Plan's C2 map explicitly acknowledges that asking is only pinned by doc order. No absent-place operator-answer recording is included.

Consequence today: the required first-run analysis interaction is unverified. An agent skipping the question and building an absent baseline, or failing to record its answer, would pass every current proof. This is missing criterion evidence, not a claim that the script itself fails.

Required result: a real changed-stage capture/replay at the consumer boundary, starting with an absent place and recording the supplied operator answer, showing the real writer's list/status consumed by the builder and retained on a later run without another question. Follow the standing design rather than treating doc-token checks as execution evidence. This is missing evidence machinery under the check.repair stop rule.

### F2. Criterion 3 has no proof that review without upload confirmation preserves the prior place

Criterion: brief done-criterion 3 explicitly requires the fixed place to remain unchanged without confirmation.

Evidence: `kit/fixtures/recordings/prior-disavow-lookup/capture.ts` defines only `review-upload-confirm`. Its handoff supplies `disavow_upload_confirmed: true` and its objective explicitly instructs the child to run the record script. `test/coverage-unavailable.test.ts:314-335` inspects that positive recording only. The CLI tests cover successful upload recording and missing cumulative refusal, not review without confirmation. `verify-disavow-tail-build-fixtures.py:291-295` merely checks that the review text contains the script name and `uploaded`; it does not check confirmation ordering or exercise the negative branch claimed by the plan/report.

Consequence today: unconditional recording by the review agent would pass the current proof set and incorrectly mark a draft as uploaded. The no-confirmation outcome named by the criterion has no test that catches its failure. No observed product failure is asserted.

Required result: real review-stage evidence with no upload confirmation and an existing prior place, replayed by a blocking test that compares prior.txt and prior.yaml before/after and proves they are unchanged. Record the actual operator answer/state and test the consumer outcome. This is missing evidence machinery under the check.repair stop rule.

### F3. The parent blueprint still requires the deleted prior-run lookup contract

Source: the actual SEO `backlink-portfolio-audit` blueprint used by the orchestrator for this skill. `SKILL.md:241-246` identifies this parent blueprint and directs the orchestrator to its handoff contract.

Evidence: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md:214`, constraint 10, says: "`disavow-cumulative.txt` reads prior submitted entries only from prior raw run paths, never from the promoted canonical pack." The changed review paragraph at line 138 introduces the fixed place, while the enforced constraint still forbids that source. The new builder at `scripts/build-disavow.ts:645` actually reads only the per-site disavow place. The old constraint also excludes the newly supported reviewed draft.

Consequence today: agents following the parent workflow receive conflicting active instructions about where the prior list belongs and which statuses may be carried. This directly contradicts criteria 1/2 and D1/D2/D5, recreating the lookup guidance this leaf removes.

Required result: correct constraint 10 to name the fixed per-site place and its recorded statuses. Keep doc authorship with A. Before/after evidence is the quoted constraint and the corrected current contract, not an exact-prose assertion.

## Verification evidence

- Read current skill, ponytail reference, brief, design, plan, implementation report and registered config. Re-read skill/brief/design after the operator update. Debate is no, so no B debate artifacts are expected. No peer review was read or peer contacted.
- Implementation's required `akrogon verify` cheap check is recorded green at 992442152 in `implementation/check-cheap-1792011212020-1107578.log`. `git diff --stat 992442152..HEAD` is empty: later commits only add trailers, so no test/helper/fixture changed after that evidence. No check or runner was skipped/disabled by this diff. The broad merge lane remains merge's responsibility.
- Before the focused dependency-using proof, ran `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`: exit 0, no dependency changes.
- B ran `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/prior-disavow.test.ts ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts ./.claude/hooks/tests/backlink-audit-spine.test.ts` at reviewed head: exit 0, 39 pass, 0 fail, 441 assertions. This resolves current execution of the scripts and recording assertions, not F1/F2's missing scenarios.
- The builder reads the fixed place directly, refuses the removed --prior-file flag, carries prior entries/status/source, and contains no prior-run directory discovery. The existing spine rebuilds upstream inputs, executes the real builder and feeds its outputs into completion validation.
- Test migration retains protected-host, prior spelling/dedup and limit coverage. Reviewed regenerated canonical outputs and analysis recording against the new status/source and prior-carry behavior. CLI tests' seed manifests are handcrafted, so their green results do not replace the real-writer/agent-stage evidence required by standing design.
- No AREA.md or learnings file is in the diff. Documented behavior changed in the reviewed analysis/review surfaces. F3 records the unchanged parent constraint that contradicts it.
- No code, tests, docs or commits were changed by B. No live capture or external mutation was performed. No operator-only action was encountered. No Nits.

## Test-Change trailer judgment

The list below is taken from base..HEAD. Fixed-place migration citations match brief criteria 1/2 and D2/D7/D8. Replay/capture citations match criterion 4 and the standing design's re-recording rule. Canonical regeneration matches the new header/manifest contract, and the verifier layout change follows the derived manifest path. New files do not require an old-expectation citation. The limit halt-code corrections match the existing builder's cumulative limit failures, and preserve the same tested outcomes. No unrelated old assertion was removed. Trailer-only commits e2316d678 and 462d96958 change no executable evidence. These citations do not cure F1/F2.

```text
462d96958 test(prior-disavow-lookup): citation for verifier migration
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py prior-disavow-lookup implement: adds prior_place/decoy_run/txt_raw materialisation so fixture cases seed the fixed place instead of passing --prior-file

e2316d678 test(prior-disavow-lookup): test-change citations for re-captured and regenerated fixtures
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01H8JeWsgRr3aY4YZKAyQUW5.json prior-disavow-lookup implement: replaced by the fresh capture file from the analysis-happy re-run (session ids rotate per capture)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow-cumulative.txt regenerated with the real builder under the run-shaped layout to carry the new prior status/source header lines
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json regenerated with the real builder to carry disavow_summary prior_status/prior_source
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/expected-normalised.json regenerated from canonical_json(normalise()) after the manifest gained prior_status/prior_source

992442152 test(prior-disavow-lookup): canonical fixture at run shape, regenerated builder outputs
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py prior-disavow-lookup implement: builder derives the fixed place from the manifest path so the verifier materialises the fixture under seo/<slug>/backlink-pulls/<run>/
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/{disavow-cumulative.txt,manifest.json,expected-normalised.json} regenerated with the real builder to carry prior_status/prior_source and the new header lines

05a0105a2 test(prior-disavow-lookup): record review upload-confirmation stage
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/captures/posttool-toolu_01U55a2eEaBqrmCJ7DamYzXn.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/captures/pretool-toolu_01U55a2eEaBqrmCJ7DamYzXn.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/captures/subagentstop-a265f0c4b292988e2.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/handoff.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/clustered-anchors.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/diff.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/link-grades.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/shares.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/source-citation-client.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/source-citation-team.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/source-topicality-findings.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/validation-pass-1-client.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/analysis/validation-pass-1-team.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/classification.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/cluster.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/competitor-benchmark.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/diff.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/disavow-cumulative.txt prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/disavow-tld-aggressive.txt prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/disavow.txt prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/findings.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/link-grades.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/manifest.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/pass-2-note-client.md prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/pass-2-note-team.md prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/anchors.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/backlinks.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/acme-services-test/anchors.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/acme-services-test/backlinks.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/acme-services-test/manifest.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/acme-services-test/referring-domains.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/northside-services-test/anchors.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/northside-services-test/backlinks.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/northside-services-test/manifest.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/competitors/northside-services-test/referring-domains.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/referring-domains.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/toxic-links-summary.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/raw/toxic-links.csv prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/report-client.md prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/report-team.md prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/input/toxic-links-summary.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/meta.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/output/unit-outcomes.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/output/unit-outcomes.json.lock prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/prior-place/prior.txt prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/prior-place/prior.yaml prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/session.json prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-confirm/transcript-child.jsonl prior-disavow-lookup D9: review-stage recording

1b844c2fd test(prior-disavow-lookup): review-stage recording capture driver
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts prior-disavow-lookup D9: review-stage recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/README.md prior-disavow-lookup D9: review-stage recording

e6ea07403 fix(prior-disavow-lookup): keep review outputs_written single-rooted

a85d12d58 test(prior-disavow-lookup): re-capture analysis-happy spine recording for fixed-place prior
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01H8JeWsgRr3aY4YZKAyQUW5.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01NsSkKnkRhHEjeM1CruMay1.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01NsSkKnkRhHEjeM1CruMay1.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-a1108b6675e9e565f.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-a683b1fe3c1d03c56.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-cumulative.txt live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/manifest.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl live re-capture for prior-disavow-lookup D8
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts prior-disavow-lookup implement: replay seeds the fixed place to match capture

046eb0484 test(prior-disavow-lookup): migrate disavow fixtures to fixed place
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/03-cumulative-dedup/fixture.json prior-disavow-lookup D7: fixed-place migration
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/04-prior-override/fixture.json prior-disavow-lookup D7: fixed-place migration
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/05-failure-modes/fixture.json prior-disavow-lookup D7: fixed-place migration
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/06-banner-limits/fixture.json prior-disavow-lookup D7: fixed-place migration
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/INDEX.md prior-disavow-lookup D7: fixed-place migration

341cf9cf0 test(prior-disavow-lookup): migrate prior callers to the fixed place
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts prior-disavow-lookup implement: --prior-file deleted by D2; prior inputs now seed seo/<site>/disavow/ via priorPlace

d2e99b300 feat(prior-disavow-lookup): fixed-place prior list plumbing and docs

81addd4ae test(prior-disavow-lookup): planned red tests for fixed-place prior list
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py prior-disavow-lookup plan D7: prior_place seeding, decoy_run, resolve/record/upload doc tokens, --prior-file deletion guard
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/INDEX.md prior-disavow-lookup plan D7: cases 09/10 indexed, ownership note updated
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts prior-disavow-lookup plan D8: priorPlace seeding, carry+header test, decoy sibling, --prior-file refusal
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/test/prior-disavow.test.ts prior-disavow-lookup plan D4: resolve/record-prior-list/record-prior-upload CLI boundary tests
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts prior-disavow-lookup plan D9: review-upload-confirm recording assertion
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts prior-disavow-lookup plan D8: prior-list spine case
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts prior-disavow-lookup plan D8: PRIOR seed constants + seedPriorPlace shared with capture
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts prior-disavow-lookup plan D8: seed fixed place, require resolve-prior-disavow.ts transcript token

```

## check.repair — 2026-10-14

Input head: 462d969586495fd581e50b2b92f092f4873d562e
Repair head: 7d43277ebfa71f1c37cfab4d557b2ce753be5bbf

Read the current skill and its ponytail reference, brief, design, plan, implementation report and both initial reviews. A has no Fixes. B has F1/F2 missing evidence machinery and F3 a conflicting blueprint constraint. The worktree was clean and unchanged from the reviewed head.

F3 repaired in commit 7d43277ebfa71f1c37cfab4d557b2ce753be5bbf. Only blueprint constraint 10 changed.

Before: `disavow-cumulative.txt` reads prior submitted entries only from prior raw run paths, never from the promoted canonical pack.

After: `disavow-cumulative.txt` reads prior entries only from the fixed per-site place `seo/[site_slug]/disavow/`, carrying the recorded `uploaded` or `draft-not-submitted` status; recorded `none` gives an explicit baseline.

Verification: inspected the one-line diff against brief criteria 1/2 and plan D1/D2/D5. `git diff --check` exited 0. Commit reports one insertion/one deletion in one file. Post-commit `git status --short` is empty. No tests or executable inputs changed, so previous green script/spine proofs are retained. No exact-prose test was added. No verify or merge_checks run in repair.

F1 and F2 remain unresolved: absent-place operator-answer capture/replay and unconfirmed-review preservation capture/replay are missing. The skill's check.repair rule explicitly requires a failed stop for missing evidence machinery, rather than building it or handing it to A. No live call, proof fixture, plan/design edit, new test or external mutation was performed. No operator-only action was encountered.

Stop reason: criteria 2/3 red as an evidence gate, not an observed product test failure. Missing machinery is the absent-place operator-answer replay and unconfirmed-review preservation replay. Stop with `akrogon phase prior-disavow-lookup failed --reason "Criteria 2/3 red: missing absent-place operator-answer and unconfirmed-review preservation capture/replay machinery; see review-B.md" --slot B`.

## check.review re-check — 2026-10-15

Verdict: ready
Prior reviewed base: 0823424ea96e6b55165a76c9be95a7f5020c87f8
Prior reviewed head: 462d969586495fd581e50b2b92f092f4873d562e
B's subsequent F3 repair: 7d43277ebfa71f1c37cfab4d557b2ce753be5bbf
Handed-off base: 0823424ea96e6b55165a76c9be95a7f5020c87f8
Reviewed head: 6ddc055c9aacf03bed82923d59cd27dbf4b8587a

Scope: re-check the repair since the prior review, retaining the already reviewed F3 correction. Read current skill/reference, brief, design, plan and implementation report from disk. The report describes no branch refresh or rejected merge run, so no range-diff or merge-failure replay requirement applies. No earlier product findings were reopened and no unrelated base changes were reviewed.

### Finding closure

- F1 resolved. The existing spine capture now has analysis-prior-ask with two serial real Claude Code sessions. The driver asserts absence before the first session, supplies the operator's uploaded-list answer in the handoff, captures the real record-prior-list invocation and resulting prior place, then launches a later run without an answer override. Inspected the actual transcript commands: resolve runs on both sessions, record-prior-list runs on the first and not on reuse. The post-ask prior.txt equals supplied-prior.txt, both prior files survive reuse byte-identically, and both manifests/cumulative files carry uploaded status and domain:spine-asked-prior.test. The new replay test rebuilds upstream inputs, overlays recorded agent outputs, runs the real builder on the recorded place, and byte-compares the later cumulative output. Session metadata records source, revision, command, date and two session IDs, each with one audit-skill dispatch. This is the scripted operator-answer capture permitted by the standing design, using the existing consumer/capture path.
- F2 resolved. The declined review capture uses disavow_upload_confirmed:false and an existing draft place. Inspected stage/driver, recorded handoff, session metadata and transcript. The child executes no upload-record command, the two before/after prior files match byte-for-byte and retain draft-not-submitted status. The capture also checks that the approved pack was promoted. The blocking recording test verifies the declined state and preserved bytes.
- F3 remains resolved in 7d43277eb. Re-read blueprint constraint 10: it names seo/[site_slug]/disavow/ and uploaded/draft/none handling rather than prior raw run paths. No further documented product behavior changed in A's repair. Capture instructions and their recording README now describe both branches.

### Verification and repair assessment

- Worktree clean at reviewed head. Repair changes are capture/replay code, tests, recording README and new session evidence. No AREA.md or learnings files changed.
- Ran setup under the configured install lock: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0, no dependency changes.
- Ran `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` at reviewed head: exit 0, 33 pass, 0 fail, 439 assertions. Includes the new ask/reuse and declined-review cases plus the original replay and deliberate breaks.
- `git diff --check 7d43277eb..HEAD`: exit 0.
- Required cheap-check evidence is retained from A's `akrogon verify` at d3a7f0bfe, `implementation/check-cheap-1792021362426-237801.log`. `git diff --stat d3a7f0bfe..HEAD` is empty, so the citation-only head commit changed no test, fixture, helper or runtime input after that run. The report also records current full targeted script/builder/fixture proofs. No planned runner/test was skipped or disabled by the repair.
- Test corrections f0c0e6ce2/6905bc393 replace raw token absence with Bash-command inspection and byte equality. Their cited real source is recorded narration/doc injection naming skipped scripts; the meaningful no-write outcome remains asserted. Actual recording commands confirm the intended behavior. No regression assertion was removed.
- New recording files are live-capture artifacts, not edits of old evidence. Capture-root/run-id parameters support their replay. The existing positive analysis/review recordings remain intact.
- No new blocking finding, reusable Nit, operator action, code edit, commit or live mutation in this re-check. Merge still owns merge_checks.

### Additional Test-Change trailers

The following 152 trailers extend the earlier base..HEAD listing. F1/F2 citations match the reviewed outcomes and the recorded source behind assertion corrections. New recordings require no old-expectation citation. The final citation-only commit changes no executable evidence.

```text
6ddc055c9 test(prior-disavow-lookup): check.fix citations for recording files and capture driver
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/captures/posttool-toolu_01WE7w1qnebWjt2YHR33ufYk.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/captures/pretool-toolu_01WE7w1qnebWjt2YHR33ufYk.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/captures/subagentstop-a4ab7f5919d99fae2.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/handoff.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/manifest.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/anchors.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/backlinks.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/competitors/fixture-rival-test/anchors.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/competitors/fixture-rival-test/backlinks.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/competitors/fixture-rival-test/manifest.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/competitors/fixture-rival-test/referring-domains.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/input/raw/referring-domains.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/clustered-anchors.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/competitor-benchmark.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/coverage-findings.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/diff.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/link-grades.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/shares.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/source-citation-client.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/source-citation-team.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/source-topicality-findings.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/validation-pass-1-client.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/analysis/validation-pass-1-team.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/classification.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/cluster.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/competitor-benchmark.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/disavow-cumulative.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/disavow-tld-aggressive.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/disavow.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/findings.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/manifest.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/pass-2-note-client.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/pass-2-note-team.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/raw/toxic-links.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/raw/toxic-links-summary.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/report-client.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/report-team.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/unit-outcomes.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/output/unit-outcomes.json.lock prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/return.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/session.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/ask/transcript-child.jsonl prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/meta.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/prior-place/prior.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/prior-place/prior.yaml prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/captures/posttool-toolu_01QHPRzg2VGiBotD1awzpE5R.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/captures/pretool-toolu_01QHPRzg2VGiBotD1awzpE5R.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/captures/subagentstop-a1c305b73ad735238.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/handoff.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/manifest.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/anchors.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/backlinks.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/competitors/fixture-rival-test/anchors.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/competitors/fixture-rival-test/backlinks.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/competitors/fixture-rival-test/manifest.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/competitors/fixture-rival-test/referring-domains.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/input/raw/referring-domains.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/clustered-anchors.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/competitor-benchmark.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/coverage-findings.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/diff.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/link-grades.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/shares.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/source-citation-client.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/source-citation-team.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/source-topicality-findings.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/validation-pass-1-client.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/analysis/validation-pass-1-team.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/classification.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/cluster.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/competitor-benchmark.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/disavow-cumulative.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/disavow-tld-aggressive.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/disavow.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/findings.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/manifest.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/pass-2-note-client.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/pass-2-note-team.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/raw/toxic-links.csv prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/raw/toxic-links-summary.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/report-client.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/report-team.md prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/unit-outcomes.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/output/unit-outcomes.json.lock prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/prior-place/prior.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/prior-place/prior.yaml prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/return.txt prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/session.json prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/reuse/transcript-child.jsonl prior-disavow-lookup check.fix F1: live two-session ask/reuse recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts prior-disavow-lookup check.fix F1/F2: --case/--stage options driving the new recorded cases
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/captures/posttool-toolu_019xCQTWDnSHok97RstDY3yA.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/captures/pretool-toolu_019xCQTWDnSHok97RstDY3yA.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/captures/subagentstop-a8c8a2f60e0093e19.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/handoff.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/clustered-anchors.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/diff.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/link-grades.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/shares.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/source-citation-client.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/source-citation-team.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/source-topicality-findings.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/validation-pass-1-client.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/analysis/validation-pass-1-team.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/classification.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/cluster.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/competitor-benchmark.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/diff.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/disavow-cumulative.txt prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/disavow-tld-aggressive.txt prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/disavow.txt prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/findings.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/link-grades.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/manifest.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/pass-2-note-client.md prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/pass-2-note-team.md prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/anchors.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/backlinks.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/acme-services-test/anchors.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/acme-services-test/backlinks.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/acme-services-test/manifest.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/acme-services-test/referring-domains.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/northside-services-test/anchors.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/northside-services-test/backlinks.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/northside-services-test/manifest.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/competitors/northside-services-test/referring-domains.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/referring-domains.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/toxic-links.csv prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/raw/toxic-links-summary.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/report-client.md prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/report-team.md prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/input/toxic-links-summary.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/meta.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/output/unit-outcomes.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/output/unit-outcomes.json.lock prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/prior-place-input/prior.txt prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/prior-place-input/prior.yaml prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/prior-place/prior.txt prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/prior-place/prior.yaml prior-disavow-lookup check.fix F2: live declined-confirmation review recording
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/session.json prior-disavow-lookup check.fix F2: live declined-confirmation review recording

d3a7f0bfe test(prior-disavow-lookup): recorded declined-upload review stage
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/review-upload-declined/transcript-child.jsonl prior-disavow-lookup F2 recording

300073036 test(prior-disavow-lookup): recorded prior-ask spine case
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-prior-ask/supplied-prior.txt prior-disavow-lookup F1 recording

9d78558f4 test(prior-disavow-lookup): count Bash executions, add reuse prior-place snapshot
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/capture.ts prior-disavow-lookup check.fix: same execution-counting shape so declined-stage narration does not count as invocation

9a270173d test(prior-disavow-lookup): --stage option and declined-upload stage in review capture
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/prior-disavow-lookup/README.md prior-disavow-lookup check.fix: document both stages, their commands and the invocation-count transcript contract

69652460f test(prior-disavow-lookup): invocation assertions in spine capture
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts prior-disavow-lookup check.fix: assert record-prior-list.ts tool_use invocations (ask) / zero invocations (reuse) matching the amended reproduction semantics

51e32f5d4 test(prior-disavow-lookup): --case option for absent-place ask-once recording
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts prior-disavow-lookup check.fix: --case option parameterizes the spine capture; analysis-prior-ask records two serial sessions (absent place + scripted operator answer, then reuse without asking)

6905bc393 test(prior-disavow-lookup): count Bash executions, add byte-equality reuse proof
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts check.fix F1 reproduction correction: children narrate skipped scripts in Write inputs, so the reuse negative counts only Bash tool_use commands; adds reuse/prior-place byte-equality to the post-ask snapshot as the deterministic proof
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts check.fix F2 reproduction correction: same Bash-command-only execution count for record-prior-upload.ts

f0c0e6ce2 test(prior-disavow-lookup): assert invocation absence, not string absence
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts check.fix F2 reproduction correction: the injected review doc names record-prior-upload.ts, so the negative asserts zero tool_use invocations instead of zero string occurrences
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts check.fix F1 reproduction correction: same tool_use-based assertion for record-prior-list.ts in the reuse session

b7b6d49b6 test(prior-disavow-lookup): reproduction tests for absent-place ask-once and declined-upload recordings
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts check.fix F1 reproduction: asserts the analysis-prior-ask recording (ask/reuse sessions, recorded place) and replays the later run against the recorded prior place
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts check.fix F1 reproduction: seed/overlay helpers gain a recording-root and run-id parameter for the second recorded case
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts check.fix F2 reproduction: asserts review-upload-declined recording with unchanged prior-place bytes and no record-prior-upload token

```

## merge — 2026-10-15

Attempt: cb460bf0-def0-4345-9618-0a10b94cafd8 (solo).
Prior reviewed head: 6ddc055c9aacf03bed82923d59cd27dbf4b8587a.
Old base: 0823424ea96e6b55165a76c9be95a7f5020c87f8.
Fetched/rebased target: 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9.
Resolved head: da57111de308280fba2047c1dacc8f467df1abb1.

Resolved imports retaining both main’s promotion/diff helpers and the prior-list helpers. Resolved skill/phase instructions preserving the new fixed-place and confirmation steps together with main’s deterministic diff and promotion script calls. The analysis-happy recording was retained as one coherent leaf capture, never hand-merged, pending integration checks and a fresh recording if required. Capture-driver conflict retains main’s analysis-second support, prior-run promotion and diff/surge output checks plus the leaf’s ask/reuse sessions. No test expectation was edited.

Ran `git range-diff 0823424ea..6ddc055c9 6c9309f0e..da57111de308280fba2047c1dacc8f467df1abb1`; full output: merge-range-diff.txt. Required retired-lesson removal helper returned none.

### First merge verification

`akrogon verify --attempt cb460bf0-def0-4345-9618-0a10b94cafd8`: exit 1 at da57111de308280fba2047c1dacc8f467df1abb1 on target 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9. Run e47b9693-3c4e-4e39-b54e-a5223cb33286; inner verify eb772665-6093-4150-a559-5c193dd8eda8. Configured inner command runs the install lock/setup, `akrogon guard own-modules`, then `bun run framework:verify`; the exact config command is saved below.

Log: implementation/check-verify-1792021674750-375809.log. Fast stage failed, core not run. Two failing selftests: promotion stage / the promote script reproduces the recorded review session's pack byte-for-byte; second-audit recording provenance / the first-audit recording transcript shows the diff script and surge file too. Cause: main's newly integrated diff/promotion workflow and the leaf's coherent older analysis recording require a current integrated capture. No expectation is being changed. The merge skill permits mechanical re-recording, so replay the existing capture-audit.ts (analysis-happy) then capture-review.ts under the standing-design capture grant, using the operator Claude login and disposable replay consumer targets, with each driver's trust-key/evidence-dir cleanup and absence check. No paid Ahrefs pull or production upload.

Mechanical recording refresh: `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-happy`, exit 0, wall_ms=452437, one real dispatch, session b987f298-eb21-43e4-a1be-0f0410756fff. Capture log: merge-capture-analysis.log. Cleanup verified evidence_dir_gone=true and trust_entries_under_root=0. Committed as 2f30479d7, with one Test-Change trailer per changed recording path. No assertion or expectation edit.

Next authorized recording replay: `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`, same operator Claude login and disposable consumer target under the standing-design re-recording grant. Input is the freshly captured integrated analysis; log merge-capture-review.log.

`bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`: exit 0, wall_ms=30030, one real dispatch. Log merge-capture-review.log. Cleanup verified evidence_dir_gone=true and trust_entries_under_root=0. Recording committed at 58c285fc75e1b56faee20bc25a18aabec4b6288f with Test-Change citations. Retesting this committed head under the same merge attempt.

### Merge verification after mechanical re-recording — red

Rebase target/base: 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9.
Rejected tested head: 58c285fc75e1b56faee20bc25a18aabec4b6288f.
Attempt: cb460bf0-def0-4345-9618-0a10b94cafd8.

Command: `akrogon verify --attempt cb460bf0-def0-4345-9618-0a10b94cafd8`, exit 1.
Inner run: cc6d1262-ebb7-45aa-a269-608cceb06d67.
Exact configured merge-check command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '''bun install --frozen-lockfile --backend=copyfile''' && akrogon guard own-modules && sh -c '''bun run framework:verify''''
```

Evidence: implementation/check-verify-1792022561141-715753.log and merge-verify-second.log. The fast stage, including the refreshed spine and promotion replay, passed. The core stage failed in `test:backlink-single-cohort-benchmark`. Exact failing unit command from package.json: `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-single-cohort-benchmark-fixture.py`.

Failing output:

```text
framework:verify:rest-b | test:backlink-single-cohort-benchmark | FAIL kit/fixtures/canonical-pull/manifest.json: single-cohort legacy bytes changed
framework:verify:rest-b | test:backlink-single-cohort-benchmark | Exited with code 1
error: script "framework:verify:core" exited with code 1
error: script "framework:verify" exited with code 1
verify merge 58c285fc75e1b56faee20bc25a18aabec4b6288f: red
```

Cause is in the leaf's diff: canonical-pull/manifest.json gains the two prior-status/source fields. The verifier at scripts/verify-single-cohort-benchmark-fixture.py:14-15,79 compares those manifest bytes to its legacy fixture. This requires judgment/correction of an old test expectation, which the merge seat cannot do. No unchanged-head retry: the leaf changes the exact failing input. No expectation or legacy fixture was edited by B.

Hand to A: repair the single-cohort fixture expectation using the brief's new prior status/source outcome as the source, retain its original regression protection, reproduce the command above red on this rejected head, then replay the rejected merge check per the check.fix rule with rejected/rerun bases, heads, command arguments and results recorded in implementation/report.md. The two re-recording commits remain in the branch, and both capture cleanup checks passed. No push or merged --check was attempted. Worktree is clean.

Move requested: `akrogon phase prior-disavow-lookup check.fix --slot B --attempt cb460bf0-def0-4345-9618-0a10b94cafd8`.

### Handoff result

The check.fix move first required citations for the four retired main capture envelopes, then for the spine import conflict resolution. Added citation-only empty commits 174116da0 and 3545df5d4. They change no tree bytes, tests or expectations. Rejected tested head remains 58c285fc75e1b56faee20bc25a18aabec4b6288f; handed-off branch ends at 3545df5d4. The subsequent exact phase call succeeded: `moved check.fix`. No push occurred.

Exact configured rejected merge-check command, preserving shell quoting:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

## check.review after red merge repair — 2026-10-15

Verdict: ready
Rebased base: 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9
Rejected tested head: 58c285fc75e1b56faee20bc25a18aabec4b6288f
Handed-off head after citation-only commits: 3545df5d4
Reviewed repair head: 5d171dbde47cc43fa182912b6259cc2fbe6054cf

Read current skill/reference, brief, design, plan and implementation report. Scope is the repair after B's rebased merge head, retaining prior reviews and B's integration/capture evidence. A did not refresh the branch; merge base is still 6c9309f0e, so no new range-diff is required.

### Repair assessment

Only kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json changes, adding disavow_summary.prior_status=absent and prior_source=none recorded. This is the same two-field builder output already required by this leaf's status/source contract and already carried by canonical-pull/manifest.json. The Test-Change trailer cites the observed merge failure and legitimate builder output. No comparator, assertion, runner, benchmark result or prior regression guard changed. Verified the canonical and golden manifests are byte-identical. The original manifest-byte and generated-benchmark checks remain in verify-single-cohort-benchmark-fixture.py. No documented product behavior changed in this repair; no AREA.md or lesson file changed.

The failed single-cohort check is resolved. F1/F2/F3 remain resolved as previously recorded, and B's real integrated analysis/promotion recordings remain intact. No new finding or reusable Nit.

### Current verification evidence

The implementation report records the rejected command and failure at base 6c9309f0e/head 58c285fc7, and rerun at base 6c9309f0e/head 5d171dbde with exit 0. The original merge log records the reproducing unit and its arguments: `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-single-cohort-benchmark-fixture.py`, red on the rejected tree with `FAIL kit/fixtures/canonical-pull/manifest.json: single-cohort legacy bytes changed`. The two subsequent handoff commits changed no tree bytes.

Read A's actual rerun shell script: install under the akrogon lock, `akrogon guard own-modules`, then `bun run framework:verify`, joined with &&. It preserves the rejected command's pipeline, arguments and scope. Read the resulting log: `framework:verify:fast` exit_code=0, `framework:verify:core` exit_code=0, and the single-cohort unit says `single-cohort legacy byte fixture verification passed`. No filtering or disabling was introduced.

Preserved the report's temporary rerun evidence under this leaf for the next merge: implementation/merge-verify-rerun-command.sh and implementation/merge-verify-rerun-5d171dbde.log. These are copies of the inspected /tmp evidence, not new executions. The reported current `akrogon verify` cheap run at 5d171dbde is in implementation/check-cheap-1792022697722-1054137.log, whose recorded base/head match this review. No fixture or helper changed after those runs.

B also checked canonical/golden byte equality (true), `git diff --check 3545df5d4..HEAD` (exit 0) and the clean worktree. No tests were rerun without cause, and no source, test or commit was changed by B in this re-check. No operator action is open.

### New Test-Change trailer

Accepted against the real rejected check and brief-required builder metadata. Earlier trailers remain listed in the preceding review/merge entries.

```text
5d171dbde47cc43fa182912b6259cc2fbe6054cf test(prior-disavow-lookup): regolden single-cohort manifest for prior status/source fields
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json merge re-check red: the golden is a byte-copy of canonical-pull/manifest.json, which legitimately gained disavow_summary prior_status/prior_source under this leaf's builder output

```

## merge retry — 2026-10-15

Attempt: 762ffbe7-5ead-47b6-894a-ca30c05e5732.
Supplied top and tested HEAD: 5d171dbde47cc43fa182912b6259cc2fbe6054cf.
Base: 6c9309f0e1427d52a163ff5e5eb2aaf841ac05b9.

Read the current merge skill, brief, design, plan, implementation report and reviews. The worktree is clean and matches the supplied top. No fetch, rebase, edit or commit in this attempt. Gathered the epic's leaf briefs for any completion event.

`akrogon verify --attempt 762ffbe7-5ead-47b6-894a-ca30c05e5732`: exit 0, merge green. Outer run 89693cb1-224e-4e54-b9c0-1cb9d99234ca; verify run ba7dd7a7-150f-401c-b2ff-3c9bed858027. Setup exit 0. Full merge-check log: implementation/check-verify-1792023778622-1863963.log; orchestration output: merge-verify-final.log. No advisory commands or failures. Receipt covers the current committed head and configured checks/merge_checks. No new live fixtures or external mutations were performed.
