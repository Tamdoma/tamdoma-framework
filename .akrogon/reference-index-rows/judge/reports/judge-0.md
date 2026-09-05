# REVIEW-judge-0

Seat `framework-judge-0`. Finding ids use the prefix `F-J` so they cannot collide with the
`F-C` / `F-P` / `F-A` series. The number is this seat's running count and never resets.

## C1

Filed: Yes — the five index edits at `.claude/docs/reference-index.md:91`, `:92` and `:654-656` are exactly brief done-criteria 1-5, and nothing else in `.claude/` changed.
Collateral: no — scope is the whole `main..HEAD` diff under `.claude/`, which is `M .claude/docs/reference-index.md` alone; the added rows change no runtime path and do not alter `findSiblingPrecedent` or `findCoveringDirectoryRow` outcomes for any other path (evidence in F-J7).
Carry-over: wrong — scope is `.akrogon/reference-index-rows/chunk-01.md` `## Completion` at `e2c22ad9`; one carried claim is stated as checked that the cited command cannot establish (F-J2).
Verdict: FINDINGS (4)

### F-J1 — MEDIUM — LOGIC — the acceptance audit cannot fail for this item, and the design's negative-test discharge rests on that false premise

- Where: `.akrogon/reference-index-rows/design.md:56` and `.akrogon/reference-index-rows/chunk-01.md:32,44` at `e2c22ad943dc0289fac71c04ff4eb3414d111de2`.
- Contract requirement: brief done-criterion 6 and chunk acceptance A6, "The worktree audit reports an empty `rows` array". `design.md:56` uses that same audit to discharge the creation-locked standing line "Mandatory negative and edge-case tests", asserting the audit "fails on both a missing row and a spurious one".
- What breaks: `audit-reference-index-drift.ts` diffs `merge-base(main, HEAD)..HEAD` restricted to `grounding.indexed_scopes`, and `rowForChange` returns `null` for every `modified` entry (`issues/.scripts/reference-index-change-classifier.ts:132-152`). The three test files entered the tree in `55deabad`, an ancestor of the merge base `587b98de`, so they are not in the branch diff at all. The only in-scope diff entry is `.claude/docs/reference-index.md` itself, and it is `modified`. `rows: []` is therefore the audit's output for this branch whether or not the three rows exist. There is also no code path anywhere in the classifier that emits a row for a spurious index entry whose file was not deleted in the same range, so the second half of the `design.md:56` claim is false in general, not only here.
- Trigger: revert all five index edits on this branch and re-run the acceptance command. It still exits 0.
- Evidence: two commands.
  1. `git --no-pager diff --name-status --find-renames 587b98de worktree-reference-index-rows -- .claude/` → `M	.claude/docs/reference-index.md` (one line; the three test paths do not appear).
  2. Discriminating probe, calling the audit's own exported pure function with the **base** index content (which lacks all three rows) and the real diff entries:
     ```
     diffEntries= [{"changeKind":"modified","oldPath":null,"path":".claude/docs/reference-index.md"}]
     base index contains the 3 test paths: test-satellite-token-output-contract.ts=false test-satellite-token-location-gate.ts=false test-satellite-token-edge-registration.ts=false
     AUDIT WITH UNFIXED (base) INDEX -> {"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
     ```
     Probe source held at `/tmp/claude-1000/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/0d85de9d-e363-47ee-b3d7-8ff5074286c3/scratchpad/probe.ts`; it imports `auditReferenceIndexDriftFromInputs` from the repository and writes nothing.
- Attribution: introduced by this item. `design.md:56` and `chunk-01.md:32,44` are item-authored text added on this branch (`git log --oneline main..HEAD` shows `9f3c6c51` and `0d30ec96` as their origin commits); the audit script and classifier are inherited and are not defective — they simply do not cover this shape of drift.
- Fix and acceptance: keep the audit run as a no-regression check, but stop treating it as the item's proof. Replace A6 and brief done-criterion 6 with a check that discriminates, and correct `design.md:56` to say the negative case is covered by that check rather than by the audit. Smallest safe form, run at the repo root:
  ```
  bun -e 'const c=await Bun.file(".claude/docs/reference-index.md").text();
    const rows=c.split("\n").filter(l=>l.startsWith("| `"));
    const want=["test-satellite-token-output-contract.ts","test-satellite-token-location-gate.ts","test-satellite-token-edge-registration.ts"];
    const bad=want.filter(n=>rows.filter(r=>r.startsWith("| `.claude/hooks/tests/"+n+"`")).length!==1);
    if(bad.length){console.error("missing or duplicated row:",bad.join(","));process.exit(1)}'
  ```
  Acceptance: this exits 1 against `git show 587b98de:.claude/docs/reference-index.md` (the unfixed state) and 0 against `HEAD`. The existing A6 command exits 0 against both, which is what makes it unusable as the proof.

### F-J2 — LOW — LOGIC — the carry-over records the vacuous audit as the checked source of truth for row drift

- Where: `.akrogon/reference-index-rows/chunk-01.md:57-58` at `e2c22ad943dc0289fac71c04ff4eb3414d111de2`, field `## Completion` → `### Premises to examine, weakest first`.
- Contract requirement: the checkpoint's premise list is the record a successor acts on as settled. The carried sentence is, verbatim: "The merge-base audit is the source of truth for row drift: checked; it reports base `587b98de` and `\"rows\": []`."
- What breaks: this calls a premise checked that the cited output does not establish. `rows: []` is what the audit returns for this branch in both the fixed and the unfixed state (F-J1 evidence), so the quoted output is not evidence that the premise survives. It is the item's single weakest-first premise and it is the one the QA report leans on: `.akrogon/reference-index-rows/qa/chunk-01.md:11` records `| Reference-index drift audit | PASS | rows: [] |` as its first check. A successor reading the checkpoint will re-use the audit as the drift proof on the next reference-index item and get the same uninformative green.
- Trigger: any later reader treating `chunk-01.md:58` as a settled premise and re-running only the audit to confirm index rows.
- Evidence: the carried sentence quoted above, read against the probe output in F-J1, which shows `rows: []` for an index containing none of the three rows. `sha256sum .akrogon/reference-index-rows/chunk-01.md` → `ab40e34f559a001a3684d07c07e324ac00ef270c2f8281140d0c231d7224998d`.
- Attribution: introduced by this item, in `2da00b85 docs(reference-index-rows): complete chunk 01`; the file has no pre-branch history for this section.
- Fix and acceptance: rewrite the premise to what was measured — the audit is silent on rows whose files predate the merge base, and the row proof is the per-path grep. Acceptance: `grep -c 'source of truth for row drift' .akrogon/reference-index-rows/chunk-01.md` returns 0, and the replacement sentence names a command that exits 1 against `587b98de:.claude/docs/reference-index.md`.

### F-J3 — LOW — LOGIC — three new rows call unregistered files regression tests under a directory row that asserts they run

