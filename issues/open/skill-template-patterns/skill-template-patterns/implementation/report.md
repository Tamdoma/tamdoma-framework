# Implementation report: skill-template-patterns (slot A, implement)

Base: `72abc1ff8d5b30cdae4d7e102cf7adc85553251a` (origin/main at implement; refreshed once — rebase from `4f9efde11d` moved the branch, prior head `bb122b2b0e`/`6feb2211ba`, new head `bba329765`).
Head: `bba32976599cf98c54086a780ffd102b08ea8492`. Mode: serial-solo, no workers.

## Changed files

- `.claude/skills/_template/SKILL.md` — commented `unit_execution` example block replaced by a comment pointer naming `arch-create-wireframe` (workspace-context lane) and `design-create-mockup` (`[output_path]` lane), with `unit-execution-lanes.test.ts` as the checker; the `deliverable_path OR deliverable_dir` outputs line collapsed to `deliverable_dir` only.
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — live frontmatter `unit_execution:` block replaced by `#` pointer comments inside the frontmatter (D2); `deliverable_path` outputs line collapsed to `deliverable_dir`. `context_loading`, `parallelizable`, the `parallel_mode` alternative note kept.
- `.claude/skills/meta-create-skill/kit/skill-template.md` — `deliverable_path` removed at both sites (outputs list line, deliverable-location sentence).
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — fenced `unit_execution:` example replaced by `#` pointer comments inside the same yaml fence (D3); `deliverable_path` outputs line collapsed. `context_loading.targets.subroutines` and the `parallelizable` rule kept.
- `learnings/LESSONS.md` — the 2026-09-14 template-path-convention-drift line removed.
- `learnings/history/2026-09-14-template-path-convention-drift.md` — appended `Applied 2026-11-18 by 7e7c1333e9: authoring templates point at live unit_execution patterns instead of copying them` (hash pinned to the rebased commit `7e7c1333e9`; the pre-rebase `bb122b2b0e` was rewritten by the refresh, corrected in `bba329765`).

Commits: `7e7c1333e9` (four template files + LESSONS removal), `f54f7f6a1a` (history Applied line), `bba329765` (Applied hash repin after rebase).

## Done-criterion proofs

1. **Pointers replace copied patterns; no `deliverable_path` teaching.**
   - `grep -nE "spec_path_pattern|manifest_path_pattern|batch_assignments_pattern|deliverable_path"` over the four files → empty output, grep exit 1 (run wrapped so the empty-match exit maps to pass): `check grep-absent: 0` — `implementation/check-grep-absent-1795006123143-1549374.log`.
   - Pointer presence: both `arch-create-wireframe` and `design-create-mockup` found in each of the three `unit_execution` surfaces (the remaining template-side matches are the pre-existing `name:` example comments): `check grep-pointers: 0` — `implementation/check-grep-pointers-1795006126826-1550086.log`.
   - Changed sections left for the reviewing seat to read.
2. **Pointed skills pass the lane check; skill shapes stay valid.**
   - `bun test --isolate ./.claude/hooks/tests/unit-execution-lanes.test.ts`: 7 pass 0 fail including `unit_execution lanes allow: arch-create-wireframe` and `design-create-mockup`: `check lanes-head: 0` — `implementation/check-lanes-head-1795006130069-1550561.log`.
   - `bun run skills:scan`: `compliant=98 exempt=0 failures=0`: `check scan-head: 0` — `implementation/check-scan-head-1795006131718-1550694.log`.
3. **Lesson stopped.**
   - `git --no-pager diff 72abc1ff8d...HEAD -- learnings/` shows the LESSONS.md line removed and the Applied line appended: `check learnings-diff: 0` — `implementation/check-learnings-diff-1795006134007-1550958.log`.

## Checks

- `akrogon verify` on head `bba329765` (fresh checkout, `framework:verify:cheap`): **green** — `verify leaf bba32976599cf98c54086a780ffd102b08ea8492: green`.

## Known limitations

- Templates now point at live skills rather than copy patterns; no scraper extends the lane test to templates (locked design, foreclosed E dissent).
- Other skill docs outside the owned list still carry `deliverable_path` mentions in live SKILL.md files (e.g., `arch-design-landing-wireframe`, `design-create-design-system`); out of scope per design's `Owned:` list.
- `bun install` ran in this worktree for the lane test/verify machinery; not part of the diff.

## Grants, env, blockers

No grants used (no paid/live/outside calls). `env_names: []`. No operator blockers. No test commits — the leaf adds no tests (plan D6); no `Test-Change:` trailer applies.
