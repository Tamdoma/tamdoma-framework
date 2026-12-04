# fixture-network

Checked-in fixture tree for the satellite-network leaf (4 sites, plumbing niche,
Tucson AZ + Albuquerque NM). Producers: network init, provider build, pool build,
network plan (persona, sitemap, schema, link plan, dilutors, slot plan), a
topic-facts stage, design
tokens, image bootstrap, audits, rendered review, status report, gate approval,
and deploy preflight run as real script steps; research/content/dist and domain
purchase are checked in as recorded model/external outputs.

D17 swap rule: to swap a later leaf's step in, change the step's `run` to its real
implementation, set `kind` to what the step now is, delete the step's recorded files, and keep
every downstream consumer check unchanged.

Step table (`buildSteps()` order; report prints kind/run per step):

| step | kind | run |
| --- | --- | --- |
| validate-inputs | script | real (gates the committed chain design-plan directions and seed design specs through their real validators, run in an isolated scratch copy) |
| network-init | script | real |
| network-provider-discovery | script | real |
| network-pool-build | script | real |
| network-plan | script | real (also writes `00-network/topic-facts.json` from the committed captures + judgments) |
| per-site-persona | script | real |
| per-site-ia | script | real |
| per-site-design-system | script | real |
| per-site-image-bootstrap | script | real |
| per-site-content-weave | model | recorded |
| recorded-build | external | recorded |
| per-site-audit | script | real |
| network-comparison-audit | script | real |
| network-rendered-review | script | real |
| chain-per-site-display-copy | model | recorded |
| chain-network-design-plan | model | fixture |
| chain-per-site-site-design | model | fixture |
| chain-per-site-design-check | script | real |
| chain-per-site-site-render | script | real |
| chain-network-variety-review | model | fixture |
| network-preapproval-status | script | real |
| network-human-gate | script | real |
| per-site-domain-purchase | external | recorded |
| per-site-deploy-preflight | script | real |
| network-status-and-drip | script | real |

Recorded research observations (provider plus pool, the pool file is a live
research recording) are replayed as inputs to the real provider and pool build
steps; `network-pool-build` freezes `00-network/pools/` plus `citations.json`,
then `network-init` + `network-plan` draw every site's persona, sitemap, schema,
link plan, dilutors and slot plan from them. Inside `network-plan`, the facts
stage freezes `00-network/topic-facts.json` through the real
`topic-facts.ts --freeze` over the committed `00-network/captures/` records and
`00-network/topic-facts-judgments.json`, then asserts the real `--check`
verdict.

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

`homepage-chain/` is the two-site case (`homepage-chain-2026-q4`) for the
homepage design chain: six `chain-*` spine steps run over a second seeded
network inside the same run root. The recorded step replays one paid
recording, `chain-network-design-plan` and `chain-per-site-site-design` copy
the committed `design-plan/` directions and `site-packages/` in place of the
model's outputs, `chain-per-site-design-check` runs the
real `check-site-design.ts` over each copied package plus one
`--network` sentence-repeat pass across them, and
`chain-network-variety-review` replays the committed `review/` findings and
site reviews through the real verify.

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

Chain steps (`buildSteps()` order, after `network-rendered-review`; a
missing recording or fixture fails the step, it never skips):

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

- Fixture spine: `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- Fixture weave: `bun ./.claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-3/our-story --max-sessions 4`
  — `--units` accepts comma-separated `site-N/<slug>` and `site-N/chrome` units; `--max-sessions` bounds the run to that many sessions of any kind (1–24).
  The recorded grants are consumed; another paid run requires renewed operator
  approval and the command's grant literal must match that approval.
- Recorded G23 capture: `bun ./.claude/workflow/scripts/record-homepage-chain.ts --grant "G23: the two-site rerun replacing failed G22 under per-session working roots and the sampled-route contrast check (operator, 2026-10-24)"`
  — spend bounded at USD 15. Wrote `homepage-chain/recordings/` and removed
  the run root and trust entries. G23 is consumed; any rerun requires a new
  operator grant and the command's grant literal must match that approval.
