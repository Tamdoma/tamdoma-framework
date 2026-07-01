# Deferred-Findings Ledger — polish-hooks-pipeline

Operator-rule violations embedded in current behavior. Per the plan's Non-Goals, none of these are fixed in this leaf; each needs its own issue if the behavior is ever to change.

1. **`index.ts:48` / `index.ts:245` fail-open exits** — the Write/Edit hook entry (`.claude/hooks/index.ts`, out of this leaf's edit scope) allows the event on stdin-parse failure and on unexpected errors. Fail-open on the hot enforcement entry is a policy decision, not an accident, but it violates the no-fallback operator rule.
2. **Unlogged null state-machine load** — `validate-state-transition.ts` `loadStateMachine()` returns `null` on any read/parse failure with no emit; downstream treats it as "no state machine, allow". Silent catch violating operator rules 2–3.
3. **Tool-registry silent fallback** — `getSkillByName`-style registry lookups fail soft (e.g. `pretool-skill.ts:31-33` allows non-framework skills without enforcement when the registry misses); a registry load failure is indistinguishable from "not a framework skill".
4. **YAML misparse correction** — the four `js-yaml` fallback parsers in `validation/` (see artifacts/yaml-fallback-drift-evidence.md) have four drifted misparse semantics (numbers/quotes handled in one copy only; one copy is a structure check that isn't a parser). Correcting any of them changes fallback-mode validation outcomes; dedup and correction both deferred.
5. **Default-export coupling** — `posttool-task.ts` and `posttool-skill.ts` import `drainQueue` from `../../workflow/scripts/git-executor` — a runtime dependency from hooks into workflow scripts; additionally the `drainAndExitAllow` helper duplication in both files is frozen in place by `test-hook-runtime-overhead.ts:85-103` (asserts the definition and try/catch body exist in each file), so the planned posttool-core homing is deferred with that test as evidence.
6. **Skill-prefix multi-site list** — the `admin|arch|cast|design|dev|improve|meta|test|write` prefix alternation is duplicated across sites (`posttool-task.ts:47` SKILL_PREFIX_PATTERN, `validation/skill-naming.ts`, plus scanner and infrastructure copies outside this leaf); consolidating requires a cross-leaf home.
7. **Cross-leaf `escapeRegex` triple** — beyond the two in-leaf copies (`validate-spec-path.ts:35`, `validate-orchestrator-work.ts:60`, consolidated in this leaf), at least one more copy lives outside the six-folder scope (infrastructure/workflow scripts); full consolidation is cross-leaf work.

## Additional instances surfaced during the polish pass (same families, preserved as-is)

- `validate-tool-budget.ts` — `loadToolRegistry` and `getSkillBudget` silent-catch to empty registry / default budget (family 3).
- `validate-yaml-frontmatter.ts` — `loadSchema`/`getSchemaVersion` silently return null / `'1.0.0'` on read or parse errors (family 2/3).
- `validate-phase-sequence.ts` — `findStateFile` silent catch fall-through; allows on unparseable state file or unloadable blueprint (family 2).
- `validate-handoff-schema.ts` ~1075/~1119 — manifest load failures warn and skip enforcement; verified-inputs registry catch silently skips (family 3).
- `validate-body-blocks.ts` `hasBodyBlock` — the g-flagged `codeBlock` pattern is `.test()`ed without a lastIndex reset before the loop that resets the other patterns: latent cross-call state bug; fixing changes observable behavior, so preserved and deferred.
- `verify-astro-checksums.ts` — `hashFile` null-sentinel catch-all, `loadRegistry` silent fresh-registry fallback, unvalidated `JSON.parse` cast, `currentHash!` TOCTOU assertion (family 2/3).
- `.spec`-leakage into `hooks:parity`: a leftover gitignored `.spec/orchestrator/state.md` from earlier test runs makes `test-enforcement-parity` fail 6 cases (reproduces on main); test-infrastructure isolation gap belonging to the polish-hooks-tests leaf.
