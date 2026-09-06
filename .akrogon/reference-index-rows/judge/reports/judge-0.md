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

## C4

Ids continue this seat's running count from 18. The branch was rebased after round 3, so my C3
terminal revision `29693ce8` is no longer reachable. This round's window is
`a6aed9a0c7e17e147aea89555178db634b283b12..dad00299a3ffad510a6253f3771e2232ab930915`, where
`a6aed9a0` is the on-branch commit carrying the same patch as `29693ce8`
(`git --no-pager diff <c>^ <c> | git patch-id --stable` → `7e9a807029760fb80233f8e85ad942e601f5d057`
for both). The window carries no code change, so this round is the post-rebase repairs and the
reachable regressions since that revision.

Filed: Partly — `b67d8e84` and `dad00299` fix the one thing the rebase actually broke, the QA report's
pin naming an unreachable commit, and both re-verifications reproduce under my own runs; `de7c43d3`
repins round 1 on the same grounds but introduces a false retraction of a reproducing evidence line
(F-framework-judge-0-19), a miscounted replacement figure (F-framework-judge-0-20), and leaves the one
identity field the rebase invalidated that its sibling artifact corrected (F-framework-judge-0-21).
Collateral: no — scope is the delta `a6aed9a0..dad00299`, whose
`git --no-pager diff --name-only a6aed9a0 dad00299 -- . ':!.akrogon/'` is empty. The one non-item path
that appears in a `29693ce8..HEAD` range, `issues/.scripts/lifecycle/execution-policy.ts`, is the
advanced merge base's own commit and not branch work (evidence in F-framework-judge-0-24).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` `## Completion` at
`dad00299` (content hash `d2ee2743b81c19d9df50c7c4d7b66eab2dcd5233097ee96cbb807049579e7b23`,
byte-identical to the revision I audited in C3). It is unchanged in the window, every field still
reproduces against the commits and the committed reports, and the `587b98de` base references it
carries still resolve and still discriminate after the merge base moved (evidence in
F-framework-judge-0-22).
Verdict: FINDINGS (3)

### F-framework-judge-0-19 — MEDIUM — LOGIC — the round-1 repair retracts an evidence line that does reproduce, by re-running a different script than the one the finding filed

- Where: `.akrogon/reference-index-rows/judge/round-1/repair.md:46` at
  `dad00299a3ffad510a6253f3771e2232ab930915` (file content hash
  `822343be2b2f3de745038829940f65e1d7cda822cb7f9156e9448176195f8573`), and the same claim in the
  commit message of `de7c43d37b15ed4d7eca1e7e84d4c961551e3702`.
- Contract requirement: the rulebook's evidence rule — a filed acceptance check is the standard a
  repair is measured against, and an evidence line that does not reproduce voids its block. `:46`
  asserts, verbatim: "attempt 1 recorded this as green under an unscoped sweep over *every* indexed
  `.claude/hooks/tests/test-*.ts` row, reporting `ok: every unregistered indexed test row carries the
  qualifier`. That claim does not reproduce." The commit message states it as fact: "F-judge-0-J3
  claimed a green sweep over every unregistered indexed test row; that sweep is red on the inherited
  test-lock-ownership.ts row".
- What breaks: my C1 `F-J1`-series finding `F-J3` filed two different scripts. Its `Evidence` sweep
  only lists unregistered rows; its `Fix and acceptance` script is the one that decides red or green,
  and that script exempts a row carrying the sibling qualifier convention through the regex
  `/not chained|documented preload|not package-script chained/`. `test-lock-ownership.ts:659` reads
  "…when run with its documented preload command", which is the convention `F-J3`'s own text names as
  the precedent, so the acceptance script exempts it by construction. Attempt 1 named "The finding's
  sweep script" and quoted that script's own messages. Re-running the filed acceptance script at
  `dad00299` returns `bad=0`, `ok: every unregistered indexed test row carries the qualifier`,
  `exit=0`, and at the pre-repair revision `afd9dbe9` it returns `bad=3` naming exactly the three
  paths attempt 1 recorded. Attempt 1's line reproduces item for item. What attempt 2 re-ran is the
  evidence sweep with the exemption dropped, which is a different check. The consequence is not
  cosmetic: this is the committed proof a verifier reads to judge whether the round-1 repair landed,
  and it now records a sound acceptance as non-reproducing. It also reads directly against my C2
  `F-framework-judge-0-11`, whose `total_indexed_test_rows=50 lacking_qualifier=0` the round-2 verdict
  accepted, and it points a later seat at `:659`, an inherited row outside the chunk's owned write
  path.
- Trigger: read `:46`, then run the acceptance script quoted in `judge/reports/judge-0.md` `## C1`
  `F-J3` `Fix and acceptance` at `HEAD`. It exits 0, not 1.
- Evidence: both scripts run in this worktree at `dad00299`, and the filed one also run against the
  pre-repair index.
  ```
  === the filed F-J3 acceptance script (exemption regex intact) @HEAD ===
  bad=0
  ok: every unregistered indexed test row carries the qualifier
  sweep_a_exit=0

  === the same script against git show afd9dbe9:.claude/docs/reference-index.md ===
  bad=3
    .claude/hooks/tests/test-satellite-token-output-contract.ts
    .claude/hooks/tests/test-satellite-token-location-gate.ts
    .claude/hooks/tests/test-satellite-token-edge-registration.ts
  sweep_pre_exit=1

  === the sweep attempt 2 actually re-ran (exemption dropped) @HEAD ===
  total_indexed_test_rows=50 unregistered=4
  .claude/hooks/tests/test-lock-ownership.ts
  lacking=1
  sweep_b_exit=1

  $ grep -nF '| `.claude/hooks/tests/test-lock-ownership.ts` |' .claude/docs/reference-index.md
  659:| `.claude/hooks/tests/test-lock-ownership.ts` | Lock ownership and concurrent-writer regression
      fixture rooted through the sandbox-aware `.spec/` seam when run with its documented preload
      command. | … |
  ```
  Executed rather than traced: both scripts are pure reads of the index and `package.json` and are
  safely runnable here. `afd9dbe9` is the branch-reachable equivalent of the `015ef442` attempt 1
  named (`git patch-id --stable` → `a10114282492809b0d4bc227a98da92362dc9dd2` for both), so the red
  counterfactual is the same tree attempt 1 measured.
- Attribution: introduced by this window. `git --no-pager blame -L 46,46 -- .akrogon/reference-index-rows/judge/round-1/repair.md`
  → `de7c43d37`. The `:659` row itself is inherited and untouched, which `:46` states correctly.
- Fix and acceptance: replace the `**Attempt-1 correction:**` sentence with what the two runs show —
  attempt 1's line reproduces under the script `F-J3` filed; the unscoped evidence sweep, which the
  finding did not file as its acceptance, is red on the inherited `:659` row because that row uses the
  "documented preload" form of the same qualifier convention. Keep the scoped acceptance the repair
  added; it is valid and green. Acceptance, red at `dad00299` and green after:
  ```
  grep -Fq 'That claim does not reproduce' .akrogon/reference-index-rows/judge/round-1/repair.md && exit 1 || exit 0
  ```
  paired with the state check that must stay green alongside it, the filed `F-J3` acceptance script
  at `HEAD` → `exit=0` and against `git show afd9dbe9:.claude/docs/reference-index.md` → `exit=1`.

### F-framework-judge-0-20 — LOW — LOGIC — the corrected index-consumer count is itself wrong

- Where: `.akrogon/reference-index-rows/judge/round-1/repair.md:80` at
  `dad00299a3ffad510a6253f3771e2232ab930915` (file content hash
  `822343be2b2f3de745038829940f65e1d7cda822cb7f9156e9448176195f8573`).
- Contract requirement: the same evidence rule. The bullet is written as a correction of a miscount:
  "`grep -rln 'reference-index' .claude/hooks issues/.scripts package.json` lists 21 paths. Attempt 1
  described this as "two hook tests", which is wrong and is corrected here."
- What breaks: the command returns 20 paths, not 21, in this worktree and at the revision the bullet
  names. A quoted output that does not reproduce voids the line it supports, and this line is the
  bullet's whole basis for asserting the collateral surface was enumerated. The bullet's conclusion —
  that no consumer reads the Purpose column — is correct and I confirm it separately, so this is a
  right conclusion carrying a wrong number, in the one bullet whose stated purpose is fixing a wrong
  number.
- Trigger: run the quoted command at `HEAD` and count the lines.
- Evidence:
  ```
  $ grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l
  20
  $ grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | nl | tail -3
      18  issues/.scripts/quality/dependency-cruiser.config.cjs
      19  issues/.scripts/quality/quality-contract.ts
      20  package.json
  ```
  The count is stable across the revision the bullet names. The tracked trees are identical
  (`git --no-pager diff --name-only 611c43cd dad00299 -- . ':!.akrogon/'` → empty) and
  `git grep -l 'reference-index' <rev> -- .claude/hooks issues/.scripts package.json | wc -l` returns
  `20` at both `611c43cd` and `HEAD`. The untracked tree `grep -r` also walks is unchanged in the
  window and contributes nothing: `grep -rl 'reference-index' issues/.scripts/node_modules | wc -l` →
  `0`, and `stat -c '%y' issues/.scripts/node_modules` → `2026-09-05 13:56:40`, before `de7c43d3` at
  `18:08:27`.
- Attribution: introduced by this window. `git --no-pager blame -L 80,80 -- .akrogon/reference-index-rows/judge/round-1/repair.md`
  → `de7c43d37`. My own C2 `F-framework-judge-0-13` recorded the same command returning 20 paths one
  round earlier.
- Fix and acceptance: change `21 paths` to `20 paths` on `:80`. Nothing else in the bullet moves.
  Acceptance, red at `dad00299` and green after:
  ```
  test "$(grep -oE 'lists [0-9]+ paths' .akrogon/reference-index-rows/judge/round-1/repair.md)" \
     = "lists $(grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l) paths"
  ```

### F-framework-judge-0-21 — LOW — LOGIC — the round-1 repair header keeps the pre-rebase merge base while repinning every field beside it

- Where: `.akrogon/reference-index-rows/judge/round-1/repair.md:7` at
  `dad00299a3ffad510a6253f3771e2232ab930915`, read against
  `.akrogon/reference-index-rows/judge/round-2/repair.md:7` at the same revision (content hash
  `5fe0ae475c5bfa71c21ebbb87a4750781714526cb2c5cb728070660918a1c8cb`).
- Contract requirement: the artifact's own stated purpose for attempt 2, at `:15-22`, is that "every
  checkbox therefore named a commit that is not on the item branch, which the step's own rule
  forbids", and that the identity fields were rewritten to on-branch revisions. `merge_base:` is one
  of those identity fields.
- What breaks: `:7` reads `merge_base: 587b98de829152fa9d83c3fe458f8f9bc3c57859`, and
  `git merge-base main HEAD` is `05de8ad095080108599b60980ac63814dea1e9e2`. It is wrong at every
  reachable revision of the file, not only at `HEAD`: the rebase moved the whole branch onto
  `05de8ad0`, so `git merge-base main a7cc7edd` — the commit the line blames to — is also `05de8ad0`.
  The sibling artifact `judge/round-2/repair.md:7` was corrected to `05de8ad0` in this same window, so
  the two repair proofs on one branch now state different merge bases. No consumer parses the field
  (`grep -n 'merge_base\|repair_commits\|pre_repair_head\|re_verified_at' /home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/*.ts`
  → no output; `repairStatus` at `judge-proofs.ts:189-199` reads only the `- [x] <id> <commit>` shape),
  so the harm is to a reader, and it is reachable: a successor re-deriving this round's base-index
  comparisons from the header would use `587b98de` believing it is the branch's fork point. Those
  comparisons still hold, but only by coincidence — `git rev-parse 587b98de:.claude/docs/reference-index.md`
  and `05de8ad0:.claude/docs/reference-index.md` are the same blob `92636810`, so main did not touch
  the index while advancing.
- Trigger: read `:7` and run `git merge-base main HEAD`.
- Evidence:
  ```
  $ sed -n '7p' .akrogon/reference-index-rows/judge/round-1/repair.md
  merge_base: 587b98de829152fa9d83c3fe458f8f9bc3c57859
  $ git merge-base main HEAD
  05de8ad095080108599b60980ac63814dea1e9e2
  $ git merge-base main a7cc7edd
  05de8ad095080108599b60980ac63814dea1e9e2
  $ grep -n '^merge_base:' .akrogon/reference-index-rows/judge/round-{1,2}/repair.md
  .akrogon/reference-index-rows/judge/round-1/repair.md:7:merge_base: 587b98de829152fa9d83c3fe458f8f9bc3c57859
  .akrogon/reference-index-rows/judge/round-2/repair.md:7:merge_base: 05de8ad095080108599b60980ac63814dea1e9e2
  $ git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:.claude/docs/reference-index.md
  92636810d6cf54c5cfad2c9d8cfe7140b8628c64
  92636810d6cf54c5cfad2c9d8cfe7140b8628c64
  ```
- Attribution: the line is inherited — `git --no-pager blame -L 7,7 -- .akrogon/reference-index-rows/judge/round-1/repair.md`
  → `a7cc7edd4`, the rebased attempt-1 commit. What is charged to `de7c43d3` is leaving it: the same
  commit rewrote `pre_repair_head` and `repair_commit` and added `re_verified_at`, three lines below
  and above it, on the stated grounds that the rebase invalidated them.
- Fix and acceptance: set `:7` to `merge_base: 05de8ad095080108599b60980ac63814dea1e9e2`, and keep the
  `587b98de` base-index comparisons in the body as they are — they are correct and the blob identity
  above is why. Acceptance, red at `dad00299` and green after:
  ```
  test "$(sed -n 's/^merge_base: //p' .akrogon/reference-index-rows/judge/round-1/repair.md)" \
     = "$(git merge-base main HEAD)"
  ```

### F-framework-judge-0-22 — INFO — CHECKED — the whole contract set survives the rebase and the base-index comparisons still discriminate

- Where: `.akrogon/reference-index-rows/chunk-01.md:32-35` and `:44`, and `brief.md:22`, at
  `dad00299a3ffad510a6253f3771e2232ab930915`.
- What was checked: the premise every artifact in this window rests on — that moving the merge base
  from `587b98de` to `05de8ad0` leaves the item's four `## Verification` commands green and leaves the
  two discriminating ones red against the unfixed state, so the hardcoded `587b98de` base index the
  contract names is still the right counterfactual.
- Evidence: all four commands run in this worktree at `dad00299`, the two discriminating ones also run
  against both candidate base indexes.
  ```
  V1 row proof      @HEAD exit=0 on counts 1,1,1
                    @587b98de exit=1   @05de8ad0 exit=1
  V2 drift audit    exit=0, {"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2",
                             "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored greps @HEAD exit=0       @587b98de exit=1
  V4 pathset        .claude/docs/reference-index.md alone, exit=0
  $ git --no-pager diff --check "$(git merge-base main HEAD)" HEAD   → exit=0
  $ git status --porcelain                                          → empty
  ```
  The two candidate bases are interchangeable for this item because main did not touch the index while
  advancing: `git rev-parse 587b98de:.claude/docs/reference-index.md` = `05de8ad0:…` = `main:…` =
  `92636810d6cf54c5cfad2c9d8cfe7140b8628c64`, and `git merge-base --is-ancestor 587b98de HEAD` →
  `exit=0`, so the contract's pinned base is still reachable. `git --no-pager diff main HEAD --
  .claude/docs/reference-index.md` is the two Purpose rewrites and the three added rows and nothing
  else.
- Result: the contract set holds at `dad00299` and the row and Purpose proofs still go red against the
  unfixed index. Bounded to these commands run in this worktree at this revision; it makes no claim
  about the tests executing or about a future main that does touch the index.

### F-framework-judge-0-23 — INFO — CHECKED — the QA repin lands on a branch-reachable commit and its acceptance probe still discriminates

- Where: `.akrogon/reference-index-rows/qa/chunk-01.md:3` at `dad00299` (content hash
  `c360662f2735bfc8a7914c399003b085dadab564bf318d3ed63b54c48e055cfb`), read against
  `.akrogon/reference-index-rows/judge/round-2/repair.md` `## Attempt 3 re-verification`.
- What was checked: the repair's central claim for this window — that the rebase left
  `F-framework-judge-0-8`'s pin naming an unreachable commit, that `b67d8e84` repaired it, and that
  the finding's filed acceptance probe is green again on an on-branch revision.
- Evidence: the finding's own probe re-run by this seat, plus the reachability facts it now depends
  on.
  ```
  $ bun -e '<the F-framework-judge-0-8 acceptance probe>'
  pin 33fbf061646db0daf9c58d80f196956344f419a1
  pinned-blob 20e80e345b4cabb76ea4660b96f6203bcc0e6024
  head-blob   20e80e345b4cabb76ea4660b96f6203bcc0e6024 MATCH
  qa_pin_exit=0
  $ git merge-base --is-ancestor 33fbf061 HEAD   → YES
  $ git merge-base --is-ancestor db7c1c59 HEAD   → NOT ancestor   (the pin the rebase broke)
  $ git --no-pager log --oneline -- .akrogon/reference-index-rows/chunk-01.md
  02ff389d  e5401989  230d5259  a7d519cc      (no change since 02ff389d, so the pin resolves uniquely)
  ```
  The report's own quoted audit output reproduces byte for byte, including the updated
  `"base_ref": "05de8ad095080108599b60980ac63814dea1e9e2"`.
- Result: the repin holds and the probe discriminates on a commit that survives a `git gc`. Bounded to
  the probe and the reachability checks above. One wording residual I measured and am not filing: `:9`
  calls `33fbf061` "the on-branch commit carrying this report", and the report was edited again at
  `b67d8e84`, so `33fbf061` carries an earlier version of it. The pin's job is to name a `chunk-01.md`
  revision and it does that correctly, so under the exclusion list there is no proven problem.

### F-framework-judge-0-24 — INFO — CHECKED — the window changes no path outside the item folder, and the one non-item path in the range is the advanced merge base's own commit

- Where: the delta `a6aed9a0c7e17e147aea89555178db634b283b12..dad00299a3ffad510a6253f3771e2232ab930915`.
- What was checked: the `Collateral` question for this round. A naive `29693ce8..HEAD` range lists
  `issues/.scripts/lifecycle/execution-policy.ts`, which would read as branch work touching the
  lifecycle scripts; the check is whether the branch introduced it.
- Evidence:
  ```
  $ git --no-pager diff --name-only a6aed9a0 dad00299 -- . ':!.akrogon/'
  (no output)
  $ git --no-pager log --oneline "$(git merge-base main HEAD)"..HEAD -- issues/.scripts/lifecycle/execution-policy.ts
  (no output — the branch has no commit touching it)
  $ git --no-pager log --oneline 29693ce8..HEAD -- issues/.scripts/lifecycle/execution-policy.ts
  05de8ad0 docs: drop the stale pass-context comment; dispatch prompts carry the packet inline
  $ git --no-pager show 05de8ad0 -- issues/.scripts/lifecycle/execution-policy.ts
  one comment line rewritten, no statement changed
  $ git --no-pager diff --name-only "$(git merge-base main HEAD)" HEAD
  .akrogon/reference-index-rows/… (14 item records) and .claude/docs/reference-index.md
  ```
  The two executing index consumers are green at `dad00299` on the new base:
  `bun .claude/hooks/tests/test-extension-selection-flow.ts` → `Results: 6 passed, 0 failed`;
  `bun .claude/hooks/tests/test-merge-docs-scripts.ts` → `Results: 30 passed, 0 failed`.
- Result: the collateral answer for this round is `no`. `execution-policy.ts` is inherited from the
  merge base `05de8ad0` and is a comment-only change, so it is neither branch work nor a behaviour
  change. Bounded to the diff ranges and the two hook tests above.

