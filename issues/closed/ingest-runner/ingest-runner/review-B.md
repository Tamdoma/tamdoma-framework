# Review B: ingest-runner

Date: 2026-11-19
Phase: check.review (initial, blind)
Base: `34f771a954de76c65ad7646fd7c82482daeb1859`
Reviewed head: `edfce02c851791e8e5d5e09bcc2d97a710c4fad5`
Verdict: **fix**

## Fixes

### F1 — Preserve raw CSV cell values

Location: `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts:66`; the expectation builder repeats the transformation at `test/ingest-spider-findings.test.ts:85`.

Realistic source: the committed `kit/fixtures/triage-rule-edges/raw/meta_description_all.csv`, CSV records for `https://triage-edges.ref.test/about/` and `https://triage-edges.ref.test/desc155/`. Both descriptions contain a trailing space and have 155 characters.

Trace: the real CLI reads those unchanged committed cells, `readCsv` trims every value, and the meta-description emitter writes 154-character `evidence.meta_description_1` values while retaining `metrics.meta_description_1_length: 155`. This changes the literal evidence and makes it disagree with the reported length. It also makes duplicate comparison operate on normalized values instead of exact raw values.

Hits brief criterion 1 (values from raw CSV cells), the literal-fact/exact-value contract, and plan D6. The existing criterion-1 test passes because its supposedly independent CSV reader applies the same trim. Preserve cell contents in product and expectations and prove these existing committed records retain their exact values. Do not change the fixture to hide the mismatch.

Evidence: `check review-raw-cells: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-review-raw-cells-1795043094574-3594934.log`, read back with `akrogon log`. Both records report raw length 155, emitted length 154, recorded length 155. Reproduction source is below.

### F2 — Remove the orphan predicate from ingest instructions

