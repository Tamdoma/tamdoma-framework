# Pagespeed rank

## Question

Q1. Which step owns turning `pagespeed.json` into `pagespeed-ranked.json`, so an analysis run on a crawl folder that holds measured PageSpeed data never reports it as a data gap?

### Carries

- Agent finding at intake: the analysis boundary recomputes the ranked projection from raw `pagespeed.json`, never trusting file age, and keeps the partial, no_data and failure statuses (A,B after rebuttal B7, B8, B10).
- #376 expected behavior: "When `pagespeed.json` exists, the audit ranks it, or the preflight fails."

## Findings

- Ranking today is a second prose command in the crawl route, `subroutines/phases/whole-skill-crawl.md:62` (C3), after `bun run integration pagespeed collect`. (better-than-training, inspected 2026-10-23)
- The analysis route is `validation/spider-findings-ingest` then `validation/spider-findings-triage` (`SKILL.md:289-291`). Ingest is model-run, there is no ingest script. Its step 2 already runs the deterministic preflight `scripts/check-ingest-input-completeness.ts --manifest-path <manifest>` (`spider-findings-ingest.md:77`) and its checklist requires that run (`:231`). (better-than-training)
- The preflight returns `{"complete":true}` at once for core and extended tiers (`check-ingest-input-completeness.ts:66-69`) and treats run artifacts as outside its check by design (`:16-18`, `:83`). The crawl root is `dirname(manifest)`, the same folder that holds `pagespeed.json` (`:71`, `whole-skill-crawl.md:62`). (better-than-training)
- The pagespeed handler row reads `pagespeed-ranked.json` and emits `data_not_available` when it is absent (`spider-findings-ingest.md:175`). Triage bands come from that file (`spider-findings-triage.md:144-146`). (better-than-training)
- `rank-pagespeed.ts` is pure over `pagespeed.json` plus `data/cwv-thresholds.yaml`, writes atomically, and calls `main()` at module top (`scripts/rank-pagespeed.ts:71-100`). It already imports `integrations/pagespeed/shared`, so the dependency runs skill to integration. (better-than-training)
- A leaf that changes `spider-findings-ingest.md` instructions runs one real `claude -p` capture session and commits it (`test/ingest-recording.test.ts:5-10`, recordings under `kit/fixtures/recordings/`, `meta.json` launch model `claude-sonnet-5-5`, about 200 s). That is a paid model launch needing an operator-approved grant. (better-than-training)
- Doc-contract tests pin the current wording: `integrations/tests/seo-spider-subroutines.test.ts:181`, `:220-223` (crawl doc contains the rank command), `:227-250`. (better-than-training)
- Outside sources: none searched. The question is about this repository's own step ownership, so inspected code is the strongest tier.

Options:

- O1. The preflight ranks: `check-ingest-input-completeness.ts` imports the rank function and writes `pagespeed-ranked.json` from `pagespeed.json` on every tier before its completeness check, whenever `pagespeed.json` exists. C3 drops its rank line. The ingest instructions stay unchanged, so no paid capture session is needed. Cost: a script named "check" also writes one derived file.
- O2. Ingest gains its own step that runs `rank-pagespeed.ts`. Clean ownership, but it changes model-facing instructions, so it needs a paid `claude -p` capture under an operator-approved grant and waits for that approval.
- O3. The preflight fails when `pagespeed.json` exists without a ranked file. It keeps the skippable second step and only makes the skip loud. Ingest then stops and someone has to rerun rank by hand.
- O4. `pagespeed collect` writes the ranked file. That reverses the dependency (integration reading skill thresholds) and leaves crawl folders collected before the fix silent.

## Taken

A's pick (autopilot, 2026-10-23): O1.

Reason: it removes the skippable step instead of guarding it. The ranking moves into a deterministic script the analysis route already must run, so a crawl folder with `pagespeed.json` always gets a fresh ranked file, old folders included, with no model-facing change and no paid capture. A ranked file is then absent only when no PageSpeed data was collected, which is what "data gap" should mean.

Rejected: O2 costs a paid model session and an approval wait for the same behavior. O3 keeps the fragile second step. O4 reverses the dependency direction and misses existing folders.

Binding decisions:

- D1. Ranking runs inside `check-ingest-input-completeness.ts` on every tier, before the full-tier completeness check, whenever `<crawl root>/pagespeed.json` exists; it always rewrites `pagespeed-ranked.json` and never trusts an existing one.
- D2. `rank-pagespeed.ts` keeps its CLI and exports its ranking function, running `main()` only when executed directly, so one ranking definition serves both callers.
- D3. The C3 rank line in `whole-skill-crawl.md` is removed so ranking has one owner. `spider-findings-ingest.md` is not edited, so no capture session is needed.
- D4. Partial, no_data, quota_exhausted and failure slot statuses pass through unchanged, as `rank-pagespeed.ts` bands only `measured` slots today.
- D5. An unparsable `pagespeed.json` fails the preflight with exit 2 naming the file, never a silent gap.

Consultant dissent: none (single slot; B dropped 2026-10-23).
