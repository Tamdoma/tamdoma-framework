# Implementation report: display-design-rule-owner

Serial-solo run (every plan wave holds one unit). No paid or live operation; no grants drawn on, no env values needed.

Base `d41fd0ce3f062f52158fe65d0539473eee82e8c5` → head `38db64dfea4b04e311ecadd800a81e4d1cb1ec06`. Refresh: fetch+rebase onto `origin/main` = `d41fd0ce`, no move (up to date).

## Commits

- `3f64cf8ed` test: criterion delivery tests, red before product (plan commit).
- `49a17c942` feat: owner file + guarded appends + deletions.
- `23a9b69c5` docs: SKILL.md subroutine table gains `shared/display-copy-rule` (scaffold catalog test caught the missing row).
- `38db64dfe` test(inject-context): private-copy list gains `test-audit-satellite-network/scripts` — `context-build`'s new `site-design` import reaches `contrast-core`.

## Changed files and reasons

- `context-build.ts`: `import { SITE_PACKAGE_RULES }` + two guarded appends before `batch.reads` (plan D2/D3). Display guard: skill pair + selected `targeted/display-copy|repair-display`, file via `section()` → missing file fails like any section. Design guard: `design-satellite-homepage` + both design subroutines selected → `## Rule: site package` from the live export.
- `write-satellite-content/subroutines/shared/display-copy-rule.md` (new): the one owner of the rule paragraph.
- `targeted/display-copy.md`, `targeted/repair-display.md`: rule paragraph → pointer line.
- `home-display.ts`: `DISPLAY_COPY_RULE` deleted (no script reader).
- `units/site-design.md`, `repairs/site-design-repair.md`: `## The rules` fenced block deleted; `pinning` field reworded "SITE_PACKAGE_PINNING below" → "the SITE_PACKAGE_PINNING rule".
- `check-design-instructions.ts`: `checkRuleBlock`, its call and the `SITE_PACKAGE_RULES` import deleted; header comment updated. Other checks untouched — `--check-subroutines` exits 0 on edited docs.
- `home-display.test.ts`, `design-instructions.test.ts`: the two word-for-word equality tests deleted per brief; comment touch-ups. `Test-Change:` trailers on both commits.
- `write-satellite-content/SKILL.md`: one catalog row for the new owner file (scaffold catalog enumerates every `subroutines/**/*.md`).

## Criterion proofs

