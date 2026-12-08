# Sub-brief U3 — Schema spine trim

Worktree: /home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u3. Creation commit: 2b138838597f56d5968d624f2b8914faf46267af.

## 1. Goal

Trim the schema spine to important outcomes and trim its fixture folder. Decision IDs from the leaf plan: D1 (important-outcome definition/drop classes), D2 (ledger), D4 (planted reds), D5/D6 (fixture trim/transcript contract), D8 (validator hoist), plan §4.2 (schema keep list). You own exactly:

- `.claude/hooks/tests/schema-spine.test.ts`
- `.claude/hooks/tests/fixtures/schema-spine/`

## 2. Numbered acceptance criteria

1. `schema-spine.test.ts` trimmed per the binding keep list in section 4; after-run green via junit; normalized testcase diff vs `implementation/baseline/schema-spine.xml` (38 cases) matches the ledger exactly.
2. `fixtures/schema-spine/` holds only files a reader or capture names, proven by deletion run: every reader in section 6's list green after deletions. Transcripts stripped per consumer contract, ≥70% byte-reduction target per transcript (4 transcripts, currently 3.1MB of the 3.5MB folder).
3. T4 frozen paths byte-unchanged: capture scripts (`fixtures/schema-spine/scripts/capture.ts` and any other scripts the record chain uses) plus the inputs they consume — determine what capture.ts reads before touching anything under the folder; capture scripts themselves must sha256-match git HEAD at the end. IMPORTANT: `tsconfig.hooks.json` include-lines cover `schema-spine/fixture-site/**` and `schema-spine/recordings/**` — any `.ts` deletions there must keep `bun run hooks:typecheck` green; run it at the end.
4. Validator hoist (D8): the spine already runs `test-audit-technical-seo/scripts/check-seo-plan.ts` over committed inputs mid-file; hoist that invocation to start position (beforeAll/first test) so it runs once before the first stage case. Tamper-red proof: corrupt one byte in a committed `schema-recommendations.md` input in place, run the spine start red, capture, `git checkout` restore.
5. Planted red recorded: delete `recordings/worker/output/site/src/pages/index.astro` in place (then restore) → stage-7 output-files red. Capture through `akrogon run-check --name u3-red-<label>`. Existing negative cases (rewriteJsonLd negatives, stage-11/12 negatives) count as planted-defect proofs by construction — name them in the ledger.
6. No file added outside owned paths.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/schema-spine.test.ts` (whole file)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/inventory.md` — reader lists, consumer contract
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/baseline/schema-spine.xml`
- `fixtures/schema-spine/scripts/capture.ts` — frozen-input determination
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u2.md` — pattern to copy for ledger format (a completed sibling ledger)

## 4. Change list and needed interfaces

**Test trim (38 → plan estimate ~24; the ledger rules, not the count)**, binding keep list:

