# Review B — design-profiles

Date: 2026-10-22. Phase: check.review. Verdict: **fix**.

Base: `777f225521e46fbbfa8cc7a72bde416a68502beb`.
Reviewed head: `620b311f3305a78c05d23e03927f51a907277e59`.

Initial blind review. Read brief, design, plan, implementation report and the check-issue skill/ponytail reference. Debate is disabled, so no B positions/rebuttal exist. No peer review was read. Code was not changed or committed.

## Fixes

### F1 — Seeded hero variants override the profile's hero spacing

Location: `.claude/skills/dev-render-satellite/templates/styles.ts:244-254`.

Real source: the shipped `modules.json` includes hero-split, hero-plain and hero-band, which the network spreader assigns and renderSiteDist renders. The new `.hero` profile padding is overridden by the later variant selectors' fixed padding. With the committed prof-serif-led (hero.padYRem = 2.25), real rendered output at 360 measures hero-lede at 36px, hero-split and hero-band at 48px, and hero-plain at 56px top padding. Thus three of four shipped hero variants retain fixed spacing rather than the recorded profile's hero treatment.

Hits brief §1/§4 (complete profile drives hero treatment and replaces fixed spacing), criterion 1 and plan D4. The current criterion-1 proof pins only hero-lede, so it cannot catch this reachable failure. Apply the profile to the shipped variant rules and cover this actual variant source. Refreeze the repaired renderer.

Evidence: `check review-browser-probe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-review-browser-probe-1792627208180-1463327.log`. This is a diagnostic run reporting the mismatch, not a passing acceptance assertion.

### F2 — Photo-gate previews cannot load the profile fonts

Location: `.claude/skills/dev-render-satellite/scripts/site-dist.ts:762-768,827-840`.

Real source: the documented photo-gate route runs prepare and asks the placement agent to open `06-images/preview/<slug>.html` to judge placement against the real layout (`subroutines/phases/photo-gate.md`, placement instructions). The new stylesheet points fonts at `/assets/fonts/...`, but prepare returns before the font-copy block and writes only HTML plus preview.css. Neither file:// previews nor a server rooted at preview can resolve those files.

Browser read-back after real prepareSiteDist: preview files are preview.css, home.html, contact.html and thank-you.html, with no fonts directory. Used Inter and Playfair Display faces have `status: error`. The placement preview therefore uses fallback font metrics instead of the site's recorded profile. This is an admitted report limitation, not an agreed exclusion.

Hits plan D7's explicit preview/fonts copies with relative hrefs and the existing photo-gate preview contract. Copy the selected faces into the preview and emit working preview-relative font URLs, then prove they load. Refreeze the repaired renderer.

Evidence: the same `review-browser-probe` log above.

### F3 — Assignment repair corrupts records pinned to pre-profile renderers

Location: `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts:185-206`.

Real source: the existing rendered-review assignment repair calls applyReviewRepair for already-built sites. resolveRendererVersion preserves their build-record pin, including shipped 1.10.1. Its pool is empty, so the new code computes profile = null but always writes `_schema_version: 1.1.0`. Both the current parser (requires a non-empty profile on 1.1.0) and the old frozen parser (accepts only 1.0.0) reject that record. A normal slot repair leaves the pinned site unrenderable on subsequent builds.

Called the real applyReviewRepair in an isolated fixture root with a valid 1.10.1 build record, valid 1.0.0 assignment and an assignment repair changing hero. The initial parse succeeds. The write changes the record to 1.1.0/profile:null. A subsequent parse fails with `_schema_version 1.1.0 requires a non-empty profile`. The isolated fixture deliberately has no network config, so the downstream render stops there after the write. That ENOENT is not claimed as the product defect.

Hits criterion 8 / the exclusion preserving older pinned renderers and the existing assignment-repair contract. Keep the pre-profile schema for unpooled renderer pins and cover an actual old-pin repair, including the frozen parser.

