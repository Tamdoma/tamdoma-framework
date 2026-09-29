# Brief U9: repair red suites from new required fields (repair unit)

## 1. Goal

Repair the failing suites caused by landed U1-U8 interface changes (plan D2/D3/D7; no scope change): every staged persona, brief, and persona handoff in tests must carry the new required fields. This is the protocol's red-suite repair unit.

## 2. Numbered acceptance criteria

- UC1 `content-batch-negative.test.ts` 5/5 pass. Failure pasted: `PREP_BRIEF_SCHEMA_INVALID: site-1/drains-101: must have required property 'editorial_identity' (schema: #/required)` at `expectOk` (3 fails: full-lane-no-API-key, missing-recorded-body, unmapped-finding).
- UC2 `finalize-network.test.ts` 10/10 pass. Failure pasted: 1 fail (`R2.2 two spanning dilutor ideas`, `ASSEMBLY_BRIEF_SCHEMA_INVALID … editorial_identity` family per the U5 report).
- UC3 `review-page-contracts.test.ts` 11/11 pass. Failure pasted: 6 fails, all `expected assembly to fail with <token>; got exit …` because assembly rejects the staged brief before reaching the asserted check (brief lacks `editorial_identity`).
- UC4 `boundary-test.ts` (`workspaces/seo/satellite-network/test/fixture-network/phases/`) handoff constructions gain `identity_blacklist` (empty array where no reservation applies, accumulated blacklist where the runner replays draws); every suite that executes the boundary phase (trace via `phases.ts` ← `run-fixture-network.ts` ← `v2-parallel.test.ts` / `v2-resume.test.ts` / others) passes.
- UC5 Sweep: grep for any other test/fixture stager of page briefs (`proper_noun_allowlist` + `schema_payload_path` shape), personas (`brand_archetype` + `voice_seed` shape), or persona handoffs (`archetype_blacklist`) that lacks the new required fields; fix each hit the same way (add fields, never weaken assertions). Report the grep patterns and every hit.
- UC6 No test weakened: only fixture/shape additions plus assertion updates that name the new fields. No implementation file outside the owned test/fixture set changes.

## 3. Read-first list

- The three failing test files (their staging helpers: find where briefs/personas are written)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts` (lines ~59-130 handoff builders)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (landed: required `editorial_identity` shape)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (landed: `identity_blacklist` handoff input)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: the three test files above plus their local fixture helpers, `phases/boundary-test.ts`, and any additional test/fixture stager found by the UC5 sweep (staging helpers only).

Prerequisites landed: U1-U8 (all). Consumed output: none. Shared test resource: none.

```ts
// staged briefs need:
editorial_identity: { identity_id: "ed-01", site_reason: "...", topic_focus: "...", research_method: "...", voice: "..." }
// staged persona handoffs need:
identity_blacklist: []  // or the replayed accumulated list in boundary-test
```

Follow the existing staging style in each file (copy the `writeBrief`/`writePersona` pattern U6 used in `verify-network.test.ts`).

## 5. Do-not, reasons and exceptions

- Do not touch implementation scripts, schemas, or subroutine docs: they are landed and green; this unit repairs test staging only. Exception: none.
- Do not weaken assertions (fewer expects, looser matches, deleted cases): the failures are missing-field staging bugs, not wrong behavior. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: code stays frozen so green stays green; assertions stay strict so the repair means something; scope changes go back to B.

## 6. Ordered steps

1. UC1: reproduce the 3 fails, backfill staged briefs/personas, green 5/5.
2. UC2: reproduce the 1 fail, backfill, green 10/10.
3. UC3: reproduce the 6 fails, backfill, green 11/11.
4. UC4: fix boundary-test handoffs; run each covering suite green.
5. UC5: run the documented sweep greps; fix every hit; record patterns and hits.
6. Run section 7 commands.

Advisory size: about 6 files and under 16 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test` with `./` prefixes on each touched test file (list exact files in the report).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u9: repair red suites from new required fields`. Return the commit id, pasted command results, the UC5 grep table, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