Location: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:172`.

The instructions still say: “An indexable member with no internal hyperlink source is an orphan”. Naming `sitemap_only_orphan` afterward does not remove that rule.

Realistic source: the seo-analysis agent opens these ingest instructions during the audit blueprint. It receives a second orphan definition alongside the mapper, preserving the duplicate decision source this leaf explicitly removes.

Hits brief criterion 7 and design 1a (“names the mapper's ... fact instead of restating a rule”). Replace the predicate with a pointer to the mapper-owned fact. Triage's changed rows already use that form. The criterion-7 test only rejects two old phrases and therefore passes despite this remaining rule. Judge the document's meaning when confirming the repair, without adding another prose-wording regex.

Evidence: live document lines 168–173, compared with brief criterion 7 and design 1a. This is an explicit done-criterion failure, not a request to alter mapper behavior.

### F3 — Prove the emitter-without-registry-row direction

Location: `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts:716`.

The criterion-2 test only renames `page-titles` to `renamed-titles`. Execution stops at the registry-row-without-emitter check. It never reaches the opposite check at product lines 625–629.

Hits the explicitly named second scenario of brief criterion 2: a script handler with no registry row must fail naming that handler. There is no test that would catch removal of this required behavior. This is a criterion proof gap, not a claim that the current reverse check is broken.

Evidence: in an isolated temporary skill tree, remove only the `for (const name of Object.keys(EMITTERS))` reverse-check loop, then run the existing criterion-2 test through Bun. It still passes: 1 pass, 0 fail, exit 0. The wrapper deliberately fails because the required break was not detected.

`check review-drift-test: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-review-drift-test-1795043138918-3598505.log`, read back with `akrogon log`.

Add the missing scenario using the existing scratch-tree test setup: remove a registry row while retaining its emitter, assert nonzero exit naming that emitter and no pack. Demonstrate that deleting the reverse check turns that case red. No new proof machinery is needed.

## Verification and scope

Read brief, design, plan including implementation notes, report, installed standing design, lifecycle rules, ponytail and lesson rule before judgment. Reviewed all nine changed files against the ingest, triage, consumer, preflight, registry and mapper contracts. Followed `docs/reference-index.md` to `.claude/skills/AREA.md`. No `AREA.md` is changed or deleted.

Existing evidence read back with `akrogon log`:

- `check-c1-bundle-1795042876673-3510558.log`: 6 pass, 0 fail, after the final test edit at `7820cfac2`. It is current, but F1 and F3 show what its green result does not prove.
- `check-c4-select-1795042563172-3221610.log`: 20 pass, including the real select/verify consumer case.
- `check-c4-coverage-1795042563840-3222181.log`: 9 pass, including real service-page-coverage.
- `check-cheap-1795042903831-3512401.log`: configured cheap command completed green on `7820cfac2`; timings records exit 0. The two later commits add trailer text only and have identical trees.
- Plan's red-first receipts and report map C1/C2/C3/C5/C6/C7 to the bundle command and C4 to the two consumer commands. No proof-command replacement, skipped planned runner configuration or changed recording was found.
- `git diff --check 34f771a...HEAD` passed. Product worktree remained clean.

Before the dependency-using diagnostic proofs, ran the configured setup under `flock "$(git rev-parse --git-path akrogon-install.lock)"`: frozen install completed without changes. The two diagnostic proof sources below run through `akrogon run-check`; their temporary copies are removed on both success and assertion failure.

The first `review-raw-cells` attempt used Python stdin, which the runner did not forward. It produced an empty exit-0 log `check-review-raw-cells-1795043082416-3593957.log` and proves nothing. The cited corrected attempt passes the code with `python -c`.

The report's positive PageSpeed/schema-values claim is not established by the three bundle runs: none of those bundles contains those JSON artifacts. Their missing-artifact paths are exercised. No fresh model or outside call was made. Agent invocation of the new script and triage's reading of its new output remain unproven under the design's accepted no-grant boundary.

Grants/count audit: plan `grants: []`; report records no workers or paid sessions. The leaf check logs and timing entries describe local tests, installs and configured checks. No paid/live launch or unexplained covered activity found. No operator action, known-red claim, interrupted capture or retained external resource needs resolution.

No separate Nits retained. No lessons removed in this diff.

## Test-Change trailer audit

Path classification was checked against installed akrogon's `src/test-files.ts`. The following are the trailers in base..reviewed-head, grouped by commit, with judgment against their cited sources:

- `2f15194e3`:
  - `Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts adds criteria 1,2,3,5,6,7 cases deriving expected findings from raw CSV cells per the plan contract; red until ingest-spider-findings.ts and the doc edits land.`
    Source supports adding these tests. Raw-cell independence and C2 completeness fail as F1/F3 describe.
  - `Test-Change: .claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts adds the criterion-4 select/verify case over the ingest script's real output; no existing expectation changed.`
    Matches criterion 4 and the diff.
  - `Test-Change: .claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts adds the criterion-4 page_inventory coverage case over the ingest script's real output; no existing expectation changed.`
    Matches criterion 4 and the diff.
- `054611be0` (trailer-only commit):
  - `Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts design D11 — restate header comment as pre-script evidence, no assertion change`
    Matches the binding recording-comment correction and plan D11.
  - `Test-Change: integrations/tests/seo-spider-subroutines.test.ts design D11 — rewrite pins for the cut Extraction Notes column, sitemaps none row and sitemap_only_orphan fact`
    Matches the binding pin scope. Existing selector/artifact/gating properties remain covered. Removed extraction-note field wording follows the contract's move to executable extraction.
- `edfce02c8` (trailer-only commit):
  - `Test-Change: .claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts criterion 4 — new case feeding the script's Robert pack through service-page-coverage; site keyed on manifest host`
    Matches criterion 4, the provenance contract and the implementation note.
  - `Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts brief criteria 1-3,5-7 — new criterion suite; expectation builder scrubs cite raw CSV cells only`
    Adding the cases is supported. The claim about raw-cell expectations does not justify trimming them (F1).

## Reproduction sources

Run each source as `akrogon run-check --name <label> -- python -c '<source>'` from the reviewed worktree. Shell-quote the source as one argument.

### review-raw-cells

