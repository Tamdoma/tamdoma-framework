# Worker brief 3 (U3) — respell every angle-bracket path placeholder

## 1. Goal

Respell every `<site-slug>`, `<run_id>`, `<timestamp>`, `<run_root>` occurrence (frontmatter `outputs_written`, `inputs` descriptions, and prose) in 16 owned files to the `[key]` substitution spelling (plan decision D4):

- `<site-slug>` → `[site_slug]`
- `<run_id>` → `[run_id]`
- `<timestamp>` → `[run_id]`
- `<run_root>` → `[run_root]`

Also reduce `libraries/url-normalisation.md`'s target-URL slug rules to a pointer at the resolver script (design: writer and checker share one rule).

## 2. Numbered acceptance criteria

1. `grep -n '<' <each file>` shows no `outputs_written` path with angle brackets, and no `<site-slug>`/`<run_id>`/`<timestamp>`/`<run_root>` anywhere in these 15 subroutine/doc files:
   - `subroutines/analysis/competitor-benchmark.md`
   - `subroutines/analysis/diff-vs-prior-run.md`
   - `subroutines/analysis/disavow-tail-build.md`
   - `subroutines/analysis/findings-consolidate.md`
   - `subroutines/analysis/toxicity-tiering.md`
   - `subroutines/data/ahrefs-anchors-pull.md`
   - `subroutines/data/ahrefs-backlinks-pull.md`
   - `subroutines/data/ahrefs-competitor-pull.md`
   - `subroutines/data/ahrefs-referring-domains-pull.md`
   - `subroutines/data/csv-normalise.md`
   - `subroutines/finalize/promote-deliverable.md`
   - `subroutines/prep/csv-ingest-doctor.md`
   - `subroutines/report/render-client-report.md`
   - `subroutines/report/render-team-report.md`
   - `subroutines/validation/anti-ai-smell.md`
   - `subroutines/validation/source-citation-check.md`
   - `docs/diff-resolution.md`
2. `libraries/url-normalisation.md`: the "Rules" numbered list and the target `site_slug`/`target_url` derivation text are replaced by a pointer to `scripts/resolve-run-identity.ts` as the single owner of that rule (one short paragraph + the Inputs/Outputs contract kept as documentation of what the resolver accepts and returns); the "Competitor Slug Derivation" section stays byte-identical, and `<site-slug>` in the Outputs line is respelled to `[site_slug]`.
3. Every `outputs_written` entry keeps its existing `description` field if present and gains none if absent (pre-existing shape warnings stay warnings).
4. `bun run hooks:parity` and `bun run contracts:verify` pass.

## 3. Read-first list

- The 16 files themselves — the angle spellings live in `outputs_written` frontmatter, `inputs` descriptions ("Path shaped as seo/<site-slug>/..."), procedure prose, output tables, verification checklists.
- `.claude/hooks/infrastructure/subroutine-registry.ts` ~line 74 — `substituteTemplateSegments` shows `[key]` is the substitution spelling.
- `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts` — may not exist in your worktree yet (a sibling worker creates it); the pointer text names this path regardless.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Mechanical respell in 15 files + the url-normalisation pointer rewrite in 1 file. In prose path shapes, use the declared template spelling: `seo/[site_slug]/backlink-pulls/[run_id]/...`. Where prose previously wrote `<run_root>` to mean "the resolved run directory", write `[run_root]` (e.g. `[run_root]/findings.json`); `<run_root>` appears in `anti-ai-smell.md` `outputs_written` paths (`<run_root>/pass-2-note-team.md` → `[run_root]/pass-2-note-team.md`) and in `source-citation-check.md`/`findings-consolidate.md`/`whole-skill-analysis.md` prose — but the phases file is NOT yours (U2 owns it); do not touch `subroutines/phases/*.md` or `prep/target-resolution.md`.

Do not touch `scripts/verify-toxicity-and-spam-signals-kits.py` — it is a python verifier with illustrative expected paths, explicitly excluded by plan decision D10.

## 5. Do-not, reasons and exceptions

- Do not touch `subroutines/phases/*.md`, `subroutines/prep/target-resolution.md`, `SKILL.md`, or anything under `.claude/workspaces/` — other units own them; concurrent edits collide. Exception: none.
- Do not write or edit test files — planned tests are A's proof. Exception: none.
- Do not reword prose beyond the respell and the url-normalisation pointer — minimal diff. Exception: none.
- Do not change `[key]` spellings that already exist, remove `outputs_written` entries, or alter descriptions — minimal diff. Exception: none.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `grep -rn '<site-slug>\|<run_id>\|<timestamp>\|<run_root>'` inside your owned files to build the edit list. (~10 turns)
2. Respell the 15 mechanical files. (~40 turns)
3. Rewrite `libraries/url-normalisation.md` slug section to the pointer. (~10 turns)
4. Re-grep to verify zero angle placeholders in owned files.
5. Run `bun run hooks:parity && bun run contracts:verify`.

Advisory size: 16 files, under 80 turns.

## 7. Commands

In your worktree, after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
AKROGON_BASE=2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9 && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Zero angle placeholders in owned files; url-normalisation points at the resolver; parity/contracts green; one commit with only the 16 files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
