# Leaf review — slot C

Reviewed `/tmp/claude-1000/s/943582070348/scratchpad/drafts/lean-tests/` (`EPIC.md`, three `ISSUE.md` files, and all 22 leaves) against `/home/ivan/Work/infra/tamdoma/framework` on `main` `a68771f027`, `CHART.md`, `forks/*.md`, `shapes.md` (`## Leaf files`, `## Preflight and validation`), and `standing-design.md`.

## Cross-cutting summary

Six multi-leaf defects account for most findings below:

1. **`A4` vs `A5` contradiction on 12 files (`R` + `C` or `R` + protected spine)** across `deploy-test-audit` (3), `emdash-test-audit` (3), `hook-lane-test-audit` (1), and `satellite-chain-test-audit` (5). `A4` requires byte-unchanged protected files while `A5` requires fixing every `R`-flagged file.
2. **512 KB check traps and unowned/shared `>512 KB` fixtures**: `verify-root-collapse` criterion 5 scans `test/`, `tests/`, and `recordings/` repo-wide, which hits 2 `.test.ts` code files (`deploy-core.test.ts` 745.5 KB, `verify-network.test.ts` 553.8 KB) and 3 CSVs under `issues/chart/seo-crawl-exports/recordings/` (up to 3,269.7 KB, forbidden to edit by `Exclusions: no issues/ edit`). In addition, 14 audit-area `>512 KB` fixture folders are either unmentioned (`hero.jpg`, `recorded-psi-200.json`, `url-rule-local`, `url-rule-national`, `coverage-unavailable-guard`) or read by multiple parallel leaves with no single designated owner (`finished-site-review`, `context-delivery`, `declared-surfaces`, `internal-gate-function`, `video-intake`, `keyword-intent`, `shape-inline-trace`, `workflow/scripts/recordings/variant-count-proofs`), plus `csp-spine` (529.9 KB) and `mockup-video` (3 `.mp4` files `>512 KB`) in `site-build-spine-trim`.
3. **Cross-leaf readers of spine and shared fixture folders**: all 5 spine-trim leaves say `"trim ... to what the kept cases read"`, ignoring `wait-walk-control`, `wait-n1`, sibling parallel spines, and unblocked audit leaves that read those same folders.
4. **Incomplete handoffs between leaves**:
   - `verify-pin-unlock` leaves single-script pins in `.claude/hooks/tests/verify-aliases.test.ts` (including `emdash-kit unit and e2e stay in one lane in order`) intact while audit leaves are asked to judge those scripts.
   - `renderer-sweep-trigger` leaves the earlier-version closure-hash loop in `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` inside default verify and points its binding-defect criterion at `satellite-spine-trim`'s `run-fixture-network.ts`, which has no site-address binding assertions.
   - `hook-guard-test-audit` promises a cause fix on `unit-verdict-blocks.test.ts` and `shared-workflow-test-audit` promises to judge `removal-pins.test.ts`, yet neither file is in that leaf's `### Owned test files` while `## Leaf architecture` forbids editing files outside the list.
   - `hook-lane-test-audit` claims 8 runner double runs including `skills:scan` (contradicting `hook-guard-test-audit`), `scan-skill-shape.test.ts` (owned by `hook-guard-test-audit`), `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (owned by `shared-workflow-test-audit`), and 6 cross-area scripts not excluded from `site-build-test-audit`, `deploy-test-audit`, or `shared-workflow-test-audit`.
   - `emdash-test-audit` lists production file `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` as an auditable `U` test file.
   - `verify-root-collapse` criterion 6 drops the `"or imported by a kept test"` half of `cut-rule` D4, which breaks on `run-apply-change-proof.ts` (0 stamps, imported by protected `wait-walk-control`'s `apply-change-recordings.test.ts`), and non-P2 `run-*-proof.ts` runners have no explicit cleanup owner.
5. **`readiness.yaml` missing pre-existing key-part proofs**: `verify-pin-unlock`, `renderer-sweep-trigger`, and all 5 spine-trim leaves omit proofs reaching the pre-existing repo files and scripts their done-criteria depend on.
6. **`shapes.md` wording compliance**: `verify-pin-unlock`, `verify-root-collapse`, and `scripted-class-cut` have done-criteria citing `checks`/`merge_checks` commands, a test filename, or a test count; `verify-root-collapse` omits naming its 21 `blocked-by` slugs in `brief.md`.

### Process note on `test-wiring/ISSUE.md` (`#1015` completion owner)

- **Fact:** `test-wiring` (a nested child issue of epic `lean-tests`) carries `sources: ["Tamdoma/tamdoma-framework#1015"]` across its 3 leaves per operator decision `split 3b`.
- **Evidence:** Read `/home/ivan/Work/infra/akrogon/src/phase.ts` (`completeOwner`): akrogon explicitly resolves `privateSources` on child issues and closes them once the child issue's leaves land. However, `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` (`## Preflight and validation` and `## Leaf files`) states `"The completion owner is the standalone issue or the epic, not a nested child issue."`
- **Consequence:** Runtime merge completion in akrogon works as the operator chose (`3b`), so do not undo `3b`; flag it only so handoff preflight does not reject `test-wiring` on a literal `shapes.md` check.

---

## Issue: `test-wiring`

### `test-wiring/verify-pin-unlock`

#### 1. Dedicated single-script pin tests in `verify-aliases.test.ts` are not unlocked for audit leaves
- **Fact:** `brief.md` `## What` and `design.md` `## Leaf architecture` (`Open for the plan`) point only to `"the lane-member and dropped-script cases near 'the verify lane namespace'"`, omitting dedicated single-script pin tests elsewhere in `.claude/hooks/tests/verify-aliases.test.ts`.
- **Evidence:** Read `.claude/hooks/tests/verify-aliases.test.ts` test titles on `main` `a68771f027`:
  - `test('emdash-kit unit and e2e stay in one lane in order')`
  - `test('test:meta-content-coverage is a direct core member reached from no rest lane')`
  - `test('audit-satellite-network halves and sb-hero-first-paint are direct core members')`
  - `test('test:schema-version-bumps is reached exactly once in the framework:verify closure')`
  - `test('every dev-build-emdash test file is run by exactly one script and it is test:emdash-conversion')`
  - `test('each top-level shared-libraries test file is run by exactly one package script')`
  Meanwhile `emdash-test-audit/brief.md` explicitly instructs the worker to `"judge test:e2e:emdash-kit and test:e2e:emdash-conversion"`.
- **Consequence:** If `emdash-test-audit` deletes `test:e2e:emdash-kit` or moves it onto the on-demand list—or if `site-build-test-audit` or `satellite-render-test-audit` drops any of the other pinned scripts—merge verify fails inside `verify-aliases.test.ts` even after `verify-pin-unlock` has merged.
- **Smallest fix:**
  - In `brief.md` `## What`, replace:
    > Narrow the cases in `.claude/hooks/tests/verify-aliases.test.ts` that pin lane names and lane members and that refuse a dropped script whose file stays, and add a short on-demand list the wiring test reads, so a script can leave `framework:verify` while its file stays. Staged-runner behaviour is unchanged.
    with:
    > Narrow the cases in `.claude/hooks/tests/verify-aliases.test.ts` that pin lane names, lane members, or specific script placement (`test:emdash-kit`/`test:e2e:emdash-kit` lane-order pin, `test:meta-content-coverage`, `test:audit-satellite-network:fixtures`/`unit`, `test:sb-hero-first-paint`, `test:schema-version-bumps`, and single-script pins when the script is deleted or on-demand) and that refuse a dropped script whose file stays, and add a short on-demand list the wiring test reads, so a script can leave `framework:verify` while its file stays. Staged-runner behaviour is unchanged.
  - In `design.md` `## Leaf architecture`, replace the `Open for the plan:` line with:
    > Open for the plan: which case titles change across the lane-namespace, lane-member, per-script placement (`emdash-kit unit and e2e stay in one lane in order`, `test:meta-content-coverage`, `audit-satellite-network halves and sb-hero-first-paint`, `test:schema-version-bumps`) and dropped-script cases; keep each relaxation conditional on deletion or presence in the on-demand list.

#### 2. Done-criterion 3 cites `framework:verify` (`merge_checks`) and test cases
- **Fact:** Done-criterion 3 names `framework:verify` and `"existing staged-runner cases pass unchanged"`.
- **Evidence:** `verify-pin-unlock/brief.md` `## Done-criteria` item 3 vs `shapes.md` (`## Leaf files`, `## Preflight and validation`): a done-criterion must not cite a `merge_checks` command or name test cases.
- **Consequence:** Fails `shapes.md` preflight audit.
- **Smallest fix:** In `brief.md` `## Done-criteria`, replace item 3:
  > 3. A red `cheap` stage still stops `framework:verify` and the failing step is still named (existing staged-runner cases pass unchanged).
  with:
  > 3. Running `.claude/hooks/scripts/run-verify-stages.ts` on a scratch staged command where the first stage fails still exits non-zero without starting the second stage and prints the failing step name (scratch run recorded).

