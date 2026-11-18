# Plan: client-skill-verify

Slot A plan.synthesis. Removes framework self-test commands from skill text a client run follows. Text-only diff; no committed tests (standing-design interpretation in design.md: proof is the report grep, reviewing-seat reading, and the existing `skills:scan` shape check).

## Read first

- `issues/open/verify-load/client-skill-verify/brief.md` — removal list, done-criterion 1 and its proof.
- `issues/open/verify-load/client-skill-verify/design.md` — binding decisions, owned paths, open question.
- `learnings/LESSONS.md` — no lesson maps to this leaf's mechanism; none added (see Note 3, a gap is recorded but none reproduced a harm here).
- `.claude/hooks/scripts/scan-skill-shape.ts` — the shape check the criterion invokes; reads SKILL.md frontmatter/size/`## Migration Status` trackers only, never verification sections (verified at d96cde15e4).

## Decisions

- **D1 — Section disposition, per file.** A heading left empty by removal is deleted with its lines unless a surviving sibling (a gates step, a reference table) fills it.
- **D2 — `write-satellite-content/SKILL.md` keeps `## Verification`.** The brief requires verification to still end with `run-verification-gates.ts`; the heading is reduced to that gates line.
- **D3 — `test-audit-satellite-network/kit/quickref.md`: rename `## Test Harness` to `## Fixture Coverage`, drop the bash block and the fixture-description prose, keep the halt-code table.** With the command gone, the heading lies; the table is the section's real content.
- **D4 — `design-bootstrap-image-slots/kit/quickref.md`: delete the whole `## Verification` section** (lines 46-53), including the `pipeline-contract.test.js` coverage sentence — it documents a framework test file and means nothing to a client run. `## EXIF Reference` follows.
- **D5 — `dev-cf-pages-deploy/kit/quickref.md`: delete the `Verification:` intro plus its 5-line bash block** (end of file).
- **D6 — Checklist-item removals are line deletions only** (`cast-satellite-status-report:107`, `cast-draft-changelog:117`, `test-audit-satellite-network:136`). The remaining checklist items already judge the run's own outputs.
- **D7 — `arch-define-entity/kit/quickref.md`: remove the `bun test ./.claude/skills/arch-define-entity/test` paragraph+block only.** The Leaf 9 dependency check (`check-leaf-9-dependency.ts`) stays: it probes a schema file's contents, is not a framework self-test, and is not in the removal list.
- **D8 — Design `Open for the plan` answered: no test or contract pins a removed line.** Verified at d96cde15e4: validation hooks reading SKILL.md (`scan-skill-shape`, `skill-naming`, `validate-parallel-execution`, `validate-tool-budget`, `check-skill-deps-sync`) consume frontmatter and structure only; no `*.test.ts` asserts the removed text. Nothing else is updated.
- **D9 — Scope held to the brief+design Owned list.** ~~`dev-cf-domain-purchase/SKILL.md:146` and two `meta-create-extension` lines violate criterion 1's letter but are outside every locked list; see Limitations. Removing them is a separate leaf's call, not this one.~~ **Revised 2026-11-18 under B's F1:** a done-criterion names the observable result; its named file classes — every `SKILL.md`, `kit/` and `references/` file under `.claude/skills/` — are the leaf's owned surface when the criterion demands a change there, and the E-correction supplies the design rule that puts a skill's own test-file line in scope. `dev-cf-domain-purchase/SKILL.md:146` (real fixture invocation) and `meta-create-extension/SKILL.md:122,153` (invocation of a file that does not exist) are unscoped self-test instructions inside the criterion's classes; both are removed. `subroutines/finalize/write-definition.md:58` is outside the criterion's named classes and stays.

## Criterion proof

Criterion 1 — mechanical behavior (absence) plus one consumer check.

Both greps use `find` rather than globs — no `references/` dirs exist at base, so a bare glob errors and pollutes the exit code.

