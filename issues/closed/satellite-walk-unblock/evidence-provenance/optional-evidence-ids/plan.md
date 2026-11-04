# Plan: optional-evidence-ids

`session_id` and `tool_use_id` leave `required` in `page-evidence.schema.json` and `weave-manifest.schema.json` while staying declared optional properties; `assemble-page.ts` stamps `generation` by copying them only when the draft carries them; the batch worker brief, `dilutor-choice`, and the three repair subroutines stop asking workers for them.

## Decisions

- **D1**: Remove `session_id` and `tool_use_id` from `required` at every level of `page-evidence.schema.json` (draft root, `properties.generation`, `$defs.anchor_judgment`) and `weave-manifest.schema.json` (`$defs.page.properties.generation`, `$defs.anchor_judgment`). The property declarations stay, so `additionalProperties: false` keeps validating old id-carrying files under `_schema_version` `1.0.0`. The schemas live under `.claude/skills/write-satellite-content/data/`, outside the `.claude/schemas/` producer gate, so no version bump (design).
- **D2**: `assemble-page.ts` `EvidenceDraft.session_id`/`tool_use_id` and `ManifestPageRow.generation` id fields become optional; the stamp becomes `source: 'session'`, `body_sha256: finalHash`, plus each id spread only when the draft carries it — per-field conditional, matching the schema which allows either one independently (design correction 2026-11-01).
- **D3**: Consumer types loosen to match the schema boundary: `AnchorJudgment` in `content-weaver-contract.ts:1228` ids optional; `finalize-network.ts` `EvidenceDoc.generation` (:102) and `ManifestPage.generation` (:120) id fields optional; `update-units.ts` `ChoiceFile` (:12-13) ids optional since `isValidChoiceFile` never checks them and workers stop writing them. Type-only changes; no runtime reads of the ids exist (only `generation.body_sha256` is read: `finalize-network.ts:309`, `verify-network.ts:580`).
- **D4**: Worker instruction edits: `write-satellite-batch/SKILL.md` — drop `session_id`, `tool_use_id` from the evidence-draft field list (:74), reword the stamp line to "`generation` (source, body_sha256, plus session_id/tool_use_id copied from a draft that carries them)" (:92), drop both keys from the `dilutor_choice` output shape (:100); `dilutor-choice.md` — drop the two keys from the JSON shape (:25); `repair-links.md:42`, `repair-review.md:41`, `repair-paragraphs.md:48` — delete the "preserve `session_id`/`tool_use_id` fields per the evidence schema" clause and keep "Keep the prior `meta_description` when still valid" (a present draft field passes through `...rawDraft` unchanged, so nothing else needs to ask for them).
- **D5** (design-level call recorded for review): `fixture-network/phases/contract-test.ts` hard-requires non-empty `session_id`/`tool_use_id` on `generation` and each `anchor_judgment` — a now-false expectation under the loosened contract. Its assertions relax to present-means-non-empty, done in the test commit before product code.
- **D6** (out-of-scope note for review): `.claude/skills/write-review-copy/subroutines/lanes/satellite.md:20` still says "Set `session_id` and `tool_use_id` to this review session's own." It is a review-edit lane instruction, not one of the brief's named worker/repair files; left unchanged, noted for B.
- **D7** (resolves the design's open choice): each id is copied independently. `finalize-network.ts:249` copies `evidence.generation` verbatim and `body-binding.ts`/verify read only `body_sha256`, so a draft carrying exactly one id produces no runtime branch needing a rule.

## Read-first

- `.claude/skills/write-satellite-content/data/page-evidence.schema.json` — root `required` (:6-16), `generation` (:81-89), `anchor_judgment` `$def` (:95-112).
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` — `page.generation` (:83-103), `anchor_judgment` `$def` (:168-198).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `EvidenceDraft` (:155-170), `ManifestPageRow` (:178-185), stamp (:699-705).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `AnchorJudgment` (:1228-1236).
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — `EvidenceDoc` (:100-107), `ManifestPage` (:118-125), generation copy (:249).
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `ChoiceFile` (:6-14), `isValidChoiceFile` (:35-64).
- `.claude/skills/write-satellite-batch/SKILL.md` (:74, :92, :100); `subroutines/units/dilutor-choice.md` (:25); `subroutines/targeted/repair-{links,review,paragraphs}.md` (:42/:41/:48).
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — `seedClean`/`writeDraft`/`assemble` harness (:140-185).
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` — `writeEvidence`, AC6.1 (:300-370, :511-570).
- `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` — compiled validators over the live schemas.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/contract-test.ts` — `assertSiteContract` over recorded `04-content`.
- `learnings/history/2026-10-05-leaf-worktree-needs-bun-install.md` — `bun install` before trusting reds (done this pass).

## Interfaces used (existing, unchanged)

- `validateEvidenceSchema` / `validateManifestSchema` / `validateManifestPageSchema` compiled inside `assemble-page.ts` and `finalize-network.ts` from the schema files.
- `finalBodyFor`, `runMain`, `seedClean`, `writeDraft` test helpers.
- `isValidChoiceFile(choice, idea, bodyOf)` — id-blind already.

## Waves

### Wave 1 — U1: schemas, stamp, consumer types, criterion tests

- Owns: `page-evidence.schema.json`, `weave-manifest.schema.json`, `assemble-page.ts`, `content-weaver-contract.ts` (`AnchorJudgment` only), `finalize-network.ts` (two generation types only), `update-units.ts` (`ChoiceFile` only). Tests `assemble-page.test.ts`, `finalize-network.test.ts`, `content-batch-schemas.test.ts`, `contract-test.ts` are committed ahead of product code in `eced2298`.
- Shared test resource: none (tmp-dir fixtures per test).
- Prerequisites: none.

### Wave 1 — U2: worker and repair instruction files

- Owns: `write-satellite-batch/SKILL.md`, `subroutines/units/dilutor-choice.md`, `subroutines/targeted/repair-links.md`, `repair-review.md`, `repair-paragraphs.md`.
- Shared test resource: none.
- Prerequisites: none — doc edits do not depend on U1; criterion 4's grep observes U2 only.

Doc checklist: the five files in U2 are the only agent-facing docs touched; no AREA.md, README, or operator doc names these fields. `write-review-copy/subroutines/lanes/satellite.md` is deliberately untouched (D6).

## Criterion → observation

### C1 — id-less draft assembles `ASSEMBLY_OK`, evidence and manifest validate; pre-change the schema rejects it

- Test: `a draft without session/tool ids assembles, and its stamp and manifest validate without them` in `assemble-page.test.ts`. `seedClean` then deletes both ids at draft root and inside every `anchor_judgments` entry; asserts `ASSEMBLY_OK`, `validateEvidence` and `validateManifest` true on the written files.
- Product failure caught: schema still requiring ids at any of the three levels (the #519 rejection), or stamping/validation writing nothing.
- Command: `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t "a draft without session/tool ids assembles"` from repo root. Size: seconds.
- Rerun trigger: any change to the two schemas' `required`/`properties`, the `generation` stamp, or `EvidenceDraft`.
- Condition check (D1 vs "schema accepts a draft omitting ids at every level"): the single draft removes ids at all three levels; any level left required fails validation — same red covers all three.
- Red-first: `check optional-ids-noids-assembly: 1` (`implementation/check-optional-ids-noids-assembly-1793515832316-648280.log`) — `ASSEMBLY_EVIDENCE_SCHEMA_INVALID` naming `session_id`/`tool_use_id` missing at root, `generation`, and `anchor_judgments/0`.

### C2 — existing id-carrying files still validate and finalize; recorded fixture content assembles byte-identically

- Tests: `recorded fixture manifests carrying session/tool ids still validate` and `recorded fixture evidence drafts carrying session/tool ids still validate` in `content-batch-schemas.test.ts` — the committed `fixture-network/sites/*/04-content/weave-manifest.json` (stamped `write-satellite-batch-b1` ids) and `test/fixtures/readable-outbound-links/evidence/*.json` against the live compiled schemas, with present-id assertions so a rewritten fixture cannot silently weaken the proof.
- `finalize` leg: AC6.1 in `finalize-network.test.ts` extended — id-carrying evidence runs the real finalize CLI and each manifest page's `generation.session_id`/`tool_use_id` equals the seeded values.
- Byte-identical leg: AC5.2 extended — an id-carrying draft's `generation` equals the pre-change shape `{source, session_id, tool_use_id, body_sha256}` verbatim, so re-assembly of the recorded drafts produces the same stamp bytes the recorded manifests already carry.
- Product failure caught: over-loosening that deletes the id properties (`additionalProperties: false` then rejects every recorded file), or a stamp that drops/renames ids from a draft that carries them.
- Commands: `bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts`, `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t "AC6.1 syncs the prep manifest"`, `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t "exits 0, prints ASSEMBLY_OK"`. Size: seconds.
- Rerun trigger: schema property deletions, stamp shape change, `manifestEntry`/`finalize` generation copy changes.
- Existing coverage kept green: `check optional-ids-idc-evidence: 0`, `check optional-ids-fixture-schemas: 0`, `check optional-ids-idc-finalize: 0` (pre-change green runs proving the criterion's before-state).

### C3 — a page from an id-less draft has a `generation` stamp with no id keys

- Same test as C1: `generation` in evidence and in `weave-manifest.json` `not.toHaveProperty('session_id'|'tool_use_id')`, and no `anchor_judgments` entry carries them.
- Condition check (D2 vs "the stamp must not fabricate ids"): red case TB1.

### C4 — named worker/repair files no longer ask for session or tool ids

- Agent-judged. Grep recorded in `implementation/report.md`: `grep -n "session_id\|tool_use_id" .claude/skills/write-satellite-batch/SKILL.md .claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md .claude/skills/write-satellite-content/subroutines/targeted/repair-links.md .claude/skills/write-satellite-content/subroutines/targeted/repair-review.md .claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`.
- Before-state hits: `SKILL.md:74` (draft field list), `:92` (stamp line), `:100` (choice shape); `dilutor-choice.md:25`; `repair-links.md:42`, `repair-review.md:41`, `repair-paragraphs.md:48` ("preserve `session_id`/`tool_use_id`"). After: zero lines that ask the worker to write or preserve ids (D4 rewording keeps a factual `session_id` mention in the stamp line — judged, not grepped blind).
- Size: seconds. Rerun trigger: edits to the five files.

## Red cases for checked conditions (temp edits, discarded before the test commit)

- **TB1** (breaks C3/D4's "omit when absent"): stamp writes `session_id: draft.session_id ?? 'stamped-session'` unconditionally → `check optional-ids-tb1-always-stamp: 1` — `Expected path: not "session_id" / Received value: "stamped-session"`.
- **TB2** (breaks C2/D1's "properties stay declared"): delete `session_id`/`tool_use_id` properties from both schemas → `check optional-ids-tb2-props-deleted: 1` — every recorded fixture manifest and evidence draft fails `additionalProperties` on `session_id`/`tool_use_id` (the brief's exact failure mode).

## Verification of this pass

- Red run above; green pre-change runs for the id-carrying legs (`optional-ids-idc-evidence`, `optional-ids-fixture-schemas`, `optional-ids-idc-finalize`).
- Tests committed as `eced2298` on `optional-evidence-ids` before any product code, with `Test-Change` trailers per file.
- `bun install --frozen-lockfile --backend=copyfile` run first (missing `js-yaml` broke the first red run; reran clean).

## Implementation notes

2026-11-01: tests committed as `eced2298` plus tidy `97214aa4`; product landed via two wave-1 workers — U1 `cb14b760` (schemas, stamp, four type sites), U2 `a040964c` (five instruction files). `bun run skills:typecheck` green on the lane; `verify` green on `a040964c`.

## Red-first evidence

- `check optional-ids-noids-assembly: 1 implementation/check-optional-ids-noids-assembly-1793515832316-648280.log`
- `check optional-ids-tb1-always-stamp: 1 implementation/check-optional-ids-tb1-always-stamp-1793515910723-664086.log`
- `check optional-ids-tb2-props-deleted: 1 implementation/check-optional-ids-tb2-props-deleted-1793515917707-664529.log`
- `check optional-ids-idc-evidence: 0 implementation/check-optional-ids-idc-evidence-1793515838936-649088.log`
- `check optional-ids-fixture-schemas: 0 implementation/check-optional-ids-fixture-schemas-1793515838780-649090.log`
- `check optional-ids-idc-finalize: 0 implementation/check-optional-ids-idc-finalize-1793515842284-650189.log`
