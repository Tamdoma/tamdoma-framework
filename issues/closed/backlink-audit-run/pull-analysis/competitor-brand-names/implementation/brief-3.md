# Sub-brief 3 (unit W2): site-tree recording mechanics + spine re-capture

## 1. Goal

Implement plan decision D9 for leaf `competitor-brand-names`: the spine capture records the site-level vocabulary writes of the analysis session, then both analysis recordings are re-captured so extraction, `competitor_brands` manifest import, `schema_version: 2` findings and the new counting semantics land in the replayed spine. Turns the 9 currently-red spine tests green.

## 2. Numbered acceptance criteria

1. `capture-audit.ts` seeds `kit/fixtures/pull-slice[−second]/site/target-vocabulary.yaml` into `<consumer>/seo/fixture-heating.test/target-vocabulary.yaml`, and records site-level input/output trees under `recordings/<case>/site-input/` and `site-output/` (files relative to `seo/<site>/`, tokenized like run files; unchanged-from-seed files skip output, same rule as `recordRun`).
2. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` produces a new `recordings/analysis-happy/` whose `site-input/target-vocabulary.yaml` carries the seeded operator `competitor_brands` entry for `fixture-rival-two.test`, `site-output/target-vocabulary.yaml` additionally carries the extracted `fixture-rival.test` entry, and `output/manifest.json` carries both under `competitor_brands`.
3. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-second` produces a new `recordings/analysis-second/` whose `input/manifest.json` already carries `competitor_brands` (reuse — no re-extraction) and whose `prior-pack/findings.json` reports `schema_version: 2` (because run-1 is re-promoted from the new analysis-happy recording).
4. `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` ends fully green on the new recordings.
5. `recordings/README.md` or the fixture README gains one line noting the `site-input`/`site-output` layout.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — `seedRun`, `recordRun`, `collectFiles`, `copyTokenized`, `promotePriorRun`.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` — already committed `seedSiteTree`/`overlayExtraction`/`siteInputFiles`/`siteOutputFiles` helpers; the capture must produce the trees they read (`site-input`, `site-output`, files relative to `seo/<site>/`).
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — the red assertions; do not edit the test.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/site/target-vocabulary.yaml` and `pull-slice-second/site/target-vocabulary.yaml` — the seeds to copy.
- `issues` brief/design for context only: the analysis session now runs a competitor-brand extraction step before rebuild (`whole-skill-analysis.md`).

## 4. Change list and needed interfaces

Owned paths:

- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`
- `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` (one-line layout note)
- `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/**` and `recordings/analysis-second/**` (regenerated)

Mechanics: in `seedRun`, after the manifest write, copy every file under `<slice>/site/` into `<consumer>/seo/<SITE>/` preserving relative names; track them as a site snapshot the way `seedFiles`/`snapshot` track run files. In `recordRun`, also write `site-input/<rel>` for each seeded site file and `site-output/<rel>` for each site file that changed on disk. Replay helper contract (already committed, do not change): `site-input/` and `site-output/` under the recording root, paths relative to `seo/<site>/`, `<consumer>` tokenized.

## 5. Do-not, reasons and exceptions

- Do NOT edit `.claude/hooks/tests/backlink-audit-spine.test.ts` or `replay.ts`; planned tests are locked. A wrong expectation is a mismatch to A.
- Do NOT change skill code (`scripts/lib/pull-rebuild.ts`, `run-diff.ts`) or subroutine docs — landed in wave 1.
- Do NOT hand-edit recorded outputs. If the recorded session omits an expected output, fix the seed/instructions or flag a mismatch; do not fabricate.
- Capture requires a clean committed tree: commit machinery changes first, then run captures; commit recordings as a separate commit.
- The capture launches a real `claude -p` session (minutes). Run it in the background (`nohup … > $TMPDIR log`) and poll; never leave it attached to a tool call that will time out. The machine has the operator Claude Code login (readiness proof exists).
- The capture must run in THIS worktree (`/home/ivan/.akrogon/worktrees/framework/competitor-brand-names-u3`), not the leaf worktree.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Commit machinery changes (`capture-audit.ts`, README) first.
2. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (backgrounded; wait on exit status).
3. Inspect `recordings/analysis-happy/` site trees + `output/manifest.json` `competitor_brands` + `findings.json` `schema_version: 2`.
4. `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts --case analysis-second` (backgrounded).
5. Run the spine test; iterate.
6. Commit recordings + machinery as final commit(s).

Advisory size: ~2 source files + regenerated recordings, under 60 turns (captures dominate wall time, not turns).

## 7. Commands

- `cd <worktree> && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — must end green.
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Full spine test green on regenerated recordings; capture meta.json files show new `recorded_at`/`revision`; committed. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
