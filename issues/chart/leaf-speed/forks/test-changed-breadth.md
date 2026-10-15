# test:changed breadth

## Question
When a leaf changes a shared doc or helper, `bun run test:changed` (`.claude/workflow/scripts/run-test-changed.ts`) selects all 138 scripts. What should it run instead, and what keeps it from missing a test the change can break?

### Carries
- Shared fix-order 1a.
- (C map) `test:changed` often selects everything, so for those leaves it adds a second near-full run beside `cheap` and `selftest`.
- (B map) shared hooks need explicit consumer coverage before the selector narrows.
- Merge still runs full `framework:verify` once.

## Findings
Research: better-than-training, `.claude/workflow/scripts/run-test-changed.ts:68-72,104-125` read 2026-10-12; B replay (`slots/final-check-B.md`).
- (B) Replaying today's selector on 143 leaves merged Oct 1 to 12: 125 (87%) select all 138 scripts. 23 of 26 high-confidence ranges select all. Top triggers: root `package.json` 48 leaves, `.claude/hooks/checksums.json` 30, `.claude/workflow/scripts/contracts-verify.ts` 13, `.claude/skills/_shared/scripts/batch-lane.ts` 10, `.claude/docs/validation.md` 11, workspace blueprints 19 each.
- (C) Folder-level ownership cannot keep an entry from hiding a test: any path under an owned folder counts as known, and a shared-helper folder mapped to today's consumers also hides sibling helpers and future consumers.

## Taken
Operator 2026-10-12: `1a | 2a | 3a` (2a for this fork).

Skip list for paths no test reads, plus mappings from shared files to the scripts that use them. Anything unmapped still selects all. Binding (C): entries for shared code are file-level, and a check recomputes each script's actual references so a changed file a script reads but no entry maps selects that script or all; folder entries alone do not meet the "cannot silently hide a test" promise. Merge keeps one full `framework:verify`. Reason: 87% of leaves run all 138 today. Foreclosed: 2b skip at leaf, 2c keep.
