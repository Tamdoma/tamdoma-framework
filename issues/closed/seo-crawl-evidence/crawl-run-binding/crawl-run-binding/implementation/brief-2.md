# Sub-brief 2: ingest/triage subroutine docs — Run Artifacts contract

## 1. Goal

Land plan decision D10: the ingest subroutine documents crawl-root run artifacts via an empty `Run Artifacts` registry table and names `provenance.json`/`manifest.json` as run metadata never treated as handler candidates; the triage evidence rule names the bound run's CSV exports and the Run Artifacts table.

## 2. Numbered acceptance criteria

1. `spider-findings-ingest.md` Discovery Rules: after the existing step `4. Scan raw/ and merge in files missing from the manifest so partial manifests do not hide usable exports.` add: `5. Read each crawl-root file listed in the Run Artifacts table. A listed file that is absent follows its row's conditional rule. Crawl-root `provenance.json` and `manifest.json` are run metadata, never handler candidates.` (renumber the following Discovery Rules items 5→6, 6→7, 7→8).
2. Same file: add `### Run Artifacts` section between `### Saved Reports` and `## Conditional Handler Rules`, one sentence (crawl-root JSON files written beside `raw/` by the pull; provenance.json and manifest.json are run metadata and are never handler candidates), then the exact table `| Handler | File | Shape | Output Categories | Extraction Notes |` with the divider row and ZERO data rows.
3. `spider-findings-triage.md` Governing Rules first bullet becomes: `- Severity and fixability must be traceable to evidence already present in `findings.json`, from the bound run's CSV exports or the JSON files in ingest's Run Artifacts table.`
4. `bun test integrations/tests/seo-spider-subroutines.test.ts` passes (its `ingest discovers crawl-root run artifacts…` case asserts: `### Run Artifacts`, `Handler | File | Shape | Output Categories | Extraction Notes`, `provenance.json`, `manifest.json`, `never handler candidates`, `Read each crawl-root file listed in the Run Artifacts table`, `Run Artifacts table` in triage, zero data rows in the section's table).

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (Discovery Rules `:58-62`, Saved Reports end before `## Conditional Handler Rules`)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (`:55` first Governing Rule)
- `integrations/tests/seo-spider-subroutines.test.ts` — the asserting test (do NOT edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the two `.md` files above only. Wave 1, no prerequisites, no shared test resource. Existing test file `seo-spider-subroutines.test.ts` is A's — read it, never edit it.

## 5. Do-not, reasons and exceptions

- Do NOT add rows to the Run Artifacts table — locked design says empty in this leaf (schema-capture adds rows later).
- Do NOT change the allowed-category set, severity/fixability tables, handler rows, or frontmatter — out of scope.
- Do NOT edit the test file or any code file.
- Do NOT reword unrelated lines — minimal diff.
- Conflicts (e.g. a needed different table shape) return a mismatch with evidence; A revises the brief. Restated: test edits, extra table rows, and edits outside the two files are out of scope except via a revised brief.

## 6. Ordered steps

1. Read the asserting test case and both files' relevant sections.
2. Edit `spider-findings-ingest.md` (new Discovery Rules step + renumber, `### Run Artifacts` section).
3. Edit `spider-findings-triage.md` (first Governing Rule).
4. `bun test integrations/tests/seo-spider-subroutines.test.ts` — green.
5. `bun run lint` on the two files if biome covers md (check `bunx biome lint` on them; markdown is generally not linted — skip if biome ignores it).
6. Commit your chunk.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run test:changed'\'''
```
AKROGON_BASE=`5870a83d16328d25fd878834351dea6dce837eb6`. The direct `bun test` above is the fast loop; the run-check may wait on a shared repo permit — let it finish, never kill it. Its exit may be red only on unit-1-owned fails (seo-spider pull/shared tests) if it runs before those land; report actual output.

## 8. Done-when, evidence and report

The asserting test passes; only the two `.md` files changed; commit made. Paste results and commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
