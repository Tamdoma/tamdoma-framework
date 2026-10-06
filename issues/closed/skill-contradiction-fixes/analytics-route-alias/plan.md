# Plan: analytics-route-alias (C9)

Row C9: `default` and `plan` routes of `.claude/skills/arch-create-analytics-config/SKILL.md` list identical subroutines. Classify true (conflicting meaning) or look-alike (alias), fix in one commit only if true.

## Decisions

- D1: Evidence-first per the locked design. Code and blueprint dispatch decide before any judge; a judge agent runs only if the second agent rejects on "no evidence". The second agent is required either way (done-criterion 1); neither second agent nor judge proposed the row.
- D2: Verdict driver is dispatch behavior, not intent guessing. `resolveRouteEntries` (`subroutine-registry.ts:155-166`) does exact-key lookup with no fallback, and `inject-context.ts` documents "No implicit default route", so `default` is reachable only by an explicit `route: default`.
- D3: Expected outcome is look-alike, no file changes. Both lists are byte-identical, created together in `e4c2ee9ef`; blueprints dispatch the plan phase as `route: plan` (`8803fbefb`, replacing inline `subroutines:`); `inputs.mode` default is `plan`; the contracts test pins `execute`, `preflight` and offer-import routes only, never `default` or `plan`. Nothing shows a missing step, and identical lists cannot state conflicting steps.
- D4: `default` is never deleted. Dead-text retention (K4, round 5): no test requires it absent, so even if the second agent calls it dead it stays, recorded for K11 in the implementation report.
- D5: No test, fixture or byte-stable text changes. This row is prose-versus-prose; proof is the row record plus existing checks (design: no vanity tests). The K4 two-direction proof does not apply.
- D6: If classified true, the fix is one commit on `SKILL.md` only: the route whose step list is contradicted by dispatch evidence is corrected to the evidenced list (blueprint phases and `mode` semantics are the evidence). `k4-policy:`/`k4-tie:` prefixes apply only to no-evidence rows; an evidenced fix is a plain one-commit fix.

## Read-first

- `.claude/skills/arch-create-analytics-config/SKILL.md` — `routes:` block, `default` at ~157-161, `plan` at ~162-166.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — route expectations (lines 71-203); no assertion touches `default`/`plan`.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries`, lines 155-166.
- `.claude/skills/_shared/scripts/inject-context.ts` — route resolution, lines 9-11.
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` — `analytics-config` phase, `route: plan`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `analytics-config` phase, `route: plan`.
- `.claude/workspaces/global/blueprints/_template.md` — `route: default` convention for other skills.
- Leaf `design.md` — row rules, dead-text retention, proof commands.

## Interfaces used (read-only)

- `resolveRouteEntries(skillName, { route })` → exact-key entries from the skill `routes:` map.
- Blueprint frontmatter `phases[].route` — the dispatch key.
- `git log -S`/`git show` for route introduction history.

## Waves

### Wave 1 — U1 classify-and-record (slot implement worker, separate subagents for second agent and any judge)

- Owns: leaf artifact `implementation-report.md` (under the leaf folder). No worktree paths.
- Steps: quote both route lists verbatim; collect the D2 evidence (resolveRouteEntries lookup, inject-context line, every `analytics-config` blueprint phase route, contracts-test absence of `default`/`plan` assertions, `e4c2ee9ef`/`8803fbefb` history); second agent re-checks the evidence blind and accepts or rejects with a typed reason (breaks a named reader / not the same case / real tie); on real tie apply the count rule from round 6.
- Run the design proof commands at base commit and record results in the report.
- Record the C9 row: class, evidence or judge decision, accepting second agent, K11 dead-text note for `default` if it proves unreachable.

### Wave 2 — U2 apply-outcome (depends on U1 verdict)

- Owns (only if verdict is true): `.claude/skills/arch-create-analytics-config/SKILL.md` `routes:` block.
- If look-alike: no file changes; verify `git status --porcelain` clean and append verdict + outcome to the report.
- If true: one commit containing every occurrence of the fix; append commit hash and head proof-command results to the report.

## Done-criteria → proof map

1. Report records C9 class, both route lists quoted, evidence cited, accepting second agent.
   - Proof: `implementation-report.md` exists in the leaf folder and contains both quoted lists, a verdict line and a named accepting agent. Catches: unrecorded or unsupported verdict. Size: seconds. Rerun: on any report edit.
2. Look-alike path: `git -C <worktree> status --porcelain` empty; `git diff BASE..HEAD -- .claude/skills/arch-create-analytics-config/` empty. Catches: an accidental edit on a look-alike verdict. Size: seconds. Rerun: after U2.
   True path: `git show` the single fix commit touches only the `routes:` block; both routes no longer state conflicting lists. Catches: multi-commit or out-of-scope diff. Size: seconds. Rerun: after the fix commit.
3. Design proof commands pass at head (run at base first, results recorded): `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, `bun run test:consent-jurisdiction`, `bun run test:analytics-selftest-aggregation`, `bun run test:offer-tracking`, `bun test ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts`. Catches: regression to skill contracts or unrelated blocking checks. Size: minutes (hooks:selftest is the full hooks suite). Rerun: after any fix commit; a check already red at base is recorded, not fixed.

## Acceptance criteria

- C9 verdict is look-alike (expected) or true, with the second agent's acceptance on file; both route lists quoted verbatim in the report.
- If look-alike: zero worktree diff. If true: exactly one commit, scoped to the routes block, with every occurrence fixed.
- All design proof commands pass at head, or any failure is proven red at base and recorded.

## Open limitations

- Whether `default` is an intended alias or merely unreachable convention text cannot be distinguished from call sites; identical lists make the question moot for behavior, and dead-text retention covers either reading. The report records this as the K11 note.

## Docs affected

None. SKILL.md is the only touched surface; checked docs (`analytics-tracking.md`, `llm-context.md`, `naming-convention.md`, `_template.md`, `context-loading-coverage.md`, `_shared/subroutines/README.md`) carry no claim pinning these route names.

## Credentials

None required; `akrogon status` shows no `Missing:` lines, and the design declares no secrets are read.
