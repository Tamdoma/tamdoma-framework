# Design: pagespeed-rank-preflight

## Binding decisions, verbatim

From `issues/chart/website-speed/forks/pagespeed-rank.md`, A's pick under autopilot (2026-10-23): O1, the preflight ranks.

Reason: it removes the skippable step instead of guarding it. The ranking moves into a deterministic script the analysis route already must run, so a crawl folder with `pagespeed.json` always gets a fresh ranked file, old folders included, with no model-facing change and no paid capture. A ranked file is then absent only when no PageSpeed data was collected, which is what "data gap" should mean.

Foreclosed: O2 ingest gains its own rank step (changes model-facing instructions, needs a paid `claude -p` capture under an operator-approved grant); O3 preflight fails when the ranked file is missing (keeps the skippable second step); O4 `pagespeed collect` writes the ranked file (reverses the skill-to-integration dependency and misses folders collected before the fix).

- D1. Ranking runs inside `check-ingest-input-completeness.ts` on every tier, before the full-tier completeness check, whenever `<crawl root>/pagespeed.json` exists; it always rewrites `pagespeed-ranked.json` and never trusts an existing one.
- D2. `rank-pagespeed.ts` keeps its CLI and exports its ranking function, running `main()` only when executed directly, so one ranking definition serves both callers.
- D3. The C3 rank line in `whole-skill-crawl.md` is removed so ranking has one owner. `spider-findings-ingest.md` is not edited, so no capture session is needed.
- D4. Partial, no_data, quota_exhausted and failure slot statuses pass through unchanged, as `rank-pagespeed.ts` bands only `measured` slots today.
- D5. An unparsable `pagespeed.json` fails the preflight with exit 2 naming the file, never a silent gap.

Exclusions: the Lighthouse build gate (leaf `lighthouse-floor-gate`) and brand image encoding (leaf `brand-raster-webp`) do not belong here.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: the product is deterministic Bun scripts, so every criterion is proven at the CLI boundary by spawning the real scripts on temporary crawl folders inside the skill's existing `bun:test` suites; criterion 1 shows its test red on the base before the change. No model stage changes: `spider-findings-ingest.md` and the preflight's stdout contract stay as they are, and no committed recording holds a `pagespeed.json` (`find kit/fixtures -name 'pagespeed*.json'` returned nothing on 2026-10-23), so no recording is re-captured and no paid model call runs. Doc-contract tests that assert the removed C3 rank line are false expectations after D3 and are deleted or rewritten with that reason; no new test copies another file's entries.

## Leaf architecture

Owned surfaces:

- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`: export a function taking the crawl root (or the parsed file plus rules) that returns or writes the ranked projection; `main()` runs only under `import.meta.main`.
- `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts`: after manifest validation and before the `tier !== "full"` early return, rank `<dirname(manifest)>/pagespeed.json` when it exists. Parse failure exits 2 through the script's existing usage/IO error form, naming the file.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` C3: remove the rank paragraph; collection and its slot-count report stay.
- Tests: `.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` (preflight cases), `test/rank-pagespeed.test.ts` (CLI unchanged), and `integrations/tests/seo-spider-subroutines.test.ts` assertions at about `:220-223` and `:250` that require the crawl doc to name `rank-pagespeed.ts`.

State the change alters and its consumers:

- `pagespeed-ranked.json` presence: read by the model-run ingest pagespeed handler (`spider-findings-ingest.md:175`) and triage bands (`spider-findings-triage.md:144-146`). After this leaf the file exists whenever `pagespeed.json` exists and the preflight ran; the handler's gap rule is unchanged and becomes accurate.
- The preflight's stdout and exit codes: consumed by ingest step 2 (`spider-findings-ingest.md:77`). Unchanged for valid inputs; a new exit-2 case for an unparsable `pagespeed.json` fits step 2's existing "usage or IO error; report it and stop" rule.
- Existing test `seo-findings-ingest.test.ts:249` ("absent pagespeed-ranked.json never appears in the incomplete set") stays true and is kept.

Open for the plan: whether the exported function writes the file itself (atomic tmp-then-rename as `main()` does today) or returns the projection for the caller to write; either keeps one ranking definition.

Open for the plan: the remediation-plan wording in the recorded fixtures that tells an operator to run `rank-pagespeed.ts` is recorded model output and is not hand-edited.
