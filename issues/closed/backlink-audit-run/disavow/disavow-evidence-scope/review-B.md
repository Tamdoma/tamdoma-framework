# Review B — disavow-evidence-scope

Date: 2026-10-14
Slot: B, initial check.review
Base: f3076a06b80f15b1b35376561d96da014ff8aa47
Reviewed head: 8bde0cc2334960484b888a9fca3e817ec5d5d6dc
Verdict: fix

## Scope and grounding

Read the authoritative brief, design, plan, implementation report, config and ponytail rules before reviewing the full diff. Debate is disabled, so positions-B.md and rebuttal-B.md do not exist. No peer review was read. Code worktree was clean and no code was edited or committed.

Followed the changed behavior through the live disavow subroutines, whole-skill-analysis dispatch, report subroutines, rules-adopted.yaml/.md, toxicity kits, PatentFinding contract, patent-source-topicality producer and pull-rebuild writer. Read docs/reference-index.md. No AREA.md changed, so no changed-area path listing applies. Prior discovery and prior-pack comparison remain excluded.

## Verification evidence

- Existing required-check evidence: implementation/check-cheap-1792000163309-3559240.log is the green identical cheap retry of check-cheap-1791999996068-3306778.log. The earlier browser-owner timeout is inconsistent, with both logs retained. No leaf diff touches browser-owner. No product/test change followed the recorded implementation verification, only Test-Change trailer commits, so a whole-run rerun was unnecessary.
- Existing full framework run: implementation/check-verify-1791999404215-1277420.log. This is additional whole-run evidence, not a substitute for the configured cheap check.
- Current-head targeted runs: implementation/review-B-check-1.log (bun run test:backlink-disavow-build, 9 pass), review-B-check-2.log (bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts, 12 pass), review-B-check-3.log (bun run test:backlink-disavow-tail-build, pass), review-B-check-4.log (bun run test:backlink-toxicity-spam-kits, pass). Every command exited 0. These reruns address the report's stale short head and confirm the exact current tests.
- Before dependency-using probes, ran the configured setup under the git akrogon-install.lock: bun install --frozen-lockfile --backend=copyfile, exit 0, no dependency changes.
- Product probes: implementation/review-B-probes.json records head, results and cleanup method. Probes import the existing fixture verifier's materialize() to produce external CSV run folders, then invoke the production build-disavow CLI. F2 additionally invokes the real rebuild-analysis-inputs CLI and places its actual BacklinkRow in the documented PatentFinding shape. All temporary run folders are removed by TemporaryDirectory on success or failure. No live service mutation or credential was needed.
- Spine recording meta.json records the real Claude Code capture at product commit 3bc8d8fe2, command, identity tier, date and session ID. Current replay runs the real builder after overlay and binds its toxicity summary to findings.json. Both recorded reports contain Upload advice: recommended. The empty-tail recording limitation is explicitly disclosed in the plan.

## Fixes

### F1 — Exact host is lost through the upstream normalized domain field

Location: scripts/build-disavow.ts hostOf(), lines 290–297; scripts/lib/pull-rebuild.ts hostFromUrl()/buildBacklinkRows(), lines 449–462 (paths under .claude/skills/test-audit-backlink-portfolio).

Realistic source: user CSV or Ahrefs source URLs with www hosts flow through rebuild(); its hostFromUrl strips www, and an explicitly supplied Referring Domain may also differ from URL hostname. The new builder prefers url_from_domain instead of the source URL hostname.

Trace: a source https://www.spam-vendor.test/post with a Tier 3 anchor and a high target grade for that same URL yields flagged_hosts [spam-vendor.test], and splits the two detectors into separate single-detector hosts. No line renders.

Consequence today: the exact source host is wrong in the toxicity summary and valid same-host corroboration is lost. Trusting a root-domain CSV field also permits unwanted parent scope.

Hits: criteria 4 and 8, plan D3's URL hostname definition and no www normalization. Resolve the builder's host from url_from consistently without changing the shared writer's unrelated host conventions. Add a boundary regression for www and an explicitly broader url_from_domain.

### F2 — The builder discards every contract-shaped topicality finding

Location: scripts/build-disavow.ts buildObservations(), lines 428–435.

Realistic source: analysis/patent-source-topicality emits PatentFinding[] with detector_id patent-source-topicality and hosts in evidence.backlink_rows/referring_domain_rows. The new tail subroutine and whole-skill dispatch persist these findings verbatim. The builder instead requires detector_id 08 and a nonexistent top-level host.

Trace: a real rebuilt off-topic.test BacklinkRow with Tier 1 furnace repair, placed inside the documented target PatentFinding, is ignored. The builder exits 0, retains only detector 16 and writes no upload line. The newly committed canonical analysis/source-topicality-findings.json uses {detector_id: 08, host: ...}, which is not the producer contract and masks this mismatch.

Consequence today: detector 08 can never corroborate actual upstream findings, breaking existing inclusion rules and sponsored/UGC corroboration.

Hits: plan D1/D11, rules-adopted.yaml topicality-corroborated, rules-adopted.md and the design's shared writer/reader contract. Consume the documented finding shape and derive exact hosts from its evidence. Replace invalid fixture shapes with producer-shaped evidence rather than changing the producer contract.

### F3 — A prior parent-domain entry bypasses protected subdomains

Location: scripts/build-disavow.ts prior validation, lines 655–659, using hostIsProtected().

Realistic source: an operator supplies a previously uploaded domain:partner.test while setup protects good.partner.test as a legitimate partner host. A domain entry covers its subdomains, but the check only asks whether the prior host itself is inside the protected scope.

Trace: protected_domains [{host: good.partner.test, scope: host, reason: partner placement}] plus prior domain:partner.test exits 0 and carries domain:partner.test into the cumulative upload file.

