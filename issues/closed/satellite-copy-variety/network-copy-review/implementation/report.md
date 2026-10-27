# Implementation report — network-copy-review

## Changed files and reasons

- `scripts/verify-network.ts` (U1, commit eab3ad58a): all-kinds verbatim
  repeat floor with per-page exemption marks (`supplied_facts`,
  `quotations`, `topic_bindings[].passage`, `claim_bindings[].claim`,
  headings, display titles); `00-network/copy-evidence.json` collection
  (`evidence_sha256`, per-site `read_only`, `headings`,
  `heading_sequence`, `opening_paragraph`, `client_mentions`,
  `exempt_sentences`); `00-network/copy-verdict.json` load/bind with
  `VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)`; `cross_site_copy_review`
  routing to affected pages only (peer-only findings emit nothing,
  unlisted pages halt INVALID); `VERIFY_COPY_REPAIR_LIMIT` check plus
  post-emit `copy_repairs` upsert.
- `scripts/assemble-page.ts`, `data/page-evidence.schema.json` (U1):
  optional `quotations` evidence marking.
- `schemas/ledger.schema.json`, `scripts/satellite-ledger.ts` (U1):
  `site_ledger.copy_repairs` `{slug, finding, body_sha256}`.
- `subroutines/shared/cross-site-copy-rule.md` (U2, new): single source —
  `## Rule` bullets, `## Exempt matches` bullets, marking instruction.
- `kit/quickref.md`, `subroutines/phases/verify.md`,
  `subroutines/targeted/repair-paragraphs.md`, `SKILL.md` (U2):
  verbatim rule statement, collect→judge→verdict→rerun procedure, copy
  item resolution, subroutine table row.
