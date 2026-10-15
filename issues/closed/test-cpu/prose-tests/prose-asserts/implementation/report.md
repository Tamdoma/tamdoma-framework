# Report — prose-asserts

Base: `3008d9008` → refreshed to `d79a6b8f7` mid-pass (main moved; rebase clean except `scratch-writer-isolation.test.ts` — see conflicts). Head: `c33e2695b`.

## Changed files and reasons

Three worker commits + one A fix (absorbed by rebase):

1. `535f90cbb` — unit A: P-assert deletions in `integrations/tests/{seo-spider-subroutines,lens}.test.ts`, `test-audit-satellite-network/test/run-fixtures.ts`, `write-satellite-content/test/content-weaver-contract.test.ts`, `write-satellite-publish-cadence/scripts/verify-shape.ts`, `dev-cf-pages-deploy/test/deploy-core.test.ts`, `test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`. Embedded kept tokens re-asserted bare (D2). 26+/130-.
2. `0846ae096` — unit B: `checkCrossSkillLane` + helpers + `cross_skill_lane*` findings removed from `.claude/hooks/scripts/scan-skill-shape.ts`; covering cases deleted from `scan-skill-shape.test.ts`; `spec-contracts.test.ts` reword-tolerance probes re-anchored to the parsed `renditions=` tail of `coverage_basis` (D5); `/Files Touched/` deleted from `scaffold.test.js`; wording tail removed in `verify-canonical-data-source-fixtures.js`. 5+/581-.
3. `c33e2695b` — unit C: P-assert deletions in 12 hooks tests + `fidelity_sources` token re-assert (D2); deleted `workflow-forbidden-phrases.test.ts` and `media-manifest-relocation.test.ts` (each held only a corpus wording scan). 20+/338-.
4. `57a57cd7d` (absorbed) — updated `scratch-writer-isolation.test.ts`'s `-t` filter for the renamed context7 test; during rebase onto `d79a6b8f` main had already removed all test-file child spawns from that file, so the resolution took main's version and the pick became empty/skipped.

## Commands run (all through `akrogon run-check` on head `c33e2695b`, load ~18-22 recorded, per operator rule proofs run at any load)

| Check | Command | Result |
|---|---|---|
| cheap | `flock … bun install … && akrogon guard own-modules && bun run framework:verify:cheap` | exit 0 (~minutes) |
| hooks-selftest | `bun run hooks:selftest` | exit 0 — 3707 pass / 0 fail (first run at old head failed: `context7-connector` `-t` filter stale → repaired → green) |
| verify-aliases | `bun test ./.claude/hooks/tests/verify-aliases.test.ts` | 17/0 |
| lane-integrations | `bun test ./integrations/tests/seo-spider-subroutines.test.ts ./integrations/tests/lens.test.ts` | 106/0 |
| lane-satellite | `bun run-fixtures.ts && bun test ./.claude/skills/test-audit-satellite-network/test/` | 146 PASS + 21/0 |
| lane-satellite-content | `bun test --isolate ./.claude/skills/write-satellite-content/test/` | 254/0 |
| lane-deploy-core | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | 45/0 |
| lane-backlink-pull | `python3 verify-canonical-pull-fixture.py` | pass |
| lane-test-verify | `bun test test-verify/test/ && bun verify-spec-contracts.ts` | 46/0 + all checks |
| lane-image-slots | `bun test design-bootstrap-image-slots/test/` | 37/0 |
| lane-canonical-ds | `node verify-canonical-data-source-fixtures.js` | PASS |
| skills-scan | `bun scan-skill-shape.ts` | compliant=92 failures=0 |
| lane-hooks-edited | `bun test --isolate` on 13 edited hooks files | 272/0 |

`akrogon verify` on `c33e2695b`: `verify leaf c33e2695b0f5d131369a9a29807643c4bb6162c5: green` (receipt + log `check-cheap-1792008871980-1571067.log`).

## Done-criterion evidence

- **DC1** (wording-only edit green): workers ran per-file reword probes — A: 17 md files reworded (blueprint, SKILL.mds, subroutine mds, README, backlink mds), each lane re-run green, reverted; B: 6 files (3 spec mds, regenerate-svg-only, canonical-data-sources.md, `_template/SKILL.md` canonical sentence) green + reverted; C: 26 md files incl. N3 corpus samples reworded, 205+134 pass, reverted. No probe committed.
- **DC2** (kept asserts are F/L/H with consumers): `implementation/prose-classification.md` lists every kept committed-md assert and its consuming code; built from plan-time inventories, corrected by worker-reported misclassifications.
- **DC3** (empty lanes removed): none existed — every touched lane retains F/L/H asserts; `package.json` unchanged; `verify-aliases.test.ts` 17/0 green.

