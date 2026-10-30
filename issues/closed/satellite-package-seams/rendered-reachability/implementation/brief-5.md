# Brief: U5 — recapture site-1 chain evidence after bound-input link edits

## 1. Goal

Plan U5 for leaf `rendered-reachability`: the seed site-1 `home.md` and `chrome.json` edits (U4, commit a0f313d681) moved the `site-1` evidence key (`content.bodies`, `content.chrome_json` are bound inputs). Recapture so `test:satellite-fixture-network` replays the new render bytes instead of mismatching.

## 2. Acceptance criteria

1. `bun run chain-evidence:capture` completes; its output prints `capture plan: live=[site-1] replay=[site-2, site-2-repair]` (site-2 keys unchanged).
2. Committed diff covers only `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/` — the `v1/site-1/` and `v2/site-1/` evidence files plus `manifest.json` (new `states.site-1` key, refreshed `captured_at`, possibly new recorded bytes). No source, test, or other-site files.
3. `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` passes end-to-end (all steps including `chain-per-site-site-render` and `chain-per-site-design-check`).

## 3. Read-first list

- `.claude/workflow/scripts/capture-chain-evidence.ts` — what the capture does (synthesize keys → plan → live run for moved keys only).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `assertChainEvidence`, `build_input_hashes`, `chain.ledger_fields` binding.
- `package.json` — `chain-evidence:capture` script.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/**` only.

Prerequisites landed: U1–U4 (the save check now enforces reachability; the seed links make it pass; the capture's internal `execChainDesignCheck` runs it).

Environment already verified: lighthouse 12.8.2 and playwright-core chromium r1243 installed, blepsis on PATH, manifest pins match.

## 5. Do-not, reasons and exceptions

- Do not edit `manifest.json` or evidence files by hand: they are capture output; a hand edit is falsified evidence. Exception: none.
- Do not "fix" a capture failure by editing seeds, packages or code: a red `execChainDesignCheck` inside capture is a mismatch return with the failing output. Exception: a revised brief from A.
- Do not run `akrogon verify` or `checks`: A owns them.
- Do not stop the capture mid-run; lighthouse takes minutes per page set.
- Restating: evidence is generated only; any failure that isn't environment (missing binary, version pin) is a mismatch return.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `akrogon run-check --name u5-capture -- bun run chain-evidence:capture` — expect `live=[site-1]`; if it prints other live states, still let it run and report what moved.
3. `git status` — confirm only `audit-evidence/` changed; `git diff manifest.json` — confirm only `states.site-1` key/captured_at/versions fields moved.
4. `akrogon run-check --name u5-fixture-network -- timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`.
5. Commit the evidence with message `test(rendered-reachability): recapture site-1 chain evidence`.

Advisory size: 1 command + verification, ~15 turns (lighthouse is slow).

## 7. Commands

- `akrogon run-check --name u5-capture -- bun run chain-evidence:capture`
- `akrogon run-check --name u5-fixture-network -- timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`

## 8. Done-when, evidence and report

Capture prints live=[site-1], evidence committed, fixture-network suite green. Report fills the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
