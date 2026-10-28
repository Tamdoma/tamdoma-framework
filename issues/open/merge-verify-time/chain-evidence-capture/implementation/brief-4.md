# Sub-brief 4 (leaf chain-evidence-capture, unit U4, wave W3)

## 1. Goal

Run the real capture in your worktree and commit the recorded evidence set (plan D4, D8; done-criterion 1's "the set this leaf captured is committed"). The script `.claude/workflow/scripts/capture-chain-evidence.ts` is already landed on your HEAD along with the collectors, the evidence-key module and the runner exports.

## 2. Numbered acceptance criteria

1. `bun run chain-evidence:capture` completes exit 0 in your worktree — this is the live run: real lighthouse CLI and real blepsis/Chrome on this host, two audited chain passes. Expected wall time 20–40 min; set the bash timeout accordingly (3600 s). Run it through `akrogon run-check --name 'u4-capture' -- bun run chain-evidence:capture` so output is kept.
2. The set exists at `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/`: `v1/{site-1,site-2}/{lighthouse,contrast,exiftool}.json`, `v2/{site-1,site-2}/...` (site-1 v2 byte-identical to v1), `manifest.json` with `capture_command`, `captured_at`, `versions.{renderer,lighthouse,blepsis,chrome}`, `states.{v1,v2}.sites.<siteId>.{inputs,evidence_key[,reused_from]}`.
3. Commit ONLY `audit-evidence/` (the whole dir) in one commit (`feat(...)`), return the commit id.
4. After committing, run `akrogon run-check --name 'u4-manifest' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — the full file must pass (manifest field/shape asserts, key recompute, mutation cases).

## 3. Read-first list

- `.claude/workflow/scripts/capture-chain-evidence.ts` — the script (read its header + main()).
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — the asserts the committed set must satisfy (esp. the `capture manifest` describe).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read it.

## 4. Change list and needed interfaces

- Owns: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/` (new directory, all generated files) — commit nothing else.
- If the capture writes stray files elsewhere (temp dirs are outside the repo — verify `git status` before commit; commit only the evidence dir).

## 5. Do-not, reasons and exceptions

- Do not edit the capture script, tests, or any product file — a script bug is a mismatch back to A with the failing output.
- Do not hand-write or patch evidence/manifest files — the criterion requires captured output, not authored output. If the manifest fails a test assert, that is a mismatch, not a hand-fix.
- Do not run `akrogon verify` or other suites — only the named commands.
- Return a mismatch with evidence instead of scope changes; exception: a revised brief from A.

Restated: run the command, commit only its output dir, run the manifest test; failures are mismatches, not fixes.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. `akrogon run-check --name 'u4-capture' -- bun run chain-evidence:capture` (timeout 3600 s).
3. Inspect `git status`; commit only `audit-evidence/`.
4. `akrogon run-check --name 'u4-manifest' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — green.
5. Return commit id + report.

Advisory: ~1 generated dir, under 10 turns (most of the time is the capture run).

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name 'u4-capture' -- bun run chain-evidence:capture`
- `akrogon run-check --name 'u4-manifest' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts`

## 8. Done-when, evidence and report

Capture exit 0, evidence dir committed, full `chain-evidence.test.ts` green, commit id returned, wall time recorded. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
