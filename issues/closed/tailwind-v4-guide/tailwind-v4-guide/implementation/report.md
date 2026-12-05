# Implementation report: tailwind-v4-guide

Serial-solo run (every wave in plan.md holds exactly one unit): A implemented the leaf itself, no workers, no sub-briefs. Waves 1–2 landed during plan.synthesis; waves 3–5 in this pass.

## Base and head

- Base (`AKROGON_BASE`, branch point on origin/main): `7277b65be1ffdb5cb8b733a1c30cdd056581e400`
- Committed head: `48bf91ea16dfbec05003ed25434d6621f5219825`
- Refresh at implement start: fetched origin, `origin/main` unchanged at `7277b65be1` — no rebase needed, branch already on current base. Second refresh after the final commit: same, `Current branch tailwind-v4-guide is up to date.`

## Changed files and reasons

1. `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` (commit `48bf91ea16`):
   - Contract bullet: custom utilities are written as `@utility` rules, never inside `@layer utilities`, with the v4 reason (no variant forms compile). Replaces the directive the brief's criterion 4 bans.
   - "Runtime Binding" css fence: the `@layer utilities` block is now one `@utility` rule per class — `@utility bg-surface-base` with its background and five role bindings, plus the five `@utility text-role-*` rules. Buffalo's canonical shape, extended to surfaces per the locked correction (T1).
   - "Component And Prose Rules": new bullet stating a carried mockup heading inside `.prose` takes `not-prose`, tied to the plugin's `[class~="not-prose"]` exclusion mechanism.
   - Typography install instruction is now the pinned line `npm install @tailwindcss/typography@0.5.20` with `@plugin "@tailwindcss/typography"` registration.
2. `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md` (commit `48bf91ea16`):
   - The duplicate `@layer utilities` fence (three `bg-surface-*` + five `text-role-*` definitions) is deleted; the section now points to the guide for the class definitions and warns against copying them into `@layer utilities`. The `:root`/media variable examples are unchanged — they are variable values, not class definitions.
   - The "Preflight And Prose" install line now points to the guide's pinned install line instead of restating the install.
3. `.claude/hooks/tests/tailwind-integration-guide.test.ts` (commit `c1b7b15769`, new, before product code): the criterion test — compile proof, pin check, reference dedup check, not-prose/directive check. Extracts the guide's `@utility` fence by content, derives candidates from the parsed utility names, compiles the mechanically layered counterfactual from the same block.
4. `package.json` + `bun.lock` (commit `bf71a4b364`): devDependencies `tailwindcss` 4.3.3, `@tailwindcss/node` 4.3.3, `@tailwindcss/typography` 0.5.20, exact pins.

Docs/index lines: none beyond the two owned files. Verified by grep: consumers (`dev-build-astro/SKILL.md` route maps, `kit/quickref.md`, `phases/tailwind-setup.md`, `font-setup.md`, `post-build-gate.md`, `design-create-components/libraries/tailwind-rule.md`, `.claude/hooks/tests/context-loading-coverage.md`) reference the libraries by path or defer to them without restating the changed rules; no human doc in `docs/` or `.claude/docs/` holds tailwind-integration content; no AREA.md mentions it.

## Commands run with results

| Command | Result | Kept log |
|---|---|---|
| `akrogon run-check --name dep-install -- bun add --dev --exact tailwindcss@4.3.3 @tailwindcss/node@4.3.3 @tailwindcss/typography@0.5.20` | exit 0, lockfile saved, installed tree verified 4.3.3/4.3.3/0.5.20 | `implementation/check-dep-install-1796330647282-3322902.log` |
| red-first run on the unfixed tree | exit 1: 6 fail / 3 pass — extraction count 0, compile positive red on missing variants, pin count 0, ten reference definitions found, no `not-prose`, faulty directive line present | `implementation/check-criterion-tests-red-1796331119922-3384396.log` |
| violation run (temporary layered rewrite of the fixed shape, restored) | exit 1: compile positive red, control red on its own guard | `implementation/check-criterion-compile-red-*.log` |
| `akrogon run-check --name typecheck-probe -- bun run hooks:typecheck` | exit 0 with the test file in scope | `implementation/check-typecheck-probe-1796331482460-3530851.log` |
| `akrogon run-check --name criterion-tests -- bun test --isolate ./.claude/hooks/tests/tailwind-integration-guide.test.ts` on head `48bf91ea16` | exit 0: 9 pass / 0 fail / 41 expect() calls, 145 ms | `implementation/check-criterion-tests-1796332283926-3612413.log` |
| `akrogon verify` on head `48bf91ea16` | `verify setup: 0` (frozen-lockfile install of the new lockfile), `verify cheap: 0`, receipt `verify leaf 48bf91ea16dfbec05003ed25434d6621f5219825: green` | `implementation/check-setup-1796332303826-3613671.log`, `implementation/check-cheap-1796332324811-3613671.log` |

