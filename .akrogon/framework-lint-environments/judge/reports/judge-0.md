# Judge hunt report: framework-judge-0

Seat: framework-judge-0. Item: framework-lint-environments. Repo: framework.

## C1

Round 1, whole change. Reviewed range `9cc65bf3a7df338b5f857766e24ac6095433f71e..92d4f06141c9206ccc15de167d51be6455b5c737` (24 non-`.akrogon` files plus the leaf records). No prior round for this seat.

Filed: fixes the problem as filed. The brief filed four nested-fixture parser-project mismatches and 30 `no-undef` findings. The membership change repairs exactly the four filed files, and the targeted lint set now reports zero `no-undef`.

Collateral: no. Scope of the check: TypeScript project membership of the generated full-gate config over all nine analyzed scopes plus `issues/.scripts`, compared old include-glob shape against the committed file-list shape. The delta is +4 files (the four filed fixtures) and -0 files. The narrow `kind: 'files'` diff route is unchanged. All nine leaf verification commands and the four mandatory leaf checks were re-run at `92d4f061` and exited 0.

Carry-over: wrong. Scope of the check: the leaf completion record in `implementation.md`, `lint-evidence.md` and `verification.md`, compared against the commits in the range. One sentence in `lint-evidence.md` stated a fact the commit contradicts; filed as `F-framework-judge-0-1` and repaired under this seat's bounded repair authority. Every other carried claim I checked held: the 39 = 30 + 8 + 1 original-count breakdown matches the table total, the owned-path set contains every changed path with no overscope, and `verification.md` reports the gate RED with inherited attribution rather than claiming a pass.

Verdict: FINDINGS (1)

### F-framework-judge-0-1 — LOW — LOGIC — the committed lint evidence said the anonymizer fixture line was unchanged when the commit changed it

- Contract requirement: A7 ("app.abc123.js has its document finding cleared without changing its executable fixture content") and A9 ("evidence for each fixture's original outcome").
- Where: `.akrogon/framework-lint-environments/lint-evidence.md:47` at `92d4f06141c9206ccc15de167d51be6455b5c737`.
- What breaks: the carried sentence read "The app fixture's executable `document.body.classList.add(\"bg-red\");` line is unchanged." Commit `41ae8bae` changed that line's string quoting from double to single quotes. A reader auditing A7 against the diff finds the evidence sentence contradicted by the commit it certifies, so the acceptance record for A7 does not describe the artifact it covers.
- Trigger: read `lint-evidence.md` "Fixture outcomes", then `git show 41ae8bae -- .claude/skills/dev-anonymize-dom/test/_fixtures/real-astro-dist/_astro/app.abc123.js`.
- Evidence: `git --no-pager diff 9cc65bf3 92d4f061 -- .claude/skills/dev-anonymize-dom/test/_fixtures/real-astro-dist/_astro/app.abc123.js` output: `-document.body.classList.add("bg-red");` / `+/* global document */` / `+` / `+document.body.classList.add('bg-red');`. The change is mandated once the file is touched: `grep -rn "QUALITY_PRETTIER_ARGS =" issues/.scripts/quality/quality-contract.ts` returns `issues/.scripts/quality/quality-contract.ts:209:export const QUALITY_PRETTIER_ARGS = ['--print-width', '120', '--single-quote', '--trailing-comma', 'none'] as const;`. Behavior is unaffected and no consumer reads the fixture: `grep -rn "real-astro-dist" . --exclude-dir=node_modules --exclude-dir=.git -l` returns only `.akrogon` records and gitignored `.evidence` logs, no source file. Attribution: introduced by this leaf. `git log -S 'line is unchanged' --oneline -- .akrogon/framework-lint-environments/lint-evidence.md` returns `3aeb64e7 docs(framework-lint-environments): complete leaf evidence`, the commit that created the file.
- Smallest safe fix: correct the sentence rather than the fixture. Restoring the double quotes would be reverted by the repository's required `--single-quote` formatter on the next format step, so the artifact is right and the sentence was wrong.
- Executable acceptance check: `grep -n 'line is unchanged' .akrogon/framework-lint-environments/lint-evidence.md` returns nothing, and `grep -c "single-quote" .akrogon/framework-lint-environments/lint-evidence.md` returns at least 1.

