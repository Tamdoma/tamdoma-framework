# Paid proof: which real-model runs the leaves make

## Question

Asked at the handoff review, 2026-11-11, with the go-ahead question. Shown twice, the second time in simpler words on the operator's "elid".

Q1. Do the leaves run a paid test with the real model, and where?

- 1a A small prerequisite leaf first gives the recorder a per-invocation session limit. Then `finding-remedy-records` and `satellite-writer-contract` each run one bounded recorder invocation. Estimate: about USD 2.30 typical, about USD 4 at the ceiling. The chart's limit was USD 3, so 1a needs the operator's yes to about USD 4.
- 1b The same prerequisite, then one combined bounded run after every leaf has merged. At most about USD 2.90.
- 1c No paid run. The first real network is the test.

Q2. Are the contracts written?

- 2a Yes. A drafts them, B reviews each as an implementer, A corrects and writes them.
- 2b No, something changes first.

### Carries

- Scope Taken (forks/scope.md): paid proof at most USD 3 of N1 for this chart, each call named to the operator before it runs.
- Transport Taken (forks/transport.md): the changed repair input is proven by one real repair dispatch on fixture content.
- Check reduction Taken (forks/check-reduction.md), 5a: `unknown_proper_noun` moves only after a paid proof, and stays when the move needs a new permanent review loop.
- Intended rule Taken (forks/intended-rule.md): the changed text of 1a and 3a is covered by the owning leaf's dispatch proof.
- Needs N1 (forks/signposts.md): USD 15 for the session, each paid call named to the operator before it runs.
- Standing design: a live-run done-criterion uses only existing machinery. Machinery a proof lacks is a prerequisite leaf proven by one known-good case and one deliberate break.

## Findings

Exchange: slots/fog-A.md, slots/fog-B.md, slots/fog-merged.md, slots/fog-rebuttal-B.md, slots/paid-proof-final-check-brief-B.md, slots/paid-proof-final-check-B.md. No standing disagreement.

Research, all tier better-than-training (inspected code, 2026-11-11 at `d41fd0ce3f`):