Wall times (all commands are seconds-size per plan.md; none sized minutes/hours/unknown): criterion test 145 ms of test time; dep install under 1 s; typecheck ~30 s; verify setup ~20 s; verify cheap ~210 s wall.

## Done-criterion proofs

1. Compile yields `text-role-heading`, `hover:text-role-heading`, `prose-headings:text-role-heading`, `bg-surface-base`, `hover:bg-surface-base`; layered form yields plain only — proven green on head `48bf91ea16` by `criterion-tests` (compile-positive, not-prose exclusion and negative-control tests all pass). Red-first evidence recorded at planning (criterion-tests-red, criterion-compile-red).
2. Install line version equals installed `@tailwindcss/typography` — green on the same run: exactly one pinned line `@0.5.20`, installed `node_modules` version 0.5.20.
3. Reference holds no role/surface definition in any css fence and links the guide — green on the same run (zero definitions; the `:root`/media variable fences are variable values, not class definitions, and carry no `.bg-surface-`/`.text-role-` selectors).
4. Guide states the `not-prose` rule for a carried heading and no line directs custom utilities into `@layer utilities` — green on the same run.

No known-red judgment was needed: no red with no cause in the leaf's diff occurred. No paid or live call exists in this leaf; no grants, no credentials (state.yaml `Missing:` lines absent; `readiness.yaml` inputs/produces empty).

## Known limitations and unverified criteria

- Browser computed style is not proven, per the design's standing-design line: the compile output proves the plugin's `:not(:where([class~="not-prose"]` exclusions exist, which is the mechanism the documented rule relies on.
- The guide's css fences are illustrative contracts agents copy; the test proves exactly the block the guide prints, compiled the way a project's `app.css` composes it.
- `design-create-components/libraries/tailwind-rule.md` line 23 mentions `@layer base/components/utilities` as a category list for custom global styles in generated app.css. It is outside the leaf's Owned set (design Exclusions) and is category guidance, not the role/surface block; recorded here for review visibility.

## check.fix after the red merge ending (2026-12-03)

Red-merge repair pass per the protocol: the failing output is the finding; no product repair was needed because main was fixed between the stop and this pass.

- Recorded command and failing output: merge command `bun run framework:verify`, exit 1, run `e9238c68-e98f-4e7d-bcc7-bbe3448e8802`; the failing units and their analysis are in review-B.md (M1–M4); reproducing command for the one unit B judged main-red: `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts -t 'spine runs four stages with real and recorded modes and leaves the committed fixture identical'` (M3, `check merge-red-spine: 1` on the rejected head, `implementation/check-merge-red-spine-1796334528235-42589.log`).
- Rejected run's base and head: base `7277b65be1ffdb5cb8b733a1c30cdd056581e400`, top/head `d3cf773ad79e372df78fe72d67ec2395c70bf1bf`.
- Recovery: `git fetch origin` showed main advanced by the EmDash fix commits `d32605d6ee` and `4753e3de16` (the exact script-execution failure B traced). Rebased the leaf branch onto `4753e3de16f6c7cf8bfb053d139ce20101ae3c05` cleanly, no conflicts; new base `4753e3de16f6c7cf8bfb053d139ce20101ae3c05`, new head `c2340677dfa7315656de672843f18b6ce7808846`. Prior reviewed base `7277b65be1`, prior reviewed head `d3cf773ad7`; handed-off base `4753e3de16`, handed-off head `c2340677df`.
- Rerun of the reproducing command on the rebased head: `akrogon run-check --name repro-m3-spine -- bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts -t 'spine runs four stages with real and recorded modes and leaves the committed fixture identical'` → 1 pass, 0 fail, 91.48 s (`check repro-m3-spine: 0`, `implementation/check-repro-m3-spine-1796336818776-641722.log`). Green rerun; per the protocol the leaf returns to review without the old command turning green (it never needed to: the merge-exit failure was main-caused, and the cause is fixed on main, not in the leaf).
- Done-criterion proof rerun on the rebased head (test inputs unchanged, rerun because the head moved): `akrogon run-check --name criterion-tests-rebased -- bun test --isolate ./.claude/hooks/tests/tailwind-integration-guide.test.ts` → 7 pass, 0 fail (`implementation/check-criterion-tests-rebased-1796336872044-651231.log`).
- `akrogon verify` on the rebased committed head `c2340677dfa7315656de672843f18b6ce7808846`: receipt `verify leaf c2340677dfa7315656de672843f18b6ce7808846: green` (`implementation/check-cheap-1796336907614-651923.log`). Wall time: repro run 91 s, verify ~35 s cheap lane (seconds/minutes-size; nothing hours or unknown).
- No in-branch fixes, no blocked checks, no commits made by this pass (the rebase replayed existing commits).

