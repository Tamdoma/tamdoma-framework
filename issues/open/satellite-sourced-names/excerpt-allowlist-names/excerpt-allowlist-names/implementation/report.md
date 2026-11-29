# Implementation report: excerpt-allowlist-names

Mode: serial-solo, slot A implemented inline, no workers. Base `70c01326cbb16d13cc188727123c3522e10bd737` (origin/main after the opening refresh); head `ed4d95e468`.

## Commits

| commit | unit | content |
| --- | --- | --- |
| `6311e3c26f` | planning | red-first tests, 4 files, `Test-Change` trailers per file |
| `2bbce1f639` | U1 | `excerptProperNouns` helper, `buildPageProperNounAllowlist` takes fact records in place of `extra` strings; callers page-brief.ts, assemble-page.ts (duplicate publisher spread deleted), verify-network.ts pass whole facts; home-display.ts unchanged (`[]` satisfies the new parameter byte-for-byte); SKILL.md evidence-surface line gains the excerpt source |
| `6512586b1d` | U2 | recorder output only, 22 files under `sites/site-{1,4}/04-content/`; one `Test-Change` trailer per file |
| `403df5f06f` | U3 | 07-build re-render, 10 files, one `Test-Change` trailer per file |
| `f630a3c873` | U3 | 34 renderer expectations 1.0.0..1.11.3, one `Test-Change` trailer per file |
| `ed4d95e468` | U3 | fixture-network README last-re-record-set line, with `Test-Change` trailer |

Commits `6512586b1d`, `403df5f06f`, `f630a3c873`, `ed4d95e468` were rewritten once after the first verify green to add the missing `Test-Change:` trailers; the rewrite is tree-identical (`git diff` before/after empty, 0 lines), and all verification below ran on the rewritten head.

## Grant count line

- grants[0] (standing 3b, 2026-11-23): recorder with literal, `--units` scoped, through `akrogon run-check`. Before launch: 0 invocations used. Launch 1 (the only one): `akrogon run-check --name u2-record-units -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-1/roto-rooter-jingle-turns-67,site-4/corrales,site-4/bosque-farms,site-4/torrance-county,site-4/how-do-i-prevent-a-smelly-kitchen-sink,site-4/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base --max-sessions 16`. Budget reason (written per lifecycle rule): plan D4 — about-reason-own-words used 16 for 8 units/4 sites consuming 12 sessions/4.48 USD/21 min; this leaf has 6 units/2 sites, so 16 is planned count plus spare; no minute parameter exists on the script. Outcome: exit 0 after 4 gate rounds, 8 sessions, cost 3.45 USD, wall 745 s (`check u2-record-units: 0 implementation/check-u2-record-units-1795911073253-2196590.log`). cycle and sessions in `sites/site-1/04-content/recording-meta.json` and `sites/site-4/04-content/recording-meta.json` (source_revision = consumer_revision = `f95e66cbc2`, the U1 commit before the branch rewrite — same tree content). Cleanup: scratch root absent, trust keys 0 (printed in the kept log). Count after: 1 invocation of at most the grant's bound; no second invocation ran or will run.

## Criterion proofs (all on head `ed4d95e468` unless noted)