Verification: derived the window before reading its stated contract — `git --no-pager diff --stat a6aed9a0 dad00299` is six files, all under `.akrogon/reference-index-rows/`, and the same range restricted to `':!.akrogon/'` is empty, so no code changed this round — then read `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `qa/chunk-01.md`, both repair artifacts, the round-3 verdict, and my own `C1`, `C2` and `C3`. I read no other hunting seat's report. Established the rebase first, because it invalidates every carried revision: `git merge-base --is-ancestor 29693ce8 HEAD` → `NO`, and my C3 terminal revision maps to the on-branch `a6aed9a0` by `git patch-id --stable` (`7e9a807029760fb80233f8e85ad942e601f5d057` for both), as my C3 report commit `c934a85e` maps to `910fc079` (`b01183f7005d0726e3cc90a739d2fa4738c64419` for both). Executed rather than traced wherever the path could be run: all four `## Verification` commands at `dad00299` (V1 0, V2 0, V3 0, V4 0), the two discriminating ones against both `git show 587b98de:.claude/docs/reference-index.md` (V1 1, V3 1) and `git show 05de8ad0:.claude/docs/reference-index.md` (V1 1); the filed `F-J3` acceptance script at `HEAD` (`bad=0`, exit 0) and against `git show afd9dbe9:.claude/docs/reference-index.md` (`bad=3`, exit 1); the unscoped variant attempt 2 re-ran (`total_indexed_test_rows=50 unregistered=4`, `lacking=1`, exit 1); the `F-framework-judge-0-8` pin probe (`MATCH`, exit 0); the index-consumer command (`20`, cross-checked with `git grep -l` at `611c43cd` and `HEAD`, both `20`, and `grep -rl … node_modules` → `0`); both index-reading hook tests (`6 passed`, `30 passed`); `git --no-pager diff --check` (exit 0); `git status --porcelain` (empty). Reproduced the window's own disputed evidence rather than accepting it: the round-1 artifact's patch-id equivalences `e5401989` ≡ `077180ff` and `afd9dbe9` ≡ `015ef442` both reproduce exactly, its `## Attempt-1 correction` does not (F-framework-judge-0-19) and its `21 paths` does not (F-framework-judge-0-20); the round-2 artifact's attempt-3 claims — the broken pin, the repin, the reachability of `587b98de`, the new `base_ref`, and the empty non-item diff — all reproduce. Static reading was used only where there is nothing safely runnable against this item's live lifecycle state: `repairStatus` at `judge-proofs.ts:189-199` and the field grep over `reconciler/*.ts`. Checkpoint audit window for this seat: start `a6aed9a0c7e17e147aea89555178db634b283b12`, the on-branch equivalent of the terminal revision this seat reported in `C3`, end `dad00299a3ffad510a6253f3771e2232ab930915`, a named revision and not `HEAD`; `git --no-pager diff a6aed9a0 dad00299 -- .akrogon/reference-index-rows/` shows `chunk-01.md`, `design.md`, `brief.md` and `verification.md` all untouched in the window, and the six changed files are both hunter reports, both repair artifacts, the round-3 verdict and `qa/chunk-01.md`; the non-report files were read in full. Terminal checkpoint revision read: `dad00299a3ffad510a6253f3771e2232ab930915`. Two carried items stay open and are not filed as findings, both inherited and both unchanged by a window that touched no code: the `js-yaml@5.4.1` resolution defect behind `test-satellite-token-location-gate.ts` and the missing `.dependency-cruiser-known-violations.json` baseline behind the `quality.ts gate` `architecture` step. One unproven concern for a later round as a premise to measure: `verification.md:3` still carries `revision: 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd`, a pre-rebase commit that `git merge-base --is-ancestor` reports is not on the branch, and I could not establish that any consumer or reader routes off that field, so I filed nothing. No repository file was written by this seat other than this report.

spend: total=6423529 tokens (input=112, cache-write=341535, cache-read=6003755, output=78127), harness=Claude Code, source field `message.usage` summed over the 56 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/4f162dd4-829b-4482-8a36-c1e0ad2dc2d0.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `4f162dd4-829b-4482-8a36-c1e0ad2dc2d0`, role=judge-hunt-round-4, seat=framework-judge-0, attempt 1, measured immediately before the report commit.

## C5

Ids continue this seat's running count from 24. This round's window is
`dad00299a3ffad510a6253f3771e2232ab930915..4d01aaef200cacad7bc7f800f3f8d7c274c0be32`, from the
terminal revision this seat reported in `C4` to a named revision, not `HEAD`. I derived the window
before reading any stated contract: `git --no-pager diff --stat dad00299 4d01aaef` is eight files, all
under `.akrogon/reference-index-rows/`, and the same range restricted to `':!.akrogon/'` is empty, so
no code changed. This round is therefore the round-4 verdict and its repairs, the two open gaps the
round-4 verdict routed to this round, and the reachable regressions since `dad00299`. The last commit
in the window, `4d01aaef`, changes only `.akrogon/reference-index-rows/judge/reports/judge-1.md`,
which the dispatch forbids me to read; I established that path by `--name-only` and read none of it.

Filed: Yes for the three findings the repair claims — `F-framework-judge-0-19`, `-20` and `-21` all
land on the surfaces the round-4 verdict named and all three filed acceptance checks are green under
my own runs (`F-framework-judge-0-27`), and `F-framework-judge-1-9`'s mapping requirement holds row by
row (`F-framework-judge-0-28`). Not for the two gaps the round-4 verdict and `round-4/repair.md:80-84`
both defer to this round: gap 3 is now measured and is a real defect (`F-framework-judge-0-25`), and
hunting the round-1 and round-2 verdict bodies since the rebase turns up a false universal in the
text `f596387b` itself added (`F-framework-judge-0-26`).
Collateral: no — scope is the delta `dad00299..4d01aaef`, whose
`git --no-pager diff --name-only dad00299 4d01aaef -- . ':!.akrogon/'` is empty. The chunk's four
`## Verification` commands are green at `4d01aaef` and the two discriminating ones are red against both
base indexes, and both executing index consumers are green (evidence in `F-framework-judge-0-30`).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` `## Completion` at
`4d01aaef` (section content hash
`1f51104b2448328f8930d9f88cd20c4e49387586acba19517640631f5313d58d`). The file is untouched in the
window (`git --no-pager diff --stat dad00299 4d01aaef -- .akrogon/reference-index-rows/chunk-01.md`
is empty), no round-4 finding retracted any claim it carries, and its three re-measurable claims — the
vacuous-audit premise, the three-column invariant and the single-path implementation set — all
reproduce at `4d01aaef` (V2 `"rows": []` on base `05de8ad0` with V1 red against both base indexes; V4
exit 0). I audited the checkpoint diff for this seat's window rather than re-reading the file:
`git --no-pager diff --name-only dad00299 4d01aaef -- .akrogon/reference-index-rows/` lists eight
files, none of them `chunk-01.md`, `brief.md`, `design.md` or `verification.md`.
Verdict: FINDINGS (2)

### F-framework-judge-0-25 — MEDIUM — CODE — the verification record pins a revision the reconciler's own fingerprint rule rejects, and the run it records predates this item's repaired implementation

- Where: `.akrogon/reference-index-rows/verification.md:3` at
  `4d01aaef200cacad7bc7f800f3f8d7c274c0be32` (file content hash
  `3c7fa6095374d457a7b2b33e4e75bbbd721eb2d44de1a2dc8f4354a009d83b83`). The line was introduced in
  `bc151299f362af3fe46e58ae188b3a2c182b9f6a`
  (`git --no-pager log --oneline -S 'revision: 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd' -- .akrogon/reference-index-rows/verification.md`),
  so it is inherited and not introduced by this window. It is in scope under the scope test twice
  over: it is the proof artifact for the `verification` step this item already passed, and the
  round-4 verdict's open gap 3 routes it here verbatim as "a premise to measure".
- Contract requirement: the `verification` row of the reconciler step table,
  `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/step-table.ts:149-154`, declares
  `proof: { kind: 'revision-fingerprint', path: '.akrogon/{slug}/verification.md', field: 'revision' }`.
  `checkFingerprint` at `proof-rules.ts:209-228` parses that field and compares
  `codeTreeListing(revision)` against `codeTreeListing(branchHead)`, where `codeTreeListing`
  (`proof-reader.ts:126-138`) is `git ls-tree --full-tree <rev>` with the `.akrogon` entry filtered
  out. The field's contract is therefore: it names a revision whose non-`.akrogon` tree equals the
  branch head's.
- What breaks: it does not. `2da00b85` is a pre-rebase commit; its on-branch equivalent is
  `230d5259`, and neither matches. `2da00b85` differs from head on both `.claude`
  (`c8ee538e` vs `556ff21a`) and `issues` (`0e2b9951` vs `505579b2`); `230d5259` still differs on
  `.claude`. Sweeping every commit on the branch, the fingerprint matches only at `e5401989` and
  later — and `e5401989` is this item's own round-1 repair commit, whose sole code change is
  `.claude/docs/reference-index.md`, three lines rewritten. So the recorded gate run is a run of the
  tree *before* the repair the whole judge series was about. Two consequences. First, the committed
  gate evidence for this item does not cover the code that would merge. Second, the round-4 repair's
  widening of `F-framework-judge-0-21` — "every stale post-rebase identity field in this item's
  committed judge artifacts" — reaches all 18 identity fields in the five judge artifacts and reaches
  this one not at all, because `verification.md` is not a judge artifact; it is the one stale pin the
  post-rebase sweep was scoped past.
- Trigger: replay the `verification` row's own proof rule against the current branch. It returns
  `failed`. This also kills the premise I recorded on my `C4` `Verification:` line, that I could not
  establish a consumer for the field: `step-table.ts:150` is that consumer.
- Evidence: a read-only probe importing the reconciler's own exported readers
  (`loadContext`, `readBranchFile`, `branchHead`, `codeTreeListing`) and replaying
  `checkFingerprint`'s body, plus direct tree listings. Execution, not a trace.
  ```
  $ bun fingerprint-probe.ts
  revision field = 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd
  branch head     = 4d01aaef200cacad7bc7f800f3f8d7c274c0be32
  VERDICT failed: .akrogon/reference-index-rows/verification.md revision 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd does not match the branch head's code tree

  $ for r in 2da00b85 230d5259 e5401989 4d01aaef; do git ls-tree --full-tree $r | grep -E '\t(\.claude|issues)$'; done
  2da00b85  .claude=c8ee538e issues=0e2b9951
  230d5259  .claude=c8ee538e issues=505579b2
  e5401989  .claude=556ff21a issues=505579b2
  4d01aaef  .claude=556ff21a issues=505579b2

  $ HEADTREE=$(git ls-tree --full-tree HEAD | grep -v '\t\.akrogon$' | git hash-object --stdin)
  head code-tree digest = e5cd3febca2e951eb8903c4b7a5b8f716864877a
  # same digest computed for every commit in 05de8ad0..HEAD:
  differs 4b92bbb2 … differs bc151299 … differs afd9dbe9
  MATCH e5401989 repair(reference-index-rows): discriminating row proof, scoped A4 grep, row qualifiers, checkpoint corrections
  MATCH a7cc7edd … MATCH 4d01aaef   (every commit from e5401989 onward)

  $ git --no-pager show --stat e5401989 -- . ':!.akrogon/'
   .claude/docs/reference-index.md | 6 +++---
   1 file changed, 3 insertions(+), 3 deletions(-)
  ```
  Bounded routing claim, measured rather than assumed: this failed proof does not park the item today.
  `judge-stage.ts:172` returns `computeNextStep` only for non-judge phases, so `consistencyPark` never
  sees the `verification` row while `phase: judge-hunt` holds. Executing the reconciler's own
  `computeItemStep` for this item confirms a normal dispatch:
  ```
  $ bun step-probe.ts
  stored phase = judge-hunt
  computeItemStep = dispatch judge-hunt-round-5 -> judge [seat-dispatch] awaiting judge-0: .akrogon/reference-index-rows/judge/reports/judge-0.md lacks ## C5
  verification row verdict = {"status":"failed","reasons":[".akrogon/reference-index-rows/verification.md revision 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd does not match the branch head's code tree"]}
  ```
  I make no claim about what happens at the merge step; I claim the proof is `failed` now and that the
  gate run it records predates `e5401989`.
- Fix and acceptance: re-run the gate that `verification.md:5` names
  (`cd issues/.scripts && bun run quality`) at the current branch head, rewrite `revision:` to that
  head, and rewrite the same line's stale `merge base with main 587b98de…` to `05de8ad0…`, which the
  round-4 sweep also did not reach. Acceptance, executable and discriminating: the fingerprint probe
  above prints `VERDICT pass` after the change and prints the quoted `failed` line before it; and
  `test "$(sed -nE 's/^revision: ([0-9a-f]{40})$/\1/p' .akrogon/reference-index-rows/verification.md)" = "$(git rev-parse worktree-reference-index-rows)"`
  exits 0 after and 1 before. If the re-run gate is red on the two inherited defects already recorded
  at `verification.md:16-28`, the record says so as it does today; the pin is a separate obligation
  from the gate's colour.

### F-framework-judge-0-26 — LOW — LOGIC — the mapping paragraph added this window asserts a universal unreachability its own next sentence contradicts

- Where: `.akrogon/reference-index-rows/judge/round-1/verdict.md:174-175`
  (hash `d01d5d6e6cb13a303bc79751e391c1bbcd33a23046bbd5e565d8fb7d4f72c571`),
  `.akrogon/reference-index-rows/judge/round-2/verdict.md:205-206`
  (hash `45becc47ac535d85eb7f7d2be89e2f00ea12f8c9bf8b49315411de5297cf28aa`) and
  `.akrogon/reference-index-rows/judge/round-3/verdict.md:227-228`
  (hash `5955bf07591a0992ea93c99c282b94ec04c03d46da579682279fade845072e76`), all at
  `4d01aaef200cacad7bc7f800f3f8d7c274c0be32`. Introduced by this window's repair commit
  `f596387babd9eedfafd84afa15d1f1586de1f9af`, not inherited:
  `git --no-pager log --oneline -S 'revision this file named is now unreachable' -- …round-1/verdict.md …round-2/verdict.md`
  → `f596387b` alone, and the round-3 wording likewise.
- Contract requirement: the round-4 verdict accepted `F-framework-judge-0-21` and
  `F-framework-judge-1-9` to make these files' provenance correct after the rebase, and
  `round-4/repair.md:46` records the mapping sections as the discharge. A provenance section states
  facts about which commits are on the branch; a false one is the defect class the finding was
  accepted to remove.
- What breaks: the sentence, verbatim in rounds 1 and 2 — "the merge base moved from `587b98de` to
  `05de8ad0` and every revision this file named is now unreachable from
  `worktree-reference-index-rows`" (round 3: "none of the revisions this file named is reachable …
  any more"). It is false in all three files, and each file refutes it two sentences later with
  "`587b98de` is still an ancestor of `HEAD`". In `round-1/verdict.md` it is false twice over:
  `55deabad` is reachable as well, and it is named in the accepted `F-judge-0-J1` reason as the
  commit the three test files entered the tree in — an argument that depends on that commit being an
  ancestor of the merge base. Restricting the sentence to the header identity fields it was written
  about does not rescue it either: `round-1/repair.md`'s `merge_base` was `587b98de`, reachable, and
  was rewritten anyway. A reader repairing a future rebase from this paragraph gets the wrong rule —
  "repin everything" instead of "repin what the rebase actually orphaned" — which is how a still-valid
  base reference gets rewritten to one that resolves to different content.
- Trigger: extract every SHA-shaped token from the pre-window text of any of the three files and test
  each for ancestry against the branch. Every one of the three has at least one reachable hit.
- Evidence: exhaustive, over the pre-window text at `dad00299` so the claim is measured against what
  the sentence describes.
  ```
  $ git show dad00299:.akrogon/reference-index-rows/judge/round-1/verdict.md \
    | grep -oE '\b[0-9a-f]{8,40}\b' | sort -u | while read s; do
        git rev-parse -q --verify "$s^{commit}" >/dev/null 2>&1 || continue
        git merge-base --is-ancestor "$s" worktree-reference-index-rows \
          && echo "REACHABLE   $s" || echo "unreachable $s"; done
  unreachable 0d30ec960
  unreachable 23413423
  unreachable 2da00b859
  unreachable 3c628bc8
  unreachable 3c628bc8a8593687b8129ac88880bbaf8da512b9
  REACHABLE   55deabad
  REACHABLE   587b98de
  REACHABLE   587b98de829152fa9d83c3fe458f8f9bc3c57859

  $ (same sweep, round-2/verdict.md at dad00299)   → REACHABLE 587b98de, 587b98de8291…
  $ (same sweep, round-3/verdict.md at dad00299)   → REACHABLE 587b98de, 587b98de8291…
  ```
- Fix and acceptance: replace the universal with what was measured — the revisions the rebase
  orphaned are the ones in the mapping table below, and `587b98de` (round 1: and `55deabad`) remains
  an ancestor of `HEAD`. Acceptance, executable and discriminating:
  ```
  # the claim wraps across a line break in all three files, so the pattern anchors on the line it lands on
  ! grep -qE 'revisions? this file named is (now unreachable|reachable)' \
      .akrogon/reference-index-rows/judge/round-1/verdict.md \
      .akrogon/reference-index-rows/judge/round-2/verdict.md \
      .akrogon/reference-index-rows/judge/round-3/verdict.md
  ```
  It exits 1 today, measured, and exits 0 once the three sentences are replaced:
  ```
  $ grep -nE 'revisions? this file named is (now unreachable|reachable)' …round-{1,2,3}/verdict.md
  round-1/verdict.md:175:revision this file named is now unreachable from `worktree-reference-index-rows`. …
  round-2/verdict.md:206:revision this file named is now unreachable from `worktree-reference-index-rows`. …
  round-3/verdict.md:228:revisions this file named is reachable from `worktree-reference-index-rows` any more. …
  $ ! grep -qE … ; echo $?
  1
  ```
  Paired with the sweep above re-run against the repaired text, which must report no reachable commit
  that the text calls unreachable.

### F-framework-judge-0-27 — INFO — CHECKED — the three accepted round-4 repairs are green on their own filed acceptance checks, and every identity field in the item's committed judge artifacts is branch-reachable

- Where: `.akrogon/reference-index-rows/judge/round-4/repair.md:43-45` at `4d01aaef`, against
  `judge/round-1/repair.md`, `judge/round-{1,2,3}/verdict.md` and `judge/round-2/repair.md`.
- What was checked: the round-4 repair states each fix passes the acceptance I filed with the finding.
  A child seat's proof is advice, so I re-ran all three acceptance checks myself, then measured the
  verdict-widened scope — every identity field in the item's committed judge artifacts — rather than
  taking the repair's list of fields on trust.
- Evidence:
  ```
  $ grep -Fq 'That claim does not reproduce' .akrogon/reference-index-rows/judge/round-1/repair.md && exit 1 || exit 0
  exit=0                                          # F-framework-judge-0-19; it was exit=1 at dad00299
  $ test "$(grep -oE 'lists [0-9]+ paths' …/round-1/repair.md)" = "lists $(grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l) paths"
  left=[lists 20 paths] right=[lists 20 paths] exit=0        # F-framework-judge-0-20
  $ test "$(sed -n 's/^merge_base: //p' …/round-1/repair.md)" = "$(git merge-base main HEAD)"
  field=05de8ad095080108599b60980ac63814dea1e9e2 actual=05de8ad095080108599b60980ac63814dea1e9e2 exit=0   # -21
  $ for f in round-{1,2,3}/verdict.md round-{1,2,4}/repair.md; do
      sed -nE 's/^(code_sha|merge_base|last_code_commit|pre_repair_head|repair_commit|re_verified_at): *([0-9a-f]{7,40}).*/\2/p' … \
      | while read s; do git merge-base --is-ancestor "$s" HEAD && echo "OK $f $s" || echo "BAD $f $s"; done; done
  18 lines, all OK, 0 BAD
  ```
- Result: all three accepted repairs hold on the standard they were filed against, and no identity
  field in any of the five judge artifacts names an unreachable commit. Bounded to those six header
  field names in those files; it says nothing about body text, which is where
  `F-framework-judge-0-26` sits, and nothing about `verification.md:3`, which is outside the
  "judge artifacts" scope the verdict set and is `F-framework-judge-0-25`.

### F-framework-judge-0-28 — INFO — CHECKED — all 25 post-rebase mapping rows are mechanically correct

- Where: the `## Post-rebase revision mapping` tables in
  `judge/round-1/verdict.md` (6 rows), `judge/round-2/verdict.md` (7 rows) and
  `judge/round-3/verdict.md` (12 rows) at `4d01aaef`.
- What was checked: the round-4 repair asserts it verified all 25 rows. Each row claims three things:
  the recorded commit and the on-branch commit carry the same change, the third cell is that stable
  patch id, and the on-branch side is on the branch while the recorded side is not. I re-derived all
  four facts per row instead of accepting the repair's count.
- Evidence:
  ```
  $ bash mapcheck.sh     # per row: git show <a>|git patch-id --stable == git show <b>|…, == cell 3,
                         #          merge-base --is-ancestor <b> HEAD == YES, <a> HEAD == NO
  .akrogon/reference-index-rows/judge/round-1/verdict.md rows=6
  .akrogon/reference-index-rows/judge/round-2/verdict.md rows=7
  .akrogon/reference-index-rows/judge/round-3/verdict.md rows=12
  mapping rows OK=25 BAD=0
  ```
- Result: the mapping tables are sound as tables, and `F-framework-judge-1-9`'s requirement is met.
  Bounded to the four mechanical facts per row; the prose paragraph above the tables is separately
  false and is `F-framework-judge-0-26`.

### F-framework-judge-0-29 — INFO — CHECKED — the round-1 repair's attempt-3 reachability and patch-id claims reproduce exactly

- Where: `.akrogon/reference-index-rows/judge/round-1/repair.md:31-36` at `4d01aaef`, the
  `## Attempt 3 re-verification` section added in this window by `7e3d0211`.
- What was checked: the section makes a universal claim of the same shape as the one
  `F-framework-judge-0-26` files against — "Every SHA this file names is reachable from the item
  branch", with two named exceptions. If that claim were as loose as the mapping paragraph's, it
  would be a second finding. It is not; it is exact.
- Evidence:
  ```
  $ for s in e5401989 afd9dbe9 611c43cd 587b98de 05de8ad0 8ed48fcc 015ef442 077180ff; do
      git merge-base --is-ancestor $s HEAD && echo "REACHABLE $s" || echo "unreachable $s"; done
  REACHABLE e5401989 afd9dbe9 611c43cd 587b98de 05de8ad0 8ed48fcc
  unreachable 015ef442, 077180ff
  $ grep -oE '\b[0-9a-f]{8,40}\b' …/round-1/repair.md | sort -u | (ancestry test, print misses only)
  unreachable 015ef442
  unreachable 077180ff
  $ git --no-pager show e5401989 | git patch-id --stable → f52d69c69abb9988145192b5466b6ca367fade46
    git --no-pager show 077180ff | git patch-id --stable → f52d69c69abb9988145192b5466b6ca367fade46
    git --no-pager show afd9dbe9 | git patch-id --stable → a10114282492809b0d4bc227a98da92362dc9dd2
    git --no-pager show 015ef442 | git patch-id --stable → a10114282492809b0d4bc227a98da92362dc9dd2
  ```
