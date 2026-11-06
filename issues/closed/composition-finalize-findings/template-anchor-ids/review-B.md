# Review B: template-anchor-ids

Date: 2026-11-05. Phase: check.review. Verdict: **fix**.

Base: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071`.
Reviewed head: `a9683846ca92f81ce761dd3473d2f65535af5f90`.

## Fixes

### F1 — Preserve writer heading anchors on the required route fallback

Location: `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:523` (also the writer fragment collection at lines 441–449).

The design explicitly supports a template member with a writer page but no route frontmatter through `/<slug>`. Plan D4 additionally promises that this member's writer heading slugs join that fallback route. The earlier writer-fragment loop skips every writer page without a route. The new pre-pass then initializes `fragments[memberRoute]` from an empty list and adds only library component ids. Consequently, an existing writer heading such as `## Details` no longer satisfies `#details` when the library is bound. Both finalize gates reject that link as `unresolved-ref`.

This blocks brief C4's writer-heading preservation outcome on the design's expressly supported no-route branch, and contradicts plan D4. This is a criterion/design scenario, rather than a speculative extension of the writer input contract.

Reproduction: copy `template-anchor-pass` and its component stubs into a temporary directory, confirm the original CLI input exits 0, remove only `route:` frontmatter from both writer files, and change the unrelated cross-route link to the already proven same-page `#order-nav`. Keep `## Details` and `ownHref=#details`. The real checker exits 1 with exactly:

```text
plumbing links unresolved-ref ownHref=#details design-create-compositions
drain-cleaning links unresolved-ref ownHref=#details design-create-compositions
```

Evidence, read back with `akrogon log`:

```text
check review-b-unrouted-heading-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-review-b-unrouted-heading-proof-1793874102766-3468720.log
```

The probe exits 0 because it asserts the defect's exact output. The product invocation exits 1. Temporary fixtures were removed automatically. The earlier `review-b-unrouted-heading` capture is empty because stdin did not reach the child Python process and supplies no evidence.

Repair: collect this writer page's heading anchors under the same fallback route before joining component ids. Add a regression at the existing CLI fixture boundary. The existing heading case has route frontmatter, and the orphan-member case has no writer headings, so neither catches this loss.

## Verification audit

Read the brief, design, plan, implementation report, reference index, skills area, live Fragment rule, finalize Gates 12/13, template-composition chrome contract, component-library wrapper contract, changed checker and scanner, resolver consumer, fixture runner and fixture cases. No AREA.md changed. No lesson was removed or claimed applied. No peer review was read.

The flag, mount filtering, chrome inclusion, always-atom handling and wrapper exclusion otherwise match the locked design. Both gate instructions select the same library file for templates. The scanner functions were moved unchanged and the verifier retains its separately needed whitespace helper. Existing test expectations were not changed. No planned test, package runner or runner configuration was skipped, filtered or disabled by the diff. No proof-command correction was recorded or needed.

Read back these implementation logs rather than rerunning already proven suites:

```text
check action-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-action-check-1793873930663-3378078.log
check composition-rules: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-composition-rules-1793873930937-3379934.log
check fidelity-replay: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-fidelity-replay-1793873852940-3286852.log
check composition-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-composition-spine-1793873874011-3314764.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-cheap-1793873954152-3381087.log
```

The action runner proves 42 cases, including all 34 original cases and eight new ones. Composition rules pass, fidelity replay proves 17 tests, and composition-spine proves 99. The implementation's action/composition-rules runs postdate the final test change and final product commits. The current configured cheap check completed successfully, confirmed against `issues/timings.jsonl`. The report records a green `akrogon verify` on the reviewed head. Green suites do not cover F1.

Read the base-red action log and deliberate-break logs for conditional filtering, when_present atoms, wrapper inclusion and orphan route fallback. Each shows the claimed fixture failing for that violation. These intended-red runs are not unresolved check failures.

Review setup used the configured frozen install under its git-path lock. Review left the worktree clean and the head unchanged. Final whitespace and timing audit:

```text
check review-b-check-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-review-b-check-receipt-1793874169327-3556124.log
```