Evidence: `check review-old-repair-probe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-review-old-repair-probe-1792627266221-1465782.log` (diagnostic result, not a green acceptance test).

## Verification and proof audit

Read the kept logs with akrogon log. The planned proof commands are present and green:

- `check design-profiles-render: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-design-profiles-render-1792626996666-1438927.log` — 4 tests / 4263 assertions.
- `check profile-assignment: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-profile-assignment-1792627037970-1454913.log` — 9 tests.
- `check pool-size: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-pool-size-1792627038129-1454986.log` — 5 tests.
- `check phone-chrome-profiles: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-phone-chrome-profiles-1792627035999-1440516.log` — 803 tests.
- `check renderer-expectations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-renderer-expectations-1792626903068-1431073.log` — old-pin, removed-module, all shipped versions and current-source equivalence.
- `check profile-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-profile-evidence-1792626795059-1427370.log` — inspected contact-sheet.png and confirmed 32 per-profile PNGs plus the sheet exist in implementation/profile-captures. Criterion 6 evidence is present.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-cheap-1792627068677-1455078.log` — configured checks proof retained from implementation. No planned runner was skipped or filtered by the diff.

Proof/test edits precede the cited green runs. The final two commits add commit-message citations only and change no files relative to report head 74ffba9ff. No stale-test proof or proof-command correction found. Full checks were not repeated because no code changed and their kept evidence exists. The targeted diagnostic probes exercise gaps those green proofs miss.

Additional retained evidence, read back with akrogon log:

- `check review-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-review-scope-1792627129410-1461916.log` — diff paths and complete commit bodies/trailers.
- `check review-proof-dates: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-review-proof-dates-1792627245178-1465394.log` — commit times, clean worktree, no file delta since report head, capture count.
- `check review-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-review-setup-1792627179522-1462890.log` — configured locked install before dependency-using probes.

No grants, paid calls or external mutations. Probe fixture roots were removed. Temporary probe scripts were deleted. No AREA.md changes or lesson removals occur in the diff.

## Test-Change trailers

Listed from base..HEAD, judged against the cited brief/real source and the changed-test path rule in akrogon/src/test-files.ts:

- d1f00135: package-pool-size.test.ts cites criteria 2/5 capacity. phone-chrome.test.ts cites criterion 7's per-profile chrome outcomes. Both preserve the original regression checks while adding the profile dimension.
- a1c28910: fixture files carry a profile and migrated files retain source. bb5e1618 supplies the exact variant-assignment.test.ts path and the same source. This follows the new assignment contract and preserves the existing assertions.
- 600da290: computed font-family compares the leading family in a real CSS stack and ratio is parsed numerically. 620b311f supplies the exact design-profiles.test.ts path. These corrections reflect actual browser representation, not relaxed behavior. F1 remains an uncovered product defect.
- 74ffba9f: the old-pin mutation anchor moves to .hero-plain. bb5e1618 supplies the exact record-expectations.ts path. The real old-pin proof still checks pinned stability and proves the source mutation is live, as the green log records.
- 620b311f additionally lists design-profiles-evidence.ts (criterion 6 captures), fixtures/renderer-expectations/1.10.2.json (new freeze), measure-header-offsets.ts (D8 generator) and write-fonts.ts (D3 generator). All are new files fulfilling the named plan outputs, with no old expectation removed.

The three earlier prose-only trailers are supplemented by exact-path trailers in the final citation commits. No unsupported expectation deletion found.

## Documentation and remaining disposition

Reviewed changed SKILL.md/kit/quickref.md and unchanged photo-gate/run behavior docs against the live flow. The profile/font behavior does change and F2 records the broken preview contract. No additional blocking documentation defect found. Nits: none. Operator actions: none.


# 2026-10-22 — check.repair B

Repair base: `620b311f3305a78c05d23e03927f51a907277e59`.
Committed repair head: `a933c23717a970e759ad6008d9e57599f03fb0c7`.
Disposition: product fixes repaired, proof corrections handed to A for check.fix. No design or brief changes, operator actions, grants or outside mutations.

## Repaired findings

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| B-F1 | fadba316e | 92afdc0be | All four shipped heroes consume hero.padYRem. Browser regression covers all 16 profiles at 360/1440. |
| B-F2 | e6c8c3618 | 4bb9427a2 | Prepare copies selected fonts and licences, uses relative font URLs and emits the preload. Dist and preview share the existing font-copy logic. File previews load heading and body fonts. |
| B-F3 / A-F1 | 3cd8edb47 | 336988d4c | Unpooled renderer repairs retain schema 1.0.0. The real repair write can be parsed again and retains its old renderer pin and repaired slot. |
| A-F2 | 42a4fe787 | a933c2371 | Fresh, legacy and repair draws read same-version recorded profiles from sibling site roots, excluding the target. The existing raw occupancy reader preserves offline holders without requiring their persona or valid live slot table. All three paths reserve the peer's seat. |

Each behavior Fix has exactly one reproduction test committed before its product repair. Existing assertions were not changed. Test-Change trailers cite the real sources from the findings. The frozen 1.10.2 bundle and closure were regenerated with each frozen-surface fix. Older renderer directories were untouched.

A-F2's suggested deferred record was not used: it would leave the rendered profile unrecorded and change plan D1's persist-at-resolve decision. Reading sibling holders instead supplies real occupancy at all three existing draw sites, keeping the recorded profile authoritative. The site-root parent is the network artifact root used by siteArtifactRoot. All empty-occupancy product call sites named in A-F2 were replaced. No earlier repair round exists.

## Fail-before / pass-after

All logs below were read back with akrogon log. Red runs fail on the intended product defect, not a loader failure. The targeted filters isolate the new browser regressions only. Complete planned commands were then run without filters.

- B-F1: `check repair-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F1-red-1792627631653-1471750.log` — hero-split padding 48px, expected 36px. `check repair-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F1-green-1792627645171-1472089.log` — 256 assertions.
- B-F2: `check repair-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F2-red-1792627661283-1474034.log` — no loaded heading face. `check repair-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F2-green-1792627678668-1474431.log` — heading/body load and only selected woff2 files ship.
- B-F3 / A-F1: `check repair-F3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F3-red-1792627707288-1475062.log` — repaired 1.10.1 record fails schema parse. `check repair-F3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F3-green-1792627715435-1475322.log` — record remains parseable after the real repair write. The fixture's expected downstream missing-config halt is separate from the record assertion.
- A-F2: `check repair-A-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-A-F2-red-1792627737193-1475676.log` — fresh draw records the offline peer's prof-worksans. `check repair-A-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-A-F2-green-1792627749762-1475942.log` — fresh, legacy and repair paths reserve the peer's seat.

Freeze evidence:

- `check repair-F1-freeze: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F1-freeze-1792627651069-1473808.log`
- `check repair-F2-freeze: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-F2-freeze-1792627682818-1474644.log`
- `check repair-A-F2-freeze: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-A-F2-freeze-1792627756958-1476100.log`

## Planned proof results on the repaired head

Re-ran every affected criterion command. The existing planned acceptance assertions were authored before this repair pass and passed unchanged:

- Criteria 1/4/version presence: `check design-profiles-render: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-design-profiles-render-1792627782959-1476475.log` — 6 tests, 4522 assertions, including the two added reproductions.
- Criteria 2/3/5: `check profile-assignment: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-profile-assignment-1792627773298-1476476.log` — 9 tests. `check pool-size: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-pool-size-1792627773258-1476480.log` — 5 tests.
- Criterion 7: `check phone-chrome-profiles: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-phone-chrome-profiles-1792627813272-1476481.log` — 803 tests, 4822 assertions.
- Criterion 6: `check profile-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-profile-evidence-1792627801725-1483086.log` — refreshed all 32 captures and inspected the [contact sheet](implementation/profile-captures/contact-sheet.png). Per-profile [360](implementation/profile-captures/prof-serif-led-360.png) and [1440](implementation/profile-captures/prof-serif-led-1440.png) captures use the same naming pattern for every pool member.
- `check repair-unit-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-unit-regressions-1792627773382-1476479.log` — all 35 tests across variant-assignment.test.ts and profile-repair.test.ts.
- `check skills-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-skills-typecheck-1792627776501-1476478.log`.
- `check repair-diff-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-diff-audit-1792627797276-1489958.log` — diff check, commit citations and clean worktree.
- `check repair-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-repair-setup-1792627616862-1471550.log` — configured install under the shared lock before proofs.
- `akrogon verify` completed on committed head a933c23717a970e759ad6008d9e57599f03fb0c7: green. Its configured check receipt is `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-cheap-1792627825309-1489392.log`, read back with akrogon log. No merge_checks were run.

Criterion 8 is still **red**, not waived: `check renderer-expectations: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-renderer-expectations-1792627789129-1476477.log` from the unchanged planned command `bun run test:renderer-expectations`. All older renderer expectations reproduce, as does the removed-module scenario. The two remaining causes are below. They follow directly from this repair's stylesheet change, so no unrelated-red retry or known-red claim applies.

## Handed to A

- H1 — B-F1 / criterion 8: update `test/fixtures/renderer-expectations/1.10.2.json` for the repaired frozen renderer using the existing `record-expectations.ts --record 1.10.2` tool, review the output delta against the hero-spacing fix and rerun the planned renderer-expectations command. Exception: correction of an existing test expectation, reserved for A. The current fixture still pins the pre-fix bytes. Leave every older version's expectations unchanged.
- H2 — B-F1 / criterion 8: correct the old-pin mutation anchor in `test/record-expectations.ts:562`. The former literal `.hero-plain { padding: 3.5rem 0 3rem; }` no longer exists after the profile fix, so the existing proof reports `old-pin: styles mutation did not apply`. Use the current variable-based rule or another equivalent live mutation and retain both pinned-byte stability and deliberate source divergence checks. Exception: planned proof-command/helper correction, reserved for A under plan.synthesis's equivalence rule. Record the correction and rerun the unchanged planned command.

Neither item needs missing machinery or operator access. The tests and fixture generator already exist. B left the existing expectation fixture and mutation helper untouched. No reusable B Nits remain to record. Fixture roots created by the new regressions are removed in finally blocks. No temporary repair scripts were created.


# 2026-10-22 — check.review B after check.fix

Verdict: **ready**.
Prior reviewed base/head: `777f225521e46fbbfa8cc7a72bde416a68502beb` / `620b311f3305a78c05d23e03927f51a907277e59`.
B repair handoff: `a933c23717a970e759ad6008d9e57599f03fb0c7`.
Reviewed head: `5810f8776f500020ced2cf55828a5ea641247148`.

Read the current skill/reference, brief, design, plan with its new Implementation notes, implementation report and previous B results. Reviewed only the repair commits since 620b311f. Independently computed the range-diff from the recorded base/head pairs: the original seven commits are unchanged and ten repair commits are added. No main commits or conflict resolutions entered this repair. The worktree is clean.

## Findings and prior disposition

No new Fixes or Nits. B-F1, B-F2, B-F3/A-F1 and A-F2 remain resolved by the B repairs and their fail-before/pass-after evidence above. A changed only the two proof files after B's handoff. The previously green browser/profile/phone proofs remain current because none of their exercised product files or fixtures changed in A's pass.

H1 is resolved by 5810f8776: the 1.10.2 expectation fixture changes only four dist_tree_hash values. Token and manifest expectations, site identities and every older version's fixture remain unchanged. The change is justified by the actual hero-spacing repair and regenerated frozen bundle. The site-1 hash matches the earlier rejected run's observed output. The existing recorder generated these expectations, and the full planned verification subsequently reproduced them.

H2 is resolved by e688cc58f: the old-pin mutation finds the current variable-based hero-plain rule and still replaces it with 9rem padding. Reviewed the whole scenario: it continues to render the pinned bundle before/after mutation, compare pinned dist and token bytes, check the untouched peer and require a live source-render dist difference. No assertion or case was removed, filtered or weakened. The reason and old/new anchor are recorded in the report and diff, with the unchanged runner command recorded beside the result. This meets the plan.synthesis equivalence guard: same cases, same deliberate mutation, and the same checks that fail on pinned drift or an ineffective mutation. No live action widened.

No documented product behavior changed in A's check.fix pass. The earlier product repairs were already reviewed against the renderer quick reference and photo-gate contract. No AREA.md or lesson changes occur in the repair diff. No reusable B Nits, operator actions or open handoffs remain.

## Evidence

Read all cited logs with akrogon log:

- `check recheck-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-repair-diff-1792628099098-1512778.log` — clean status, full repair commit bodies/trailers, exact A diff and independently computed range-diff.
- `check record-expectations-1.10.2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-record-expectations-1.10.2-1792628000452-1504584.log` — existing recorder produced the repaired fixture.
- `check renderer-expectations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-renderer-expectations-1792628022798-1504946.log` — unchanged planned command, all shipped versions reproduce, current source reproduces frozen 1.10.2, old-pin and removed-module scenarios pass. Resolves the earlier criterion-8 red.
- `check skills-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-skills-typecheck-1792628029978-1507029.log` — current mutation helper included.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-cheap-1792628060875-1507199.log` — configured checks pass. The implementation report records the fresh-checkout `akrogon verify` receipt as green on reviewed head 5810f8776.

