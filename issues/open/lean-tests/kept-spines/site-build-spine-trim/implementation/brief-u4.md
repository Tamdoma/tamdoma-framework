# Sub-brief U4 — CSP spine trim

Worktree: /home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u4. Creation commit: a68771f027cb807fdd90e9891556d4f9f59483f2.

## 1. Goal

Trim the csp spine to important outcomes and trim its fixture folder. Decision IDs from the leaf plan: D1 (important-outcome definition/drop classes), D2 (ledger), D4 (planted reds), D5/D6 (fixture trim/transcript contract), D10 (csp keep list). You own exactly:

- `.claude/hooks/tests/csp-spine.test.ts`
- `.claude/hooks/tests/fixtures/csp-spine/`

Note: `csp-spine.test.ts` also reads materialized inputs copied from `fixtures/composition-spine/` — U2 owns that folder in parallel this wave; you never edit it, and your deletion run covers only csp-spine's own folder. If your spine reads composition-spine files directly at runtime, list them in your report so A sequences the deletion proofs — do not copy or edit them.

## 2. Numbered acceptance criteria

1. `csp-spine.test.ts` trimmed per the binding keep list in section 4; after-run green via junit; normalized testcase diff vs `implementation/baseline/csp-spine.xml` (20 cases) matches the ledger exactly.
2. `fixtures/csp-spine/` holds only files a reader or capture names, proven by deletion run: every reader test in section 6 green after deletions; `recordings/stage-1/transcript-child.jsonl` (543KB) stripped per consumer contract, ≥70% byte reduction target.
3. T4 frozen paths byte-unchanged: capture scripts under `fixtures/csp-spine/scripts/` and their input files (`inputs/**`, `site/**` content the capture consumes) — you must determine which files the capture scripts read (read them), never modify those, and sha256-verify the capture-script files themselves against git HEAD at the end (they must be untouched).
4. Planted red recorded: corrupt `inputs/forms.yaml` in place (one byte), run the compile stage red, capture output, `git checkout` restore. Plus the compile-tamper proof already inherent: if the spine has existing negative cases they count as planted-defect proofs by construction — name them in the ledger. Record through `akrogon run-check --name u4-red-<label>`.
5. No file added outside owned paths. No validator added — csp inputs have no existing validator (gap confirmed by inventory); you report the input list in the ledger, nothing more.
6. `test:typecheck` relevance: nothing in csp-spine fixture is typecheck-included, but verify `bun run test:typecheck` stays green if you delete any `.ts`/`.cjs` under the fixture — actually `tsconfig.hooks.json` does not cover csp-spine, so deletions of fixture files cannot break it; still run it once at the end as cheap insurance.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/csp-spine.test.ts` (846 lines, whole file)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/inventory.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/baseline/csp-spine.xml`
- The capture scripts `fixtures/csp-spine/scripts/capture.ts` and `live-worker-proof.ts` — to learn what they read (frozen inputs) without running them.

## 4. Change list and needed interfaces

**Test trim (20 → ~13)**, binding keep list:

- KEEP: stage-1 collapsed recording case (merge the dispatch+skill+tier+cost pin cases into one); stage-2/3 compile on/off — keep both as separate cases (different inputs, both verdicts important); stage-4 build bytes+identity case — merge the staleness-sha case into it as a second arm (ledgered MERGE); freshness green case + CSP_STALE red case; stage-5 prep byte-equal on/off; stage-6 worker response CSP; stage-7 built pass + frame-src negative; stage-8 served pass + frame-src negative.
- DROP: both `scratch lifetime` cases (R-SCRATCH — scratch-dir bookkeeping); the `red case` recording-hygiene case (R-RED-CASE); merge the two stage-table shape cases into one (R-DUP — stage table is bookkeeping).
- DROP classes for the ledger: R-DUP (same outcome proven by a kept case), R-FORM (exact text/wording pin), R-DETAIL (internal step detail), R-REC (recording hygiene), R-MERGE (assertions collapsed into one case), R-STANDIN, R-SCRATCH.
- KEEP definition: objective pipeline result — gate verdict, finding code, required field, byte/value equality, refuse behavior.

**Fixture trim**: static scan → strip the stage-1 transcript keeping exactly the fields consumers read. Consumer contract: envelope `type`, `agentId`, `sessionId`, `effort`, `message.model` per entry; `message.content` tool_use/tool_result blocks only where a test inspects them — grep csp-spine.test.ts for transcript reads first (the deploy-scan reads `Bash` tool_use inputs in stage-1's transcript). Then deletion run over candidates, restoring on red.

**Interfaces**: `akrogon run-check --name <label> -- <cmd>` for evidence; ledger written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u4.md`.

## 5. Do-not, reasons and exceptions

- Do not write new test files or permanent tests — standing design forbids. Exception: none.
- Do not edit outside your two owned paths — readers are executed, never modified. Exception: none; a red reader means restore the deleted fixture file.
- Do not modify capture scripts or the inputs they consume — byte-frozen. Exception: none.
- Do not weaken assertions to reach green — unexplained red is a mismatch return. Exception: revised brief from A.
- Do not run capture scripts — paid live calls. Exception: none.
- Never `git stash` — shared across worktrees; commit WIP instead and squash with `git reset --soft <creation commit>` before returning.
- Unattended commands only: no human waits, no poll loops, slow commands run once in the foreground with the timeout set above expected time. Harness denials are re-expressed inside the same grant, never around secret/.env/grant rules; no permitted formulation means a mismatch with the denial verbatim. Reason: no human answers a seat's command.
- Mismatch instead of scope change; exception is a revised brief from A.
- Planted-red mutations are temporary in-place edits restored with `git checkout` right after capture — never committed.

Restated: frozen inputs, other people's files and assertion strength are untouchable; the only escape is a mismatch return to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read inventory.md, baseline XML, the test file, the capture scripts.
2. List what capture.ts/live-worker-proof.ts read (frozen input list) and what the test file reads from transcripts.
3. Trim the test file per the keep list. Run green + junit; diff normalized testcase names vs baseline; diff must equal ledger (criteria 1).
4. Planted reds per criterion 4; capture logs; restore; verify clean (criterion 4).
5. Transcript strip; deletion run over candidates; readers green: `csp-spine.test.ts`, `.claude/hooks/tests/prereq-fails.test.ts`, `.claude/hooks/tests/recording-driver-cleanup.test.ts` — each `bun test --isolate ./<path>` through run-check. If `harness/prereq.ts` reads csp-spine files (check), prereq-fails covers it (criterion 2).
6. Capture-input integrity: `git status` must show no modification to any frozen input; sha256 capture scripts vs HEAD (criterion 3).
7. `bun run test:typecheck` once, green (criterion 6).
8. Write ledger-u4.md: KEEP/DROP/MERGE lines, deletions/restorations with reasons, transcript strip byte counts, red-proof log paths, validator-gap input list.
9. `git reset --soft` + single commit ending with `Test-Change: .claude/hooks/tests/csp-spine.test.ts leaf plan D1/D10 trim` in the final trailer block. Fill report lines.

Advisory size: about 2 files plus deletions, under 70 turns.

## 7. Commands

- `bun test --isolate --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests/csp-spine.test.ts`
- `bun test --isolate ./.claude/hooks/tests/prereq-fails.test.ts`, `bun test --isolate ./.claude/hooks/tests/recording-driver-cleanup.test.ts`
- All evidence through `akrogon run-check`; never `akrogon verify`.

## 8. Done-when, evidence and report

Done when all criteria hold with run-check citations, ledger written, one commit carries everything.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
