# Seeded Issue

## User Intent Snapshot

Create a follow-up issue for the Lens framework integration where production `pull` succeeds and preserves full target data in JSON, but the human-readable Markdown artifact renders live annotation targets as `No target summary available` because the formatter only understands older target shapes.

## Observed Symptom

During framework-side Lens integration testing, a production pull produced valid artifacts and preserved the full target object in `annotations.latest.json`, but `annotations.latest.md` emitted unhelpful target lines:

```text
- Target: No target summary available
```

The observed live Lens target payloads carried fields such as `kind` and `css_selector` inside parsed `target_json`. The framework formatter currently looks for older fields:

- text targets: `target.quote`
- element targets: `target.selector`
- fallback: `target.text`

When live target data uses `css_selector` instead of `selector`, the Markdown summary falls through to the generic fallback even though the machine-readable JSON artifact still contains the data.

## Expected Behavior

The Lens `pull` Markdown artifact should provide a useful, human-readable target summary for valid live Lens target payloads while preserving the existing JSON artifact contract. For live element targets, the formatter should recognize the current selector-like field names (for example `css_selector`) and render the most useful stable target clue instead of the fallback. For page-level or other valid target kinds, the formatter should produce a clear summary that helps an operator locate the annotation without requiring them to inspect raw JSON first.

## Violated Intent

`bun run integration lens pull` writes both a machine-readable JSON snapshot and a human-readable Markdown snapshot. The Markdown artifact is intended to be immediately reviewable by an operator or agent. Preserving the raw target object in JSON is necessary, but it is not enough for the Markdown artifact contract when the summary line is consistently non-informative for valid live target shapes.

## Why This Is Systemic

This is not a one-off annotation issue. The formatter is a shared integration artifact renderer, and its supported target fields are now narrower than the live Lens payload shapes. Any valid production annotation using the current `kind` / `css_selector` structure can produce the same useless Markdown target summary. The tests currently exercise only the old `quote` and `selector` shapes, so they do not guard against this drift.

## Broken Systemic Contract

Framework-owned integrations that emit human-readable artifacts must keep their summary renderers aligned with the app-side payloads they accept at the response boundary. For Lens, once the integration parses live `target_json` into the internal annotation target object, `buildLensMarkdown` must summarize the accepted target shapes it is expected to carry, not only historical fixtures.

## Scope Of The Problem

Scope is the Lens integration artifact summary layer:

- target summary formatting for `annotations.latest.md`
- fixture/test coverage for live Lens target shapes such as `kind` and `css_selector`
- documentation or artifact notes only if needed to explain supported target summaries

The issue should not change the production Lens API, the JSON artifact preservation behavior, project pull semantics, credential handling, or annotation resolution behavior.

## Recommended Direction

Update the Lens Markdown target summary logic to recognize current live target object shapes after the response boundary mapper has parsed `target_json`. Keep the existing raw JSON artifact intact. Add tests that prove:

- old text targets with `quote` still summarize as before;
- old element targets with `selector` still summarize as before;
- live element targets with `css_selector` produce that selector or an equivalent useful summary;
- live page-level targets produce a useful page-level summary instead of the generic fallback;
- unsupported unknown target shapes still fall back deliberately.

If the already-open Lens API documentation/migration issue is still active when this is planned, treat this as a follow-up that may depend on that migration landing first. Do not fold this into the broader route/auth migration unless the implementer is already editing the same formatter and tests in the same lifecycle issue.

## Acceptance Criteria

- `annotations.latest.md` no longer renders `No target summary available` for valid live Lens target objects containing `css_selector`.
- Existing `quote`, `selector`, and `text` summary behavior remains covered.
- The JSON artifact continues to preserve the full parsed target object.
- Tests include at least one fixture matching the live `kind` / `css_selector` target shape.
- Unknown or genuinely unsupported target shapes still use a deliberate fallback.
- The change remains limited to framework integration artifact rendering and does not alter Lens production API behavior.

## Constraints And Exclusions

- Do not change the live Lens API.
- Do not migrate the artifact JSON schema as part of this follow-up.
- Do not add broad, catch-all target guessing that hides malformed external data.
- Do not treat this as a blocker for successful `pull`; the current behavior is a usability/documentation quality gap because data is preserved in JSON.
- Do not require operator credentials or live API calls for the unit-level formatter regression tests.

## Sanitized Evidence Summary

Production integration smoke testing noted that live Lens annotation `target_json` contains fields such as `kind` and `css_selector`, while the framework Markdown summary formatter checks only `quote`, `selector`, and `text`. The integration tests currently cover `target: { quote: ... }` and `target: { selector: ... }`, but not the live `css_selector` shape. The JSON artifact preserves the full target object, so the issue is specifically the human-readable Markdown target summary contract.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `integrations/docs/integration-contract.md`
- `integrations/lens/README.md`
- `integrations/lens/shared.ts`
- `integrations/tests/lens.test.ts`

## Doc/Code Tensions

- `integrations/lens/README.md` says the Markdown artifact is human-readable and groups annotations by page URL, but the current formatter can emit `Target: No target summary available` for valid live target objects that contain useful selector data under `css_selector`.
- `integrations/lens/shared.ts` accepts a generic `target: Record<string, unknown>` and preserves it into the JSON artifact, but `formatTargetSummary` only summarizes `quote`, `selector`, or `text`, so the accepted target object surface is wider than the Markdown summary surface.
- `integrations/tests/lens.test.ts` covers old `quote` and `selector` target fixtures, but does not cover live Lens `kind` / `css_selector` target shapes observed during production smoke testing.
