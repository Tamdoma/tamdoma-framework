# Sub-brief 2 — contracts:verify gate-route check (plan U2, decisions D1, D7)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u2`

## 1. Goal

Add a static check to `.claude/workflow/scripts/contracts-verify.ts` so `bun run contracts:verify` refuses a gate list naming a route the skill does not declare, and refuses an entry carrying both binding kinds (plan D7). Renaming a route without updating `verification-gates.json` must fail at check time.

## 2. Numbered acceptance criteria

1. For every `.claude/skills/<skill>/verification-gates.json`, each gate entry carrying `routes` must name only keys present in that skill's `SKILL.md` `routes:` frontmatter map. A violation produces a finding naming the skill, gate id, and offending route.
2. An entry carrying `routes` together with `phases` or `phase` produces a finding (binding keys are exclusive).
3. `routes` present but not an array of strings, or an empty array, produces a finding.
4. Findings make `contracts:verify` exit nonzero and print each finding; a clean tree prints `contracts: ok`.
5. Entries without `routes` (legacy `phases`/`phase` bindings on other skills) produce no findings — today's other four gate files stay clean.
6. New test cases in `.claude/hooks/tests/contracts-verify.test.ts` prove 1, 2 and 5 on `setupFixture` trees (existing pattern at that file's top), and the current repo tree produces zero new findings.

## 3. Read-first list

- `.claude/workflow/scripts/contracts-verify.ts` — `checkSkillFrontmatter` (:290) is the pattern to copy; findings flow through `verifyContracts(root)` into `ContractsReport` and `toExitCode`. Decide where findings live: folding them into the existing `skillFrontmatter` channel (string lines, prefixed by the gates file path) is the smallest diff; a new report field requires plumbing `toExitCode` and `runCli`. Prefer folding unless a test convention forbids it.
- `.claude/hooks/tests/contracts-verify.test.ts` — `setupFixture`/`verifyContracts(root)` pattern; see how existing findings are asserted.
- `.claude/hooks/infrastructure/skill-registry.ts` — how `routes:` frontmatter is parsed if you need the same shape; simplest is extracting `routes:` keys via `extractFrontmatter` already imported in contracts-verify.
- `.claude/skills/dev-build-astro/verification-gates.json` — will carry `routes` after U1 lands; your check must be valid for both old (`phases`) and new (`routes`) shapes since your worktree has the old file.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `contracts-verify.ts`: one new check function (e.g. `collectVerificationGateFindings(root)`), walking `.claude/skills/*/verification-gates.json`, parsing each SKILL.md frontmatter `routes` map keys, emitting finding strings like `<relpath>: gate "<id>" names route "<r>" not declared in <skill> routes` / `gate "<id>" carries both routes and phases bindings` / `gate "<id>" routes must be a non-empty string array`. Wire into the report+exit path.
- `contracts-verify.test.ts`: add cases — (a) fixture skill with routes map `{build: [...], fix: [...]}` and gates file `routes: ["build"]` → clean; (b) `routes: ["renamed"]` → one finding naming the route; (c) entry with both `routes` and `phases` → finding; (d) legacy `phases`-only entry → clean. Fixture trees need `SKILL.md` frontmatter + `verification-gates.json`; mimic existing fixtures for required fields (check what `checkSkillFrontmatter` needs to stay silent on your fixture).

Owned paths: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/contracts-verify.test.ts`. Lands first: none. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not edit `verification-gates.json` files, `skill-completion.ts`, `post-build-gate.md` or SKILL.md files — owned by U1/U3/U4.
- Do not add a JSON schema file or a new report channel unless the existing channel cannot hold these findings (folding into `skillFrontmatter` is sanctioned).
- Do not weaken or delete existing checks/fixtures.
- A conflicting requirement is a mismatch report back to A with evidence; the exception is a revised brief from A.

Reasons restated: disjoint ownership across a parallel wave; smallest diff through the existing findings channel; no silent regressions.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Write the failing test cases in `contracts-verify.test.ts` (red).
3. Implement the check in `contracts-verify.ts` (green).
4. Run `bun test ./.claude/hooks/tests/contracts-verify.test.ts`.
5. Run `bun .claude/workflow/scripts/contracts-verify.ts` on the real tree — expect zero gate-route findings (your worktree still has `phases`-bound dev-build-astro gates; no routes entries exist yet, so the check is a no-op here — confirm no crash and no false findings).
6. Deliberate-break evidence: point one fixture assertion at a wrong expectation (or add a bogus route to a positive fixture), observe red, revert.
7. Commit `feat(gate-route-binding): contracts check for gate route declarations (U2)` with trailer `Test-Change: .claude/hooks/tests/contracts-verify.test.ts added gate-route findings cases; no existing expectation changed`. Return the commit id.

Advisory size: 2 files, under ~25 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u2 && AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity && bun run contracts:verify`

`bun run contracts:verify` on this worktree exercises your changed code against the real tree.

## 8. Done-when, evidence and report

All six criteria, both commands green, commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
