# Brief U3: planner identity reservation

## 1. Goal

Implement plan D4 (checklist 4): order-independent identity reservation in `network-plan.ts` with the pool fit pre-check.

## 2. Numbered acceptance criteria

- UC1 Before the affected loop, the planner pre-scans ALL read-only peers (not in config order) and collects each 1.1.0 peer's `editorial_identity.identity_id`. A 1.1.0 peer ordered after an affected site still reserves its id.
- UC2 The planner keeps an identity blacklist alongside the persona blacklist, passes it as `identity_blacklist` into every `generatePersona` call, and pushes each affected site's pick (read back from the written tmp persona, same as the persona cell push).
- UC3 `assertIdentityPoolFits(poolSize, config.sites.length)` runs before any write and halts `identity_pool_too_small` with a message naming both the pool size and the site count. The pool is read from the skill data file (`arch-define-entity/data/editorial-identities.json`) for the count.
- UC4 1.0.0 peers (no `editorial_identity` key) contribute nothing and their `persona.json` files are never rewritten by planning.
- UC5 Two runs on the same inputs pick the same identities; no two sites in the planned network share an `identity_id`. Covered by planner tests with a fixture network including a trailing 1.1.0 peer.
- UC6 Existing network-plan tests asserting old persona shapes or handoff inputs are updated to new shapes, not weakened.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (peerState, Pass 1 loop ~531-568, existing blacklist push; copy that push pattern for identities)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (the landed `identity_blacklist` input, `selectEditorialIdentity`, `assertIdentityPoolFits` exports)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `scripts/network-plan.ts` and its test file(s) under `.claude/skills/arch-plan-satellite-network/test/` (as needed for UC5/UC6).

Prerequisites landed: U1 (generator `identity_blacklist` input and pure exports). Consumed output: U1's exports, imported from `../../arch-define-entity/scripts/generate-persona` following the existing `BlacklistCell` import. Shared test resource: none.

Pool-record type for the count read: `{_schema_version: "1.0.0", records: [{identity_id: string, ...}]}`. Read the pool path the same way the generator resolves its skill data dir (relative to the arch-define-entity skill dir), or import a shared reader if U1 exported one.

## 5. Do-not, reasons and exceptions

- Do not rewrite peer personas or change the persona blacklist behavior: 1.0.0 peers must stay byte-identical and persona reservation is out of scope. Exception: none.
- Do not change snapshot/drift handling or introduce a migration: design scope is newly planned networks only. Exception: none.
- Do not touch the generator, schemas, or `write-satellite-content` files: sibling units own them. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: peers stay read-only so old networks survive; drift logic stays put so update plans behave; sibling files stay untouched so picks stay clean; scope changes go back to B.

## 6. Ordered steps

1. UC1/UC2: implement the peer pre-scan and identity-blacklist threading (mirror the persona blacklist flow).
2. UC3: add the fit pre-check before any write; unit-test the halt message contains pool size and site count.
3. UC4/UC5: extend planner tests with a fixture network (affected sites plus a trailing 1.1.0 peer and a 1.0.0 peer): assert distinct ids, peer reservation, peer bytes unchanged, rerun identical (red: new tests fail on unmodified planner; green: pass).
4. UC6: update remaining shape-asserting plan tests.
5. Run section 7 commands.

Advisory size: about 3 files and under 12 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test` on the owned plan test file(s) with `./` prefixes (list the exact files in the report).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u3: planner identity reservation`. Return the commit id, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
