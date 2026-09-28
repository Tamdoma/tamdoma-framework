# Brief 1: engine core, cycle commit, data contracts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Run all commands from the worktree root. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-update-loop/cadence-apply/plan.md` (decisions D1-D12, D21-D22, D24).

## 1. Goal

Rewrite the cadence engine to the D1-D12/D21-D22/D24 contract: sitemap plus manifest page source, `page_kind`, global title dedup, `run_id` threading, `--apply` cycle commit with refusal checks, and schema `1.1.0`.

## 2. Numbered acceptance criteria

- A1 Engine builds pages per D1; missing sitemap, manifest, page file, or null domain halts `MISSING_INPUT` naming the path; `pages.length >= 2` stays.
- A2 Inventory type, both config fields, freshness check, `--accept-stale-inventory`, and the override trigger are gone from the engine; `handed_off` classifies like `live`.
- A3 Every bundle including typed-empty carries one `run_id` equal to the log value; live `new_article` drafts set `page_kind` (`partner_business` is `blog_post`, else `article`); canned passes through; post-suggest asserts the enum.
- A4 Folded-title dedup (D3-D4) drops before cap checks; the log carries `titles_dropped_duplicate` and `cycle_id` (non-null exactly when this run committed).
- A5 Refusal matrix D8 and baseline rule D9 hold; `--apply` on 0.4.0 commits one cycle per D10-D11 through `applyCadenceCommit`; 0.3.0 keeps today's drip patch only; handed-off sites get bundles but no cycle entry, patch, or baseline check.
- A6 Schema is `1.1.0` with required `run_id` and `page_kind`; example and defaults updated; `bun` smoke on a scratch network plus the section 7 command pass.

## 3. Read-first list

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (full read first).
- `data/drip-suggestions.schema.json`, `data/drip-suggestions.example.json`, `data/cadence-defaults.json`.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`, `lib/deployed-snapshot.ts` (`currentSnapshot`), `scripts/satellite-ledger.ts` (`updateNetworkLedger`).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`pageBodySha256`), `.claude/skills/_shared/libraries/tree-hash.ts` (`treeHash`).
- Ledger schema `$defs/update_cycle, cycle_site, cycle_idea, update_idea, idea_outcome`; sitemap schema page entry.
- Pattern to copy: deploy-core's completed `09-deploy` entry and `maybeHashIdenticalUpdate` baseline comparison.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `scripts/run-drip-cadence.ts`: D1-D11, D21-D22, D24. Key flow: precheck last cycle open on every 0.4.0 run before drafting; pre-read sitemaps (processed required, skipped opportunistic); per-site draft with incremental global dedup; baseline checks on `--apply`/`--dry-run` for cycle members only; prebuilt bundle strings hashed then committed then written then logged.
- New `scripts/cycle-commit.ts`: `applyCadenceCommit(ledger: NetworkLedger, cycle: UpdateCycle, patch: readonly {site_id, drip_last_run_ts}[]): NetworkLedger` (pure: `openUpdateCycle` then drip patch for listed live full sites).
- `data/drip-suggestions.schema.json` to `1.1.0`; `data/drip-suggestions.example.json` gains `run_id` and `page_kind`; `data/cadence-defaults.json` drops the freshness entry.
- Interfaces: `pageBodySha256(p: string): string`; `treeHash(d: string, x: string[]): Promise<string>`; `currentSnapshot(n, s): Promise<{meta: SnapshotMeta; tree_root: string} | null>` with `SnapshotMeta {revision, dist_tree_hash, ...}`; `openUpdateCycle(l, c)` halting `UPDATE_CYCLE_OPEN`; `updateNetworkLedger(path, mutate)`; sitemap page `{url_path, slug, page_kind, display_title, topic_slug?}`; manifest `pages: [{slug, ...}]`; mapping D24 (internal/outbound drop rationales; dilutor keeps three urls only); `topic_tags = [page_kind]` plus `topic_slug` when present.

## 5. Do-not, reasons and exceptions

- Do not touch `test/`, `scripts/regenerate-fixture.ts`, `scripts/validate-schemas.ts`, `scripts/verify-shape.ts`, `SKILL.md`, quickref, subroutines, the admin skill, or any file outside this skill (later briefs own them); reason: sequential units must not collide; exception: none.
- Do not touch plan-script or ledger library files; reason: sibling-owned; exception: none, consume only.
- Do not add a crash-hook env var or any test-only prod branch; reason: D16 arranges crash states without hooks; exception: none.
- Do not change scope or an interface on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: unit order prevents collisions, sibling files stay stable, crash tests stay hook-free, and mismatches come back to B.

## 6. Ordered steps

1. Schema, example, defaults (A6): bump, add fields, drop freshness entry; validate example against schema with a one-line `bun -e` ajv check.
2. `cycle-commit.ts` (A5): write the pure function; check it throws `UPDATE_CYCLE_OPEN` on a hand-built ledger via `bun -e`.
3. Engine deletions and loader (A1-A2): apply D1-D2; keep `pages >= 2`.
4. Drafts, dedup, run_id, log fields (A3-A4).
5. Refusals, baseline, commit flow (A5).
6. Scratch-network smoke (A6): hand-build `/tmp/cadence-u1/` one-site 0.4.0 network (sitemap, manifest, two pages, persona, pools, ledger with `update_cycles: []`); `--dry-run` exits 0 with `run_id`/`page_kind` present; downgrade to 0.3.0 and `--apply` patches `drip_state` only. Fail-first: assert `page_kind` present in output (old code never emitted it); show the pre-change absence by `git stash` run or by code inspection note.
7. Run the section 7 command. Advisory size: about 5 files, under 24 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when A1-A6 hold with pasted smoke and command output. No end-to-end artifact beyond the scratch network (delete it before returning).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
