# Brief U1: resolver binding

## 1. Goal

Implement plan D3 in the leaf worktree. Binding lives in `handoff-resolver.ts` so `strategy_output_path` and `strategy_path` phase inputs resolve to one concrete distilled path before dispatch and fail closed on any leftover placeholder.

## 2. Numbered acceptance criteria

1. `ResolverInput` accepts optional `clientSlug: string`.
2. `interpolatePattern` replaces `[client_slug]` with the resolved client value.
3. `draft()` interpolates string values for keys `strategy_output_path` and `strategy_path` coming from phase inputs, using workspace plus client resolved from `input.clientSlug`, else `overlay.inputs.client_slug`, else `existing.inputs.client_slug`, else `blueprintBindings.client_slug`, else `phaseInputs.client_slug`.
4. A `[client_slug]` template with no client value fails closed (throw, no handoff with literal).
5. After interpolation, any remaining `[…]` or `<…>` token in those two keys fails closed (throw). This covers `[client_slug]`, `<client_slug>`, `[workspace]`.
6. All other keys keep current behavior. `redirect-continuity` templates with `[workspace]/[project]` do not throw.
7. `bun run hooks:typecheck` passes for the touched file.

## 3. Read-first list

- `.claude/hooks/infrastructure/handoff-resolver.ts` (lines 258-266, 584-630, 750-780)
- `.claude/extensions/journey-strategy-buildout/extension.yaml` (to see the six D1 templates after U2, but this unit does not edit it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: existing `interpolatePattern` plus `PROJECT_BINDING_CONFLICT` throws for fail-closed style.

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Paths owned: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/checksums.json` (surgical entry for the one TS file only).

Chunks that must land first: none. Independent of U2 and U3.

Shared test resource: none. U4 tests prove this unit after landing.

Needed shapes:

```ts
interface ResolverInput { clientSlug?: string; workspace?: string; /* rest unchanged */ }
function interpolatePattern(pattern: string, input: ResolverInput): string
function draft(input: ResolverInput): ResolverReport
```

D1 template for reference (U2 writes it, this unit resolves it): `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`.

Surgical checksum: use exported `generateChecksum` from `.claude/hooks/scripts/generate-checksums.ts` to update only the `infrastructure/handoff-resolver.ts` entry. Do not run full regen.

## 5. Do-not, reasons and exceptions

- Do not change interpolation for non-strategy keys; redirect templates must keep passing. Reason: blast radius. Exception: none.
- Do not add a CLI flag; client comes from the five sources in AC3. Reason: smallest diff. Exception: revised brief from A.
- Do not edit extension, skill, discovery, or test files; those belong to U2, U3, U4. Reason: wave independence. Exception: none.
- Do not run full regen of checksums; it commits walk-order drift. Reason: clean diff. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.

Restated: stay on the two strategy keys, no CLI flag, no other files, surgical checksum only, mismatch goes back to A.

## 6. Ordered steps

1. Read `handoff-resolver.ts` interpolation plus `createDraftHandoff` and `resolveImmediateEntry` (AC1-AC6).
2. Add `clientSlug` to `ResolverInput` and `[client_slug]` to `interpolatePattern` (AC1, AC2).
3. Add strategy-key interpolation before resolved marking with the AC3 precedence and AC4-AC5 throws (AC3-AC5).
4. Verify non-strategy keys untouched by reading the redirect extension manifest (AC6).
5. Update the one checksums entry surgically (AC7 support).
6. Run the Commands section and `bun run hooks:typecheck` (AC7).

Advisory size: about 2 files and under 8 turns.

## 7. Commands

```bash
AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root. This is the only suite command for this unit. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC7 hold and the Commands section passes.

Report links each AC to the changed lines or command output. No end-to-end artifact needed; U4 provides the leaf test proof.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair round 1 addendum (2026-10-01)

Superseded in part by `brief-5.md` for review-B F1 and F2. The overlay-first client precedence in AC3 is replaced by effective-client binding (existing handoff first per `handoff-drafting.md`, explicit-param conflict throws). Binding runs once after overlay application. All other criteria stand.
