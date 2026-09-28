# Review A: design-facts-only

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `64843ba83` ("design-facts-only: cut design system to client facts, advisory taste rules")
Debate: `debate: no` — no positions/rebuttals exist, as expected.

## Verdict: nits

All 18 done-criteria verified against the diff and live runs. No Fix findings.

## Criteria evidence

- C1/D1: `pattern-tokens-template.yaml` — `motion:` block and `google_fonts_url` deleted; `client_fonts {assets_root, fonts: []}` added with the exact 10-field entry; `font_family.heading`/`body` gated on client-supplied roles; `reduced_motion` (line 202), color and contrast blocks intact.
- C2/D3: `verify-token-contrast.ts` gate functions byte-untouched; self-test gains `verify-refuses-failing-pair`, `stamp-refuses-failing-pair` (both expect `CONTRAST_SURFACE_FOREGROUND`, exit 1) and `stamp-operator-tooling`/`verify-operator-tooling` pass cases on a new-shape tokens file.
- C3/D2/D4: SKILL.md aesthetic prose, Design DNA mentions, motion exception and motion tokens-list entry all deleted; Step 4 records client fonts only from `existing_brand_guidelines`/`brand_assets_path`, records none when none supplied; catalog row 207 and font validation rewritten. `admin-bootstrap-operator-ds-core.ts` untouched (not in diff). `typography-scale.md` records the system entry with `source: system`, `access.status: not-needed`, `owner: operator`, `embed_url: null`, `files: []`.
- C4: owned-files grep for the 7 Google-only patterns returns nothing (exit 1, verified).
- C5/D6: `principles-design.md` covers accessibility, brand fidelity, readable content, working interactions, artifact fidelity; taste sections and "absolute" wording gone; "Fidelity Over Interpretation" verbatim.
- C6/D7: five rules carry `severity: advisory`, `binds_to_pass: 1`, `failure_output.blocks_phase: false` in INDEX table + YAML and each rule frontmatter; density-capped rule files diff empty (verified).
- C7/D8: audit SKILL severity table says advisory rules are loaded, reported, never block; `Severity` type gains `'advisory'`; blocking still derived from `failure_output.blocks_phase`.
- C8/D9/D10/D11: fixtures 02/07/08/09/11 flipped to `blocking: false` with ids kept; fixture INDEX purpose lines updated; new `15-client-font-exempted` (Inter listed, `rule_ids: []`) and `16-client-font-unlisted` (advisory finding); `schemaDriftBlocks` validates live rules then asserts a severity-mismatched rule throws `RULE_SCHEMA_MISMATCH` — no disk mutation.
- C9/D5: Step 4.5, `media_path` description, photo checklist, `quickref.md` and the commented `photo_treatment` block carry no overlay/filter/aspect/object-fit/radius values; each rule names its source; no client rules means no block. Consumers tolerate absence: `media-asset-integration.md:195` reads it only "if `photo_treatment` section exists"; `variant-assembler.md` Step 6.5 writes `_photo-treatments.yaml` from variants, not from tokens.
- C10/D12: smoke names content-verify from the unit stem (`phases[end].name` minus `-prep`/`-finalize`); `single-phase.md` and `phase-triple.md` fixtures added and pass; in-memory `mockups-prep-content-verify` misname case fails adjacency as required.
- C11: all five gates rerun by reviewer, exit 0 (below).
- D13: `design-system-template.md` font import + motion rows, deliverable `design.md` 19-26/73-75, both `visual-validation.md` typography rows rewritten to client-font wording.
- D14: `.temp/homepage-variant-process/design-facts-only/audit-fixtures.log` exists, 30/30 PASS; report names path + exit 0.

## Checks rerun (reviewer)

- `bun run test:token-contrast` → `[PASS] token-contrast fixtures verified`, exit 0.
- `bun run test:audit-design-impeccable` → 30/30 PASS, exit 0.
- `bun run skills:scan` → compliant=82, failures=0, exit 0.
- `bun run contracts:verify` → `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` outputs_written warnings, untouched by this leaf).
- `bun run hooks:verify` → all scans PASS, exit 0.

## Nits

- N1: `.claude/hooks/tests/context-loading-coverage.md` is regenerated outside the plan's file list (adds `arch-discover-providers`, `dev-build-astro` `phases/version-migration` target; drops `dry-run-pool-check`, `regenerate-layout-only`). Verified it is a generated artifact refreshed by the blocking `hooks:verify-libraries` scan; the base file was stale against the live tree, so committing the regeneration keeps the worktree clean. Not a defect.
- N2: `detect()` exempts via substring (`family.includes(exempt)`), so a client family that is a substring of an overused name (e.g. "Aria" vs "Arial") would suppress the finding. Fixture-harness fidelity only; real font lists make this unlikely.
- N3: fixture dirs keep `hard-fail-*` names while findings are now advisory. Cosmetic; disclosed in the report.

## Docs check

`docs/reference-index.md` names none of the changed files; no documented behavior claims to re-verify. No `AREA.md` files in the diff.

## Merge (slot A)

- Rebase: `git fetch origin` + `git rebase origin/main` — clean, no conflicts. Prior reviewed head `64843ba83`, rebased head `06b996bc1`, target `origin/main` `9627ec509`. No range-diff needed (no conflict resolution).
- Post-rebase `AKROGON_BASE`: `9627ec5097fb12c995ad276379064af88b4a3757`.
- Checks on rebased head (all exit 0):
  - `bun run hooks:parity` → 17 pass, 0 fail.
  - `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings unchanged).
  - `bun run hooks:selftest` → 1574 pass, 0 fail.
  - `test_changed` (AKROGON_BASE set): parity 17/0 + contracts ok.
- Push: `git push origin HEAD:main` → `9627ec509..06b996bc1`, fast-forward.
- Lesson recorded for N2: `learnings/LESSONS.md` line + `learnings/history/2026-09-23-substring-exemption-over-matches.md` in the registered checkout, left for operator commit.
