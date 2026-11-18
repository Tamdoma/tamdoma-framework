# Implementation report: satellite-spread-copy

Mode: delegated by config (`subagents`), implemented serial-solo by A — the pass resumed with the full diff already implemented in the worktree, so no worker sub-briefs were written. No paid commands ran; grant count line: 0 paid calls.

## Base and head

- Prior base: `eaf6376278` (pass opened); refreshed base: `84fd038548` (origin/main at implement refresh).
- Prior head at refresh: `6790bdca0`; committed head after rebase: `5c257523db9a28c1a19c8ffa856007659bc6b4ee`.
- Branch `satellite-spread-copy`, worktree `/home/ivan/.akrogon/worktrees/framework/satellite-spread-copy`, clean.

## Commits

- `83da70b5a4` test: satellite-spread-copy criterion tests (fail-first) — the eight touched test files plus `fixture-ctx.ts`, `renderer-expectations/1.18.0.json`, the seed chrome lengthening and `chrome-pre-cap.json`, red on the pre-product tree (red runs recorded in `plan.md` §Red runs).
- `5c257523db` feat: satellite-spread-copy — spread counts, judge dispositions, cap-free chrome — product code, writer docs, `renderers/1.18.0/`, recaptured chain audit evidence.

## Changes and reasons

### U1 directions spread → counts (criterion 1)

- `check-homepage-directions.ts` — dropped the coverage/spread refusal pushes; the count maps moved to the valid arm as `coverage: string[]` printed on stdout (`axis <name>: <value>=<count>`, `kind <kind> arrangements (<n> sites): …`); constants renamed `DIRECTION_SPREAD_NOTE`/`ARRANGEMENT_SPREAD_NOTE`. Enums and identical duplicate records still refuse.
- `check-design-instructions.ts` + `network-plan.md` — the pin mechanism now carries the note text verbatim.
- `site-design-constraint.ts` — one stale comment repointed `DIRECTION_SPREAD_RULE` → `DIRECTION_SPREAD_NOTE` (the only stale-name reader outside tests).

### U2 copy judge dispositions (criterion 2)

- `verify-network.ts` — `CopyVerdictFinding.disposition` shape-checked in `loadCopyVerdict`; residuals with an accept disposition become `ConsumedEntry` (`decided_by:'judge'`, `evidence`, `emitted:true`) appended post-rebase with `snapshot_reference` bound to the verdict index — post-rebase because `rebaseCopyDecisions` reads prior-snapshot indices and a new finding has none; verbatim replays skip via the snapshot binding and the `verdict_sha256` match. Un-disposed or malformed dispositions halt `VERIFY_COPY_VERDICT_INVALID`. `COPY_BOUND`, voided accepts and unanswered awaiting entries still route the decisions file. `pendingCopyState`'s emitted-marking now runs inside the same consumed merge.
- `subroutines/phases/verify.md` — the judge's verdict doc names `disposition` for residuals.

### U3 caps + renderer 1.18.0 (criterion 3)

- `chrome-copy.ts` — `MAX_LABEL_LENGTH`/`requireLabel` removed; labels keep `requireNonBlankString`. `chrome.schema.json` — both `maxLength:22` props removed.
- `home-display-contract.ts` — the `lines.length > 3` halt removed.
- `context-build.ts` — the `## Chrome facts` label-limit block removed.
- `render-sites.ts` — `RENDERER_VERSION = '1.18.0'`; `freeze-renderer.ts` produced `renderers/1.18.0/` + `renderer-expectations/1.18.0.json` (committed). Resolution order unchanged (built pins + upgrade intent first).
- Writer text: `chrome-copy-instruction.md`, `repair-chrome.md`, `display-copy.md`, `repair-display.md`, `quickref.md`, `write-satellite-content/SKILL.md`, `design-satellite-homepage/.../site-design.md`, `dev-render-satellite/SKILL.md` — cap wording removed per D7.
- Seed: `site-1/04-content/chrome.json` nav label lengthened to 30 chars; `seed/sites/site-1/chrome-pre-cap.json` added so frozen pre-1.18.0 bundles still render in tests (old bundles enforce the retired cap inside their frozen closure).
- Chain audit evidence: recaptured via `bun run chain-evidence:capture` (live lighthouse+blepsis run, ~9 min wall time, live stage) because `manifest.versions.renderer` must equal `RENDERER_VERSION` and site-1's evidence key rehashes over the lengthened chrome label. `manifest.json` + `v1|v2/site-1/contrast.json` committed under `Test-Change` trailers.