The new green proof runs follow both A commits and the latest helper/fixture changes. No further rerun was needed: the current-head evidence is complete and no code changed during review. No merge checks were run by this seat.

## Repair Test-Change audit

The original trailers were judged in the initial review. Repair trailers name these exact paths and real sources:

- fadba316e / e6c8c3618: design-profiles.test.ts adds the B-F1 shipped-hero and B-F2 actual preview-font regressions. Existing expectations remain unchanged.
- 3cd8edb47 / 42a4fe787: profile-repair.test.ts reproduces old-pin repair corruption and fresh/legacy/repair draws colliding with offline holders. Each test precedes its corresponding fix and has kept red/green runs above.
- e688cc58f: record-expectations.ts cites the B-F1 variable-form stylesheet change that broke the old mutation anchor. The live rule and equivalent assertions support the correction.
- 5810f8776: fixtures/renderer-expectations/1.10.2.json cites H1 and the repaired frozen renderer's changed bytes. The recorder output and subsequent full proof support the new hashes.

No unsupported expectation deletion or additional acceptance requirement found. Ready for the merge seat's rebase and merge checks.


# 2026-10-22 — merge B, rejected attempt

Attempt: `7e4319b0-b4fa-494b-a33b-07a760036d42`.
Rejected verify run: `3e53161a-30d3-4c2b-9358-f2a4544b8f74`.
Rebase target / batch built_on / origin/main: `777f225521e46fbbfa8cc7a72bde416a68502beb`.
Reviewed, applied and tested top: `5810f8776f500020ced2cf55828a5ea641247148`.
No rebase conflict, code edit or commit by this merge pass. Worktree clean. No push or merged call.

