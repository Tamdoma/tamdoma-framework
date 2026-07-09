# Implementation Plan

Parent seed: `issues/open/lens-serving-contract.md`
Series: `issues/open/lens-serving-contract/`
Phase: `01-contract-surfaces`
Issue root: `issues/open/lens-serving-contract/01-contract-surfaces/02p-extend-halt-vocabulary/`
Status: Synthesized — awaiting approval to become execution-ready.

## Inherited Intent Snapshot

- Requested change: Extend the dev-lens-connector halt vocabulary with a distinct identity-tier failure for a reachable Worker whose content lookup misses, instead of overloading `MOCKUP_HOST_UNREACHABLE`.
- Execution outcome sought: One commit-shaped change in which the typed inventory, the SKILL.md halt table, the SKILL.md two-tier liveness invariant, the publish Step 5 mapping, and the fixture runner all agree on `MOCKUP_CONTENT_NOT_SERVED`, with `bun run test:lens-connector` green.
- Why this implementation matters now: The production incident lost operator diagnosis time to a mislabel the vocabulary forced; `publish.md:70` is the last surviving violation of the reservation `provision.md:98` declares.
- Constraints and exclusions: Inherit `planning/plan.md` Constraints And Exclusions — prose/code non-divergence (`SKILL.md:105`), miss-class header strictly optional, nothing under `integrations/lens/`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: zero new fixture files, zero shared-shape changes in the runner, one inventory entry, three prose edits, one gate.
- Execution trigger: Operator approval of this synthesis (`I-ready`).

## Implementation Scope

Four files, all under `.claude/skills/dev-lens-connector/`:

- `scripts/libraries/connector-halt-codes.ts` — one array entry.
- `SKILL.md` — one halt-table row plus one extended liveness-invariant bullet.
- `subroutines/connectors/publish.md` — Step 5 final-sentence replacement.
- `scripts/verify-connector-fixtures.ts` — one pure gate, one recorded case block, one covered-paths header line.

## Non-Goals

