# Review B — injector-and-routes

Base: `d9116efc8f2dc75cb71a3548e7c003942f24685f` · Reviewed head: `f331fcbec` · Verdict: **ready**

## Verification evidence

- `bun --preload spec-sandbox-preload .claude/hooks/tests/test-inject-context.ts` → 7 passed, 0 failed (ran during implementation; re-verified file is wired into `hooks:selftest` in `package.json`).
- `bun run hooks:parity` → 34 passed, 0 failed.
- `bun run contracts:verify` → ok (warnings pre-existing on base).
- `bun run hooks:selftest` → 2 failures (`phase-actor`: `expected "user", got "system"` on local-business-website). Verified identical on clean base via `git stash` — pre-existing, not introduced by this diff.
- `replay-injection.sh dev-build-astro .temp/inj-test/handoff.json` → declared = injected, MATCH.
- Scripted sweep: every `routes:` entry across all 41 skills resolves to an existing `subroutines/` file (flat `.md` or nested `/SKILL.md`); every skill with `subroutines/` has `routes:` with `default`.
- `grep -c '^!`'` = 2 on all 69 covered SKILL.md + `_template`; `_shared`/`_principles` correctly excluded (no SKILL.md there anyway).
- AREA.md path check: all 11 paths named in `.claude/skills/AREA.md` exist from repo root.

## Criteria check

1. Injector resolves root from `import.meta.dir`, route chain argv→blueprint `route:`→`default`, sections `---`-separated, missing file exits non-zero with path — verified by tests + live runs.
2. Consumer diffs handled: `handoff.subroutines` → `routes:`; workspace map → prefix-derived principles; `libraries.required` fallback retained.
3. `routes:` documented in schema, `skill-shape-contract.md#named-routes`, `_template`; `default` on all 41 skills.
4. Two `!` lines everywhere required; `git rev-parse` root, no `CLAUDE_PROJECT_DIR`.
5. `replay-injection.sh` prints declared vs injected — verified MATCH.
6. Test wired into `hooks:selftest`, asserts sections, missing-file error, library scoping (arch-create-ia: route-mapped in, `targets.full`-only out).
7. Checks: parity + contracts green; selftest red only on pre-existing base failures.

## Findings

Nits (none blocking):

- **N1** — Injector does not verify the blueprint phase's `skill:` equals the invoked skill; a mismatched handoff resolves that phase's `route:` anyway. Phase-skill consistency is the validator's job (handoff-contract-slim), so this is defense-in-depth only.
- **N2** — `cat` `!` line handles marker-rooted and repo-relative `$ARGUMENTS` but not a native absolute path. Already flagged to orchestrator-docs-skill-lane in the plan's open limitation.
- **N3** — `test-audit-journey-strategy` `default: []` is intentional (scope-dispatched skill; every blueprint phase names a scope-mapped route). Correct per contract, noted so it isn't read as a gap.
- **N4** — `test-verify` `default` is the 4-item render list (most common blueprint usage); other verify sets are named routes. Reasonable best-fit per the contract's `default` rule.
- **N5** — Delegated mode was configured but subagent spawn failed (no devin API key); B implemented inline. Process deviation, no code impact.

No Fix findings: no wrong behavior, broken contract, or reproducible defect found. Tests compare against acceptance criteria, not prose.