## Test-Change trailers

None required at implement: the only test file is new in this leaf (`c1b7b15769`); no existing test file was changed by any commit. At check.fix, the removal commit `d3cf773ad7` carries the required `Test-Change:` trailer for `.claude/hooks/tests/tailwind-integration-guide.test.ts` citing review-B.md F1 and standing-design's model-choice line.

## check.fix repair: F1 (2026-12-03)

B's F1: the two criterion-4 assertions (`the guide states the not-prose rule…`, `no line tells a reader to put custom utilities inside @layer utilities`) decided the meaning of agent-written instructions by keyword placement and a negation-word list — a scripted proxy for a model's choice with no named one-right-answer source. Repair per B's handoff: both cases deleted in `d3cf773ad7`, the compile/pin/fixed-reference checks untouched. Remaining suite green on the repair head: `akrogon run-check --name criterion-tests-after-f1 -- bun test --isolate ./.claude/hooks/tests/tailwind-integration-guide.test.ts` → 7 pass / 0 fail (`implementation/check-criterion-tests-after-f1-1796333266125-3708063.log`), head `d3cf773ad7`. No output was ever refused by the removed tests — they passed on the leaf's real guide; the removal is cited to review-B.md F1 and standing-design's model-choice line, which holds that a proxy for a model's choice is a false expectation even when added after a past regression. The reviewing seat judges the removal.

### Criterion 4 — recorded model-choice reading (supersedes the deleted scripted proof)

Choice: the final guide satisfies criterion 4 — it states the `not-prose` rule for a carried heading inside `.prose`, and no line in it tells a reader to put custom utilities inside `@layer utilities`.

Reason and evidence weighed, read by the writer on head `48bf91ea16` (text unchanged by the repair commit, which touched only the test file):

1. The Mandatory Contract bullet reads: "Write each custom utility as its own `@utility` rule, never inside `@layer utilities`: a class in `@layer utilities` compiles no variant forms in Tailwind v4, so `hover:` and `prose-headings:` forms silently compile to nothing." The only line in the guide pairing custom utilities with `@layer utilities` forbids the placement; nothing in the guide directs the reader into it.
2. The Component And Prose Rules bullet reads: "A carried mockup heading inside a `.prose` wrapper takes `not-prose`. The typography plugin's rules all exclude `[class~="not-prose"]`, so the class keeps the plugin from overriding the carried heading's own styling." That states the required rule with its mechanism.
3. Mechanical support kept as tests: the compile proof shows every typography-plugin rule in the compiled output carries the `:not(:where([class~="not-prose"], [class~="not-prose"] *))` exclusion — the mechanism the documented rule relies on — and the layered counterfactual proves why the `@utility` requirement exists. B's own initial review read the same guide text and reached the same satisfaction (review-B.md, F1 final paragraph).

What stays unproven: no automated check now stops a future edit from reintroducing the v3-era directive or dropping the `not-prose` line; per standing-design the reviewing seat's read of the diff is the guard for model choices.

### Rerun and verify after the repair

- Refresh after the repair commit: `git fetch origin` shows `origin/main` unchanged at `7277b65be1ffdb5cb8b733a1c30cdd056581e400`; no rebase needed.
- Criterion proof rerun recorded above (test file changed since its last green run).
- `akrogon verify` on the repaired committed head `d3cf773ad79e372df78fe72d67ec2395c70bf1bf`: `verify setup: 0` (`implementation/check-setup-1796333377505-3711279.log`), `verify cheap: 0` (`implementation/check-cheap-1796333398774-3711279.log`), receipt `verify leaf d3cf773ad79e372df78fe72d67ec2395c70bf1bf: green`. Wall time: verify ~245 s total (seconds/minutes-size commands only; nothing hours or unknown).
