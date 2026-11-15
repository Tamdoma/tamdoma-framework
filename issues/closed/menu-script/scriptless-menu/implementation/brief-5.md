# Brief 5 — U5: chain audit-evidence manifest re-capture

## 1. Goal

Re-capture the homepage-chain audit evidence so `assertChainEvidence` stays green under `RENDERER_VERSION = "1.17.3"` (plan D5). Worktree: `/home/ivan/.akrogon/worktrees/framework/scriptless-menu-u5` — HEAD already holds the emitter changes, the focus-guard rule, and the 1.17.3 bump + frozen bundle.

Background: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `assertChainEvidence` refuses any audited chain pass when `manifest.versions.renderer !== RENDERER_VERSION` or when a site's recomputed `evidence_key` matches no manifest state. The leaf changed emitted HTML (scripts gone, `name` on groups, new stylesheet rule) so `build_input_hashes.design`-adjacent inputs and the upgrade pin hash move. The committed manifest at `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` still pins `1.17.2`. Lighthouse installed here is `12.8.2` — same as the manifest pin, only the renderer key moves.

## 2. Numbered acceptance criteria

1. `bun run chain-evidence:capture` (package.json script → `bun .claude/workflow/scripts/capture-chain-evidence.ts`) completes with exit 0 from the worktree root. It runs the seeded homepage chain's two audited passes with live lighthouse + blepsis and rewrites the committed `audit-evidence/` set. This is the sanctioned tool — never hand-edit `manifest.json`.
2. After capture, `git status`/`git diff` shows the manifest's `versions.renderer` = `1.17.3` and updated `evidence_key`/`inputs`/capture stamps; `versions.lighthouse` stays `12.8.2` and `versions.chromium` stays the installed revision (report what it actually wrote).
3. A verification run of the recorded-replay path is green — the narrowest check: `bun test --timeout=120000 .claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renderer_upgrade intent moves a recorded site"` (its `renderSites` call exercises `assertChainEvidence` against the v1 evidence dir). If the capture script prints its own follow-up verify command, run that too and report it.
4. Commit the changed `audit-evidence/` files (manifest + any pass dirs it rewrote) in one commit. If capture wrote nothing (all keys unchanged — unlikely), report that instead; do not fabricate a commit.

## 3. Read-first list

- `.claude/workflow/scripts/capture-chain-evidence.ts` — top JSDoc: what it runs, what it writes.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `assertChainEvidence` ~1017 (what the manifest must satisfy).
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` — `planChainCapture` (selective replay when keys are unchanged).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/**` (whatever the capture writes — manifest and possibly `v1/`/`v2/` dirs). Touch nothing else.

Preceding chunks on HEAD: U1-U4 all landed. Consumed by: every chain-recorded consumer of the evidence manifest.

## 5. Do-not, reasons and exceptions

- Do not edit any test, emitter, template or script — capture failures that name the leaf's diff go back to me as a mismatch with the full error.
- Do not hand-write or hand-edit `manifest.json` or evidence files — they are generated bindings; a hand edit defeats `evidenceKeyForSite`.
- Do not stop a running capture by process pattern — use `akrogon stop-run <run-id>` on the printed run line if you must abort; an interrupted capture is incomplete evidence, rerun it.
- A conflicting requirement or a capture failure naming something outside your paths → mismatch with evidence; exception: a revised brief from me.

Reasons restated: the manifest is machine-bound; the only legitimate writer is the capture script.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if node_modules absent.
2. Read the capture script's head and `planChainCapture` so you know what output to expect (it may replay unchanged states).
3. Run `akrogon run-check --name chain-evidence-capture -- bun run chain-evidence:capture` from the worktree root with a generous timeout (it does real renders + lighthouse; expect several minutes — set the tool timeout to ~30 min).
4. `git diff` the evidence dir; confirm criterion 2.
5. Run the criterion-3 verify command.
6. Commit the evidence changes.

Advisory size: 1 generated tree, ~15 turns plus the capture run.

## 7. Commands

```
akrogon run-check --name chain-evidence-capture -- bun run chain-evidence:capture
akrogon run-check --name c6-verify -- bun test --timeout=120000 .claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renderer_upgrade intent moves a recorded site"
```

## 8. Done-when, evidence and report

One commit on the detached HEAD with the evidence files. Cite `check <label>: <exit> <path>` lines.

Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