## Test-Change trailers

Audited `<target>..HEAD` using the configured base and the actual path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

`5d823c6ef87d5786244adf4e965b54ee0835d594`:

```text
Test-Change: verify-action-check-fixtures.js adds the component-library flag (case-relative) and an optional expectHalt stderr-substring check; no existing case expectation changed
Test-Change: action-check-fixtures/cases/template-anchor-* adds seven criterion cases (pass, conditional-absent, unmounted, when_present, wrapper-only, single-page flag, missing library) plus CompSectionLinks/CompBlockProductGrid stubs; all red at base, feature absent
Test-Change: verify-composition-rules-fixtures.js adds docs assertions for component_library_path and --component-library in both gate blocks; both red at base
```

`33ad31eee9250a4a2c92e3d17164448eef793b7c`:

```text
Test-Change: action-check-fixtures/cases/template-anchor-orphan-member adds a writer-less member whose '#proizvodi' ref must still fail unresolved-ref through the /<slug> anchor fallback; red at base
```

`a9683846ca92f81ce761dd3473d2f65535af5f90`:

```text
Test-Change: .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js adds the component-library flag (case-relative path) and an optional expectHalt stderr-substring check so the new INVALID_INPUT cases distinguish their halt reason; no existing case expectation changed
```

The final trailer supplies the exact existing test path omitted by the first trailer. The only modified pre-existing file matched by the path rule is that fixture runner. Its changes add flag transport and a halt check, with no expectation weakening. New fixtures trace to brief C1–C4 and the design's writer-less fallback scenario. The docs assertions inspect fixed input references and literal CLI flags. No test expectation correction is required.

## Grants and operator actions

`grants: []`, no paid or live stage, and no covered operation launched. The artifact/log audit shows local fixture/check commands only. No operator action is open. No Nits held.

## 2026-11-05 — check.repair

Started at reviewed head `a9683846ca92f81ce761dd3473d2f65535af5f90`. Re-read both initial reviews and the current brief, design, plan, report and skill references. A.F1 and B.F1 describe the same product defect. A.F2 is a separate correction of the existing proof assertion.

### Repaired: A.F1 / B.F1

Committed one CLI-boundary reproduction first:

- `058ccc965347e3a240618dde7574787456b52b7a` — `template-anchor-routeless-heading`, a member with `## Details`, no route frontmatter, the bound component library and `ownHref=#details`. Its `Test-Change` trailer cites review F1, brief C4 and plan D4. It adds no change to an old test expectation.
- `d38955219c43451eaade48d9f0279e7c1995202f` — collect writer headings under the normalized `/<slug>` route for templates with a bound library, then join component ids as before. Normalize the member-route fallback too, so the heading map, component map and resolver use the same key. Single-page inputs and template inputs without the library keep their existing behavior.

The reproduction failed on the reviewed product code with exactly `plumbing links unresolved-ref ownHref=#details design-create-compositions`. The same planned action-check runner passes after the fix, including all 42 pre-existing cases plus this reproduction. This planned proof was authored by A, not B. The checker change also triggers the composition-spine replay, which passes on the repaired committed head. Evidence read back with `akrogon log`:

```text
check repair-b-heading-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-repair-b-heading-red-1793874303211-3652867.log
check repair-b-heading-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-repair-b-heading-green-1793874319007-3660326.log
check repair-b-composition-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-repair-b-composition-spine-1793874332825-3666946.log
```

The red run is the intended reproduction result. The planned commands used were `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` and `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`, each through run-check. Setup ran under the configured install lock first. Fidelity helper/verifier and validator documentation inputs did not change, so their existing green proof remains current. No proof-command correction, plan amendment, covered launch or operator action was needed.

The worktree is clean, both commits contain only F1's reproduction and fix, and `git diff --check` passes. Final evidence:

```text
check repair-b-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-repair-b-final-state-1793874355430-3679949.log
```

### Handed to A

