# Implementation report: body-link-host (slot B)

## Outcome: complete, all criteria verified except pre-existing lint

Two worker units in one wave, both landed via cherry-pick. Every plan check passes except `framework:verify`, which fails only on pre-existing `lint` findings in untouched hook files, reproduced identical at base.

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Committed head: `1ccedba14b1cd2d35ce9eed8b74a1f06e5711787`
- Branch: `body-link-host`, worktree clean at head. Worker worktrees `body-link-host-u1/u2` removed after landing.

## Changed files and reasons

Wave commits: `c91cad9d2` (u1, brief-1) + `1ccedba14` (u2, brief-2). 7 files, no other edits.

- `.claude/skills/write-satellite-batch/SKILL.md` (C1): Page-unit bullet now tells the worker to emit exactly one `[[BODY_LINK_HOST]]` at the injected subroutine's host spot when the brief's `client_link.position` is `body`, or record a refusal in the evidence draft when the kind never hosts, referencing per-site step 3.
- `.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts` (C2, new): renders the batch worker via `inject-context --render meta-batch-slot-1` and asserts the rule reaches it; asserts all five slot SKILLs hold no sentinel literal (single-source guard, literal built by concatenation).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (C3): `refusalTargets` helper plus `checkLinkPayload` split into `refused`/`missing`; details `{planned, present, missing, refused}`; pass iff `missing` empty; missing file means no refusals.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (C4): `writeRefusals` helper, `clientLinkRefusedCase` (passes, entry in `refused`), `clientLinkWrongTargetCase` (fails, `refused` empty), `refused: []` in existing exact-details assertions.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` (C5): refusals.json input plus excuse step.
- `.claude/skills/test-audit-satellite-network/kit/quickref.md` (C6): halt row now reads absent-from-HTML-and-not-refused.
- `.claude/skills/test-audit-satellite-network/SKILL.md` (C7): catalog row key inputs gain refusals.json.

## Commands run (results pasted, artifacts in worktree .temp/)

Worker u1 (`f747f9c`, logs in its removed worktree .temp/report/):
- `bun test ./batch-sentinel-instruction.test.ts`: red 1 pass 1 fail, then green 2 pass 0 fail, 14 expects.
- `bun test ./batch-admission.test.ts`: 11 pass 0 fail.
- `bun content-weaver-contract.test.ts`: exit 0.
- Section-7 `hooks:parity && contracts:verify`: parity 17/17, contracts ok (pre-existing backlink warnings only).

Worker u2 (`3858a3f`, logs in its removed worktree .temp/):
- `bun run test:audit-satellite-network`: red (all 10 client-link cases fail, zero other failures), then green 118 PASS 0 FAIL.
- Section-7: exit 0, contracts ok.

Lane (B, after each pick and final):
- After pick 1: batch-sentinel test 2 pass 0 fail; `hooks:parity` 17/17; `contracts:verify` ok.
- After pick 2: `bun run test:audit-satellite-network` exit 0; all 10 client-link lines PASS including `client-link refused placement excused` and `client-link refusal wrong target still fails`.
- `bun content-weaver-contract.test.ts`: exit 0.
- `bun run test:satellite-fixture-network`: exit 0 (CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS all PASS).
- `bun run skills:typecheck`: exit 0. `bun run hooks:typecheck`: exit 0.
- `bun run skills:scan`: compliant=87 failures=0. `bun run sections:scan`: violations=0.
- `bun run framework:verify`: exit 1, only at `lint` with findings exclusively in `.claude/hooks/infrastructure/...` files this leaf does not touch; zero findings in any of the 7 touched files. Full log: `.temp/body-link-host-verify.log` (gitignored).
- Pre-existing proof: detached worktree at base `dfaefb46b` runs `bun run lint` exit 1 with the same finding classes (removed after). Per the red-baseline lesson, Done 4 reads as no new errors in touched files: satisfied.

## Known limitations

- Folded from plan: a refused body link ships without the planned link by design; the gap stays visible only via `refused` and `refusals-explained.md`.
- Folded from u2: the refused test case widens sentence-variance bounds because the `one-missing` fixture trips `LLM_TIC_DETECTED` once excused; unparsable refusal URLs are filtered with no dedicated test.
- Folded from u1: the reachability test asserts rule key phrases verbatim, so a reworded rule goes red even if equivalent.

## Unverified criteria

- AC1-AC4 verified as above. `framework:verify` full-green is unverifiable: it fails at base on pre-existing lint findings outside this leaf's scope (evidence above).
- AC2's unparsable-URL guard is implemented but has no dedicated test (not required by the brief).

## Worker returns folded in

- u1 (batch lane): 2 files, red then green plus admission/contract suites and section-7 green; no mismatch.
- u2 (audit lane): 5 files, red (10 client-link fails) then green (118 PASS 0 FAIL) plus section-7 green; no mismatch.