- C1 — `display-copy-rule-context.test.ts` T1–T3: owner file text occurs once in create (`route: display-copy`, `spec_path: ''`) and once in `write-satellite-batch` `repair.kind: display` contexts; `'DISPLAY_COPY_RULE' in homeDisplay` false; both docs hold only a pointer. Green in `check leaf-tests: 0` (`check-leaf-tests-1794402642160-820941.log`) and `test:satellite-content` 788 pass (`check-test-satellite-content-1794402708832-883877.log`).
- C2 — `site-package-rules-context.test.ts` T4–T6: `occurs(SITE_PACKAGE_RULES) === 1` on default and `inputs.repair.kind: design` contexts; text contains `manifest_version is ${MANIFEST_VERSION}` and no overridden `sitePackageRules({manifestVersion: 999})` output; `network-plan` holds zero; subroutine sentinel lines gone. Green in `test:homepage-design` 220 pass (`check-test-homepage-design-1794402752518-907626.log`).
- C3 — byte-equality: route-hash enumerator (paging-walk's `routeCases` shape, minimal direct handoffs, `routeArg`) over 226 skill/route cases run against a `d41fd0ce` worktree and this head; diff = exactly `design-satellite-homepage/default` and `write-satellite-content/display-copy`. `write-satellite-batch` (routeless, so outside routeCases) verified separately: `article-create`, `paragraphs-repair`, `mixed-non-display` handoffs byte-identical base vs head. Script was a `/tmp` one-off, deleted; diffs pasted above.
- C4 — display gate cases green (`home-display.test.ts`, 18 pass); `check-site-design*.test.ts` inside `test:homepage-design` 220 pass. Neither check file edited.
- C5 — `grep -rn 'DISPLAY_COPY_RULE\|checkRuleBlock' .claude/` → zero hits outside `display-copy-rule-context.test.ts` (an assertion string); `check-design-instructions.ts --check-subroutines` exit 0; `design-instructions.test.ts` remaining cases (vendored skill, constraint rule/override, spread rules, FORBIDDEN_TOKENS, `--spec` accept+refuse) all green.
- Fit-measured: `hooks:selftest` 5009 pass incl. `context-paging-walk` (`check-hooks-selftest-1794402928072-1116790.log`) — the appends ride `result.text` through `checkFit`/`paginate`.

## Commands run

- `tsc --noEmit --strict ... context-build.ts home-display.ts check-design-instructions.ts` → `check tsc-leaf: 0` (`check-tsc-leaf-1794402638990-817634.log`).
- `bun run test:satellite-content` → 0 (after SKILL.md catalog fix; first run 1 fail = missing catalog row, leaf-caused).
- `bun run test:homepage-design` → 0.
- `bun run hooks:selftest` → 0 (after inject-context copy-list fix; first run 1 fail = leaf-caused missing module).
- `akrogon verify` on head `38db64dfe` → `verify leaf 38db64dfea4b04e311ecadd800a81e4d1cb1ec06: green`.

## check.fix pass — merge M1 repair (2026-11-11)

- Rejected merge run: attempt `ba6a6701`, command-owned run `e082397f-1097-427b-8b01-0ba30ca8ae7b` (`bun run framework:verify`), red. Rejected base `ffa7d3117b`, rejected head `6a932e94b4`. Failing output (kept): `implementation/check-verify-1794403609231-1844940.log` — `chrome label owner context > contexts without chrome-copy writers are byte-for-byte the base build`, `chrome-label-context.test.ts:217`, live added `## Rule: display copy` over the base build.
- Reproducing command (B-named, red on rejected head): `akrogon run-check --name merge-chrome-context-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` → `check merge-chrome-context-red: 1` (`check-merge-chrome-context-red-1794403788755-2598766.log`).
- Cause: `noChromeBatchHandoff` includes a `repair.kind: 'display'` unit; this leaf's builder correctly appends `## Rule: display copy` for it, so an AKROGON_BASE build differs. Test-expectation correction only — no product change.
- Repair (`baa7f88ec`): the byte-equality case now splices exactly the authorized `## Rule: display copy` section (owner file text) into the base output before `## Log facts`; the other three contexts still compare byte-for-byte. `Test-Change:` trailer cites the merge run.
- Rerun: `akrogon run-check --name merge-chrome-context-green -- bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` → `check merge-chrome-context-green: 0`, base `ffa7d3117b`, head `baa7f88ec`, 7 pass.
- Refresh: rebase onto `origin/main` `ffa7d3117b`, no move; repair committed on top.
- Proofs rerun (inputs changed): `bun run test:satellite-content` → `check test-satellite-content-fix: 0`, 795 pass. `akrogon verify` on head → `verify leaf baa7f88ecdbfd19580e7e7cb47ed84f6886e4182: green`.

## check.fix pass — F1 repair (2026-11-11)

- F1 (review-B re-check): `baa7f88ec`'s splice unconditionally expected an extra `## Rule: display copy`; under the test's default `AKROGON_BASE ?? 'HEAD'` mode the base build already carries the section, so the expectation demanded two. Reproduced on head: `check fix-chrome-default-base-red: 1` (`check-fix-chrome-default-base-red-1794404040505-3023296.log`, `env -u AKROGON_BASE`, 6 pass 1 fail at line 228). B's evidence: `check-review-b-chrome-default-base-1794403901073-2766869.log`.
- Repair (`de1d77914`): the splice is conditioned on `baseLacksAppend` — whether the fetched base `context-build.ts` source references `display-copy-rule.md`. Bases predating the leaf (merge bases) still get the authorized delta spliced; bases containing it (HEAD, post-merge) compare byte-for-byte. `Test-Change:` trailer cites F1.
- Green reruns, head `de1d77914`, base `ffa7d3117b`: old merge-base mode `check fix-chrome-merge-base-green: 0` (7 pass); default mode `check fix-chrome-default-base-green: 0` (7 pass); planned suite `check test-satellite-content-fix2: 0` (795 pass, merge-base env); planned suite without `AKROGON_BASE` `check suite-default-base-green: 0` (795 pass).
- Refresh: `git rebase origin/main` — up to date at `ffa7d3117b`.
- `akrogon verify` on head → `verify leaf de1d77914208bf5cbf49e36d5cb647891b057129: green`.

## Known limitations

- Design output behavior is unproven per the chart's Fog decision (free delivery proof claims nothing about model behavior).
- `write-satellite-batch` is not in `routeCases` (no `routes` key); its byte-equality was proven with three representative handoffs, not an exhaustive enumeration.
