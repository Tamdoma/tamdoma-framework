# Brief 6: re-capture homepage-chain audit evidence under 1.19.0 (U6)

## 1. Goal

Plan decision D15 of leaf link-states-stay-readable (Tamdoma/tamdoma-framework#867). `RENDERER_VERSION` is now 1.19.0, so the chain replay refuses the committed audit evidence (`CHAIN_EVIDENCE_STALE: versions.renderer_version manifest 1.18.1 != installed 1.19.0`). Re-capture it with the repo's own capture command so the replay accepts 1.19.0.

## 2. Numbered acceptance criteria

1. `bun run chain-evidence:capture` (`bun .claude/workflow/scripts/capture-chain-evidence.ts`) has run to exit 0 on this worktree. It runs live Lighthouse, blepsis and Playwright Chromium locally. It is unpaid and makes no model call.
2. `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/` holds only what the capture wrote: `manifest.json` with `versions.renderer_version` 1.19.0, and the `v1/` and `v2/` evidence files (`lighthouse.json`, `contrast.json`, `exiftool.json` per site and state).
3. Planned proof C7, `bun run test:satellite-fixture-network`, exits 0 (red before the capture with `CHAIN_EVIDENCE_STALE`).

## 3. Read-first list

- `.claude/workflow/scripts/capture-chain-evidence.ts` header (what it runs and writes).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (homepage-chain section, `audit-evidence/`).
- Commit `0682bf3dab` (`git show 0682bf3dab`): the last re-capture, including its `Test-Change:` trailer form.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Files: only what the capture writes under `homepage-chain/audit-evidence/`.
- Owned paths: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/`. Prerequisites landed: U4 (renderer 1.19.0), U5 (committed packages pass the measure with no edit). Shared test resource: live Lighthouse and blepsis on this host.
- Worktree created by A at commit: `d029da54ba`.

## 5. Do-not, reasons and exceptions

- Never hand-edit any evidence file or the manifest: the grant forbids a hand-patched recording. Only the capture script writes them.
- Do not edit the capture script, the chain runner, site packages, renderer or any test: they are owned by other units or are proof machinery. A capture that refuses (for example `CHAIN_FONT_REFUSED`) or a C7 run still red after a clean capture is a mismatch returned to A with the output.
- Run the capture once, in the foreground, with a tool timeout of 600000 ms, and wait on its exit status. Do not sleep and read a log. If it is cut short by the tool timeout, return that as a mismatch with the output; do not loop it.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash, and a pop can lift a sibling worker's edit. To set work aside, commit a WIP commit and, before returning, `git reset --soft d029da54ba` and make the unit's single returned commit.
- No process kill by pattern (`pkill -f`, `killall`). Stop a run with `akrogon stop-run <run-id>`.

Reasons and exceptions restated: recordings come only from the real capture; other surfaces belong to other units; slow runs are judged by exit status; the stash is shared. The only exception is a revised brief from A.

## 6. Ordered steps

1. Run the capture (section 7), criterion 1. Record its wall time.
2. `git status --short` and `git --no-pager diff --stat`: confirm only `audit-evidence/` changed, and `manifest.json` names renderer 1.19.0 (criterion 2). Note which evidence files changed bytes and which only re-keyed.
3. Run C7 (section 7), criterion 3.
4. Commit once: `test(link-states): re-capture homepage-chain audit evidence under renderer 1.19.0 (D15)`. The final trailer block has one line per changed existing file under `audit-evidence/`, of the form `Test-Change: <exact path> recaptured by bun run chain-evidence:capture under renderer 1.19.0 — CHAIN_EVIDENCE_STALE in test:satellite-fixture-network`. No co-author line.

Advisory size: generated output only, under 8 turns.

## 7. Commands

From the worktree root, after `bun install --frozen-lockfile --backend=copyfile`:

- `akrogon run-check --name u6-chain-capture -- bun run chain-evidence:capture` (minutes, live)
- `akrogon run-check --name u6-c7-chain-replay -- bun run test:satellite-fixture-network` (about a minute)

## 8. Done-when, evidence and report

Done when criteria 1-3 hold. Report the capture's wall time, the changed paths, and whether the evidence sets changed bytes or only the manifest. Cite each `check <label>: <exit> <path>` line. Keep output only through `akrogon run-check`; read logs back with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