- Where: `.claude/docs/reference-index.md:654-656` at `e2c22ad943dc0289fac71c04ff4eb3414d111de2`, read against the covering row at `:635`.
- Contract requirement: chunk goal, "Insert the test rows beside the existing `.claude/hooks/tests/` rows"; the covering row at `:635` reads "Hook and enforcement regression suite run by `hooks:selftest`; the individually indexed tests below are the contract-bearing cases."
- What breaks: none of the three files is chained into any script in `package.json`, so nothing runs them. Each new Purpose cell opens "Regression test for ...", and the covering row states the indexed tests below run under `hooks:selftest`. A merge-time reader — the index's stated audience — concludes these three are enforced. They are not. The index already has a convention for this exact case: the only other unregistered indexed test, `.claude/hooks/tests/test-lock-ownership.ts:659`, says it is "rooted through the sandbox-aware `.spec/` seam **when run with its documented preload command**", and the unchained `scan-assertion-inventory.ts:663` row says "Support-only parity instrument (scan-* convention, not package-script chained)". The three new rows carry no such qualifier.
- Trigger: a reader consulting the index at merge time to decide whether the satellite-token contracts are covered by the suite.
- Evidence: script over every indexed `.claude/hooks/tests/test-*.ts` row, matching each path against the concatenation of all `package.json` scripts:
  ```
  UNREGISTERED: .claude/hooks/tests/test-satellite-token-output-contract.ts
  UNREGISTERED: .claude/hooks/tests/test-satellite-token-location-gate.ts
  UNREGISTERED: .claude/hooks/tests/test-satellite-token-edge-registration.ts
  UNREGISTERED: .claude/hooks/tests/test-lock-ownership.ts
  total_indexed_test_rows=50 unregistered=4
  ```
  46 of 50 are registered; the one other exception carries the qualifier quoted above.
- Attribution: the **rows** are introduced by this item — `git log --oneline -S 'test-satellite-token-output-contract.ts' --all -- .claude/docs/reference-index.md` → `23413423 docs(reference-index-rows): record packet scope question`. The **unregistered state of the test files** is inherited: `git log --oneline --diff-filter=A -1` for each of the three → `55deabad add issues`, an ancestor of `main`. This finding is charged to the row text, not to the test files.
- Fix and acceptance: inside the chunk's owned write path, add the qualifier the sibling precedent uses to each of the three Purpose cells, for example "... not chained into `hooks:selftest`; run directly with the sandbox preload." Wiring the three files into `package.json` is the better repair but is outside `## Owned paths` and needs its own item. Acceptance:
  ```
  bun -e 'const c=await Bun.file(".claude/docs/reference-index.md").text();
    const scripts=Object.values(await Bun.file("package.json").json().then(p=>p.scripts)).join(" ");
    const bad=c.split("\n").filter(l=>/^\| `\.claude\/hooks\/tests\/test-[a-z0-9-]+\.ts`/.test(l))
      .filter(l=>{const p=l.match(/^\| `([^`]+)`/)[1];
        return !scripts.includes(p) && !/not chained|documented preload|not package-script chained/.test(l)});
    if(bad.length){console.error(bad.length+" unregistered indexed test rows lack the qualifier");process.exit(1)}'
  ```
  Red before the fix (3 rows), green after.

### F-J4 — LOW — LOGIC — the A4 acceptance grep is file-global and is now satisfied by a different row

- Where: `.akrogon/reference-index-rows/chunk-01.md:34` at `e2c22ad943dc0289fac71c04ff4eb3414d111de2`.
- Contract requirement: chunk acceptance A4 at `:42`, "The verifier row describes canonical-path identity validation before schema validation."
- What breaks: the check is `grep -Fq 'canonical-path' .claude/docs/reference-index.md`, which is not scoped to the verifier row. The same chunk added row `:655`, whose Purpose contains the literal string `canonical-path`. So the A4 check now passes on `:655` alone: if the `:91` Purpose rewrite were reverted, A4 would still report green. A5 is not affected — its anchor string occurs only at `:92`.
- Trigger: revert the `:91` Purpose cell only and re-run the third `## Verification` command; it exits 0.
- Evidence:
  ```
  $ grep -Fn 'canonical-path' .claude/docs/reference-index.md
  91:| `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` | Phase-scoped blocking verifier t…
  655:| `.claude/hooks/tests/test-satellite-token-location-gate.ts` | Regression test for satellite token canonical-path i…
  $ grep -Fn '${output_path}/05-design-system/tokens.yaml' .claude/docs/reference-index.md
  92:| `.claude/skills/design-create-design-system/verification-gates.json` | Registers the `per-site-…
  ```
- Attribution: introduced by this item; `chunk-01.md:34` was authored on this branch in `9f3c6c51`.
- Fix and acceptance: scope the grep to the row key, `grep -Fq 'verify-satellite-tokens.mjs\` | Phase-scoped blocking verifier that checks canonical-path identity before schema validation' .claude/docs/reference-index.md`, or equivalently anchor on the line beginning `| \`.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs\``. Acceptance: the scoped form exits 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`; the current unscoped form exits 0 against a tree in which only `:655` was added.

### F-J5 — INFO — CHECKED — the rewritten verifier and gate Purpose cells match their sources

- Where: `.claude/docs/reference-index.md:91-92` at `e2c22ad943dc0289fac71c04ff4eb3414d111de2`.
- What was checked: chunk acceptance A4 and A5 — that `:91` states canonical-path identity is checked before schema validation, and that `:92` names `${output_path}/05-design-system/tokens.yaml` as the canonical anchor, both against the code they describe.
- Evidence: read of the two sources at the same revision.
  - `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs:25-27` — `await assertSameFileIdentity(tokensPath, canonicalPath);` then `const yamlText = await readFile(tokensPath, 'utf8');` then `loadSatelliteTokens(yamlText, tokensPath);`. The identity assertion (`:14-19`, `realpath` on both paths, throwing `HALT: SATELLITE_TOKEN_PATH_DIVERGENCE`) genuinely precedes schema validation.
  - `.claude/skills/design-create-design-system/verification-gates.json:6-11` — `"id": "satellite-tokens-schema"`, `"phase": "per-site-design-system"`, `"blocking": true`, `"args": ["--tokens-path", "${deliverable_dir}/tokens.yaml", "--canonical-path", "${output_path}/05-design-system/tokens.yaml"]`. The anchor string in the row is byte-identical to the argument value.
- Result: both Purpose cells state what their sources do. The claim is bounded to the text-versus-source comparison; it says nothing about whether the gate fires in a live phase run, which was not measured here.

### F-J6 — INFO — CHECKED — the three added rows are unique, correctly shaped, and describe their test files

- Where: `.claude/docs/reference-index.md:654-656` at `e2c22ad943dc0289fac71c04ff4eb3414d111de2`.
- What was checked: chunk acceptance A1-A3 — one row per test path, in the four-column shape of the `test-blueprint-checkpoint-cadence.ts` precedent at `:637`, positioned among the `.claude/hooks/tests/` siblings, with Purpose and Related cells that match the test sources.
- Evidence:
  - `grep -c` per path → `test-satellite-token-output-contract.ts count=1`, `test-satellite-token-location-gate.ts count=1`, `test-satellite-token-edge-registration.ts count=1`. No duplicates.
  - Placement: `grep -n '^| \`\.claude/hooks/tests/'` puts the three at `:654-656`, immediately after the topically adjacent `test-satellite-network-paths.ts:653`. The section is not alphabetical (`:657` is `test-spec-sandbox-paths.ts`, `:658` `test-context-embed-…`), so topical grouping is the file's existing order.
  - Content, read against the test files: `test-satellite-token-location-gate.ts` has exactly the five cases the row names — gate args, divergent, identical, missing canonical, required `--canonical-path` — and reads only the two paths its Related cell lists. `test-satellite-token-edge-registration.ts` reads exactly the three paths its Related cell lists (`satellite-network.md`, `phase-input-map.json`, `README.md`). `test-satellite-token-output-contract.ts` reads the three paths its Related cell lists plus `.claude/skills/design-create-design-system/SKILL.md`.
  - All six distinct Related paths exist on disk (`test -e` per path, all OK).
- Result: A1-A3 hold. Bounded to row presence, shape, placement and text-versus-source accuracy; no claim is made about the tests executing, which F-J3 addresses separately.

### F-J7 — INFO — CHECKED — the change writes one path and adds no reachable behaviour

- Where: whole branch diff `587b98de..e2c22ad943dc0289fac71c04ff4eb3414d111de2`.
- What was checked: chunk acceptance A7 and the `Collateral` question — that the implementation pathset is `.claude/docs/reference-index.md` alone, and that the added rows change no audit outcome for any other path.
- Evidence:
  - `git --no-pager diff --name-status --find-renames 587b98de worktree-reference-index-rows -- .claude/` → `M	.claude/docs/reference-index.md`, one line.
  - `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'` → exit 0. This is the amended form the committed ruling at `.akrogon/reference-index-rows/rulings/reference-index-rows-implement-chunk-chunk-01-1.md` authorises; the ruling's option-1 reasoning is consistent with `chunk-01.md:44` A7, which scopes the check to implementation paths.
  - Classifier reachability: `findSiblingPrecedent` (`reference-index-change-classifier.ts:57-61`) returns the **first** row sharing a parent. For parent `.claude/hooks/tests/` that is `:637` `test-blueprint-checkpoint-cadence.ts`, both before and after inserting at `:654-656`, so no other path's `sibling_precedent_row` changes. `findCoveringDirectoryRow` (`:63-69`) returns `null` whenever same-parent file rows exist, which was already true at `:637` before this change. Nothing reads the index at runtime outside this audit.
