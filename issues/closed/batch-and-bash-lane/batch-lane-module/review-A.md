# Review A: batch-lane-module

Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
Reviewed head: `893681429` ("batch-lane-module: port batch helpers to batch-lane.ts with boundary halts"), one commit, clean worktree.
Debate: `no` — no positions/rebuttal artifacts, expected.

## Verification evidence

- Criterion-1 grep `git grep -n -E "make-batch-handoffs|make-repair-handoffs|sync-manifest\.sh" -- .claude package.json`: exit 1, no matches; the three `.sh` files are gone, `batch-lane.ts` exists.
- `bun test` on the touched files (`batch-scripts`, `inject-context`, `batch-lane-fixtures`, `write-lane-reachability`, `slot-render`): all green standalone and in every ordering except one known-ordering flake (see N1).
- `bun run hooks:verify`: exit 0 (selftest under `--isolate`, parity, libraries, mojibake, image-prop-wiring all pass).
- `bun run hooks:parity`: 17 pass. `bun run contracts:verify`: `contracts: ok` (6 pre-existing warnings, unrelated skill).
- Guard probe: `classifySpecBashMutation` on the three new command forms over guarded `.spec/workspaces/website` paths returns `allowed: true` three times (live, plus the committed test).
- `tsc --noEmit --strict` on `batch-lane.ts` alone: zero errors in the file itself (imported hook files carry pre-existing strict noise).
- Shell-vs-module comparison read: create selection/filter/emit, repair envelope/kind-fold/grouped chunking/sidecar timing, log-basename collision and lane check ordering all match or tighten the old behavior deliberately (warn→fatal unassigned, group-aware repair chunking, output-path collision check). `inputs`/`verified_inputs`/`outputs`/`work` handoff shape is byte-for-byte the same field set and order; batch_id JSON round-trip via `jqRender`+`JSON.parse` matches `jq --argjson` including its failure on non-JSON strings.
- AREA.md check: `.claude/skills/AREA.md` was the only AREA.md in the diff; every path it names was listed and exists (`batch-lane.ts`, `check-batch-reads.ts`, `inject-context.ts`, `replay-injection.sh`, `repo-paths/index.ts`, `secret-env/`, `skill-shape-contract.md`, `_template/SKILL.md`, `_principles/principles-dev.md`, `_shared/subroutines/README.md`, `arch-discover-providers/`, `creating-skills.md`, both sibling AREA.md files, `skill-dependencies.yaml`). `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md` contain no batch-helper references — one line: no documented behavior changed in them.
- Doc claims spot-verified against live code: `parallel.md` `inputs.units` example removed (criterion 9), the manifest-enforcement scope note is accurate (`manifest-enforcement.ts:97-108` returns early unless both `manifest_path` and `unit_id` are set), `sync-manifest.md`/`write-content/SKILL.md` command forms match the module CLI, `extract-unit-specs.md` drops the `parallel_max` cap and its worked examples now agree (50 units / 8 = 7 batches), `dev-extract-batch` declares `reads` for all three modes and `compute-content-batch-assignments.md` supplies `spec_path` with a first-existing-wins fallback ending at the always-required `component_map`.
- Fixture coverage: `batch-lane-fixtures.test.ts` drives the real CLI and real `validate-handoff` for write-batch, dev-extract-batch, design-variant-batch (create+repair all three, review_only for the two that declare review reads). Green.

## Findings

### F1 — Fix. `sync` writes the wrong `status:` when a manifest unit is not a canonical `- unit_id:`-first item

`batch-lane.ts` sync builds `exists[]` by parsed-unit index, then maps `  status:` lines to `exists[unitIdx]` where `unitIdx` increments only on column-0 `- unit_id:` lines. Parsed unit order and line order can diverge: a flow-style item (`- {unit_id: b, ...}`) or an item whose first key is not `unit_id` (`- path: a.md` then `unit_id: a`) never increments `unitIdx`, so every later `status:` line is rewritten from the previous unit's file existence, and unmapped status lines are also absent from the printed counts.

Reproduced live in the worktree:

```yaml
units:
- path: a.md          # no file
  unit_id: a
  status: pending
- unit_id: c
  path: c.md          # .tmp/rs3/out/c.md exists
  status: complete
```