Consequence today: uploading the replacement file can disavow the protected partner despite the promised conflict halt.

Hits: criterion 5 and plan D7. Check overlap between the prior entry's coverage and protected scope, distinguishing a bare URL's single-host coverage from domain coverage. Halt protected-prior-conflict on parent-domain overlap.

### F4 — URL-only candidate rendering invents an unadopted rule and invalid syntax

Location: scripts/build-disavow.ts entryFor(), lines 440–447.

Realistic source: a backlink's URL anchor contains direct spam-signal text and has a high target Ahrefs grade. This is valid incoming CSV content and activates the existing two-family inclusion rules, independently of the mass-anchor rule.

Trace: anchor https://casino-backlinks-telegram.test/ on spam-vendor.test produces url:https://spam-vendor.test/post in both upload files.

Consequence today: the file contains invalid GSC URL syntax and narrows a domain candidate to one arbitrarily selected page. conditional_rules.per_url_on_isolated_page is explicitly unadopted, while both contributing inclusion rules specify domain entries.

Hits: adopted rule ownership in the brief/plan D1 and gsc-line-forms. Google documents bare URLs, not a url: prefix: https://support.google.com/webmasters/answer/2648487?hl=en (checked 2026-10-14). Remove the unadopted anchor-based URL selection and render these candidates as exact-host domain entries.

### F5 — Bare-domain URL anchors incorrectly fire the mass-spam rule

Location: scripts/build-disavow.ts URL_ONLY and tierize() exclusion, lines 236 and 312.

Named acceptance scenario: criterion 2 excludes URL-only anchors. Plan D2 explicitly includes bare-domain anchors matching ^[a-z0-9.-]+\.[a-z]{2,}/?$.

Trace: a valid 208-character bare domain built from four 50-character a labels plus .test, repeated on ten source hosts with high grades, produces ten Tier 3 mass-spam domain entries. It should produce none because the only toxic trigger here is the excluded anchor rule.

Consequence today: URL-only content is classified and rendered under the exact negative scenario that must be withheld.

Hits: criterion 2 and plan D2. Apply the planned bare-domain exclusion and prove this criterion through the builder boundary. This blocks by the named outcome, not by a claim of a production incident.

### F6 — Cumulative dedup compares raw text instead of normalized entry identity

Location: scripts/build-disavow.ts mergedEntries, lines 687–689.

Realistic source: a valid prior submitted domain line uses uppercase hostname spelling while today's candidate resolves to lowercase. Prior domain lines are accepted case-insensitively by extractHost, so this is permitted input.

Trace: prior domain:SPAM-VENDOR.TEST plus the matching new candidate yields both domain:spam-vendor.test and domain:SPAM-VENDOR.TEST in cumulative_lines.

Consequence today: one host is counted and emitted twice instead of preserving the first-seen prior representation, inflating cumulative_count and consuming the line budget.

Hits: plan D7 and rules-adopted.md gsc-property-replacement, which require normalized-key dedup with first-seen representation preserved. Dedup by entry type and normalized host/URL identity while retaining prior spelling.

### F7 — New cheap builder checks are reachable only in the merge lane

Location: package.json framework:verify:cheap and framework:verify:rest-b.

Realistic source: the configured checks command runs framework:verify:cheap during implementation/review. The new test:backlink-disavow-build and rewritten test:backlink-disavow-tail-build execute only under framework:verify:rest-b, reached by merge_checks. The cheap toxicity verifier exercises a canonical fixture but does not run these predicate/protection/marks cases.

Consequence today: required pre-merge checks omit the leaf's inexpensive boundary proofs. A direct command can show the outcomes, but does not route the checks through the configured checks lane.

Hits: check-issue's explicit changed-script/cheap-check routing rule. package.json is already owned by this leaf, so route these seconds-long proof commands through framework:verify:cheap. This is a repairable Fix, not an operator configuration action.

### F8 — TLD share drops benign hosts from its denominator

Location: scripts/build-disavow.ts allObservedHosts and TLD share calculation, lines 613–630; kit/disavow-rules/rules-adopted.md tld-collapse-reviewer-only.

Realistic source: a full backlink CSV contains both clean editorial hosts and corroborated toxic hosts under the same TLD. The adopted rule requires 95 percent toxic share against the full backlink export, but the builder filters to non-Tier-0 in-window hosts before calculating share.

Trace: a real rebuilt CSV with five corroborated spam hosts and 95 benign hosts under .shop reports share 1 and writes '# tld: shop - 5 corroborated candidates, toxic share 1.00'. Full-export share is 0.05, below the adopted threshold.

Consequence today: the reviewer companion file falsely labels a mostly benign TLD as meeting the aggressive review threshold. Comment-only output does not make the reported percentage correct. The implementation report discloses this denominator change, but no plan decision authorizes replacing the adopted full-export denominator.

Hits: the brief's kit-only rule ownership, plan D1/D3 and the live adopted TLD rule. Compute share over full-export exact source hosts and add a mixed benign/toxic boundary regression.

## Test and report assessment

The current tests cover the planned main cases and remain green, but none catches F1–F6 or F8. Each product Fix needs the smallest production-CLI regression and fail-before/pass-after evidence. F5 is the omitted URL-only acceptance scenario. F2's existing synthetic topicality input must be corrected to the real writer contract. F7 is wiring, with command reachability as its before/after evidence.

Report short head 8fda62283 predates the trailer-only commits, not product changes. No planned test was removed, skipped or filtered by a change since planning. The current-head targeted reruns above close timing uncertainty for changed tests and helpers. No lesson removal is in this diff.

## Operator actions

None.

## Nits

None retained. Do not create adjacent cleanup or new issues for this review.

## Test-Change trailer audit