Read the merge skill, current config, brief/design/plan, implementation report and both reviews. The command-owned land run's full merge verification is red. Its log was read with akrogon log:

`implementation/check-verify-1792628417551-1515298.log` (exit 1, framework:verify).

The rejected invocation was `akrogon verify --attempt 7e4319b0-b4fa-494b-a33b-07a760036d42`. Its failing configured merge command, including arguments, is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

## Cause and handoff to A

- M1 — `test:renderer-colour` rejects the actual new stylesheet: `generated block declares unknown token --profile-card-bg`, followed by the other profile variables, and `var(--profile-card-bg) is not a generated token` on the card background. This leaf changed check-colour-allowlist.ts to pass the new profile/font CSS, but its token grammar still rejects that output. This is a direct cause in the leaf diff. Correct the checker/stylesheet integration while preserving the semantic-colour restrictions and negative cases. Do not skip the checker or simply accept arbitrary custom properties.
- M2 — Two existing renderer fixtures still write schema 1.0.0 files at the current pooled version and assert byte identity before/after rendering: `site-dist-photos.test.ts:390` (design-input reuse) and `photo-gate.test.ts:679` (duplicate holders). The rejected output adds the recorded profile and changes the schema, matching plan D1's legacy-record migration. Update those fixtures to the current recorded-profile contract while preserving slot/holder identity and token-reuse assertions. These are existing fixture/expectation corrections reserved for A, not mechanical repairs B can make at merge.
- M3 — `favicon-e2e.test.ts:395`, "exhausted upgrade leaves the ledger and all artifacts unchanged", expects `FAVICON_MARKS_EXHAUSTED` but receives `VARIANT_SPREAD_EXHAUSTED`. Its hard-coded 1.10.1 upgrade target must be examined against the current 1.10.2 fixture network and its assignment pre-pass. Preserve proof of the intended favicon-exhaustion/no-writes behavior rather than accepting the earlier variant halt as equivalent.