Module output: `1 pending`; `c` rewritten to `status: pending` — a wrong write that erases generated coverage and forces a useless repair/re-run. Base `sync-manifest.sh` on the identical input prints `1 complete / 1 pending` and correctly sets `c` to `complete`, because awk binds each `path:`/`status:` line to the enclosing `- unit_id:` item instead of an index.

This violates plan criterion 7 directly: "keeps `complete` for file-exists and `pending` otherwise" — the written status here corresponds to neither the unit's file nor any unit's.

Fix direction (not prescriptive): restore item-local binding. Track the current item's `path:` line inside the line walk like the awk did (`unitpath` reset per `- unit_id:` item, `status:` evaluated from it), or key `exists` by `unit_id` parsed from the line itself — then `status:` lines without a resolvable unit are preserved, not guessed. Either is a few lines and removes the whole desync class; tests already cover the canonical path and one fixture with a reordered first key covers the regression.

### N1 — Nit. Pre-existing order-dependent test pollution surfaced during review (not this diff)

`bun test` without `--isolate` on `batch-scripts.test.ts` before `write-lane-reachability.test.ts` fails `malformed skill frontmatter cannot grant a log lane` via module-scope state. Identical failure reproduces at base `e12399723` with the same pair, so this leaf did not introduce it; `hooks:selftest`'s `--isolate` is the authoritative gate and is green. Recorded as learnings/history/2026-09-26-bun-test-shared-process-ordering.md in the registered checkout (uncommitted, left for the operator).

### N2 — Nit. `sync` exits 0 when the manifest carries no `status:` lines (shell exited 1 via the counting `grep`)

Disclosed in the report. A manifest with malformed/missing `status:` lines silently exits 0 printing nothing, where the old script's `grep | uniq -c` chain exited 1. Worth one `if (counts.size === 0) process.exit(1)` if the exit contract matters to callers; no data is corrupted either way.

### N3 — Nit. Repair-mode output-path collision message shows the double-prefixed path

`validatePartition` runs on repair units after `path`/`output_path` were rewritten to `outdirRel + '/' + path`, then re-prefixed inside the validator, so a repair collision prints `/out//out/x.md`. Detection is still correct (equal paths collide identically); only the evidence string is misleading.

### N4 — Nit. `inject-context.ts` create-brief gate inlines the mode derivation it now shares

The `batch?.inject?.create` block (inject-context.ts:251-263) re-tests `item.repair !== undefined && item.repair !== null` and `item.review_only === true` instead of `deriveUnitMode(item) === 'create'`, one line after the file starts importing `deriveUnitMode`. Semantically identical today; the criterion-6 "one mode derivation" intent argues for using the shared call so a future mode rule cannot diverge here.

### N5 — Nit. `reads[mode]` non-array shape diverges between emit and inject

`check-batch-reads` treats a non-array `reads[mode]` as undeclared (passthrough); `inject-context.ts`'s `for (const key of batch.reads[mode] ?? [])` iterates a string's characters and halts `batch-missing-read` on the first. Malformed config only, but the emit/inject pair disagree. Same for non-string array entries (`in` on `123` throws `TypeError` at inject; emit skips them).

### N6 — Nit. Export name drift: plan named `validateReads`, module exports `validateBatchReads`

`.claude/skills/_shared/scripts/check-batch-reads.ts` exports `validateBatchReads`; the plan's "Needed interfaces" listed `validateReads`. Behavior identical; name-level mismatch only.

### N7 — Nit. `parallel.md` retains "repair units carry `repair: {kind, items}` and no spec path" (lines 95, 176)

The claim was already loose at base (arbitrary pass-through keys were allowed) and is now more so, since `write-batch`/`dev-extract-batch` declare `reads.repair: [spec_path, path]`. Base-inherited and plausibly gate-repairs' wording scope per D9 — flagged so it is not silently assumed accurate.

### N8 — Nit. String `"true"` `review_only` no longer honored (shell `jq -r` compared the rendered string)