Read the path rule in /home/ivan/Work/infra/akrogon/src/test-files.ts. The trailers below are listed verbatim from base..HEAD. Their cited plan D12/D13 sources authorize the new stage assertions, recorded capture replacements, canonical fixture inputs/outputs and fixture schema migration. The protected_domains seed exclusion follows the builder-owned field criterion. The mirror-only doc-check skip is supported by fixture-runner-aggregation's partial tree contract. The TLD fixture mutation needle follows the changed YAML block and comment-only TLD exclusion. These citations do not waive F2's incorrect topicality fixture shape or F8's denominator change.

```text
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01UUUjusAa3BtBHoAU4tMz4f.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01UUUjusAa3BtBHoAU4tMz4f.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-aa55c23925ea4ed16.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-topicality-findings.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/analysis/link-grades.json canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/analysis/source-topicality-findings.json canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow-cumulative.txt canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow-tld-aggressive.txt canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow.txt canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/README.md doc line naming the builder-owned replayed set (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01GCbDiD2jURoeRuHyivpAvh.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01GCbDiD2jURoeRuHyivpAvh.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-aea47b9bfdc99e08b.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/manifest.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/diff.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-cumulative.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-tld-aggressive.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/manifest.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links-summary.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/INDEX.md canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/expected-normalised.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/backlinks.csv canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/referring-domains.csv canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/toxic-links-summary.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/toxic-links.csv canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/toxicity-tiering-fixtures.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts (brief builder stage change: manifest seed equality now excludes builder-written protected_domains; expectation unchanged otherwise)
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py (real output: mirrored fixture trees have no subroutine docs, doc check now scoped to complete trees)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/02-tld-aggressive/fixture.json (real input: rules-adopted.yaml TLD block text changed; mutation needle and exclude scope updated to match)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json (real output: builder writes toxicity_summary/disavow_summary/protected_domains into the manifest)
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts plan D12: added disavow builder stage assertions (deterministic-owned outputs, flagged_hosts binding, Upload advice token, malformed-input break) for brief criteria 8/9/11
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts plan D12: deterministic-owned set gained the builder's five outputs plus time-varying compare helpers
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts plan D12: required-token list names build-disavow.ts and the seed justification carries evidence manual-action for the upload-advice path
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json plan D13: seeded toxicity_window_days and disavow_justification so the builder verifies against this fixture
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/01-per-domain/fixture.json plan D13: rewritten to run/expected schema for the real builder
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/02-tld-aggressive/fixture.json plan D13: TLD lines are comment-only per locked Q6 6a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/03-cumulative-dedup/fixture.json plan D13: prior source is an explicit --prior-file per locked Q3 3a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/04-prior-override/fixture.json plan D13: prior validation + protected-host conflict halt
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/05-failure-modes/fixture.json plan D13: halt set updated (folder-discovery halts removed, marks malformed added)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/06-banner-limits/fixture.json plan D13: banner asserted per file; surge-only justification is non-justified per locked Q5 5a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/07-empty-tail/fixture.json plan D13: empty tail asserts flagged_hosts empty
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/08-marks-and-protected/fixture.json plan D13: new case for legit-marks comments and protected exclusions per locked Q3 3b/Q2 2a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/INDEX.md plan D13: case table updated, prior-discovery deferred to sibling leaf
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts plan D13: new builder boundary tests for criteria 1-10
```

## Phase result

`akrogon phase disavow-evidence-scope check.repair --slot B --verdict fix` exited 0 and returned `recorded`. B's verdict is saved. The command is waiting for the other initial review and has not confirmed movement to check.repair.

## 2026-10-14 — check.repair, slot B

Start head: 8bde0cc2334960484b888a9fca3e817ec5d5d6dc
Repaired head: 589f8960ee0785823a7d9081b6b491bddbe4cb1c

Read both initial reviews: review-B.md and implementation/review-A.md (A wrote its artifact under implementation/). No operator actions are open. This is the first repair round, so no repeated-finding audit applies. No locked design or plan decision was changed.

### Repairs

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| B F1 | 639ca8d9f | cf1598d4e | Exact URL hostname owns every builder host, preserving www/subdomains despite broader export domain fields. |
| B F3 | 6770a232c | 33393399a | Prior domain coverage overlapping a protected descendant halts; a bare URL on the parent does not cover descendants. |
| B F4 / A F1 | 7aeb0b6ee | fbd42f0fd | Removed unadopted URL-anchor entry selection. Existing inclusion rules always render exact-host domain entries. No old URL expectation needed correction. |
| B F5 | f0f96c6af | 427770b8e | The planned bare-domain form joins the URL-only exclusion. |
| B F6 | 712e26aa6 | 1c57b349c | Normalized domain/URL keys deduplicate cumulative entries while preserving first prior spelling. |
| B F7 | command wiring evidence | ad2271bfb | Moved test:backlink-disavow-build and test:backlink-disavow-tail-build into framework:verify:cheap. Removed duplicate rest-b routing. Full framework verification reaches them through its cheap stage. |
| B F8 | 8e67aab23 | 6ca0f21b0 | TLD denominator uses exact hosts from all pull.links, retaining clean and off-window hosts. |
| A F2 | tracked artifact evidence | 589f8960e | Removed generated Python bytecode. The existing import caller already has sys.dont_write_bytecode=True, and subsequent verifier runs did not recreate the tracked artifact. |

Each behavior regression was committed red before its independent product fix. All changed existing test-file commits have final-block Test-Change trailers citing the reviewed source. The only new tests are the six reproduction cases, using the existing real-CLI run helper.

### Handed to A

- B F2: consume real PatentFinding topicality evidence and correct the committed canonical source-topicality fixture from {detector_id: 08, host: ...} to the producer contract. Exception: correction of an existing test/fixture expectation. The whole finding is handed to A so its reader and fixture correction land together. B left the product reader and fixture unchanged for this finding.