- KEEP: producer recording cases collapsed — one per producer recording (merge each recording's per-stage pairs into one case each, including the planning-check replay); stage-4 parse cases (3 scopes + local-routes); stage-5 injector; stage-6 create shape; stage-7 collapsed recording + facts-import + worker-never-reads-facts + member-bindings; stages 8-9 build+records with the noindex assertion folded into the build case as one arm (ledgered MERGE); gate pass; graph-equality; mutation-propagation; opening-hours fidelity; stage-11 generated-404 + planned-route-missing; stage-10: keep the real-gate-failure end-to-end case, DROP the staged-emit-only duplicate (R-DUP — same verdict, weaker proof); negative matrix: all six (distinct finding codes); office-coordinates: both.
- DROP classes: R-DUP (same outcome proven by a kept case), R-FORM (exact text/wording pin), R-DETAIL (internal step detail), R-REC (recording hygiene), R-MERGE (collapsed into one case), R-STANDIN, R-SCRATCH.
- KEEP definition: objective pipeline result — gate verdict, finding/classification code, required field or shape of produced artifact, byte/value equality, refuse behavior.

**Fixture trim** (148 files, 3.5MB; transcripts 3.1MB):

1. Transcript strip: rewrite the 4 `transcript*.jsonl` keeping exactly envelope `type`, `agentId`, `sessionId`, `effort`, `message.model` per entry plus `message.content` tool blocks ONLY where a test reads them — grep schema-spine.test.ts for transcript usages first (the schema scans read tool_use `file_path`/`command` in places; `api-request-blob` rows are named mirrors in this spine and are droppable unless a scan reads them).
2. Static scan + deletion run: candidates with no reader get deleted; every reader in section 6 runs green; restore on red, ledger as read. Careful: `fixture-site/**` is typecheck-included and read by astro builds in several tests; the deletion run is the arbiter, file by file.
3. Duplicates: schema-spine has fewer; check anyway.

**Interfaces**: `akrogon run-check --name <label> -- <cmd>` for all evidence; ledger to `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u3.md`; junit XMLs copied into that same leaf implementation folder (not $TMPDIR) so they survive.

## 5. Do-not, reasons and exceptions

- Do not write new test files or permanent tests — standing design forbids; the only additions allowed are the validator-hoist invocation inside the existing file. Exception: none.
- Do not edit outside your two owned paths — readers are executed, never modified. Exception: none; a red reader means restore the deleted fixture.
- Do not modify or re-record capture scripts or their consumed inputs — byte-frozen. Exception: none.
- Do not run capture scripts — paid live calls. Exception: none.
- Do not weaken assertions to reach green. Exception: none — unexplained red is a mismatch return.
- Never `git stash` — shared across worktrees; commit WIP and squash with `git reset --soft <creation commit>` before returning.
- Unattended commands only: no human waits, no poll/sleep loops, slow commands once in the foreground with timeout above expected run time. Harness denials re-expressed inside the same grant only; no permitted formulation is a mismatch with the denial verbatim. Reason: no human answers a seat's command.
- Mismatch instead of scope/interface change; exception is a revised brief from A.
- Planted-red mutations are temporary in-place edits restored with `git checkout` immediately after capture — never committed.
- No `pkill -f`/`killall`/pattern kills — they hit other processes; use `akrogon stop-run <run-id>` if needed.

Restated: frozen inputs, other people's files and assertion strength are untouchable; the only escape is a mismatch return to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read inventory.md, ledger-u2.md, baseline XML, the test file, capture.ts.
2. Determine frozen inputs from capture.ts; grep test file for transcript/fixture reads; write the exact keep-map.
3. Trim the test file; validator hoist per criterion 4. Run green + junit; normalized diff vs baseline must equal ledger (criterion 1). Copy the after XML into the leaf implementation folder.
4. Planted reds per criteria 4-5; capture; restore; verify clean.
5. Transcript strips; deletion run over candidates; readers green, each `bun test --isolate ./<path>` through run-check: `schema-spine.test.ts`, `.claude/hooks/tests/batch-lane-fixtures.test.ts`, `batch-library-map.test.ts`, `handoff-resolver.test.ts`, `ia-spine.test.ts`, `keyword-intent.test.ts`, `recording-driver-cleanup.test.ts`, `validate-handoff-schema.test.ts` (wait-bucket — run it directly, it must pass), `.claude/skills/dev-build-astro/test/section-reader.test.ts`, `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts`, `.claude/skills/test-verify/test/meta-content-coverage.test.ts` (criteria 2).
6. `bun run hooks:typecheck` green (criterion 3).
7. Capture-input integrity check: `git status` shows no frozen-input modification; capture scripts sha256-match HEAD.
8. Write ledger-u3.md: KEEP/DROP/MERGE lines, deletions/restorations with reasons, transcript byte counts before/after, red-proof log paths, validator-hoist evidence.
9. `git reset --soft` + single commit ending with `Test-Change: .claude/hooks/tests/schema-spine.test.ts leaf plan D1/§4.2 trim` trailer. Fill report lines.

Advisory size: about 2 files plus deletions, under 100 turns.

## 7. Commands

- `bun test --isolate --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests/schema-spine.test.ts`
- Reader tests: `bun test --isolate ./<path>` per file
- All evidence through `akrogon run-check`; never `akrogon verify`.

## 8. Done-when, evidence and report

Done when all criteria hold with run-check citations, ledger written, one commit carries everything.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
