# Review-B: inline-effort-unpin

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Reviewed head: `c637c9ca53bc4fada863c9316223b282b7e4f08a` (3 commits: U1 verifier + unpins, U2 contracts tests, U3 pins table). Blind review; peer review not read.

## Verdict: ready

No Fix, no Nit. The diff implements D1-D7 exactly, honors all design exclusions, and every acceptance criterion re-verifies.

## Evidence

- D2/D3 verifier diff read in full: new `effort pinned without context: fork` finding, model finding gated to forks, `forked` flag gating the three oracle effort findings, 4 names removed from both oracle tables, signatures unchanged. Matches the plan line for line.
- D1: 10 SKILL.md diffs are pure `-effort:` single-line deletions (8 script-lane + 2 nested libraries). No `context`, `lane`, or `model` line touched; no forked SKILL.md in the diff.
- D4: `skillFile` rest-arg defaults fixtures to `fork` with zero T30-T44 body changes; T45 asserts the exact D2 finding string, T46 asserts exit 0 with empty findings. Real fixture trees through real `verifyContracts`, no mocks of the unit under test.
- D5: `EXPECTED_LOW` minus 4, `pinField` null only for missing effort (model still throws), live test asserts 86 total / 6-6-66 / exact 8-name unpinned set.
- Design exclusions honored: no guard, evidence, pretool/posttool, or failure-block file touched; no `context`/`lane` changes.
- Reran blocking checks at the reviewed head: `bun run contracts:verify` → `contracts: ok`; both touched test files → 51 pass, 0 fail. `bun run hooks:verify` exit 0 was recorded in the report at this head with full stage output (AC5).
- AC1/AC4 greps rerun: all 8 skills print `0` for `^effort:`, every `context: fork` skill keeps `effort:`, the 4 names appear in the verifier only in `SCRIPT_LANE_SKILLS`.
- Scope extension (2 nested library deletions) reviewed and accepted: required for AC2 under locked D2, same one-line shape, recorded in plan Implementation notes and the report. Not a defect.
- No documented behavior changed: no doc page states per-skill effort pins or the pin rule (grep over repo docs empty); the shape-contract lane paragraph still holds. No AREA.md in the diff.
- Cross-impact cleared: `admin-activate-workspace/SKILL.md` and `satellite-network-v2.md` mention skill names but state no effort for the 8; `validateV2SkillPins` in `test-satellite-network-blueprint.ts` names only forked skills with unchanged pins.
- Ponytail: minimal diff, no new abstractions or dependencies; the `skillFile` rest-arg is the smallest shape that leaves T30-T44 untouched.
- Report complete: changed files, pasted red/green outputs, base/head, limitations, no unverified criteria.