Short failing output from the actual merge run:

```text
COLOUR_ALLOWLIST stylesheet:persona-01.json selector=:root property=--profile-card-bg: generated block declares unknown token --profile-card-bg
(fail) design-input reuse > an existing variant-assignment is honored verbatim and tokens regenerate identically
(fail) network pre-pass through the photo gate > criterion 2: duplicate unbuilt seeds re-spread, protected holders keep and win, protected pairs halt
Expected: "FAVICON_MARKS_EXHAUSTED"
Received: "VARIANT_SPREAD_EXHAUSTED"
```

The same run additionally contains hooks:selftest failures (including batch-lane JSON EOF errors), four satellite-content test failures and a remote-image build network-attempt failure. These are retained in the full log and are not waived or claimed fixed. No causal fit for those additional failures has been established in this pass. A must retain and classify any remaining red after the scoped fixes under the skill's retry/known-red rules.

The overall red run has direct causes in this leaf, so the unchanged-head retry/known-red route for a run with no leaf cause does not apply to this handoff. No failing command was hidden by a reporting pipeline. No proof command was changed. No rerun of the full suite was performed merely to repeat deterministic failures requiring A-only expectation corrections.

Additional causal evidence, read back with akrogon log:

`check merge-red-causal-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-merge-red-causal-scope-1792628488136-1707660.log` — tested HEAD and remote base, clean status, affected paths and the actual allowlist caller delta.