- **C1/C2** `check c1-c2-excerpt-nouns: 0 implementation/check-c1-c2-excerpt-nouns-1795912477478-3660817.log` — 88 pass 0 fail. Wall: seconds.
- **C3 assembly/verify** `check c3-assembly-verify: 0 implementation/check-c3-assembly-verify-1795912485727-3661001.log` — 341 tests, 0 fail. Includes the new positive cases (brands pass) and negative controls ("Invented Health Group" fails at both boundaries).
- **C3 live-plan** `check c3-live-plan: 0 implementation/check-c3-live-plan-1795912487771-3662580.log` — 2 tests, 0 fail, D6c equality over fact records.
- **C4 baseline byte** `check c4-baseline-byte: 0 implementation/check-c4-baseline-byte-1795912491927-3663250.log` — 64 pass, unedited.
- **C4 spine** `check c4-spine: 0 implementation/check-c4-spine-1795912507708-3663705.log` — 198 pass, unedited, wall 15.6 s. Note: two earlier exploratory runs of this file red in the e-compat test only, both as the 5000 ms test timeout with verify-network killed as a dangling process under host load average 24-55 (five other leaf agents live); the isolated rerun of e-compat passed in 3.9 s and the final full-file run above is green. Not filed as inconsistent because no run-check existed for the exploratory runs; the final proof is green on head.
- **C4 fixture-network** `check c4-fixture-network: 0 implementation/check-c4-fixture-network-1795912472173-3650917.log` — full suite green after re-record and refresh.
- **C4 homepage-chain** `check c4-homepage-chain: 0 implementation/check-c4-homepage-chain-1795912448083-3649853.log` — green, no seed re-copy needed (the re-copy contingency in plan D4 did not trigger).
- **Allowlist delta verification** (before committing the recording): each re-recorded brief's `proper_noun_allowlist` diffed against base — exactly the plan D4 enumeration, additions only, no removals: roto-rooter `['Roto-Rooter']`, corrales `['Sandoval County']`, bosque-farms `['Farms','Valencia County']`, torrance-county `['County','New Mexico']`, smelly-sink `['P-trap']`, faucet-base `['O-ring']`.
- **akrogon verify** on the rewritten head: see verify receipt below.

## U3 refresh route (proof-correction record per the plan.synthesis rule)

- Old command (plan D5 primary): `renderSites` / `run-sites.ts` over the fixture network — not run. It needs a network root with config and ledger the fixture tree does not carry, exactly as about-reason-own-words found and corrected before this leaf; plan D5 itself named the substitute.
- New command: `bun implementation/proofs/refresh-07-build.ts <worktree> write|check <runRoot>`, adapted from about-reason's kept script. Not committed to the repo.
- Adaptation on top of the precedent: 870fb05087 (2026-11-23, after about-reason) removed `built_at` from the build-record schema. The first write (`check u3-refresh-write: 1 implementation/check-u3-refresh-write-1795911531702-2875295.log`) stopped at `schema validation failed: data must NOT have additional properties` when writing site-1's record, after copying site-1's dist. The script was adapted to drop the legacy key exactly as render-sites.ts's own record shape does; the second write (`check u3-refresh-write-2: 0 …-1795911581304-3061644.log`) completed all four sites. The partial-write of the first run explains the misleading per-site counters in the write-2 log (site-1 `dist_diff_lines: 0` because its dist was already replaced); final state was validated independently by the check-mode recheck.
- Guard evidence: check mode on the written tree reproduces every dist byte for byte with zero input-hash drift on all four sites (`check u3-refresh-recheck: 0 implementation/check-u3-refresh-recheck-1795911657388-3099459.log`); the script hard-fails when neither canned nor recorded chrome matches the committed chrome input hash (site-1 logged `chrome: recorded`, sites 2-4 `chrome: canned`).
- Wall times: write ~90 s, recheck ~85 s, expectations pre ~40 s, record loop ~35 min total for 34 versions (`check u3-record-expectations: 0 implementation/check-u3-record-expectations-1795911840376-3120338.log`), expectations post green (`check u3-expectations-post: 0 implementation/check-u3-expectations-post-1795912423718-3614324.log`). Before re-recording, 34 versions mismatched on site-1 (`check u3-expectations-pre: 1 implementation/check-u3-expectations-pre-1795911697874-3100804.log`); versions 1.12.0+ did not move.
- Note: the 34 `--record` runs were first executed once under plain `bun` outside run-check (kept-output rule violation, caught and corrected); the whole loop was then re-run inside `akrogon run-check` (`check u3-record-expectations`), which is the kept evidence. Both runs write deterministic bytes, so the committed content is the run-checked output.

## Refresh record

- Refresh 1 before U1: base moved `1ff8da8f28` → `70c01326cb` (rebase clean); head then `c977be9f5b` (test commit only).
- Refresh 2 after U3: origin/main unchanged at `70c01326cb`; branch rebased without content change; head then `9281f5ba0b` (pre-rewrite). After the trailer rewrite: head `ed4d95e468`, same tree as `9281f5ba0b` (`git diff` 0 lines).

