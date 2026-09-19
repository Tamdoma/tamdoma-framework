# Review A: batch-read-inputs

Base: 47d573dcaac224b4b25253973df43212c836afae (AKROGON_BASE)
Reviewed head: cac01b826 on `batch-read-inputs`
Debate: no — no positions/rebuttals expected or present.

## Verification evidence

Rerun in worktree:

- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — 29 pass, 0 fail
- `bun test ./.claude/hooks/tests/skill-registry.test.ts` — 4 pass, 0 fail
- `bun run hooks:typecheck` — clean
- `bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only)
- AREA.md check: every path named in `.claude/skills/AREA.md` exists from repo root (17/17, including new `check-batch-reads.ts`).

## Decision-by-decision check

- D1: `batch.reads` frontmatter present on all three batch SKILL.md files with per-mode key lists; `null` field values skipped, present strings/list entries existence-checked. Mode classification (`repair` field → repair, `review_only: true` → review, else create) is identical in `check-batch-reads.ts` `modeOf` and the SKILL.md turn-1 text — worker and validator agree on the same rule.
- D2: `batch.reads` read through `extractFrontmatter` inside `check-batch-reads.ts` rather than an inline `bun -e` helper. Deviation from the plan's literal wording, documented in implementation notes (DRY, needs `fs.existsSync`); functionally equivalent and cleaner. No `yaml2json` on SKILL.md anywhere.
- D3: Validator runs inside the staged-write loop before any `cp` publish; `set -e` aborts on exit 1. `make-repair-handoffs.sh` writes `.batches.yaml` only after the loop, so a failed batch leaves no handoff and no sidecar — asserted by tests.
- D4: `path` rewritten to `outdir_rel + "/" + path` unconditionally in both generators (`path` and `output_path` both emitted); create-mode `path` is not existence-checked because it is absent from create key lists.
- D5: `make-repair-handoffs.sh` projection replaced with `del(.status, .kind, .items) + {repair: {kind, items}}` — all repair-entry fields pass through; test asserts `spec_path`, `route`, `title` preserved.
- D6: Declared key sets match the plan, plus `spec_path` in `design-compose-batch` repair per implementation notes — confirmed `targeted/missing-slots.md` reads `spec_path` (lines 24, 43).
- D7: `parseBatchReads` rejects non-object `reads` and non-list/non-string mode values via `registry-batch-reads-invalid` WARN + null return; absent `reads` → `batchReads: null`. `SkillInfo.batchReads` added to both the normal and YAML-fallback return shapes; sole external consumer picks only `category`/`outputType`.
- D8: All three prep subroutines write the declared keys per unit row and document each key's consumer (`init-manifest` → `spec_path`, `compute-template-batches` → `research_path`, `page-planner` → the five keys with consuming steps).
- D9: Turn-1 text reads exactly the declared keys per mode with `null` skip; prohibition rewritten to `unless a work.items field names them`. All 16 `units/*.md` files carry `spec_path` and `direct dispatch only` markers; `section-referencing.md` consumes `research_path`; `page-composition.md`/`template-composition.md` consume the five keys as concrete files. No directory-listing read introduced (`media_path` checks skipped in batch, documented).

## Criteria check

1. Declared keys written per unit and documented — verified in all three prep subroutines.
2. `batch.reads` declared per mode; turn-1 reads exactly those keys; prohibitions no longer forbid declared inputs — verified in all three SKILL.md files.
3. Generator tests cover spec_path pass-through, missing create key, missing review artifact, missing repair `spec_path`/`path`, absent-on-disk path, repo-rooted `path`, repair field preservation — all present and passing; no-`batch.reads` passthrough covered by the existing `test-batch-skill` fixture (no such skill on disk → validator exits 0).
4. Registry rejects malformed `batch.reads` (two negative fixtures) and parses the three real skills — passing.
5. `contracts:verify` and `hooks:parity` pass.

## Findings

Nits (non-blocking):

- N1 — `check-batch-reads.ts`: a declared key holding a non-string/non-list value (e.g. `spec_path: 5`) fails with `missing required key` rather than naming the type mismatch. Exit code, unit, mode and key are still correct; only the message is misleading.
- N2 — `section-referencing.md` "Load Section Patterns" now names only the batch path (`work.items[].research_path`); a direct-mode reader gets no named location for `_section-research.yaml`. Harmless today: direct mode never read that file (it read `libraries/section-patterns.md`, now injected context) and the subroutine is only injected into `arch-template-build-batch` workers.

Observations (not findings):

- Pass-through repair entries (no `kind`+`items`) classify as `create` in both validator and worker text — consistent, and matches the plan's classification rule.
- `check-batch-reads.ts` is absent from `skills:typecheck`'s explicit file list, same as `inject-context.ts` — consistent with existing convention; runtime covered by generator tests.
- `arch-template-build-batch` declares a repair read list with no `batch.repairs` map — inert, documented in the report.
- Repair producers must supply `spec_path`; nothing upstream writes it — carried open limitation from the plan, intended loud failure.

## Verdict

nits

## Merge evidence (slot A)

- Rebase: `47d573dca` -> `origin/main` `d842da121`, conflict in `skill-registry.ts` and `skill-registry.test.ts` (upstream `docs` frontmatter feature vs this leaf's `batchReads`); both sides kept, additive. Prior reviewed head `cac01b826`; resolved head `fe45d4f07`. `git range-diff 47d573dca..cac01b826 origin/main..fe45d4f07` shows only context shifts around the `docs` additions.
- `bun run hooks:parity` — 17 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio warnings only)
- `test_changed` (AKROGON_BASE=d842da121, parity + contracts) — pass
- `bun run hooks:typecheck` — clean
- `bun run hooks:selftest` — 1538 pass, 0 fail (101 files)
- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — 29 pass, 0 fail
- `bun test ./.claude/hooks/tests/skill-registry.test.ts` — 5 pass, 0 fail (merged docs + batchReads cases)