- Result: the exhaustive sweep over every commit-shaped token in the file returns exactly the two
  exceptions the text names, and both patch-id equivalences reproduce. The claim survives. Bounded to
  ancestry and patch identity; it makes no statement about the file's other body text.

### F-framework-judge-0-30 — INFO — CHECKED — the window changes no path outside the item folder and the item's whole contract set is still green and still discriminating

- Where: the delta
  `dad00299a3ffad510a6253f3771e2232ab930915..4d01aaef200cacad7bc7f800f3f8d7c274c0be32`, and
  `.akrogon/reference-index-rows/chunk-01.md` `## Verification`.
- What was checked: the `Collateral` question for this round, and whether a window of eight
  markdown commits moved anything the chunk's contract measures.
- Evidence:
  ```
  $ git --no-pager diff --name-only dad00299 4d01aaef -- . ':!.akrogon/'
  (no output)
  $ git --no-pager diff --stat dad00299 4d01aaef
  8 files changed, 781 insertions(+), 25 deletions(-)   — all .akrogon/reference-index-rows/judge/
  V1 row proof   @4d01aaef exit=0   @git show 587b98de:… exit=1   @git show 05de8ad0:… exit=1
  V2 drift audit exit=0  {"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2",
                          "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored Purpose greps @4d01aaef exit=0   @git show 587b98de:… exit=1
  V4 pathset     exit=0   (.claude/docs/reference-index.md alone)
  $ bun .claude/hooks/tests/test-extension-selection-flow.ts → Results: 6 passed, 0 failed
  $ bun .claude/hooks/tests/test-merge-docs-scripts.ts       → Results: 30 passed, 0 failed
  $ git --no-pager diff --check → exit 0 ; git status --porcelain → empty
  ```
- Result: the collateral answer for this round is `no`. Both discriminating commands stay red against
  the unfixed index, so the contract set still measures the thing it names. Bounded to the diff
  ranges, the four contract commands and the two index-reading hook tests above; it makes no claim
  about the two inherited red surfaces below.

Verification: derived the delta before reading any stated contract — `git --no-pager diff --stat dad00299 4d01aaef` is eight files, all under `.akrogon/reference-index-rows/judge/`, and the same range under `':!.akrogon/'` is empty — then read `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `qa/chunk-01.md`, `judge/round-4/verdict.md`, `judge/round-4/repair.md`, the three verdict bodies with their new mapping sections, `judge/round-1/repair.md`, and my own `C1`–`C4`. I read no other hunting seat's report; `4d01aaef` touches only `judge/reports/judge-1.md` and I established that by `--name-only` alone. Executed rather than traced wherever the path could be run: the `verification` step's own proof rule replayed through the reconciler's exported readers (`VERDICT failed`, with the branch head resolving to `4d01aaef`), `computeItemStep` for this item (`dispatch judge-hunt-round-5 -> judge [seat-dispatch]`), a code-tree digest sweep over all 37 commits in `05de8ad0..HEAD` (`MATCH` first at `e5401989`), all four `## Verification` commands at `4d01aaef` (V1 0, V2 0, V3 0, V4 0) with V1 and V3 red against `git show 587b98de:.claude/docs/reference-index.md` and V1 also red against `git show 05de8ad0:…`, the three round-4 acceptance checks (`exit=0`, `exit=0`, `exit=0`), an 18-field ancestry sweep over the five judge artifacts (18 OK, 0 BAD), the 25-row mapping check (`OK=25 BAD=0`), exhaustive SHA-ancestry sweeps over the pre-window text of all three verdicts and over `round-1/repair.md`, four patch-id derivations, both index-reading hook tests (`6 passed`, `30 passed`), `git --no-pager diff --check` (exit 0) and `git status --porcelain` (empty). Static reading was used only for the two reconciler paths that cannot be exercised without moving this item's live lifecycle state: `judge-stage.ts:172` and `engine.ts` `consistencyPark`, which is why `F-framework-judge-0-25`'s routing claim is bounded to the measured `failed` verdict and makes no merge-step assertion. Attribution established by `git log -S` for both findings: `F-framework-judge-0-26`'s paragraph is introduced by this window's `f596387b`; `F-framework-judge-0-25`'s line is inherited from `bc151299` and is in scope because the round-4 verdict routes it here and it is the item's own verification proof. Checkpoint audit window for this seat: start `dad00299a3ffad510a6253f3771e2232ab930915`, the terminal revision this seat reported in `C4`, end `4d01aaef200cacad7bc7f800f3f8d7c274c0be32`, a named revision and not `HEAD`; `git --no-pager diff --name-only dad00299 4d01aaef -- .akrogon/reference-index-rows/` lists eight files and none of them is `chunk-01.md`, `brief.md`, `design.md` or `verification.md`, so the checkpoint is unchanged across the window and its claims were re-measured rather than re-read. Terminal checkpoint revision read: `4d01aaef200cacad7bc7f800f3f8d7c274c0be32`. Two inherited items stay open, both unchanged by a window that touched no code and neither filed as a finding: the `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`, and the missing `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate` `architecture` step recorded at `verification.md:16-28`. One unproven concern for a later round as a premise to measure: `design.md:46` still reads "four-column" and `design.md:56` still discharges the mandatory negative-testing line with the claim the round-1 verdict proved false, with both corrections recorded in `verification.md` instead; I could not establish that any consumer reads the locked design text, so I filed nothing and note it here. No repository file was written by this seat other than this report.

spend: total=13466002 tokens (input=228, cache-write=418016, cache-read=12960385, output=87373), harness=Claude Code, source field `message.usage` summed over the 114 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/60ba7156-5e4d-4fd6-b2cc-4013dfeea157.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `60ba7156-5e4d-4fd6-b2cc-4013dfeea157`, role=judge-hunt-round-5, seat=framework-judge-0, attempt 1, measured immediately before the report commit.

## C6

Ids continue this seat's running count from 30. This round's window is
`4d01aaef200cacad7bc7f800f3f8d7c274c0be32..90d1a12dcf180ec1342bc12409e19a63fc23b4e9`, from the
terminal revision this seat reported in `C5` to a named revision, not `HEAD`. I derived the window
before reading any stated contract: `git --no-pager diff --stat 4d01aaef 90d1a12d` is nine files, all
under `.akrogon/reference-index-rows/`, and the same range restricted to `':!.akrogon/'` is empty, so
no code changed. The window is the round-5 verdict `0dedd832`, its repair `c37ae440`, the repair proof
`90d1a12d`, and my own `C5` report commit `6f878f10`. This round is therefore the four accepted
round-5 fixes, the artifacts the repair wrote, and the reachable regressions since `4d01aaef`. I read
no other hunting seat's report; `judge/reports/judge-1.md` is not in this window's changed-file list.

Filed: Yes for the four accepted findings — `F-framework-judge-0-25`'s remedy is verified by executing
the reconciler's own proof rule, which now returns `pass` at branch head where it returned `failed` in
`C5` (`F-framework-judge-0-34`); `F-framework-judge-0-26` and `F-framework-judge-1-13`'s bounded
sentences are exhaustively true under my own sweeps (`F-framework-judge-0-35`); and
`F-framework-judge-1-12`'s no-consumer premise is corrected in place. Not clean on two counts the
window itself created or left: `c37ae440` repinned `verification.md:5`'s merge base and left the same
pre-rebase base twenty-one lines below it in the same file, where it now backs the item's only red
gate step with an output that no longer reproduces (`F-framework-judge-0-31`); and the two repair
artifacts added three cross-repo line citations with no revision pin, all three of which already
resolve to the wrong function, behind a stated reason for not pinning that is false
(`F-framework-judge-0-32`).
Collateral: no — scope is the delta `4d01aaef..90d1a12d`, whose
`git --no-pager diff --name-only 4d01aaef 90d1a12d -- . ':!.akrogon/'` is empty. The chunk's four
`## Verification` commands are green at `90d1a12d`, both discriminating ones are red against both base
indexes, and both index-reading hook tests pass (evidence in `F-framework-judge-0-36`).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` `## Completion` at
`90d1a12d` (section content hash
`1f51104b2448328f8930d9f88cd20c4e49387586acba19517640631f5313d58d`, byte-identical to the hash this
seat recorded in `C5`). The file is not in the window's changed-file list
(`git --no-pager diff --name-only 4d01aaef 90d1a12d` lists nine files, none of them `chunk-01.md`),
no round-5 finding retracted a claim it carries, and its three re-measurable claims still reproduce at
`90d1a12d`: the vacuous-audit premise (V2 `"rows": []` on base `05de8ad0` while V1 is red against both
base indexes), the three-column invariant (`sed -n '23,24p' .claude/docs/reference-index.md` →
`| Path | Purpose | Related Docs |`, and each of the three added rows measures three columns), and the
single-path implementation set (V4 exit 0). Its `### Verification state` proof cell cites
`qa/chunk-01.md` and `judge/round-1/repair.md`; `round-1/repair.md` was edited in this window and the
edit is the accepted `F-framework-judge-1-13` fix, which `F-framework-judge-0-35` verifies, so the
citation still holds.
Verdict: FINDINGS (3)

### F-framework-judge-0-31 — MEDIUM — LOGIC — the verification record keeps a pre-rebase merge base in the evidence for its only red gate step, twenty-one lines below the merge base this window repinned

- Where: `.akrogon/reference-index-rows/verification.md:26` at
  `90d1a12dcf180ec1342bc12409e19a63fc23b4e9` (file content hash
  `78136f5fbf3cbf35f2ca312fae0e8d6df99cacbd258b4279cc41e8083ebe4457`). The line was introduced by
  `bc151299f362af3fe46e58ae188b3a2c182b9f6a`
  (`git --no-pager log --oneline -S 'The branch diff against its merge base touches no gate configuration' -- .akrogon/reference-index-rows/verification.md`),
  so it is inherited and was not introduced by this window. It is in scope three times over: it is
  this item's `verification` proof artifact, `c37ae440` in this window repaired the identical defect
  class on line 5 of the same file, and it is the evidence backing the attribution of the item's only
  red gate step.
- Contract requirement: round-4 finding `F-framework-judge-0-21`, accepted by the round-4 verdict,
  established that an artifact repinned after the rebase must not keep a pre-rebase merge base beside
  the fields that were repinned. `c37ae440` applied that to `verification.md:5`
  (`merge base with main 587b98de…` → `05de8ad0…`) and to `verification.md:3`, and stopped there.
- What breaks: line 26 reads "The branch diff against its merge base touches no gate configuration:
  `git --no-pager diff --name-only 587b98de HEAD` → `.akrogon/reference-index-rows/{brief.md,chunk-01.md,design.md,qa/chunk-01.md,questions/…,rulings/…}` and `.claude/docs/reference-index.md`".
  Two things are wrong. `587b98de` is not this branch's merge base — line 5 of the same file now says
  `05de8ad0…`, and `git merge-base main HEAD` agrees — so "its merge base" names the wrong revision.
  And the quoted output does not reproduce: the command returns twenty paths, including
  `issues/.scripts/lifecycle/execution-policy.ts`, which the rebase pulled in from the advanced `main`
  and which sits under the very directory tree the sentence is claiming the branch does not touch.
  A merge reviewer checking whether this branch introduced the red `architecture` step runs the quoted
  command, sees an `issues/.scripts/` path that the quoted output does not list, and cannot tell from
  this file whether the branch moved gate configuration.
- Trigger: run the command exactly as quoted, at `90d1a12d`, in this worktree.
- Evidence:
  ```
  $ git merge-base main HEAD
  05de8ad095080108599b60980ac63814dea1e9e2
  $ grep -n '587b98de' .akrogon/reference-index-rows/verification.md
  26: … `git --no-pager diff --name-only 587b98de HEAD` → …
  51: …`git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`. The drift audit is a
  53: … `exit=1` when pointed at `git show 587b98de:.claude/docs/reference-index.md`.
  $ git --no-pager diff --name-only 587b98de HEAD | wc -l
  20
  $ git --no-pager diff --name-only 587b98de HEAD | grep -v '^\.akrogon/'
  .claude/docs/reference-index.md
  issues/.scripts/lifecycle/execution-policy.ts
  $ git --no-pager diff --name-only 05de8ad0 HEAD | grep -v '^\.akrogon/'
  .claude/docs/reference-index.md
  ```
  The two surviving `587b98de` references at lines 51 and 53 are the base-index blob comparisons the
  round-1 mapping section deliberately preserves, and they still resolve; line 26 is not one of them.
  The sentence's conclusion survives against the correct base — the diff from `05de8ad0` touches no
  gate configuration — so the defect is the named revision and the quoted output, not the claim.
- Fix and acceptance: repoint line 26 at the branch's actual merge base and restrict it to the paths
  the sentence is about, so the quoted output is the one path the claim rests on:
  `git --no-pager diff --name-only 05de8ad0 HEAD -- . ':!.akrogon/'` →
  `.claude/docs/reference-index.md`. Acceptance, both green after the fix and the first red before it:
  `grep -c '587b98de HEAD' .akrogon/reference-index-rows/verification.md` → `0`, and
  `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" HEAD -- . ':!.akrogon/')" = '.claude/docs/reference-index.md'`
  → exit 0.

### F-framework-judge-0-32 — MEDIUM — LOGIC — this window added three cross-repo line citations with no revision pin, all three already resolve to the wrong function, and the repair forecloses the fix with a premise that is false

- Where: `.akrogon/reference-index-rows/judge/round-4/repair.md:86-92` (file content hash
  `81925c261376725d04c06e3a8a6e112390518679abcb48421046284dc8af0b4a`), introduced by
  `c37ae440179876f6d19d640be443e8739c0736de`
  (``git --no-pager log --oneline -S 'evaluated by `checkFingerprint` at' -- .akrogon/reference-index-rows/judge/round-4/repair.md``);
  and `.akrogon/reference-index-rows/judge/round-5/repair.md` `## Fixes`, first and fourth bullets
  (file content hash `a342d771a18721f19b225be9d8634fff974c4e294e8bd78ee41ab4951cde5c14`), introduced
  by `90d1a12dcf180ec1342bc12409e19a63fc23b4e9`
  (`git --no-pager log --oneline -S 'repinning to an unversioned external line number' -- .akrogon/reference-index-rows/judge/round-5/repair.md`).
  Both sites are introduced by this window, not inherited.
- Contract requirement: the rulebook's `Evidence` bar requires a re-runnable artifact, and the
  `Where` rule requires the read to be pinned to a revision so a later reader can tell which version
  was reviewed. A bare `file:line` in a repository outside this branch's history pins nothing.
- What breaks: three ranges are cited, and every one of them now names the wrong lines.
  `round-4/repair.md:90-91` cites `checkFingerprint` at `proof-rules.ts:209-228`;
  `round-5/repair.md` `## Fixes` bullet 1 cites `checkFingerprint` at `proof-rules.ts:216-235` and
  `codeTreeListing` at `proof-reader.ts:126-138`. At the akrogon repo's current revision
  `1c3a5386848655bc88fc3d86e1ccdb7b20c32d1e`, `checkFingerprint` spans `218-237` and `codeTreeListing`
  spans `130-142`. A reader opening `proof-rules.ts:209` lands inside `checkChunkCompletion`, not the
  function the paragraph is describing. Worse, `round-5/repair.md`'s fourth bullet writes the reason
  the pin was not applied as settled fact — that `/home/ivan/Work/infra/akrogon/` is "outside this
  branch's history, so I cannot establish whether the file shifted between the verdict's read and
  mine, and repinning to an unversioned external line number would restate the same unpinnable
  claim". That is false in both halves: the path is a git repository, both files are tracked in it,
  and the shift is directly measurable per revision — which is how I established below that `209` was
  exact at `e7ce93cd` and `216` was exact at `2f34b72b`. The false premise is the part that persists:
  it tells the next reader the citation cannot be pinned, so nobody repins it.
- Trigger: open any of the three cited ranges in the named file today.
- Evidence:
  ```
  $ git -C /home/ivan/Work/infra/akrogon rev-parse --is-inside-work-tree
  true
  $ git -C /home/ivan/Work/infra/akrogon rev-parse HEAD
  1c3a5386848655bc88fc3d86e1ccdb7b20c32d1e
  $ git -C /home/ivan/Work/infra/akrogon status --porcelain -- issues/.scripts/reconciler/
  (empty — worktree matches HEAD)
  $ git -C /home/ivan/Work/infra/akrogon ls-files --error-unmatch \
        issues/.scripts/reconciler/proof-rules.ts issues/.scripts/reconciler/proof-reader.ts
  issues/.scripts/reconciler/proof-reader.ts
  issues/.scripts/reconciler/proof-rules.ts
  $ grep -n '^function checkFingerprint' /home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/proof-rules.ts
  218
  $ grep -n '^export function codeTreeListing' /home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/proof-reader.ts
  130
  $ for r in 1c55deab 2f34b72b 65a7b736 e7ce93cd; do echo "$r start=$(git -C … show $r:…/proof-rules.ts | grep -n '^function checkFingerprint' | cut -d: -f1)"; done
  1c55deab start=218
  2f34b72b start=216
  65a7b736 start=213
  e7ce93cd start=209
  $ git -C /home/ivan/Work/infra/akrogon show 1c55deab:issues/.scripts/reconciler/proof-reader.ts \
      | grep -n '^export function codeTreeListing'
  126
  ```
  So each cited range was exact at some revision of that repo and none is exact now: `209-228` at
  `e7ce93cd`, `216-235` at `2f34b72b`, `126-138` at `1c55deab`. The substantive claims the paragraphs
  make are unaffected — the consumer exists, it compares non-`.akrogon` trees, and I confirmed both by
  executing the rule (`F-framework-judge-0-34`). The defect is the unpinned citation and the false
  statement that pinning is impossible.
- Fix and acceptance: append the revision to each of the three citations, in the form
  `proof-rules.ts:218-237 at akrogon 1c3a5386`, and replace the fourth bullet's unpinnability sentence
  with the measured statement that the file is tracked in `/home/ivan/Work/infra/akrogon` and the
  range was repinned. Acceptance, each red before the fix and green after: for every
  `<path>:<start>-<end> at akrogon <rev>` citation in the two files,
  `git -C /home/ivan/Work/infra/akrogon show <rev>:issues/.scripts/reconciler/<path> | sed -n '<start>p'`
  prints the declaration line of the function the sentence names; and
  `grep -c 'unversioned external line number' .akrogon/reference-index-rows/judge/round-5/repair.md`
  → `0`.

### F-framework-judge-0-33 — LOW — LOGIC — the locked design still discharges a mandatory standing line with a claim round 1 proved false, and the correction lives in a file no committed read-first surface names

- Where: `.akrogon/reference-index-rows/design.md:56` and `:46` at `90d1a12d` (file content hash
  `19f4252dc0c5fb1fd79ceeb19f5deb5600da42ffc36cb9218924b518e4839441`). Both lines were introduced by
  `4b92bbb29677dd04c6bed9bfb2201cb52806aa6c`
  (`git --no-pager log --oneline -S 'New rows follow the four-column shape' -- .akrogon/reference-index-rows/design.md`
  and `-S 'is satisfied by the drift audit itself'`), so they are inherited, not introduced by this
  window. In scope because `design.md` is named in the round's premises and in this item's own
  `## Read first`.
- Contract requirement: `design.md:11` carries the standing creation-locked line "Mandatory negative
  and edge-case tests"; `design.md:56` is the sentence that discharges it for this item.
- What breaks: `design.md:56` states the negative and edge-case testing line "is satisfied by the
  drift audit itself, which fails on both a missing row and a spurious one". Round 1 proved both
  halves false and the round-1 verdict accepted it; `chunk-01.md` `## Verification` now says outright
  that the audit "reports `rows: []` for this branch whether or not the three rows exist".
  `design.md:46` separately calls the table "four-column" when it has three. Rounds 4 and 5 both
  deferred this for want of an established consumer of the locked text. This round measures the
  consumer question and the answer does not clear the sentence: there is no mechanical consumer, and
  there is a committed instructed reader. `itemDecisions`
  (`/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/packet.ts:90-107` at akrogon `1c3a5386`)
  is the only selector over `design.md`, and it copies only `### Method rules` and `## Amendment*`
  sections into the dispatch packet; this `design.md` has neither, so nothing mechanical carries the
  wrong lines. But `chunk-01.md:9` `## Read first` names `design.md` as "locked scope and decisions"
  and names no other file for that, and the corrections sit in
  `verification.md:34-56`, which no committed read-first surface names. So a seat sent to the locked
  scope reads the false discharge and never reaches its retraction.
- Trigger: any future seat following `chunk-01.md:9` `## Read first`.
- Evidence:
  ```
  $ grep -c '^### Method rules\|^## Amendment' .akrogon/reference-index-rows/design.md
  0
  $ grep -n '^#' .akrogon/reference-index-rows/design.md | tail -5
  30:### Grounding verified at creation
  42:### Shape of the change
  50:### Exclusions
  58:### Rollout and risk
  $ sed -n '9p' .akrogon/reference-index-rows/chunk-01.md
  - `.akrogon/reference-index-rows/{brief.md,design.md}` — locked scope and decisions.
  $ grep -c 'verification.md' .akrogon/reference-index-rows/chunk-01.md
  0
  $ sed -n '23,24p' .claude/docs/reference-index.md
  | Path | Purpose | Related Docs |
  |---|---|---|
  $ for n in 654 655 656; do sed -n "${n}p" .claude/docs/reference-index.md | awk -F'|' '{print NF-2}'; done
  3
  3
  3
  $ bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
  {"base_ref":"05de8ad0…","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  ```
  The audit returns zero rows at `HEAD` with the rows present, and `chunk-01.md` `## Verification`
  records that it returns zero rows without them too, so it cannot be what satisfies a
  negative-testing line. Three columns, not four, and the three landed rows are three-column rows.