The check-issue skill explicitly excludes “any correction of a test expectation” from B's repair ownership. Source: /home/ivan/.codex/skills/check-issue/SKILL.md, check.repair. There is no live action or operator permission needed for this handoff.

### Planned proof reruns on the repaired head

The builder changed, so all builder-dependent planned proofs were rerun. Original planned tests were written before this repair and remain unchanged in their expectations.

- implementation/repair-proof-1.log: bun run test:backlink-disavow-build — 15 pass, 0 fail, including the original nine planned cases plus six regressions.
- implementation/repair-proof-2.log: bun run test:backlink-disavow-tail-build — pass.
- implementation/repair-proof-3.log: bun run test:backlink-toxicity-spam-kits — pass.
- implementation/repair-proof-4.log: bun run test:backlink-canonical-pull-fixture — pass.
- implementation/repair-proof-5.log: bun run test:backlink-single-cohort-benchmark — pass.
- implementation/repair-proof-6.log: bun run test:backlink-pull-rebuild — 16 pass.
- implementation/repair-proof-7.log: bun run hooks:typecheck — pass.
- implementation/repair-proof-8.log: bun run skills:typecheck — pass.
- implementation/repair-proof-9.log: bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts — 12 pass. Fresh builder outputs still bind to the existing recorded outputs and findings summary, and report advice remains recorded.
- implementation/repair-proof-10.log: bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/fixture-runner-aggregation.test.ts — 6 pass.

Each log records the full command, final repaired head, process exit code and output. Every exit code is 0. No akrogon verify or merge_checks command ran in check.repair. No agent instructions or output shape changed in these repairs, so the existing live capture is replayed without a new live session. No retained B Nit or lesson removal needs a learning artifact.

### Before/after evidence

#### B F1

red:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F1:
Exit: 1
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
194 |     const rows: string[] = read(run.runRoot, "raw/backlinks.csv").trimEnd().split("\n");
195 |     writeFileSync(join(run.runRoot, "raw/backlinks.csv"),
196 |       `${rows.map((row, index) => `${row},${index === 0 ? "url_from_domain" : index === 1 ? "spam-vendor.test" : "pages.dev"}`).join("\n")}\n`);
197 |     const result: Spawned = runBuilder(run.manifestPath);
198 |     expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
199 |     expect(uploadLines(read(run.runRoot, "disavow.txt")).sort()).toEqual(hosts.map((host) => `domain:${host}`).sort());
                                                                       ^
error: expect(received).toEqual(expected)

- [
-   "domain:bad.pages.dev",
-   "domain:www.spam-vendor.test",
- ]
+ []

- Expected  - 4
+ Received  + 1

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/disavow-evidence-scope/.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:199:66)
(fail) F1: source URLs retain www and subdomains despite broader declared domains [16.91ms]

 0 pass
 9 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [25.00ms]
```

green:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F1:
Exit: 0
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
(pass) F1: source URLs retain www and subdomains despite broader declared domains [18.86ms]

 1 pass
 9 filtered out
 0 fail
 3 expect() calls
Ran 1 test across 1 file. [27.00ms]
```

#### B F3

red:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F3:
Exit: 1
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
467 |     protectedDomains: [{ host: "good.partner.test", scope: "host", reason: "partner placement" }],
468 |     prior: ["domain:partner.test"],
469 |   });
470 |   try {
471 |     const result: Spawned = runBuilder(run.manifestPath, ["--prior-file", run.priorPath]);
472 |     expect(result.status).not.toBe(0);
                                    ^
error: expect(received).not.toBe(expected)

Expected: not 0

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/disavow-evidence-scope/.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:472:31)
(fail) F3: prior domain coverage cannot include a protected subdomain [15.51ms]

 0 pass
 10 filtered out
 1 fail
 1 expect() calls
Ran 1 test across 1 file. [25.00ms]
```

green:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F3:
Exit: 0
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
(pass) F3: prior domain coverage cannot include a protected subdomain [30.27ms]

 1 pass
 10 filtered out
 0 fail
 3 expect() calls
Ran 1 test across 1 file. [38.00ms]
```

#### B F4

red:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F4:
Exit: 1
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
485 |     { grades: { "spam-vendor.test": "high" } },
486 |   );
487 |   try {
488 |     const result: Spawned = runBuilder(run.manifestPath);
489 |     expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
490 |     expect(uploadLines(read(run.runRoot, "disavow.txt"))).toEqual(["domain:spam-vendor.test"]);
                                                                ^
error: expect(received).toEqual(expected)

  [
-   "domain:spam-vendor.test",
+   "url:https://spam-vendor.test/post",
  ]

- Expected  - 1
+ Received  + 1

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/disavow-evidence-scope/.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:490:59)
(fail) F4: URL anchors do not switch corroborated domain candidates to URL entries [17.02ms]

 0 pass
 11 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [24.00ms]
```

green:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F4:
Exit: 0
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
(pass) F4: URL anchors do not switch corroborated domain candidates to URL entries [15.30ms]

 1 pass
 11 filtered out
 0 fail
 3 expect() calls
Ran 1 test across 1 file. [22.00ms]
```

#### B F5

red:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F5:
Exit: 1
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
502 |     { grades: Object.fromEntries(hosts.map((host) => [host, "high"])) },
503 |   );
504 |   try {
505 |     const result: Spawned = runBuilder(run.manifestPath);
506 |     expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
507 |     expect(uploadLines(read(run.runRoot, "disavow.txt"))).toEqual([]);
                                                                ^
error: expect(received).toEqual(expected)

- []
+ [
+   "domain:spam-shop-0.shop",
+   "domain:spam-shop-1.shop",
+   "domain:spam-shop-2.shop",
+   "domain:spam-shop-3.shop",
+   "domain:spam-shop-4.shop",
+   "domain:spam-shop-5.shop",
+   "domain:spam-shop-6.shop",
+   "domain:spam-shop-7.shop",
+   "domain:spam-shop-8.shop",
+   "domain:spam-shop-9.shop",
+ ]

- Expected  - 1
+ Received  + 12

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/disavow-evidence-scope/.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:507:59)
(fail) F5: bare-domain URL-only anchors cannot trigger mass-spam escalation [16.58ms]

 0 pass
 12 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [25.00ms]