Required follow-up: A records these rejected base/head, command and failing output in implementation/report.md, corrects the scoped causes and runs the reproducing commands plus required verification. Product repairs need red-on-rejected-head evidence. Any proof-command correction needs its equivalence record instead. B does not alter an existing expectation at merge, per merge-issue Shared endings and its check-issue repair exceptions.

Disposition requested: check.fix under the same attempt. Operator actions: none.


# 2026-10-22 — check.review B after rejected-merge repairs

Verdict: **fix**. Prior reviewed/rejected head: `5810f8776f500020ced2cf55828a5ea641247148`. Reviewed head: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`. Base remains `777f225521e46fbbfa8cc7a72bde416a68502beb`.

Read the current skill, ponytail reference, brief, design, plan and implementation report. Reviewed only the repair diff since the rejected top. Independently computed range-diff: all 17 earlier commits are unchanged and six repair commits are added, with no new main commits. No code was edited or committed during this review.

## F4 — Missing current evidence for the rejected merge command

The actual configured merge run `3e53161a-30d3-4c2b-9358-f2a4544b8f74` failed `bun run framework:verify` on the rejected head. Its retained log is still the only `check-verify-*.log` in this leaf. The new report claims hooks:selftest 4515/0, render-satellite 1081/0 and satellite-content 329/0 on c0d1796dd, but gives no kept logs for those current runs or for a rerun of the rejected full command. The kept hooks:selftest log ends **4329 pass / 186 fail**, and the kept satellite-content-2 log ends **325 pass / 4 fail**; both predate the final mode-derivation repair. They cannot support the new green claims.

The current `akrogon verify`/cheap receipt is real and green, but it runs the leaf checks, not the rejected configured merge command. Individual green suites also do not replace the required same-command rerun after a red merge. implementation/report.md omits the exact rejected invocation and arguments, its failure excerpt, and an exact rerun command/base/head/green result or an approved equivalent-command correction record.

This is a material verification gap required to block by check-issue's re-check-after-red-merge rule, rather than a new product feature or speculative risk. The real source is the rejected merge verification, and the consequence is approving the repair without evidence that the previously red integration now passes. The current full-command result remains unproven.

Repair required from A: retain a run of the actual rejected configured command and arguments on the final repair head, record both rejected base/head and repaired base/head, the rejected output and the new result in implementation/report.md. If the command needs a correction, supply plan.synthesis's equivalent cases and deliberate-break evidence. A's check.fix-after-red-merge exception authorizes this reproducing run. Keep product-fix red-on-rejected-head evidence alongside the repaired green results. Classify any remaining unrelated red using the required retry/known-red procedure, rather than claiming green from unsaved output. No new product code is requested by F4.

Evidence read back with akrogon log:

- `check recheck-proof-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-proof-inventory-1792631087573-2390356.log` — current report section and all kept full-verify/hooks/content logs; only the rejected full run exists.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-hooks-selftest-1792629292673-1726135.log` — retained red hook result.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-satellite-content-2-1792629320067-1766894.log` — retained red content result.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-cheap-1792630903949-2379784.log` — green current leaf checks, which do not contain the missing full merge run.