- Fix and acceptance: seek the amendment ruling `verification.md:36-38` already says is required, and
  apply both corrections to `design.md`; failing that, the smaller change is to name
  `verification.md` `## Corrections to creation-locked design lines` beside `design.md` on the
  item's read-first surface so the retraction travels with the locked text. Acceptance for the first:
  `grep -c 'four-column' .akrogon/reference-index-rows/design.md` → `0` and
  `grep -c 'satisfied by the drift audit itself' .akrogon/reference-index-rows/design.md` → `0`, with
  a committed ruling under `.akrogon/reference-index-rows/rulings/`. Acceptance for the second:
  `grep -c 'Corrections to creation-locked design lines' <the read-first surface>` → `1`.

### F-framework-judge-0-34 — INFO — CHECKED — the `verification` step's proof rule now passes at branch head, so the `F-framework-judge-0-25` repin is effective

- Where: `.akrogon/reference-index-rows/verification.md:3` at `90d1a12d`, and the `verification` row
  of the reconciler step table at
  `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/step-table.ts:149-154` (akrogon
  `1c3a5386`).
- What was checked: the round-5 verdict's premise that repinning `revision:` to `0dedd832` satisfies
  the `revision-fingerprint` rule, where `2da00b85` did not. In `C5` I ran this same rule and it
  returned `failed`.
- Evidence: executed rather than traced. I evaluated the rule through the reconciler's own exported
  `checkProof`, taking the rule object from `STEP_TABLE.verification.proof` rather than restating it:
  ```
  $ bun scratchpad/fp.ts
  branchHead = 90d1a12dcf180ec1342bc12409e19a63fc23b4e9
  rule = {"kind":"revision-fingerprint","path":".akrogon/{slug}/verification.md","field":"revision"}
  VERDICT {"status":"pass"}
  ```
  Independently, reproducing `codeTreeListing`'s filter by hand:
  ```
  $ a=$(git ls-tree --full-tree 0dedd832… | grep -v $'\t\.akrogon$')
  $ b=$(git ls-tree --full-tree $(git rev-parse HEAD) | grep -v $'\t\.akrogon$')
  $ [ "$a" = "$b" ] && echo MATCH
  MATCH
  $ git merge-base --is-ancestor 0dedd832… HEAD ; echo $?
  0
  $ for r in 2da00b85 230d5259 e5401989 90d1a12d; do git ls-tree --full-tree $r | grep -E $'\t(\.claude|issues)$'; done
  2da00b85  .claude=c8ee538e issues=0e2b9951
  230d5259  .claude=c8ee538e issues=505579b2
  e5401989  .claude=556ff21a issues=505579b2
  90d1a12d  .claude=556ff21a issues=505579b2
  ```
- Result: the premise holds. The rule the `verification` row declares returns `{"status":"pass"}` at
  branch head `90d1a12d`, against `failed` at `4d01aaef`, and the round-5 verdict's reason for
  rejecting `F-framework-judge-1-12`'s alternative remedy reproduces — `230d5259`'s `.claude` tree
  still differs from head's. Bounded strictly to the fingerprint rule and to that tree comparison. It
  makes no claim that the gate run recorded at `verification.md:7-9` happened: re-running
  `cd issues/.scripts && bun run quality` rewrites tracked artifacts under `issues/run/quality/`, and
  restoring them is a repository write that would void this review, so I did not run it and the
  recorded run stays unmeasured by this seat.

### F-framework-judge-0-35 — INFO — CHECKED — both bounded-provenance repairs are exhaustively true, not merely true of the revisions they list

- Where: `.akrogon/reference-index-rows/judge/round-{1,2,3}/verdict.md` `## Post-rebase revision
  mapping` and `.akrogon/reference-index-rows/judge/round-1/repair.md:52` (file content hash
  `bf1c61f97537c2cb322d31b6f0bfa91e02efe70ff0233ee633fb8e10c80308a6`), at `90d1a12d`.
- What was checked: the round-5 verdict's premise that replacing the four universal reachability
  sentences with statements bounded to the mapping tables makes them true. The repair's own evidence
  sweeps its named lists; I swept every commit-resolving token in each file instead, so a revision the
  repair did not think to list would show up.
- Evidence:
  ```
  $ # per file: every 8-40 hex token, kept if `git cat-file -t` is `commit`, split by whether it
  $ # appears in that file's own `Recorded here` column, then `git merge-base --is-ancestor <s> HEAD`
  $ bash sweep.sh
  === round-1/verdict.md ===  recorded-here cells: 0d30ec96 23413423 2da00b85 3c628bc8 9f3c6c51 e2c22ad9
    commits examined=20 outside-column-unreachable=0
  === round-2/verdict.md ===  recorded-here cells: 077180ff 10f06402 2da00b85 c6ed3302 df2af312 e2c22ad9 f579310f
    commits examined=24 outside-column-unreachable=0
  === round-3/verdict.md ===  recorded-here cells: 077180ff 0c73f046 29693ce8 48bb6743 4b657b9c a16789c6 b8f410db c6ed3302 c934a85e db7c1c59 df2af312 f579310f
    commits examined=32 outside-column-unreachable=0
  $ # and the other half of each sentence: every `Recorded here` cell must be unreachable
  round-1: 3c628bc8 2da00b85 e2c22ad9 23413423 0d30ec96 9f3c6c51  → all unreachable
  round-2: f579310f 077180ff c6ed3302 df2af312 10f06402 2da00b85 e2c22ad9  → all unreachable
  round-3: c934a85e 4b657b9c 29693ce8 0c73f046 48bb6743 b8f410db db7c1c59 a16789c6 f579310f c6ed3302 df2af312 077180ff  → all unreachable
  $ # round-1/repair.md, every commit-resolving token in the whole file
  015ef442 UNREACHABLE ; 077180ff UNREACHABLE
  02fc5568 05de8ad0 05de8ad0…(40) 55deabad 587b98de 611c43cd 8ed48fcc afd9dbe9 e5401989 e5401989…(40)
  f596387b f596387b…(40)  → all reachable
  $ grep -nE 'revisions? this file named is (now unreachable|reachable)' \
      .akrogon/reference-index-rows/judge/round-{1,2,3}/verdict.md ; echo $?
  1
  ```
- Result: both premises hold, and they hold exhaustively rather than by list. In all three verdicts
  every `Recorded here` cell is unreachable and no revision named outside that column is unreachable,
  so both halves of the replacement sentence are true. In `round-1/repair.md` exactly two commits in
  the entire file are unreachable, `015ef442` and `077180ff`, and they are exactly the pair the
  patch-id equivalence at lines 25-33 names, so the bounded sentence's exception clause is exact. The
  old universal phrasing is gone from all three verdicts. Bounded to reachability from `HEAD` at
  `90d1a12d`; the mapping tables' patch-id column was checked in `C5` and was not re-derived here.

### F-framework-judge-0-36 — INFO — CHECKED — the window changes no path outside the item folder and the item's whole contract set is still green and still discriminating

- Where: the delta
  `4d01aaef200cacad7bc7f800f3f8d7c274c0be32..90d1a12dcf180ec1342bc12409e19a63fc23b4e9`, and
  `.akrogon/reference-index-rows/chunk-01.md` `## Verification`.
- What was checked: the `Collateral` question for this round, and whether a window of four markdown
  commits moved anything the chunk's contract measures.
- Evidence:
  ```
  $ git --no-pager diff --name-only 4d01aaef 90d1a12d -- . ':!.akrogon/'
  (no output)
  $ git --no-pager diff --stat 4d01aaef 90d1a12d
  9 files changed, 550 insertions(+), 13 deletions(-)   — all .akrogon/reference-index-rows/
  V1 row proof   @90d1a12d exit=0  (counts 1 1 1)
                 @git show 587b98de:.claude/docs/reference-index.md exit=1  (count 0 on the first path)
                 @git show 05de8ad0:.claude/docs/reference-index.md exit=1  (count 0 on the first path)
  V2 drift audit exit=0  {"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2",
                          "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored Purpose greps @90d1a12d exit=0
  V4 pathset     exit=0   (.claude/docs/reference-index.md alone)
  $ bun .claude/hooks/tests/test-extension-selection-flow.ts → Results: 6 passed, 0 failed
  $ bun .claude/hooks/tests/test-merge-docs-scripts.ts       → Results: 30 passed, 0 failed
  $ git status --porcelain → empty
  ```
- Result: the collateral answer for this round is `no`. Both discriminating commands stay red against
  both unfixed base indexes, so the contract set still measures what it names. Bounded to the diff
  range, the four contract commands and the two index-reading hook tests above; it makes no claim
  about the two inherited red surfaces named on the verification line below.

Verification: derived the delta before reading any stated contract — `git --no-pager diff --stat 4d01aaef 90d1a12d` is nine files, all under `.akrogon/reference-index-rows/`, and the same range under `':!.akrogon/'` is empty — then read `git show c37ae440` and `git show 90d1a12d` in full, and only afterwards `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `judge/round-5/verdict.md`, `judge/round-5/repair.md`, `judge/round-1/repair.md`, the three verdicts' mapping sections, and my own `C1`-`C5`. I read no other hunting seat's report; `judge/reports/judge-1.md` is not in this window's changed-file list. Executed rather than traced wherever the path could be run: the `verification` step's own proof rule replayed through the reconciler's exported `checkProof` with the rule object taken from `STEP_TABLE.verification.proof` (`VERDICT {"status":"pass"}`, branch head `90d1a12d`), a hand-reproduced `codeTreeListing` fingerprint probe (`MATCH`), `git ls-tree --full-tree` over `2da00b85`, `230d5259`, `e5401989` and `90d1a12d`, all four `## Verification` commands at `90d1a12d` (V1 0, V2 0, V3 0, V4 0) with V1 red against both `git show 587b98de:.claude/docs/reference-index.md` and `git show 05de8ad0:…`, exhaustive commit-ancestry sweeps over all three verdict bodies (20, 24 and 32 commit-resolving tokens; zero outside-column unreachable) and over `round-1/repair.md` (14 commits, exactly two unreachable), a `Recorded here` reachability sweep over all 25 mapping cells, the three added rows' column counts (3, 3, 3), the current line numbers of `checkFingerprint` and `codeTreeListing` at akrogon `1c3a5386` plus their per-revision history at `1c55deab`, `2f34b72b`, `65a7b736` and `e7ce93cd`, `itemDecisions`'s section selector at `packet.ts:90-107`, both index-reading hook tests (`6 passed`, `30 passed`) and `git status --porcelain` (empty). Static reading only where execution would write to the repository: I did not re-run `cd issues/.scripts && bun run quality`, because it rewrites tracked artifacts under `issues/run/quality/` and restoring them is a repository write that voids a hunter's review, so the gate run recorded at `verification.md:7-9` is unmeasured by this seat and `F-framework-judge-0-34` is bounded to the fingerprint rule. Attribution established by `git log -S` for all three findings: `F-framework-judge-0-31`'s line is inherited from `bc151299` and is in scope as the item's own verification proof and as the same defect class `c37ae440` repaired twenty-one lines above it; `F-framework-judge-0-32`'s three citations are introduced by this window's `c37ae440` and `90d1a12d`; `F-framework-judge-0-33`'s two lines are inherited from `4b92bbb2` and are in scope as a round premise. Checkpoint audit window for this seat: start `4d01aaef200cacad7bc7f800f3f8d7c274c0be32`, the terminal revision this seat reported in `C5`, end `90d1a12dcf180ec1342bc12409e19a63fc23b4e9`, a named revision and not `HEAD`; `git --no-pager diff --name-only 4d01aaef 90d1a12d -- .akrogon/reference-index-rows/` lists nine files and none of them is `chunk-01.md`, `brief.md` or `design.md`, so the chunk completion checkpoint is unchanged across the window and its claims were re-measured rather than re-read; `verification.md` did change in the window and is filed against under `F-framework-judge-0-31`. Terminal checkpoint revision read: `90d1a12dcf180ec1342bc12409e19a63fc23b4e9`. Two inherited items stay open, both unchanged by a window that touched no code and neither filed as a finding: the `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`, and the missing `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate` `architecture` step recorded at `verification.md:16-28`. One unproven concern for a later round as a premise to measure: `verification.md:7-9` now records a gate run at `0dedd832` that no seat other than the one that ran it has reproduced, and a hunter cannot reproduce it without writing to the repository, so the item's only gate evidence rests on a single unrepeated run. No repository file was written by this seat other than this report.


spend: total=7875092 tokens (input=146, cache-write=277738, cache-read=7477543, output=119665), harness=Claude Code, source field `message.usage` summed over the 73 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/cc0deddd-5077-48a6-bdbf-e90299443da9.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `cc0deddd-5077-48a6-bdbf-e90299443da9`, role=judge-hunt-round-6, seat=framework-judge-0, attempt 1, measured immediately before the report commit.

## C7

Ids continue this seat's running count from 36. This round's window is
`90d1a12dcf180ec1342bc12409e19a63fc23b4e9..89eb6d877e4873683245f3c2baf5f5ee029c96b7`, from the
terminal revision this seat reported in `C6` to a named revision, not `HEAD`. I derived the window
before reading any stated contract: `git --no-pager diff --stat 90d1a12d 89eb6d87` is eight files, all
under `.akrogon/reference-index-rows/`, and the same range restricted to `':!.akrogon/'` is empty, so
no code changed. The window is my own `C6` report commit `19099d98`, the peer seat's `C6` report
`4a2504c1`, the round-6 verdict `326813f5`, its repair `6ccf5a20`, and the repair proof `89eb6d87`.
This round is therefore the five accepted round-6 fixes, the artifacts the repair wrote, and the
reachable regressions since `90d1a12d`. `judge/reports/judge-1.md` is in this window's changed-file
list; I did not open it.

Filed: Yes for all five accepted findings, each verified by executing its own filed acceptance check
rather than reading the repair's transcript — `verification.md:26` no longer names `587b98de` and both
its new commands reproduce their quoted output, all five external citations are exact at the revision
now named beside them, and `chunk-01.md` `## Read first` carries the pointer to the corrections
(`F-framework-judge-0-41`). Not clean on four counts this window itself created, all in the proof text
and none in the implementation: the carried gate-evidence gap states as fact that the item's gate run
has never been repeated while the item's own round-5 repair records a second reproducing run
(`F-framework-judge-0-37`); the verdict header's disposition tally is transposed against its own table
and the repair repeats the transposition (`F-framework-judge-0-38`); the repair commit extended a
paragraph from seven lines to fifteen and left the sibling line it rewrote in the same commit citing
the old range (`F-framework-judge-0-39`); and the acceptance check for the citation fix claims to run
over every citation in two files while its pattern can only match citations that already carry the pin
(`F-framework-judge-0-40`).
Collateral: no — scope is the delta `90d1a12d..89eb6d87`, whose
`git --no-pager diff --name-only 90d1a12d 89eb6d87 -- . ':!.akrogon/'` is empty. The chunk's four
`## Verification` commands are green at `89eb6d87`, both discriminating ones are red against both base
indexes, and both index-reading hook tests pass (evidence in `F-framework-judge-0-43`).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` at `89eb6d87` (file content
hash `637d00f97d12fd9405c512312af0e3d84c23c9c8827d417a9c0b1b2d283aacea`). The file is in this window's
changed-file list for the first time since `C4`, by exactly one added line, and the `## Completion`
half is untouched: `sed -n '/^## Completion$/,$p' chunk-01.md | sha256sum` →
`1f51104b2448328f8930d9f88cd20c4e49387586acba19517640631f5313d58d`, byte-identical to the hash this
seat recorded in `C5` and `C6`. The added line is the accepted `F-framework-judge-0-33` remedy, and it
is accurate: it names `verification.md` `## Corrections to creation-locked design lines`, that heading
exists at `verification.md:34`, and the section carries exactly the two numbered corrections the line
advertises. The completion half's three re-measurable claims still reproduce at `89eb6d87` — the
vacuous-audit premise (V2 `"rows": []` on base `05de8ad0` while V1 is red against both base indexes),
the three-column invariant (`sed -n '23,24p' .claude/docs/reference-index.md` →
`| Path | Purpose | Related Docs |`), and the single-path implementation set (V4 exit 0) — and no
round-6 finding retracted a claim it carries. Its `### Verification state` proof cell cites
`qa/chunk-01.md` and `judge/round-1/repair.md`; neither is in this window's changed-file list, so the
citation is unaffected by this window.
Verdict: FINDINGS (4)

### F-framework-judge-0-37 — MEDIUM — LOGIC — the carried gate-evidence gap states the run has never been repeated, and the item's own round-5 repair records a second run that reproduces it

- Where: `.akrogon/reference-index-rows/judge/round-6/verdict.md:95-99` (file content hash
  `22d02004cd9010aea8a8e01b40fbc4fcd278d2f2902e30fb8895a021533287f5`) and
  `.akrogon/reference-index-rows/judge/round-6/repair.md:89-90` (file content hash
  `24a98c7edc3593585aaab6de190d13ddf0a581c9515d5ed11ab7e2dc08f96c2b`), both at `89eb6d87`. Introduced
  by this window, not inherited:
  `git --no-pager log --oneline -S 'on a single unrepeated run' -- .akrogon/reference-index-rows/judge/round-6/verdict.md`
  → `326813f5`, and
  `git --no-pager log --oneline -S 'is still reproduced only by the seat that ran it' -- .akrogon/reference-index-rows/judge/round-6/repair.md`
  → `89eb6d87`. This seat seeded the wording: I raised it in `C6`'s verification line as an unproven
  concern, and the round-6 verdict routed it here as a premise to measure. Measured, it does not hold,
  so this block files against my own earlier sentence.
- Contract requirement: `## Open verification gaps carried forward` is the list a merge reader consults
  to see what about this item is still unmeasured, and it routes the next round's work. A gap
  statement must be bounded to what was actually measured, the same bound the rulebook puts on a
  `CHECKED` block's `Result`.
- What breaks: item 2 concludes "the item's only gate evidence still rests on a single unrepeated
  run", and the repair carries it forward as "still reproduced only by the seat that ran it". The item
  already holds a second run. `round-5/repair.md:18` records
  `cd issues/.scripts && bun run quality` re-run at branch head `c37ae440`, in session
  `f11b46bc-f01f-4003-a0d9-fa0925ee0c79`, reproducing the recorded `architecture` signature exactly
  with `architecture` the only failing step and all eight green step counts matching
  `verification.md:14` line for line; the recorded run at `0dedd832` is a different session,
  `250c6de1-70c4-4a07-8141-0c08591abc23`. Two runs at two revisions of an identical code tree is a
  replication, not a single unrepeated run. The consequence is a gap that cannot close: the next round
  is sent to measure something the item measured two rounds ago, and a merge reader is told the gate
  evidence is unreplicated when it is not. The narrower half of the sentence, that both runs carry the
  seat name `framework-verifier-0`, is true and is not what the sentence concludes.
