# Plan: resolver-keeps-output-path

Base: `7556d9d9b`. Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-keeps-output-path`. No grants, no credentials (`akrogon status` shows no `Missing:` lines; design names no variable). No model stage, no paid or live action.

## Read first

- `docs/reference-index.md`, `.claude/hooks/AREA.md` (one test file per module, `bun test` from repo root).
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `requiresVerification` (145), `overlayPathError` (189), `addOverlayMissingAmbiguity` (561), `checkOverlayEntryPath` (819), `resolveImmediateEntry` (906), `resolveCanonicalCandidate` (951).
- `.claude/hooks/types/contracts.ts:2` `MANIFEST_PATH_CLASSES`, `:11` `ManifestEntry.path_class`.
- `.claude/hooks/validation/validate-handoff-schema.ts:394` `validateManifestEntryPathClass`, `:769` `validatePathInput`.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts:405` write-destination → `output-destination`.
- `.claude/skills/write-draft-pitch-copy/SKILL.md:26-29` (existing write-destination entry, the shape to copy).
- `.claude/docs/input-manifests.md:125`, `.claude/workflow/orchestrator/handoff-drafting.md:51,74`.
- `learnings/LESSONS.md`: no lesson on overlay path existence or path_class. Line 133 (assert structured fields, not prose) applies to the tests.

## Decisions

- D1. `requiresVerification(entry)` returns false when `entry.path_class === 'write-destination'`, otherwise unchanged. One function, so overlay, existing-handoff, blueprint-binding, canonical and unresolved-project branches all follow (design: "covers overlay, existing-handoff, blueprint-binding and canonical branches").
- D2. `checkOverlayEntryPath` keeps `overlayPathError` first and unchanged, and skips only the `fileExists` branch for a write-destination entry. Path security still refuses `..`, Windows, UNC, sensitive and out-of-prefix values.
- D3. The three producer manifests gain `path_class: write-destination` on `output_path`, placed after `type: path` as in write-draft-pitch-copy. `design_system_path` and every other consumed path stay unclassed.
- D4. `orchestrator-wrapper.test.ts` `checkProducerOutputPathEntry` forbids only `path_class: workspace-artifact-root` (the class `validatePathInput` restricts to the workspace). The live design-create-design-system check then permits write-destination. The mutation test still injects workspace-artifact-root and still fails it.
- D5. Schema check confirmed, no change: `validateManifestEntryPathClass` accepts `write-destination` on `type: path`, and `validatePathInput` applies only path security for it. The producers' values (`/.spec/workspaces/<ws>/deliverables/design/...`) pass path security.
- D6. Open question answered, "committed expectations of the bindings classification": no committed expectation names these producers' `output_path` class. Live probe on base: `output_path` is `unmodelled` in 53 phase entries, `phase-bound` 1, `output-destination` 1. After D3 those entries move to `output-destination` and `unmodelledCount` drops. `producer-consumer-bindings.test.ts` live test asserts only structure (count equals list length, empty `violations`/`blockedFindings`, two named `content_path` operator findings), and its synthetic `output-destination` case already exists (line 461). No test edit. The file is run as a regression check.
- D7. Docs: `.claude/docs/input-manifests.md:125` gains that the handoff resolver keeps a write-destination value that does not exist yet and adds no verification action for it. `.claude/workflow/orchestrator/handoff-drafting.md:51` and `:74` gain the write-destination exception to "missing overlay paths become AMBIGUOUS". No agent doc or other human doc is affected.

No brief/design conflict found.

## Waves

Serial-solo: one unit, A implements it directly.

Wave 1, unit U1 (no prerequisite, no shared test resource)
- Owns: `.claude/hooks/infrastructure/handoff-resolver.ts` (D1, D2), `.claude/skills/design-create-mockup/SKILL.md`, `.claude/skills/design-create-design-system/SKILL.md`, `.claude/skills/design-create-components/SKILL.md` (D3), `.claude/docs/input-manifests.md`, `.claude/workflow/orchestrator/handoff-drafting.md` (D7).
- Tests already committed by this pass: `.claude/hooks/tests/handoff-resolver.test.ts` (new cases), `.claude/hooks/tests/orchestrator-wrapper.test.ts` (D4).

Checklist
- [ ] handoff-resolver.ts D1 + D2 → criteria 1, 2
- [ ] three SKILL.md manifests D3 → criterion 1
- [ ] input-manifests.md:125 and handoff-drafting.md:51,74 D7
- [ ] criterion tests green, regression files green, `hooks:typecheck` green

## Criteria, observations, tests

Size of every command: seconds. Rerun trigger: any change to `handoff-resolver.ts`, `path-security.ts`, the three producer SKILL.md manifests or the test files.

### Criterion 1: not-yet-created overlay `output_path` is kept

