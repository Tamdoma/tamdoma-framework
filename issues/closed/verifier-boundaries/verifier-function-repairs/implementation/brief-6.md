# Brief U6: gate and doc text updates

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verifier-function-repairs-u6`
Plan: `issues/open/verifier-boundaries/verifier-function-repairs/plan.md` decisions D4–D8 (documentation surface). Plan wave 3, unit U6. Runs only after U2–U5 land — verify claims against the landed code before writing.

## 1. Goal

Docs and gate descriptions match the landed behavior: moved verdicts described as non-blocking review findings, the build-origin record's new fields documented, video coverage and the `STAND_IN_SRC` severity change documented.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/verification-gates.json`:
   - `sitemap-shape` description: `SITEMAP_UNNECESSARILY_SPLIT` and flat-file exclusivity (`SITEMAP_MULTIPLE_ARTIFACTS`) are review findings, not blockers; the record now carries `format`/`trailing_slash` alongside `site`/`base`/`built_root`/`build_id`/`built_at`/`routes`.
   - `consent-lifecycle` description: analytics detection keys on real loader scripts and consent calls in script bodies, not string mentions; `data-consent-accept` marker absence is a review finding.
   - `architecture-compliance` description: literal text in pages (Check 5) is warning-only even under `--strict`.
   - `dev-build-emdash/verification-gates.json` `sitemap-shape`/`consent-lifecycle` descriptions updated the same way.
2. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`: the `sitemap-shape` bullets (~:113, :182-183, :248, :334) and `consent-lifecycle` bullets (~:117, :197-198, :251, :342) updated; the "Missing or unnecessarily split sitemap" repair-table row still tells the reader to fix the split but frames it as a review finding to clean, not a gate failure.
3. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`: state that verifier detection is operation-shaped (loader script src / `?id=` loader assignment / `gtag('consent', 'default'|'update')` in script bodies; marker `data-consent-accept` checked as a DOM attribute and reported as a finding).
4. `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` (:27, :49, :81-82), `resolve-src.md` (:10, :19-20), `severity-rules.md` (:9): `STAND_IN_SRC` is a PASS-level review finding (recorded in `classifications`/citations), not FAIL. Add one line for video: `<video>` poster/src/source bindings are covered as `media_kind: 'video'`, missing poster binding is `EMPTY`.
5. `.claude/skills/test-verify/subroutines/verify/image-coverage.md` (:54, :58, :61, :69): stand-ins listed as non-fail; FAIL list drops `STAND_IN_SRC`; video coverage line added.
6. `.claude/skills/_shared/libraries/meta-slice/meta-slice.md`: if U1's line is not already there, name `file-route` as the route-key authority. (U1 owns this line — only patch it if U1 missed it.)
7. Every claim you write is verified against landed code: read the merged `verify-sitemap.js`, `verify-consent-lifecycle.js`, `scan-helpers.js`, `image-slot-coverage` lib before writing — do not describe planned behavior that did not land.

## 3. Read-first

- The landed diffs on the lane (`git log`/`git diff` vs HEAD~ on the files above).
- The doc files listed in criterion sections.
- `ponytail.md` in the skill folder.

## 4. Change list

Owns only the named files:
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-emdash/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`
- `.claude/skills/_shared/libraries/image-slot-coverage/{INDEX,resolve-src,severity-rules}.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` (only if missed)

## 5. Do-not, reasons, exceptions

- Do NOT rewrite sections beyond the named claims — minimal doc edits.
- Do NOT document `SCHEMA_DOUBLE_JSONLD` or `@graph` packaging — schema verdicts are a different leaf.
- Do NOT add doc claims about `dist_root` — that contract is unchanged.
- A doc claim that landed code contradicts → report the mismatch, do not paper over it. Exception is a revised brief from A.

Reasons restated: doc edits track landed behavior only; sibling leaf surfaces are excluded.

## 6. Ordered steps (≈8 files; ~15 turns)

1. `git log --oneline` on the worktree; read the diffs of the four landed code surfaces.
2. Edit the two `verification-gates.json` files.
3. Edit `post-build-gate.md` named bullets/rows.
4. Edit `consent-lifecycle.md`.
5. Edit the three image-slot-coverage docs + `image-coverage.md`.
6. Check `meta-slice.md`.
7. `bun run contracts:verify` if it validates these files; else run it anyway as the configured check.
8. Commit (docs-only; no Test-Change trailers needed unless a `test/`/`fixtures/` path changes — none should).

## 7. Commands

```
AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Doc claims match landed code; checks pass; commit id reported. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
