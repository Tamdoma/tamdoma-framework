# Brief 3 — prose-asserts unit C: hooks tests

## 1. Goal

Delete wording-only (P-class) asserts on committed markdown in 14 hooks test files, keeping every F/L/H assert. Executes plan decisions D1, D2, D3, D12. Leaf: prose-asserts. Your worktree: `/home/ivan/.akrogon/worktrees/framework/prose-asserts-u3`.

## 2. Acceptance criteria

- AC1: Each P site in `implementation/prose-inventory-hooks-tests.md` A1/A2 for your 14 files is deleted: `analytics-config-contracts`, `landing-writer-context`, `website-writer-context`, `extension-selection-flow`, `strategy-output-relocation`, `research-voc-context`, `research-route`, `page-assembly-fidelity-carrier`, `orchestrator-wrapper`, `client-voice-spine`, `retirement-signals`, `context7-connector` (all `.test.ts` under `.claude/hooks/tests/`).
- AC2: `workflow-forbidden-phrases.test.ts` and `media-manifest-relocation.test.ts` are deleted entirely — each holds a single P-class corpus-scan test with nothing left after deletion. If you find either file actually retains a non-P test, keep the file, delete only the P test, and report the correction.
- AC3: Absence-of-phrase asserts on committed docs are P and deleted (D3): forbidden-word scans, stale-fragment scans, 'must not contain HALT'. Kept-token absence asserts (`RETIRED_LITERALS` style, tokens code would misread) stay — none are in your files except verifying you keep any you find.
- AC4: A deleted sentence embedding a kept token re-asserts only that token (D2). Example shape: `research-voc-context` keeps '## Library: libraries/local-facts.md' (L) and drops the INFERRED_RULE sentence (P).
- AC5: DC1 experiment per committed md your deleted asserts read: reword one prose sentence (no frontmatter, no parsed heading/table, no literal token), run the file's test command green, `git restore`. Per plan N3, corpus scans sample one md per walked subtree: `.claude/workflow/` for forbidden-phrases, `.claude/` root + one subdir for media-manifest-relocation. Named files include: `_shared/libraries/r0-intel-method/voc-mining.md`, `write-draft-landing-copy/SKILL.md` + its subroutine md, `write-batch/SKILL.md` + `libraries/usability-readability.md` + `r1-r7-execution-method.md`, `admin-select-extensions/SKILL.md`, `workflow/orchestrator/startup.md`, `state-and-modes.md`, `templates/workspace-state-template.md`, `business-data-discovery.md`, `arch-research-*` route md (per inventory), the blueprint + SKILL.md files the carrier/route tests read, `orchestrator/halt.md`, `_shared/subroutines/connectors/context7.md`, and one sampled md each under `workflow/` and `.claude/` for the two deleted corpus files. Never committed.
- AC6: Report lists per file each kept committed-md assert with consuming code (from inventory, corrected where wrong with evidence), plus any file where the inventory's PURE-P/MIXED label was wrong.

## 3. Read-first

- `implementation/prose-inventory-hooks-tests.md` sections A1, A2, E (leaf folder, absolute path below).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Each test file's assert section; files are small-to-medium (42-2105 lines; `client-voice-spine` is the big one — only its FORBIDDEN_WRITER_TEXT block is P).

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/` — the 12 edited `.test.ts` files above, plus deletions of `workflow-forbidden-phrases.test.ts` and `media-manifest-relocation.test.ts`. `scan-skill-shape.test.ts` belongs to unit B — do not touch it. No other `.claude/hooks/tests/` file changes.

## 5. Do-not

- Do not touch `scan-skill-shape.test.ts` or anything outside `.claude/hooks/tests/`. Reason: unit B owns the scanner pair. Exception: none — mismatch return.
- Do not write/edit tests for proof, add cases, or fix red expectations; only the planned deletions (and AC2's file deletions) are test edits. Exception: none.
- Do not weaken F/L/H asserts, including `## Library:`/`## Subroutine:` heading asserts — those are emitted-heading contracts, not prose (L). Exception: none.
- Do not commit md rewords or leaf artifacts. Exception: none.
- Do not delete a `test(...)` block that retains kept asserts; delete P expects inside it. Exception: a block left with zero asserts is deleted whole — record it.

Reasons restated: B owns the scanner pair; tests locked except planned deletions; keep-set is the coverage; probes never commit; empty blocks die with their asserts.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Per file: verify inventory P sites against live code, delete them per D1/D2/D3, keep F/L/H, delete whole blocks left empty.
3. Delete `workflow-forbidden-phrases.test.ts` and `media-manifest-relocation.test.ts` (AC2).
4. Run section-7 commands green (file-level, `--isolate`).
5. DC1 experiments per AC5; `git restore` each md.
6. Clean status; one commit of owned paths, `test(prose-asserts): delete wording-only asserts in hooks tests` with one `Test-Change: <exact path> prose-asserts brief: wording-only assertion deletion` trailer per changed file — including the two deleted files (`Test-Change: .claude/hooks/tests/workflow-forbidden-phrases.test.ts prose-asserts brief: file deleted, held only a wording-scan test` style).

Advisory: ~14 files, under 60 turns.

## 7. Commands

Run per edited file (add `--isolate` once per invocation; group files in one command where convenient):

- `bun test --isolate ./.claude/hooks/tests/<file>.test.ts` for each edited file, or grouped: `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts ./.claude/hooks/tests/...`
- DC1 probes use the same per-file command that reads the md.

## 8. Done-when, evidence, report

All ACs met; commands green with pasted output; DC1 evidence per md file (or N3 sample); kept-assert list per file. Commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