#### 3. `readiness.yaml` lacks a proof reaching `.claude/hooks/tests/verify-aliases.test.ts`
- **Fact:** `readiness.yaml` contains only the generic `Test-Change trailer demand` proof; no proof reaches `verify-aliases.test.ts` or `.claude/hooks/scripts/run-verify-stages.ts`.
- **Evidence:** Read `verify-pin-unlock/readiness.yaml`: `proofs` has 1 entry (`Test-Change trailer demand`). `shapes.md` `## Preflight and validation` requires a proof/observation reaching each pre-existing key part a done-criterion rests on.
- **Consequence:** Fails readiness audit for unreached pre-existing key parts.
- **Smallest fix:** Append to `proofs:` in `verify-pin-unlock/readiness.yaml`:
  ```yaml
    - operation: "verify-aliases pins and dropped-script rule read on base"
      command: "read .claude/hooks/tests/verify-aliases.test.ts (runsOnlyDeletedFiles, unwiredNewTests, lane-namespace and per-script placement tests) and .claude/hooks/scripts/run-verify-stages.ts"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "runsOnlyDeletedFiles excuses a dropped script only when every target file is deleted; lane-namespace and single-script placement pins require exact membership"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "read in code on base; scratch edits run at implementation"
      record: "issues/chart/lean-tests/forks/wiring.md"
  ```

---

### `test-wiring/renderer-sweep-trigger`

#### 1. Second frozen-renderer loop in `site-address-binding.test.ts` remains ungated in default verify
- **Fact:** `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` still loops over all earlier frozen renderer directories and hashes every closure file on every `test:render-satellite` (`framework:core-lane-a`) run.
- **Evidence:** Read `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (`describe("criterion 6: the new release exists as a frozen version with recorded expectations")`):
  `const earlier = readdirSync(RENDERERS).filter((name) => name !== NEW_VERSION);` followed by `for (const version of earlier)` hashing every file in `oldClosure.files`. `renderer-sweep-trigger` owns only the new gate script and `test:renderer-expectations`, while `site-address-binding.test.ts` sits in `satellite-render-test-audit`.
- **Consequence:** After `renderer-sweep-trigger` merges, default verify still walks and hashes all earlier frozen renderer versions on every merge, leaving half of `flaky 3a` undone.
- **Smallest fix:**
  - In `renderer-sweep-trigger/brief.md` `## What`, add after the first sentence:
    > Also move the earlier-version closure-hash loop out of `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (`criterion 6`) into the gated frozen sweep while keeping the newest-version (`RENDERER_VERSION`) closure and binding checks in default verify.
  - In `renderer-sweep-trigger/design.md` `## Leaf architecture`, replace the `Owned:` line with:
    > Owned: one new gate script (path open for the plan, under `.claude/skills/dev-render-satellite/` or `.claude/hooks/scripts/`), the `test:renderer-expectations` line and its token in `framework:verify:rest-d`, and splitting the earlier-version closure-hash loop out of `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` into the gated sweep.
  - Add `"renderer-sweep-trigger"` to `satellite-render-test-audit/state.yaml` `blocked-by` (see `satellite-render-test-audit` below) so both leaves cannot edit `site-address-binding.test.ts` concurrently.

#### 2. Done-criterion 5 points its planted binding-defect check at the wrong test
- **Fact:** Criterion 5 claims `"Default verify still builds the newest renderer version through the satellite end-to-end run, and a planted binding defect in the newest version turns it red without the frozen sweep running."`
- **Evidence:** Checked `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`python3` string check): it invokes `render-sites` (building the newest renderer), but contains no `site-address` binding assertions (`'site-address' in rfn` is `False`, `'address' in rfn` is `False`). Site-address binding on `renderers/<RENDERER_VERSION>` is asserted by `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (criteria 1–5 and 7).
- **Consequence:** Planting a site-address binding defect in `renderers/<RENDERER_VERSION>` and running only the satellite end-to-end run (`run-fixture-network.ts` / `homepage-chain-spine.test.ts`) can stay green, making criterion 5 unprovable as worded.
- **Smallest fix:** In `renderer-sweep-trigger/brief.md` `## Done-criteria`, replace item 5 with:
  > 5. Default verify still runs the newest renderer version (`renderers/<RENDERER_VERSION>`) through both the satellite end-to-end run and the newest-version binding checks in `site-address-binding.test.ts`, and a planted site-address binding defect in the newest version turns default verify red without the earlier-version frozen sweep running.

#### 3. `readiness.yaml` lacks a proof reaching `record-expectations.ts`, `runtimes.json`, and `site-address-binding.test.ts`
- **Fact:** `readiness.yaml` has proofs for `AKROGON_BASE` and `Test-Change`, but none reaching `.claude/skills/dev-render-satellite/test/record-expectations.ts`, `runtimes.json`, or `site-address-binding.test.ts`.
- **Evidence:** Read `renderer-sweep-trigger/readiness.yaml`: only 2 proofs (`AKROGON_BASE reaches check runs`, `Test-Change trailer demand`).
- **Consequence:** Fails `shapes.md` `## Preflight and validation` proof coverage for pre-existing key parts.
- **Smallest fix:** Append to `proofs:` in `renderer-sweep-trigger/readiness.yaml`:
  ```yaml
    - operation: "renderer sweep inputs and second frozen-version loop read on base"
      command: "read .claude/skills/dev-render-satellite/test/record-expectations.ts, .claude/skills/dev-render-satellite/test/site-address-binding.test.ts, and one renderers/*/runtimes.json"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "record-expectations.ts reads renderers/ and writes expectations + runtimes.json; site-address-binding.test.ts criterion 6 hashes every earlier frozen renderer version"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "read on base; trigger script tested in scratch during implementation"
      record: "issues/chart/lean-tests/forks/flaky.md"
  ```

---

### `test-wiring/verify-root-collapse`