- Trigger: read item 2 of either carried-gap list beside `round-5/repair.md` `## Fixes` bullet 1.
- Evidence:
  ```
  $ sed -n '95,99p' .akrogon/reference-index-rows/judge/round-6/verdict.md
  2. `verification.md:7-9` records a `quality.ts gate` run at `0dedd832` that only the seat which ran it
     has reproduced. A hunting seat cannot reproduce it without writing tracked artifacts under
     `issues/run/quality/`, which voids a hunter's review, so the item's only gate evidence still rests
     on a single unrepeated run. Raised by judge-0's `C6` verification line as an unproven concern; it
     goes to the next round as a premise to measure, not as a finding.
  $ sed -n '89,90p' .akrogon/reference-index-rows/judge/round-6/repair.md
  2. `verification.md:7-9`'s gate run at `0dedd832` is still reproduced only by the seat that ran it. It
     goes to the next round as a premise to measure, not as a finding.
  $ grep -o 'Gate re-run at branch head.\{0,200\}' .akrogon/reference-index-rows/judge/round-5/repair.md
  Gate re-run at branch head, `cd issues/.scripts && bun run quality`, reproduces the recorded signature
  exactly: `Quality command failed: {"step":"architecture", … "status":1, "stderr":"ERROR: Can't open
  '.dependency-cruiser-kn…
  $ grep -o 'and the green step counts matching.\{0,120\}' .akrogon/reference-index-rows/judge/round-5/repair.md
  and the green step counts matching `verification.md` line for line — `step=format targets=752`,
  `step=typecheck sourceFiles=745`, `step=lint resultFiles=7…
  $ grep -o 'role=verification, seat=[a-z0-9-]*' .akrogon/reference-index-rows/verification.md
  role=verification, seat=framework-verifier-0        # session 250c6de1-70c4-4a07-8141-0c08591abc23
  $ sed -n '9p' .akrogon/reference-index-rows/judge/round-5/repair.md
  seat: framework-verifier-0, role=judge-repair-round-5, attempt 2   # session f11b46bc-f01f-4003-a0d9-fa0925ee0c79
  $ git --no-pager diff --name-only 0dedd832 89eb6d87 -- . ':!.akrogon/' ; echo exit=$?
  exit=0            # no output: identical code tree at both run revisions, so run 2 replicates run 1
  $ git cat-file -t HEAD:.dependency-cruiser-known-violations.json
  fatal: path '.dependency-cruiser-known-violations.json' does not exist in 'HEAD'
  $ ls -la .dependency-cruiser-known-violations.json
  ls: cannot access '.dependency-cruiser-known-violations.json': No such file or directory
  ```
  The empty non-`.akrogon` diff between the two run revisions is the discriminating part: had the code
  tree moved between them, the second run would be a different measurement rather than a replication
  of the first. It did not, and the absent baseline that produces the red step is still absent, so the
  two runs measure the same thing. This block does not claim either run happened; it claims the item's
  own committed record asserts a second one, which is what the carried gap denies.
- Fix and acceptance: replace item 2 in both files with what is measured — that the recorded run at
  `0dedd832` was re-run at `c37ae440` by a second session and reproduced signature and step counts, and
  that no seat other than `framework-verifier-0` has run it because a hunting seat cannot without
  writing tracked artifacts under `issues/run/quality/`. Acceptance, red before and green after:
  `grep -c 'single unrepeated run' .akrogon/reference-index-rows/judge/round-6/verdict.md` → `0`,
  `grep -c 'still reproduced only by the seat that ran it' .akrogon/reference-index-rows/judge/round-6/repair.md`
  → `0`, and the replacement text names `c37ae440` —
  `grep -c 'c37ae440' .akrogon/reference-index-rows/judge/round-6/verdict.md` → at least `1`.

### F-framework-judge-0-38 — LOW — LOGIC — the round-6 verdict's disposition tally is transposed against its own table, and the repair repeats the transposition

- Where: `.akrogon/reference-index-rows/judge/round-6/verdict.md:10` (file content hash
  `22d02004cd9010aea8a8e01b40fbc4fcd278d2f2902e30fb8895a021533287f5`) and
  `.akrogon/reference-index-rows/judge/round-6/repair.md:11` (file content hash
  `24a98c7edc3593585aaab6de190d13ddf0a581c9515d5ed11ab7e2dc08f96c2b`), at `89eb6d87`. Introduced by
  this window:
  `git --no-pager log --oneline -S 'findings: 9 — 4 accept, 0 reject, 5 confirmed' -- …/round-6/verdict.md`
  → `326813f5`;
  `git --no-pager log --oneline -S 'accepts four findings routing to three fixes and confirms five' -- …/round-6/repair.md`
  → `89eb6d87`.
- Contract requirement: the rulebook counts and ranks findings across reviewers, and the verdict header
  is the item's own count of what each round disposed of. The `## Verdict` table is the authority the
  reconciler parses; the header must agree with it.
- What breaks: the header reads `findings: 9 — 4 accept, 0 reject, 5 confirmed`. The table holds five
  `accept` rows (`F-framework-judge-0-31`, `F-framework-judge-1-15`, `F-framework-judge-0-32`,
  `F-framework-judge-1-16`, `F-framework-judge-0-33`) and four `confirmed` rows
  (`F-framework-judge-0-34`, `-35`, `-36`, `F-framework-judge-1-17`). The two counts are transposed.
  The repair's opening sentence carries the same transposition, "accepts four findings routing to three
  fixes and confirms five", directly above a `## Fixes` section holding five `- [x]` rows and a
  `## Confirmed findings` section naming four ids. A reader auditing repair completeness from either
  header expects four accepts and finds five fixes, and cannot tell from the header alone whether one
  fix is unrouted work or the header is wrong.
- Trigger: compare either header against the `## Verdict` table in the same file, or against the
  repair's own `## Fixes` count.
- Evidence: executed rather than counted by eye — I parsed the table with the reconciler's own
  exported `markdownCells`/`markdownTableHeader`/`sectionBody` rather than restating the format:
  ```
  $ bun scratchpad/parse.ts
  placeholder: false roundline: true
  header ok: true
  rows parsed: 9
  tally: {"accept":5,"confirmed":4}
  accepts: F-framework-judge-0-31 F-framework-judge-1-15 F-framework-judge-0-32 F-framework-judge-1-16 F-framework-judge-0-33
  $ grep -n '^findings:' .akrogon/reference-index-rows/judge/round-6/verdict.md
  10:findings: 9 — 4 accept, 0 reject, 5 confirmed
  $ grep -oP '^\| F-[^|]+\| \K[a-z]+' .akrogon/reference-index-rows/judge/round-6/verdict.md | sort | uniq -c
        5 accept
        4 confirmed
  $ sed -n '11p' .akrogon/reference-index-rows/judge/round-6/repair.md
  The round-6 verdict accepts four findings routing to three fixes and confirms five. All three fixes
  $ grep -c '^- \[x\] F-' .akrogon/reference-index-rows/judge/round-6/repair.md
  5
  ```
  Bounded: the reconciler reads dispositions from the table, not from this header — `readVerdict`
  parses `## Verdict` and `repairStatus` derives its accepted set from `table.findings` — so no
  mechanical routing is wrong. I confirmed that separately in `F-framework-judge-0-42`. The defect is
  the human-facing count on two surfaces.
- Fix and acceptance: correct both counts to the table. Acceptance, red before and green after:
  `grep -c 'findings: 9 — 5 accept, 0 reject, 4 confirmed' .akrogon/reference-index-rows/judge/round-6/verdict.md`
  → `1`, and the parsed tally equals the header —
  re-running the parse above still prints `{"accept":5,"confirmed":4}` while
  `grep -c 'accepts four findings' .akrogon/reference-index-rows/judge/round-6/repair.md` → `0`.

### F-framework-judge-0-39 — LOW — LOGIC — the repair commit grew a paragraph from seven lines to fifteen and left the sibling line it rewrote in the same commit citing the old range

- Where: `.akrogon/reference-index-rows/judge/round-5/repair.md:21` (file content hash
  `0f5f3776aa2fa4107dce76070d3e6f4c514fc2d630fb97e6d4e95c3e17cdd600`), which cites
  `.akrogon/reference-index-rows/judge/round-4/repair.md:86-92` (file content hash
  `4b293614361eacbfd9801f09f4294dce07849bac0b2ac01cd7f4da12941304d7`), both at `89eb6d87`. Introduced
  by this window: `6ccf5a204f0a6603db816aa5d108898375028861` is the single commit that both extended
  the cited paragraph and rewrote the citing line
  (`git --no-pager show 6ccf5a20 --stat` lists both files;
  `git show 326813f5:.akrogon/reference-index-rows/judge/round-4/repair.md | sed -n '86,92p'` returns
  the complete pre-repair paragraph, so the range was exact before this commit and stale after it).
- Contract requirement: the rulebook's `Where` rule — a cited range must resolve to the thing the
  sentence names — and `F-framework-judge-0-32`, the accepted finding this very commit was repairing,
  whose whole subject is citations that no longer resolve to what they name.
- What breaks: `round-5/repair.md:21` says "a correction paragraph at `round-4/repair.md:86-92` names
  the consumer". That paragraph now spans `86-100`. Line `92` ends mid-sentence on a semicolon, so a
  reader following the citation gets the `step-table.ts` and `proof-rules.ts` citations, stops before
  the `proof-reader.ts:126-138` citation for the `.akrogon` exclusion, and never reaches the sentence
  "Each range is exact at the revision named beside it" — which is precisely the content this window
  added to satisfy `F-framework-judge-0-32`. The round-6 repair proof itself names the new extent,
  "`round-4/repair.md:86-100`, whose three citations sit at lines `89-95`", so the correct range was in
  hand when the stale one was left standing.
- Trigger: `sed -n '86,92p'` on `round-4/repair.md` at `89eb6d87`, following the citation on
  `round-5/repair.md:21`.
- Evidence:
  ```
  $ sed -n '21p' .akrogon/reference-index-rows/judge/round-5/repair.md | grep -o 'round-4/repair.md:[0-9-]*'
  round-4/repair.md:80-84
  round-4/repair.md:86-92
  $ git show 326813f5:.akrogon/reference-index-rows/judge/round-4/repair.md | sed -n '86,92p' | tail -2
  compares the named revision's non-`.akrogon` tree against the branch head's. The stale pin the
  sentence deferred was measured and repaired in round 5.          # complete paragraph before 6ccf5a20
  $ git show 326813f5:.akrogon/reference-index-rows/judge/round-4/repair.md | sed -n '93,94p'
  (blank)
  ## Status                                                        # paragraph ended at 92
  $ sed -n '92p' .akrogon/reference-index-rows/judge/round-4/repair.md
  `issues/.scripts/reconciler/proof-rules.ts:209-228 at akrogon e7ce93cd13ea72cc31aa530074fa23a1184b333d`;
  $ sed -n '93,100p' .akrogon/reference-index-rows/judge/round-4/repair.md | head -3
  it compares the named revision's non-`.akrogon` tree against the branch head's, the exclusion being
  `codeTreeListing`'s `!/\t\.akrogon$/` filter at
  `issues/.scripts/reconciler/proof-reader.ts:126-138 at akrogon e7ce93cd13ea72cc31aa530074fa23a1184b333d`.
  $ grep -o 'round-4/repair.md:86-100' .akrogon/reference-index-rows/judge/round-6/repair.md
  round-4/repair.md:86-100
  ```
  The discriminating pair is the before/after `sed -n '93,94p'`: at `326813f5` line 93 is blank and 94
  is `## Status`, so `86-92` was the whole paragraph; at `89eb6d87` line 93 continues the sentence
  begun on 92. The companion citation on the same line, `round-4/repair.md:80-84`, still resolves —
  `sed -n '81,82p'` returns the text that line quotes — so the defect is bounded to the one range.
- Fix and acceptance: repoint the citation on `round-5/repair.md:21` to `round-4/repair.md:86-100`.
  Acceptance, red before and green after: `grep -c 'round-4/repair.md:86-92' .akrogon/reference-index-rows/judge/round-5/repair.md`
  → `0`, and the cited range is the whole paragraph —
  `sed -n '86,100p' .akrogon/reference-index-rows/judge/round-4/repair.md | tail -1` →
  `pin the sentence deferred was measured and repaired in round 5.` with
  `sed -n '101,102p'` → a blank line and `## Status`.

### F-framework-judge-0-40 — LOW — LOGIC — the citation fix's acceptance check claims to sweep every citation in two files, and its pattern can only match citations that already carry the pin

- Where: `.akrogon/reference-index-rows/judge/round-6/repair.md:24` (file content hash
  `24a98c7edc3593585aaab6de190d13ddf0a581c9515d5ed11ab7e2dc08f96c2b`) at `89eb6d87`, introduced by this
  window:
  ``git --no-pager log --oneline -S 'run over every citation actually present in the two files' -- .akrogon/reference-index-rows/judge/round-6/repair.md``
  → `89eb6d87`.
- Contract requirement: the rulebook's evidence bar — an acceptance artifact must discriminate, naming
  something whose result would differ if the claim were false. The claim here is that every cross-repo
  citation in `round-4/repair.md` and `round-5/repair.md` now carries the revision at which it is
  exact.
- What breaks: the check is
  `grep -ohE '[a-z-]+\.ts:[0-9]+-[0-9]+ at akrogon [0-9a-f]{40}' round-4/repair.md round-5/repair.md`,
  introduced with the words "run over every citation actually present in the two files rather than a
  list". The pattern requires the literal ` at akrogon <40 hex>`, so it enumerates only citations that
  already have a pin. A citation left bare is invisible to it, and the check returns the same five
  lines whether or not one exists. Three bare ones do exist, all on `round-5/repair.md:21`, inside one
  of the two files the sentence says it swept. Their prose pin to `2f34b72b` is why they are not
  themselves wrong, and one of them, `proof-rules.ts:209-228`, is the exact wrong-range case
  `F-framework-judge-0-32` filed; the bullet flags it in words. So the fix is right and its check
  cannot show it.
- Trigger: run the quoted acceptance grep, then grep the same two files for citations that lack the
  pin.
- Evidence:
  ```
  $ grep -ohE '[a-z-]+\.ts:[0-9]+-[0-9]+ at akrogon [0-9a-f]{40}' \
      .akrogon/reference-index-rows/judge/round-4/repair.md \
      .akrogon/reference-index-rows/judge/round-5/repair.md | sort -u | wc -l
  5
  $ grep -onE '(proof-rules|proof-reader|step-table)\.ts:[0-9]+(-[0-9]+)?( at akrogon [0-9a-f]{40})?' \
      .akrogon/reference-index-rows/judge/round-4/repair.md \
      .akrogon/reference-index-rows/judge/round-5/repair.md | grep -v 'at akrogon'
  .akrogon/reference-index-rows/judge/round-5/repair.md:21:step-table.ts:149-154
  .akrogon/reference-index-rows/judge/round-5/repair.md:21:proof-rules.ts:209-228
  .akrogon/reference-index-rows/judge/round-5/repair.md:21:proof-reader.ts:136
  ```
  The second command is the discriminator the first lacks: it is non-empty exactly when a bare citation
  survives in the swept files, and it is non-empty now. All five pinned citations are exact at the
  revision named beside them, measured independently in `F-framework-judge-0-41`, so this block reports
  a check that cannot fail, not a wrong citation.
- Fix and acceptance: state the acceptance as the pair — the pinned-citation resolution check that
  exists, plus a bare-citation check that can fail. Acceptance, red before and green after: the
  repair's acceptance paragraph carries the second command, and running it over the two files after the
  `F-framework-judge-0-39` fix returns only citations whose enclosing sentence names a revision,
  currently the three on `round-5/repair.md:21` under their `2f34b72b` prose pin.

### F-framework-judge-0-41 — INFO — CHECKED — all five accepted round-6 fixes are green on their own filed acceptance checks, and every external citation is exact at the revision now named beside it

- Where: `.akrogon/reference-index-rows/verification.md:26`,
  `.akrogon/reference-index-rows/chunk-01.md:10`,
  `.akrogon/reference-index-rows/judge/round-4/repair.md:86-100` and
  `.akrogon/reference-index-rows/judge/round-5/repair.md:18,21`, at `89eb6d87`.
- What was checked: the round-6 verdict's premise that its three routed fixes discharge the five
  accepted findings. I ran each finding's own filed acceptance check rather than reading the repair's
  transcript, and measured the five external ranges myself at the revisions the repair now names.
- Evidence: executed, not traced.
  ```
  $ git --no-pager diff --name-only 05de8ad095080108599b60980ac63814dea1e9e2 0dedd832361388f48928b764be2b51c6d0b679d8 \
      -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json
  (no output) exit=0                                    # verification.md:26 command 1 reproduces
  $ git --no-pager diff --name-only 05de8ad0… 0dedd832… -- . ':!.akrogon/'
  .claude/docs/reference-index.md   exit=0              # verification.md:26 command 2 reproduces
  $ grep -c '587b98de HEAD' .akrogon/reference-index-rows/verification.md
  0                                                     # F-framework-judge-0-31 acceptance
  $ test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" HEAD -- . ':!.akrogon/')" \
         = '.claude/docs/reference-index.md' ; echo exit=$?
  exit=0                                                # F-framework-judge-0-31 acceptance, half 2
  $ grep -c 'Corrections to creation-locked design lines' .akrogon/reference-index-rows/chunk-01.md
  1                                                     # F-framework-judge-0-33 acceptance
  $ grep -n '^## Corrections to creation-locked design lines' .akrogon/reference-index-rows/verification.md
  34:## Corrections to creation-locked design lines      # the pointer's target exists
  $ A=/home/ivan/Work/infra/akrogon
  $ for r in e7ce93cd… 2f34b72b… 1c55deab…; do
      checkFingerprint start/end ; codeTreeListing start/end ; step-table 149-154 ; done
  e7ce93cd  checkFingerprint 209-228  codeTreeListing 126-138  step-table 149-154 = `verification: {` … `},`
  2f34b72b  checkFingerprint 216-235  codeTreeListing 126-138  step-table 149-154 = `verification: {` … `},`
  1c55deab  checkFingerprint 218-237  codeTreeListing 126-138  step-table 149-154 = `verification: {` … `},`
  $ git -C $A show 2f34b72b…:issues/.scripts/reconciler/proof-reader.ts | sed -n '136p'
      .filter((line) => line.length > 0 && !/\t\.akrogon$/.test(line))
  $ git -C $A rev-parse HEAD
  7483d22b637441053bfaf9274e12fd1b237e5bd8              # moved again since the verdict's f66d01b7
  ```
- Result: the premise holds for all five. `proof-rules.ts:209-228` is the exact span of
  `checkFingerprint` at `e7ce93cd`, `216-235` at `2f34b72b`, `proof-reader.ts:126-138` the exact span
  of `codeTreeListing` at both, and `step-table.ts:149-154` the complete `verification` step entry at
  both — start line and end line, not start alone. `proof-reader.ts:136` is the `.akrogon` filter at
  `2f34b72b`, so the prose-pinned citation on `round-5/repair.md:21` also resolves. The external head
  has moved a fourth time since the verdict read it, which is what the pins now protect against.
  Bounded to the five pinned ranges, the one prose-pinned line and the three acceptance greps above; it
  makes no claim about the citation-sweep wording, filed as `F-framework-judge-0-40`, or the paragraph
  range, filed as `F-framework-judge-0-39`.

### F-framework-judge-0-42 — INFO — CHECKED — the reconciler reads the round-6 verdict and repair correctly despite the transposed header, so no mechanical routing is wrong

- Where: `.akrogon/reference-index-rows/judge/round-6/{verdict.md,repair.md}` at `89eb6d87`, against
  `readVerdict`/`parseVerdictTable`/`repairStatus` in
  `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/judge-proofs.ts:166-297` at akrogon
  `7483d22b637441053bfaf9274e12fd1b237e5bd8`, and the `judge-verdict` and `repair` rows of
  `step-table.ts:167-186` at the same revision.
- What was checked: whether `F-framework-judge-0-38`'s transposed tally, or the escaped pipes inside
  the verdict's `Evidence` cells, reach anything the reconciler acts on. The escaped-pipe question is
  the one that could have been serious: `parseDispositionRow` rejects any row that does not split into
  exactly four cells, and a rejected row makes the whole verdict `invalid`.
- Evidence: executed against the reconciler's own exported parsers rather than a re-implementation —
  `markdownCells`, `markdownTableHeader` and `sectionBody` imported from
  `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/markdown.ts`, and `repairStatus`'s row rule
  replayed field for field:
  ```
  $ bun scratchpad/parse.ts
  placeholder: false roundline: true
  header ok: true
  rows parsed: 9
  tally: {"accept":5,"confirmed":4}
  $ bun scratchpad/repair.ts
  verdict created commit: 326813f558eafadd0de84ecf61a2340c4ba3adb6
  window commits: 89eb6d877e4873683245f3c2baf5f5ee029c96b7 6ccf5a204f0a6603db816aa5d108898375028861
  F-framework-judge-0-31 checked= true sha= 6ccf5a204f0a6603db816aa5d108898375028861
  F-framework-judge-1-15 checked= true sha= 6ccf5a204f0a6603db816aa5d108898375028861
  F-framework-judge-0-32 checked= true sha= 6ccf5a204f0a6603db816aa5d108898375028861
  F-framework-judge-1-16 checked= true sha= 6ccf5a204f0a6603db816aa5d108898375028861
  F-framework-judge-0-33 checked= true sha= 6ccf5a204f0a6603db816aa5d108898375028861
  ```
- Result: all nine rows parse, the header row matches the required
  `Finding | Disposition | Reason | Evidence` shape, `markdownCells` splits on `(?<!\\)\|` so the
  escaped pipes inside the evidence cells do not break the row, and every one of the five accepted
  findings has a `- [x] <id> <40-hex> <evidence>` fix row whose commit lies in the
  `verdict.created..head` window. So `F-framework-judge-0-38` is confined to the human-readable header
  and no accepted finding is mechanically unrepaired. Bounded to these two parsers at akrogon
  `7483d22b`; it makes no claim about any other reconciler step and does not assert that the reconciler
  was run against this item.

### F-framework-judge-0-43 — INFO — CHECKED — the window changes no path outside the item folder and the item's whole contract set is still green and still discriminating

- Where: the delta
  `90d1a12dcf180ec1342bc12409e19a63fc23b4e9..89eb6d877e4873683245f3c2baf5f5ee029c96b7`, and
  `.akrogon/reference-index-rows/chunk-01.md` `## Verification`.
- What was checked: the `Collateral` question for this round, and whether a window of five markdown
  commits moved anything the chunk's contract measures.
- Evidence:
  ```
  $ git --no-pager diff --name-only 90d1a12d 89eb6d87 -- . ':!.akrogon/'
  (no output)
  $ git --no-pager diff --stat 90d1a12d 89eb6d87
  8 files changed, 604 insertions(+), 7 deletions(-)   — all .akrogon/reference-index-rows/
  V1 row proof   @89eb6d87 exit=0  (counts 1 1 1)
                 @git show 587b98de:.claude/docs/reference-index.md exit=1
                 @git show 05de8ad0:.claude/docs/reference-index.md exit=1
  V2 drift audit exit=0  {"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2",
                          "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored Purpose greps @89eb6d87 exit=0
  V4 pathset     exit=0   (.claude/docs/reference-index.md alone)
  $ bun .claude/hooks/tests/test-extension-selection-flow.ts → Results: 6 passed, 0 failed
  $ bun .claude/hooks/tests/test-merge-docs-scripts.ts       → Results: 30 passed, 0 failed
  $ git status --porcelain → empty
  ```
- Result: the collateral answer for this round is `no`. Both discriminating commands stay red against
  both unfixed base indexes, so the contract set still measures what it names. Bounded to the diff
  range, the four contract commands and the two index-reading hook tests above; it makes no claim about
  the two inherited red surfaces named on the verification line below.

Verification: derived the delta before reading any stated contract — `git --no-pager diff --stat 90d1a12d 89eb6d87` is eight files, all under `.akrogon/reference-index-rows/`, and the same range under `':!.akrogon/'` is empty — then read `git show 6ccf5a20` and `git show 89eb6d87` in full, and only afterwards `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `judge/round-6/verdict.md`, `judge/round-6/repair.md`, `judge/round-5/repair.md`, `judge/round-4/repair.md` and my own `C1`-`C6`. `judge/reports/judge-1.md` is in this window's changed-file list and I did not open it. Executed rather than traced wherever the path could be run: the verdict table parsed through the reconciler's own exported `markdownCells`/`markdownTableHeader`/`sectionBody` (`rows parsed: 9`, `tally: {"accept":5,"confirmed":4}`), `repairStatus`'s fix-row rule replayed field for field over all five accepted ids (`checked= true` for each, commit `6ccf5a20` inside `326813f5..89eb6d87`), both `verification.md:26` commands (exit 0, `.claude/docs/reference-index.md` alone), both `F-framework-judge-0-31` acceptance halves (`grep -c '587b98de HEAD'` → `0`; pathset test exit 0), the `F-framework-judge-0-33` acceptance grep (`1`) and its target heading at `verification.md:34`, per-revision spans of `checkFingerprint` (209-228, 216-235, 218-237), `codeTreeListing` (126-138 at all three) and the `step-table.ts:149-154` `verification` entry at `e7ce93cd`, `2f34b72b` and `1c55deab` plus `proof-reader.ts:136` at `2f34b72b`, the before/after paragraph extents of `round-4/repair.md` at `326813f5` and `89eb6d87`, the bare-citation sweep over both repair files, all four `## Verification` commands at `89eb6d87` (V1 0, V2 0, V3 0, V4 0) with V1 red against both `git show 587b98de:.claude/docs/reference-index.md` and `git show 05de8ad0:…`, the `## Completion` section hash (`1f51104b…`, identical to `C5` and `C6`), both index-reading hook tests (`6 passed`, `30 passed`) and `git status --porcelain` (empty). Static reading only where execution would write to the repository: I did not re-run `cd issues/.scripts && bun run quality`, because it rewrites tracked artifacts under `issues/run/quality/` and restoring them is a repository write that voids a hunter's review; `F-framework-judge-0-37` therefore claims only what the item's committed records assert about that gate run plus the measured fact that the code tree is identical at both runs' revisions, and does not claim either run happened. Attribution established by `git log -S` for all four findings, and all four are introduced by this window rather than inherited: `F-framework-judge-0-37` by `326813f5` and `89eb6d87`, `F-framework-judge-0-38` by `326813f5` and `89eb6d87`, `F-framework-judge-0-39` by `6ccf5a20` (established by the before/after paragraph extent, since the citing line's text is older than the commit that invalidated it), `F-framework-judge-0-40` by `89eb6d87`. Checkpoint audit window for this seat: start `90d1a12dcf180ec1342bc12409e19a63fc23b4e9`, the terminal revision this seat reported in `C6`, end `89eb6d877e4873683245f3c2baf5f5ee029c96b7`, a named revision and not `HEAD`; `git --no-pager diff --name-only 90d1a12d 89eb6d87 -- .akrogon/reference-index-rows/chunk-01.md` lists the file, its diff is one added `## Read first` line, and the `## Completion` half hashes identically to `C5` and `C6`, so the checkpoint's carried claims were re-measured rather than re-read and none changed. Terminal checkpoint revision read: `89eb6d877e4873683245f3c2baf5f5ee029c96b7`. Two inherited items stay open, both unchanged by a window that touched no code and neither filed as a finding: the `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`, and the missing `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate` `architecture` step recorded at `verification.md:16-28`. One unproven concern for a later round as a premise to measure: `verification.md:24` says the softened-edge census is "read at `quality.ts:216`", and at `89eb6d87` line 216 is the opening line of `assertDependencyCruiserSoftenedEdgeCensus(` while the census path is read on line 217 — an off-by-one inside the same call that I did not file, because the claim it supports (the companion file is absent on the same terms) reproduces. No repository file was written by this seat other than this report.

spend: total=6770045 tokens (input=128, cache-write=253624, cache-read=6407148, output=109145), harness=Claude Code, source field `message.usage` summed over the 64 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/c3cb8cfc-8b3b-4f86-89d1-db18751db0fa.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `c3cb8cfc-8b3b-4f86-89d1-db18751db0fa`, role=judge-hunt-round-7, seat=framework-judge-0, attempt 1, measured immediately before the report commit.

## C8

Ids continue this seat's running count from 43. The branch was rebased a second time since `C7`, so
the terminal revision this seat reported there, `89eb6d877e4873683245f3c2baf5f5ee029c96b7`, is no
longer an ancestor of the branch. Its on-branch successor is
`6db63c5d` — `git --no-pager diff 89eb6d87^ 89eb6d87 | git patch-id --stable` and the same over
`6db63c5d` both print `2858e9695fad4561a1252eb5bacf959b61e00524`, and
`git merge-base --is-ancestor 6db63c5d HEAD` → `exit=0`. This round's window is therefore
`6db63c5d..fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`, chaining without a gap and ending on a named
revision rather than `HEAD`. I derived it before reading any stated contract:
`git --no-pager diff --stat 6db63c5d fb63549e` is thirteen files, all under
`.akrogon/reference-index-rows/`, and the same range under `':!.akrogon/'` is empty, so no code moved.
Its eleven commits are the two round-7 hunt reports, the round-7 verdict, and the eight post-rebase
repin and re-verification commits `1c872c81`, `e52ba818`, `1e3e8516`, `db3372c8`, `4e7fef2c`,
`e163ec21`, `936d63b3` and `fb63549e`. `judge/reports/judge-1.md` is in the window's changed-file
list; I did not open it.

Filed: Yes for the repin work as a body — every `- [x]` fix row in `round-{1,2,4,5,6}/repair.md` now
names a branch-reachable commit (23 rows, 0 bad), the QA report's new `chunk_blob` pin equals the blob
at `HEAD` and its byte-identity claim about the covered `## Verification` section reproduces exactly,
and the gate record's repin to `4e7fef2c` is backed by two fresh runs recorded at that commit
(`F-framework-judge-0-46`, `F-framework-judge-0-48`). Not clean on two counts, both created by this
window and both in proof text rather than in the implementation: `4e7fef2c` states the widened
identity scope of the accepted `F-framework-judge-0-21` and then measures a five-file subset of it,
leaving six identity fields unreachable across the round-4 through round-7 verdicts, one of which the
engine's own `cleanVerdictCurrent` ancestry gate reads today (`F-framework-judge-0-44`); and
`936d63b3` concluded from a grep that cannot detect the read that a `verification.md` citation "was
wrong when written", contradicting the correct account the round-7 verdict had already committed two
commits earlier (`F-framework-judge-0-45`).
Collateral: no — scope is the delta `6db63c5d..fb63549e`, whose
`git --no-pager diff --name-only 6db63c5d fb63549e -- . ':!.akrogon/'` is empty. The chunk's four
`## Verification` commands are green at `fb63549e`, both discriminating ones are red against both the
creation base index `587b98de` and the current merge-base index `97f9481e`, and both index-reading
hook tests pass (evidence in `F-framework-judge-0-47`).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` at `fb63549e` (file content
hash `637d00f97d12fd9405c512312af0e3d84c23c9c8827d417a9c0b1b2d283aacea`).
`git --no-pager diff 6db63c5d fb63549e -- .akrogon/reference-index-rows/chunk-01.md` is empty, so the
file did not move in a window of eleven commits, and the whole-file hash is identical to the one this
seat recorded in `C7` while the `## Completion` half hashes
`1f51104b2448328f8930d9f88cd20c4e49387586acba19517640631f5313d58d`, identical to `C5`, `C6` and `C7`.
Nothing was re-read on trust: its three re-measurable claims reproduce at `fb63549e` — the
vacuous-audit premise (V2 `"rows": []` on base `97f9481e` while V1 is red against both base indexes),
the three-column invariant (`sed -n '23,24p' .claude/docs/reference-index.md` →
`| Path | Purpose | Related Docs |` then `|---|---|---|`), and the single-path implementation set (V4
`exit=0`). The global routing fields it carries — `## Owned paths`, `## Must not change`,
`## Verification`, `## Ownership` — are inside that empty diff and so are unchanged this window. Its
`### Verification state` proof cell cites `qa/chunk-01.md` and `judge/round-1/repair.md`, and both did
move in this window, so I re-checked them rather than the cell: the QA report's `revision: 9383ab06`
is an ancestor, its `chunk_blob` equals `git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md`,
and all eight round-1 fix rows name the branch-reachable `760dd95a`. The cell still resolves to PASS
evidence.
Verdict: FINDINGS (2)

### F-framework-judge-0-44 — MEDIUM — LOGIC — the round-4 repair states the verdict-widened identity scope and then measures a five-file subset of it, leaving six unreachable identity fields in the round-4 through round-7 verdicts

- Where: `.akrogon/reference-index-rows/judge/round-4/repair.md:78-80` and `:86` (file content hash
  `0ce9b3f3dc472b4c432a25130768489570c18a7560d6b33bc4faa86307e625fd`), against
  `.akrogon/reference-index-rows/judge/round-4/verdict.md:4,5,6`,
  `round-5/verdict.md:4,5,6`, `round-6/verdict.md:4,7` and `round-7/verdict.md:4,7` (file content
  hashes `2a1d0a00a40f9db6fcf4be529c1a189cffe897d96f72df078c53a0483c0b2f2d`,
  `febf24aabaf0b6fcd5627b3e2e80708480cde83293486f610f48a9ee58d41c8d`,
  `22d02004cd9010aea8a8e01b40fbc4fcd278d2f2902e30fb8895a021533287f5`,
  `509dd8a0e2228ced2971ce4687640c68004c6a81e1614d41fbf00980d54da371`), all at `fb63549e`. Introduced
  by this window, not inherited:
  ``git --no-pager log --oneline -S "outside this finding's scope, each" -- .akrogon/reference-index-rows/judge/round-4/repair.md``
  → `4e7fef2c` and
  ``git --no-pager log --oneline -S 'measured across all five files' -- .akrogon/reference-index-rows/judge/round-4/repair.md``
  → `4e7fef2c`, the round-4 attempt-3 proof commit in this window.
- Contract requirement: the accepted scope of `F-framework-judge-0-21`, stated by the round-4 verdict
  at `:72` under the severity-floor rule — "the accepted repair scope is every stale post-rebase
  identity field in this item's committed judge artifacts, not `round-1/repair.md:7` alone". The
  engine-side consequence is `cleanVerdictCurrent` at
  `issues/.scripts/reconciler/judge-proofs.ts:227-234 at akrogon 1a10a09c71b53685cfea8023372ca9d1e8388f3a`,
  whose line 232 returns `false` unless `readMergeBase(verdict.code, verdict.commit)` equals
  `verdict.code`.
- What breaks: line 86's acceptance for `F-framework-judge-0-21` names the widened scope verbatim and
  then says it was "measured across all five files" — `round-{1,2,3}/verdict.md` and
  `round-{1,2}/repair.md` — reporting 13 identity values all reachable. Lines 78-80 declare the rest
  out of scope: "The round-4 through round-7 verdict headers also carry pre-rebase revisions; they are
  outside this finding's scope, each belongs to its own round, and none is repaired here." But the
  item had already read the scope as wider: the round-5 verdict's own upheld sweep for the same
  finding, at `:119` and `:149`, ran over `round-{1,2,3}/verdict.md`, `round-{1,2,4}/repair.md` **and
  `round-4/verdict.md`** and reported `identity fields=21 bad=0`. So a file inside the previously
  measured scope was dropped from the post-rebase re-measurement, and the acceptance reads as a
  discharge of the widened scope while covering 13 of the 19 values in it. Rounds 5, 6 and 7 issued no
  identity finding of their own, so "each belongs to its own round" hands the work to rounds that have
  closed. The live half: `cleanVerdictCurrent` reads only the latest verdict, which today is round 7,
  and its `code_sha` fails the line-232 ancestry gate.
- Trigger: run the round-5 verdict's own ancestry sweep over its seven files plus
  `round-{5,6,7}/verdict.md` at `fb63549e`.
- Evidence: executed, not traced.
  ```
  $ for f in judge/round-*/verdict.md judge/round-*/repair.md verification.md qa/chunk-01.md; do
      grep -hE '^(code_sha|merge_base|last_code_commit|pre_repair_head|repair_commit|repair_commits|re_verified_at|revision|verdict|chunk_blob):|^merge base with' "$f" \
      | grep -oE '\b[0-9a-f]{40}\b' | while read h; do
          git merge-base --is-ancestor "$h" HEAD || echo "BAD $f $h"; done; done
  BAD judge/round-4/verdict.md f49a7926268d97c1792d1f49389ca203b718abec   # :4  code_sha
  BAD judge/round-4/verdict.md e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb   # :6  last_code_commit
  BAD judge/round-5/verdict.md 6f878f1068b20716873379a78e608017c2c04485   # :4  code_sha
  BAD judge/round-5/verdict.md e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb   # :6  last_code_commit
  BAD judge/round-6/verdict.md 19099d98560dac3365318c1b1e50bb98c6861a6d   # :4  code_sha
  BAD judge/round-7/verdict.md dfcef1bccbc38f761d640acd67437289deaeb9ce   # :4  code_sha
  identity fields=44 bad=7      # the seventh is qa/chunk-01.md `chunk_blob`, a blob not a commit
  $ git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md
  e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c        # so chunk_blob is correct, not a real BAD
  $ git merge-base dfcef1bccbc38f761d640acd67437289deaeb9ce 363b4aade58445802594c6ae75c207af8008fb31
  05de8ad095080108599b60980ac63814dea1e9e2        # != code_sha, so cleanVerdictCurrent line 232 -> false
  $ git --no-pager log -1 --format=%H -- .akrogon/reference-index-rows/judge/round-7/verdict.md
  363b4aade58445802594c6ae75c207af8008fb31        # the verdict.commit that gate compares against
  $ git merge-base main HEAD
  97f9481eb31834b637a1dcd6d323b5b5d20361ef        # against round-{4,5}/verdict.md:5 and round-{6,7}/verdict.md:7, all `05de8ad0`
  $ git --no-pager log -1 --format='%H %s' -- . ':!.akrogon'
  760dd95ae7c1b0de159b3e43ea40c0a69092b4fe        # against round-{4,5}/verdict.md:6 `e5401989`
  $ for h in f49a7926 6f878f10 19099d98 dfcef1bc e5401989; do git cat-file -t $h; done
  commit commit commit commit commit               # all resolve, so readVerdict's checkCommitRevision still passes
  ```
  The discriminating pair is the last two commands against the first: every one of the six values
  still resolves as a commit, so nothing is caught by `readVerdict`'s `checkCommitRevision` gate at
  `judge-proofs.ts:194-199`, and the defect is invisible to every check the repair ran. Only the
  ancestry sweep — the exact command the round-5 verdict used to uphold `F-framework-judge-0-27` —
  separates the repaired files from the dropped ones.
- Fix and acceptance: repin `code_sha`, `merge_base`/`merge base with main` and `last_code_commit` in
  `round-{4,5,6,7}/verdict.md` to the current generation the same way `db3372c8` did for rounds 1-3,
  each row carrying its stable patch id, and move no disposition, reason or evidence text. Acceptance,
  red before and green after: the sweep above over every committed judge artifact prints no `BAD` line
  for a commit-shaped value (`bad=0` once `chunk_blob` is excluded as a blob), and
  ``git merge-base $(sed -n 's/^code_sha: //p' .akrogon/reference-index-rows/judge/round-7/verdict.md) $(git --no-pager log -1 --format=%H -- .akrogon/reference-index-rows/judge/round-7/verdict.md)``
  equals that `code_sha` rather than `05de8ad0`. Left to the repair path rather than fixed here: it
  spans four artifacts owned by another seat and needs a two-generation patch-id mapping table per
  file, which is neither small nor unambiguous.

### F-framework-judge-0-45 — MEDIUM — LOGIC — the round-5 repair concludes a citation "was wrong when written" from a grep that cannot detect the read, two commits after the round-7 verdict committed the correct account

- Where: `.akrogon/reference-index-rows/judge/round-5/repair.md:140-146` (file content hash
  `5d266ce57e08daec2b11e8ddcde2d745e78e39db835de87158df54e7f975ec0f`) at `fb63549e`. Introduced by
  this window, not inherited:
  ``git --no-pager log --oneline -S 'the citation was wrong when written' -- .akrogon/reference-index-rows/judge/round-5/repair.md``
  → `936d63b3` alone, and `git show 68c10e0f:.akrogon/reference-index-rows/judge/round-5/repair.md |
  grep -c 'citation was wrong when written'` → `0`, so the sentence did not exist before this window.
  `git merge-base --is-ancestor 363b4aad 936d63b3` → `exit=0`, so the round-7 verdict was already on
  the branch when it was written.
- Contract requirement: the rulebook's evidence bar — an artifact must discriminate, naming something
  whose result would be different if the claim were false — and the carry-forward rule that a routing
  surface must not state as settled fact a claim later work has measured otherwise. This bullet is a
  routing surface: it ends "line 24 is untouched and goes to the next hunt round".
- What breaks: the bullet runs `grep -n 'softened-edge-census' issues/.scripts/quality.ts`, gets no
  match, and concludes the `verification.md:24` citation "was wrong when written". The grep cannot
  fail: `quality.ts` never spells that filename, because the path lives in the imported constant
  `DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH`, defined as
  `'.dependency-cruiser-softened-edge-census.json'` at `issues/.scripts/assert-dependency-cruiser-analysis.ts:82`.
  The census is read, on `quality.ts:217`, inside the
  `assertDependencyCruiserSoftenedEdgeCensus(` call opened on 215. So `verification.md:24` is off by
  one line, not wrong: the companion file genuinely is read by the gate, which is the whole load of
  the sentence it supports — that the census is absent on the same terms as the missing baseline. The
  round-7 verdict measured exactly this at `:125-131` and recorded "the off-by-one is real, and the
  claim it supports … reproduces". The item now carries two contradictory accounts of the same line,
  and the false one is the one on the surface that routes the next round, so a seat acting on it would
  delete or rewrite a true attribution line in the gate record. The bullet's own second command,
  `git --no-pager diff --stat 0dedd832 HEAD -- issues/.scripts/quality.ts`, additionally pins a
  revision the second rebase made unreachable (`git merge-base --is-ancestor 0dedd832 HEAD` → exit 1),
  though the commit still resolves so the command runs.
- Trigger: run the bullet's own grep, then grep for the constant instead.
- Evidence: executed, not traced.
  ```
  $ grep -n 'softened-edge-census' issues/.scripts/quality.ts ; echo exit=$?
  exit=1                                          # the bullet's command, reproduced: no match
  $ grep -rn 'DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH' issues/.scripts/ | head -3
  issues/.scripts/assert-dependency-cruiser-analysis.ts:82:export const DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH = '.dependency-cruiser-softened-edge-census.json';
  issues/.scripts/quality.ts:14:  DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH,
  issues/.scripts/quality.ts:217:    readDependencyCruiserSoftenedEdgeCensus(path.join(context.repoRoot, DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH)),
  $ sed -n '215,218p' issues/.scripts/quality.ts
    assertDependencyCruiserSoftenedEdgeCensus(
      outcome,
      readDependencyCruiserSoftenedEdgeCensus(path.join(context.repoRoot, DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH)),
      report
  $ sed -n '129,131p' .akrogon/reference-index-rows/judge/round-7/verdict.md
     supports — that the companion file is absent on the same terms as the baseline — reproduces
     (`git cat-file -t HEAD:.dependency-cruiser-softened-edge-census.json` → `fatal: path … does not exist`).
     Paperwork inside this item's own proof text, so it is recorded rather than routed to a round.
  $ git merge-base --is-ancestor 0dedd832361388f48928b764be2b51c6d0b679d8 HEAD ; echo exit=$?
  exit=1
  ```
  The discriminating command is the second: it is non-empty exactly when the census path is read
  through the constant, which is the case the bullet's literal grep is blind to. Run the bullet's grep
  against a `quality.ts` that genuinely did not read the census and it returns the same empty result,
  so it cannot support the conclusion drawn from it.
- Fix and acceptance: replace the conclusion with what is measured — the citation is off by one, the
  census is read on `quality.ts:217` through
  `DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH`, and `verification.md:24`'s substantive claim holds —
  and repoint the bullet's second command at a branch-reachable revision. Acceptance, red before and
  green after:
  `grep -c 'the citation was wrong when written' .akrogon/reference-index-rows/judge/round-5/repair.md`
  → `0`; the replacement names line 217 —
  `grep -c 'quality.ts:217' .akrogon/reference-index-rows/judge/round-5/repair.md` → at least `1`; and
  the discriminating command is in the text —
  `grep -c 'DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH' .akrogon/reference-index-rows/judge/round-5/repair.md`
  → at least `1`. Left to the repair path rather than fixed here: the file is another seat's repair
  proof, and the correction changes a routing conclusion rather than a typo.

### F-framework-judge-0-46 — INFO — CHECKED — the gate record's `## Red runs` repin to `4e7fef2c` names a commit at which two fresh gate runs are recorded, so the run provenance is sound

- Where: `.akrogon/reference-index-rows/verification.md:3,5,9,10,26` (file content hash
  `427ca895ca6fa1c7a68cf3ea3f5ee235c46fe752d7d7b13e513a49a9be94036f`) at `fb63549e`, against
  `.akrogon/reference-index-rows/judge/round-5/repair.md:81`.
- What was checked: whether `e163ec21` turned a run record into a false statement. The two
  `## Red runs` bullets have now been repinned three times, `2da00b85` → `0dedd832` → `4e7fef2c`, and
  `4e7fef2c` is not patch-equivalent to `0dedd832`
  (`1d5eb253e1ff52b15810ace460275d05114c0c6e` against `9602b757ec5090f492546ae8e6e5877f97bafc77`), so
  the repin is not a rebase remapping. If no run happened at `4e7fef2c`, the record would be asserting
  runs at a commit created a day after the runs it describes.
- Evidence: executed, not traced.
  ```
  $ git --no-pager show -s --format='%H %s %aI' 0dedd832 4e7fef2c
  0dedd832… docs(reference-index-rows): judge verdict round 5        2026-09-05T23:56:15+02:00
  4e7fef2c… docs(reference-index-rows): judge repair round 4 attempt 3 proof  2026-09-06T13:57:50+02:00
  $ git --no-pager diff 0dedd832^ 0dedd832 | git patch-id --stable
  1d5eb253e1ff52b15810ace460275d05114c0c6e
  $ git --no-pager diff 4e7fef2c^ 4e7fef2c | git patch-id --stable
  9602b757ec5090f492546ae8e6e5877f97bafc77
  $ grep -o 'The gate was re-run at branch head.\{0,150\}' .akrogon/reference-index-rows/judge/round-5/repair.md
  The gate was re-run at branch head, `cd issues/.scripts && bun run quality`, twice with `HEAD` at
  `4e7fef2c758993175cff86abf157e02a47927e2f` and a clean tree. Both runs are byte-identical —
  `diff run1.log run2.log` → no output, exit 0 —
  $ a=$(git ls-tree --full-tree 4e7fef2c | grep -v $'\t\.akrogon$'); \
    b=$(git ls-tree --full-tree $(git rev-parse HEAD) | grep -v $'\t\.akrogon$'); [ "$a" = "$b" ] && echo MATCH
  MATCH                                          # checkFingerprint's comparison over codeTreeListing
  $ git merge-base --is-ancestor 4e7fef2c HEAD ; echo exit=$?
  exit=0
  $ git --no-pager diff --name-only 97f9481eb31834b637a1dcd6d323b5b5d20361ef 4e7fef2c758993175cff86abf157e02a47927e2f -- . ':!.akrogon/'
  .claude/docs/reference-index.md                # verification.md:26 command 2 reproduces its quoted output
  ```
- Result: the premise holds. `round-5/repair.md:81` records the round-5 attempt-3 seat running
  `cd issues/.scripts && bun run quality` twice with `HEAD` at `4e7fef2c` and a clean tree, so the two
  `## Red runs` bullets describe runs that were made at the commit they now name; the repin replaced
  the run record rather than relabelling an older run. The `revision:` field additionally satisfies
  the fingerprint comparison it exists for. Bounded to the provenance of the two bullets, the
  `revision:` field's fingerprint and the two commands on line 26; it makes no claim that I executed
  the gate myself — I did not, because it writes tracked artifacts under `issues/run/quality/` and
  restoring them is a repository write that voids a hunter's review.

### F-framework-judge-0-47 — INFO — CHECKED — the window moves no code and the item's whole contract set is still green and still discriminating

- Where: the delta `6db63c5d..fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`, and
  `.akrogon/reference-index-rows/chunk-01.md` `## Verification`.
- What was checked: the `Collateral` question for this round, and whether eleven markdown commits
  moved anything the chunk's contract measures. The current merge base is `97f9481e`, one generation
  past the `05de8ad0` the earlier rounds used, so I ran the discriminating commands against that base
  index as well as against the creation base `587b98de`.
- Evidence: executed, not traced.
  ```
  $ git --no-pager diff --name-only 6db63c5d fb63549e -- . ':!.akrogon/'
  (no output)
  $ git --no-pager diff --stat 6db63c5d fb63549e
  13 files changed, 1185 insertions(+), 287 deletions(-)   — all .akrogon/reference-index-rows/
  V1 row proof   @fb63549e exit=0  (counts 1 1 1)
                 @git show 587b98de:.claude/docs/reference-index.md exit=1
                 @git show 97f9481e:.claude/docs/reference-index.md exit=1  (counts 0 0 0)
  V2 drift audit exit=0  {"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef",
                          "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored Purpose greps @fb63549e exit=0
  V4 pathset     exit=0   (.claude/docs/reference-index.md alone)
  $ sed -n '91,92p' .claude/docs/reference-index.md
  … verify-satellite-tokens.mjs` | Phase-scoped blocking verifier that checks canonical-path identity
  before schema validation …
  … verification-gates.json` | Registers the `per-site-design-system` satellite token schema gate with
  `${output_path}/05-design-system/tokens.yaml` as the canonical anchor. …
  $ grep -n 'test-satellite-token-' .claude/docs/reference-index.md | cut -c1-4
  654: 655: 656:
  $ bun .claude/hooks/tests/test-extension-selection-flow.ts → Results: 6 passed, 0 failed
  $ bun .claude/hooks/tests/test-merge-docs-scripts.ts       → Results: 30 passed, 0 failed
  $ git status --porcelain → empty
  ```
- Result: the collateral answer for this round is `no`. All five contracted edits are in place, the
  three test rows sit together at `654-656` among their `.claude/hooks/tests/` siblings, and both
  discriminating commands stay red against both unfixed base indexes, so the contract set still
  measures what it names after the merge base moved. Bounded to the diff range, the four contract
  commands, the five index rows and the two index-reading hook tests above; it makes no claim about
  the two inherited red surfaces named on the verification line below.

### F-framework-judge-0-48 — INFO — CHECKED — every repair fix-row commit and every repair-file identity field is branch-reachable, and the QA report's new pins resolve

- Where: `.akrogon/reference-index-rows/judge/round-{1,2,4,5,6}/repair.md` `## Fixes`, and
  `.akrogon/reference-index-rows/qa/chunk-01.md:3-4` at `fb63549e`.
- What was checked: the repair-delivery rule that a `- [x]` row must name a commit on the item branch,
  which is what all eight repin commits in this window exist to restore, and the QA report's two new
  claims — that `chunk_blob` is the rebase-stable form of its pin, and that the `## Verification`
  section it covers is byte-identical across the old and new pinned blobs.
- Evidence: executed, not traced.
  ```
  $ for n in 1 2 4 5 6; do grep -oE '^- \[x\] [^ ]+ [0-9a-f]{40}' round-$n/repair.md; done \
      | awk '{print $4}' | while read s; do git merge-base --is-ancestor $s HEAD || echo BAD $s; done
  (no BAD lines)   — 23 rows: 8 in round 1 (all 760dd95a), 10 in round 2, 4 in round 4, 4 in round 5,
                     5 in round 6
  $ git rev-parse 9383ab06:.akrogon/reference-index-rows/chunk-01.md
  e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c
  $ git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md
  e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c        # equals the recorded chunk_blob
  $ git merge-base --is-ancestor 9383ab06 HEAD ; echo exit=$?
  exit=0
  $ git show 9383ab06:….../chunk-01.md | sed -n '/^## Verification$/,/^## Acceptance criteria$/p' | sha256sum
  ebe01b7352991d835ce86a31aa646e5098a8a47a3f1a284d1acedd9c75541646
  $ git show 33fbf061:….../chunk-01.md | sed -n '/^## Verification$/,/^## Acceptance criteria$/p' | sha256sum
  ebe01b7352991d835ce86a31aa646e5098a8a47a3f1a284d1acedd9c75541646   # the superseded pin, identical
  ```
- Result: the premise holds. No `- [x]` row anywhere in the item names an off-branch commit, so the
  repair-delivery rule the repins exist to restore is satisfied across all five repair files, and the
  QA report's byte-identity claim reproduces to the digit against the superseded `33fbf061` blob,
  which is what makes its coverage statement survive the rebase. Bounded to the 23 fix rows, the two
  QA pins and that one section hash; it makes no claim about the verdict headers, which are the
  subject of `F-framework-judge-0-44`, and none about whether each fix row's own acceptance text is
  accurate.

Verification: derived the window before reading any stated contract — `git --no-pager diff --stat 6db63c5d fb63549e` is thirteen files, all under `.akrogon/reference-index-rows/`, and the same range under `':!.akrogon/'` is empty — after first re-establishing the chain across the second rebase by patch id (`89eb6d87` and `6db63c5d` both `2858e9695fad4561a1252eb5bacf959b61e00524`), then read `git show` on all eight repin commits, and only afterwards `brief.md`, `design.md`, `chunk-01.md`, `verification.md`, `qa/chunk-01.md`, `judge/round-{4,5,6,7}/verdict.md`, `judge/round-{4,5,6}/repair.md` and my own `C1`-`C7`. `judge/reports/judge-1.md` is in this window's changed-file list and I did not open it. Executed rather than traced wherever the path could be run: the identity-field ancestry sweep over every committed judge artifact (`identity fields=44`, six unreachable commit values plus one blob false positive resolved by `git rev-parse HEAD:…/chunk-01.md`), `git merge-base dfcef1bc 363b4aad` → `05de8ad0` against `cleanVerdictCurrent`'s line-232 equality, `git cat-file -t` → `commit` for all six unreachable values, `git merge-base main HEAD` → `97f9481e` and `git --no-pager log -1 --format=%H -- . ':!.akrogon'` → `760dd95a` against the four stale `merge_base` and two stale `last_code_commit` fields, the round-5 repair's own census grep (`exit=1`) and the constant sweep that discriminates it (`assert-dependency-cruiser-analysis.ts:82`, `quality.ts:14,217`) with `sed -n '215,218p' issues/.scripts/quality.ts`, patch ids for `0dedd832` (`1d5eb253…`) and `4e7fef2c` (`9602b757…`), the `codeTreeListing` fingerprint probe over `4e7fef2c` and `HEAD` (`MATCH`), all 23 repair `- [x]` fix-row commits for ancestry (0 bad), the QA report's `chunk_blob` against `git rev-parse HEAD:…/chunk-01.md` and its `## Verification` section hash against both the `9383ab06` and `33fbf061` blobs (`ebe01b7352…` twice), all four `## Verification` commands at `fb63549e` (V1 0, V2 0, V3 0, V4 0) with V1 red against both `git show 587b98de:.claude/docs/reference-index.md` and `git show 97f9481e:…`, the five contracted index rows read at `.claude/docs/reference-index.md:91,92,654,655,656`, the table shape at `:23,24`, the `chunk-01.md` whole-file and `## Completion` hashes (`637d00f9…` and `1f51104b…`, both identical to `C7`), both index-reading hook tests (`6 passed`, `30 passed`) and `git status --porcelain` (empty). Engine source read by `git show <rev>:<path>` at a named revision rather than against a working tree, because the akrogon repository moved during this round: `judge-proofs.ts:227-234` (`cleanVerdictCurrent`) and `:194-199` (`checkCommitRevision`) at akrogon `1a10a09c71b53685cfea8023372ca9d1e8388f3a`; `git -C /home/ivan/Work/infra/akrogon rev-parse HEAD` returned `611ec0584feb97e056661bb1c8218125c47da01d` earlier in this same round, which is why the pin is named. Static reading only where execution would write to the repository: I did not re-run `cd issues/.scripts && bun run quality`, so `F-framework-judge-0-46` claims only what the item's committed records assert about those runs plus the measured fingerprint identity, and does not claim I executed the gate. Attribution established by `git log -S` for both findings, and both are introduced by this window rather than inherited: `F-framework-judge-0-44` by `4e7fef2c`, `F-framework-judge-0-45` by `936d63b3` (with `git show 68c10e0f:…/round-5/repair.md | grep -c` → `0` proving the sentence is new, and `git merge-base --is-ancestor 363b4aad 936d63b3` → `exit=0` proving the correct account was already on the branch). Checkpoint audit window for this seat: start `6db63c5d`, the on-branch patch-identical successor of the terminal revision this seat reported in `C7`, end `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`, a named revision and not `HEAD`; `git --no-pager diff 6db63c5d fb63549e -- .akrogon/reference-index-rows/chunk-01.md` is empty, and its carried claims were re-measured rather than re-read, none changed. Terminal checkpoint revision read: `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`. Two inherited items stay open, both unchanged by a window that touched no code and neither filed as a finding: the `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`, and the missing `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate` `architecture` step recorded at `verification.md:16-28`. One unproven concern for a later round as a premise to measure: the four verdict headers named in `F-framework-judge-0-44` also carry body ranges pinned to the pre-rebase generation — `round-7/verdict.md:12-14` quotes `git --no-pager log --oneline 19099d98..HEAD` — and I did not measure how many such body claims no longer reproduce, because the finding I filed is bounded to the identity fields the accepted scope names. No repository file was written by this seat other than this report.

spend: total=11854292 tokens (input=186, cache-write=426243, cache-read=11332247, output=95616), harness=Claude Code, field=`message.usage` summed over the 93 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/0f6e3f4c-a98f-4bcb-9cbb-098644889991.jsonl`. The harness records no cost field for this session — `grep -c '"costUSD"' <transcript>` → `0` — so no USD figure exists to report. Model `claude-opus-5[1m]`, session `0f6e3f4c-a98f-4bcb-9cbb-098644889991`, role=judge-hunt, seat=framework-judge-0, round 8, attempt 1.

## C9

Ids continue this seat's running count from 48. This seat's checkpoint audit window is
`fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1..493bfb138df32f7dc39053cd563cf0a6f86cc464`: the start is the
terminal revision this seat reported in `C8`, still an ancestor after no further rebase
(`git merge-base --is-ancestor fb63549e HEAD` → `exit=0`), and the end is a named revision rather than
`HEAD`. I derived what the window does before reading any stated contract: four commits, each touching
exactly one file, all under `.akrogon/reference-index-rows/` —
`git --no-pager diff --name-only fb63549e 493bfb13 -- . ':!.akrogon/'` is empty, so no code moved.
The four are `e87d24fa` `judge/reports/judge-1.md`, `0b2d76f2` `judge/reports/judge-0.md`, `dcc7fedf`
`judge/round-8/verdict.md` and `493bfb13` the procedure ruling. `judge/reports/judge-1.md` is in the
window's changed-file list; I did not open it, and it is the file `git status --porcelain` reports as
modified in this shared worktree while a peer seat works.

Filed: Yes for both new artifacts. The round-8 verdict rules on the eight round-8 findings as filed —
it parses through the engine's own verdict reader as 8 rows, 0 accept, 0 reject, 8 confirmed, its
`code_sha` is branch-reachable, and it corrects a real arithmetic slip in this seat's own
`F-framework-judge-0-48` (`F-framework-judge-0-52`). The ruling answers the park record it names, and
its remedy has since been applied in the preferred non-destructive form and now executes exactly as it
predicted (`F-framework-judge-0-50`). Not clean on one count, in proof text rather than in the
implementation: the round-8 verdict's `F-framework-judge-0-44` cell quotes `judge-proofs.ts` line
numbers one line short of the source at the revision it pins (`F-framework-judge-0-49`).
Collateral: no — scope is the delta `fb63549e..493bfb13`, whose
`git --no-pager diff --name-only fb63549e 493bfb13 -- . ':!.akrogon/'` is empty. The chunk's four
`## Verification` commands are green at `493bfb13`, both discriminating ones are red against both the
creation base index `587b98de` and the current merge-base index `97f9481e`, and both index-reading hook
tests pass (evidence in `F-framework-judge-0-53`).
Carry-over: sound — scope is `.akrogon/reference-index-rows/chunk-01.md` at `493bfb13` (file content
hash `637d00f97d12fd9405c512312af0e3d84c23c9c8827d417a9c0b1b2d283aacea`, `## Completion` half
`1f51104b2448328f8930d9f88cd20c4e49387586acba19517640631f5313d58d`, both identical to the values this
seat recorded in `C5` through `C8`).
`git --no-pager diff fb63549e 493bfb13 -- .akrogon/reference-index-rows/chunk-01.md` is empty, so the
file did not move in this window and its global routing fields — `## Owned paths`, `## Must not
change`, `## Verification`, `## Ownership` — are unchanged. Its three re-measurable claims were re-run
rather than re-read and all reproduce at `493bfb13`: the vacuous-audit premise (V2 `"rows": []` on base
`97f9481e` while V1 is red against both base indexes), the three-column invariant, and the single-path
implementation set (V4 `exit=0`).
Verdict: FINDINGS (5)

### F-framework-judge-0-49 — LOW — LOGIC — the round-8 verdict quotes `judge-proofs.ts` line numbers one line short of the source at the revision it pins

- Where: `.akrogon/reference-index-rows/judge/round-8/verdict.md:74`, the `F-framework-judge-0-44`
  disposition row's Evidence cell (file content hash
  `7201e0182babcc96dd3227683ffeb2a70d13f334bfadbba3ab6c97efebc51242`) at `493bfb13`. Introduced by this
  window, not inherited:
  ``git --no-pager log --oneline -S '229: if (head !== verdict.commit) return false' -- .akrogon/reference-index-rows/judge/round-8/verdict.md``
  → `dcc7fedf` alone, the round-8 verdict commit in this window.