```

green:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F5:
Exit: 0
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
(pass) F5: bare-domain URL-only anchors cannot trigger mass-spam escalation [18.49ms]

 1 pass
 12 filtered out
 0 fail
 2 expect() calls
Ran 1 test across 1 file. [26.00ms]
```

#### B F6

red:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F6:
Exit: 1
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
519 |     },
520 |   );
521 |   try {
522 |     const result: Spawned = runBuilder(run.manifestPath, ["--prior-file", run.priorPath]);
523 |     expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
524 |     expect(uploadLines(read(run.runRoot, "disavow-cumulative.txt")).sort()).toEqual(
                                                                                  ^
error: expect(received).toEqual(expected)

  [
    "domain:SPAM-VENDOR.TEST",
+   "domain:spam-vendor.test",
    "https://OLD-SPAM.test/post",
+   "https://old-spam.test/post",
  ]

- Expected  - 0
+ Received  + 2

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/disavow-evidence-scope/.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:524:77)
(fail) F6: cumulative entries preserve the first prior spelling per normalized identity [17.54ms]

 0 pass
 13 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [26.00ms]
```

green:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F6:
Exit: 0
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
(pass) F6: cumulative entries preserve the first prior spelling per normalized identity [16.26ms]

 1 pass
 13 filtered out
 0 fail
 3 expect() calls
Ran 1 test across 1 file. [23.00ms]
```

#### B F8

red:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F8:
Exit: 1
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
541 |   );
542 |   try {
543 |     const result: Spawned = runBuilder(run.manifestPath);
544 |     expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
545 |     const manifest: Record<string, unknown> = readJson(run.runRoot, "manifest.json");
546 |     expect((manifest.disavow_summary as { tld_review: object[] }).tld_review).toEqual([]);
                                                                                    ^
error: expect(received).toEqual(expected)

- []
+ [
+   {
+     "hosts": [
+       "spam-0.shop",
+       "spam-1.shop",
+       "spam-2.shop",
+       "spam-3.shop",
+       "spam-4.shop",
+     ],
+     "share": 1,
+     "tld": "shop",
+     "toxic_count": 5,
+   },
+ ]

- Expected  - 1
+ Received  + 14

      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/disavow-evidence-scope/.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:546:79)
(fail) F8: benign full-export hosts count in the TLD share denominator [18.88ms]

 0 pass
 14 filtered out
 1 fail
 2 expect() calls
Ran 1 test across 1 file. [26.00ms]
```

green:

```text
Command: bun test ./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts --test-name-pattern F8:
Exit: 0
bun test v1.4.3 (c6da4a4d3)

.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts:
(pass) F8: benign full-export hosts count in the TLD share denominator [18.79ms]

 1 pass
 14 filtered out
 0 fail
 3 expect() calls