Repair applied under this seat's bounded repair authority (not self-approved; the verdict reviewer must verify it):

- Fix commit: `d3130839b6b3c3d0cbf7959ac115f2568e48def7`.
- Changed path: `.akrogon/framework-lint-environments/lint-evidence.md` (an owned path of the leaf contract, chunk-03).
- Original defect: the sentence quoted above.
- Check result: `grep -n 'line is unchanged' .akrogon/framework-lint-environments/lint-evidence.md` exits 1 with no output after the fix. No source, test, fixture, config or threshold was touched.

### F-framework-judge-0-2 — INFO — CHECKED — the membership change adds exactly the four filed fixtures and removes nothing

- What was checked: FIXER's weakest premise, that replacing the full-gate tsconfig `include` globs with an explicit discovered `files` list fixes membership for the four nested browser-policy fixtures without changing membership for anything else (`effectiveTsconfigContent`, `issues/.scripts/quality/diff-scope.ts:123-158`; callers `writeEffectiveConfigs`, `issues/.scripts/quality/quality-effective-config.ts:16-24`, and `cruiseDependents`, `issues/.scripts/quality/diff-gate.ts:120-136`).
- Evidence: executed probe, not a static trace. I parsed the committed generated config `issues/run/quality/tsconfig.json` with `ts.parseJsonConfigFileContent` and compared it against a reconstruction of the pre-change include-glob shape over the same nine `analyzed_scopes` from `issues/config.yaml` plus `issues/.scripts`. Output: `new count 883 old count 879`; `ADDED 4` = `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts`, `.../scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`, `.../scanner-positive/.claude/scripts/red-team.ts`, `.../scanner-positive/.claude/workspaces/site/scripts/red-team.ts`; `REMOVED 0`.
- Result: the premise survives. The four added files are exactly the four the brief filed, and no previously analyzed file left the project.

### F-framework-judge-0-3 — INFO — CHECKED — the new membership assertions discriminate against the original defect

- What was checked: A1's requirement that the membership test must fail on the original defect, rather than merely pass on the fixed code (`runTsconfigSelfTest`, `issues/.scripts/quality/diff-scope.ts:252-278`; `runSourceRouteSelfTest`, `issues/.scripts/quality/diff-gate.ts:516-523`; `assertConfigMembership`, `issues/.scripts/quality/quality-effective-config.ts:84-97`).
- Evidence: executed probe. I built a temp repo with the fixture path shapes and parsed a tsconfig using the pre-change `include: ["<scope>/**/*.ts"]` selection. Output: `OLD include-glob member .claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts: false`, `... scanner-negative/.claude/browser-core/internal.ts: false`, `... .claude/hooks/.hidden/nested.ts: false`, `... .claude/hooks/component.tsx: false`, `... .claude/hooks/ordinary.ts: true`. The committed self-tests assert membership is true for all of those first four shapes, so each assertion goes red under the original selection.
- Result: the premise survives. TypeScript's wildcard treatment of dot-directories and its `.ts`-only glob are the mechanism, which matches the D1 hypothesis the contract recorded.

### F-framework-judge-0-4 — INFO — CHECKED — the targeted lint set is clean at the branch head

- What was checked: A2, A4 and A9's claim that all 21 targeted paths report zero errors, zero warnings, zero fatal parser errors and zero `no-undef` findings.
- Evidence: I re-ran the contract's own command at `92d4f061`: `ISSUES_QUALITY_TSCONFIG="$PWD/issues/run/quality/tsconfig.json" issues/.scripts/node_modules/.bin/eslint --config issues/.scripts/quality/eslint.config.mjs --format json <the 21 leaf paths>` exited 0, and counting the JSON gave `reports 21 errors 0 warnings 0 fatal 0 no-undef 0`.
- Result: the premise survives, bounded to the 21 targeted paths at this revision. This is not a repository-wide lint claim, and the leaf does not make one.

