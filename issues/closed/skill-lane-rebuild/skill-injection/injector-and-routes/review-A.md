# Review A: injector-and-routes

Base: `d9116efc8f2dc75cb71a3548e7c003942f24685f` · Reviewed head: `f331fcbec` (1 commit, 76 files, +1429/−1)

## Verification evidence

- `test-inject-context.ts` run directly: 7 passed, 0 failed.
- `bun run hooks:parity`: 34 passed, 0 failed.
- `bun run contracts:verify`: ok (warnings pre-existing, unrelated `outputs_written` shape).
- `test-phase-actor.ts` on HEAD: 2 failed; checked out base content and reran: same 2 failures — pre-existing, not this diff. Worktree restored clean.
- Route integrity: scripted check over all skills — 297 route entries, 0 missing subroutine files; every `subroutines/` skill has `routes:` with `default`; no skill without `subroutines/` gained `routes:`.
- `!` block coverage: all 68 non-underscore SKILL.md + `_template` carry exactly 2 `!` lines, placed immediately after frontmatter close; `_shared`/`_principles` untouched; `_fixtures` has no SKILL.md.
- `replay-injection.sh dev-build-astro <handoff>`: declared = injected, MATCH.
- AREA.md: all 11 named paths exist from repo root.
- `test-audit-journey-strategy` `default: []` verified legitimate — its SKILL.md is a scope-dispatch table that local-plans at runtime (Step 2), matching plan D6's empty-allowed case.

## Findings

### Fix

**F1 — `replay-injection.sh` signature breaks the specified interface.** Brief criterion 5 and plan D11 both specify `replay-injection.sh <handoff>`; the script requires `<skill-name> <handoff-path> [route-name]` and exits with a usage error when called as specified (verified: `replay-injection.sh .temp/inj-review/handoff.json` → usage error). The handoff JSON carries `skill`, so the fix is one `jq`/`bun` line deriving the skill from the handoff — no new information is needed. The documented interface must work as written.

### Nits

**N1 — Criterion 6 names `dev-build-astro`; the test asserts on `arch-create-ia`.** The route-mapped-libraries assertion (always + route libs, not `targets.full`) is exercised on `arch-create-ia` instead. Same code path, intent covered, and `dev-build-astro`'s default maps to the full set anyway — but the criterion's literal subject is untested.

**N2 — Criterion 2's leaf-log record is partial.** The report names the filename-scan blueprint lookup and prefix-derived principles but does not explicitly record the three named differences (route input vs `handoff.subroutines`, workspace→principles map vs `_principles/`, flat `libraries.required` fallback). The handling is verifiable in code; the record is thin.

## Notes for the record

- The `!` line omits the route name, deviating from brief criterion 4's literal text. This is the locked design-vs-brief conflict recorded in plan D1 — design wins, noted for review, not a finding.
- `hooks:selftest` exits 1 on this branch and identically on base (2 phase-actor failures on `local-business-website`). Criterion 7's "all exit 0" is not met on either commit; the report discloses it. Not attributable to this diff — flagging so the merge decision knows the gate is red at base.
- Open limitation stands: `cat` line does not handle native absolute `$ARGUMENTS`; `$ARGUMENTS` shape is pinned by orchestrator-docs-skill-lane.

## Verdict

**fix** — F1 is a broken specified interface; N1/N2 are non-blocking.

---

## Re-check after check.fix (head `03626d459`)

Repair diff: `replay-injection.sh` + `test-inject-context.ts` only.

- **F1 confirmed fixed.** `replay-injection.sh <handoff>` now derives the skill from `handoff.skill` via bun, errors clearly when the handoff or SKILL.md is missing, and runs end to end: `replay-injection.sh .temp/inj-review/handoff.json` → declared = injected, MATCH. The added `echo` between `!` outputs prevents header concatenation — a small correctness improvement, not a defect vector.
- **N1 confirmed fixed.** New test asserts `dev-build-astro` `default` prints exactly the 13-library set (always + `whole-skill-default` mapped), matching criterion 6's literal subject. 8 passed, 0 failed.
- **N2 unchanged** — leaf-log record still thin; remains a nit.
- No new defects introduced by the repair.

**Re-check verdict: nits** — F1 resolved, N1 resolved, N2 stands as the only remaining nit.

---

## Merge-phase check failure (rebase onto `becf2a1a3` = `origin/main` after skill-frontmatter-sweep)

Rebase conflicts resolved (same-line index: kept `lane:` + `routes:` in `skill.schema.yaml`; kept `routes:` minus `disable-model-invocation` in `admin-satellite-network-decommission`). Post-rebase checks: `hooks:parity` 34/0, `contracts:verify` ok, `test-inject-context` 8/0.

`hooks:selftest` fails on `test-scan-skill-shape.ts`:

```
[FAIL] T-LIVE function-level integration is clean and records migrated skill shape
  Expected live exit 0, got 1 with 1 violations and 0 shape findings
[FAIL] T-LIVE-CLI emits JSON and human output
  Expected JSON CLI exit 0, got 1
```

Root cause verified: `scan-skill-shape.ts --json` reports `write-content` SKILL.md at 506 lines vs `HARD_THRESHOLD = 500`. On base `becf2a1a3` the file is 484 lines; this leaf's `routes:` block (14 lines) + `!` block (8 lines) pushed it over. The earlier phase-actor failures are gone — the sweep's base fixed them.

Repair options for B: (a) compact the `routes:` block to YAML flow style (`default: [prep/init-manifest, ...]`) saving ~10 lines; (b) dedupe the seven identical `variants` blocks (each repeats the same 3 required keys, differing only in `when.subroutines`) — bigger win but wider diff; (c) trim body prose. Option (a) is the smallest correct fix. No tracker exemption: T-LIVE asserts `exempt_via === null` for all skills.

## Re-check 2 after check.fix (head `a0a87fb8f`)

Repair diff: `write-content/SKILL.md` routes block to flow style (option a) + `test-inject-context.ts` registered in `SANCTIONED_ADDITIONS` of `test-hooks-selftest-sandbox-wiring.ts` (a registration the original diff missed — good catch by B).

- Size defect confirmed fixed: `write-content` now 496 lines; `test-scan-skill-shape` 52/0 pass; `scan-skill-shape.ts --json` reports zero violations.
- Flow-style `routes:` parses identically (verified via js-yaml: same map, same order).
- Full `hooks:selftest` on repaired head: exit 0 — the sweep's base also cleared the earlier phase-actor failures, so criterion 7 is now genuinely met.
- No new defects introduced.

**Re-check 2 verdict: nits** — merge-phase defect resolved; N2 remains the only standing nit.
