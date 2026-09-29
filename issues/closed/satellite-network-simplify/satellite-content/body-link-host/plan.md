# Plan: body-link-host (slot B synthesis, debate off)

Direct synthesis from brief + locked design. No positions or rebuttals exist (`debate: no`).

## Context

Run-13 rehearsal failed site-2 network-build audit with `CLIENT_LINK_PAYLOAD_MISSING planned 16, present 15; missing: saguaro-mechanical, position body, reason planned_position_mismatch`. Chain: batch worker emitted no `[[BODY_LINK_HOST]]` (no instruction tells it to), `injectClientLink` recorded `no_natural_host` in `04-content/refusals.json`, finalize omitted the link, `checkLinkPayload` reads only `link-plan.json` and failed. Design verdict: one leaf does both. Workers get explicit sentinel instruction, and the audit excuses a planned link only on a matching refusal. Foreclosed: dropping the payload check, failing every refusal at finalize.

## Decisions

- D1 Single source for the worker rule is `write-satellite-batch/SKILL.md`. Add one rule to the Page-unit bullet: when the brief's `client_link.position` is `body`, emit exactly one sentinel at the injected subroutine's host spot; when the subroutine says the kind never hosts a body link, record a refusal in the evidence draft instead of omitting silently. Reference the parent per-site rule, do not copy page-kind guidance. `meta-batch-slot-N` skills render the worker via `inject-context --render`, so they inherit the rule with zero copies. The JSON batch handoff carries no prose rule.
- D2 Refusal match key is page plus target only, per the locked design. A missing planned link is excused iff `04-content/refusals.json` holds an entry with `page_slug` equal to the planned slug and normalized `planned_target_url` equal to the planned URL. Normalize both sides with `URL.canParse` plus `new URL(url).href`, the same form `plannedClientLink` uses. An unparsable refusal URL never matches. Anchor, position, and reason are not part of the key; footer links never refuse (injection always succeeds), so all real refusals are body.
- D3 Audit details gain a `refused` array and keep refused links visible. `checkLinkPayload` computes all missing links as today, splits them into `refused` (D2 match) and `missing` (unexcused), and reports `{planned, present, missing, refused}` with both arrays sorted by the existing comparator. `present` keeps its current meaning (rendered count), so run-13 becomes `planned 16, present 15, missing [], refused [saguaro-mechanical]`. Status is pass iff `missing` is empty; any unexcused missing still throws `CLIENT_LINK_PAYLOAD_MISSING`.
- D4 Missing `refusals.json` means zero refusals, not a halt. `requiredInputPaths` is unchanged and gains no new `MISSING_INPUTS` path, so old sites and fixtures without the file audit as before. A present file is trusted in the shape finalize writes (validated there against `refusals.schema.json`); no new audit-side schema gate.
- D5 Batch reachability is proven by rendering, not by grepping SKILL.md alone. New `bun:test` file renders the batch worker through `inject-context --render meta-batch-slot-1` with a batch handoff fixture and asserts the rendered context carries the D1 rule. The same file asserts every `meta-batch-slot-N/SKILL.md` holds no sentinel literal (single-source guard). Build the sentinel literal by concatenation inside the test so the test does not self-match (lesson 2026-09-27).
- D6 Audit tests extend the existing client-link lane in `run-fixtures.ts`: link present passes, refused-and-missing passes with the entry in `refused`, missing with no refusal fails, refusal for a different target fails with `refused` empty. A `writeRefusals` helper writes `04-content/refusals.json` into the existing `makeClientLinkSite` tree. Existing pass and failure expectations gain `refused: []` in their exact-details assertions.
- D7 Doc updates are limited to claims describing the changed surface (lesson 2026-09-26-doc-gate). Four agent docs change; no human doc changes. Listed under Docs below.
- D8 No change to refusal format, weaver, finalize, `assemble-page.ts`, `prepare-briefs.ts` (briefs already carry `client_link.position`), link-plan injection, live-replay code, `meta-batch-slot-N` content, or preflight inputs. No new env vars. No paid API calls in any phase (operator constraint 2026-09-25).

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/skills/write-satellite-batch/SKILL.md`
- `.claude/skills/write-satellite-content/subroutines/phases/per-site.md` (step 3, the parent rule)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`injectClientLink`, `Refusal`)
- `.claude/skills/write-satellite-content/data/refusals.schema.json`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkLinkPayload`, near line 807)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (client-link lane, near line 620)
- `.claude/skills/_shared/scripts/inject-context.ts` (`--render` path)
- `learnings/LESSONS.md` (2026-09-27 self-match, 2026-09-26 doc-gate, 2026-09-13 leaf-artifacts-authoritative-checkout)