- Result: A7 holds and the collateral answer is `no`. The one behaviour the added rows do enable is intended: a future delete or rename of one of the three test files inside a branch range will now emit a drift row where it previously would not.

Verification: read the whole `main..HEAD` diff (`git --no-pager diff --stat main...HEAD`, 8 files, 299 insertions) and derived the five index edits before reading `brief.md`, `design.md`, `chunk-01.md`, the ruling and the question record. Re-ran all four `chunk-01.md` `## Verification` commands at `e2c22ad9` — V1 exit 0, V2 exit 0, V3 exit 0, V4 exit 0 — and re-ran the audit directly, `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` → `{"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`, exit 0. The QA report's four command claims reproduce; its first evidence row is the vacuous one (F-J1). Executed the discriminating audit probe described in F-J1 rather than trusting a static reading of the classifier. Read `verify-satellite-tokens.mjs`, `verification-gates.json` and all three test files in full. Ran the package-script registration sweep over all 50 indexed hook-test rows. Checkpoint audit window for this seat: start `587b98de829152fa9d83c3fe458f8f9bc3c57859` (branch fork point, first round for this seat), end `e2c22ad943dc0289fac71c04ff4eb3414d111de2`; `git --no-pager diff 587b98de..e2c22ad9 -- .akrogon/reference-index-rows/` covers the brief, design, chunk, ruling, question, QA and verification files, all read in full. Terminal checkpoint revision read: `e2c22ad943dc0289fac71c04ff4eb3414d111de2`. One unproven concern for a later round as a premise to measure: the `test-satellite-token-output-contract.ts` Related cell omits `.claude/skills/design-create-design-system/SKILL.md`, which the test reads in two of its six cases; I found no stated rule that the Related column must be complete, so I did not file it. No repository file was written by this seat other than this report.

spend: total=3723969 tokens (input=90, cache-write=315814, cache-read=3363753, output=44312), harness=Claude Code, source field `message.usage` summed over the 45 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/0d85de9d-e363-47ee-b3d7-8ff5074286c3.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `0d85de9d-e363-47ee-b3d7-8ff5074286c3`, role=judge-hunt-round-1, seat=framework-judge-0, attempt 1, measured immediately before the report commit.

## C2

Id scheme changed by dispatch this round: ids are now `F-framework-judge-0-<n>`, with `<n>` continuing this
seat's running count from round 1. Round 1's `F-J1`..`F-J7` are the same blocks the round-1 verdict qualifies
as `judge-0/F-J1`..`judge-0/F-J7`.

Filed: Yes for the code half — the repair `077180ff` fixes the four accepted judge-0 findings and the accepted column-count finding exactly as the verdict routed them, inside the chunk's owned write path; the two creation-locked `design.md` lines are deferred rather than fixed, and the deferral was not recorded where the verdict directed (F-framework-judge-0-9).
Collateral: no — scope is the delta `e2c22ad9..df2af312`, whose only non-`.akrogon/` change is a sentence appended to three Purpose cells at `.claude/docs/reference-index.md:654-656`; every index consumer reads the first cell or the row key only, and both index-reading hook tests stay green (evidence in F-framework-judge-0-13).
Carry-over: wrong — scope is `.akrogon/reference-index-rows/chunk-01.md` `## Completion` at `df2af312`. The premise and preserved-invariant lines are now correct, but `### Verification state` still cites `qa/chunk-01.md` as the item's proof and that report no longer describes the verification set it names (F-framework-judge-0-8).
Verdict: FINDINGS (2)

### F-framework-judge-0-8 — LOW — LOGIC — the checkpoint's cited proof describes a verification set the repair replaced