### F-framework-judge-0-5 — INFO — CHECKED — every negative fixture premise still holds after the directives

- What was checked: A5, A6, A7 and A8's requirement that the statement-level lint directives preserve the drift, coverage, scanner and sitemap fixtures as negative cases.
- Evidence: executed each contract check at `92d4f061`. `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` → `PASS motion vocabulary fixtures (60 corpus, 9 drift)`, exit 0. `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test` → `MOTION_HIDE_WITHOUT_DRIVER:styles/motion.css:1:.reveal`, `[PASS] motion coverage integration fixtures verified`, exit 0. `node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test` → same finding retained, `[PASS] pitch motion coverage integration fixtures verified`, exit 0. `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-sitemap-finalizer` → `[PASS] sitemap finalizer architecture fixtures verified`, exit 0. `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test` → `Mockup prefix fixtures: PASS`, exit 0. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/default-browser-policy.test.ts` → `Results: 7 passed, 0 failed`, exit 0. `bun test ./.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts` → `4 pass 0 fail 27 expect() calls`, exit 0. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → `136 pass 0 fail 732 expect() calls`, exit 0. `bun -e 'import { runDiffGateSelfTest } from "./issues/.scripts/quality/diff-gate.ts"; await runDiffGateSelfTest()'` → `quality diff gate: self-test ok`, exit 0.
- Result: the premise survives. Each negative fixture keeps its expected failing outcome, and each `/* global ... */` list names only globals the file references — verified per file with `grep -c` over `window`, `document` and `IntersectionObserver`; the three untouched drift fixtures (`modified-class`, `modified-selector`, `stale-copy`) reference none of them and correctly received no annotation.

### F-framework-judge-0-6 — INFO — CHECKED — the change stayed inside the contract's owned paths

- What was checked: overscope against `## Owned paths` in `.akrogon/framework-lint-environments/implementation.md`.
- Evidence: `git diff --name-only 9cc65bf3 92d4f061 -- | grep -v '^\.akrogon/' | sort > /tmp/changed.txt` gave 24 paths; extracting the contract's owned list gave 27 entries; `comm -23 /tmp/changed.txt /tmp/owned.txt` produced no output.
- Result: the premise survives. No changed source path falls outside the contract.

Checkpoint audit window: `9cc65bf3a7df338b5f857766e24ac6095433f71e..92d4f06141c9206ccc15de167d51be6455b5c737` (first round for this seat, so the window opens at the merge base with the default branch). Terminal checkpoint revision read: `92d4f06141c9206ccc15de167d51be6455b5c737`.

Verification: at `92d4f061`, all four mandatory leaf checks and all nine per-clause verification commands were re-run and exited 0, with the outputs quoted in `F-framework-judge-0-4` and `F-framework-judge-0-5`. Two executed membership probes (`F-framework-judge-0-2`, `F-framework-judge-0-3`) reproduced both the original defect and the fix. `bun -e 'import { runEffectiveConfigSelfTest } ...'` printed `OK effective-config` and `bun -e 'import { runDiffScopeSelfTest } ...'` printed `quality diff scope: self-test ok`. I did not re-run the full `bun run quality` gate: `verification.md` records it RED at `3aeb64e7` with all three failing steps (345 typecheck errors, 21 architecture violations, 48 clones over 950 lines) matched to the same counts at merge base `9cc65bf3` in the historical carrier, so they are inherited debt outside this leaf's owned paths, and the contract's A10 forbids repeating a full-gate run without changed evidence. One concern I could not evidence now and did not count as a finding: the two `@ts-expect-error` directives on the scanner-negative fixture imports would themselves become typecheck errors if Playwright were ever installed in this repository, which the contract's "Must not change" currently forbids.

spend: 9297601 tokens (harness field `message.usage` summed over 83 assistant messages in session transcript `cb974bb1-809c-4676-870d-1735ea5a2f5c.jsonl`: input 166, output 51699, cache_creation_input 250293, cache_read_input 8995443; snapshot taken before this report was written; token usage, not a dollar figure)