- Contract requirement: the rulebook's evidence bar, which asks for the command and its output and
  makes a quoted artifact re-runnable, and the `LOGIC` class rule that a citation asserting what the
  named lines do not say is a real finding because it routes a later reader.
- What breaks: the cell presents the output of
  `git -C /home/ivan/Work/infra/akrogon show f11844c72fe7fc723afa629685e40b991368fdd3:issues/.scripts/reconciler/judge-proofs.ts`
  as `227: export function cleanVerdictCurrent`, `229: if (head !== verdict.commit) return false;` and
  `230-231: readMergeBase(root, verdict.code, verdict.commit)`. At that pinned revision line 229 is
  `const head: string = readRevision(root, itemBranch(...));`, the head comparison is line 230 alone,
  and `readMergeBase` is line 231 alone. Two of the three quoted numbers are one short, and the
  `230-231` span additionally reads as a two-line statement where the source has two different
  statements. The conclusion the cell draws from them — that `cleanVerdictCurrent` returns at the
  head-identity gate before the ancestry comparison is reached — is correct, and I reproduced it by a
  separate route, so the defect is in the transcript and not in the reasoning. It matters because this
  cell is the only place in the item that pins that function's line numbers at a named revision, and it
  is the stated basis for the round-8 verdict's open gap 3.