- `test/content-batch-negative.test.ts`,
  `test/readable-outbound-links-e2e.test.ts`,
  `dev-render-satellite/test/chrome-copy-e2e-run.ts`,
  `subroutines/shared/cross-site-copy-rule.md`, `phases/verify.md`
  (A's correction commit 82124dd3a): clean-verify fixtures bind a
  hand-written pass verdict and rerun (criterion 4); disclaimer bullet
  dropped from the exemption list — disclaimers are repeat marks, not
  exemptions (plan note N1).

Worker worktrees removed; workers committed `c15655bed` (U1) and
`ed4e36bf9` (U2), cherry-picked onto the lane as `eab3ad58a`/`f443fbeb3`.

## Commands run

All output kept through run-check; logs under this folder.

| Command | Commit | Result |
|---|---|---|
| `bun test verify-network.test.ts` (wave1-verify-network, fix-verify-network) | eab3ad58a / 82124dd3a | 64 pass / 0 fail |
| `bun test cross-site-copy-rule.test.ts` (wave1-copy-rule, fix-copy-rule-agreement) | f443fbeb3 / 82124dd3a | 4 pass / 0 fail |
| `bun test content-batch-negative.test.ts` (mm-batch-neg red → fix-batch-neg) | 82124dd3a | 5 pass / 0 fail |
| `bun test readable-outbound-links-e2e.test.ts` (mm-readable-links red → fix-readable-links) | 82124dd3a | 10 pass / 0 fail |
| `bun test chrome-copy-e2e.test.ts` (fix-chrome-e2e) | 82124dd3a | 1 pass / 0 fail (~19 s) |
| `akrogon verify` (fresh-checkout `checks`, all blocking) | 82124dd3a | `verify leaf 82124dd3a: green` |

Wall time: `akrogon verify` ran several minutes (full checks suite);
targeted tests ran in ms–seconds; chrome-copy e2e ~19 s.

## Proof per done-criterion

- C1 (floor over every page kind): `non-About authored repeat … flags
  both` — 2 `cross_site_sentence_repeat` paragraph repairs.
- C2 (three exemptions; topic/provider never exempts):
  `copy exemptions` — quotations/topic_bindings passages exempt,
  provider+topic sentence flags.
- C3 (evidence file): `copy evidence file` — collect writes
  copy-evidence.json with the listed per-page fields and `read_only`.
- C4 (verdict bound to compared bodies): `copy verdict gate` — MISSING /
  STALE / re-stale after rewrite all exit 1; bound pass accepts.
- C5 (judgment findings → paragraphs repairs to affected pages):
  `copy verdict routing` — affected pages routed, peer-only emits
  nothing, unlisted page halts INVALID.
- C6 (one copy repair per page): `copy repair limit` — changed body +
  prior `copy_repairs` row → `VERIFY_COPY_REPAIR_LIMIT`; same body
  re-emits; ledger upsert on emit.
- C7 (single-source rule): `cross-site-copy-rule.test.ts` — rule file,
  quickref, verify.md, repair-paragraphs verbatim agreement.

## Deviations recorded

- plan.md `## Implementation notes` N1–N4: disclaimer_sentences are
  repeat marks not exemptions; MISSING only halts an otherwise-accepting
  run (STALE/INVALID unconditional); non-About floor reuses the 4-word
  minimum (About/marked repeat at any length); ledger upsert warns and
  skips on a schema-invalid ledger.
- A corrected three existing test files contradicting criterion 4
  (clean runs must bind a verdict): commit 82124dd3a with `Test-Change`
  trailers.

## Known limitations

- Whether a live verify session catches real repeated framing or token
  synonyms is unproven until an operator live run; the agreement and
  routing tests cover the contract.
- The `copy_repairs` upsert skips with a stderr warning on ledgers that
  fail `ledger.schema.json` (fixture-grade peers); real ledgers record.

## Base and head

Base `142f61e9e` (origin/main, unchanged by refresh — branch already up
to date). Head `82124dd3a`, `akrogon verify` green.

## check.fix pass (2026-10-26) — A

B's check.repair repaired F1–F4 (review-B.md: body-hash binding, authored-length floor, multi-sentence passage exemptions, kit.contracts rule injection) and handed A H1/H2. Prior head `82124dd3a` → B's repair head `e120befde` → A's commit `8386179c2`. Base unchanged `142f61e9e`.

- H1: six committed cases carried identical authored sentences across sites that the repaired floor correctly flags; fixtures now give each site distinct prose (`siteBody`/`siteLinkedBody`) preserving the hub, client-link and chrome checks.
- H2: `copy exemptions` gained the independent quotation arm — a distinct repeated sentence present in the body and exempt only through `quotations`, plus a bound `topic_bindings` passage and per-site openings.

Commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` → 67 pass / 0 fail (`check h1-rerun: 0 .../check-h1-rerun-1793039244773-1063209.log`); planned C2 command `-t "copy exemptions"` → 1 pass (`check h1-c2-planned: 0 .../check-h1-c2-planned-1793039252865-1063997.log`); `akrogon verify` on 8386179c2 → green (`verify cheap: 0 .../check-cheap-1793039271372-1064188.log`). Commit 8386179c2 carries the `Test-Change:` trailer citing brief criterion 1.

## check.fix pass 2 (2026-10-26) — red merge repair, A

Rejected merge run `f6d7097c-b145-490d-be22-c7ccef8aea2e` under attempt
`af31c545-9aef-472c-9010-0a75a64b16a7`: command `bun run
framework:verify` (name `verify`, exit 1) on applied top `1924e68cf`,
base `9a1a71726` (`verify verify: 1
implementation/check-verify-1793040785324-1631052.log`). Failing output:
`VERIFY_COPY_VERDICT_MISSING` in four clean-verify consumers plus one
unrelated storefront red.

Reproducing commands (narrowest failing commands, run on the applied top):

- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts -t "edited body blocks assemble"` → red (`check m1-rework: 1 .../check-m1-rework-1793041050038-1952269.log`), green after correction (`check m1-rework-green: 0 .../check-m1-rework-green-1793041222611-1998864.log`).
- `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t "recorded bodies and evidence assemble, finalize and verify|real verify-network.ts exits 0 on the recorded post-review network"` → red (`check m1-voice-spine: 1 .../check-m1-voice-spine-1793041055937-1952825.log`), green after correction (`check m1-voice-spine-green: 0 .../check-m1-voice-spine-green-1793041230728-2000092.log`).
- `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` → red (`check m1-one-client-link: 1 .../check-m1-one-client-link-1793041076327-1953701.log`), green after correction (`check m1-one-client-link-green: 0 .../check-m1-one-client-link-green-1793041245395-2002668.log`).

Correction (commit 8bdc72d60, `Test-Change` trailers citing criterion 6):
all three consumers collect, bind a hand-written pass verdict to the
collected evidence hash and rerun — same contract as the earlier
fixture corrections.

M2 storefront red disposition: retried the narrow command
`bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "scroll-0 evidence is identical with and without card measurement"` → green
(`check m2-storefront: 0 .../check-m2-storefront-1793041104047-1959146.log`).
Marked `inconsistent`: B's merge-run log shows a one-off image-observer
timing miss (`verify verify: 1
.../check-verify-1793040785324-1631052.log`); no leaf-touched file
involved (gallery image evidence capture).

Re-run head after repair: `8bdc72d60` on base `9a1a71726`;
`akrogon verify` green (`verify cheap: 0
.../check-cheap-1793041272392-2007015.log`). No code change to the
reproduced commands' scope; the same reproducing commands pass.

## check.fix pass 3 (2026-10-26) — red merge repair, A

Rejected merge: attempt `f71a7186-1156-45f8-9920-b331d69e2622`, runs
`ca801b13-b218-4b08-a3d1-3cfd15416759` and retry
`4056e549-1e9c-4f40-9140-fc1eadd5ca81`, head `8bdc72d60`, base
`9a1a71726`. Failing command `bun run framework:verify`
(`verify verify: 1 .../check-verify-1793042365108-2325138.log`); sole
failure `dev-render-satellite/test/freeze-renderer.test.ts > an ignored
freeze output can be corrected and retried without a partial freeze`
timing out at 129-142s vs the 120s budget. Known-red comparison red
(base ran the same test green at 104s), so the disposition was repair,
not waiver.

Reproduction: `bun test --timeout=30000 --parallel=4
./.claude/skills/dev-render-satellite/test/freeze-renderer.test.ts` →
pass at 15.2s and 9.8s (`check m3-freeze-file: 0
.../check-m3-freeze-file-1793042586535-2661345.log`;
`check m3-freeze-after: 0 .../check-m3-freeze-after-1793043194918-3020772.log`).
Configured suite `bun test --timeout=30000 --parallel=4
./.claude/skills/dev-render-satellite/test/` → the freeze case passed at
91.8s wall (`check m3-render-suite-long: 1
.../check-m3-render-suite-long-1793043125119-2862024.log`); nine
unrelated e2e failures in that local run are environment-only
(`PhotoGateHalt: renderer 1.9.1 has no expectations on Bun 1.4.4
(tested: 1.4.3)` — local Bun drift, no leaf path involved, and those
cases were green in the merge-run logs).

Cause: the case has a real per-subprocess 90s timeout; the outer test
budget 120s cannot hold repo archive/extract plus three real freeze
calls under merge-suite parallelism. Repair (commit be49704d1,
`Test-Change` trailer citing the merge receipt): outer budget 120s →
300s (>3×90s) so the inner bound stays the failure signal. All
assertions, cases and the command text unchanged.

Head `be49704d1` on base `9a1a71726`; `akrogon verify` green
(`verify cheap: 0 .../check-cheap-1793043227550-3024209.log`).

## check.fix pass 4 (2026-10-26) — F5 proof-command correction, A

F5: M3's passing proof ran on global Bun 1.4.4 while configured merge
verification pins Bun 1.4.3 (`verify-bun-pin.ts` →
`node_modules/.bin/bun`, `package.json` devDependency
`1.4.2-canary.20261008.1`).

Proof-command correction under the plan.synthesis equivalence guard:

- Old invocation: `bun test --timeout=30000 --parallel=4
  ./.claude/skills/dev-render-satellite/test/...` — PATH `bun` resolves
  global 1.4.4; e2e runners inside the suite also spawn PATH `bun`, so
  two runtime bugs compounded (runner 1.4.4 vs expectations tested on
  1.4.3 → `RENDERER_RUNTIME_UNTESTED`).
- Corrected invocation:
  `env PATH="$(pwd)/node_modules/.bin:$PATH" node_modules/.bin/bun test
  --timeout=30000 --parallel=4
  ./.claude/skills/dev-render-satellite/test/` — same command text, same
  cases, same runner; only the resolved binary is the pinned canary the
  merge receipt uses, and nested `bun` spawns inherit it.
- Reason: `framework:verify` runs through `run-verify-stages.ts` under
  `node_modules/.bin/bun`; the repair proof must run the same runtime.

Evidence on head `be49704d1`, base `9a1a71726`:

- Freeze file under pinned Bun: pass at 48.6s (`check m3-freeze-pinned:
  0 .../check-m3-freeze-pinned-1793043682522-3087692.log`).
- Whole renderer unit under the corrected invocation: 1167 pass / 0
  fail in 206s (`check m3-render-suite-pinned-path: 0
  .../check-m3-render-suite-pinned-path-1793044126115-3206748.log`) —
  includes the repaired freeze case at ~6s.
- Deliberate break evidence: the rejected merge runs themselves are the
  same case+command timing out at 129–142s under the 120s budget
  (receipt `check-verify-1793042365108-2325138.log`); an attempted
  120s solo reproduction passed at 13.9s (`check
  m3-freeze-pinned-120s: 0 .../check-m3-freeze-pinned-120s-1793043707087-3101053.log`)
  since the timeout only manifests under suite parallelism.
- The earlier 1.4.4 suite runs (9 then 7 fails:
  `check-m3-render-suite-long`,
  `check-m3-render-suite-pinned-1793043894714-3103621.log`) are recorded
  as unsupported-runtime runs, not green proof.

`akrogon verify` reuses receipt `8e94e225` for unchanged tree
`f223a7ae` (committed head `be49704d1`).

## check.fix pass 5 (2026-10-26) — red merge repair (M4–M6), A

Rejected merge attempt `e7f40d66-252b-44e9-9856-953aa6b05100`, runs
`48f64b01` and retry `4fbfbaf3`, head `553e79896` on target
`92702840e` (`verify verify: 1` logs `check-verify-1793045756507` and
`check-verify-1793046305372`); known-red comparison exit 1 — base ran
all named cases green.

Reproductions under the pinned runtime
(`env PATH="$(pwd)/node_modules/.bin:$PATH" node_modules/.bin/bun`):

- M4 `hook-state.test.ts` effective-phases: solo green (`check
  m4-hook-state: 0 .../check-m4-hook-state-1793046512055-294546.log`);
  defect was the setup, not the test — its beforeAll copied ~100MB
  `.claude/skills` while the registry reads only `SKILL.md`. Commit
  b9071fb75 stages only SKILL.md files; whole file green in 7.75s
  (`check m4-hook-state-full: 0 .../check-m4-hook-state-full-1793046666894-397877.log`),
  narrowed setup alone ~0.6s (`check m4-hook-state-narrow: 0
  .../check-m4-hook-state-narrow-1793046655061-396031.log`). Phase-transition
  assertions unchanged; the run-check logs are the before/after evidence.
- M5 `storefront-evidence.test.ts`: full file green solo under the
  pinned runtime (`check m5-storefront: 0
  .../check-m5-storefront-1793046606760-327036.log`) — same intermittent
  image-observer family as M2; it passed the first head run and base.
  No change made; recorded `inconsistent` again, awaiting merge-run
  disposition.
- M6 `body-binding.test.ts` assemble parity: green solo at 19.5s
  (`check m6-body-binding: 0
  .../check-m6-body-binding-1793046628952-369658.log`) — passed the
  first head run and base; load-only flake, no change made.
- Research print-plan and effort-guard (M4's siblings in the rejected
  runs) passed on the head retry and are unchanged.

Head `b9071fb75` on base `92702840e`; `akrogon verify` green
(`verify cheap: 0 .../check-cheap-1793046693570-404022.log`).
