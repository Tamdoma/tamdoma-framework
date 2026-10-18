# Review A: typed-entry-refusal

Base `916a0e59b` → reviewed head `4b4495488` (plus `96edc7a12`, a test-header comment-only commit). `debate: no` — no positions/rebuttals expected.

## Diff vs plan

- `typed-entry.ts` — matches D2/D3/D4/D5/D7: `{decision:'block'}` on stdout + exit 0, alias-aware lookup (`resolveSkillAlias` + `nameMap`, equivalent to the design's `getSkillByExactName`), pass-through for non-handoff/absent skills, warn+allow on unreadable stdin.
- `settings.json` — `UserPromptExpansion` key, no matcher, correct command path (JSON validated; probe `project/settings.json` shape).
- `hook-syntax.test.ts` — hook added to `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS` as D6 requires.
- `typed-entry.test.ts` — planned tests, all five green on the implemented head; the plan.synthesis red (`Module not found`) is recorded in plan.md.

## Verification evidence

- `bun test ./.claude/hooks/tests/typed-entry.test.ts`: 5/5 pass (`check typed-entry: 0`, `implementation/check-typed-entry-1792267179324-506894.log`).
- `bun test ./.claude/hooks/tests/hook-syntax.test.ts`: 29/29 pass (`check hook-syntax: 0`, `implementation/check-hook-syntax-1792267182382-510742.log`).
- `bun run hooks:typecheck`: clean (`check hooks-typecheck: 0`, `implementation/check-hooks-typecheck-1792267190459-516265.log`).
- `akrogon verify`: green on `4b4495488` (`implementation/check-cheap-1792267241955-545815.log`). The later commit `96edc7a12` changes only a test-header comment.
- Manual spawn on the committed head: `/write-content` and alias `/admin-pbn-network-teardown` produce the block JSON + exit 0; `/admin-apply-framework-update` (positional) exits 0 with no output — reproduced the consumer-visible behavior, not just the test.

## Docs/index check

No `AREA.md` or doc claims an inventory of registered hooks; `.claude/hooks/README.md` "Adding New Hooks" asks for settings.json + CRITICAL_HOOKS registration, both done. No documented behavior changed elsewhere — one line: no doc needed edits.

## Findings

None at Fix level. Criteria map: DC1 proven by the name+alias block tests and live spawn; DC2 by the three pass cases. The hook is writeless (no record/window) as the design excludes.

Nits held: none worth recording.

## Verdict

`ready` — implementation matches plan D1–D7, both done-criteria proven at the real boundary, verify green, clean worktree.