- **A.F2 — C4 gate-command proof:** correcting the existing `count >= 2` assertion in `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` meets the skill's exception for a correction of a test expectation. The current assertion counts prose mentions too. The existing `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` runner needs a check that the literal `--component-library` flag occurs in each website gate command block, with a deliberate break demonstrating that removing it from either command fails. The runner and helpers already exist. No new proof machinery is required.

No other Fix remains. A's N1 has no current harmful source and N2 is cosmetic, so neither is expanded into repair work. No reusable Nit is held by B. Destination: `check.fix`; no full verify or merge checks run on this handoff, as required by check.repair.

The first handoff attempt was refused by the lifecycle's frozen-path citation guard. It required exact `Test-Change` citations for the checker and every added fixture path. Added metadata-only commit `746342250258bd8bc8c448270e73e5f80d4ccdd9` with all five repair paths and their F1 sources. Its tree is identical to the tested fix commit, so the green proof remains current. Handoff head: `746342250258bd8bc8c448270e73e5f80d4ccdd9`.

```text
check repair-b-citation-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-repair-b-citation-state-1793874413180-3702458.log
```

## 2026-11-05 — check.review after check.fix

Verdict: **ready**. A.F1/B.F1 and A.F2 are resolved. No new blocking finding, held Nit or operator action remains.

