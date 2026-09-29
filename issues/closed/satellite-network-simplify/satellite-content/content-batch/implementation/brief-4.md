# Brief 4: prepare-briefs script

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Ship `scripts/prepare-briefs.ts <network_id>` writing briefs, the cumulative manifest, and deterministic batch assignments, then running batch-lane create (plan D2, D3, D4, D12; AC2 plus prep slices of AC12, AC14, AC15).

## 2. Numbered acceptance criteria

- AC4.1 Smell first: prep runs the pool-smell CLI with `networkPoolPaths` before any write and halts `POOL_SMELL_FAILED` naming pool and reason on failure; test proves no brief exists after the halt.
- AC4.2 A 10-site fixture with 12 pages per site yields 20 batches capped at 8 with no batch holding two sites; the literal design manifest through `batch-lane.ts create` resolves every handoff `work.items` path to the page files the audit reads with no doubled prefix.
- AC4.3 Manifest is cumulative (`<network-root>/_content-manifest.yaml`) with deterministic `_batch-assignments.yaml` (site order, cap 8); rerun adds no duplicate `unit_id`s and rewrites byte-identical assignments for unchanged input.
- AC4.4 Empty pending set prints `NO_UNITS` and skips create.
- AC4.5 Update prep: a `refresh` idea yields one `review_only` unit whose brief carries the idea and bound hash while the peer site gets no unit, brief, or manifest write; two ideas on one page yield one unit; rerun after the worker finished emits no new unit; the same positional `idea_id` in two cycles applies in each; `SOURCE_MISSING` and `SOURCE_CHANGED` rejections go through `setIdeaOutcome` without halting; dilutor ideas yield one `dilutor_choice` unit each carrying source bodies with hashes; stale choice files are deleted so create re-emits those units; valid choice files suppress re-emission.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D2, D3, D4, D12 and `design.md` "Batch manifest" plus "Update cycle units"
- `.claude/skills/_shared/scripts/batch-lane.ts` (create filter, prefixing, partition rule) and `pool-smell.ts` with its report (unit 3 output)
- `scripts/content-weaver-contract.ts` (`pageBodySha256`), `scripts/update-units.ts` (`isValidChoiceFile`, `buildUpdateBlock`), `data/page-brief.schema.json`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` and `network-paths.ts`
- Pattern to copy: temp-file-plus-rename writes and `CODE: detail` error style used across skill scripts.

## 4. Change list and needed interfaces

- `scripts/prepare-briefs.ts` (new): resolve network roots from `network_id`; `affectedSites` scoping; smell gate; brief writing per D4 fields; idea resolution per D12 (page must exist with slug in `weave-manifest.json`, `pageBodySha256` must equal `source_body_sha256`, internal-link target in sitemap, dilutor sources from current bodies); cumulative manifest plus assignments; create invocation with handoffs under tmp-or-spec `content-handoffs/round-<n>/`, phase `content-writing`, skill `write-satellite-batch`. Ledger mutations only through `updateNetworkLedger`.
- `test/prepare-briefs.test.ts` (new, `bun:test`): hermetic tmp fixture networks per the plan implementation notes; AC4.1-AC4.5.
- Confirm the exact `isValidChoiceFile`, `scanPools`, and `pageBodySha256` signatures in the worktree on arrival; on conflict with this brief return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not write assembly, finalize, or verify logic here; units 5-7 own them. Exception: none.
- Do not write outside tmp in tests; hermeticity is a plan constraint. Exception: none.
- Do not add CLI flags; the design fixes `prepare-briefs.ts <network_id>`. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: unit boundaries, hermeticity, and the fixed CLI stay intact unless B revises this brief.

## 6. Ordered steps

1. Write `test/prepare-briefs.test.ts` for AC4.1-AC4.5 with tmp fixtures; run red.
2. Write `prepare-briefs.ts` in order: roots plus scoping, smell gate, brief writer, idea resolution, manifest plus assignments, create call; run green per group.
3. Run existing skill tests plus the section 7 command.

Advisory size: about 2 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC4.1-AC4.5 hold with pasted red/green output and the report lists the manifest, assignments, and handoff paths the tests assert.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
