# fixture-network

Checked-in inputs and recordings for a four-site plumbing network in Tucson AZ
and Albuquerque NM, plus the two-site homepage design chain. Planning helpers,
small deterministic tests, renderer recording and the capture commands below
read this tree.

`../run-fixture-network.ts` exports fixture seeding, planning and chain helpers
used by `record-fixture-weave.ts`, `capture-chain-evidence.ts` and their callers.
Its `buildSteps()` export describes the six chain stages. The module has no CLI
runner: invoking it directly performs no checks and prints no report.

## Recorded inputs

| input | purpose |
| --- | --- |
| `00-network/provider-observations.json`, `00-network/pool-observations.json` | recorded research replayed into the real provider and pool build steps |
| `00-network/topic-ownership-judgments.json` | hand-written ownership record, each site owns its whole kind; `network-pool-build` runs the plain stock freeze, then the real `build-pools.ts --ownership` over it to freeze `pools/topic-ownership.json` |
| `00-network/captures/`, `00-network/topic-facts-judgments.json` | committed records + judgments the `network-plan` facts stage freezes into `topic-facts.json` and `--check`s |
| `sites/site-*/04-content/` | recorded `per-site-content-weave` model output |
| `sites/site-*/07-build/`, `sites/site-*/07-project/` | recorded `recorded-build` external output (built dists + project scaffolds) |
| `sites/site-*/08-domain/` | recorded `per-site-domain-purchase` external output |
| `homepage-chain/` | two-site seed plus committed design-plan, site-design packages and review findings feeding the design/variety chain |

Named `04-content` units re-record through `.claude/workflow/scripts/record-fixture-weave.ts --grant "<approved literal>" --units site-N/<slug>[,site-M/chrome]... --max-sessions <n>`: a `--grant`-gated recorder bounded to `n` sessions of any kind per invocation that drives one real `write-satellite-batch` session per named site inside a scratch consumer, lands the real finalize and copy-verdict cycle, and leaves every unnamed unit byte-identical; `sites/site-*/04-content/recording-meta.json` names the grant, model, sessions, cost and revision of the last run. The last re-record set (excerpt-allowlist-names) was `roto-rooter-jingle-turns-67` on site-1 plus `corrales`, `bosque-farms`, `torrance-county`, `how-do-i-prevent-a-smelly-kitchen-sink` and `what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base` on site-4, because the page proper-noun allowlist now reads fact excerpts and these six briefs gained entries; `07-build` was then re-rendered at each site's recorded pooled renderer and frozen time over each site's committed chrome input, and every moved renderer expectation re-recorded with `record-expectations.ts --record <v>`.

## Homepage chain

`homepage-chain/` holds the two-site seed (`homepage-chain-2026-q4`), recorded
display copy, design directions, site packages and review findings used by the
retained chain helpers. `capture-chain-evidence.ts` calls those helpers when
recording evidence. The small `homepage-chain-spine.test.ts` checks the stage
registration and committed inputs without running the build/browser chain.

- `homepage-chain/seed/` — pre-design state for site-1 and site-2 (control +
  `00-network/` + per-site trees) trimmed from one throwaway fixture-runner
  run; derivation and consumer boundaries in `seed/PROVENANCE.md`.
- `homepage-chain/design-plan/` — the committed hand-written widened
  directions file (`homepage-directions.json`, labelled hand-written by its
  `HAND-WRITTEN.md`); `chain-network-design-plan` copies it into
  `00-network/` and the real directions check gates it against the seeded
  sitemaps.
- `homepage-chain/site-packages/` — committed hand-written site-design
  packages for site-1 and site-2 plus `site-2-repair`;
  `chain-per-site-site-design` copies them into each site's
  `05-design-system/site-design`, and the variety review's accept leg copies
  `site-2-repair` over site-2's package.
- `homepage-chain/review/` — committed hand-written review legs
  (`negative/` names the planted same-look pair, `accept/` clears it): a
  `variety-findings.json` per leg plus a P1-only `site-review.json` per site;
  `chain-network-variety-review` rebinds their hashes and replays the real
  verify on each.
- `homepage-chain/recordings/` — written once by the paid capture run;
  `s1-display-copy/`. Do not hand-edit.
- `homepage-chain/audit-evidence/` — captured by `bun run
  chain-evidence:capture` (live lighthouse + blepsis, lighthouse in the
  playwright-core Chromium); `v1`/`v2` per-pass
  lighthouse/contrast/exiftool JSON plus the manifest the recorded replay
  consumes: one entry per site and package state (`site-1`, `site-2`,
  `site-2-repair`), each with its own inputs, evidence key, passes and
  `captured_at`; a capture re-records only states whose key moved. Do not
  hand-edit.

Retained chain stage descriptions (`buildSteps()` order):

| step | kind | run |
| --- | --- | --- |
| chain-per-site-display-copy | model | recorded |
| chain-network-design-plan | model | fixture |
| chain-per-site-site-design | model | fixture |
| chain-per-site-design-check | script | real |
| chain-per-site-site-render | script | real |
| chain-network-variety-review | model | fixture |

The capture command, grant bound and spend bound are listed under Command
inventory.

## Command inventory

- Fixture weave: `bun ./.claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-3/our-story --max-sessions 4`
  — `--units` accepts comma-separated `site-N/<slug>` and `site-N/chrome` units; `--max-sessions` bounds the run to that many sessions of any kind (1–24).
  The recorded grants are consumed; another paid run requires renewed operator
  approval and the command's grant literal must match that approval.
- Recorded G23 capture: `bun ./.claude/workflow/scripts/record-homepage-chain.ts --grant "G23: the two-site rerun replacing failed G22 under per-session working roots and the sampled-route contrast check (operator, 2026-10-24)"`
  — spend bounded at USD 15. Wrote `homepage-chain/recordings/` and removed
  the run root and trust entries. G23 is consumed; any rerun requires a new
  operator grant and the command's grant literal must match that approval.