- Trigger: run the cell's own `git show` command and number its output.
- Evidence: executed, not traced.
  ```
  $ git -C /home/ivan/Work/infra/akrogon show f11844c72fe7fc723afa629685e40b991368fdd3:issues/.scripts/reconciler/judge-proofs.ts \
      | sed -n '227,233p' | nl -ba -v227
    227  export function cleanVerdictCurrent(subject: JudgeSubject, verdict: JudgeVerdict): boolean {
    228    const root: string = repoPath(subject.context, subject.item.repo);
    229    const head: string = readRevision(root, itemBranch(subject.context, subject.item.slug));
    230    if (head !== verdict.commit) return false;
    231    const ancestry: string = readMergeBase(root, verdict.code, verdict.commit);
    232    if (ancestry !== verdict.code) return false;
    233    const range: string = readCommitRange(root, verdict.code, verdict.commit);
  $ grep -o '227: export function cleanVerdictCurrent.\{0,110\}' .akrogon/reference-index-rows/judge/round-8/verdict.md
  227: export function cleanVerdictCurrent`, `229: if (head !== verdict.commit) return false;`, `230-231: readMergeBase(root, ver
  $ for r in f11844c72fe7fc723afa629685e40b991368fdd3 1a10a09c71b53685cfea8023372ca9d1e8388f3a 92ffe70239f2466047ce530c411c2119d1d5cc4f; do
      git -C /home/ivan/Work/infra/akrogon show $r:issues/.scripts/reconciler/judge-proofs.ts | sed -n '230p'; done
    if (head !== verdict.commit) return false;
    if (head !== verdict.commit) return false;
    if (head !== verdict.commit) return false;
  ```
  The discriminating command is the last one: the head comparison sits on line 230 at the revision the
  cell pins, at the revision `C8` pinned, and at akrogon `HEAD` today, so no revision drift can produce
  the quoted `229`. Line 227 in the cell is right, which is what makes the other two read as a
  transcription slip rather than a different file.
- Fix and acceptance: renumber the cell to `230: if (head !== verdict.commit) return false;` and
  `231: readMergeBase(root, verdict.code, verdict.commit)`, changing no disposition, reason or
  conclusion. Red before and green after:
  ``grep -c '229: if (head !== verdict.commit)' .akrogon/reference-index-rows/judge/round-8/verdict.md``
  → `0`, and ``grep -c '230: if (head !== verdict.commit)' .akrogon/reference-index-rows/judge/round-8/verdict.md``
  → `1`. Not repaired by this seat: it is another seat's committed verdict prose, and the judge policy
  names a shifted citation nonblocking and forbids opening a round to perfect earlier review prose. It
  is filed so the wrong number is not carried forward and so the correct pair stands on the record.

### F-framework-judge-0-50 — INFO — CHECKED — the ruling's remedy has been applied in its preferred form, and both engine functions it names now execute exactly as it predicted

