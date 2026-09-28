# Brief 6: finalize-network script

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Ship `scripts/finalize-network.ts <network_id>` running batch-lane sync and writing per-site manifests and refusals from page evidence, plus applying valid dilutor choice swaps (plan D6, D12; AC5 plus finalize slices of AC14, AC15).

## 2. Numbered acceptance criteria

- AC6.1 Runs `batch-lane.ts sync` on the prep manifest, then writes per-site `weave-manifest.json`, `refusals.json`, and `refusals-explained.md` from page evidence; the manifest validates against `data/weave-manifest.schema.json`.
- AC6.2 Skips sites with no page evidence and writes nothing for them.
- AC6.3 For each valid choice file with a URL, applies `applyDilutorSwaps` to that site's `link-plan.json` and `dilutors.json` via temp files plus renames; a rerun applies nothing new (byte-identical plan files).
- AC6.4 A valid `null` choice rejects the idea `NO_REPLACEMENT_CHOSEN` and leaves pages unchanged; an invalid choice file is skipped untouched for verify to report.
- AC6.5 Page ideas become `applied` (with slug) when the page evidence lists them and its `body_sha256` equals the current body; a dilutor idea becomes `applied` (with slugs and URL) when every source body links `dilutor_url`; ideas whose page evidence does not list them under this cycle while the page hash differs from the brief's bound hash are rejected `SOURCE_CHANGED` (the assembly-refused case); anything else stays `pending`. All outcome writes go through `updateNetworkLedger`; a test greps that this file never writes a ledger path directly.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D6 and D12, leaf `design.md` "Update cycle units" (finalize rules) and "One repair entry per page"
- `.claude/skills/_shared/scripts/batch-lane.ts` (sync semantics), `scripts/update-units.ts` (`isValidChoiceFile`), `scripts/content-weaver-contract.ts` (`pageBodySha256`, `renderRefusals`)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`applyDilutorSwaps`), `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`, `network-paths.ts`
- Pattern to copy: temp-file-plus-rename and single-process sequential writes from `batch-lane.ts` emit paths.

## 4. Change list and needed interfaces

- `scripts/finalize-network.ts` (new): resolve roots; sync; per affected site, read pages plus evidence, write the three outputs; choice application loop; outcome writes via `updateNetworkLedger`.
- `test/finalize-network.test.ts` (new, `bun:test`): hermetic tmp fixtures; AC6.1-AC6.5.
- Confirm exact `isValidChoiceFile`, `applyDilutorSwaps`, and ledger-helper signatures in the worktree on arrival; on conflict return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not judge anchors, scan prose, or call a model; finalize is deterministic assembly of evidence. Exception: none.
- Do not write ledger files directly; the write-path test fails any ledger write outside the primitive. Exception: none.
- Do not invent choice-validity rules; use `isValidChoiceFile` only. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: deterministic finalize, single ledger primitive, and one validity check stay intact unless B revises this brief.

## 6. Ordered steps

1. Write `test/finalize-network.test.ts` for AC6.1-AC6.5; run red.
2. Write `finalize-network.ts` in order: sync plus per-site outputs, choice loop, outcomes; run green per group.
3. Run existing skill tests plus the section 7 command.

Advisory size: about 2 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC6.1-AC6.5 hold with pasted red/green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
