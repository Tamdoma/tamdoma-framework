# W3-U6 — Chain audit evidence re-capture at renderer 1.14.0

Worktree: `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav-u6`
Lane: leaf `grouped-site-nav` of repo `framework`; wave 3, starts after W2-U5 has landed on the lane (your worktree is created from the lane HEAD carrying `RENDERER_VERSION = "1.14.0"` and the frozen `renderers/1.14.0/`).

## 1. Goal

Implement plan decision D9: re-record the committed chain audit evidence so `test:satellite-network`'s `chain-evidence` checks hash-match the new renderer version. This is the leaf's one long-running live step and its restart boundary.

## 2. Acceptance criteria

- `bun run chain-evidence:capture` completes in the worktree and rewrites `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/` (manifest.json + per-state passes whose recomputed `evidence_key` moved).
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` exits 0.

## 3. Read-first list

- `package.json` script `chain-evidence:capture` → `.claude/workflow/scripts/capture-chain-evidence.ts`.
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` — `chainEvidenceInputs`, `planChainCapture` (key-equal states replay, others recapture live), `versions.renderer_version` binding.
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — what it asserts.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: generated `audit-evidence/**` only — never edit it by hand. The capture is a live lighthouse + blepsis run inside the testbed network (two audited passes); no paid API or external call. If interrupted, rerun the same command — `planChainCapture` re-records only states whose key differs, so partial output resumes safely.

## 5. Do-not, reasons, exceptions

- No test edits; a red or wrong planned test is a mismatch return.
- Never stop the capture by process pattern; `akrogon stop-run <run-id>` only. An interrupted capture is rerunnable.
- Do not edit `manifest.json`/`states/**` by hand to satisfy the hash check — the evidence is generated only; exceptions: none.

## 6. Ordered steps (~generated tree, under 10 turns)

1. `flock`-install deps (section 7).
2. `bun run chain-evidence:capture` — set your tool timeout above the expected run (the suite takes tens of minutes); wait for its exit status, not a quiet log.
3. Run the targeted test; iterate per the restart rule until green.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun run chain-evidence:capture
```
Targeted test via `akrogon run-check --name <label> -- <cmd>` (cite `check <label>` line):
```
bun test --isolate --timeout=600000 ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts
```
Must pass.

## 8. Done-when, evidence and report

Commit only the generated evidence (`chore(nav-groups): re-capture chain audit evidence at renderer 1.14.0`); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
