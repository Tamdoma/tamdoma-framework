# Review B: gtm-import-boundary

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Reviewed head: `aac85d0cf` (62 files, all under `.claude/`; no `issues/` files on branch)
Verdict: **fix**

## Verification evidence

- `bun run test:gtm-import-gate` → PASS (rerun by reviewer): all 20 fixture cases
  behave as named, determinism + reorder pass, real-export validates with
  warn-only names, `missing-public-id` mutation fails.
- `bun run hooks:parity` → 14/0; `bun run contracts:verify` → ok;
  `bun run hooks:selftest` → 1463/0 (per report; spot-confirmed the previously
  failing `analytics config contracts hold` now passes).
- `framework:verify` fails on `lint` only — 5 errors all in files untouched by
  this leaf (`checksum-utils.test.ts`, `validate-handoff-schema.test.ts`,
  `posttool-taskstop-skill.ts`, `run-reconcile.ts`, `domain-purchase-core.ts`,
  `run-ahrefs.ts`). Pre-existing red baseline; `lint` is not a configured check.
- Diff inspected in full: serializer envelope/descriptor/derived built-ins/enum
  normalization match plan D1–D5; verifier gates match D3, D5, D6, D8; sources
  carry `oncePerLoad`/`needed`/arg0-arg1/convention names per D6, D7, D9;
  `public_id` plumbing per D4; fixtures + SCHEMA.md + real export per D10;
  Merge instruction per D11.

## Findings

### F1 — Fix: `YOU_TUBE_VIDEO` name prefix derives `You Tube Video`, warning on conforming names

`triggerNamePrefixes` title-cases enum words, so `YOU_TUBE_VIDEO` →
`'You Tube Video'`. The convention (plan D9, `goal-to-gtm.md`,
`goal-event-mapping.md`) emits `YouTube Video - {goal}`. A `video_play` goal
produces a conforming name that the verifier flags with
`GTM_IMPORT_NAME_WARNING` — a false positive that teaches operators to ignore
the warning channel.

Reproduced: `triggerNamePrefixes('YOU_TUBE_VIDEO')` → `['You Tube Video']`;
`triggerNamePrefixes('CUSTOM_EVENT')` → `['CE', 'Custom Event']` (correctly
accepts both). Same class of fix applies: accept `YouTube Video` for
`YOU_TUBE_VIDEO`.

Criterion: plan D9 / brief criterion 5 — the verifier warns on deviation; a
conforming name is not a deviation. Reproducible defect in shipped code.

### N1 — Nit: `verifyExportFile` skips `exportTime` and `containerVersion.path`

The documented schema (SCHEMA.md) carries both; the export-file path validates
descriptor `publicId` only. A file missing `exportTime`/`path` passes the
real-export gate. Minor coverage gap; the deliverable-dir path inherits the
same gap. The serializer always emits them, so no live failure.

### N2 — Nit: `containerDescriptorFindings` validates `publicId` only

`usageContext`, `name`, `path` are unchecked — a tampered descriptor
(`usageContext: ['SERVER']`) passes. Same minor coverage-gap class as N1.

## Notes

- `assertVariableReferences` is now unreachable-defense (the derivation pass
  throws first on any non-catalog reference); harmless redundancy, not a
  finding.
- `warnOnNames` prints even when a gate fails — cosmetic, acceptable.
- Report accurately records the pre-existing `lint` baseline and the
  operator-owned release-acceptance criterion.