## Proofs

| Criterion | Command | Head | Result |
|---|---|---|---|
| 1 spread→counts | `akrogon run-check --name c1-directions -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` | `5c257523db` | 0 fail, 30 pass — `implementation/check-c1-directions-1794955100042-1145842.log` |
| 1 pinned text | `akrogon run-check --name c1-instructions -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | `5c257523db` | 0 fail, 20 pass — `check-c1-instructions-1794955101315-1146373.log` |
| 2 residual completes; COPY_BOUND halts | `akrogon run-check --name c2-copy-cycle -- bun test --isolate --timeout=240000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `5c257523db` | 0 fail, 187 pass — `check-c2-copy-cycle-1794955106675-1146813.log` |
| 3 caps, blank fails | `akrogon run-check --name c3-caps -- bun test --isolate ./.claude/skills/_shared/libraries/chrome-copy.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | `5c257523db` | 0 fail, 51 pass — `check-c3-caps-1794955111434-1147097.log` |
| 3 new release renders | `akrogon run-check --name c3-render -- bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts` | `5c257523db` | 0 fail, 16 pass — `check-c3-render-1794955114765-1148001.log` |
| 3 context print removed | `akrogon run-check --name c3-context -- bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` | `5c257523db` | 0 fail, 4 pass — `check-c3-context-1794955114948-1148299.log` |
| configured cheap | `akrogon verify` (fresh-checkout `cheap` + setup) | `5c257523db` | `verify leaf 5c257523db…: green` — `check-cheap-1794955137915-1148452.log`, `check-setup-…-1148452.log` |

Earlier green runs (pre-rebase head `6790bdca0`) kept at `check-*-1794953776455-*`…`1794953798371-*`; all were re-run on the rebased head because the rebase moved the base under every test's inputs.

Wall times: `akrogon verify` ~3.5 min; `chain-evidence:capture` ~9 min (live); each run-check seconds except c2 ~5 s.

## Criterion 2's record (D9 model-choice reading)

The judge's disposition record takes function checks only: the tests assert the consumed entry exists with `choice:'accept'`, `decided_by:'judge'`, non-blank `reason`/`evidence`, `emitted:true`, `snapshot_reference` binding — never what the judge wrote. A recorded example lives in the c2 test run itself: `copy-judgment-state.json` inside the fixture repo at `implementation/check-c2-copy-cycle-1794955106675-1146813.log`'s run (tmp repo is per-run; the state shape is asserted at `verify-network.test.ts` criterion-3 block). The choice itself is unproven by design.

## Notes and limitations

- Named catch gap (plan §Catch gap): a peer-only wrongly-accepted collision is caught only by the judge's recorded disposition; the mechanical floor and bound/voided halts are unchanged.
- Design's owned-list deviations recorded in plan.md §Notes (site-design.md/SKILL.md readers added; site-design-constraint.ts needed no product edit, only a stale comment repoint).
- `test:satellite-fixture-network` red on first cheap run — `CHAIN_EVIDENCE_STALE` on renderer 1.17.3→1.18.0 — resolved by the recapture above, not a known-red; second verify green.
- During TDD one product bug was found by the new tests and fixed inside the same commit: judge-disposition consumed entries re-consumed on verbatim replay (duplicate `consumed` row, `awaiting_generation` bump) because they were written through `rebaseCopyDecisions` as prior-snapshot indices; post-rebase append with the verdict-index binding is the fix.
- F8 and the criterion-3/mixed tests were corrected within the planning pass as wrong expectations for the new model: `seedBound` now sits at the round bound so an unrelated finding halts `COPY_BOUND` (not pass), and a "new" finding routes only pages whose judged entry changed — all inside the fail-first test commit's `Test-Change` trailers.

## check.fix round — merge-reject repairs (head `91fd9f02e`, base `f6d78babaa`)

The merge verify on rebased head `8343f152ec` failed four scripts (`test:render-satellite`, `test:renderer-expectations`, `test:satellite-content`, `test:homepage-design`). B's review-B.md merge section names three findings (M1 labelOf cap removal broke every old-bundle canChrome consumer; M2 the 30-char shared seed label reached untouched old-version tests; M3 writer-contract-context imported the deleted export through base source and byte-compared two chrome-writer contexts this leaf changed). Reproduced red on the rejected head, then repaired and reran green:

| Finding | Red evidence (rejected head) | Repair | Green rerun |
|---|---|---|---|
| M1 | `check-m1-persona-red-1794957034446-815719.log` — `CHROME_COPY_INVALID … label over 22 chars: 29` | `labelOf` restores the ≤22 budget, cap inlined (`legacyCap = 22`) since `MAX_LABEL_LENGTH` is deleted | `check-m1-persona-green-1794957421078-1299776.log` (3 pass); `check-m1-expectations-1794957460215-1303122.log` — all recorded expectations 1.3.0–1.18.0 reproduce |
| M2 | `check-m2-site-design-red-1794957074326-819897.log` — two pinned-renderer cases hit `label over 22 chars: 30` | seed `chrome.json` reverts to the ≤22 label (now identical to base); 30-char record moved to `chrome-long-label.json`, staged by the two criterion-3 tests only; `chrome-pre-cap.json` deleted | `check-m2-site-design-green-1794957416155-1284987.log` (49 pass); `check-m2-localqa-1794957431672-1301952.log` (5 pass) |
| M3 | `check-m3-writer-context-red-1794957077797-953165.log` — `SyntaxError: Export named 'MAX_LABEL_LENGTH'` | byte-equal set drops the prep route and chrome repair batch (chrome writers, asserted in chrome-label-context.test.ts); base-build source gets the same deleted-export shim | `check-m3-writer-context-1794957416333-1297948.log` (16 pass) |
| criterion-3 render moved overlay | — | c5 (home-display-render) and c1 (package-nav-groups) stage `chrome-long-label.json` before `frozenRender` | `check-c3-render-recheck-1794957423362-1300012.log` (23 pass across both files) |
| chain evidence | seed label reverted → manifest input hash changed | `bun run chain-evidence:capture` re-run; `manifest.json` + `v1\|v2/site-1/contrast.json` recaptured (chrome hash back to the base value, renderer_version still 1.18.0) | `akrogon verify` on `91fd9f02e…: green` |
| stale comment | — | `context-build.ts` chromeWriter comment no longer mentions the deleted label-limit print (one-line comment edit, carries Test-Change trailer) | typecheck `bunx tsc --noEmit --project tsconfig.skills.json` exit 0 |

Plan corrections recorded in plan.md §check.fix plan corrections: D5 (labelOf keeps a cap, inlined) and D3 (long label lives in `chrome-long-label.json`, not the shared seed chrome.json). The criterion still holds — the checked-in fixture-network record past the cap exists; it just isn't the record every old-bundle consumer stages.

No operator-only action, no paid call, no new helpers (one python one-liner rewrote the JSON labels). The merge-reject run's kept log is `check-verify-1794956762006-1555835.log`.

## check.fix round 2 — second merge-reject repairs (head `d5c20cd33`)

Second merge verify on `27dc0d92f` failed `test:render-satellite` (331 pass, 2 fail; kept log `check-verify-1794959065721-1690069.log`). B's review-B.md names M4/M5. Reproduced red on the rejected head, repaired, reran green:

| Finding | Red evidence | Repair | Green rerun |
|---|---|---|---|
| M4 | `check-m4-upgrade-red-1794959209044-2057522.log` — site-2's PREVIOUS_RENDERER-derived record resolved 1.17.3 (script-free), expected `menu.open = false` | site-2's build record pins literal `1.17.2`, the last frozen bundle emitting `menu.open`; site-1 keeps PREVIOUS_RENDERER | `check-m4-upgrade-1794959333356-2137781.log` — full file, 21 pass |
| M5 | `check-m5-textgate-red-1794959211899-2061516.log` — `site-7.json` present: concentrated directions now pass, prep routes site-7's legitimate home-rebind (built package, no `{{{display.lines}}}`) | handoff assertion scoped to the retained carrier — `not.toContain('site-9.json')` — instead of an empty site-file list | `check-m5-textgate-1794959347087-2225622.log` — full file, 14 pass |

No operator-only action, no paid call, no fixture or helper added. `akrogon verify` on `d5c20cd335…: green`; `bunx tsc --noEmit --project tsconfig.skills.json` exit 0.