Ran 1 test across 1 file. [26.00ms]
```

#### B F7

```text
Before framework:verify:cheap:
bun run --sequential --no-exit-on-error bun:verify-pin hooks:parity contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint test:schema-version-bumps test:browser-owner validators:verify-secret-env validators:verify-secret-env-index test:sb-offer-forms test:backlink-canonical-pull-fixture test:backlink-toxicity-spam-kits
After framework:verify:cheap:
bun run --sequential --no-exit-on-error bun:verify-pin hooks:parity contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint test:schema-version-bumps test:browser-owner validators:verify-secret-env validators:verify-secret-env-index test:sb-offer-forms test:backlink-canonical-pull-fixture test:backlink-toxicity-spam-kits test:backlink-disavow-build test:backlink-disavow-tail-build
After framework:verify:rest-b:
bun run --sequential --no-exit-on-error test:sb-offer-forms test:sb-offer-privacy test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-mpa-meta test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:hero-check test:action-check test:e2e:hero-small-h1 test:e2e:action-activation test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:cf-pages-deploy test:cf-workers-setup test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-offer-reporting test:sb-cf-domain-meta test:sb-lens-meta test:backlink-canonical-pull-fixture test:backlink-diff-fixture test:backlink-coverage test:backlink-single-cohort-benchmark test:backlink-toxicity-spam-kits test:backlink-validation-fixtures test:backlink-promotion-smoke test:backlink-analysis-completion test:backlink-pull-rebuild test:meta-content-coverage test:ecommerce-coverage test:stem-sampling test:offer-import-gate test:analytics-selftest-aggregation test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:offer-tracking test:verify-spec-contracts test:invariant-adherence test:csp-spine test:technical-page-inventory
```

#### A F2

Before tracked listing:

```text
100644 blob 96593e5b66ce478de663fa72165b4264b11c0fcd	.claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc
```

After `git ls-files -- .claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc`: empty. The file is absent on disk after all planned-proof runs: True.

### Repair phase result

The first phase request required a frozen-file citation for package.json. Empty commit f627d64ae adds the review-B F7 citation and changes no code or tests, so the proof logs at 589f8960e remain current. Final `akrogon phase disavow-evidence-scope check.fix --slot B` exited 0 and returned `moved check.fix`. B F2 is the sole handoff. Worktree is clean.

## 2026-10-14 — B re-check after check.fix

Prior reviewed base: f3076a06b80f15b1b35376561d96da014ff8aa47
Prior reviewed head: 8bde0cc2334960484b888a9fca3e817ec5d5d6dc
B repair handoff before refresh: f627d64ae
Handed-off refreshed base: 3008d9008bf73b20cba2d208b96dd3b945db2534
Reviewed refreshed head: b82f2ba3af3b8e145db8bd35dc6c1b68db0fb13d
Verdict: ready

### Refresh and review scope

Computed `git range-diff f3076a06b80f15b1b35376561d96da014ff8aa47..8bde0cc2334960484b888a9fca3e817ec5d5d6dc 3008d9008bf73b20cba2d208b96dd3b945db2534..b82f2ba3af3b8e145db8bd35dc6c1b68db0fb13d` directly. The compact mapping is saved in implementation/recheck-B-range-diff.txt. Reviewed its added/changed leaf commits and conflict resolutions. Main's new commits are outside this re-check.

The first three carried leaf commits changed during refresh: the spine coverage invocation now honors upstream's manifest-based technical-pack reader, package.json preserves upstream lane lists while retaining this leaf's cheap proof routing, and whole-skill-analysis preserves upstream's technical-pack handoff alongside the builder order. A removed a duplicated dispatch block in 889a1176f. The final sequence runs the builder once, before diff and findings consolidation, and retains upstream coverage semantics. No planned test is filtered, disabled or dropped.

B's previous F7 code was folded into the rebased package.json resolution instead of retained as a separate repair commit. Its final behavior is correct: both new builder boundary proofs are in framework:verify:cheap and absent from rest-b's duplicate list. Other B repairs remain present after refresh.

No AREA.md or LESSONS.md changed in this repair. No new documented behavior is introduced beyond the reviewed fixes. Followed the topicality reader back to libraries/patent-finding-contract.md and the source-topicality subroutine contract already read during initial review. No new defect introduced by the repair was found.

### Findings closed

- F1/F3/F4/F5/F6/F7/F8 and A's generated-bytecode finding remain fixed. All six B reproduction tests remain green, the domain-entry rule still owns new candidate rendering, and no tracked Python bytecode was reintroduced.
- F2 is now resolved in 8dbfdb70a. The reader accepts target-scope detector_id patent-source-topicality and gathers exact source hosts from backlink URL evidence and referring-domain evidence. The canonical source-topicality input now uses the shared PatentFinding contract instead of the invalid numeric detector/top-level-host shape. Its corrected evidence keeps the same host and the canonical builder proof passes.
- The F2 regression in 3c89c5d06 covers both backlink-row and referring-domain-row evidence, and checks the rendered host identity plus detector/rule provenance. It does not change an existing assertion or mock the builder.

### Verification

The report names proof reruns after the latest product/test change and live capture. The current required cheap check is green in implementation/check-cheap-1792003557805-1833357.log, including all sixteen builder cases and the rewritten disavow fixture verifier. No required-check rerun was necessary after the final citation-only commit.

B closed the report's missing saved red-output detail by executing the current F2 regression against the pre-fix builder from 3c89c5d06 in a temporary copied skill tree, using the real CLI and installed project dependencies. It failed with expected domain:mismatched.blog/domain:off-topic.test versus actual []. The temporary tree was removed after the run. Output: implementation/recheck-B-F2-red.log.

Current-head runs saved by B:

| Command | Evidence | Result |
|---|---|---|
| bun run test:backlink-disavow-build | implementation/recheck-B-builder.log | 16 pass, 0 fail, including F2 |
| bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts | implementation/recheck-B-spine.log | 12 pass, 0 fail |
| bun run test:backlink-toxicity-spam-kits | implementation/recheck-B-kits.log | pass, canonical corrected input reproduces |

Every current-head command exited 0. The new spine capture's meta.json records live Claude Code revision 8dbfdb70af643eca860624f59aae42f5ce35ec5c, session c34be2c6-2906-4457-a39a-598a447d526f, capture command, pinned parent/child tier, date and wall time. The current replay proves the real builder runs on those agent outputs and binds to findings.json. No capture/test change followed that green replay except citations. This check.fix pass did not follow a rejected merge, so rejected-merge replay evidence is not applicable.

No operator actions, new blocking findings, or retained reusable B Nits remain. No code was edited or committed during this re-check.

### Refreshed Test-Change trailer audit

Listed below from the refreshed target..HEAD range. Prior planned and B regression citations remain grounded in their previously reviewed sources. F2's new regression is grounded in the live PatentFinding producer contract. Its canonical fixture correction cites review-B F2, preserving the earlier intended topicality outcome. Capture replacements/deletions cite the live re-capture after upstream coverage semantics changed. Their recorded provenance and green replay support those replacements. The final renamed-out capture citation accounts for that path without changing data. No unjustified assertion deletion or expectation change was found.

```text
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_012D7iauuC3ZMUozLwVjFHfL.json (renamed by live re-capture after refresh onto 3008d9008; new file cited in 3a30dcc3f)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_012D7iauuC3ZMUozLwVjFHfL.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01H8JeWsgRr3aY4YZKAyQUW5.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01UUUjusAa3BtBHoAU4tMz4f.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01H8JeWsgRr3aY4YZKAyQUW5.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01UUUjusAa3BtBHoAU4tMz4f.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-a683b1fe3c1d03c56.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-aa55c23925ea4ed16.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-ac407c24519d66435.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/diff.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl (live re-capture after refresh onto 3008d9008; service-page-coverage reason strings changed upstream)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/analysis/source-topicality-findings.json (real output: corrected to the producer PatentFinding contract per review-B F2)
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts (new repro case for review-B F2: real PatentFinding shape from analysis/patent-source-topicality is ignored because the reader requires detector_id 08 and a top-level host)
Test-Change: package.json review-B F7: configured checks run framework:verify:cheap, so the leaf boundary proofs move there from the merge-only rest-b lane
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts review-B F8: full backlink exports include clean and off-window hosts, which the adopted TLD denominator must retain
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts review-B F6: uppercase prior host spelling duplicates new lowercase candidates despite the normalized-key carry contract
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts review-B F5 and criterion 2: the planned URL-only exclusion includes long bare-domain anchors
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts review-B F4 and review-A F1: URL anchors on real two-family candidates produced invalid url-prefixed upload lines
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts review-B F3: a submitted parent-domain line covers the operator-protected partner subdomain
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts review-B F1: real source URLs lose www or subdomain identity through declared domain fields
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01UUUjusAa3BtBHoAU4tMz4f.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01UUUjusAa3BtBHoAU4tMz4f.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-aa55c23925ea4ed16.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-topicality-findings.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/analysis/link-grades.json canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/analysis/source-topicality-findings.json canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow-cumulative.txt canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow-tld-aggressive.txt canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/disavow.txt canonical fixture regenerated by build-disavow.ts; new builder input/output files (plan D13)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/README.md doc line naming the builder-owned replayed set (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01GCbDiD2jURoeRuHyivpAvh.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01GCbDiD2jURoeRuHyivpAvh.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-aea47b9bfdc99e08b.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/manifest.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/diff.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-cumulative.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-tld-aggressive.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/manifest.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links-summary.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl live re-capture of analysis-happy under the new builder stage (plan D12)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/INDEX.md canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/expected-normalised.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/backlinks.csv canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/referring-domains.csv canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/toxic-links-summary.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/toxic-links.csv canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/toxicity-tiering-fixtures.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/single-cohort-benchmark/legacy-golden/manifest.json canonical fixture regenerated by build-disavow.ts (plan D13)
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts (brief builder stage change: manifest seed equality now excludes builder-written protected_domains; expectation unchanged otherwise)
Test-Change: .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py (real output: mirrored fixture trees have no subroutine docs, doc check now scoped to complete trees)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/02-tld-aggressive/fixture.json (real input: rules-adopted.yaml TLD block text changed; mutation needle and exclude scope updated to match)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json (real output: builder writes toxicity_summary/disavow_summary/protected_domains into the manifest)
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts plan D12: added disavow builder stage assertions (deterministic-owned outputs, flagged_hosts binding, Upload advice token, malformed-input break) for brief criteria 8/9/11
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts plan D12: deterministic-owned set gained the builder's five outputs plus time-varying compare helpers
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts plan D12: required-token list names build-disavow.ts and the seed justification carries evidence manual-action for the upload-advice path
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/manifest.json plan D13: seeded toxicity_window_days and disavow_justification so the builder verifies against this fixture
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/01-per-domain/fixture.json plan D13: rewritten to run/expected schema for the real builder
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/02-tld-aggressive/fixture.json plan D13: TLD lines are comment-only per locked Q6 6a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/03-cumulative-dedup/fixture.json plan D13: prior source is an explicit --prior-file per locked Q3 3a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/04-prior-override/fixture.json plan D13: prior validation + protected-host conflict halt
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/05-failure-modes/fixture.json plan D13: halt set updated (folder-discovery halts removed, marks malformed added)
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/06-banner-limits/fixture.json plan D13: banner asserted per file; surge-only justification is non-justified per locked Q5 5a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/07-empty-tail/fixture.json plan D13: empty tail asserts flagged_hosts empty
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/08-marks-and-protected/fixture.json plan D13: new case for legit-marks comments and protected exclusions per locked Q3 3b/Q2 2a
Test-Change: .claude/skills/test-audit-backlink-portfolio/kit/fixtures/disavow-tail-build/INDEX.md plan D13: case table updated, prior-discovery deferred to sibling leaf
Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts plan D13: new builder boundary tests for criteria 1-10
```

## 2026-10-14 — merge attempt db15cf5c-76c0-4e0f-87b3-3bf45c021baa

Rebase target/base: 3008d9008bf73b20cba2d208b96dd3b945db2534
Supplied top and tested head: b82f2ba3af3b8e145db8bd35dc6c1b68db0fb13d
Worktree was clean and matched the supplied top. This is the already-rebased attempt form, so B neither fetched nor rebased.

### Verification result: red

Invocation: `akrogon verify --attempt db15cf5c-76c0-4e0f-87b3-3bf45c021baa`, exit 1.
Verification run: 50535492-2ea2-40a7-985f-26e5bd2cd03c.
Setup passed: implementation/check-setup-1792003844460-2299771.log.
Failing merge check run: a56ad648-1c6d-40d8-bc81-43d2d47811d4.
Complete failing output: implementation/check-verify-1792003981329-2299771.log.

Exact configured merge command and arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Its product command was `bun run framework:verify`. The failed staged command was `bun run framework:verify:fast`, specifically hooks:selftest's verify-aliases test. framework:verify:core was not reached. Hook results: 3763 pass, 1 fail. The sixteen disavow boundary cases and all cheap checks passed.

### F9 — Alias test expects the pre-repair cheap-check list

Location: .claude/hooks/tests/verify-aliases.test.ts fastBaseline and line 267.

Source: the real framework:verify merge run checks package.json's framework:verify:cheap against a fixed exact expected list. This leaf's F7 repair intentionally adds test:backlink-disavow-build and test:backlink-disavow-tail-build to that lane, while fastBaseline still omits both.

Consequence today: the mandatory merge check fails and prevents landing. This is caused by the leaf's package.json delta, so the unrelated-red retry rule does not apply and B does not rerun unchanged code.

Hits: required merge_checks.verify. The intended cheap-lane routing remains required by review B F7. A must correct the existing alias expectation using this live failure and the F7 outcome as its source, with a Test-Change trailer, then replay the exact rejected merge command on the repaired head and record both rejected and rerun base/head pairs and result. B cannot correct this test expectation at merge under merge-issue/check-issue repair exceptions.

Observed failure:

```text
hooks:selftest         | .claude/hooks/tests/verify-aliases.test.ts:
hooks:selftest         | 262 |     'framework:verify:fast body'
hooks:selftest         | 263 |   ).toBe('bun run --sequential --no-exit-on-error framework:verify:cheap hooks:selftest');
hooks:selftest         | 264 |   expect(
hooks:selftest         | 265 |     script(current, 'framework:verify:cheap'),
hooks:selftest         | 266 |     'framework:verify:cheap body'
hooks:selftest         | 267 |   ).toBe(`bun run --sequential --no-exit-on-error ${fastBaseline.join(' ')}`);
hooks:selftest         |           ^
hooks:selftest         | error: framework:verify:cheap body
hooks:selftest         | 
hooks:selftest         | Expected: "bun run --sequential --no-exit-on-error bun:verify-pin contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint test:schema-version-bumps test:browser-owner validators:verify-secret-env validators:verify-secret-env-index test:sb-offer-forms test:backlink-canonical-pull-fixture test:backlink-toxicity-spam-kits"
hooks:selftest         | Received: "bun run --sequential --no-exit-on-error bun:verify-pin contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint test:schema-version-bumps test:browser-owner validators:verify-secret-env validators:verify-secret-env-index test:sb-offer-forms test:backlink-canonical-pull-fixture test:backlink-toxicity-spam-kits test:backlink-disavow-build test:backlink-disavow-tail-build"
hooks:selftest         | 
hooks:selftest         |       at <anonymous> (/home/ivan/.akrogon/worktrees/framework/verify-a78317cd-3e8f-4928-be08-a67dfd13f344/.claude/hooks/tests/verify-aliases.test.ts:267:5)
hooks:selftest         | (fail) verify-aliases > framework:verify:fast is cheap plus hooks:selftest, and cheap is exactly the baseline [0.26ms]
hooks:selftest         | (pass) verify-aliases > test:schema-version-bumps is reached exactly once in the framework:verify closure [0.41ms]
```

No code was changed or committed. Nothing was pushed and no completion/broadcast occurred. The configured remote is origin, default branch main, no required environment value is missing, and no operator action is needed.

## 2026-10-14 — B re-check of F9 after rejected merge

Base: 3008d9008bf73b20cba2d208b96dd3b945db2534
Prior reviewed/rejected head: b82f2ba3af3b8e145db8bd35dc6c1b68db0fb13d
Reviewed repaired head: 41561944b24ed555379ec1d065b3845cbcbc613a
Verdict: ready

The repair is one commit and one file: .claude/hooks/tests/verify-aliases.test.ts. A adds the two disavow proof commands to fastBaseline without weakening the equality assertion or changing package.json. This matches the actual lane required by F7 and resolves F9. No documented behavior changed, no refresh occurred, and no other prior finding was reopened. No new defect introduced by this repair was found.

The commit's Test-Change trailer cites the real rejected merge's framework:verify:cheap mismatch and F7 routing. The old expectation contradicts that required live command list, so the correction is authorized by its source.

### Rejected-command replay evidence

implementation/report.md's check.fix round 2 identifies the rejected merge, its log, rejected base 3008d9008/head b82f2ba3a, rerun base 3008d9008/head 41561944b, exact-command replay and outcomes. Its reference to the exact rejected command resolves to the complete command and arguments recorded in the preceding merge-attempt entry in this review. No command ambiguity or scope change was found.

- Original rejected run: implementation/check-verify-1792003981329-2299771.log, F9 alias failure on b82f2ba3a.
- First repaired-head replay: implementation/check-verify-1792004839384-2822154.log, run 73d8ca4f. The alias assertion passes. An unrelated test:emdash-kit beforeEach timeout makes the full command red.
- Identical retry: implementation/check-verify-1792005268465-4055945.log, run 54ecd5b1, exit 0 as recorded in report.md. The alias assertion passes, test:emdash-kit reports 0 fail, and all lanes finish. The repair diff changes only the alias expected command list and cannot cause the emdash fixture timeout. Both runs remain recorded as inconsistent under the allowed retry rule.
- Current required cheap receipt: implementation/check-cheap-1792005338693-542866.log, green on 41561944b, including all sixteen builder cases and disavow fixtures.

The full replay happened after the final test change, and HEAD has no later code/test change. No rerun is needed. No operator action or retained reusable B Nit remains. No code was edited or committed during this re-check.

## 2026-10-14 — merge attempt 9e9a4fca-74d9-4020-b409-e53a7f6ddf86

Base: 3008d9008bf73b20cba2d208b96dd3b945db2534
Supplied top / tested head: 41561944b24ed555379ec1d065b3845cbcbc613a
Worktree was clean and matched the supplied top. No fetch, rebase or code change was made.

`akrogon verify --attempt 9e9a4fca-74d9-4020-b409-e53a7f6ddf86` exited 0 and reported `verify merge 41561944b24ed555379ec1d065b3845cbcbc613a: green`.
Verification run: ba043f9b-c6e2-4183-929c-442a6595aa32.
Merge-check run: 1dfd40ff-5b67-4b5f-b948-497d392a17a2.
Setup log: implementation/check-setup-1792005485683-701962.log.
Full merge-check log: implementation/check-verify-1792005891500-701962.log.

The fresh checkout ran the configured complete merge check. No red retry, mechanical repair, advisory failure or new Nit occurred. The leaf's earlier findings remain resolved. Completion-owner context was gathered from backlink-audit-run/EPIC.md and every leaf brief under that epic. No live external fixtures were created, and no operator action was required.