No new red test was generated by B, so no additional unrelated-red retry is being waived. This finding concerns missing current proof, not a claim that the old red logs describe the repaired head.

## Repair assessment and focused checks

M1's new profile declarations are accepted by the colour grammar and the existing six negative cases still reject their intended inputs. The schema-aware fixture corrections for M2 retain their original byte-identity, slot, token-reuse and holder assertions. M3 now targets the live renderer and retains the expected favicon-exhaustion/no-writes assertion. M5 removes the problematic cross-skill runtime import, with a new equivalence guard against canonical theme-mode derivation. The generator moves preserve their algorithms and gate their write/browser work behind import.meta.main. The quick reference names the new existing script paths. No additional concrete product defect is established by this repair review.

B reran focused commands to close missing current evidence at the new function/test boundary:

- `check recheck-profile-assignment: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-profile-assignment-1792631015858-2386487.log` — all 10 tests, including the newly added 100-persona mode equivalence guard.
- `check recheck-renderer-colour: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-renderer-colour-1792631015977-2386486.log` — unchanged test:renderer-colour command, 10 actual fixture personas plus the positive and six negatives.
- `check recheck-renderer-expectations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-renderer-expectations-1792631029943-2386488.log` — all shipped versions, current-source equivalence, old-pin and removed-module pass.
- `check recheck-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-setup-1792631007358-2386320.log` — configured locked install before these dependency-using checks.
- `check recheck-merge-repairs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-merge-repairs-1792630961559-2385719.log` — clean worktree, exact head/base, repair commit bodies/trailers and changed surfaces.
- `check recheck-round-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-recheck-round-range-1792631076570-2390197.log` — independent range-diff, original commits unchanged.

All cited logs were read back. These focused passes do not resolve F4's missing complete integration proof. Earlier B-F1/F2/F3/A-F1/A-F2 and H1/H2 remain resolved on the evidence already recorded.

## Test-Change / scope audit