- Where: `.akrogon/reference-index-rows/chunk-01.md:74-77`, field `## Completion` → `### Verification state`, and the artifact it cites, `.akrogon/reference-index-rows/qa/chunk-01.md:13,30`, both at `df2af312bfe7b5994ecbff292710dd6f6e02f740`.
- Contract requirement: the checkpoint's `### Verification state` row is `| Satellite token reference-index rows | PASS | .akrogon/reference-index-rows/qa/chunk-01.md |`, so that report is the item's single named proof. The QA report's own claim is, verbatim at `:30`, "The four commands in `chunk-01.md` `## Verification` exited successfully."
- What breaks: the QA report pins no revision, so "the four commands in `chunk-01.md` `## Verification`" is a moving reference. `077180ff` rewrote three of those four commands. Read at `df2af312` the sentence asserts that the discriminating row proof and the two row-anchored Purpose greps exited successfully; the QA seat ran the superseded set — the vacuous audit, a substring grep that did not require exactly one row, and the file-global `grep -Fq 'canonical-path'`. The visible trace is still in the table: `:13` records `| Purpose anchors | PASS | \`canonical-path\` and \`${output_path}/05-design-system/tokens.yaml\` are present |`, which is the exact check round 1 accepted as satisfiable by the added `:655` row alone, and `:11` records the audit the same repair labelled a no-regression check. Nothing in the repair touched the QA report. A merge-time reader following the checkpoint to its proof concludes the current acceptance criteria were QA'd; they were not. The underlying state is fine — I re-ran all four current commands green (F-framework-judge-0-10) — so this is a right conclusion reached through a proof that no longer supports it.
- Trigger: open `chunk-01.md` `### Verification state`, follow it to `qa/chunk-01.md`, and read `:30` against the current `chunk-01.md:32-35`.
- Evidence:
  ```
  $ git --no-pager diff 10f06402 df2af312 -- .akrogon/reference-index-rows/chunk-01.md | grep -E '^[-+]- In `\.`'
  -- In `.`: `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows | grep -Fq '"rows": []'`
  -- In `.`: `for p in ...; do grep -Fq "$p" .claude/docs/reference-index.md || exit 1; done`
  -- In `.`: `grep -Fq 'canonical-path' .claude/docs/reference-index.md && grep -Fq '${output_path}/05-design-system/tokens.yaml' ...`
  -- In `.`: `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = ...`
  +- In `.`: ``for p in ...; do test "$(grep -cF "| \`$p\` |" .claude/docs/reference-index.md)" = 1 || exit 1; done``
  +- In `.`: `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows | grep -Fq '"rows": []'` — no-regression check only
  +- In `.`: ``grep -Fq '| `...verify-satellite-tokens.mjs` | Phase-scoped ...' ... && grep -Fq '| `...verification-gates.json` | Registers ...' ...``
  +- In `.`: `test "$(git --no-pager diff --name-only ...)" = '.claude/docs/reference-index.md'`

  $ grep -c '^revision:' .akrogon/reference-index-rows/qa/chunk-01.md
  0                       (grep exit 1 — the QA report carries no revision pin)

  $ git --no-pager log --oneline e2c22ad9..df2af312 -- .akrogon/reference-index-rows/qa/
  (no output — the repair did not touch the QA report)
  ```
  `sha256sum` at `df2af312`: `qa/chunk-01.md` = `853cadb836e98b7e6be3eee455cfcacdedf604b85317d796579b48920dd3090d`, `chunk-01.md` = `85bc39b65367636477d465e7e984df083ad9f75b669d793d9cd63a29d19b13c1`.
- Attribution: the two QA lines are inherited from `10f06402 docs(reference-index-rows): add chunk QA report` (`git --no-pager blame -L 13,13` and `-L 30,30` → `10f06402e` for both). The staleness is introduced by this round's repair `077180ff`, which changed what the unpinned reference resolves to and did not update or supersede the artifact; `repair.md` `## Regressions checked in the repair delta` lists the chunk verification commands, row shape, index consumers and the quality gate, and does not list the QA report.
- Fix and acceptance: re-run the four current `## Verification` commands and rewrite `qa/chunk-01.md` at the repaired revision — add a `revision:` line naming the commit whose `chunk-01.md` was run, replace the `:13` evidence with the two row-anchored greps, and replace the `:11` audit row's status text with the no-regression label the chunk now uses. Acceptance, red today and green after:
  ```
  bun -e 'const q=await Bun.file(".akrogon/reference-index-rows/qa/chunk-01.md").text();
    const m=q.match(/^revision: ([0-9a-f]{8,40})$/m);
    if(!m){console.log("no revision pin in the QA report");process.exit(1)}
    const {$}=await import("bun");
    const a=(await $`git rev-parse ${m[1]}:.akrogon/reference-index-rows/chunk-01.md`.text()).trim();
    const b=(await $`git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md`.text()).trim();
    process.exit(a===b?0:1)'
  ```
  Run at `df2af312` it prints `no revision pin in the QA report` and exits 1. It exits 0 only when the QA report names a revision whose `chunk-01.md` blob is the one at `HEAD`, which is exactly the condition its `:30` sentence assumes.

### F-framework-judge-0-9 — LOW — LOGIC — the two creation-locked design corrections were recorded outside the record the verdict named, so `design.md` still discharges a locked standing line with a false claim

- Where: `.akrogon/reference-index-rows/design.md:46,56` at `df2af312bfe7b5994ecbff292710dd6f6e02f740`, read against `.akrogon/reference-index-rows/verification.md` at the same revision (content hash `0a4296d7992c95f1fc20a68ea3f616d23f4c1c86008e5a027211fbf039c27db4`; `design.md` hash `19f4252dc0c5fb1fd79ceeb19f5deb5600da42ffc36cb9218924b518e4839441`).
- Contract requirement: the round-1 verdict's repair routing for judge-0/F-J1, verbatim: "`design.md` is creation-locked; the repair seat must either obtain a ruling to amend that line or record the correction in the item's own verification record instead of editing the locked design." The item's verification record is `.akrogon/reference-index-rows/verification.md`, titled "# Verification — reference-index-rows".
- What breaks: the repair took neither branch to its named surface. It sought no ruling, `design.md` is byte-unchanged, and both corrections were written into `.akrogon/reference-index-rows/judge/round-1/repair.md:33-34`, a round-scoped judge artifact, while `verification.md` was not touched. The consequence is not cosmetic: `design.md:56` is the item's discharge of the creation-locked standing line "Mandatory negative and edge-case tests", and it discharges it with the claim that the drift audit "fails on both a missing row and a spurious one" — a claim round 1 proved false in both halves and the verdict accepted as false. So the item's locked-mandate discharge still rests on a mechanism that does not exist, and no non-judge artifact of the item contradicts it. `design.md:46` likewise still says "four-column" where the table has three columns, the count the same verdict accepted as wrong.
- Trigger: read `design.md` alone — the creation-locked scope document a successor or a later reference-index item is directed to read first by `chunk-01.md:9`. Nothing in it, in `brief.md`, in `chunk-01.md` or in `verification.md` points at either correction.
- Evidence:
  ```
  $ git --no-pager log --oneline e2c22ad9..df2af312 -- .akrogon/reference-index-rows/design.md .akrogon/reference-index-rows/verification.md
  (no output — neither file changed in the repair window)

  $ grep -rn 'design.md:56\|design.md:46' .akrogon/reference-index-rows/ | grep -v '/judge/'
  (no output — no correction pointer exists outside the judge folder)

  $ grep -rn 'four-column' .akrogon/reference-index-rows/ | grep -v '/judge/'
  .akrogon/reference-index-rows/design.md:46:New rows follow the four-column shape of the ... precedent at `reference-index.md:637` ...

  $ sed -n '23,24p' .claude/docs/reference-index.md
  | Path | Purpose | Related Docs |
  |---|---|---|
  ```
