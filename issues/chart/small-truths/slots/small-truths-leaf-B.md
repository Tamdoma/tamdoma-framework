# small-truths leaf review (slot B, 2026-12-02)

Concrete defects only. All findings verified against live source on 2026-12-02.

## `flatten-variant-optional`

1. **Wrong test paths (`design.md` `## Leaf architecture`, Owned surfaces):**
   - Names `.claude/hooks/validation/validate-handoff-schema.test.ts` — that path does not exist; the live file is `.claude/hooks/tests/validate-handoff-schema.test.ts`.
   - Names "a resolver test beside `.claude/hooks/infrastructure/handoff-resolver.ts`" — no tests live under `.claude/hooks/infrastructure/`, and `package.json` `hooks:selftest` runs `./.claude/hooks/tests`, so a test placed beside `handoff-resolver.ts` would not run in selftest. The live resolver test file is `.claude/hooks/tests/handoff-resolver.test.ts`.

2. **Wrong claim about `scan-skill-shape.ts` scope (`design.md` `## Leaf architecture`, Scan):**
   - States *"The scan reads both `SKILL.md` and subroutine manifests."*
   - In `.claude/hooks/scripts/scan-skill-shape.ts`, `checkSubroutineInputShape` iterates `skill.subroutines` only and never reads `SKILL.md`; no other function in `scan-skill-shape.ts` walks `SKILL.md`'s `inputs.variants`. (Subroutine manifests are checked by `checkSubroutineInputShape`, while `SKILL.md` manifests are checked via `validateManifestStructure` in `.claude/hooks/tests/validate-handoff-schema.test.ts`.) Either correct the sentence to match `brief.md` criterion 2 (subroutine manifests) or explicitly add a `SKILL.md` variant walk to `scan-skill-shape.ts`.

*(Verified `brief.md` criterion 4 via `handoff-resolver.ts` `draft()`: route-less `test-audit-technical-seo` with `url_lists_root: "../outside/escape"` produces `ambiguous: []` on base and `reason: "invalid_overlay_path_security"` once flattened — red-first holds.)*

## `status-lead-seed`

3. **Grep criterion hits unedited live files (`brief.md` `## Done-criteria`, criterion 2):**
   - Requires a grep of `.claude/` for `kit/thank-you.astro` and `"thank-you seed"` / `"thank-you lead seed"` / `"thank-you page seed"` to find nothing.
   - On live `.claude/` (2026-12-02), two files outside this leaf's edit list match:
     - `.claude/skills/dev-build-astro/kit/status-lead.js` opening comment: `// Thank-you lead seed. Inlined in <head>...` (matched by case-insensitive grep).
     - `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/child-transcript.jsonl` (committed session recording).
   - Scope the grep to exclude `recordings/` / `*.jsonl`, and either exclude `kit/status-lead.js`'s own header comment or restrict the phrase grep to `subroutines/analytics/` and `open-event-items.test.ts`.

4. **Nonexistent assertions described for rewrite (`design.md` `## Leaf architecture`):**
   - States *"The test's assertions that only fit the seed's markup are rewritten against what `status-lead.js` holds; the plan names each."*
   - In `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` (`builder constants are sent by their container component`), `seedCode` has no markup-specific assertions — only `emits(seedCode, event)` checking `gtag('event', 'generate_lead'`, which `kit/status-lead.js` already satisfies verbatim. Only the path and its comment change.

## `small-truth-fixes`

5. **Self-contradictory criterion (`brief.md` `## Done-criteria`, criterion 4, `#976`):**
   - Requires *"No `/home/ivan` path and no `pass-two-review` or `proof-34b` name remains in `capture-analysis-validation.ts`; the committed recording under `kit/fixtures/recordings/pass-two-review-notes/` is unchanged."*
   - In `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, `RECORDINGS` is `path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'pass-two-review-notes')` (plus header comments naming that recording folder). Because `pass-two-review-notes` contains the substring `pass-two-review`, keeping the recording path unchanged makes banning `pass-two-review` across the whole file unsatisfiable.
   - Scope the ban to `/home/ivan`, `proof-34b`, `consumer-pass-two-review`, and `.temp/pass-two-review-notes` (the `CONSUMER` and `RUN_REL` constants), leaving `RECORDINGS` intact.

6. **Unprovable proof surface as written (`brief.md` `## Done-criteria`, criterion 5 & `design.md` `## Leaf architecture`, `#980`):**
   - Criterion 5 cites *"Proof: `assertVideoMarkup` (or the test that runs it) over a page carrying the new controller"*.
   - In `.claude/workflow/scripts/record-mockup-video.ts` (2026-12-02):
     - `assertVideoMarkup` is module-private (`function assertVideoMarkup(...)`, not exported).
     - No test in `.claude/` invokes `assertVideoMarkup` (`driver-failure-mode.test.ts`, `recording-driver-cleanup.test.ts`, and `scratch-writer-isolation.test.ts` do not call it).
     - The module ends with an unguarded top-level `await main();`, so importing it runs the paid capture script.
   - `record-mockup-video.ts` is also not listed under `design.md` `## Leaf architecture` Owned surfaces. Either add `record-mockup-video.ts` to owned surfaces (export `assertVideoMarkup` and guard `if (import.meta.main)`) so a unit test can invoke it, or change criterion 5's proof to not require importing `record-mockup-video.ts`.

7. **Lesson retired against `lesson-rule.md` `Retire` (`brief.md` `## Done-criteria`, criterion 7 & `design.md` `## Leaf architecture`, `#985`):**
   - Retires `learnings/LESSONS.md` 2026-09-18 (`learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md`): *"a defect traced to copyable authoring guidance regenerates when only the instances are fixed"*.
   - Under `/home/ivan/.claude/skills/chart-issues/lesson-rule.md` (`Retire`), a line retires only when its mechanism is stopped on every reachable path ("a deleted site is not a removal while the pattern stays reachable elsewhere"). Editing `_template/SKILL.md` and `parallel.md` fixes one stale-guidance site; no running guard stops future leaves from fixing skill instances while leaving copyable templates or orchestrator docs stale. Keep the 2026-09-18 line (for the same reason `design.md` keeps 2026-09-23 and 2026-10-11).
