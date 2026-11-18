# Review A: catalog-columns

Base `1e182f02d26193f653485106a29599e809a1c9fb`, reviewed head `95ec11b6235bb78ae339a851dc2960a75e8330ee` (4 commits, 56 files, +640/-654). Working tree clean.

## Scope checked

- Full diff read: 44 SKILL.md catalog tables (3 header shapes handled correctly: standard 6→4 cells, combined 5→4 on `dev-create-pitch`/`dev-index-urls`, trailing 5→4 on `dev-cf-workers-setup`), 10 producer files, 2 learnings files, 1 Output-section line.
- Id preservation: `implementation/check-c2-idcompare-1795018861937-3336860.log` — base-vs-head catalog id sets identical.
- Table integrity: scripted per-file cell-count check across every `## Subroutines` table — no row with a differing cell count.
- Shape validity: `implementation/check-c2-scan-1795018862206-3337364.log` — `compliant=98 failures=0 shape_findings=0`.
- Absence: `implementation/check-c1-grep-1795018857839-3335844.log` — zero `key inputs|key outputs|key_inputs|key_outputs` matches outside `.jsonl`.
- Lesson: diff shows the LESSONS.md line removed and `Applied` appended; mechanism stopped because no catalog column remains to restate inputs — satisfies the Retire rule.
- String-scanning gates: `verify-toxicity-and-spam-signals-kits.py` `assert_skill_registration` caught the one consumer reading SKILL.md strings — repaired in-head by relocating the five contract strings to `## Output`; re-checked green (`check kits-check: 0`). `verify-canonical-pull-fixture.py` and `dev-lens-connector` halt-code greps checked for collateral — none (only prose cells removed; no `HALT:` code strings touched).
- `akrogon verify` on head 95ec11b623: green receipt.

## Findings

### Fix

None.

### Nits

- N1: `Applied 2026-11-18 by 638992444c` cites the pre-amend commit object rather than the landed lane commit `baf52fce73`. Deferred: the object exists and the history file records the case; no consumer reads the id. Promoted to a Fix if a lifecycle tool ever resolves Applied-line hashes against the branch.
- N2: The new `## Output` line in `test-audit-backlink-portfolio/SKILL.md` restates toxicity artifact names (`ToxicLinkRow[]` etc.) already declared in `subroutines/analysis/toxicity-tiering.md` front matter — a small restatement kept intentionally because `assert_skill_registration` (in-repo check, not editable under this leaf's scope) greps SKILL.md for them. Documented in report.md. No consequence today; if the subroutine's declared outputs change, the line can drift — same staleness class the leaf removes elsewhere, confined to one line and one consumer that enforces it.

## Docs

`skill-shape-contract.md` and `common-boilerplate.md` were the affected doc surfaces; both edits keep the contracts coherent (required columns and sort rule intact). No `AREA.md` in the diff; no other documented behavior changed.

## Verdict

nits