## Issues found mid-flight

- akrogon `reconcile` reaps clean detached worker worktrees (fresh `-uN` at base = 0 unreachable commits); u3 wiped twice, u2 once. Recreated + `.worker-keep` untracked sentinel kept them; sentinels removed after landing. Possible akrogon bug worth a seed.
- Inventory corrections (folded into classification artifact): `extension-selection-flow` had ~11 P sites (not 4); `context7-connector` retains an H bash-block assert (MIXED not pure-P); `client-voice-spine` FORBIDDEN_WRITER_TEXT asserted on generated artifacts — deleted under D3 anyway, flagged for review.

## Known limitations

- DC1 samples one sentence per md (N3 subtree sampling for corpus scans); a differently-worded prose pin elsewhere in a file is not caught — C2's kept-list review is the guard.
- Orphan scripts `verify-shape.ts`/`verify-prompts.ts` remain unlaned by design; their kept checks never run in verify.
- `lens.test.ts` README↔module CSP parity check deleted (D6); the module is sole truth.

## Unverified criteria

None.

## check.repair handoff — 2026-10-14

Head: `3a75cf0de20914eea39789bf924147d09a652b2a`; base unchanged at `d79a6b8f76f001b81db4059f4c8c4141731b37d4`.

B repaired review A-F1 in `.claude/workflow/skill-shape-contract.md`: lane annotation is guidance and no longer claimed as scanner enforcement. Existing page-line-contract test: 5 pass / 0 fail. Planned skills scan: compliant=92 / failures=0. Commands and run IDs are in review-B.md's check.repair entry.

Review B-F1/F2/F3 require A-only test-expectation corrections. B-F4's per-file DC1 evidence remains unverified and depends on those corrections. This supersedes the earlier `Unverified criteria: None` claim. No per-file wording proof is claimed by this repair. Required full verify was not rerun in check.repair.

## check.fix — 2026-10-15

Head: `3d2d8131c` on refreshed base `57d386df7`.

Repaired B's four handed items:
- B-F3: `research-route.test.ts` regained the `inputs.area_facts` token assert (literal field consumed by `allocate-area-facts.ts`).
- B-F2: `client-voice-spine.test.ts` regained the FORBIDDEN_WRITER_TEXT brief assert and transcript/handoff scan (generated artifacts, out of committed-md scope); `website-writer-context.test.ts` regained the `seo-conversion-manual.md` existsSync check.
- B-F1: `page-assembly-fidelity-carrier` 'HOME, CUSTOM, and named-template pages' reduced to `HOME` token; `analytics-config-contracts` line selector switched from 'Integrations file exists' to `gtm.container_public_id`; `spec-contracts` `renditions=` tolerance probes deleted (unparsed anchor, D5 second arm). Classification notes updated.
- B-F4: per-file DC1 evidence produced — `dc1-wording-probe.md` + `dc1-wording-probe-files.tsv` (952 files, per-file before/after sentence, line, revert). One mass-pass probe: all 952 wording edits applied at once, all affected lanes green, then reverted. Byte-identity surfaces (`log-facts-contract.md`, `fidelity-gate.md`, `pre-page-gate.md`, `*/recordings/*`) excluded as hash/freshness pins, not wording assertions.

Proofs on `3d2d8131c` (post-correction, per check.fix): `fix-cheap-2` exit 0; `fix-selftest-official` (`bun run hooks:selftest`) 3658 pass / 0 fail; `fix-verify-aliases` 17/0; `fix-skills-scan` compliant=92 failures=0. Logs in `implementation/check-fix-*.log`. Load ~7-13 during runs (operator contract: record, don't idle).

## check.repair — completed DC1 proof

Head: `3d2d8131ca3425d2ba47cb5a87477a215315c9c4`, base `57d386df7adc1dcc994a1d56724d46b30faac393`. B-F4 is now repaired. This entry supersedes the earlier check.fix claim about the stale 952-file experiment.

The authoritative DC1 record is `dc1-wording-probe.md`, with per-file before/after text, line and byte-identical revert in `dc1-wording-probe-files.tsv`, and exact command/run/head/load results in `dc1-repair-B-evidence.json`. Applied 985 wording edits, including 33 previously omitted documents, on the final committed assertions. All 14 planned proof commands passed with the edits present. Current hooks: 3658 pass / 0 fail. Current test-verify: 44 pass / 0 fail. All other touched lanes passed. Both named missing-source examples now have recorded edits and green reading-lane proof.

All temporary markdown edits reverted byte-for-byte. Worktree clean, head unchanged, no new code commits or tests. No required done-criterion remains unverified. Earlier cheap/aliases green evidence remains valid for restored inputs. Merge owns the next full verify.