- Attribution: both design lines are inherited from `0d30ec96 chore(reference-index-rows): chunk files` (`git --no-pager blame -L 46,46` and `-L 56,56` → `0d30ec960` for both), so the wrong text is not charged to the repair. What is charged to the repair `077180ff` is the routing choice: the verdict's alternative branch names `verification.md` and the repair wrote to `judge/round-1/repair.md` instead, leaving the item's own records with no trace of either correction.
- Fix and acceptance: append a short "Corrections to creation-locked design lines" section to `verification.md` carrying the two corrections already derived verbatim at `repair.md:33-34`, each naming `design.md:46` / `design.md:56` and the command that measures it. Editing `design.md` remains out of bounds without a ruling; this is the branch the verdict already authorised, applied to the file it named. Acceptance:
  ```
  grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md
  ```
  Exits 1 at `df2af312`, 0 after the append. The correction text itself is already proved: the row proof exits 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD` (F-framework-judge-0-10), and the header at `.claude/docs/reference-index.md:23` has three columns.

### F-framework-judge-0-10 — INFO — CHECKED — the repaired acceptance set discriminates the fixed state from the unfixed one

- Where: `.akrogon/reference-index-rows/chunk-01.md:32-35` and `:44`, and `.akrogon/reference-index-rows/brief.md:22`, at `df2af312bfe7b5994ecbff292710dd6f6e02f740`.
- What was checked: the premise the repair asserts for judge-0/F-J1 and judge-0/F-J4 — that the rewritten row proof and the two row-anchored Purpose greps exit 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`, and that the audit is retained only as a no-regression check.
- Evidence: all four commands run in this worktree at `df2af312`, plus the same two discriminating commands re-pointed at the base index extracted with `git show 587b98de:.claude/docs/reference-index.md`.
  ```
  V1 row proof   @HEAD exit=0    @base-index exit=1
  V2 audit       @HEAD exit=0
  V3 anchored greps @HEAD exit=0 @base-index exit=1
  V4 pathset     @HEAD exit=0
  ```
  V1 fails against the base index because `grep -cF "| \`<path>\` |"` returns 0, not 1, for all three test paths there; V3 fails because the base index carries the two stale Purpose sentences, so neither anchored prefix matches. The audit's own output is unchanged, `{"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`.
- Result: the repair's central claim holds — the item now has an acceptance check that a revert of the index edits would turn red, which the pre-repair set did not. Bounded to these four commands run in this worktree at this revision; it says nothing about the QA artifact that still names the superseded set (F-framework-judge-0-8).

### F-framework-judge-0-11 — INFO — CHECKED — the sibling qualifier landed on all three rows without changing row shape

- Where: `.claude/docs/reference-index.md:654-656` at `df2af312bfe7b5994ecbff292710dd6f6e02f740`.
- What was checked: the repair's claim for judge-0/F-J3 — that each of the three new Purpose cells now carries the sibling qualifier convention used at `:659` and `:663`, that the appended sentence did not split a cell or duplicate a row, and that the qualifier's factual content is measured rather than assumed.
- Evidence:
  - Sweep over every indexed `.claude/hooks/tests/test-*.ts` row against the concatenation of all `package.json` scripts, the F-J3 acceptance check: `total_indexed_test_rows=50 lacking_qualifier=0`, exit 0. At `015ef442` the same sweep printed the three rows and exited 1.
  - Cell and uniqueness count over the five touched rows: `verify-satellite-tokens.mjs rows=1 line=91 cells=3`, `verification-gates.json rows=1 line=92 cells=3`, `test-satellite-token-output-contract.ts rows=1 line=654 cells=3`, `test-satellite-token-location-gate.ts rows=1 line=655 cells=3`, `test-satellite-token-edge-registration.ts rows=1 line=656 cells=3`.
  - The qualifier's two claims run directly: `bun .claude/hooks/tests/test-satellite-token-output-contract.ts` → `Results: 6 passed, 0 failed`, exit 0; `bun .claude/hooks/tests/test-satellite-token-edge-registration.ts` → `Results: 3 passed, 0 failed`, exit 0; `bun .claude/hooks/tests/test-satellite-token-location-gate.ts` → `Results: 2 passed, 3 failed`, exit 1, all three failures raised by `SyntaxError: Missing 'default' export in module '/home/ivan/.cache/.bun/install/cache/js-yaml@5.4.1@@@1/dist/js-yaml.mjs'` before the verifier runs.
- Result: the qualifier is present on all three rows, the row shape is unchanged, and the "not chained into `hooks:selftest`" half is measured true for all three. The "Run directly with `bun <path>`" half names the correct invocation for all three — the preload makes no difference to the location-gate outcome — but that invocation is red for `:655` on the inherited `js-yaml@5.4.1` resolution defect the round-1 verdict records as open gap 1. I am not filing that as a defect in the row: the invocation form is right and the failure is an environment defect the verdict already attributed to an ancestor of the merge base. The `Result` is bounded to row text, row shape and the three runs above.

### F-framework-judge-0-12 — INFO — CHECKED — the Related column is a curated subset, not a completeness contract

- Where: `.claude/docs/reference-index.md:3` and `:23`, and all 50 indexed `.claude/hooks/tests/test-*.ts` rows, at `df2af312bfe7b5994ecbff292710dd6f6e02f740`.
- What was checked: the premise the round-1 verdict left open as gap 2 and asked this round to measure — does the index define Related-column completeness as a contract, or as a curated subset? This retires the unproven concern I carried on my own C1 `Verification:` line about `test-satellite-token-output-contract.ts` omitting `.claude/skills/design-create-design-system/SKILL.md`.
- Evidence: two artifacts.
  1. The index states its own purpose at `:3`: "This index helps merge-time documentation maintenance and explain-time lookup. Use it to narrow which framework files and docs to inspect before doing broader searches." The only column definition in the file is the header `| Path | Purpose | Related Docs |`. No completeness rule is stated anywhere; `grep -n -i 'related' .claude/docs/reference-index.md` returns the six table headers and row text only.
  2. Discriminating measurement rather than a reading: for every indexed `.claude/hooks/tests/test-*.ts` row whose file exists, extract every quoted `.claude/...` path in the test source and check it against the row's Related cell. `indexed_hook_test_rows_on_disk=50 related_complete=34 related_incomplete=16`. Named examples include the row this chunk cites as its own shape precedent, `test-blueprint-checkpoint-cadence.ts` (missing two `blueprints/` paths it reads), `test-write-lane-reachability.ts` (missing six), and `test-hooks-selftest-hermeticity.ts` (missing four).
- Result: no completeness contract exists, and 16 of 50 inherited rows would violate one if it did. The `SKILL.md` omission is therefore within the file's established convention and is not a defect; I file no finding for it and withdraw the concern. Bounded to the Related column of indexed hook-test rows measured by quoted-path extraction; it is not a claim that every row's curation is well chosen.

### F-framework-judge-0-13 — INFO — CHECKED — the appended qualifier is unreachable by every index consumer