Malformed-manifest edge: `review_only: "true"` (quoted) emitted under the shell; the module's `=== true` treats it as create and may exclude the unit when its file exists. Plan D4 specifies the boolean form, so this is a noted divergence on invalid input only.

## Verdict

`fix` — one reproducible wrong-behavior defect (F1) against criterion 7; N1-N8 are non-blocking. Request `check.fix`.

---

## Re-check r1 (repair diff `893681429..2ea065d4d`)

Repair commit `2ea065d4d` rewrites `sync` to item-local binding (`unitpath` reset per column-0 `- unit_id:`, `path:`/`status:` belong to the enclosing item, counts from output lines) — the F1 fix direction. Touched test file rerun: 38 pass. Both original repros now match base awk output (reordered first key: `c` → `complete`, `a` untouched; flow-style item: `c` → `complete`, flow item untouched). Non-`- unit_id:` `status:` lines pass through unchanged.

### F1 — confirmed fixed.

### FR1 — new blocking defect introduced by the repair. `path:` lines with a trailing inline comment now bind a poisoned `unitpath`

The repair reads `unitpath = line.slice('  path:'.length).trim()` — the whole tail including any comment. A manifest like `path: c.md   # output_relpath` makes `fileExists('<outdir>/c.md   # output_relpath')` permanently false, so the unit stays `pending` forever. Reproduced live: `path: c.md   # output_relpath from unit spec` with the file present → `status: pending` written, stdout `1 pending`.

The pre-repair module parsed `path` with `yaml.load` (comments stripped) and wrote `complete`; the repaired code regresses that input. The awk predecessor bound `$2` — whitespace-delimited token, comment-free — so it also wrote `complete`. Comment-bearing `path:` is in-schema per `.claude/skills/_shared/subroutines/prep/manifest-init.md` (`path: "string"           # output_relpath from unit spec` is the documented unit shape) and `unit-spec-generation.md:141`, so this is a live producer-shipped shape, not an exotic edge.

Fix is one line: bind the first whitespace-delimited token only (e.g. `unitpath = line.slice('  path:'.length).trim().split(/\s+/)[0]`), matching awk `$2`. Quoted paths with internal spaces were never supported by awk either — token-split is parity, not a new restriction.

### Verdict r1

`fix` — the repair resolves F1 but introduces FR1 on a documented manifest shape. Request `check.fix`.

---

## Re-check r2 (repair diff `2ea065d4d..640844f62`)

Repair commit `640844f62` applies the suggested token split: `unitpath` binds the first whitespace-delimited token of the `path:` value, matching awk `$2`. FR1 verified live: `path: c.md   # output_relpath from unit spec` now writes `complete` when the file exists and `pending` when it does not. Comment-only `path:` lines still yield empty `unitpath` → `pending`, same as awk. Quoted paths with internal spaces were unsupported by both predecessors (`$2` and `yaml.load`-then-`existsSync` on a repo-relative path both fail) — token-split keeps parity, introduces no new restriction. Touched test file: 38 pass, 211 expects, including the new comment-bearing case. No other lines changed; no new defect introduced.

### Verdict r2

`ready` — F1 and FR1 resolved, repair diff clean. N1-N8 remain as recorded nits. Request `merge`.

---

## Merge pass (slot A)

- Rebase: `893681429` (pre-rebase reviewed head chain incl. repair r1 `2ea065d4d`, r2 `640844f62`) rebased onto `origin/main` = `30eb2e894` ("dispatch-scratch"). Old base `e12399723`. Resolved head `c537b316d`.
- Conflict: `.claude/hooks/checksums.json` at all 3 commits (upstream added entries + regenerated `types/index.ts`). Resolved each hunk to upstream (`--ours`), then surgically re-applied only this leaf's 5 test-file entries post-rebase, amended into r2. `git range-diff e12399723..640844f62 origin/main..HEAD`: identical except the expected checksums-hunk drop from commit 1 and its fold into r2.
- Checks post-rebase (AKROGON_BASE=30eb2e894): `hooks:parity` 17/17, `contracts:verify` ok (6 pre-existing warnings), `hooks:verify` green — 1763 pass + 17 parity, 0 fail; selftest ran under `--isolate`.
- Push: `HEAD:main` fast-forward pending.