- Boundary: `draft()` with the real manifest from `getSkillInputs(<skill>)` (read from the copied SKILL.md), overlay supplying every required input, `fileExists` true only for the consumed inputs' path.
- Before: `ambiguous_fields` holds `output_path` with `invalid_overlay_missing_on_disk`, key absent from `draft_handoff.inputs`, `verification_required: true`. After: `ambiguous_fields` empty, `inputs.output_path` equals the overlay value, resolved field source `user_overlay` and `verification_required: false`, no `verification_actions` entry for `output_path`.
- Product failure caught: first producer run drafts a handoff without `output_path` (#741).
- Test: `handoff-resolver.test.ts` `<skill> keeps a not-yet-created overlay output_path with no ambiguity or pre-spawn verification`, one per producer.
- Command: `akrogon run-check --name c1 -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t "output_path|consumed path input"`
- Red on base: `check c1-red: 1 implementation/check-c1-red-1795096294125-4144514.log` — all three fail with `[{"key":"output_path","status":"AMBIGUOUS",...,"verification_required":true,...,"reason":"invalid_overlay_missing_on_disk"}]`.
- Conditions checked:
  - No pre-spawn verification (D1). A fix that only skips the existence check leaves `verification_required: true` and a glob action. Deliberate break (existence skip plus manifests, D1 left out): `check c1-break-verification: 1 implementation/check-c1-break-verification-1795096323688-4178131.log`, 3 fail (`expect(received).toBe(expected)` on `verification_required`).
  - Other branches (existing handoff, blueprint binding, canonical): traced reason, every branch reads `requiresVerification(entry)` at its own call site (lines 906-958, 1040), so D1 is one expression they all share. Not in the criterion's observed boundary, no extra case.
- Sanity (intended D1+D2+D3 applied temporarily, then discarded): `check c-sanity-intended: 0 implementation/check-c-sanity-intended-1795096322732-4176888.log`, 12 pass.

### Criterion 2: security and consumed-input existence still hold

- Boundary: same `draft()` call.
- Cases:
  - `<skill> still refuses an unsafe overlay output_path /.spec/workspaces/website/../escape/` and `... /etc/mockups/`: status `AMBIGUOUS`, `output_path` reason `invalid_overlay_path_security`, key absent.
  - `<skill> still reports a missing consumed path input as invalid_overlay_missing_on_disk`: first non-`output_path` `type: path` input (required, else optional; design-create-design-system uses `brief_path`) set to a missing path. Status `AMBIGUOUS`, that key reason `invalid_overlay_missing_on_disk`, key absent, `output_path` still kept.
- Product failure caught: write-destination becoming a bypass for path security, or the existence check dropped for consumed inputs.
- Command: same as criterion 1.
- Conditions checked:
  - Path security stays (D2). Deliberate break: write-destination returns true before `overlayPathError`. `check c2-break-security: 1 implementation/check-c2-break-security-1795096308270-4157068.log`, the six unsafe-path cases fail.
  - Existence check stays for consumed inputs (D2, D3). Deliberate break: existence check skipped for every path. `check c2-break-existence: 1 implementation/check-c2-break-existence-1795096310869-4160410.log`, the three consumed-input cases fail.
  - On base the unsafe-path cases pass (behavior already holds) and the consumed-input cases fail only on the final `output_path` kept assertion (same log as criterion 1 red).

### D4: orchestrator-wrapper expectation

- Test: `orchestrator-wrapper.test.ts` `the shared producer input keeps no workspace-artifact-root path class` and `the producer output_path boundary anchors reject moved, missing, or injected mutations`.
- Command: `akrogon run-check --name ow -- bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts -t "path class|boundary anchors"`
- Old expectation with D3 manifests: `check ow-old-red: 1 implementation/check-ow-old-red-1795096328143-4186607.log` (`path_class would refuse the client-brand deliverable location`). New expectation with D3 manifests: `check ow-new-with-manifest: 0 implementation/check-ow-new-with-manifest-1795096342352-8112.log`, 2 pass, the injected workspace-artifact-root mutation still fails the check.

### Regression at implement end

- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` (whole file: existing missing-overlay cases at 363 and 403 still AMBIGUOUS for unclassed paths).
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/strategy-output-relocation.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `bun run hooks:typecheck` (test changes: `check hooks-typecheck: 0 implementation/check-hooks-typecheck-1795096356784-16976.log`).
- Configured `checks.cheap` as the repo runs it.

## Notes

- Worktree had no `node_modules`; first run failed `Cannot find package 'js-yaml'` (`check-c1-red-1795096286877-4142640.log`). Fixed by the configured setup `bun install --frozen-lockfile --backend=copyfile`. Not a leaf cause.
- Open limitation kept: existing write-destination entries (write-draft-pitch-copy, dev-build-redirects phases, test-audit-technical-seo, test-verify) also stop getting pre-spawn verification. Intended per design.

## Implementation notes

- 2026-11-19 · Slot B repair for brief criterion 1. Declare `output_path` in the default mockup and components receiving manifests as a write destination, prove the three producers through default-route selection, and align the orchestrator startup and invoke summaries with the existing write-destination rule.
