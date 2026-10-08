# Sub-brief 1 — Gate file route binding + route map (plan U1, decisions D1-D4, D9)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u1`

## 1. Goal

Bind `.claude/skills/dev-build-astro/verification-gates.json` to dev-build-astro route names (plan D1, D2, D3, D4) and update the dev-build-astro route map so `build-verify` carries the post-build gate subroutine (D9).

## 2. Numbered acceptance criteria

1. Every gate entry in `dev-build-astro/verification-gates.json` carries `routes: ["default", "build-verify", "page-assembly-finalize"]` and no `phases`/`phase` key.
2. `architecture-compliance`, `sitemap-shape`, `consent-lifecycle`, `schema-conformance` additionally carry `"enabled": false`. Every other entry omits `enabled` or sets it `true` (omit it — absent means enabled).
3. The `mockup-prefix` entry is removed entirely from `verification-gates.json`. File order otherwise unchanged: `composition-coverage` stays before `architecture-compliance`.
4. `dev-build-astro/SKILL.md` routes map: `build-verify: [phases/build-verify, phases/post-build-gate]`. No other route changes.
5. `.claude/hooks/tests/verification-gates.test.ts`: the test at line ~345 `verification-gates.json uses phases array (not phase string)` is rewritten to assert the new shape: every dev-build-astro gate carries a `routes` array (all members among the SKILL.md routes keys), carries no `phases`/`phase` key, and `mockup-prefix` is absent. All other tests in that file stay untouched except one fixture edit (criterion 7).
7. The `runDesignSystemGatePhase` fixture handoff (~line 91, `inputs: { output_path: outputPath }`) must additionally bind `design_system_path: outputPath` (the wildcard `token-contrast` gate's third arg). Reason: U3 deletes the hook's silent empty-arg filter, so the wildcard gate would fail `GATE_INPUT_UNBOUND` and that test would stay red. The `token-contrast` script treats its positional candidates as "first existing file wins" — verify binding `design_system_path` to `outputPath` keeps the test's expected `Gate "token-contrast" passed` outcomes (it passes vacuously when no tokens file exists); check the verifier's argv handling at `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts:280-300` and pick the smallest input value that preserves the asserted behavior.
6. `dev-build-astro/SKILL.md` "Final Verification" sentence (:456) updated: `build-verify` route carries `phases/post-build-gate` after `phases/build-verify`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` — the file being rebound (16 entries today).
- `.claude/skills/dev-build-astro/SKILL.md` lines 255-302 (routes map), line ~456 (Final Verification sentence).
- `.claude/hooks/tests/verification-gates.test.ts` lines 340-356 — the test you rewrite; lines 357-375 (`runDesignSystemGatePhase`) show the style.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `verification-gates.json`: per entry, replace `"phases": ["development"]` with `"routes": ["default", "build-verify", "page-assembly-finalize"]`; add `"enabled": false` to the four named gates; delete the `mockup-prefix` object. Keep every other field byte-stable (args, script, timeout_ms, description). Keep the top-level `$schema`/`skill`.
- `SKILL.md`: `build-verify: [phases/build-verify]` → `build-verify: [phases/build-verify, phases/post-build-gate]` in the `routes:` frontmatter map; adjust the Final Verification sentence to say both build routes end with `phases/post-build-gate` after `phases/build-verify` (default runs the full pipeline in `phases/whole-skill-default`, which already ends in the gate; check what it actually says today — the sentence names per-route gates; keep it truthful to the new map).
- `verification-gates.test.ts`: rewrite only the one test; keep imports and harness.

Owned paths (this unit only): the three files above. Lands first: none. Shared test resources: none. Consumes nothing from other units.

## 5. Do-not, reasons and exceptions

- Do not edit `skill-completion.ts`, `contracts-verify.ts`, `post-build-gate.md`, `dist-dir.js`, or any other skill's `verification-gates.json` — owned by U2/U3/U4 or out of scope; the hook still passes `phases`-matching for other skills in this wave.
- Do not reorder gates or change args — file order is the execution order contract (composition coverage before architecture).
- Do not add `enabled: true` explicitly — absent means enabled; extra keys create a second source of truth.
- Do not touch tests other than the two named changes — the rest assert other skills' phase binding which stays.
- A conflicting requirement is a mismatch report back to A with evidence, never scope drift; the exception is a revised brief from A.

Reasons restated: parallel workers own disjoint paths; ordering and arg stability are the contract; silent skips were the original bug.

## 6. Ordered steps

1. `bun install` in the worktree (deps are not vendored).
2. Rewrite `verification-gates.json` per section 4 (criterion 1-3).
3. Edit `SKILL.md` route map + Final Verification sentence (criteria 4, 6).
4. Rewrite the one test in `verification-gates.test.ts` (criterion 5).
5. Run `bun test ./.claude/hooks/tests/verification-gates.test.ts` — expect the rewritten test and the satellite runner test green (in your worktree the hook still has the old silent-drop, so `token-contrast` passes either way; the fixture edit is forward-compat for U3).
6. Deliberate-break evidence for the new assertion: temporarily add a fake route name to the SKILL.md-undeclared set in one gate entry (or point the test at a wrong expectation), observe the test go red, revert. Paste both observations.
7. Commit with message `feat(gate-route-binding): bind dev-build-astro gates to route names (U1)`; this commit changes `verification-gates.test.ts` (an existing test file matched by the test-file rule) — end the message with the trailer `Test-Change: .claude/hooks/tests/verification-gates.test.ts rewrote phases-array assertion for routes binding; brief criterion 5`. Return the commit id.

Advisory size: 3 files, under ~30 turns.

## 7. Commands

Changed-test command: `cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u1 && AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity && bun run contracts:verify`

If `contracts:verify` fails only on findings that the gate list check doesn't exist yet (U2 runs in parallel), that is expected — report it as such. `hooks:parity` must pass.

## 8. Done-when, evidence and report

All six criteria, `verification-gates.test.ts` green, commit id returned. Report pastes the test output and the deliberate-break observation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