```python
import csv,json,pathlib,shutil,subprocess,tempfile
root=pathlib.Path.cwd()
fixture=root/'.claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges'
with tempfile.TemporaryDirectory() as tmp:
 crawl=pathlib.Path(tmp)/'crawl'
 shutil.copytree(fixture,crawl)
 out=pathlib.Path(tmp)/'findings.json'
 result=subprocess.run(['bun',str(root/'.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts'),'--manifest-path',str(crawl/'manifest.json'),'--findings-path',str(out)],capture_output=True,text=True)
 assert result.returncode == 0, result.stderr
 pack=json.loads(out.read_text())
 with (crawl/'raw/meta_description_all.csv').open(encoding='utf-8-sig',newline='') as f:
  rows=list(csv.DictReader(f))
 mismatches=[]
 for row in rows:
  finding=next(f for f in pack['findings'] if f['handler']=='meta-description' and f.get('address')==row['Address'])
  raw=row['Meta Description 1']
  actual=finding['evidence'].get('meta_description_1','')
  if raw != actual:
   mismatches.append({'address':row['Address'],'raw_length':len(raw),'emitted_length':len(actual),'raw_last_12':repr(raw[-12:]),'emitted_last_12':repr(actual[-12:]),'recorded_length':finding['metrics']['meta_description_1_length']})
 print(json.dumps({'fixture':'triage-rule-edges','mismatches':mismatches},indent=2),flush=True)
 assert not mismatches, 'C1 literal raw-cell values changed by ingest'
```

### review-drift-test

```python
import pathlib,shutil,subprocess,tempfile
root=pathlib.Path.cwd()
source=root/'.claude/skills/test-audit-technical-seo'
with tempfile.TemporaryDirectory() as tmp:
 scratch=pathlib.Path(tmp)
 skill=scratch/'.claude/skills/test-audit-technical-seo'
 skill.mkdir(parents=True)
 for name in ['scripts','subroutines']:
  shutil.copytree(source/name,skill/name)
 (skill/'test').mkdir()
 shutil.copy2(source/'test/ingest-spider-findings.test.ts',skill/'test/ingest-spider-findings.test.ts')
 (skill/'kit').symlink_to(source/'kit',target_is_directory=True)
 (skill.parent/'_shared').symlink_to(source.parent/'_shared',target_is_directory=True)
 for name in ['integrations','node_modules']:
  (scratch/name).symlink_to(root/name,target_is_directory=True)
 product=skill/'scripts/ingest-spider-findings.ts'
 text=product.read_text()
 start=text.index('  for (const name of Object.keys(EMITTERS)) {')
 end=text.index('\n\n  // Discovery:',start)
 product.write_text(text[:start]+text[end:])
 result=subprocess.run(['bun','test','--isolate',str(skill/'test/ingest-spider-findings.test.ts'),'--test-name-pattern','criterion 2'],capture_output=True,text=True,cwd=scratch)
 print('Deliberate break: deleted emitter-to-registry drift check.',flush=True)
 print(result.stdout,end='',flush=True)
 print(result.stderr,end='',flush=True)
 print('Mutant criterion-2 exit:',result.returncode,flush=True)
 assert result.returncode != 0, 'C2 suite stays green after removing one required direction'
```

## 2026-11-19 — check.repair (slot B)

Input head: `edfce02c851791e8e5d5e09bcc2d97a710c4fad5`.
Repaired head: `cd94b8401d6f6e86e8d459633e6ff79cdf121e39`.
Both initial reviews were read. References below are qualified by seat because the two reviews reuse F1/F2/F3.

### Repaired

- **review-A F2**: reuse `rowFile(ctx, "internal-all")` for both the Internal:All emitter and the canonicals AMP scan. Removed the separate literal-basename context field. Both emitters now read the claimed file and cite its actual basename. A search of `internalAll`, `csvAt` and literal Internal:All reads in the script found these two consumers and the context initializer; all now use the existing resolver. Mapper code is untouched.
- **review-B F2**: replaced “An indexable member with no internal hyperlink source is an orphan; the mapper emits the `sitemap_only_orphan` fact.” with “Read the mapper's `sitemap_only_orphan` fact for orphan findings.” The instructions now reference the fact without defining the orphan predicate. Confirmed by reading the changed ingest section and the unchanged triage fact references.

Commits:

- `e6311cdfd`: one reproduction test for review-A F2, committed before the product fix. It exercises the CLI on the committed G2b export with its real `amphtml Link Element` column populated and on a normalized basename variant `Internal-All.csv`. The pre-fix run demonstrates wrong AMP attribution for the normal basename and missing findings for the variant. The commit's final `Test-Change` trailer cites review-A F2 and the Screaming Frog export source.
- `92c6089e2`: review-A F2 product fix only.
- `cd94b8401`: review-B F2 documentation fix only.

### Verification

Before dependency-using proof, ran configured frozen setup under the install lock; no dependency changes. All cited logs were read back with `akrogon log`.

Red before product change:

`akrogon run-check --name repair-a-f2-red -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts --test-name-pattern 'discovered export basename'`

`check repair-a-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-a-f2-red-1795043387266-3718636.log`

The normal file's AMP finding cites `canonicals_all.csv`; the variant produces no Internal:All or AMP findings. This is the leaf's product defect, so no unrelated-red retry applies.

Green after product change, identical test and filter:

`check repair-a-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-a-f2-green-1795043403542-3731574.log`

Planned proof commands rerun on final repaired head, without filters:

- `akrogon run-check --name repair-c1-bundle -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`: original six A-authored criterion tests plus the reproduction pass.
  `check repair-c1-bundle: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-c1-bundle-1795043431914-3750331.log`
- `akrogon run-check --name repair-c4-select -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts`: 20 pass.
  `check repair-c4-select: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-c4-select-1795043427228-3750333.log`
- `akrogon run-check --name repair-c4-coverage -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts`: 9 pass.
  `check repair-c4-coverage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-c4-coverage-1795043426915-3750329.log`

Additional affected checks on final head:

- `akrogon run-check --name repair-pins -- bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts`: 24 pass.
  `check repair-pins: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-pins-1795043425803-3750330.log`
- `akrogon run-check --name repair-typecheck -- bun run skills:typecheck`: pass.
  `check repair-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-repair-typecheck-1795043452667-3775817.log`

No existing test expectation was changed. The green planned commands do not clear the expectation/proof defects handed to A below. B wrote only the red-first reproduction test. Temporary crawl copies are removed by the existing test cleanup. No full configured verification or merge checks were run for this `check.fix` handoff, as the skill requires. `git diff --check edfce02c8..HEAD` passes and the worktree is clean.

### Handed to A

- **review-B F1**: exception — correcting the existing C1 expectation reader, which trims raw cells, is required alongside preserving product cell values; the committed 155-character descriptions and the red `review-raw-cells` receipt provide the source.
- **review-B F3**: exception — criterion 2 lacks only the emitter-without-registry-row case using the existing Bun scratch-tree harness; remove a registry row while keeping its emitter, then show deletion of the reverse drift check makes that case fail.
- **review-A F1**: exception — renaming hop `content` to contract key `address` requires correcting the existing `SPECS["redirect-chains"]` expectation; use the existing CLI/Bun harness and a populated Redirect Chains case.
- **review-A F3**: exception — adding the contract's per-URL `crawl_depth` evidence requires correcting the existing `SPECS["internal-all"]` expectation; A must resolve the recorded placement ambiguity against the existing emission contract.
- **review-A F4**: exception — the PageSpeed numeric surface needs an expectation correction plus a positive artifact case in the existing CLI/Bun harness; the three named bundles have no positive PageSpeed artifact, so their green runs cannot settle it.
- **review-A F5**: exception — the placement of `amp_relationship` needs A's contract reading and a corresponding correction to the existing canonicals expectation. The source-attribution repair above changes neither this fact nor its expectation.

No operator actions, live or paid launches, new machinery, locked-design edits, or new review findings. The peer's Nits are unchanged and outside these repairs. No separate reusable Nit is held by B. Next phase requested: `check.fix`, slot A, for the six exception items.

## 2026-11-19 — check.review after check.fix

Prior reviewed base: `34f771a954de76c65ad7646fd7c82482daeb1859`.
Prior reviewed head: `edfce02c851791e8e5d5e09bcc2d97a710c4fad5`.
B repair handoff: `cd94b8401d6f6e86e8d459633e6ff79cdf121e39`.
Handed-off base: `72531bad67356d4d8d3dd9ce361041b9d779d9c5`.
Reviewed head: `5625dae209696e048deca05947c51826d650dcda`.
Verdict: **ready**.