#### 1. Done-criterion 5 (512 KB check) fails on clean HEAD due to 2 `.test.ts` code files and 3 `issues/chart/` CSVs
- **Fact:** Criterion 5 checks any tracked file over 512 KB under `fixtures/`, `recordings/`, `snapshots/`, `test/`, or `tests/` (excluding only `renderers/`, site images, video, and `unit-outcome` transcripts).
- **Evidence:** Ran `git ls-files -z` on `main` `a68771f027` filtering path segments `(fixtures|recordings|snapshots|test|tests)/` with size `> 512 * 1024`:
  - `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (**745.5 KB**, `.ts` test source code, flagged `C` protected in `deploy-test-audit`).
  - `.claude/skills/write-satellite-content/test/verify-network.test.ts` (**553.8 KB**, `.ts` test source code).
  - `issues/chart/seo-crawl-exports/recordings/modernmedicalfl-2026-10-18-candidates/raw/all_outlinks.csv` (**3,269.7 KB**), `all_inlinks.csv` (**2,718.7 KB**), `contains_structured_data_detailed_report.csv` (**2,666.8 KB**) — inside `issues/chart/`, which `Exclusions: no issues/ edit` forbids touching.
  - Also verified exact count in `unit-outcome`: **3** transcripts exceed 512 KB (`agent-a629eca505705b978.jsonl` 3,682.9 KB, `agent-acf21ccbd100e47ba.jsonl` 2,828.5 KB, `agent-ac070d50caa88a145.jsonl` 1,732.6 KB).
- **Consequence:** Done-criterion 5 cannot pass on the clean tree without either violating `Exclusions: no issues/ edit` or deleting protected `C` test source code `deploy-core.test.ts`.
- **Smallest fix:** In `verify-root-collapse/brief.md` `## Done-criteria`, replace item 5 with:
  > 5. The new size check fails on a planted 600 KB non-code test-data file under `.claude/` or `integrations/` (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`, excluding test source files `*.ts`, `*.tsx`, `*.js`, `*.mjs`, `*.cjs`, `issues/`, and built/deployed assets under `renderers/`, site images, or video) and passes on the tree, where only the 3 walk-control transcripts over 512 KB under `.claude/hooks/tests/fixtures/unit-outcome/` are allowlisted until lean-walk-control.

#### 2. Done-criterion 6 omits half of `cut-rule` D4 (`or that a kept test imports`) and breaks on `run-apply-change-proof.ts`
- **Fact:** Criterion 6 allows a `run-*-proof.ts` only when `"a tracked recording stamp names [it] as its capture command"`, omitting D4's second clause `"or imported by a kept test"`.
- **Evidence:** Checked all 12 tracked `run-*-proof.ts` files on `main` `a68771f027`:
  - `.claude/workflow/scripts/run-apply-change-proof.ts` has **0 recording stamps**, yet is imported by `.claude/hooks/tests/apply-change-recordings.test.ts` (protected in `wait-walk-control`!) and `.claude/hooks/tests/apply-change-proof.test.ts`.
  - `.claude/workflow/scripts/run-docs-identity-proof.ts` (0 stamps) is imported by `.claude/hooks/tests/docs-identity-proof.test.ts`.
  - `.claude/workflow/scripts/run-offer-reservation-proof.ts` (0 stamps) is imported by `.claude/workflow/scripts/check-offer-reservation-proof.test.ts`.
  Compare `forks/cut-rule.md` D4 correction and `shared-workflow-test-audit/brief.md`: `"proof runners named by a recording stamp or imported by a kept test stay outside verify (D4)."`.
- **Consequence:** Because `apply-change-recordings.test.ts` stays untouched until `lean-walk-control`, `run-apply-change-proof.ts` cannot be deleted; criterion 6 fails on the clean tree unless `"or imported by a surviving test"` is accepted.
- **Smallest fix:** In `verify-root-collapse/brief.md` `## Done-criteria`, replace item 6 with:
  > 6. The new proof-runner check fails on a planted unreferenced `run-x-proof.ts` and passes any `run-*-proof.ts` that a tracked recording stamp names as its capture command or that a surviving tracked test file imports (cut-rule D4 correction).

#### 3. Production file `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` will fail Done-criterion 1's wiring check
- **Fact:** `freeze-check.spec.ts` has a `.spec.ts` filename matching test-file discovery, yet it is production upgrade code.
- **Evidence:** Grepped `freeze-check.spec` across tracked files on `main` `a68771f027`: imported by `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` and `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts`.
- **Consequence:** When `emdash-test-audit` keeps `freeze-check.spec.ts` untouched (see `emdash-test-audit` item 2), Done-criterion 1's static wiring check will report it as a tracked test file in no root, serial list, or on-demand list.
- **Smallest fix:** In `verify-root-collapse/design.md` `## Leaf architecture`, append to the `Owned:` paragraph:
  > Exclude production non-test `.spec.ts` modules imported by runtime scripts (`.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts`) in the wiring check's non-test/on-demand list so criterion 1 does not flag them as unwired tests.

#### 4. `brief.md` `What` does not name its 21 `blocked-by` slugs, and Done-criteria 1, 5, 6, 8 cite `checks`/`merge_checks` commands
- **Fact:** `state.yaml` lists 21 `blocked-by` slugs, while `brief.md` says only `"Consumes from every other lean-tests leaf"`. Done-criteria 1, 5, and 6 cite `framework:verify:cheap` (`checks.cheap`, containing checks this leaf itself adds), and item 8 cites `framework:verify` (`merge_checks.verify`).
- **Evidence:** `verify-root-collapse/brief.md` and `state.yaml` vs `shapes.md` (`## Preflight and validation`: `"For each blocked-by edge, brief.md says what this leaf consumes from it"`; `## Leaf files`: `"A done-criterion must not cite a check command from checks or merge_checks, or a check this leaf adds to them"`).
- **Consequence:** Fails `shapes.md` preflight audit.
- **Smallest fix:**
  - In `brief.md` `## What`, replace `"Consumes from every other lean-tests leaf: ..."` with:
    > Consumes from `verify-pin-unlock` the single on-demand list; from `renderer-sweep-trigger` the frozen renderer sweep gate; from `seo-planning-spine-trim`, `client-voice-spine-trim`, `backlink-spine-trim`, `site-build-spine-trim`, `satellite-spine-trim`, `walk-replay-fixture-trim`, and `technical-seo-spine` the trimmed spines, their named kept entries, and trimmed fixture folders; and from `scripted-class-cut`, `emdash-test-audit`, `satellite-chain-test-audit`, `satellite-render-test-audit`, `satellite-plan-test-audit`, `satellite-content-test-audit`, `deploy-test-audit`, `site-build-test-audit`, `hook-guard-test-audit`, `hook-cli-test-audit`, `hook-lane-test-audit`, and `shared-workflow-test-audit` the surviving test files, custom runner commands, serial tags, and trimmed fixtures.
  - In `brief.md` `## Done-criteria`, replace `"The wiring check in framework:verify:cheap"` in item 1 with `"The new static wiring check script (wired into framework:verify:cheap)"` (and apply the item 5 and item 6 replacements above, which invoke the new check scripts directly). In item 8, replace `"full framework:verify wall time"` with `"full merge-verify wall time"` (retaining the `regrowth 2a` timing record with no threshold).

---

## Issue: `kept-spines`

### `kept-spines/seo-planning-spine-trim`

#### 1. `What` and `T3` ignore 13 cross-leaf tests reading `.claude/hooks/tests/fixtures/ia-spine/` (including `wait-n1`, `wait-walk-control`, parallel `site-build-spine-trim`, and unblocked audit leaves)
- **Fact:** `brief.md` says `"trim .claude/hooks/tests/fixtures/ia-spine/ ... to what the kept cases read"`.
- **Evidence:** Grepped `ia-spine` across all 1,000 partitioned test files on `main` `a68771f027`: 14 test files across 8 leaves read `fixtures/ia-spine/`, including:
  - `wait-n1` (untouched by this epic): `.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts`, `.claude/skills/test-audit-live-site/test/plan-audit.test.ts`
  - `wait-walk-control` (untouched by this epic): `.claude/hooks/tests/business-record-lane.test.ts`
  - `site-build-spine-trim` (parallel, no `blocked-by`): `.claude/hooks/tests/media-intake-spine.test.ts`
  - `shared-workflow-test-audit` (not blocked by `seo-planning-spine-trim`): `capture-bench-flags.test.ts`, `page-identity.test.ts`, `meta-row-edits.test.ts`
  - `site-build-test-audit` (not blocked by `seo-planning-spine-trim`): `emit-site-chrome.test.ts`
  - Plus `hook-cli-test-audit` (2) and `hook-lane-test-audit` (3).
- **Consequence:** Trimming `fixtures/ia-spine/` to only what `ia-spine.test.ts` reads breaks `test:audit-live-site`, `business-record-lane.test.ts`, `media-intake-spine.test.ts`, and audit-leaf tests during merge verify.
- **Smallest fix:**
  - In `brief.md` `## What`, replace `"to what the kept cases read"` with `"to what the kept spine cases and every other surviving tracked test reading this folder (including wait-n1, wait-walk-control, and other spines) read"`.
  - In `brief.md` `## Done-criteria` `T3`, replace `"(shown by a deletion run)"` with `"(shown by a deletion run executing every tracked test that reads the owned folder)"`.

#### 2. `readiness.yaml` has no proof reaching pre-existing key parts
- **Fact:** `readiness.yaml` contains only `Test-Change trailer demand`; no proof reaches `ia-spine.test.ts`, `fixtures/ia-spine/`, existing stamp files, or `capture-seo-planning.ts`.
- **Evidence:** Read `seo-planning-spine-trim/readiness.yaml` (1 proof entry).
- **Consequence:** Fails `shapes.md` `## Preflight and validation` proof coverage for pre-existing key parts.
- **Smallest fix:** Append to `proofs:` in `seo-planning-spine-trim/readiness.yaml`:
  ```yaml
    - operation: "ia-spine file, fixture folder, stamps and step-bench capture script verified on base"
      command: "git ls-files .claude/hooks/tests/ia-spine.test.ts .claude/hooks/tests/fixtures/ia-spine"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "spine test, 69.5 MB fixture tree (24 files > 512 KB), and capture-seo-planning.ts exist on base"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "cross-leaf readers verified by static reference scan; full deletion run executed during implementation"
      record: "issues/chart/lean-tests/forks/fixtures.md"
  ```

---

### `kept-spines/client-voice-spine-trim`

#### 1. `What` and `T3` ignore 32 cross-leaf tests reading `.claude/hooks/tests/fixtures/client-voice-spine/`
- **Fact:** `brief.md` says `"trim .claude/hooks/tests/fixtures/client-voice-spine/ ... to what the kept cases read"`.
- **Evidence:** Grepped `client-voice-spine` across all 1,000 partitioned test files on `main` `a68771f027`: 34 test files across 10 leaves read `fixtures/client-voice-spine/`, including:
  - `wait-walk-control` (3 tests): `landing-composition.test.ts`, `record-design-step-timing.test.ts`, `unit-path-authority.test.ts`
  - `site-build-spine-trim` (parallel): `composition-spine.test.ts`
  - Unblocked audit leaves: `deploy-test-audit` (`lens-closure-proof.test.ts`), `satellite-chain-test-audit` (`rework-content-review.test.ts`), `satellite-content-test-audit` (4 tests), `satellite-plan-test-audit` (`artifact-contracts.test.ts`), `shared-workflow-test-audit` (5 tests)
  - Plus `hook-cli-test-audit` (10) and `hook-lane-test-audit` (6).
- **Consequence:** Deleting files not read by `client-voice-spine*.test.ts` breaks `wait-walk-control`, `composition-spine.test.ts`, and 5 unblocked audit leaves in merge verify.
- **Smallest fix:**
  - In `brief.md` `## What`, replace `"to what the kept cases read"` with `"to what the kept spine cases and every other surviving tracked test reading this folder (including wait-walk-control and other spines) read"`.
  - In `brief.md` `## Done-criteria` `T3`, replace `"(shown by a deletion run)"` with `"(shown by a deletion run executing every tracked test that reads the owned folder)"`.

#### 2. `readiness.yaml` has no proof reaching pre-existing key parts
- **Fact:** `readiness.yaml` contains only `Test-Change trailer demand`; no proof reaches `client-voice-spine.test.ts`, `client-voice-spine-adaptations.test.ts`, `fixtures/client-voice-spine/`, or `capture-website.ts`.
- **Evidence:** Read `client-voice-spine-trim/readiness.yaml` (1 proof entry).
- **Consequence:** Fails `shapes.md` `## Preflight and validation`.
- **Smallest fix:** Append to `proofs:` in `client-voice-spine-trim/readiness.yaml`:
  ```yaml
    - operation: "client-voice spine files, fixture folder and capture-website.ts verified on base"
      command: "git ls-files .claude/hooks/tests/client-voice-spine*.test.ts .claude/hooks/tests/fixtures/client-voice-spine"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "both spine tests, 48.8 MB fixture tree (39 files > 512 KB), and capture-website.ts exist on base"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "cross-leaf readers verified by static scan; full deletion run executed during implementation"
      record: "issues/chart/lean-tests/forks/fixtures.md"
  ```

---

### `kept-spines/backlink-spine-trim`

#### 1. `T3` deletion run must include cross-leaf readers in `shared-workflow-test-audit`
- **Fact:** `brief.md` says `"trim .claude/hooks/tests/fixtures/backlink-audit-spine/ ... to what the kept cases read"`.
- **Evidence:** Grepped `backlink-audit-spine` across partitioned tests on `main` `a68771f027`: `.claude/hooks/tests/backlink-capture-seeds.test.ts` and `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts` (both in `shared-workflow-test-audit`) read `fixtures/backlink-audit-spine/`.
- **Consequence:** If `backlink-spine-trim` deletes fixture files those tests read before `shared-workflow-test-audit` audits them, `backlink-spine-trim`'s own merge verify fails.
- **Smallest fix:**
  - In `brief.md` `## What`, replace `"to what the kept cases read"` with `"to what the kept spine cases and any other surviving tracked test reading this folder read"`.
  - In `brief.md` `## Done-criteria` `T3`, replace `"(shown by a deletion run)"` with `"(shown by a deletion run executing every tracked test that reads the owned folder)"`.

#### 2. `T4` is inapplicable boilerplate (no step-bench capture script in `backlink-audit-spine/`)
- **Fact:** `T4` requires keeping every step-bench capture script in the owned folders byte-unchanged and listing their paths, but `.claude/hooks/tests/fixtures/backlink-audit-spine/` has no step-bench capture script.
- **Evidence:** Checked `git ls-files .claude/hooks/tests/fixtures/backlink-audit-spine`: step-bench capture scripts live only in `ia-spine/scripts/capture-seo-planning.ts` and `client-voice-spine/scripts/capture-website.ts`.
- **Consequence:** Implementer wastes verification effort looking for a nonexistent step-bench script and reporting an empty list.
- **Smallest fix:** Replace `T4` in `backlink-spine-trim/brief.md` with:
  > - T4 · Not applicable here (step-bench capture scripts live in `ia-spine` and `client-voice-spine`); no file outside `backlink-audit-spine` is edited.

#### 3. `readiness.yaml` has no proof reaching pre-existing key parts
- **Fact:** `readiness.yaml` contains only `Test-Change trailer demand`.
- **Evidence:** Read `backlink-spine-trim/readiness.yaml` (1 proof entry).
- **Consequence:** Fails `shapes.md` `## Preflight and validation`.
- **Smallest fix:** Append to `proofs:` in `backlink-spine-trim/readiness.yaml`:
  ```yaml
    - operation: "backlink spine, script token and fixture folder verified on base"
      command: "git ls-files .claude/hooks/tests/backlink-audit-spine.test.ts .claude/hooks/tests/fixtures/backlink-audit-spine; inspect package.json test:backlink-audit-spine"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "spine test, package.json script test:backlink-audit-spine, and 11.0 MB fixture tree (5 files > 512 KB) exist on base"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "read on base; deletion run executed during implementation"
      record: "issues/chart/lean-tests/forks/fixtures.md"
  ```

---

### `kept-spines/site-build-spine-trim`

#### 1. `What` falsely claims `mockup-video` and `mockup-bundle` are read only by these spines, omits `csp-spine` (529.9 KB), and ignores cross-leaf readers
- **Fact:** `brief.md` `## What` states `"trim their fixture folders (composition-spine 7.1 MB, schema-spine 3.5 MB) and any fixture folder only these spines read (for example mockup-video, mockup-bundle) to what the kept cases read"`.
- **Evidence:** On `main` `a68771f027`:
  - `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/transcript-child.jsonl` is **529.9 KB (`> 512 KB`)** and is omitted from the parenthetical fixture list.
  - `.claude/hooks/tests/fixtures/mockup-video/` holds **3 `.mp4` files `> 512 KB`** (609.9 KB, 609.9 KB byte-identical duplicate, 535.2 KB) and is read by **5 leaves** (`site-build-spine-trim`, `hook-cli-test-audit` [2], `hook-lane-test-audit` [1], `shared-workflow-test-audit` [`mockup-video-playback.spec.mjs` — NOT blocked by `site-build-spine-trim`!], and `site-build-test-audit` [`playback-probe.test.ts`]).
  - `.claude/hooks/tests/fixtures/mockup-bundle/` is read by **4 leaves** (`site-build-spine-trim`, `hook-cli-test-audit` [3], `hook-lane-test-audit` [3], and `shared-workflow-test-audit` [3 — NOT blocked!]).
  - `composition-spine/` is also read by `client-voice-spine-trim` (parallel!) and `wait-walk-control` (`receiving-contract-draft.test.ts`); `schema-spine/` is also read by `seo-planning-spine-trim` (parallel!), `shared-workflow-test-audit` (`meta-row-edits.test.ts` — NOT blocked!), and `wait-walk-control` (`handoff-resolver.test.ts`, `validate-handoff-schema.test.ts`).
- **Consequence:** Under the literal `"only these spines read"` wording, the implementer skips `mockup-video` (leaving 3 files `> 512 KB` and a byte-identical `.mp4` pair to fail `verify-root-collapse` criterion 5) OR trims `composition-spine`/`schema-spine`/`mockup-video` to only the spines and breaks `wait-walk-control`, parallel spines, or `shared-workflow-test-audit`.
- **Smallest fix:**
  - In `site-build-spine-trim/brief.md` `## What`, replace `"and trim their fixture folders (composition-spine 7.1 MB, schema-spine 3.5 MB) and any fixture folder only these spines read (for example mockup-video, mockup-bundle) to what the kept cases read (fixtures 1a, 2a)."` with:
    > and exclusively own trimming `.claude/hooks/tests/fixtures/composition-spine/` (7.1 MB, 7 files over 512 KB), `schema-spine/` (3.5 MB, 4 files over 512 KB), `csp-spine/` (1 file over 512 KB), `mockup-video/` (3 `.mp4` files over 512 KB including a duplicate pair), and `mockup-bundle/` to what the kept spine cases and every other surviving tracked test reading those folders (including `wait-walk-control`, sibling spines, and `shared-workflow-test-audit`) read (fixtures 1a, 2a).
  - In `brief.md` `## Done-criteria` `T3`, replace `"(shown by a deletion run)"` with `"(shown by a deletion run executing every tracked test that reads the owned folders)"`.
  - Add `"site-build-spine-trim"` to `shared-workflow-test-audit/state.yaml` `blocked-by` (see `shared-workflow-test-audit` item 3).

#### 2. `readiness.yaml` has no proof reaching pre-existing key parts
- **Fact:** `readiness.yaml` contains only `Test-Change trailer demand`.
- **Evidence:** Read `site-build-spine-trim/readiness.yaml` (1 proof entry).
- **Consequence:** Fails `shapes.md` `## Preflight and validation`.
- **Smallest fix:** Append to `proofs:` in `site-build-spine-trim/readiness.yaml`:
  ```yaml
    - operation: "site-build spines, fixture folders, stamps and tokens.yaml verified on base"
      command: "git ls-files .claude/skills/dev-build-astro/test/thin-build.test.ts .claude/hooks/tests/{composition,csp,extract-template-family,family-membership,media-intake,schema}-spine.test.ts .claude/hooks/tests/fixtures/{composition-spine,schema-spine,csp-spine,mockup-video,mockup-bundle}"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "all 7 spine tests, composition-spine/live/design-system/tokens.yaml, 12 stamp files across composition/schema/csp-spine, and 15 files > 512 KB exist on base"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "mockup-video has 0 recording stamps (media asset fixture); deletion run covers all cross-leaf readers"
      record: "issues/chart/lean-tests/forks/fixtures.md"
  ```

---

### `kept-spines/satellite-spine-trim`

#### 1. `What` makes a false binding-defect claim and omits the full path of `run-fixture-network.ts`
- **Fact:** `brief.md` `## What` states `"Trim the satellite spines ... and the runner run-fixture-network.ts ... The newest renderer version stays built here (flaky 3a), proven by a planted binding defect in that version turning it red."`
- **Evidence:** Checked `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` on `main` `a68771f027`: it invokes `render-sites` (building the newest renderer version), but contains zero `site-address` binding assertions (`'site-address' in rfn` is `False`, `'address' in rfn` is `False`). Site-address binding defects in `renderers/<RENDERER_VERSION>` are caught by `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (owned by `satellite-render-test-audit`, with its earlier-version loop moved by `renderer-sweep-trigger`).
- **Consequence:** Implementer cannot prove a planted site-address binding defect against `satellite-review-spine.test.ts` / `homepage-chain-spine.test.ts` / `run-fixture-network.ts` alone.
- **Smallest fix:** In `satellite-spine-trim/brief.md` `## What`, replace `"and the runner run-fixture-network.ts ... The newest renderer version stays built here (flaky 3a), proven by a planted binding defect in that version turning it red."` with:
  > and the runner `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` to the outcomes named in this design, and trim `.claude/workspaces/seo/satellite-network` fixtures these spines read (7.6 MB, including `test/fixture-network/homepage-chain/seed/00-network/dilutor-eligibility.json` at 528.8 KB) to what the kept spine cases and every surviving tracked test reading them (including `satellite-chain-test-audit`, `satellite-content-test-audit`, and `satellite-plan-test-audit`) read (fixtures 1a, 2a). The newest renderer version stays built by the satellite end-to-end run here (flaky 3a), proven by a planted render defect in that version turning the spine red (site-address binding defects stay covered by `site-address-binding.test.ts` in `renderer-sweep-trigger` / `satellite-render-test-audit`).

#### 2. `T3` must keep all 12 audit-leaf readers of `dilutor-eligibility.json` (528.8 KB) green, and `T4` is N/A
- **Fact:** `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/dilutor-eligibility.json` (528.8 KB) is read by 12 test files across `satellite-chain-test-audit` (1), `satellite-content-test-audit` (5), and `satellite-plan-test-audit` (6). Also `.claude/workspaces/seo/satellite-network/` contains no step-bench capture scripts (`T4`).
- **Evidence:** Grepped `dilutor-eligibility.json` across partitioned tests on `main` `a68771f027` (12 files across 3 audit leaves); `git ls-files .claude/workspaces/seo/satellite-network` shows 0 step-bench capture scripts.
- **Consequence:** Trimming `dilutor-eligibility.json` only to what the two spines read breaks merge verify on those 12 tests; `T4` sends the implementer looking for nonexistent step-bench scripts.
- **Smallest fix:**
  - In `brief.md` `## Done-criteria` `T3`, replace `"(shown by a deletion run)"` with `"(shown by a deletion run executing every tracked test that reads the owned folder, including satellite audit tests reading dilutor-eligibility.json)"`.
  - Replace `T4` with:
    > - T4 · Not applicable here (step-bench capture scripts live in `ia-spine` and `client-voice-spine`); no file outside the owned satellite spine and fixture paths is edited.

#### 3. `readiness.yaml` has no proof reaching pre-existing key parts
- **Fact:** `readiness.yaml` contains only `Test-Change trailer demand`.
- **Evidence:** Read `satellite-spine-trim/readiness.yaml` (1 proof entry).
- **Consequence:** Fails `shapes.md` `## Preflight and validation`.
- **Smallest fix:** Append to `proofs:` in `satellite-spine-trim/readiness.yaml`:
  ```yaml
    - operation: "satellite spines, runner, fixture tree and stamps verified on base"
      command: "git ls-files .claude/hooks/tests/satellite-review-spine.test.ts .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts .claude/workspaces/seo/satellite-network/test"
      identity: "operator local checkout, akrogon dbd2bc02"
      target: "framework main checkout, main a68771f027"
      version: "Bun 1.4.5, main a68771f027"
      date: "2026-12-04"
      result: "both spines, run-fixture-network.ts, 3 stamp files, and 1 file > 512 KB (dilutor-eligibility.json, 528.8 KB) exist on base"
      cleanup: "none needed (read-only or scratch folder removed)"
      limits: "read on base; deletion run covers all 12 cross-leaf readers"
      record: "issues/chart/lean-tests/forks/fixtures.md"
  ```

---

### `kept-spines/walk-replay-fixture-trim`

#### 1. Done-criterion 2 covers only walk-control replay tests, omitting 5 other tracked tests that read `fixtures/unit-outcome/`
- **Fact:** Done-criterion 2 says `"Every walk-control replay test that reads this folder passes before and after with the same per-case output, recorded; no replay test file changes."`
- **Evidence:** Grepped `fixtures/unit-outcome` across all 1,000 partitioned tests on `main` `a68771f027`: in addition to `unit-outcome-spine.test.ts` (`wait-walk-control`), 5 non-walk-control tests reference `fixtures/unit-outcome`: `.claude/hooks/tests/satellite-review-spine.test.ts` (`satellite-spine-trim`, parallel), `.claude/hooks/tests/rendered-review-case-labels.test.ts` (`hook-lane-test-audit`), `.claude/hooks/tests/removal-pins.test.ts` (`hook-cli-test-audit`), `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` (`satellite-render-test-audit`), and `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (`shared-workflow-test-audit`). Also note exact count of retained transcripts over 512 KB is **3**.
- **Consequence:** Deleting a file under `fixtures/unit-outcome/` after checking only walk-control replay tests can break `satellite-review-spine.test.ts` or `photo-carry.test.ts` during merge verify.
- **Smallest fix:** In `walk-replay-fixture-trim/brief.md` `## Done-criteria`, replace item 2 with:
  > 2. Every walk-control replay test and every other surviving tracked test that reads `.claude/hooks/tests/fixtures/unit-outcome/` (`satellite-review-spine.test.ts`, `photo-carry.test.ts`, `rendered-review-case-labels.test.ts`, `removal-pins.test.ts`, `check-unit-outcome-proof.test.ts`) passes before and after with the same per-case output, recorded; no test file changes.

---

### `kept-spines/technical-seo-spine`

#### 1. `What` understates the count of files over 512 KB (11 on HEAD, not 9)
- **Fact:** `brief.md` `## What` states `"trim test-audit-technical-seo/kit/fixtures/ and .claude/hooks/tests/fixtures/technical-seo-crawl/ (16.7 MB, 9 files over 512 KB)"`.
- **Evidence:** Ran `git ls-files -z` size check on `main` `a68771f027`: `.claude/skills/test-audit-technical-seo/kit/fixtures/` holds **9** files `> 512 KB` (max 3,269.7 KB) AND `.claude/hooks/tests/fixtures/technical-seo-crawl/` holds **2** more (`all_outlinks.csv` 547.9 KB, `all_inlinks.csv` 543.1 KB) = **11 files over 512 KB** total. Also verified `.claude/hooks/tests/validate-handoff-schema.test.ts` (`wait-walk-control`) reads `fixtures/technical-seo-crawl/`.
- **Consequence:** An implementer stopping after trimming the 9 files in `kit/fixtures/` leaves the 2 CSVs in `technical-seo-crawl/` above 512 KB, tripping criterion 3 and `verify-root-collapse` criterion 5.
- **Smallest fix:** In `technical-seo-spine/brief.md` `## What` (and `kept-spines/ISSUE.md`), replace `"(16.7 MB, 9 files over 512 KB)"` with `"(16.7 MB, 11 files over 512 KB: 9 in kit/fixtures/ and 2 in technical-seo-crawl/)"`, and in `brief.md` `## Done-criteria` item 3 add `"(including wait-walk-control's validate-handoff-schema.test.ts)"` after `"no file no test reads"`.

---

## Issue: `test-cuts`

### `test-cuts/scripted-class-cut`

#### 1. Done-criteria 1, 2, and 3 violate `shapes.md` (`## Leaf files` and `## Preflight and validation`)
- **Fact:** Item 1 names a test count (`"The 35 approved files"`), item 2 names a specific test file (`"for blueprint-team-record.test.ts"`), and item 3 cites a `checks` command (`"framework:verify:cheap passes on the leaf head"`).
- **Evidence:** `scripted-class-cut/brief.md` `## Done-criteria` items 1–3 vs `shapes.md` (`## Preflight and validation`: `"the audit refuses a criterion naming a test file, assertion or test count"`; `## Leaf files`: `"A done-criterion must not cite a check command from checks or merge_checks"`).
- **Consequence:** Fails `shapes.md` preflight audit.
- **Smallest fix:**
  - In `scripted-class-cut/brief.md` `## Done-criteria`, replace items 1–3 with:
    > 1. Every file in the operator-approved class list (`design.md` `### Approved files`) that still matches its class predicate is gone, together with every script line that ran only those files (`test:residue-close-docs`) and every fixture only they read (deletion run recorded); no other test file is deleted or edited.
    > 2. The implementation report holds one ledger per class (P1, P2, P3): the failure each class could catch, what run-time guard or kept test still catches it (per `## Leaf architecture`), and the accepted gap.
    > 3. `bun run hooks:typecheck` passes on the leaf head, showing that no surviving hook or workflow file still imports a deleted proof runner.
  - In `scripted-class-cut/design.md` `## Leaf architecture`, add one sentence after the `Class predicates` paragraph:
    > Ledger note: for `.claude/hooks/tests/blueprint-team-record.test.ts`, record the run-time halt `MISSING_BUSINESS_DATA: team` as the catcher.

---

### `test-cuts/emdash-test-audit`

#### 1. Direct `A4` vs `A5` contradiction on 3 files (`R+C` and `R2` + protected spine)
- **Fact:** `A4` requires `"Protected files are byte-unchanged: files flagged C below, kept spines..."` and `What` states `"The emdash spine dev-build-emdash/test/spine.test.ts is protected."` Meanwhile `A5` requires `"Each file flagged R below is handled first: deleted under A2, or its cause named and fixed..."`.
- **Evidence:** Read `emdash-test-audit/design.md` `### Owned test files`:
  - `.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts` — flagged `R7 C`
  - `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` — flagged `R1 C`
  - `.claude/skills/dev-build-emdash/test/spine.test.ts` — flagged `R2` AND declared protected in `What`
- **Consequence:** No diff can satisfy both `A4` (byte-unchanged) and `A5` (fix the flake cause) on these 3 files.
- **Smallest fix:** In `emdash-test-audit/brief.md` `## Done-criteria`, replace `A4` with:
  > - A4 · Protected files are never deleted: files flagged C below, kept spines (`dev-build-emdash/test/spine.test.ts`), walk-control replays and tests, step-bench files (`.claude/workflow/scripts/lib/session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts` and the inputs they read), and the renderer sweep files. A protected file that is also flagged R may be edited solely to fix its flake cause under A5 (never deleted); every other protected file stays byte-unchanged.

#### 2. Production file `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` is listed as an auditable `U` test file
- **Fact:** `freeze-check.spec.ts` is listed in `### Owned test files` flagged `U` (unrun by verify), with no warning that it is production upgrade code.
- **Evidence:** Grepped `freeze-check.spec` across tracked files on `main` `a68771f027`: imported by `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`, `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts`, and `.claude/skills/dev-build-emdash/test/upgrade.test.ts`. Confirmed present in `emdash-test-audit/design.md` (`partition.json` `members["emdash-test-audit"]`).
- **Consequence:** An implementer auditing `U` files deletes `freeze-check.spec.ts`, breaking production emdash upgrades (`run-upgrade.ts`) and `upgrade.test.ts`.
- **Smallest fix:**
  - Remove `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` from `partition.py` / `emdash-test-audit/design.md` `### Owned test files` (updating count in `brief.md` and `test-cuts/ISSUE.md` from 99 to 98 files).
  - Append to `Exclusions:` in `emdash-test-audit/design.md` `## Leaf architecture`:
    > production `.spec.ts` runtime modules (`.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts`, imported by `run-upgrade.ts` and `upgrade-plan.ts`).

---

### `test-cuts/satellite-chain-test-audit`

#### 1. Direct `A4` vs `A5` contradiction on 5 `R+C` files
- **Fact:** `A4` requires `C`-flagged files to remain byte-unchanged while `A5` requires fixing every `R`-flagged file.
- **Evidence:** Read `satellite-chain-test-audit/design.md` `### Owned test files`:
  - `.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` — `R9 C`
  - `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — `R3 C`
  - `.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` — `R2 C`
  - `.claude/workspaces/seo/satellite-network/test/chain-evidence-replay.test.ts` — `R1 C`
  - `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` — `R1 C`
  Moreover `brief.md` `## What` specifically calls out `chain-recorded-audit.test.ts` (`9 rescue events`) as priority flake work.
- **Consequence:** Impossible to satisfy both `A4` and `A5` on these 5 files.
- **Smallest fix:** In `satellite-chain-test-audit/brief.md` `## Done-criteria`, replace `A4` with:
  > - A4 · Protected files are never deleted: files flagged C below, kept spines, walk-control replays and tests, step-bench files (`.claude/workflow/scripts/lib/session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts` and the inputs they read), and the renderer sweep files. A protected file that is also flagged R may be edited solely to fix its flake cause under A5 (never deleted); every other protected file stays byte-unchanged.

---

### `test-cuts/satellite-render-test-audit`

#### 1. Missing `blocked-by: ["renderer-sweep-trigger"]` and missing protection for newest-version binding cases in `site-address-binding.test.ts`
- **Fact:** `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` sits in `satellite-render-test-audit`'s `### Owned test files` with no `C` flag and no `blocked-by` edge to `renderer-sweep-trigger`.
- **Evidence:** Checked `satellite-render-test-audit/state.yaml` (`blocked-by: ["scripted-class-cut", "verify-pin-unlock", "satellite-spine-trim"]`) and `site-address-binding.test.ts` (contains both the earlier-version closure-hash loop that `renderer-sweep-trigger` must split into the gated sweep AND the newest-version `NEW_VERSION` site-address binding checks that default verify must keep per `flaky 3a`).
- **Consequence:** Parallel edits to `site-address-binding.test.ts` conflict with `renderer-sweep-trigger`, and `satellite-render-test-audit` could delete the newest-version binding tests that `renderer-sweep-trigger` criterion 5 relies on.
- **Smallest fix:**
  - In `satellite-render-test-audit/state.yaml`, add `- "renderer-sweep-trigger"` to `blocked-by`.
  - In `satellite-render-test-audit/brief.md` `## What`, replace `"Also: frozen renderers and their pins stay (split 3a)."` with:
    > Also: frozen renderers, their pins, and the newest-version (`RENDERER_VERSION`) site-address binding cases in `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` stay (split 3a, flaky 3a). Consumes from `renderer-sweep-trigger` the split of the earlier-version closure-hash loop out of `site-address-binding.test.ts` into the gated sweep.

---

### `test-cuts/satellite-plan-test-audit`

no change

---

### `test-cuts/satellite-content-test-audit`

no change

---

### `test-cuts/deploy-test-audit`

#### 1. Direct `A4` vs `A5` contradiction on 3 `R+C` files
- **Fact:** `A4` requires `C`-flagged files to remain byte-unchanged while `A5` requires fixing every `R`-flagged file.
- **Evidence:** Read `deploy-test-audit/design.md` `### Owned test files`:
  - `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `R11 C`
  - `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` — `R6 C`
  - `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` — `R2 C`
- **Consequence:** Impossible to satisfy both `A4` and `A5` on these 3 files.
- **Smallest fix:** In `deploy-test-audit/brief.md` `## Done-criteria`, replace `A4` with:
  > - A4 · Protected files are never deleted: files flagged C below, kept spines, walk-control replays and tests, step-bench files (`.claude/workflow/scripts/lib/session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts` and the inputs they read), and the renderer sweep files. A protected file that is also flagged R may be edited solely to fix its flake cause under A5 (never deleted); every other protected file stays byte-unchanged.

#### 2. `What` omits `pagespeed/recorded-psi-200.json` (761.2 KB) and omits cross-leaf readers of `dataforseo/locations-us.json` (9.7 MB)
- **Fact:** `brief.md` names `integrations/tests/fixtures/dataforseo` (15.5 MB) to trim, omitting `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` (761.2 KB) and omitting that `locations-us.json` is read outside `deploy-test-audit`.
- **Evidence:** Checked on `main` `a68771f027`:
  - `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` is **761.2 KB (`> 512 KB`)**, read by `integrations/tests/pagespeed.test.ts` (owned by `deploy-test-audit`).
  - `integrations/tests/fixtures/dataforseo/locations-us.json` (9,683.8 KB) is read not only by `integrations/tests/dataforseo.test.ts`, but also by `seo-planning-spine-trim` (`ia-spine.test.ts`), `hook-lane-test-audit` (`business-facts-check.test.ts`, `trust-facts.test.ts`), `wait-n1` (`live-site-audit-e2e.test.ts`, `plan-audit.test.ts`), and `wait-walk-control` (`business-record-lane.test.ts`).
- **Consequence:** Leaving `recorded-psi-200.json` untrimmed fails `verify-root-collapse` criterion 5; trimming `locations-us.json` against only `deploy-test-audit` tests breaks `wait-n1`, `wait-walk-control`, `ia-spine.test.ts`, and `hook-lane-test-audit`.
- **Smallest fix:** In `deploy-test-audit/brief.md` `## What`, replace `"trim integrations/tests/fixtures/dataforseo (15.5 MB) to the rows consuming scripts read;"` with:
  > trim `integrations/tests/fixtures/dataforseo/` (15.5 MB, keeping rows read by every surviving tracked test including `ia-spine.test.ts`, `business-facts-check.test.ts`, `trust-facts.test.ts`, `wait-n1` `test-audit-live-site`, and `wait-walk-control` `business-record-lane.test.ts`) and `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` (761.2 KB) so every file stays under 512 KB;

#### 3. Double-claimed `package.json` runner lines with `hook-lane-test-audit`
- **Fact:** `deploy-test-audit/design.md` `## Leaf architecture` claims `"the package.json lines that run only them or the custom runners whose script path lies in these folders"`, which includes `test:cf-domain-purchase:fixtures` (`.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`) and the first command of `test:lens-connector` (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`), both explicitly claimed by `hook-lane-test-audit/brief.md`.
- **Evidence:** Compared `deploy-test-audit/design.md` `## Leaf architecture`, `hook-lane-test-audit/brief.md` `## What`, and `package.json` scripts.
- **Consequence:** Two parallel audit leaves can make conflicting verdicts and edits to the same `package.json` keys.
- **Smallest fix:** Append to `Exclusions:` in `deploy-test-audit/design.md` `## Leaf architecture`:
  > runner double-run script lines owned by `hook-lane-test-audit` (`test:cf-domain-purchase:fixtures` and the fixture-verifier half of `test:lens-connector`); `.claude/workflow/scripts/recordings/variant-count-proofs/` (owned by `hook-cli-test-audit`).

---

### `test-cuts/site-build-test-audit`

#### 1. Unmentioned `>512 KB` fixture `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg` (557.1 KB)
- **Fact:** `brief.md` `## What` names `sitemap/social-oversize/dist/og-image.jpg` (9.9 MB) to shrink/generate at run time, omitting `hero.jpg` (557.1 KB) inside `dev-build-astro/test/remote-image/`.
- **Evidence:** Checked on `main` `a68771f027`: `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg` is **557.1 KB (`> 512 KB`)**, used by custom runner `test:remote-image` (`node .claude/skills/dev-build-astro/test/remote-image/run.js`, which is a custom runner not listed in `### Owned test files`).
- **Consequence:** If untouched, `hero.jpg` exceeds 512 KB and fails `verify-root-collapse` criterion 5.
- **Smallest fix:** In `site-build-test-audit/brief.md` `## What`, replace `"make the 9.9 MB sitemap/social-oversize/dist/og-image.jpg at run time with the 8 MB rule still refusing it."` with:
  > make the 9.9 MB `sitemap/social-oversize/dist/og-image.jpg` at run time with the 8 MB rule still refusing it, and shrink or generate `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg` (557.1 KB, read by `test:remote-image`) below 512 KB.

#### 2. Double-claimed runner line `test:script-execution-gate` and shared `>512 KB` fixture exclusions
- **Fact:** `site-build-test-audit/design.md` claims all custom runners in its folders, colliding with `hook-lane-test-audit` on `test:script-execution-gate` (`node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test`). Its tests also read shared `>512 KB` folders `finished-site-review/`, `declared-surfaces/`, and `variant-count-proofs/`.
- **Evidence:** Compared `site-build-test-audit/design.md`, `hook-lane-test-audit/brief.md`, and cross-leaf reader scan on `main` `a68771f027`.
- **Consequence:** Parallel edits to `package.json` (`test:script-execution-gate`) or shared fixture folders conflict across leaves.
- **Smallest fix:** Append to `Exclusions:` in `site-build-test-audit/design.md` `## Leaf architecture`:
  > `test:script-execution-gate` (runner double-run owned by `hook-lane-test-audit`); shared fixture folders trimmed exclusively by other leaves (`finished-site-review/` by `hook-lane-test-audit`, `declared-surfaces/` by `shared-workflow-test-audit`, `workflow/scripts/recordings/variant-count-proofs/` by `hook-cli-test-audit`).

---

### `test-cuts/hook-guard-test-audit`

#### 1. `.claude/hooks/tests/unit-verdict-blocks.test.ts` is promised a cause fix in `What` but missing from `### Owned test files`
- **Fact:** `brief.md` `## What` states `"`unit-verdict-blocks.test.ts` (8 rescues, otherwise walk-control) gets a cause fix only, no delete verdict"`, yet `unit-verdict-blocks.test.ts` is absent from `### Owned test files` while `## Leaf architecture` states `"A file outside the list is not edited."`
- **Evidence:** Checked `partition.json` and `hook-guard-test-audit/design.md`: `.claude/hooks/tests/unit-verdict-blocks.test.ts` is assigned to `wait-walk-control` (`mentioned in hook-guard-test-audit: brief=True, design=False`).
- **Consequence:** Either the implementer obeys `"A file outside the list is not edited"` and leaves an 8-rescue flaky test unfixed, or violates `## Leaf architecture` ownership rules.
- **Smallest fix:**
  - Move `.claude/hooks/tests/unit-verdict-blocks.test.ts` out of `wait-walk-control` in `partition.py` into `hook-guard-test-audit`'s `### Owned test files` list, tagged `R8 (cause-fix only, no delete verdict)` (updating `brief.md` and `test-cuts/ISSUE.md` file count from 76 to 77).
  - In `hook-guard-test-audit/design.md` `## Leaf architecture`, replace `"Owned: the files listed below..."` with:
    > Owned: the files listed below (with `.claude/hooks/tests/unit-verdict-blocks.test.ts` eligible for flake cause-fix only, never deleted), their exclusive fixtures plus shared fixture folders `.claude/hooks/tests/fixtures/context-delivery/` and `.claude/hooks/tests/fixtures/video-intake/` (trimmed below 512 KB while keeping all cross-leaf readers including `wait-walk-control` passing), and the `package.json` lines that run only them or the custom runners whose script path lies in these folders. A file outside the list is not edited.

#### 2. Contradiction with `hook-lane-test-audit` over `skills:scan` and `scan-skill-shape.test.ts`, plus shared fixture ownership
- **Fact:** `hook-guard-test-audit` owns `.claude/hooks/tests/scan-skill-shape.test.ts` and states `"the four scans (skills:scan, sections:scan, mojibake, context loading) are objective checks and stay"`, while `hook-lane-test-audit` claims `skills:scan` and `scan-skill-shape.test.ts` as a removable runner double run. Also `context-delivery/` (913.2 KB, read by 5 leaves including 11 `wait-walk-control` tests) and `video-intake/` (2 files `> 512 KB`: 657.9 KB, 612.2 KB, read by 5 leaves including 3 `wait-walk-control` tests) have no single designated trim owner.
- **Evidence:** Verified `scan-skill-shape.test.ts` is in `partition.json` `members["hook-guard-test-audit"]`; compared `hook-guard-test-audit/brief.md` vs `hook-lane-test-audit/brief.md`; cross-leaf reader scan on `main` `a68771f027`.
- **Consequence:** Conflicting edits on `skills:scan` / `scan-skill-shape.test.ts`, and parallel fixture conflicts (or untrimmed `>512 KB` files breaking `verify-root-collapse` criterion 5).
- **Smallest fix:** Remove `skills:scan` and `scan-skill-shape.test.ts` from `hook-lane-test-audit` (see `hook-lane-test-audit` item 2), keep `hook-guard-test-audit`'s `Owned:` update above for `context-delivery/` and `video-intake/`, and add `internal-gate-function/` (`hook-cli-test-audit`) to `hook-guard-test-audit`'s `Exclusions:`.

---

### `test-cuts/hook-cli-test-audit`

#### 1. `.claude/hooks/tests/removal-pins.test.ts` is owned here while `shared-workflow-test-audit` claims it alongside `run-formspark-build-wiring-proof.ts`
- **Fact:** `shared-workflow-test-audit/brief.md` says `removal-pins.test.ts` (`reads the runner`) is judged in `shared-workflow-test-audit`, yet `removal-pins.test.ts` is listed in `hook-cli-test-audit/design.md` `### Owned test files`.
- **Evidence:** Checked `partition.json` and all 22 drafts: `.claude/hooks/tests/removal-pins.test.ts` is in `hook-cli-test-audit` (`brief=False, design=True`) and mentioned in `shared-workflow-test-audit` (`brief=True, design=False`). Both leaves declare `"A file outside the list is not edited."`
- **Consequence:** If `shared-workflow-test-audit` deletes `run-formspark-build-wiring-proof.ts` without editing `removal-pins.test.ts`, `removal-pins.test.ts` fails in merge verify; if both leaves edit it, they collide.
- **Smallest fix:** Move `.claude/hooks/tests/removal-pins.test.ts` out of `partition.py` / `hook-cli-test-audit/design.md` `### Owned test files` (updating count in `brief.md` and `test-cuts/ISSUE.md` from 100 to 99) into `shared-workflow-test-audit/design.md` `### Owned test files`.

#### 2. Designate explicit single ownership for shared `>512 KB` fixture folders read here
- **Fact:** `hook-cli-test-audit` tests read 7 shared `>512 KB` folders (`internal-gate-function`, `keyword-intent`, `workflow/scripts/recordings/variant-count-proofs`, `finished-site-review`, `context-delivery`, `declared-surfaces`, `video-intake`, `shape-inline-trace`), with no single trim owner declared on any of them.
- **Evidence:** Cross-leaf reader scan on `main` `a68771f027`:
  - `internal-gate-function/` (875.7 KB, 706.8 KB): read by `hook-cli` (2), `hook-guard` (1), `shared-workflow` (1), `wait-walk-control` (1).
  - `keyword-intent/` (746.9 KB): read by `hook-cli` (1), `seo-planning-spine-trim` (1), `shared-workflow` (1), `wait-walk-control` (1).
  - `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/transcripts/review-child.jsonl` (670.2 KB): folder read by `hook-cli` (4 tests incl. `variant-count-proofs.test.ts`), `deploy-test-audit` (1), `site-build-test-audit` (1).
- **Consequence:** Parallel fixture edits collide or leave `>512 KB` files untrimmed, failing `verify-root-collapse` criterion 5.
- **Smallest fix:** In `hook-cli-test-audit/design.md` `## Leaf architecture`:
  - Add to `Owned:`:
    > Exclusively owns trimming shared fixture folders `.claude/hooks/tests/fixtures/internal-gate-function/` (2 files over 512 KB), `.claude/hooks/tests/fixtures/keyword-intent/` (1 file over 512 KB), and `.claude/workflow/scripts/recordings/variant-count-proofs/` (1 file over 512 KB) below 512 KB while keeping every cross-leaf reader (including `wait-walk-control`, `seo-planning-spine-trim`, `deploy-test-audit`, `site-build-test-audit`, and `shared-workflow-test-audit`) passing.
  - Add to `Exclusions:`:
    > shared fixture folders owned by other leaves (`finished-site-review/` by `hook-lane-test-audit`; `context-delivery/` and `video-intake/` by `hook-guard-test-audit`; `declared-surfaces/` and `shape-inline-trace/` by `shared-workflow-test-audit`).

---

### `test-cuts/hook-lane-test-audit`

#### 1. Direct `A4` vs `A5` contradiction on `fixture-weave-recorder-repair.test.ts` (`R2 C`)
- **Fact:** `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` is flagged `R2 C`, simultaneously protected byte-unchanged by `A4` and required to be fixed by `A5`.
- **Evidence:** Read `hook-lane-test-audit/design.md` `### Owned test files`: ``- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` (906 lines, 13 cases) R2 C``.
- **Consequence:** Impossible to satisfy both `A4` and `A5`.
- **Smallest fix:** In `hook-lane-test-audit/brief.md` `## Done-criteria`, replace `A4` with:
  > - A4 · Protected files are never deleted: files flagged C below, kept spines, walk-control replays and tests, step-bench files (`.claude/workflow/scripts/lib/session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts` and the inputs they read), and the renderer sweep files. A protected file that is also flagged R may be edited solely to fix its flake cause under A5 (never deleted); every other protected file stays byte-unchanged.

#### 2. Runner double-run list contradicts `hook-guard-test-audit` on `skills:scan` and reaches 2 test files owned by other leaves
- **Fact:** `brief.md` `## What` claims 8 runner double runs including `skills:scan` (citing `scan-skill-shape.test.ts`) and `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`.
- **Evidence:** Checked `partition.json` on `main` `a68771f027`:
  - `.claude/hooks/tests/scan-skill-shape.test.ts` is in **`hook-guard-test-audit`**, whose `brief.md` explicitly states `"the four scans (skills:scan, sections:scan, mojibake, context loading) are objective checks and stay"` (`signposts 4a`).
  - `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` is in **`shared-workflow-test-audit`**, NOT `hook-lane-test-audit`.
  - The remaining 6 runner script lines sit in folders of `site-build-test-audit` (`test:script-execution-gate`), `deploy-test-audit` (`test:cf-domain-purchase:fixtures`, fixture half of `test:lens-connector`), and `shared-workflow-test-audit` (`validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog`, `test:satellite-network-blueprint`).
- **Consequence:** `hook-lane-test-audit` cannot edit `scan-skill-shape.test.ts` or `verify-fixtures.test.ts` (`"A file outside the list is not edited"`), contradicts `hook-guard-test-audit` on `skills:scan`, and races with three other audit leaves on the 6 `package.json` keys.
- **Smallest fix:** In `hook-lane-test-audit/brief.md` `## What`, replace the `"Also owns the runner double runs..."` sentence with:
  > Also exclusively owns the 6 cross-area runner double-run script lines (cut-rule correction, B2): `test:script-execution-gate`, `validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog`, `test:cf-domain-purchase:fixtures`, `test:satellite-network-blueprint`, and the fixture-verifier first command of `test:lens-connector`; each second run sits in `scratch-root-inventory.test.ts` or `scratch-writer-isolation.test.ts` (owned here); a script line goes only with the hygiene case kept and protected as its only run. (`skills:scan` stays as an objective check per `hook-guard-test-audit`; `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` is judged in `shared-workflow-test-audit`.)
  (Paired with the matching exclusions added to `deploy-test-audit`, `site-build-test-audit`, and `shared-workflow-test-audit`.)

#### 3. Explicitly assign `>512 KB` folders `url-rule-local/`, `url-rule-national/`, and shared `finished-site-review/`
- **Fact:** `url-rule-local/` (580.5 KB) and `url-rule-national/` (605.0 KB) are read only by `url-rule.test.ts` (owned here) yet unmentioned; `finished-site-review/` (2 files `> 512 KB`: 2,566.9 KB, 2,229.0 KB) is read by 4 leaves (`hook-lane`, `hook-cli`, `site-build-test-audit`, `wait-walk-control`) with no single owner.
- **Evidence:** Cross-leaf reader scan and size check on `main` `a68771f027`.
- **Consequence:** Untrimmed `>512 KB` files fail `verify-root-collapse` criterion 5, or parallel leaves collide on `finished-site-review/` and `video-intake/`.
- **Smallest fix:** In `hook-lane-test-audit/design.md` `## Leaf architecture`:
  - Add to `Owned:`:
    > Exclusively owns trimming `.claude/hooks/tests/fixtures/url-rule-local/` (580.5 KB), `.claude/hooks/tests/fixtures/url-rule-national/` (605.0 KB), and shared `.claude/hooks/tests/fixtures/finished-site-review/` (2 files over 512 KB, keeping all cross-leaf readers including `hook-cli-test-audit`, `site-build-test-audit`, and `wait-walk-control`'s `validate-handoff-schema.test.ts` passing) below 512 KB.
  - Add to `Exclusions:`:
    > `video-intake/` (owned by `hook-guard-test-audit`).

---

### `test-cuts/shared-workflow-test-audit`

#### 1. `removal-pins.test.ts` is claimed in `What` but missing from `### Owned test files`
- **Fact:** `brief.md` `## What` states `"and removal-pins.test.ts (reads the runner) are judged here under the cut rule (kept-set 2a)"`, yet `removal-pins.test.ts` is absent from `### Owned test files` (it sits in `hook-cli-test-audit`) while `## Leaf architecture` forbids editing any file outside the list.
- **Evidence:** Checked `partition.json` and `shared-workflow-test-audit/design.md`: `removal-pins.test.ts` is in `hook-cli-test-audit`, not `shared-workflow-test-audit`.
- **Consequence:** Deleting `run-formspark-build-wiring-proof.ts` without updating or deleting `removal-pins.test.ts` breaks `removal-pins.test.ts` in merge verify.
- **Smallest fix:** Move `.claude/hooks/tests/removal-pins.test.ts` into `shared-workflow-test-audit/design.md` `### Owned test files` (and `partition.py`, updating count in `brief.md` and `test-cuts/ISSUE.md` from 94 to 95).

#### 2. Remaining non-P2 `run-*-proof.ts` runners lack explicit deletion ownership under D4
- **Fact:** `brief.md` names `run-formspark-build-wiring-proof.ts`, but 6 other non-P2 `run-*-proof.ts` runners exist on HEAD (`run-apply-change-proof.ts`, `run-docs-identity-proof.ts`, `run-offer-reservation-proof.ts`, `run-internal-gate-function-proof.ts`, `run-residue-triage-proof.ts`, `run-unit-outcome-proof.ts`) and are mentioned in no leaf's `Owned` section.
- **Evidence:** Checked all 12 `run-*-proof.ts` files on `main` `a68771f027`:
  - `run-docs-identity-proof.ts` (0 stamps) is imported ONLY by `docs-identity-proof.test.ts` (owned by `shared-workflow-test-audit`).
  - `run-offer-reservation-proof.ts` (0 stamps) is imported ONLY by `check-offer-reservation-proof.test.ts` (owned by `shared-workflow-test-audit`).
  - `run-apply-change-proof.ts` (0 stamps) is imported by `apply-change-proof.test.ts` (here) AND protected `apply-change-recordings.test.ts` (`wait-walk-control`) -> must stay under D4.
  - `run-internal-gate-function-proof.ts`, `run-residue-triage-proof.ts`, `run-unit-outcome-proof.ts`, and `run-excluded-worker-proof.ts` are named by tracked recording stamps -> stay under D4 unless all stamps and callers go.
- **Consequence:** If `shared-workflow-test-audit` deletes `docs-identity-proof.test.ts` or `check-offer-reservation-proof.test.ts` without deleting its zero-stamp runner, `verify-root-collapse` criterion 6 fails on an unreferenced `run-*-proof.ts`.
- **Smallest fix:** In `shared-workflow-test-audit/brief.md` `## What`, replace `"proof runners named by a recording stamp or imported by a kept test stay outside verify (D4)."` with:
  > owns cleanup of the remaining non-P2 `.claude/workflow/scripts/run-*-proof.ts` runners: delete any runner (`run-formspark-build-wiring-proof.ts`, `run-docs-identity-proof.ts`, `run-offer-reservation-proof.ts`, etc.) once neither a tracked recording stamp nor a surviving tracked test references it; any runner named by a tracked recording stamp or imported by a surviving test (including `wait-walk-control`'s `apply-change-recordings.test.ts` importing `run-apply-change-proof.ts`) stays outside verify (D4).

#### 3. Missing `blocked-by: ["site-build-spine-trim"]`
- **Fact:** `shared-workflow-test-audit` tests read `fixtures/mockup-video/` (`mockup-video-playback.spec.mjs`), `fixtures/mockup-bundle/` (3 tests), and `fixtures/schema-spine/` (`meta-row-edits.test.ts`), all owned and trimmed by `site-build-spine-trim`, yet `state.yaml` does not list `site-build-spine-trim` in `blocked-by`.
- **Evidence:** Checked `shared-workflow-test-audit/state.yaml` (`blocked-by: ["scripted-class-cut", "verify-pin-unlock", "backlink-spine-trim", "technical-seo-spine"]`) and cross-leaf reader scan on `main` `a68771f027`.
- **Consequence:** Parallel edits/deletions against `site-build-spine-trim`'s fixture trims can clash or rely on untrimmed spine outcomes.
- **Smallest fix:** Add `- "site-build-spine-trim"` to `shared-workflow-test-audit/state.yaml` `blocked-by`, and add `site-build-spine-trim` to the `"Consumes from ..."` list in `shared-workflow-test-audit/brief.md` `## What`.

#### 4. Double-claimed runner lines with `hook-lane-test-audit` and explicit ownership of `>512 KB` folders
- **Fact:** `shared-workflow-test-audit`'s folders contain 3 script lines claimed by `hook-lane-test-audit` (`validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog`, `test:satellite-network-blueprint`) plus `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (owned here, claimed in `hook-lane-test-audit`). Also 3 `>512 KB` folders need explicit ownership here (`declared-surfaces/` [1,005.6 KB, 662.0 KB], `shape-inline-trace/` [896.3 KB], and `test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/` [816.5 KB]).
- **Evidence:** Cross-leaf reader scan, size check, and comparison of `shared-workflow-test-audit` vs `hook-lane-test-audit` on `main` `a68771f027`.
- **Consequence:** Parallel `package.json` conflicts and untrimmed `>512 KB` files breaking `verify-root-collapse` criterion 5.
- **Smallest fix:** In `shared-workflow-test-audit/design.md` `## Leaf architecture`:
  - Add to `Owned:`:
    > Exclusively owns trimming `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/` (816.5 KB), `.claude/hooks/tests/fixtures/declared-surfaces/` (2 files over 512 KB), and `.claude/hooks/tests/fixtures/shape-inline-trace/` (896.3 KB) below 512 KB while keeping every cross-leaf reader (including `wait-walk-control`, `client-voice-spine-trim`, `site-build-spine-trim`, `hook-cli-test-audit`, and `site-build-test-audit`) passing; judges `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (coordinating with `hook-lane-test-audit`'s hygiene run).
  - Add to `Exclusions:`:
    > runner double-run script lines owned by `hook-lane-test-audit` (`validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog`, `test:satellite-network-blueprint`); shared fixture folders owned by other leaves (`context-delivery/` by `hook-guard-test-audit`; `internal-gate-function/` and `keyword-intent/` by `hook-cli-test-audit`).

---

## Companion sync notes (`ISSUE.md` and `partition.py`)

When applying the leaf fixes above before handoff:
- Sync `kept-spines/ISSUE.md` (`technical-seo-spine` line: `11 files over 512 KB`).
- Sync `partition.py` and `test-cuts/ISSUE.md` file/line counts after removing `dev-build-emdash/scripts/freeze-check.spec.ts` from `emdash-test-audit`, moving `unit-verdict-blocks.test.ts` from `wait-walk-control` into `hook-guard-test-audit` (cause-fix only), and moving `removal-pins.test.ts` from `hook-cli-test-audit` into `shared-workflow-test-audit`.