## Docs updated

- `.claude/skills/write-satellite-content/SKILL.md` evidence-surface sentence (excerpt source added).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` line 66 (this leaf's re-record set).
- No AREA.md files affected.

## Known limitations and unverified criteria

- Plan open limitations stand: abbreviation-ending `.` tokens read as sentence boundaries; "Juvederm Institute"-shaped prose passes; a plain brand opening an excerpt is never allowlisted. The noisy single tokens `Farms` and `County` on bosque-farms/torrance-county are the locked algorithm's consequence, surfaced for review in plan.md.
- The re-recorded writer sessions' prose is model output read by no criterion; proven only as recorder exit 0, meta schema fields, and suite green.
- site-3 gained `sitemap` input-hash drift during the write-2 log but the check recheck shows zero drift everywhere; the drift was a staging artifact of comparing mid-write state, final state clean.
- `refresh-07-build.ts` lives only in the leaf folder's implementation/proofs; the fixture has no committed re-render runner (same limitation about-reason recorded).

## Verify receipt

- `akrogon verify` on head `9281f5ba0b` (pre-rewrite, tree-identical to final head): `verify leaf 9281f5ba0b419f7dd54535e0cdf0641bd745dca6: green`; setup `check-setup: 0 implementation/check-setup-1795912513261-3670886.log`, cheap `check-cheap: 0 implementation/check-cheap-1795912537802-3670886.log`. A fresh verify on the rewritten head runs below and supersedes this receipt.

## check.fix repair 2026-11-29 (review-B F1, handed to A; F2 repaired by B)

Reviewed base `650f863be5dbc7eea683a231a2edb2ded989a0a1`, reviewed head `ed4d95e468`; repair branch base after the check.fix refresh `39324d9017` (main moved, rebase clean, no conflicts); repair head `c3924a9e4c`.

- **F1 (both reviews)**: sentence-opener skip dead at standard `. `/`! `/`? ` spacing inside multi-sentence excerpts.
  - Reproduction test committed first: `e6436e8768`, red on the unfixed head — `check f1-repro-red: 1 implementation/check-f1-repro-red-1795913963864-542888.log`, output shows `+ 'After'`, `+ 'The'`, `+ 'Why'` entering the allowlist. Trailer cites review-B's realistic source (the Creators Syndicate capture's contiguous sentences).
  - Fix committed: `c3924a9e4c` — the boundary is the last non-whitespace character before the token. Green: `check f1-fix-green: 0 implementation/check-f1-fix-green-1795914034050-583597.log` (89 pass).
  - Re-record decision per B's instruction: the D6c live-plan recomputation still equals the committed re-recorded briefs exactly (`check f1-live-plan-green: 0 implementation/check-f1-live-plan-green-1795914049834-586380.log`), both byte baselines pass unedited (`check f1-baseline-green: 0 implementation/check-f1-baseline-green-1795914050883-586662.log`, `check f1-spine-green: 0 implementation/check-f1-spine-green-1795914064747-586965.log`) and the fixture-network and homepage-chain suites pass (`check f1-fixture-network-green: 0 implementation/check-f1-fixture-network-green-1795914084113-594433.log`, `check f1-homepage-chain-green: 0 implementation/check-f1-homepage-chain-green-1795914084598-603731.log`). The repair is fixture-neutral because all committed excerpts are single-sentence, so no writer re-record follows; none ran.
  - Criteria re-proofs on the repair head: `check c3-assembly-verify-recheck: 0 implementation/check-c3-assembly-verify-recheck-1795914041250-583694.log` (341 pass).
  - Sanity probes beyond the test: mid-sentence "Restylane" after a comma kept, excerpt-start "A" skipped, mid-sentence "Botox" after a colon kept, post-question-mark opener skipped.
- **F2**: repaired by B with negative and positive controls, no branch commit (see review-B.md).
- Verify on the repair head: `verify leaf c3924a9e4c0699aa685a9cac8276a26774c49283: green`; cheap `check-cheap: 0 implementation/check-cheap-1795914119290-604808.log`.
- Nits N1/N2 from review-A got no separate work per the repair rule.