- The small existing recorder is `.claude/workflow/scripts/record-fixture-weave.ts --grant "<literal>" --units site-N/<slug>[,site-M/chrome]`. A named page unit gets one create session. A named `chrome` unit gets no create session: the script blanks the first sorted nav label, real verify reports `chrome_copy_invalid`, and one chrome repair session runs (A's fact agent, B Q2).
- The recorder has `MAX_BATCH_SESSIONS = 22` and `MAX_COPY_JUDGMENT_SESSIONS = 2`. Create and every repair draw on the same pool, and the verify loop can start repair waves repeatedly. One invocation can therefore run 24 sessions. No argument lowers that (B Q4). What it changed: the 3 and 4 session bounds A first proposed were hopes, not limits, so a prerequisite leaf must add the limit before any paid run.
- No plant for a page defect exists in the recorder. `run-satellite-live-replay.ts` can plant a page fault and run a real page repair, but only inside a full replay with fresh upstream and downstream sessions (B Q1). What it changed: no option tests a real page repair by a model. This was stated to the operator, with the stronger test (a page plant in the recorder) named in the challenge check and not picked.
- Best single unit for the writer leaf: `site-2/water-heater-installers`, a `topn_list` with window `{start: 1, length: 5}` and the planned body client link. No fixture unit guarantees a third-party-host credit or a heading figure in a fresh output (B Q3). What it changed: those two branches get free gate cases and are called freshly shown only when the captured body exercises them.
- Recorded cost: the whole weave was USD 13.79 for 24 sessions in 3,517 s, about USD 0.57 a session. A writer session of four pages was USD 0.5177 and a review session USD 0.6769 (scope Findings). Seven sessions at the weave average is about USD 4.
- A recorder run writes content and metadata, not `07-build`. The leaf re-renders affected sites at the recorded pooled renderer and frozen time and reruns the fixture consumers (B Q5).

What changed against earlier Taken sections, shown to the operator in the review as C1 to C4:

- C1. `unknown_proper_noun` stays a script refusal. `content-review` runs before `content-verify`, and `content-verify` repairs with `write-satellite-batch`, so a repaired page gets no truth review. Moving the refusal needs a review after every repair, which is the "new permanent review loop" case of check reduction 5a.
- C2. The writer's guidance, the three retirements and the script-owned slug are one leaf. They change the same sentences.
- C3. The ranking rule of #584 has three holders, not two.
- C4. Intended rule 1a and 3a change writer text and no script acceptance. A free test on the real context builder proves the text arrives, so their paid runs were dropped.

## Taken

Operator, 2026-11-11 (door pane t3k), verbatim, after the review was shown twice: "1a | 2a |"

- Q1: 1a. A prerequisite leaf gives the recorder a per-invocation session limit. `finding-remedy-records` and `satellite-writer-contract` each run one bounded recorder invocation after it. About USD 2.30 typical and about USD 4 at the ceiling, which replaces the chart's USD 3 and stays inside N1. Foreclosed: one combined run after every merge, no paid run.
- Q2: 2a. The contracts are drafted, reviewed by B and written.

Binding avoidance mechanisms of the chosen options, carried into each affected leaf:

- No paid run starts before the session limit exists on the leaf's base. Both paid leaves list the prerequisite in `blocked-by`.
- One recorder invocation per paid leaf. `finding-remedy-records`: units `site-1/chrome`, at most 3 sessions (one chrome repair, up to two copy judgments). `satellite-writer-contract`: units `site-2/water-heater-installers`, at most 4 sessions (one create, up to two copy judgments, one repair). The grant holds no retry. An invocation that fails or stops at its limit returns to the operator.
- The prerequisite adds the session limit and nothing else. It adds no page-defect plant.
- No real page repair by a model is tested. Both paid leaves say so. Page remedies, the third-party-host credit and the heading credit are proven by free cases. A credit branch is called freshly shown only when the captured body and bindings exercise it. No fixture fact is added to force one.
- The label word rule (intended rule 1a) and the hub text (3a) are proven free on the real context builder.
- After its run a paid leaf re-renders the affected sites' `07-build` at the recorded pooled renderer and frozen time, re-records only the renderer expectations its inputs moved, and reruns the fixture consumers at its final commit.

## Observations

Charting proofs for the handoff, run by A on 2026-11-11. Filled in below as each ran.
All at repo `d41fd0ce3f`, bun 1.4.4, local user, this host, no model call, no network call. Scratch logs were kept only in the session scratchpad and are deleted at handoff.

- O1. Guards the leaves rest on, each run once from the repo root, each exit 0:
  - `bun run test:provider-discovery`: 142 pass, 7 files.
  - `bun run test:satellite-anatomy`: 18 pass, 4 files.
  - `bun run test:satellite-content`: 785 pass, 37 files.
  - `bun run test:homepage-design`: 217 pass, 14 files.
  - `bun run test:render-satellite`: 272 pass, 35 files.
  - `bun run test:recording-replay`: 16 pass, 3 files.
  - `bun run test:renderer-expectations`: PASS lines only.
  - `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`: 16 pass, 320 expects. The paths need the `./` prefix.
  Limits: this host. Shows the guards are green before the leaves start, nothing about the leaves' code.
- O2. `bun run test:satellite-fixture-network` exits 1 in the operator's main checkout: `STEP_FAIL per-site-deploy-preflight: INVALID_CONFIG: SITEMAP_FINALIZER_STALE`. Cause, inspected: the working tree holds 1,732 files with CRLF line endings while the index holds LF (`.gitattributes` says `* text=auto eol=lf`). One of them is `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs`, which `checkSitemapFinalizer` compares byte for byte. On a clean export (`git archive HEAD` into the scratchpad, `node_modules` linked) the same command exits 0. This is not a red on main. It is a state of this one checkout. Not fixed, not filed, told to the operator. Limits: the export was run once.
- O3. The recorder at `d41fd0ce3f`, inspected, not run: `parseArgs` reads `--grant` and `--units` only. `GRANT` is `fixture-weave re-record under the 2026-11-05 operator grant`. `guardBatch` fails `session guard: batch session N exceeds budget 22` and `judgmentSession` fails `session guard: copy judgment session N exceeds bound 2`. A guard failure exits 1 before any write to the fixture tree. No per-invocation limit argument exists, which is the prerequisite leaf's product. The recorder's tests replace every launch (`UNEXPECTED_PAID_LAUNCH` on a real one). Limits: a code read plus the green recorder tests of O1.
- O4. The credential the paid runs use, observed without reading it: `claude --version` prints `2.1.322 (Claude Code)` on this host. The recorder launches `claude -p` with the operator's local login and removes API key variables first (`applyConsumerEnv`). The last real recorder runs are in `sites/site-1..4/04-content/recording-meta.json` (2026-11-06, USD 13.79, 24 sessions) and one unit on 2026-11-05 (USD 0.67, 146 s, recorded in `issues/closed/site-identity/working-title-name/readiness.yaml`). Limits: no paid call was made today. The login's validity today is shown only by the door's own session running on it.
- O5. #584's shape, B's reproduction on 2026-11-10 (slots/map-B.md X1): a clone of `homepage-chain/seed/00-network/providers.json` with one non-client provider made unrated (no rating, zero reviews, no evidence entry, placed after the ranked ones) is accepted by `validateProviders` and refused by `loadProvidersDossier` with `PROVIDERS_SCHEMA_INVALID: geography Tucson missing evidence entry`. An unrated client still halts `CLIENT_NOT_RANKABLE`. Limits: a hand-made clone, not fresh producer output. The fixture network has no unrated provider.
- O6. The unit for the writer leaf's paid run, inspected: `site-2/water-heater-installers` is a `topn_list`, window `{start: 1, length: 5}`, client link in the body at rank 1, a methodology sentence in the recorded body, no plain-text web address. Limits: the recorded body is the old writer's output and says nothing about the new one.
- O7. `markdownBodyToHtml` renders with `{ html: false, linkify: false }` (`.claude/shared/satellite-markdown/body-h1.ts`). No existing case proves that a plain address in a body renders with no anchor. The writer leaf adds that one case. Limits: a code read.
- O8. The path after the content loader with an unrated tail, B's free probe on 2026-11-11 (slots/fog-B.md F3): real `buildProviders` output with 12 providers and 11 evidence entries, a hand-written window over ranks 10 to 12 with "unavailable" prose, passed `checkRankedList`, `assertClaimBindings` and `rankedDataRows` and rendered with its true start number. Invented tail evidence and a swapped order failed. Temporary folders deleted by B. Limits: it bypassed the broken loader and prep.
- O9. The third holder and the saved-dossier difference, B's free probe on 2026-11-11 (slots/fog-rebuttal-B.md point 2): four tests on a temporary copy that exposed `generate-sitemap.ts` `loadProviderOrder` unchanged. A fresh profile with no rating and counted reviews is rejected by the producer. A saved dossier with no rating, counted reviews and no `maps_read` passes `validateProviders` and is refused by `loadProviderOrder` with `null google_rating under google_rating criterion`. Real zero-review producer output passes both. Both temporary folders deleted by B. Limits: a synthetic saved dossier.
- O10. The two brief constructions and the finding table, inspected: `verify-network.ts` `repairBrief` copies the saved prep brief or builds a page brief or a dilutor-choice brief by hand with `dilutors: []`, then applies shared overrides. `main` validates page-unit briefs (`REPAIR_BRIEF_SCHEMA_INVALID`) and writes each brief at one point. `ITEM_KIND` is `Record<string, string>` with 53 keys (paragraphs 10, links 36, review 3, chrome 2, display 2). `claim_bindings_missing` and `generation_missing` appear in no `.md` file. Limits: a code read. Which codes are decoded from error strings was not listed one by one.
- O11. Reviewer wording for the retired rules: `grep -rn -i` for methodology, raw url, raw_url, rank item and rank_item over `.claude/skills/write-review-copy` and `.claude/skills/test-audit-satellite-network` (`.md` and `.ts` outside test folders) found no match. Limits: two skills, these words only.
- O12. What a recorder run writes and keeps, inspected: the write-back loop runs over the named units' sites only (`weave-manifest.json`, `recording-meta.json`, the named units' files, refusal files when they changed). `recording-meta.json` records the command, grant, revisions, session ids, cost, planted chrome defects and baseline findings. The scratch consumer is removed on success and on failure, so the brief and the context a session was given are not kept. What it changed: the two paid leaves record different sites and cannot collide, and the remedy leaf shows the dispatched brief on the same planted input at the same commit, not from the paid run's own files.
- O13. Leaf writing exchange, 2026-11-11: A drafted the seven contracts, B reviewed each as an implementer (slots/leaf-review-brief-B.md, slots/leaf-review-B.md, read-only, three free probes, temporary folders deleted). B returned twelve corrections (F1 to F12), all applied and tagged (A,B) in the designs. No standing disagreement. B's answers that bear on the paid runs: the normal successful paths fit the limits (chrome only: one repair plus one or two judgments, 2 or 3 sessions; one page: one create and one judgment, 2 sessions, or 4 with one repair and a second judgment), the grants are no wider than what the operator was shown, and the re-render goes through the checked-in `run-sites.ts --frozen-time` route, since a bare `runFrozenBundle` call does not refresh `build-record.json`. Two changes against the review the operator saw, both inside the chart's Destination: `finding-remedy-records` also moves the repair procedure that three repair documents repeat into one file included once, and `provider-ranking-contract` names the producer's rule (ties included) as the one definition, so a saved dossier whose tie order the producer itself refuses is refused by the sitemap generator too.
