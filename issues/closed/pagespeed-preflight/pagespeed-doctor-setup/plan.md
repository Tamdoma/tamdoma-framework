# Plan: pagespeed-doctor-setup

Serial-solo: one unit, A implements.

## Read-first

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` — S1–S4 are the leaf's edited surface.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — "SEO Spider setup and crawl commands" block (~L405) and the subroutines-table row for `phases/whole-skill-setup`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `### seo-spider-preflight` phase intent (~L60).
- `integrations/tests/seo-spider-subroutines.test.ts` — owned proof file; the case `technical SEO skill defines the setup and crawl scopes used by the seo blueprint` gains the S1 and blueprint reads.
- `integrations/pagespeed/commands/doctor.ts` — existing credential-presence doctor; not edited.
- `docs/reference-index.md` — repo map.
- `learnings/LESSONS.md` — 2026-10-24 Test-Change trailer rule (test commit carries one-line `Test-Change:` citations); 2026-09-26 doc-claims check (grep every changed surface for claims describing it).

## Decisions

- D1: S1 gains `bun run integration pagespeed doctor` as a second `Run` line beside `bun run integration seo-spider doctor`, keeping the "Run Doctor First" heading.
- D2: S2's "If doctor fails" wording becomes "If either doctor fails", and "Re-run doctor" / "doctor passes" become "Re-run the failing doctor" / "both doctors pass", so the retry loop covers both commands. A PageSpeed credential blocker is already inside S2's named external-blocker class (provider dashboard actions); the pagespeed doctor's own output names the `.env` variable, no new prompt line.
- D3: S4 reads "Do not proceed until both `bun run integration seo-spider doctor` and `bun run integration pagespeed doctor` pass and the target URL is known." — names both doctors per criterion 2.
- D4: `SKILL.md` setup command block gains `bun run integration pagespeed doctor` after the `seo-spider doctor` line. Subroutines-table and rule-table rows keep the existing generic "doctor-first" wording (no literal, still accurate for both).
- D5: blueprint `### seo-spider-preflight` gains `- Run \`bun run integration pagespeed doctor\`` after the seo-spider line. "Block until required setup checks pass" already covers both.
- D6: Proof case is the existing `technical SEO skill defines the setup and crawl scopes used by the seo blueprint` test, extended to read `whole-skill-setup.md` S1 and the blueprint's `### seo-spider-preflight` intent, asserting the pagespeed doctor command in all three surfaces. No expectation removed.
- D7: No new proof machinery; no credential is required (env_names empty, no `Missing:` lines in `akrogon status`). `PAGESPEED_API_KEY` is read inside the doctor process at audit runtime, never by the leaf.
- D8 (brief/design conflict, none found): design "presence is not validity" limit preserved — a wrong `PAGESPEED_API_KEY` still surfaces at crawl C3; stated limit, not a defect.

## Condition check against done-criteria

- Criterion 1, "each [of S1, SKILL block, blueprint intent] holds the command; removing it from S1 turns the check red": the test asserts the literal inside the S1 section slice, the SKILL file, and the blueprint's preflight section. Removing the command from S1 fails `expect(setupStep).toContain(...)` — shown red at planning, log `check criterion-tests-red: 1` (first failing assertion is the SKILL.md line; the S1 and blueprint assertions fail identically since none of the three surfaces carries the command yet). A removal-only regression in S1 specifically would fail on the S1 assertion alone.
- Criterion 2, "S4 names both doctors": no mechanical proof (design: reviewing seat reads S4, no literal to assert). D3's wording is the record; what stays unproven: the agent's runtime interpretation of S4.
- Reachable-break trace: the only mutable inputs to the proof are the three authored files; no later call, helper or loop transforms them between edit and test run. Values are literals traced end-to-end in one process.

## Waves

- Wave 1 (unit U1, sole unit): edit `whole-skill-setup.md` (S1, S2 wording, S4), `SKILL.md` command block, `technical-seo-audit.md` preflight intent. Owned paths: all three files. No shared test resource, no prerequisite units.

## Checklist

- [x] Test committed first on leaf branch: `test(pagespeed-doctor-setup): setup holds both doctor commands` with `Test-Change:` trailer citing `integrations/tests/seo-spider-subroutines.test.ts` (single line).
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`: S1 runs both doctors; S2 covers either failure; S4 names both as the ready condition (D1–D3). Also update frontmatter `description` and Purpose line from "SEO Spider doctor-first" to "SEO Spider and PageSpeed doctor-first" (doc-claims lesson).
- [ ] `.claude/skills/test-audit-technical-seo/SKILL.md`: command block gains `bun run integration pagespeed doctor` (D4); subroutines-table row for `phases/whole-skill-setup` updated to name both doctors.
- [ ] `.claude/workspaces/seo/blueprints/technical-seo-audit.md`: `### seo-spider-preflight` gains the pagespeed doctor line (D5).
- [ ] `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts` green.

## Docs affected

Agent docs (each is also a touched file): `whole-skill-setup.md` — S1/S2/S4 and frontmatter description; `SKILL.md` — command block and subroutines-table row; `technical-seo-audit.md` — preflight intent. Human docs: none (kit/orchestration.md and kit/quickref.md say "doctor-first" generically, still true for both doctors; not edited). No `.env` handling.

## Verification

| criterion | proof | observation | size | rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts` (named by brief) | case passes: literal present in S1 slice, SKILL.md, blueprint preflight; removal from S1 fails the case (red shown pre-commit, log `check criterion-tests-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pagespeed-preflight/pagespeed-doctor-setup/implementation/check-criterion-tests-red-1795273921277-2876988.log`) | seconds | edit to any of the three files or the test |
| 2 | reviewing seat reads S4 | S4 text names both doctor commands as the ready condition | seconds | wording edit to S4 |

No `merge_checks` additions; the brief names no whole run. No restart boundaries (not a slow-run leaf).