- 8a2f5bdd5 names site-dist-photos.test.ts and photo-gate.test.ts, citing the real schema-1.0.0 fixture mismatch observed in the rejected run. Existing assertions remain intact.
- 2d8113d76 names favicon-e2e.test.ts and cites the stale renderer target that prevented the real exhaustion scenario from reaching favicon planning. The asserted result is unchanged.
- 0b3a43360 names both generator destinations and explains the move/main guards. These are generator tools, with no old acceptance assertion removed. Package typecheck pointers and the quick reference follow the moves.
- c0d1796dd names profile-assignment.test.ts and the equivalence case added for the new derivation. No existing expectation changed, and B's current run proves this case executes.

No AREA.md or lesson removals. No new or widened live actions. No Nits or operator actions. F4 is an evidence/report handoff for A through the skill's repair routing.


# 2026-10-22 — check.repair B, F4 routing

Head remains `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`. Read the current skill/reference, brief/design/plan, report and latest B review. F4 is the only open Fix. Earlier product findings remain repaired.

## Handed to A

- F4 — Supply the missing kept rerun of the rejected full merge command using the existing configured framework:verify runner, plus the rejected/rerun commands, arguments, base/head, failure excerpt and current result in implementation/report.md. The check-issue check.repair rule says "B runs no merge_checks" and identifies A's check.fix after a red merge as the other authorized runner of the rejected command. This is the existing-runner recording/report handoff exception, not missing machinery. If a proof-command correction is needed, that is also reserved for A. No new code is requested.

No doable product repair remains for B. No code, test, brief or design changes, and no commits were made. The existing green leaf-check receipt and focused proofs remain applicable to this unchanged head; repeating the cheap check would not supply F4's missing full-command evidence. No operator action or reusable B Nit is open.

Evidence, read back with akrogon log: `check F4-handoff-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-F4-handoff-state-1792631157772-2391835.log` — unchanged reviewed head, no file delta and clean worktree.

Disposition requested: check.fix for A to execute and record the missing integration proof. F4 remains open until that evidence is reviewed.


# 2026-10-22 — check.review B, F4 evidence re-check

Verdict: **ready**. Prior and current reviewed head are both `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`; base remains `777f225521e46fbbfa8cc7a72bde416a68502beb`. Read the current skill/reference, brief/design/plan, report and F4 handoff. No branch refresh, commits or code changes occurred in A's evidence-only pass. No new Test-Change trailers or test/fixture deltas require judgment. No documented product behavior changed.

F4 is resolved. implementation/report.md now records the rejected attempt/run, base/head, failing output, and exact configured command with arguments rerun on the repaired head, with its kept exit-0 log. This is the same configured command, so no equivalent-command substitution or additional correction record is needed. B read the kept rerun using akrogon log:

`check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-verify-1792631498013-2393091.log`.

The log contains current execution of hooks:selftest (4515 pass), test:render-satellite (1081 pass), test:satellite-content (329 pass), the profile-mode equivalence case, colour allowlist, all renderer expectations and old-pin proof. The full stages finish without a failing command exit. This supplies the integration proof missing from the prior pass, after the final product/helper/test changes. The rejected run and red product reproductions remain retained in the earlier entries. Current leaf-check evidence was already read from check-cheap-1792630903949-2379784.log and remains applicable to the identical head.

Clarification of report interpretation: the remote-image CONNECT failure print is an intentional negative control, not an environment-dependent failure. The unchanged package command runs proxy-control.js before run.js. proxy-control.js injects a fetch, asserts the child exits 1, and reports that the attempted fetch was rejected. The normal run reports all assertions passed. This explains the green stage without ignoring a failed check. The report's environment-flake description is inaccurate, but the actual proof implementation and retained output establish the intended result; no blocking report or product defect remains.

Additional retained evidence, read back with akrogon log:

`check F4-recheck-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-visual-design/design-profiles/implementation/check-F4-recheck-state-1792631558080-2585497.log` — exact unchanged head/base, clean worktree, no diff and no new commits.

No further suite run was needed because the missing current result is now kept and code did not change. Earlier repairs remain accepted. No Fixes, Nits, operator actions or pending handoffs remain. No reusable Nit is held. No code was edited or committed by B. Ready for merge-seat verification against the then-current base.
