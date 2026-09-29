# Brief U2: contract tests + v2 pin check

## 1. Goal

Implement plan D4, D5, D6 on top of landed U1: the live pins test, the contracts-verify fixture tests, and the satellite v2 pin check assert the new Sonnet assignments. Covers AC3 and AC4.

Binding facts: Sonnet/high skills are `write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-network-link-plan`, `write-satellite-publish-cadence`. After the move the live tree has high 11, low 4, medium 63, unpinned 8, total 86. Kept high (Opus): `admin-design-mini-blueprint`, `arch-create-ia`, `arch-create-wireframe`, `test-audit-journey-strategy`, `test-audit-technical-seo`. Kept low (Opus): `admin-satellite-help`, `arch-define-entity`, `test-content-quality`, `arch-differentiate-satellite-anatomy`. Slots 1-5 and the 3 batch workers stay Opus/medium. V2 skills besides `write-satellite-content`: `arch-plan-satellite-network`, `arch-discover-providers`, `write-satellite-batch`, `dev-render-satellite`, `test-audit-satellite-network`, `test-rendered-satellite-batch`, `dev-cf-domain-purchase`, `dev-cf-pages-deploy`.

## 2. Numbered acceptance criteria

- C1: `bun test ././.claude/hooks/tests/skill-effort-pins.test.ts` passes: exactly the 6 moved skills assert Sonnet/high, workers and slots 1-5 assert Opus/medium, counts equal `{ high: 11, low: 4, medium: 63 }`, slot regen still byte-identical Opus/medium.
- C2: `bun test ././.claude/hooks/tests/contracts-verify.test.ts` passes with 4 new negatives: moved skill on Opus gives `model-mismatch`; unmoved skill on Sonnet gives `model-mismatch`; moved skill at medium gives `effort-mismatch`; a tree missing a required moved-skill oracle entry fails. The old `write-satellite-content` low fixture now expects Sonnet/high.
- C3: `bun run test:satellite-network-blueprint` passes with `write-satellite-content` expected at Sonnet/high and the other 8 v2 skills still checked against `AKROGON_BASE` drift.

## 3. Read-first list

- `.claude/hooks/tests/skill-effort-pins.test.ts` (full file, ~170 lines)
- `.claude/hooks/tests/contracts-verify.test.ts` (effort section: `skillFile`, `operatorEntry`, `effortFixture`, T30-T46)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`satelliteV2SkillNames`, `pinLines`, `validateV2SkillPins`)
- `.claude/workflow/scripts/contracts-verify.ts` (U1's `ExpectedAssignment`, `OPERATOR_2026_09_29`, findings codes — read only)
- This skill folder's `ponytail.md`
- Pattern to copy: the existing T30-T46 fixture style and the `assertSkillPins` helper shape.

## 4. Change list and needed interfaces

Needs U1 landed first; consumes U1's contract interface (`ExpectedAssignment` with `model`, `operator-2026-09-29` basis, existing finding codes). Owned paths: `.claude/hooks/tests/skill-effort-pins.test.ts`, `.claude/hooks/tests/contracts-verify.test.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. No shared test resource (all fixtures use mkdtemp). Independent of U3's files.

Changes: skill-effort-pins gains a `SONNET_HIGH` set of the 6, drops `write-draft-landing-copy` from high and the 2 moved skills from low, asserts per-skill model (Sonnet for the 6, Opus otherwise), updates counts and the fixture test, keeps the regen test Opus/medium. contracts-verify.test gains the 4 C2 negatives following the T-numbering and updates the stale low fixture. `validateV2SkillPins` branches: `write-satellite-content` must be pinned Sonnet/high, the other 8 compare pin lines against `AKROGON_BASE` as today.

## 5. Do-not, reasons and exceptions

- Do not edit `contracts-verify.ts`, any SKILL.md, or any trace script. Reason: U1 owns the contract and pins; U3 owns trace. Exception: none.
- Do not rewrite unrelated Opus fixtures; keep them byte-identical and add mixed-model cases alongside. Reason: brief criterion 3 forbids it. Exception: fixtures that specifically encode the 6 changed assignments.
- Do not change finding codes, oracle contents, or the frozen lists. Reason: U1's interface is frozen for this unit. Exception: return a mismatch instead.
- Do not touch `check-slot-scratch-run.ts` or its tests. Reason: out of leaf scope (Opus slot coverage stays). Exception: none.
- On any conflict between this brief and the live code or plan, return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: tests assert U1's interface without altering it, because the contract is the shared ground for review; any needed interface change arrives as a revised brief.

## 6. Ordered steps

1. Derive from C1: write the new sets and counts in `skill-effort-pins.test.ts` first, run it to see red, then make it green; update the fixture test and confirm the regen test still passes (C1).
2. Derive from C2: add the 4 negatives plus the Sonnet/high fixture update in `contracts-verify.test.ts`; run red (new tests fail before any helper change if needed), then green (C2).
3. `test-satellite-network-blueprint.ts`: branch `validateV2SkillPins` for the moved skill; run `bun run test:satellite-network-blueprint` green (C3).
4. Run the section 7 command green.
5. `git add` only owned paths and commit with message `sonnet-writer-pins: contract tests + v2 pins for Sonnet move (U2)`.

Advisory size: 3 files, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=12a6bd0a015a99cb0120af58116c50a1adb9de94 && bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install`. Targeted `bun test ./...` runs from section 6 supply red/green evidence; this command is the final verification.

## 8. Done-when, evidence and report

Done when C1-C3 hold, the section 7 command passes, and the chunk is committed. Paste red/green for each test file and the final verification output. No end-to-end artifact is required from this unit. State limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