### Rebase and scope

Read the current skill and references, brief, design, plan (including new interpretation records), implementation report and prior review/repair record from disk.

Computed independently:

`akrogon run-check --name recheck-range-diff -- git range-diff 34f771a954de76c65ad7646fd7c82482daeb1859..edfce02c851791e8e5d5e09bcc2d97a710c4fad5 72531bad67356d4d8d3dd9ce361041b9d779d9c5..5625dae209696e048deca05947c51826d650dcda`

`check recheck-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-recheck-range-diff-1795043979646-3998555.log`

The six original commits match unchanged. Nine repair commits were added: the three B commits already recorded above, now `f29e308b6`, `b5da78cd3`, `c5150f6d1`, followed by A's six commits. No conflict resolution changed an original commit. Reviewed those repairs and their tests, not main's commits. A's new repair diff is `c5150f6d1..5625dae20`.

### Earlier findings

- **review-B F1 resolved**: product and expectation readers preserve raw cells; crawl-overview's separate reader also preserves its raw key/value cells. Current C1 compares the existing 155-character descriptions without normalizing them.
- **review-B F2 resolved**: ingest refers to the mapper's `sitemap_only_orphan` fact without defining its predicate. Triage retains the fact references. Confirmed by reading the current instructions.
- **review-B F3 resolved**: the existing scratch-tree case now removes the `page-titles` row while leaving the emitter. It verifies refusal naming that emitter and no pack, and demonstrates that disabling the reverse guard permits a pack.
- **review-A F1 resolved**: hop URL key is `address` in the product and independent expected object. The populated-chain case checks that key and its sibling fields.
- **review-A F2 resolved**: both consumers use the claimed Internal:All file, and the regression covers normal/normalized basenames plus AMP attribution.
- **review-A F3 resolved**: all four Internal:All URL/relationship emission sites carry `crawl_depth`, covered by raw-cell expectations. The plan records the writer's placement reading and reason.
- **review-A F4 resolved**: measured URL lab/field slots now expose numeric `metrics.value`; the added positive artifact case checks those and the origin value. The plan records the lab-score/field-p75 interpretation, and the nested source slot remains intact. No contradictory evidence or broken consumer function was found in that recorded reading.
- **review-A F5 resolved**: AMP site findings carry `facts: ["amp_relationship"]`. The populated AMP regression checks the fact as well as source attribution. The plan records the placement reading and reason.

No new blocking finding introduced by repair. No separate Nit is held by B. A's original out-of-scope Nits are not new repair findings, and no different reading of the recorded choices opens another repair.

### Proof audit

Read back A's `fix-af1-red`, `fix-af3-red`, `fix-af4-red`, and `fix-af5-red` logs: each shows the relevant property failing under Bun's own verdict. Current repaired tests pass below. The `fix-bf1-red-1795043584457-3874401.log` label is misleading: its contents are seven passes, so it is not accepted as red evidence. The original `review-raw-cells` log already proves the pre-fix product defect. To establish that the corrected C1 test now catches it, independently restored only the old CSV trim in an isolated copy of the current tree: C1 fails on the two named committed description records, exit 1.

`check recheck-bf1-regression: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-recheck-bf1-regression-1795044053588-4012053.log`

The wrapper's exit 0 confirms the expected child-test exit 1. This is negative regression evidence, not a passing product run. Source is below. Temporary copies were cleaned on completion.

Because the branch was refreshed onto main, reran the three planned criterion commands on the actual handed-off head after the locked frozen setup. No cases were skipped or filtered:

- `akrogon run-check --name recheck-c1-bundle -- bun test --isolate ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`: 9 pass.
  `check recheck-c1-bundle: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-recheck-c1-bundle-1795044017984-4007176.log`
- `akrogon run-check --name recheck-c4-select -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts`: 20 pass.
  `check recheck-c4-select: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-recheck-c4-select-1795044014900-4007173.log`