- **P1 (report-head grep, primary):** `find .claude/skills -type f \( -name "SKILL.md" -o -path "*/kit/*.md" -o -path "*/references/*.md" \) -print0 | xargs -0 grep -nE "bun run test:|bun test |hooks:typecheck|hooks:verify|framework:verify|skills:scan"` run at the head commit, output pasted at the top of `implementation/report.md`. Expect exactly 5 hits: `meta-create-skill/SKILL.md`, `test-audit-technical-seo/SKILL.md`, `design-create-components/SKILL.md:203`, `design-create-mockup/SKILL.md:232`, `dev-build-astro/SKILL.md:494` — all scoped "from the framework repository". Boundary: the files themselves, post-change state. Product failure it catches: a self-test line left behind or a framework-scoped line wrongly removed. Size: seconds. Rerun: after any skill-text edit in the leaf.
- **P2 (bun-executed test sweep, P1's blind spot):** `find .claude/skills -type f \( -name "SKILL.md" -o -path "*/kit/*.md" -o -path "*/references/*.md" \) -print0 | xargs -0 grep -nE "bun (run test:|test |[^ ]*\\.test\\.|[^ ]*/tests?/|[^ ]*run-fixtures)"` run at head, output in the report. **Corrected 2026-11-18 under B's F1:** `/tests?/` (plural included) replaces `/test/` — the old pattern missed the `bun .claude/hooks/tests/test-*.ts` spelling B's check caught. Expect zero hits. Catches `bun <file>` test and `bun run test:*` invocations P1's pattern misses while excluding `bun .claude/skills/test-*/scripts/*` product runs and `check-leaf-9-dependency.ts` (a schema probe, not a test). Size: seconds. Rerun: same as P1.
- **P3 (`skills:scan` shape check):** `bun run skills:scan --json` run at head through run-check, exit 0. This is the consumer named by the criterion. Size: seconds. Rerun: after any SKILL.md edit in the leaf.
- **P4 (reviewing seat reads the changed sections):** the diff of the 7 files, read at check.review against the brief's removal list. Model-reading proof, no script substitute; the grep and the seat's reading both stand.

Base outputs recorded at planning through `akrogon run-check` (kept logs):

- P1 at base (`check skill-verify-grep-p1: 0`, log `implementation/check-skill-verify-grep-p1-1794997684314-1475020.log`): 21 hits — the 16 removal lines plus the 5 framework-scoped survivors; identical set to readiness.yaml's earlier proof at d5f0d61912. Removal lines: `cast-draft-changelog/SKILL.md:117`, `cast-satellite-status-report/SKILL.md:107`, `test-audit-satellite-network/SKILL.md:136`, `test-audit-satellite-network/kit/quickref.md:54`, `arch-define-entity/kit/quickref.md:32`, `dev-cf-pages-deploy/kit/quickref.md:83-87`, `design-bootstrap-image-slots/kit/quickref.md:48-51`, `write-satellite-content/SKILL.md:157-159`.
- P2 at base (`check skill-verify-grep-bun2: 0`, log `implementation/check-skill-verify-grep-bun2-1794997676736-1472046.log`): 9 hits — `arch-define-entity/kit/quickref.md:32`, `cast-draft-changelog:117`, `cast-satellite-status-report:107`, `design-bootstrap-image-slots/kit/quickref.md:48`, `dev-cf-domain-purchase:146`, `dev-cf-pages-deploy/kit/quickref.md:83`, `test-audit-satellite-network/SKILL.md:136`, `test-audit-satellite-network/kit/quickref.md:54`, `write-satellite-content/SKILL.md:151`. Red relative to its head expectation (all but `dev-cf-domain-purchase:146` must go) — the deliberate-break evidence that P2 exercises the removed text. An earlier P2 variant (`skill-verify-grep-bun`, kept log) used a looser `bun [^ ]*(test|run-fixtures)` pattern and matched every `test-*` skill-name prefix; the tightened pattern above is the proof command.

No new proof machinery: P1/P2/P3 use `grep` and the existing `skills:scan` script at the repo root.

Condition check (criterion 1's "no file tells a run to execute"): the only reach of the decision is text deletion in the named files; the violated state is exactly what P1+P2 grep detects. No traceable temporal condition (nothing is retried, refused, or must stay fresh between steps). The P2 red-at-base output above is the deliberate-break evidence.

## Brief/design conflicts (for review)

- **C1 — proof expectation.** Brief's proof says the grep lists "only the two framework-scoped lines" (`meta-create-skill:154`, `test-audit-technical-seo:455`). Head actually carries 5: the same pattern also appears in `design-create-components:203`, `design-create-mockup:232`, `dev-build-astro:494`, each ending "from the framework repository", and the design's `Unchanged` list locks all three. Design wins; P1 expects 5.
- **C2 — criterion vs Owned list.** Criterion 1 and the design's own E-correction ("a skill's own `test:*` script or test-file line in skill text a run follows is a framework self-test command") both cover `dev-cf-domain-purchase/SKILL.md:146` (`bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`), but neither the brief's removal list nor the design's Owned list names it. ~~Design's owned-paths lock wins; the line stays and is named in Limitations so a follow-on leaf can take it.~~ **Revised 2026-11-18 under B's F1:** the criterion's observable result wins — its named file classes define the owned surface for a change the criterion demands, and the E-correction supplies the design-side rule. The Owned list omission was a design authoring gap, not a scope lock; both residual lines are removed in this leaf.

## Limitations (real, kept)

- ~~`dev-cf-domain-purchase/SKILL.md:146` still instructs a run to execute a fixture file (C2).~~ Resolved by revised D9 (2026-11-18): removed under B's F1.
- `meta-create-extension/subroutines/finalize/write-definition.md:58` still references the nonexistent `bun .claude/hooks/tests/test-extension-verify-gates.ts`. Subroutine files are outside criterion 1's named classes; the stale reference remains as real follow-on material — a subroutine run still reads it.

## Waves

**Wave 1 — U1: remove all self-test lines (serial-solo: every wave holds one unit; A implements per implement-issue's rule).**

Owned paths (criterion-1 file classes; the residual lines under revised D9/C2 included):
- `.claude/skills/write-satellite-content/SKILL.md` — replace `## Verification` body with the gates line only (D2). Final text: heading, then `Last step, run gates: \`bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS\`; repeat until it reports the complete set.`
- `.claude/skills/design-bootstrap-image-slots/kit/quickref.md` — delete `## Verification` section (D4).
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — delete `Verification:` + bash block (D5).
- `.claude/skills/cast-satellite-status-report/SKILL.md` — delete checklist line 107 (D6).
- `.claude/skills/cast-draft-changelog/SKILL.md` — delete checklist line 117 (D6).
- `.claude/skills/test-audit-satellite-network/SKILL.md` — delete checklist line 136 (D6).
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` — `## Test Harness` → `## Fixture Coverage`, drop command + prose (D3).
- `.claude/skills/arch-define-entity/kit/quickref.md` — drop the `bun test` paragraph+block, keep the Leaf 9 check (D7).
- `.claude/skills/dev-cf-domain-purchase/SKILL.md` — delete checklist line `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts exits 0` (revised D9).
- `.claude/skills/meta-create-extension/SKILL.md` — delete the `## Inline Verification` section (its only content runs the missing verifier) and the checklist line naming it (revised D9).

No shared test resources; single file-owner unit, so no intra-leaf ordering.

## Doc checklist

- Agent docs changed: the 8 files above (each line-listed under U1).
- Human docs: none — `docs/`, `README*` and `.claude/workflow/` hold no references to the removed commands (verified by grep at d96cde15e4).
- No `learnings/LESSONS.md` line added: no mechanism failure occurred in this leaf.

## Verification

1. Apply U1 edits, commit on the leaf branch `client-skill-verify`.
2. `akrogon run-check --name skill-verify-grep-p1 -- sh -c 'find .claude/skills -type f \( -name "SKILL.md" -o -path "*/kit/*.md" -o -path "*/references/*.md" \) -print0 | xargs -0 grep -nE "bun run test:|bun test |hooks:typecheck|hooks:verify|framework:verify|skills:scan"'` — output must be exactly the 5 framework-scoped lines; paste into `implementation/report.md` head.
3. `akrogon run-check --name skill-verify-grep-bun3 -- sh -c 'find .claude/skills -type f \( -name "SKILL.md" -o -path "*/kit/*.md" -o -path "*/references/*.md" \) -print0 | xargs -0 grep -nE "bun (run test:|test |[^ ]*\\.test\\.|[^ ]*/tests?/|[^ ]*run-fixtures)"'` — no output (zero hits, grep exit 1); paste into the report.
4. `akrogon run-check --name skills-scan -- bun run skills:scan --json` — exit 0.
5. Report records the P2-at-base red output above, C1/C2, and the Limitations.

No `merge_checks` or whole-suite requirement is added; merge verify on every framework commit remains the framework-defect backstop (readiness.yaml proof `cat issues/config.yaml` → `merge_checks verify is bun run framework:verify`).