Original reviewed base/head: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071` / `a9683846ca92f81ce761dd3473d2f65535af5f90`.
Prior repair handoff head: `746342250258bd8bc8c448270e73e5f80d4ccdd9`.
Refreshed base and reviewed head: `e429308afb88cc067e2d299964a9519a8dd02725` / `9904f5159f3ff219b92e2863c6427cbace51d22b`.

Computed both range-diffs independently:

```text
git range-diff 78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071..a9683846ca92f81ce761dd3473d2f65535af5f90 e429308afb88cc067e2d299964a9519a8dd02725..9904f5159f3ff219b92e2863c6427cbace51d22b
git range-diff 78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071..746342250258bd8bc8c448270e73e5f80d4ccdd9 e429308afb88cc067e2d299964a9519a8dd02725..9904f5159f3ff219b92e2863c6427cbace51d22b
```

All five originally reviewed commits and all three B repair commits compare equal after rebase. The only added A commit is `9904f5159f`, changing the gate assertion. Reviewed those repair commits, not main's commits. No conflict-resolution change exists. Evidence, read back with `akrogon log`:

```text
check recheck-b-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-recheck-b-range-1793874577725-3876222.log
```

F1's normalized writer-heading fallback and reproduction remain unchanged. F2 now extracts fenced command blocks and checks the literal CLI flag in every website checker command. Both current website commands are selected; prose mentions cannot satisfy this assertion. The existing expectation changed for the cited C4 outcome and review A.F2, with no weakening or skipped fixture. No documented behavior changed in the repair. Reopened the unchanged Gate 12/13 instructions and confirmed their commands still pass the same library flag.

Read back A's deliberate-break log: deleting Gate 13's command flag fails the repaired assertion with `1 missing`; restoring it passes. The final planned composition-rules run is after the assertion's commit. The configured cheap check also completed green on the reviewed head. An earlier intermediate `rules-f2-green` run failed because its draft selected zero commands; the committed repair and later green runs supersede that draft. No proof command changed and no known-red disposition is needed.

```text
check rules-f2-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-rules-f2-break-1793874499469-3787985.log
check rules-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-rules-f2-green-1793874502468-3792415.log
check composition-rules: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-composition-rules-1793874509751-3800765.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-cheap-1793874539307-3803153.log
```

Earlier F1 red/green CLI proof (43 cases), composition-spine proof (99 tests) and fidelity proof remain current. The new A commit touches only the docs assertion. The refreshed base changes seven unrelated write-review-copy/write-satellite-content files and their tests; no checker, fixture, helper, config or lockfile input to those proofs changed. No unnecessary rerun was made. The report records green `akrogon verify` on `9904f5159f`. `git diff --check` passes and the worktree is clean.

```text
check recheck-b-proof-inputs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-recheck-b-proof-inputs-1793874623408-3895401.log
```

### Additional Test-Change trailer audit

The initial trailers listed above remain textually unchanged after rebase. Additional trailers in the repaired series:

```text
7df6e5159e: Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/case.json Review A/B F1: a template member with writer headings but no route is supported by plan D4; brief C4 requires its heading links to keep resolving. The real CLI rejects #details on the reviewed head.
341df84807: Test-Change: .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js Review A/B F1 and brief C4: preserve writer heading anchors on the supported fallback member route and normalize the anchor key consistently.
341df84807: Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/case.json Review A/B F1 and plan D4: require the real CLI to resolve the existing writer heading without route frontmatter.
341df84807: Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/component-map.json Review A/B F1: bind the real component Props contracts for the routeless-heading reproduction.
341df84807: Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/composition.json Review A/B F1 and brief C4: bind #details beside its writer-backed section on a routeless template member.
341df84807: Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-routeless-heading/writer/plumbing.md Review A/B F1 and plan D4: supply the existing Details heading while omitting route frontmatter to reproduce the supported fallback path.
9904f5159f: Test-Change: .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js review-A F2 (handed to A in review-B check.repair): the count >= 2 assertion passed on prose mentions alone, so removing --component-library from both gate commands still passed; it now scans fenced blocks and requires the flag in every website gate command containing check-candidate-bindings.js <content_path>, shown red by deleting the flag from the Gate 13 command, restored green
```

Each source and reason matches the actual repair and proof. The new fixture files are new tests. The existing assertion correction is justified by brief C4 and review A.F2. The extra checker citation satisfies the lifecycle frozen-path guard. The changed-file path rule itself is unchanged. No recorded output, existing regression expectation or runner scope was removed.

Grants remain empty. No covered operation launched. No reusable Nit is held, so no lesson write is required. Requesting `merge` with verdict `ready`.

## 2026-11-05 — merge attempt e009164b-2c9b-4482-bca1-74469deb0f9b

The command applied the rebase onto `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851`, producing recorded top `e0571359d9ebbe64b5ad35383f03ecb60b244090`. Independently computed `git range-diff e429308afb88cc067e2d299964a9519a8dd02725..9904f5159f3ff219b92e2863c6427cbace51d22b d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851..e0571359d9ebbe64b5ad35383f03ecb60b244090`: all nine commits compare equal. Worktree clean. No fetch, rebase or product repair by this seat.

The automatic land run completed green verification but handed over at `wake=gate`: its frozen-path guard required a citation for `.claude/skills/design-create-compositions/kit/contracts.md`. The refreshed base contains the already merged heading-only grammar from design 3a, and this leaf still adds only its reviewed Fragment paragraph from brief C4/design 4a. Added trailer-only commit `3ff14bdc6ab975539adebda4fbbb05b5120561ba` citing both sources. No file or test expectation changed.

Ran `akrogon verify --attempt e009164b-2c9b-4482-bca1-74469deb0f9b`. Result:

```text
reuse receipt be8e3340-6d5a-4213-b26d-82eaf923b133 tree=a97307f12bec12d732ffa65e6ba982f8720ce4b7
```

Confirmed this is the automatic land run's completed merge-scope receipt for the same attempt and tree: `bun run framework:verify` exited 0, and the recorded result is `verify merge e0571359d9ebbe64b5ad35383f03ecb60b244090: green`. Read its listed check log through `akrogon log`:

```text
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-verify-1793875839737-235023.log
```

The trailer-only head has the identical tree, so the receipt remains valid. `akrogon phase template-anchor-ids merged --slot B --check --attempt e009164b-2c9b-4482-bca1-74469deb0f9b` returned `ok` and recorded the tested head. No advisory failure or operator action is open. No covered launch occurred.

Gathered the completion owner's ISSUE.md and all three leaf briefs (price-cell-evidence, heading-only-ref, template-anchor-ids) before the final merged call. Supporting captures:

```text
check merge-b-attempt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-merge-b-attempt-1793875878052-484251.log
check merge-b-owner-briefs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-merge-b-owner-briefs-1793875913837-490009.log
check merge-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-finalize-findings/template-anchor-ids/implementation/check-merge-b-receipt-1793875937707-493463.log
```