- Where: `.akrogon/reference-index-rows/rulings/reference-index-rows-procedure-9797ac14999732639b3603de44a565487aadc1a86451bcd8d75ee54a7a05a9f6-1.md`
  `## Answer` and `## Diagnosis` `F1` (file content hash
  `2656b5a5efb3b3a26206a466c81c33f14533cd333d04e5e1715fe5b09923a985`) at `493bfb13`, against
  `issues/.scripts/lifecycle/repository-discovery.ts:408-419` and `:430-441` at akrogon
  `92ffe70239f2466047ce530c411c2119d1d5cc4f`.
- What was checked: the ruling's two load-bearing predictions — that moving the helper checkout under
  the managed root leaves exactly one control-root candidate, and that the moved checkout does not
  become a lane because `listManagedWorktrees` additionally requires the `worktree-` branch prefix. The
  ruling is the artifact this round exists downstream of, so a wrong prediction here would route the
  item into another refusal. I ran the two functions rather than reading them, because they are pure
  reads over `git worktree list` and can be executed safely.
- Evidence: executed, not traced. The state moved during this round: my first reading at 14:50 local
  reproduced the ruling's two-candidate command verbatim, and by 14:53 the remedy had been applied.
  ```
  $ git -C /home/ivan/Work/infra/akrogon worktree list --porcelain \
      | awk '/^worktree /{p=$2} /^branch /{print p, $2}' \
      | grep -v "/home/ivan/Work/infra/akrogon/issues/worktrees/"          # first run, 14:50
  /home/ivan/Work/infra/akrogon                     refs/heads/main
  /home/ivan/Work/infra/akrogon-procedural-recovery refs/heads/helper/procedural-recovery
  $ ... the same command re-run after 14:53
  /home/ivan/Work/infra/akrogon                     refs/heads/main
  $ git -C /home/ivan/Work/infra/akrogon worktree list --porcelain | grep -A2 helper-procedural
  worktree /home/ivan/Work/infra/akrogon/issues/worktrees/helper-procedural-recovery
  HEAD a61945c6d4e21e262b129972556ad13ce710e234
  branch refs/heads/helper/procedural-recovery
  $ bun <probe importing resolveControlRoot and listManagedWorktrees from
      /home/ivan/Work/infra/akrogon/issues/.scripts/lifecycle/repository-discovery.ts>
  branch_prefix: worktree- worktree_root: issues/worktrees
  resolveControlRoot -> /home/ivan/Work/infra/akrogon
  managed lanes: board-readability, broadcast-machine-merges, chart-skill-upgrade,
                 lifecycle-lint-debt, spend-cost-recording, version-subcommand, zero-assertion-debt
  helper listed as lane: false
  $ git -C /home/ivan/Work/infra/akrogon rev-parse helper/procedural-recovery
  a61945c6d4e21e262b129972556ad13ce710e234
  $ git -C /home/ivan/Work/infra/akrogon rev-list --count main..helper/procedural-recovery
  9
  ```
  The discriminating artifact is the probe: `resolveControlRoot` returns a single path instead of
  throwing the `Expected exactly one lifecycle control root` error quoted verbatim in
  `failures/005-attempts-exhausted.yaml`, and `helper listed as lane: false` separates the ruling's
  claim from the outcome it was warning against. Reading the two functions could not have told these
  apart, because both branches of each are present in the source.
- Result: the premise holds. The branch head `a61945c6` and its nine commits not on `main` both survive
  the move, exactly as the ruling's `F5` said they would. Bounded to the two functions above, the
  worktree registration and that branch's commit count, measured in the akrogon checkout at
  `92ffe702`; it makes no claim that the merge has been attempted again or has succeeded — I did not
  run a merge, and whether one lands is a separate fact with a separate measurement.

### F-framework-judge-0-51 — INFO — CHECKED — every engine citation the ruling makes reproduces at akrogon `92ffe702`, including the `F2` creation-time artifact and the latent-risk paragraph

- Where: the same ruling file at `493bfb13`, sections `## Diagnosis` `F1`-`F5`,
  `## The required machinery path the plan omits`, `## What to expect on the retry` and
  `## Latent risk recorded, not routed`.
- What was checked: whether the ruling's unpinned engine citations still name what they say they name,
  and whether its two claims that could quietly fail — the `F2` creation time, which is measured on a
  mutable file the ruling's own remedy rewrites, and the latent-risk claim that the framework
  checkout's second non-managed worktree cannot affect this merge — hold under measurement rather than
  under reading.
- Evidence: executed, not traced.
  ```
  $ stat -c '%y mtime %w birth' /home/ivan/Work/infra/akrogon/.git/worktrees/akrogon-procedural-recovery/gitdir
  2026-09-06 14:53:10.816004766 +0200 mtime 2026-09-06 10:22:52.239560920 +0200 birth
  $ grep -hE '^at:' /home/ivan/Work/infra/akrogon/issues/open/reference-index-rows/attempts/01{7,8,9}-merge-reconciler.yaml
  at: '2026-09-06T12:35:00.800Z'   at: '2026-09-06T12:35:45.809Z'   at: '2026-09-06T12:36:30.801Z'
  $ sed -n '82p;408,419p;430,441p' issues/.scripts/lifecycle/repository-discovery.ts   # at 92ffe702
  408: export function resolveControlRoot(...)  ... 419: }
  430: export function listManagedWorktrees(...) ... 441: }
  $ sed -n '352p' issues/.scripts/merge-branch.ts
    const ownership = resolveIssueArtifactOwnership(leafRoot, worktreeName);
  $ sed -n '50p' issues/.scripts/lifecycle/lifecycle-repository.ts
    const controlRoot = resolveControlRoot(leafRoot, readConfig(leafRoot));
  $ sed -n '82p' issues/.scripts/reconciler/step-table.ts
  export const MERGE_SUMMARY_FILE = 'verification-summary.md';
  $ sed -n '150p;163,165p' issues/.scripts/reconciler/merge-run.ts
  function commitSummary(context: ReconcilerContext, item: ItemRef, pending: MergePending): string {
    return commitWrites(context, `verify(${item.slug}): verification summary`, () => [
      { relPath: leafRelPath(context, item.slug, MERGE_SUMMARY_FILE), content: body }]);
  $ sed -n '110,111p;412,419p;521,522p' issues/.scripts/reconciler/merge-run.ts
  110-111: cleanVerdictCurrent(...) ? ready : voided `the verdict is no longer the item branch tip`
  412-419: function routeToJudge(...) commitItemState(... phase: JUDGE_ENTRY_STEP)
  521-522: const gate = mergeReadyVerdict(context, item);
           if (gate.status === 'voided') return routeToJudge(input, gate.reason);
  $ sed -n '392,397p' issues/.scripts/reconciler/merge-run.ts
  function runFinalizeChain(context: ReconcilerContext, item: ItemRef, repoRoot: string) {
      runMergeFinalize({ repoRoot, leafRoot: context.root, ... })
  $ git -C /home/ivan/Work/infra/akrogon-repos/framework worktree list --porcelain \
      | awk '/^worktree /{p=$2} /^branch /{print p, $2}' | grep -v '/issues/worktrees/'
  /home/ivan/Work/infra/akrogon-repos/framework       refs/heads/main
  /home/ivan/Work/infra/framework-liveness-repair     refs/heads/helper/liveness-entry-repair
  $ sed -n '51,54p' issues/.scripts/merge-finalize.ts
  function rootsFromCwd(): ... { repoRoot: execRoot, leafRoot: resolveControlRoot(execRoot, readConfig(execRoot)) }
  $ grep -rn 'resolveManagedRoot' issues/.scripts/ | grep -v repository-discovery.ts ; echo exit=$?
  exit=1
  ```
  Two of these discriminate rather than confirm. First, the `F2` creation time: `%y` on that file is
  now `14:53:10`, rewritten by the very `git worktree move` the ruling prescribes, so an mtime reading
  would have made the line look wrong. `%w` returns `10:22:52.239560920`, the value the ruling quotes
  to the second, and the birth time survives the move. Second, the latent-risk paragraph: the framework
  checkout really does carry the same two-candidate shape, so the claim that it cannot affect this
  merge rests entirely on `merge-run.ts:396` passing `leafRoot: context.root` explicitly instead of
  resolving a control root from `repoRoot`, which the printed line shows it does.
- Result: the premises hold. Every line the ruling cites resolves at akrogon `92ffe702`, the `F2`
  ordering claim is independently corroborated by the three attempt records, whose identical signature
  names the second candidate at `12:35:00.800Z`, and the latent risk is real but inert on this path.
  Bounded to the citations listed above and to the akrogon revision named; the ruling's engine
  citations carry no revision of their own, so this result is a measurement at one revision and not a
  claim that they were pinned.

### F-framework-judge-0-52 — INFO — CHECKED — the round-8 verdict parses through the engine's own verdict reader as 8 rows with 0 accept, and its correction of this seat's `23`-versus-`31` tally is right

- Where: `.akrogon/reference-index-rows/judge/round-8/verdict.md:3-10` and `## Verdict` at `493bfb13`,
  against `issues/.scripts/reconciler/judge-proofs.ts:178-221` and
  `issues/.scripts/reconciler/markdown.ts:21-45` at akrogon `92ffe702`.
- What was checked: whether the round-8 verdict is a verdict the merge gate can actually read, and
  whether the arithmetic correction it made to this seat's `F-framework-judge-0-48` is itself correct.
  The first is not cosmetic: `readVerdict` rejects a table whose rows do not split into exactly four
  cells, and this verdict's Evidence cells carry escaped pipes and pipe-bearing code spans, so a parser
  that mishandled either would make the item unmergeable through `readLatestVerdict` returning
  `invalid`.
- Evidence: executed, not traced. The probe imports `markdownCells`, `markdownTableHeader`,
  `markdownField`, `markdownSha`, `sectionBody` and `hasPlaceholder` from the engine's own
  `markdown.ts` and applies `parseVerdictTable`'s rules to the committed file.
  ```
  $ bun <probe> .akrogon/reference-index-rows/judge/round-8/verdict.md 8
  hasPlaceholder(whole file): false
  code_sha: 0b2d76f2d0bc958aa98f36717b2cda086df9d6ed
  includes "round: 8\n": true
  header ok: true
  rows: 8
  ids: F-framework-judge-0-44, F-framework-judge-0-45, F-framework-judge-0-46,
       F-framework-judge-0-47, F-framework-judge-0-48, F-framework-judge-1-21,
       F-framework-judge-1-22, F-framework-judge-1-23
  accept: 0 reject: 0 confirmed: 8
  dup ids: false
  exit=0
  $ git merge-base --is-ancestor 0b2d76f2d0bc958aa98f36717b2cda086df9d6ed HEAD ; echo exit=$?
  exit=0
  $ for r in 1 2 4 5 6; do printf 'round-%s: ' $r; grep -cE '^- \[x\] ' judge/round-$r/repair.md; done
  round-1: 8   round-2: 10   round-4: 4   round-5: 4   round-6: 5
  $ for r in 1 2 4 5 6; do grep -oE '^- \[x\] [^ ]+ [0-9a-f]{40}' judge/round-$r/repair.md; done | wc -l
  31
  $ ... | awk '{print $4}' | sort -u | while read s; do git merge-base --is-ancestor $s HEAD || echo BAD $s; done
  (no BAD lines)
  $ for c in $(git rev-list 0b2d76f2..493bfb13); do git --no-pager show --pretty=format: --name-only $c; done \
      | grep -vE '^$|^\.akrogon/reference-index-rows/|^docs/|^README\.md$|^issues/open/reference-index-rows/'
  (no output)
  ```
  The discriminating command is the probe: it would print `INVALID ROW cells=` and exit 1 on any row
  whose escaped pipes or code spans split wrong, which is the failure mode a visual read cannot see.
  The last command is the second discriminator — `verdictAllowlist` at `judge-proofs.ts:223-224` is
  `docs/`, `README.md`, `.akrogon/<slug>/`, `issues/open/<slug>/`, and every commit added since the
  round-8 `code_sha` stays inside it, so nothing in this window can fail the allowlist walk at
  `cleanVerdictCurrent`'s tail.
- Result: both premises hold. The verdict's own header count, `findings: 8 — 0 accept, 0 reject,
  8 confirmed`, reproduces through the engine's parser rather than by eye, and its correction stands:
  the fix rows number 31, not the 23 this seat wrote in `C8`, and the `8 + 10 + 4 + 4 + 5` breakdown in
  that block was the accurate half. Bounded to the parse, the `code_sha` ancestry, the fix-row count
  and ancestry, and the allowlist walk over `0b2d76f2..493bfb13`; it makes no claim that any merge gate
  was invoked, and none that the round-8 verdict is still the branch tip — it is not, and the ruling
  says so.

### F-framework-judge-0-53 — INFO — CHECKED — the window moves no code, the item's four contract commands are still green and still discriminating, and the identity sweep gains no new unreachable value

- Where: the delta `fb63549e..493bfb138df32f7dc39053cd563cf0a6f86cc464`,
  `.akrogon/reference-index-rows/chunk-01.md` `## Verification`, and
  `.claude/docs/reference-index.md:23-24,91-92,654-656` at `493bfb13`.
- What was checked: the `Collateral` question for this round, and whether the two new proof artifacts
  introduced any identity field that is not branch-reachable — the defect class that `C8`'s
  `F-framework-judge-0-44` measured and the round-8 verdict carried forward as open gap 3.
- Evidence: executed, not traced.
  ```
  $ git --no-pager diff --name-only fb63549e 493bfb13 -- . ':!.akrogon/'
  (no output)
  V1 row proof   @493bfb13 exit=0  (counts 1 1 1)
                 @git show 587b98de:.claude/docs/reference-index.md exit=1
                 @git show 97f9481e:.claude/docs/reference-index.md exit=1
  V2 drift audit exit=0  {"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef",
                          "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
  V3 anchored Purpose greps @493bfb13 exit=0
  V4 pathset     exit=0   (.claude/docs/reference-index.md alone)
  $ sed -n '23,24p' .claude/docs/reference-index.md
  | Path | Purpose | Related Docs |
  |---|---|---|
  $ grep -n 'test-satellite-token-' .claude/docs/reference-index.md | cut -d: -f1 | tr '\n' ' '
  654 655 656
  $ <identity-field ancestry sweep over every committed judge artifact, C8's command>
  BAD judge/round-4/verdict.md f49a7926…   BAD judge/round-4/verdict.md e5401989…
  BAD judge/round-5/verdict.md 6f878f10…   BAD judge/round-5/verdict.md e5401989…
  BAD judge/round-6/verdict.md 19099d98…   BAD judge/round-7/verdict.md dfcef1bcc…
  BAD qa/chunk-01.md e28f919c…            # a blob, not a commit
  identity fields=46                      # 44 in C8, plus the round-8 verdict's two
  $ grep -nE '^(code_sha|merge base with)' judge/round-8/verdict.md
  4:code_sha: 0b2d76f2d0bc958aa98f36717b2cda086df9d6ed
  7:merge base with `main`: `97f9481eb31834b637a1dcd6d323b5b5d20361ef`
  $ git merge-base main HEAD
  97f9481eb31834b637a1dcd6d323b5b5d20361ef
  $ bun .claude/hooks/tests/test-extension-selection-flow.ts → Results: 6 passed, 0 failed
  $ bun .claude/hooks/tests/test-merge-docs-scripts.ts       → Results: 30 passed, 0 failed
  $ git status --porcelain
   M .akrogon/reference-index-rows/judge/reports/judge-1.md
  ```
  The discriminating pair is V1 red against both unfixed base indexes while green at `493bfb13`; the
  drift audit is carried as the no-regression check the chunk says it is and proves nothing on its own.
  The sweep count is the second discriminator: `46` against `C8`'s `44` is exactly the two fields the
  round-8 verdict added, and both are branch-reachable, so the six-value gap did not grow.
- Result: the collateral answer for this round is `no`. All five contracted edits are in place, the
  three test rows still sit together at `654-656`, and the six stale identity values are the same six
  `C8` named — no new one entered with either artifact in this window. Bounded to the diff range, the
  four contract commands, the five index rows, the two index-reading hook tests and the sweep above; it
  makes no claim about the two inherited red surfaces named on the verification line below, and none
  about the peer report the porcelain line shows as modified, which I did not open.

Verification: derived the window before reading any stated contract — `git --no-pager diff --stat fb63549e 493bfb13` is four files, all under `.akrogon/reference-index-rows/`, and the same range under `':!.akrogon/'` is empty — then read `git show` on `dcc7fedf` and `493bfb13`, and only afterwards `brief.md`, `design.md`, `chunk-01.md`, `verification.md` and my own `C1`-`C8`. `judge/reports/judge-1.md` is in this window's changed-file list and I did not open it, at any revision or in the working tree, where `git status --porcelain` shows it modified by a peer seat. Executed rather than traced wherever the path could be run: the round-8 verdict parsed through a probe importing `markdownCells`, `markdownTableHeader`, `markdownField`, `markdownSha`, `sectionBody` and `hasPlaceholder` from akrogon's own `issues/.scripts/reconciler/markdown.ts` and applying `parseVerdictTable`'s rules (8 rows, 0 accept, 0 reject, 8 confirmed, no duplicate id, no placeholder, `code_sha` 40 hex and branch-reachable); a second probe importing `resolveControlRoot` and `listManagedWorktrees` from `issues/.scripts/lifecycle/repository-discovery.ts` (single control root returned instead of the recorded throw, helper checkout not listed as a lane); `sed -n '227,233p' | nl -ba -v227` over `judge-proofs.ts` at all three of `f11844c7`, `1a10a09c` and `92ffe702`, each putting the head comparison on line 230; `stat -c '%y %w'` on the helper worktree's `gitdir` (mtime `14:53:10`, birth `10:22:52.239560920`) against the three attempt records' `at:` values; the allowlist walk over `0b2d76f2..493bfb13` against `verdictAllowlist` (no path outside); the identity-field ancestry sweep over every committed judge artifact (`identity fields=46`, the same six unreachable commit values as `C8` plus the one blob false positive resolved by `git rev-parse HEAD:…/chunk-01.md` → `e28f919c…`); all 31 repair `- [x]` fix-row commits for ancestry (0 bad, against `C8`'s stated `23`); all four `## Verification` commands at `493bfb13` (V1 0, V2 0, V3 0, V4 0) with V1 red against both `git show 587b98de:.claude/docs/reference-index.md` and `git show 97f9481e:…`; the five contracted index rows at `.claude/docs/reference-index.md:91,92,654,655,656` and the table shape at `:23,24`; the `chunk-01.md` whole-file and `## Completion` hashes (`637d00f9…` and `1f51104b…`, both identical to `C5`-`C8`); and both index-reading hook tests (`6 passed`, `30 passed`). Static reading only where execution would write to the repository: I did not run `cd issues/.scripts && bun run quality`, because it rewrites tracked artifacts under `issues/run/quality/` and restoring them is a repository write that voids a hunter's review, so nothing here claims a fresh gate run. Engine source read by `git show <rev>:<path>` or in the akrogon checkout at `92ffe70239f2466047ce530c411c2119d1d5cc4f`, named because that repository moved between rounds — `judge-proofs.ts`, `markdown.ts`, `merge-run.ts`, `merge-branch.ts`, `merge-finalize.ts`, `step-table.ts`, `lifecycle-repository.ts` and `repository-discovery.ts`. Attribution established by `git log -S` for the one defect filed, introduced by this window rather than inherited: `F-framework-judge-0-49` by `dcc7fedf`. One claim I set out to file and then killed by measurement rather than by argument: the ruling's `F2` creation time looked unreproducible under `stat -c '%y'`, which now reads `14:53:10` because the ruling's own prescribed `git worktree move` rewrote the file, and `stat -c '%w'` returns the quoted `10:22:52.239560920` exactly, so the line is sound and no finding was filed. Checkpoint audit window for this seat: start `fb63549ee382447f69b7c1fbb1e2bbb4773dd9e1`, the terminal revision this seat reported in `C8` and still an ancestor, end `493bfb138df32f7dc39053cd563cf0a6f86cc464`, a named revision and not `HEAD`; `git --no-pager diff fb63549e 493bfb13 -- .akrogon/reference-index-rows/chunk-01.md` is empty, and its carried claims were re-measured rather than re-read, none changed. Terminal checkpoint revision read: `493bfb138df32f7dc39053cd563cf0a6f86cc464`. Two inherited items stay open, both unchanged by a window that touched no code and neither filed as a finding: the `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`, and the missing `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate` `architecture` step recorded at `verification.md:16-28`. One unproven concern for a later round as a premise to measure: the merge row's attempt budget is spent — `issues/open/reference-index-rows/attempts/017,018,019-merge-reconciler.yaml` are three `-merge-reconciler.yaml` records and `liveness-self-test.ts:155-156` asserts the cap is `3`, so `failAttempt` computes attempt `4` and parks on the first failure rather than retrying, which is narrower than the ruling's "one merge attempt sequence under the row's own attempt cap"; I did not measure whether the resume record at `resumes/005-resume.yaml` clears or renumbers those records, so I make no claim about it. No repository file was written by this seat other than this report.

spend: total=9110939 tokens (input=164, cache-write=280907, cache-read=8741237, output=88631), harness=Claude Code, field=`message.usage` summed over the 82 usage-bearing assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/96949017-052a-4554-9436-9e504feec8f6.jsonl`. The harness records no cost field for this session — `grep -c '"costUSD"' <transcript>` → `0` — so no USD figure exists to report. Model `claude-opus-5[1m]`, session `96949017-052a-4554-9436-9e504feec8f6`, role=judge-hunt, seat=framework-judge-0, round 9, attempt 1.