- `akrogon run-check --name recheck-c4-coverage -- bun test --isolate ./.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts`: 9 pass.
  `check recheck-c4-coverage: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ingest-runner/ingest-runner/implementation/check-recheck-c4-coverage-1795044014578-4007174.log`

Every cited log was read with `akrogon log`. These runs are after the latest test/helper/input changes, so they supersede pre-rebase proof for these criteria. No proof-command replacement was needed. This pass did not follow a rejected merge run, so rejected-merge proof requirements do not apply.

Opened the current consumer design notes and affected ingest/triage documentation. Their shape/fact contracts remain applicable; repair changes bring output into those contracts. No `AREA.md`, runner configuration, recorded output or lesson line changed in the repair diff. `git diff --check e1604233c..HEAD` passes and the worktree is clean.

### Added Test-Change trailers

The six A repair trailers all name `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`, a test under the installed path rule. Earlier trailers and B's provenance reproduction trailer retain their prior judgments.

- `aae7f48ef`: `review-B F1 — expectation reader trims raw cells, matching the product bug; committed 155-char descriptions are the source`. Supported by the actual committed cells and independent red evidence.
- `aea63414c`: `review-B F3 — criterion 2 lacked the emitter-without-row case; the deliberate break (patched EMITTERS loop) demonstrates the guard`. Supported by criterion 2 and the new reverse-direction case.
- `308284610`: `review-A F1 — expectation correction plus populated redirect_chains case; shown red on the pre-fix head`. Supported by the hop-address contract and the red receipt.
- `370a7079e`: `review-A F3 — expectation correction, same four internal-all emit sites`. Supported by the contract, recorded placement reading and the red C1 receipt.
- `79ea9338e`: `review-A F4 — expectation correction plus positive pagespeed artifact case; shown red on the pre-fix head`. Supported by the metrics contract, recorded interpretation and positive case.
- `5625dae20`: `review-A F5 — expectation correction, amp_facts assertion added to the basename case; shown red on the pre-fix head`. Supported by the AMP fact contract and its red receipt.

No covered launch occurred. Grants remain empty and all new timing/log entries are local proof or verification operations; no paid activity or count discrepancy found. No operator action or retained external resource is outstanding. Agent invocation/triage under the new instructions and fresh external collection remain outside the accepted no-grant proof scope. No new reusable Nit requires a lesson record.

### Raw-cell regression diagnostic source

Run with `akrogon run-check --name recheck-bf1-regression -- python -c '<source>'`, shell-quoting the source as one argument:

```python
import pathlib,shutil,subprocess,tempfile
root=pathlib.Path.cwd()
source=root/'.claude/skills/test-audit-technical-seo'
with tempfile.TemporaryDirectory() as tmp:
 scratch=pathlib.Path(tmp)
 skill=scratch/'.claude/skills/test-audit-technical-seo'
 skill.mkdir(parents=True)
 for name in ['scripts','subroutines']:
  shutil.copytree(source/name,skill/name)
 (skill/'test').mkdir()
 shutil.copy2(source/'test/ingest-spider-findings.test.ts',skill/'test/ingest-spider-findings.test.ts')
 (skill/'kit').symlink_to(source/'kit',target_is_directory=True)
 (skill.parent/'_shared').symlink_to(source.parent/'_shared',target_is_directory=True)
 for name in ['integrations','node_modules']:
  (scratch/name).symlink_to(root/name,target_is_directory=True)
 product=skill/'scripts/ingest-spider-findings.ts'
 text=product.read_text()
 old='[h, raw[i] ?? ""]'
 assert text.count(old)==1
 product.write_text(text.replace(old,'[h, (raw[i] ?? "").trim()]'))
 result=subprocess.run(['bun','test','--isolate',str(skill/'test/ingest-spider-findings.test.ts'),'--test-name-pattern','criterion 1'],capture_output=True,text=True,cwd=scratch)
 print('Restored only pre-fix CSV-cell trimming in an isolated copy.',flush=True)
 print(result.stdout,end='',flush=True)
 print(result.stderr,end='',flush=True)
 print('Child test exit:',result.returncode,flush=True)
 assert result.returncode == 1
```



