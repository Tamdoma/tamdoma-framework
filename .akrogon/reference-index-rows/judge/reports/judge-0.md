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