## Interfaces

- `Refusal`: `{page_slug, planned_anchor, planned_position, planned_target_url, reason, candidate_section_excerpt, probe_response, weaver_recommended_action}` from `content-weaver-contract.ts`; stored as `{_schema_version, iso_timestamp, refusals}` in `04-content/refusals.json`.
- `checkLinkPayload(siteRoot, siteId): CheckResult` in `audit-core.ts`; details is `stableJson({planned, present, missing, refused})`; throws `CheckResultHalt(CLIENT_LINK_PAYLOAD_MISSING)` iff unexcused `missing` is non-empty.
- Batch handoff: `handoff-v1` with `skill write-satellite-batch`, `work.items[]` carrying `unit_id, unit_type, spec_path, evidence_path`; rendered worker context is `write-satellite-batch/SKILL.md` body plus injected parent quickref and mapped subroutines.

## Acceptance criteria

- AC1 Batch worker instructions name sentinel placement for briefs with a planned body link, and a test proves the rendered batch worker context carries it (brief Done 1).
- AC2 `checkLinkPayload` passes a missing planned link only on a matching refusal; tests cover present-passes, refused-and-missing passes, missing-no-refusal fails, refusal-different-target fails (brief Done 2).
- AC3 The audit report lists refused links in `refused` while passing (brief Done 3).
- AC4 `write-satellite-content` tests, `test-audit-satellite-network` tests, `bun run test:satellite-fixture-network`, `bun run skills:typecheck`, `bun run hooks:typecheck`, `bun run framework:verify` pass (brief Done 4; `write-satellite-batch` has no test dir, its coverage is the new test under `write-satellite-content/test/`).

## Ordered checklist

- C1 Edit `.claude/skills/write-satellite-batch/SKILL.md`: add the D1 rule to the Page-unit bullet. Covers AC1.
- C2 Add `.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`: rendered-context assertion plus slot single-source guard per D5. Covers AC1.
- C3 Edit `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: D2 match helper, D3 split plus details, D4 missing-file guard. Covers AC2, AC3.
- C4 Edit `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: `writeRefusals` helper, four D6 cases, `refused: []` in existing exact-details assertions. Covers AC2, AC3.
- C5 Edit `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`: add `04-content/refusals.json` to Inputs and the excuse step. Covers AC2.
- C6 Edit `.claude/skills/test-audit-satellite-network/kit/quickref.md`: change the `CLIENT_LINK_PAYLOAD_MISSING` row to absent-from-HTML-and-not-refused. Covers AC2.
- C7 Edit `.claude/skills/test-audit-satellite-network/SKILL.md`: add `refusals.json` to the `validation/check-link-payload` catalog row key inputs. Covers AC2.
- C8 Run verification below in order. Covers AC4.

## Docs

- `.claude/skills/write-satellite-batch/SKILL.md`: adds the body-sentinel placement rule for batch workers.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`: adds refusals.json as input and the refusal-excuse step.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md`: corrects the CLIENT_LINK_PAYLOAD_MISSING row to the refused-aware meaning.
- `.claude/skills/test-audit-satellite-network/SKILL.md`: adds refusals.json to the check-link-payload catalog row.
- Human docs: no human doc is affected.

## Verification

Run from the repo root in this order:

```bash
bun test ./.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts
bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
bun run test:audit-satellite-network
bun run test:satellite-fixture-network
bun run skills:typecheck
bun run hooks:typecheck
bun run framework:verify
```

Concrete scenario: rebuild the run-13 site-2 shape (16 planned links, saguaro-mechanical body link missing from dist, `no_natural_host` refusal for that slug and target in `refusals.json`); the audit must pass with the slug in `refused`, and deleting the refusal must fail with it in `missing`.

## Open limitation

A refused body link still ships without the planned link by design; the audit passes and the gap stays visible only through the `refused` list and `refusals-explained.md`, not as a failure.

## Dependencies

None open. Content-batch and satellite-build are merged; live-replay resumes after this and renderer-release-1-0-1 merge.

## Credentials

None. The design names no variable and states no secret exists, so no `.env` check applies.