- Where: the repair delta `015ef442..077180ff`, whose only non-`.akrogon/` change is `.claude/docs/reference-index.md:654-656`.
- What was checked: the `Collateral` question for this round — whether appending a sentence inside a Purpose cell can change any consumer's behaviour.
- Evidence:
  - `grep -rln 'reference-index' .claude/hooks issues/.scripts package.json` returns 20 paths. Of those, the ones that parse index rows read the first cell or the row key only: `issues/.scripts/lifecycle/grounding-scan.ts:61-64` is `const row = /^\|\s*`([^`]+)`\s*\|/.exec(line.trim())` returning that first cell, with the comment at `:58-60` stating that `audit-reference-index-drift.ts` parses the same shape. `issues/.scripts/reference-index-row-manifest.ts` validates a manifest entry's first cell against its key (`:64-65`) and counts identical row lines (`:155`, `:195`); it reads no Purpose text. The `reference-index-rows` strings in `commit-reference-index-rows.ts:112` and `merge-status-reconciliation.ts:316` are a lock purpose and a union member, not index parsing.
  - Both index-reading hook tests at `df2af312`: `bun .claude/hooks/tests/test-extension-selection-flow.ts` → `Results: 6 passed, 0 failed`; `bun .claude/hooks/tests/test-merge-docs-scripts.ts` → `Results: 30 passed, 0 failed`.
  - Pathset unchanged: `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'` → exit 0.
- Result: no consumer reads the changed text, so the collateral answer for this round is `no`. Bounded to the consumers reachable from the string `reference-index` under `.claude/hooks`, `issues/.scripts` and `package.json`, plus the two hook tests actually executed.

Verification: derived the delta before reading its stated contract — `git --no-pager diff e2c22ad9..df2af312` is three Purpose cells in `.claude/docs/reference-index.md`, one line in `brief.md`, sixteen in `chunk-01.md`, and the three round-1 judge artifacts — then read `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `qa/chunk-01.md`, the round-1 verdict and repair, and my own C1. I read no other hunting seat's report. Executed rather than traced wherever the path could be run: all four current `## Verification` commands at `df2af312` (V1 0, V2 0, V3 0, V4 0) and the two discriminating ones against `git show 587b98de:.claude/docs/reference-index.md` (V1 1, V3 1); the F-J3 qualifier sweep (`total_indexed_test_rows=50 lacking_qualifier=0`, exit 0); a cell/uniqueness count over all five touched rows (`cells=3`, `rows=1` each); the three satellite-token tests run directly (`6 passed`, `2 passed 3 failed`, `3 passed`); the two index-reading hook tests (`6 passed`, `30 passed`); and the Related-column completeness measurement (`related_complete=34 related_incomplete=16` of 50). Static reading was used only where there is nothing to run: the row-parsing regex in `grounding-scan.ts:61-64` and the manifest validation in `reference-index-row-manifest.ts:64-65,155,195`. Reproduced the repair's own disputed evidence rather than accepting it: its `grep -rln 'reference-index' ...` line describes the result as "two hook tests", and the command actually returns 20 paths — the two hook tests are the only ones among them that execute, which is why the conclusion still holds, but the quoted characterisation of the output is not what the command prints. Checkpoint audit window for this seat: start `e2c22ad943dc0289fac71c04ff4eb3414d111de2`, the terminal revision this seat reported in C1, end `df2af312bfe7b5994ecbff292710dd6f6e02f740`, a named revision and not `HEAD`; `git --no-pager diff e2c22ad9..df2af312 -- .akrogon/reference-index-rows/` covers `brief.md`, `chunk-01.md` and the three judge artifacts, all read in full, and shows `design.md`, `verification.md` and `qa/chunk-01.md` untouched in the window. Terminal checkpoint revision read: `df2af312bfe7b5994ecbff292710dd6f6e02f740`. Two carried items stay open and are not filed as findings: the `js-yaml@5.4.1` environment defect (round-1 verdict open gap 1, inherited, unchanged by the repair) and the finding-id collision between the two round-1 hunter reports, which this round's dispatch id scheme resolves going forward. No repository file was written by this seat other than this report.

spend: total=3779393 tokens (input=82, cache-write=238673, cache-read=3471077, output=69561), harness=Claude Code, source field `message.usage` summed over the 41 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/b67f33b6-6b7c-450a-bda1-f432dec726fa.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `b67f33b6-6b7c-450a-bda1-f432dec726fa`, role=judge-hunt-round-2, seat=framework-judge-0, attempt 1, measured immediately before the report commit.

## C3

Ids continue this seat's running count from 13. Round 3's delta carries no code change, so this round
is the repairs and the reachable regressions since `df2af312`, my C2 terminal revision.

Filed: Yes — `db7c1c59` and `b8f410db` fix `F-framework-judge-0-8` and `F-framework-judge-0-9` on the surfaces the round-2 verdict named, and both acceptance checks are green under my own re-run; one row the `F-framework-judge-0-8` repair rewrote now names the wrong required-heading set (F-framework-judge-0-14).
Collateral: no — scope is the delta `df2af312..29693ce8`, whose `git --no-pager diff --name-only df2af312 29693ce8 -- . ':!.akrogon/'` is empty, so no runtime, `issues/.scripts/`, test or index path is touched; the two index-reading hook tests stay green at `29693ce8` (evidence in F-framework-judge-0-17).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` `## Completion` at `29693ce8`, whose only change in the window is the `### Verification state` proof cell. Every field reproduces against the commits and the committed reports, and `completionHalf(chunk-01.md, CHUNK_COMPLETION_FIELDS)` returns `{"status":"filled"}` (evidence in F-framework-judge-0-14). The defect this round is inside the QA artifact the cell cites, not in a claim the checkpoint itself makes, so it is filed as its own block rather than as a wrong carry-over.
Verdict: FINDINGS (1)

### F-framework-judge-0-14 — LOW — LOGIC — the repaired QA row names a required-heading set the reconciler does not enforce, and no committed proof measures the set it does

- Where: `.akrogon/reference-index-rows/qa/chunk-01.md:22` at `29693ce81d7ad4a25f4dde87ea3e1c5548da7865` (file content hash `19750a4db234c0e2a392f02bee5c593aef86fb9e58eaf9edefb9e7f5f04f33b6`), read against `.akrogon/reference-index-rows/chunk-01.md:74-77` at the same revision (hash `d2ee2743b81c19d9df50c7c4d7b66eab2dcd5233097ee96cbb807049579e7b23`).
- Contract requirement: the checkpoint's `### Verification state` names `qa/chunk-01.md` as one of the item's two proofs, and that report's preamble at `:7-8` claims, verbatim, "every check below was re-run at the pinned revision by the round-2 repair seat". The `Completion headings` row is one of the five checks it makes that claim for.
- What breaks: the round-2 repair replaced the inherited evidence text "All eight required headings are present in `chunk-01.md`" with a named set of eight `##` chunk-skeleton headings — `## Goal`, `## Read first`, `## Symbols to change`, `## Owned paths`, `## Must not change`, `## Verification`, `## Acceptance criteria`, `## Ownership`. That set is not a required-heading set anywhere in the lifecycle. The only eight-heading set the reconciler enforces is `CHUNK_COMPLETION_FIELDS` (`/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/step-table.ts:84-93`), eight `###` completion-half fields, gated at `packet.ts:129` where `completionHalf(file.text, CHUNK_COMPLETION_FIELDS).status !== 'filled'` blocks the chunk. The other `##` set in the same file, `PACKET_HEADINGS` (`packet.ts:18-29`), has ten members, four of which `chunk-01.md` does not carry and three of the row's eight are not in it. The row's own label is `Completion headings`, and none of the eight names it lists is a completion heading. The inherited text was ambiguous and its count of eight matched the enforced set exactly; the repair resolved that ambiguity in the wrong direction, so the checkpoint's cited proof now asserts a check nobody defines, and the check the reconciler actually gates on is measured by no committed artifact. The underlying state is sound — the probe below returns `filled` — so this is a right conclusion resting on a claim that names the wrong thing, the same shape as the accepted `F-framework-judge-0-8`.
- Trigger: read `chunk-01.md` `### Verification state` → `qa/chunk-01.md:22`, and check its eight names against `CHUNK_COMPLETION_FIELDS`. Zero of eight match.
- Evidence: the reconciler's own functions, executed against the item's checkpoint, plus the two heading sets read at source.
  ```
  $ bun probe-completion.ts .akrogon/reference-index-rows/chunk-01.md
  CHUNK_COMPLETION_FIELDS count = 8
  ### Premises to examine, weakest first | ### Preserved invariants | ### Alternatives rejected | ### Decisions made | ### Done | ### Next | ### Surprises and gotchas | ### Verification state
  completionHalf(chunk-01.md) = {"status":"filled"}
  exit=0

  $ grep -n 'Completion headings' .akrogon/reference-index-rows/qa/chunk-01.md
  22:| Completion headings | PASS | The eight required chunk headings `## Goal`, `## Read first`, `## Symbols to change`, `## Owned paths`, `## Must not change`, `## Verification`, `## Acceptance criteria`, `## Ownership` are present in `chunk-01.md` |

  $ grep -n 'PACKET_HEADINGS' -A 11 /home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/packet.ts
  18:export const PACKET_HEADINGS = [ '## Item', '## How to work this chunk', '## Goal', '## Read first',
     '## Symbols to change', '## Owned paths', '## Must not change', '## Decisions this item names',
     '## Done means', '## Completion half — headings to fill' ]        (ten members, not eight)

  $ grep -ni 'heading' .akrogon/reference-index-rows/judge/round-2/repair.md
  (no output, exit 1 — the repair proof records no run of this check)
  $ grep -ni 'heading' .akrogon/reference-index-rows/judge/round-2/verdict.md
  (no output, exit 1)
  ```
  The probe source is held at `/tmp/claude-1000/-home-ivan-…/a307fc9c-9811-4a9b-ae19-10c2a0772c73/scratchpad/probe-completion.ts`; it imports `completionHalf` and `CHUNK_COMPLETION_FIELDS` from the akrogon checkout and writes nothing. Executed rather than traced because the gate is a pure function this worktree can call.
- Attribution: the row itself is inherited from `10f06402 docs(reference-index-rows): add chunk QA report`, where it read "All eight required headings are present in `chunk-01.md`" (`git show 10f06402:.akrogon/reference-index-rows/qa/chunk-01.md` line 15). The wrong naming is introduced by this window's repair: `git --no-pager blame -L 22,22 -- .akrogon/reference-index-rows/qa/chunk-01.md` → `b8f410dbc`, and the "every check below was re-run" preamble at `:5-8` is `b8f410dbc` as well. Charged to `b8f410db`, not to `10f06402`.
- Fix and acceptance: inside the same QA artifact, rewrite the `:22` evidence cell to the set the reconciler enforces and to what was measured — the eight `CHUNK_COMPLETION_FIELDS` `###` headings plus the spend line, with `completionHalf(chunk-01.md, CHUNK_COMPLETION_FIELDS)` → `{"status":"filled"}` as the evidence. No other row and no other file needs to move. Acceptance, red at `29693ce8` and green after:
  ```
  bun -e 'const q=await Bun.file(".akrogon/reference-index-rows/qa/chunk-01.md").text();
    const row=q.split("\n").find(l=>l.startsWith("| Completion headings |")) ?? "";
    const want=["### Premises to examine, weakest first","### Preserved invariants","### Alternatives rejected","### Decisions made","### Done","### Next","### Surprises and gotchas","### Verification state"];
    const missing=want.filter(h=>!row.includes(h));
    if(missing.length){console.error(missing.length+"/8 enforced completion fields absent from the row");process.exit(1)}'
  ```
  At `29693ce8` it prints `8/8 enforced completion fields absent from the row` and exits 1. It exits 0 only when the row names the set `packet.ts:129` actually gates on. The state check that must stay green alongside it is the probe above returning `{"status":"filled"}`.

### F-framework-judge-0-15 — INFO — CHECKED — both round-2 repairs land on the surfaces the verdict named and their acceptance checks discriminate

- Where: `.akrogon/reference-index-rows/qa/chunk-01.md`, `.akrogon/reference-index-rows/chunk-01.md:74-77` and `.akrogon/reference-index-rows/verification.md` `## Corrections to creation-locked design lines`, at `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`.
- What was checked: the two accepted defect findings from my C2 — `F-framework-judge-0-8` (the QA report is an unpinned moving reference) and `F-framework-judge-0-9` (the two creation-locked corrections were written outside the record the round-1 verdict named) — re-run as the filed acceptance checks rather than read from the repair proof.
- Evidence: both filed acceptance checks executed by this seat at `29693ce8`.
  ```
  $ bun -e '...QA revision pin vs HEAD chunk-01.md blob...'
  pinned db7c1c596dc573ca18c321a0bc8b45032e06d260 20e80e345b4cabb76ea4660b96f6203bcc0e6024 head 20e80e345b4cabb76ea4660b96f6203bcc0e6024 MATCH
  exit=0

  $ grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md
  exit=0

  $ git --no-pager log --oneline df2af312..HEAD -- .akrogon/reference-index-rows/chunk-01.md
  db7c1c59 repair(reference-index-rows): checkpoint proof cell and creation-locked design corrections
  ```
  The pin resolves because `chunk-01.md` changed exactly once in the window and the pinned commit is that change, so the QA report covers the `## Verification` set now at `29693ce8`. `design.md` is byte-unchanged in the window, which is what the round-1 verdict required of this branch of its routing.
- Result: both repairs hold on their own acceptance checks. Bounded to those two checks run in this worktree at this revision; it says nothing about the fifth QA row, which F-framework-judge-0-14 files separately.

### F-framework-judge-0-16 — INFO — CHECKED — the row proof rejects a duplicated row, so the "exactly one" half of A6 is measured

- Where: `.akrogon/reference-index-rows/chunk-01.md:32` and `:44` at `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`.
- What was checked: A6's stronger half. Rounds 1 and 2 measured that the row proof goes red against the base index, which proves it catches a *missing* row. Nothing had measured that it catches a *duplicate*, which is the half A6 and the corrected `design.md:56` text both rest on ("exactly one row", "fails on both a missing row and a spurious one").
- Evidence: a mutated copy of the index rather than an argument — row `654` duplicated in a scratch copy, the contract command re-pointed at it.
  ```
  $ awk 'NR==654{print;print;next}{print}' .claude/docs/reference-index.md > dup-index.md
  $ grep -cF '| `.claude/hooks/tests/test-satellite-token-output-contract.ts` |' dup-index.md
  2
  $ ( for p in <the three test paths>; do test "$(grep -cF "| \`$p\` |" dup-index.md)" = 1 || exit 1; done )
  dup-index row proof exit=1
  ```
  Against the unmutated index the same command exits 0, and against `git show 587b98de:.claude/docs/reference-index.md` it exits 1 on a count of 0. So the check discriminates in all three directions: zero rows, one row, two rows.
- Result: A6's "exactly one" wording is backed by the command it names, and the corrected `design.md:56` text recorded at `verification.md` is measured rather than asserted. Bounded to the three item paths and this command; no claim is made about the index's other 700-odd rows.

### F-framework-judge-0-17 — INFO — CHECKED — the round-3 window changes no path outside the item folder and the item's contract set is still green

- Where: the delta `df2af312bfe7b5994ecbff292710dd6f6e02f740..29693ce81d7ad4a25f4dde87ea3e1c5548da7865`.
- What was checked: the `Collateral` question for this round, and whether the four `chunk-01.md` `## Verification` commands and the index consumers regressed across the window.
- Evidence:
  ```
  $ git --no-pager diff df2af312 29693ce8 -- . ':!.akrogon/'
  (no output — no path outside the item folder changed)

  V1 row proof      @29693ce8 exit=0   @git show 587b98de:… exit=1
  V2 drift audit    exit=0  {"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored greps @29693ce8 exit=0   @git show 587b98de:… exit=1
  V4 pathset        exit=0
  $ git --no-pager diff --check "$(git merge-base main HEAD)" HEAD   → exit=0
  $ bun .claude/hooks/tests/test-extension-selection-flow.ts   → Results: 6 passed, 0 failed
  $ bun .claude/hooks/tests/test-merge-docs-scripts.ts         → Results: 30 passed, 0 failed
  $ grep -o 'test-satellite-token-[a-z-]*' package.json        → no match
  $ git status --porcelain                                     → empty
  ```
  The last two re-measure the three rows' qualifier claim from a second direction: `hooks:selftest` is an explicit `&&`-chained list of named test paths in `package.json`, not a directory scan, so "not chained into `hooks:selftest`" cannot be falsified by glob discovery, and none of the three paths appears in any script string.
- Result: the collateral answer for this round is `no`, and the contract set holds at `29693ce8`. Bounded to the commands above; the two hook tests are the only executing index consumers, as `F-framework-judge-0-13` established.

### F-framework-judge-0-18 — INFO — CHECKED — the corrections appended to `verification.md` carry the round-1 text and both cited facts reproduce

- Where: `.akrogon/reference-index-rows/verification.md` `## Corrections to creation-locked design lines` at `29693ce8` (content hash `3c7fa6095374d457a7b2b33e4e75bbbd721eb2d44de1a2dc8f4354a009d83b83`), read against `.akrogon/reference-index-rows/judge/round-1/repair.md:33-34`.
- What was checked: the repair's claim that both corrections are "carried verbatim" from `judge/round-1/repair.md:33-34`, and whether the correction text is itself true.
- Evidence:
  - Whitespace-normalised comparison of the `design.md:56` corrected-text quote in both files → identical. Item 2's substantive correction, "four-column" should read "three-column", is identical; the two differences are the finding-id spelling (`F-judge-1-J1` → `judge-1/F-J1`) and a supporting sentence replaced by the measuring command the verdict's routing asked each correction to name, which the section's own opening sentence discloses.
  - The cited facts run: `sed -n '46p;56p' .akrogon/reference-index-rows/design.md` still prints the "four-column" sentence and the false drift-audit discharge, so both corrections still have a target; `sed -n '23,24p' .claude/docs/reference-index.md` → `| Path | Purpose | Related Docs |` and `|---|---|---|`, three columns.
  - The classifier claim: `rowForChange` returns `null` for `modified` entries — read at `issues/.scripts/reference-index-change-classifier.ts:132-152`, whose final statement is `return entry.changeKind === 'renamed' ? renamedRow(...) : null`, with `added` and `deleted` handled above it. The three test files' first commit is `55deabad` for all three (`git log --oneline --diff-filter=A -1` per path) and `git merge-base --is-ancestor 55deabad 587b98de` → exit 0, so they are ancestors of the merge base and never enter the branch diff.
- Result: the corrections are faithful to their source and both are true. The section's `:129-152` line range for `rowForChange` starts three lines above the function's `export`; the range contains the whole function and the claim it supports is correct, so I file no block for it. Bounded to the text comparison and the four commands above.

Verification: derived the window before reading its stated contract — `git --no-pager diff --stat df2af312 29693ce8` is seven files, all under `.akrogon/reference-index-rows/`, and `git --no-pager diff df2af312 29693ce8 -- . ':!.akrogon/'` is empty, so no code changed this round — then read `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `qa/chunk-01.md`, the round-2 verdict and repair, and my own `C1` and `C2`. I read no other hunting seat's report. Executed rather than traced wherever the path could be run: both C2 acceptance checks (`exit=0`, `exit=0`); all four `## Verification` commands at `29693ce8` (V1 0, V2 0, V3 0, V4 0) and the two discriminating ones against `git show 587b98de:.claude/docs/reference-index.md` (V1 1, V3 1); a duplicated-row mutation of the index (row proof `exit=1` on a count of 2); the reconciler's own `completionHalf(chunk-01.md, CHUNK_COMPLETION_FIELDS)` → `{"status":"filled"}` with `CHUNK_COMPLETION_FIELDS count = 8`; the two index-reading hook tests (`6 passed`, `30 passed`); `git --no-pager diff --check` (`exit=0`); `git status --porcelain` (empty). Static reading was used only where there is nothing to run: `PACKET_HEADINGS` at `packet.ts:18-29`, the gate call at `packet.ts:129`, and `rowForChange` at `reference-index-change-classifier.ts:132-152`. Reproduced the repair's own evidence rather than accepting it: its `F-framework-judge-0-8` line claims all four `## Verification` commands and both discriminating runs, which reproduce; its `F-framework-judge-0-9` line claims the corrections are carried verbatim, which reproduces for the substantive text with the two disclosed differences recorded in `F-framework-judge-0-18`; and its `## Attempt 2 re-verification` claim that `git --no-pager diff --name-only a16789c6..48bb6743` lists exactly `chunk-01.md`, `judge/round-2/repair.md`, `qa/chunk-01.md` and `verification.md` reproduces exactly. Checkpoint audit window for this seat: start `df2af312bfe7b5994ecbff292710dd6f6e02f740`, the terminal revision this seat reported in `C2`, end `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`, a named revision and not `HEAD`; `git --no-pager diff df2af312 29693ce8 -- .akrogon/reference-index-rows/` covers `chunk-01.md` (one proof cell), `qa/chunk-01.md`, `verification.md`, both hunter reports and both round-2 judge artifacts, and the non-report files were read in full. Terminal checkpoint revision read: `29693ce81d7ad4a25f4dde87ea3e1c5548da7865`. Two carried items stay open and are not filed as findings, both unchanged by a window that touched no code: the inherited `js-yaml@5.4.1` resolution defect behind `test-satellite-token-location-gate.ts` (round-2 verdict open gap 1) and the inherited `.dependency-cruiser-known-violations.json` baseline behind the `quality.ts gate` `architecture` step (open gap 2). One unproven concern for a later round as a premise to measure: the seven no-change `- [x]` entries at `judge/round-2/repair.md:22-28` name `0c73f046` as their commit but were written by `29693ce8`, and neither commit appears in the artifact's `repair_commits:` field at `:9` — I could not establish that any consumer parses that field, so I filed nothing. No repository file was written by this seat other than this report.

spend: total=6008571 tokens (input=110, cache-write=289043, cache-read=5637197, output=82221), harness=Claude Code, source field `message.usage` summed over the 55 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/a307fc9c-9811-4a9b-ae19-10c2a0772c73.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `a307fc9c-9811-4a9b-ae19-10c2a0772c73`, role=judge-hunt-round-3, seat=framework-judge-0, attempt 1, measured immediately before the report commit.