- No change to `doctor.md`, `provision.md`, or `probe-mockup-host.ts` — unconditionally untouched; verification against them is grep-and-read only and leaves no annotations or edits anywhere near them.
- Nothing under `integrations/lens/` (leaf 01's surface); any discovered guide wording to synchronize is handed to leaf 01.
- No new fixture files, no new scripts, no new runner commands.
- No change to the shared `GateHalt`/`GateResult` shapes or to `expectHalt` in the fixture runner.
- No renaming of existing halt codes; no connector-authored mismatch taxonomy.

## Deliverables

- `MOCKUP_CONTENT_NOT_SERVED` in `CONNECTOR_HALT_CODES`, positioned directly after `MOCKUP_HOST_UNREACHABLE` (mockup-host group); the `ConnectorHaltCode` union updates automatically from the const array.
- SKILL.md halt-table row in the same relative slot (after the `MOCKUP_HOST_UNREACHABLE` row, before `UPLOAD_COMMAND_UNAVAILABLE`) so table order keeps mirroring inventory order. Meaning claims only the observable: "The mockup host answered, but the served content was missing or mismatched against the verified upload." Operator action: consult the serving contract (integration guide) and the `miss_class` context value when present.
- SKILL.md two-tier liveness bullet (`:129`) extended — not rewritten — to name `MOCKUP_HOST_UNREACHABLE` as the reachability tier's halt and `MOCKUP_CONTENT_NOT_SERVED` as the identity tier's halt; the existing root-404 clarification stays verbatim.
- publish.md Step 5 final sentence replaced: round-trip mismatch → `HALT: MOCKUP_CONTENT_NOT_SERVED` with context contract `{ url, status?, expected_title, expected_link_marker, miss_class? }`. `miss_class` is the verbatim `X-Lens-Mockups-Miss` header value (`unknown-host | invalid-path | no-object`, the lens repo's frozen vocabulary) when the response carries the header, absent otherwise. All `cause` language leaves the identity path; `cause` remains the probe's vocabulary only. The prose names the header exactly once; extraction is the subroutine's concern, so no casing logic enters the runner.
- One pure publish identity gate in the runner's existing `GateResult` style: served observation in (status, body, already-extracted miss class), expected content evidence in (title, one link marker), verdict out. The exact parameter shape is the implementer's call within these behavioral bounds: the gate performs no fetch (the runner is deterministic and offline apart from the intentional `dead-mockup-host` probe case), and its halt message embeds the status and the verbatim miss-class value when present so `expectHalt` `contains` assertions can pin them — matching how every existing gate reports diagnostics in its message.
- Three recorded cases built from the runner's existing gallery pipeline (`generateGalleryHtml` / `listVariantFiles`, already imported, with the existing two-variant fixture): pass (generated gallery fed back through the gate), missing content (404/null body → halt), mismatched content (gallery regenerated with a different title → halt, with one variant asserting the miss-class value surfaces verbatim in the message).
- Covered-paths header (`verify-connector-fixtures.ts:11-13`) gains "publish identity round-trip".

## Risks

- **Table/inventory order drift:** the `halt-code-inventory` check asserts presence only, not row position. Mitigation: insert the array entry and the table row in the same relative slot in the same edit; eyeball the nine-row table once. No new tooling.
- **Gate purity:** a fetching gate would make `test:lens-connector` flaky. The gate takes the served observation as data; extraction of the header (including casing) stays in publish prose.
- **Optional header made accidentally mandatory:** the halt must be fully functional when `X-Lens-Mockups-Miss` is absent — the producing lens-repo leaf can land in any order. The missing-content fixture case runs without a miss class; only one mismatch-case variant asserts the verbatim value.
- **Overclaiming in prose:** the row meaning and Step 5 record observations (status, expected evidence, miss class); "wrong surface" diagnosis belongs to operator investigation after the halt.
- **Sweep staleness:** planning's grep list predates execution; re-run the `MOCKUP_HOST_UNREACHABLE` sweep and the halt-code consumer grep at implementation time before declaring done.

## Ordered Execution Structure

1. `connector-halt-codes.ts`: insert `"MOCKUP_CONTENT_NOT_SERVED"` directly after `"MOCKUP_HOST_UNREACHABLE"`; no other change to the file.
2. `SKILL.md`: add the table row after the `MOCKUP_HOST_UNREACHABLE` row (`:113`) in inventory order, meaning and operator action per Deliverables.
3. `SKILL.md:129`: extend the two-tier liveness bullet to name both tiers' halts; preserve existing wording.
4. `publish.md` Step 5 (`:70`): replace the final sentence with the new mapping and context contract; remove `cause: other`.
5. `verify-connector-fixtures.ts`: add the pure publish identity gate, the three-case `record(...)` block via the existing gallery pipeline, and the covered-paths header line — all in the same edit as steps 1–4 so prose and checks never diverge.
6. Verify: `bun run test:lens-connector` (`package.json:33`) — the `halt-code-inventory` check fails automatically if step 2 is skipped; then the sweep grep and consumer grep (Regression Checklist).

## Review Addendum

### Review - Codex

- Last review date: 2026-07-09
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (session system label)
- Addendum authored by: Codex
- Issue state: I-ready (control-root phase at review time; no lifecycle transition applied)
- Merge readiness: not yet merge-ready
- Summary: Implementation surfaces satisfy the halt-vocabulary contract and the narrow regression checks are green. The grounding index drift found during QA was refreshed after review.

#### Fix Checklist

- [x] Refresh `.claude/docs/reference-index.md` dev-lens connector rows so they match the live ten-code inventory and fixture-runner publish identity coverage.

## Regression Checklist

- [x] `bun run test:lens-connector` green, including `halt-code-inventory`.
- [x] Re-run sweep grep `MOCKUP_HOST_UNREACHABLE`: only reachability-tier references remain (`doctor.md`, `provision.md`, `SKILL.md:113`, `probe-mockup-host.ts`, `reference-index.md`).
- [x] Re-run halt-code consumer grep: the inventory and the fixture runner remain the only importers of the code set.
- [x] Post-change read of `provision.md:98`: the reservation statement ("reserved for the HTTPS probe") is globally true.
- [x] `doctor.md` probe flow and exact operator prompt byte-identical; `probe-mockup-host.ts` untouched; nothing under `integrations/lens/` in the diff.
- [x] Existing halt codes, their table rows, and their meanings unchanged; SKILL.md table order still mirrors inventory order.
- [x] The three fixture cases pass; the mismatch variant proves the miss-class value appears verbatim in the halt message; no new fixture files in the diff.
- [x] `X-Lens-Mockups-Miss` values treated as opaque frozen strings — recorded verbatim, never translated or re-classified; no status-derived taxonomy anywhere in the diff.

## Rollout Notes

- Single-repo, single-commit change; no deploy-order coupling — the halt works against older Worker deployments that omit the miss header.
- Sibling leaf 01 owns the integration-guide wording that should name the new code; coordinate as a merge-order note at check time (both leaves share the phase).

## Done Means

The next identity round-trip failure halts as `MOCKUP_CONTENT_NOT_SERVED` with URL, status, expected-content evidence, and the verbatim miss class when the Worker sends one; `MOCKUP_HOST_UNREACHABLE` is exclusively reachability-tier on every surface; `bun run test:lens-connector` proves it.

## Grounding Anchors

- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - the typed inventory and the scalar-only `ConnectorHalt.context` shape that fixes the context-key form; re-read during synthesis.
- `.claude/skills/dev-lens-connector/SKILL.md` - halt table (`:113`), non-divergence rule (`:105`), two-tier liveness invariant (`:129`); re-read during synthesis.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 5 mapping (`:70`), the sentence being replaced; re-read during synthesis.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - covered-paths header (`:11-13`), shared `GateHalt`/`GateResult` shapes (`:33-38`), `expectHalt` message-substring assertion (`:236-248`), gallery pipeline imports (`:27`); re-read during synthesis.
- `package.json` - `test:lens-connector` script (`:33`), the verification entry point.
- `issues/open/lens-serving-contract/01-contract-surfaces/02p-extend-halt-vocabulary/planning/plan.md` - inherited approved decision (artifact context; carries the cross-repo frozen miss contract).

## Doc/Code Tensions

- 2026-07-09 Codex QA: `.claude/docs/reference-index.md:136` said the dev-lens connector had a nine-code typed halt inventory, but the live inventory now has ten codes after `MOCKUP_CONTENT_NOT_SERVED`; `.claude/docs/reference-index.md:142` also omitted the new publish identity round-trip gate from the fixture-runner summary. Resolved in this pass by refreshing the dev-lens connector index rows.

## Addendum Log

- 2026-07-08: Scaffold created at series materialization; implementation planning pending.
- 2026-07-09: Implementation synthesis: merged both consultant positions and one rebuttal round. Adopted Codex's named scalar context keys (`expected_title`, `expected_link_marker`) and its don't-freeze-the-signature posture (behavioral bounds instead of a verbatim parameter shape); adopted Claude's no-shape-change assertion path (message-embedded diagnostics pinned via the existing `expectHalt`), zero-new-fixture-files construction from the gallery pipeline, and unconditional untouched list for preserved surfaces. Codex's fixture-local `GateHalt` context extension dropped per its own rebuttal concession. No fork remained for the operator.
- 2026-07-09: Review - Codex; checked by agent Codex; checker LLM GPT-5 Codex (session system label); addendum authored by Codex. QA verified the four implementation files, regression checklist, and `bun run test:lens-connector`; required one index-refresh fix for stale reference-index inventory/fixture-runner wording, which was completed before lifecycle transition.
