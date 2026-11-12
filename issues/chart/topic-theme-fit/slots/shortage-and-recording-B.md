# Shortage and recording: blind notes B

Picks: 1a, 2a, 3a, subject to the recording bound below.
These are recommendations to the operator, not approvals.
Read at HEAD 9844951c89, 2026-11-11.
No A notes or current merged shortage notes were read.

## Q1. Truly short on-theme stock

### Pick, reason and cost

D1. Pick 1a. Refuse the candidate pool build when its owned stock cannot fill
the agreed seeded counts. Keep the existing stock/plan unchanged on that failed
build. Report actual config site ID, kind, need and have in the displayed error.
Do not add a new semantic checker. The model has already judged ownership.

Outcome prevented: a complete-looking plan that fills a narrow site's gaps
with pages outside its judged scope, or silently omits required pages.
Valid variation accepted: different sourced records with suitable ownership
and any feasible parent-group combination can fill the same drawn counts.

Cost: a genuinely scarce theme can remain blocked. More searches cannot make
nonexistent sourced material exist. A planned network cannot widen the theme
by editing its bound config. The honest remaining actions are to find adequate
additional sourced subjects within the same intent, correct an allocation
mistake without changing that intent, or pause/abandon that configuration.
Starting another network with a different config is a separate operator action,
not a repair this leaf delivers. Do not promise this option always unblocks it.

### Existing refusals and their actual messages

F1. The refusal is already in
`.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`:

| Situation | Function/code | Structured details |
|---|---|---|
| Too few record-backed sections or children | jointSelection -> assertPoolSize, PAGE_RECORD_POOL_TOO_SMALL | site_id, page_kind, pool_size, required |
| Enough records overall, but no selected section combination covers the children | jointSelection, PAGE_RECORD_GROUP_CAPACITY | site_id, page_kind, need, have |
| Too few QA topics/questions | buildPages, QA_TOPIC_POOL_TOO_SMALL or QA_QUESTION_POOL_TOO_SMALL | niche, pool_size, required |
| QA totals exist but parent-group capacity fails | buildPages wraps jointSelection as QA_TOPIC_GROUP_CAPACITY | site_id, page_kind, need, have |

The section/child kind is whichever member is short. Group capacity names the
child kind and the maximum covered children, not just the whole child-pool size.
For the first pair this distinction can be articles versus topic_hub stock.
The generator's site_id is synthesized from niche/geography/persona, so the
network reporter must still use the outer config site's ID.

F2. Those are NOT already complete operator messages.
SitemapGenerationError's constructor sets Error.message to the code only.
`_shared/scripts/site-draws.ts::previewFailure` copies only numeric `need` and
`have`, not the pool-size aliases `required` and `pool_size`, and does not copy
`page_kind`. `arch-discover-providers/scripts/build-pools.ts::drawReport` prints:
`<config site>: <code/detail> [need N] [have N]`.
`parityGate` wraps that as `HALT: POOL_DRAWS_FAILED: ...`.

Therefore a simple short pool can currently print its site and code without
kind or counts. A group-capacity failure can print site, need and have but
still omit kind. Raw structured details contain more than the displayed report.
The leaf must carry those facts through one shared failure projection,
normalizing need/have for pool-size failures. The QA size guards also need to
attach their known page_kind to details, since they currently supply only niche
and counts. This adds context to an existing guard, not another check.
Retain the established refusal
codes. No new solver or second shortage check is needed.

F3. Earlier research gates also exist but are not owned-theme proof:
`build-pools.ts::main/expectedFiles` uses POOL_COUNT_INSUFFICIENT with a file
label, aggregate have and need for new stock. `runCheck` uses
FROZEN_POOLS_INVALID with file, size and need for frozen files. Neither proves
that the allocation of that stock fills each site's theme. Keep the shared
prospective draw as the site-level authority.

### Rejected options, remaining actions and future costs

O1. Reject 1b. A warning is transparent about fillers but still permits the
reported outcome: a narrow site owns pages the judgment could not fit.
On a planned network it can fill unchanged counts without editing config,
then replan through the approved route. It buys progress by changing the
meaning of “fits.” It invites increasingly distant fillers, replayed as normal
owned stock after the original warning is gone. A record that genuinely fits
both themes is already allowed under 1a and is not an off-theme filler.
The operator gives up a fitted-pick guarantee in exchange for filling counts.

O2. Reject 1c. It conflicts with fit fork 2a's retained seeded counts and requires
an explicit amendment of that decision. A planned network can shrink without
editing config only by adding a new effective-count policy. Preview/prep must
then remove pages and invalidate their dependents. It invites inconsistent
site sizes and silent shrinking whenever research is weak. Zero usable stock
still cannot produce a useful themed content site. The current count/group
code cannot simply “continue” without that new behavior.
The operator gives up the seeded page-count promise and takes on a shrink rule.

O3. Under 1a the operator gives up guaranteed progress on every configured theme.
That is the cost to name plainly, especially with the config-edit lock.

### Evidence

E1. Operator tier, placed/named in this brief, 2026-11-11:
shortage-and-recording.md Question/Carries and fit.md Taken B4/B5/B10.
Counts stay, model judges meaning, bound config does not change.

E2. Better-than-training, source read 2026-11-11: generate-sitemap.ts
SitemapGenerationError, assertPoolSize, jointSelection, buildPages;
site-draws.ts previewFailure; build-pools.ts drawReport/parityGate.
These establish the codes, structured details and missing displayed fields.

E3. Better-than-training, prior free probe recorded in map-B.md, 2026-11-11:
the fixture's Drain Care and Emergency Leaks stock each has one hub while the
probed info-site draw needs two. PAGE_RECORD_POOL_TOO_SMALL carries
page_kind=topic_hub, pool_size=1, required=2. A sufficient total does not fix it.
No probe was repeated for these notes.

### Pitfalls and what removes each

R1. “Search again” becomes an endless mandatory loop. State the genuine blocked
outcome and stop unchanged retries. A sourced top-up or corrected ownership
is a changed input. Repeating the same draw is not a remedy.

R2. A new thematic refusal duplicates a structural capacity guard. Reuse the
owned prospective generator and improve its report, keeping scripts off meaning.

R3. A total stock count hides sparse groups. Report existing group capacity
need/have and let the model choose another valid ownership or source more stock.

### Missing question

Q4. If the operator wants the same initialized network with a broader theme,
is the config-edit lock being reopened? None of these three options supplies
that route. Do not imply “the operator can widen it” under 1a's existing lock.

## Q2. Ownership required before a not-live plan

### Pick, reason and cost

D2. Pick 2a. Every new or prospective not-live plan must consume a valid bound
ownership file. A missing file is not “feature off.” Live maintenance/update
runs retain the old route and are not required to manufacture historical
ownership. Use `lib/deployed-set.ts::networkLiveStatus`, already used by the
merged planner route, including pending deploy evidence.

Cost: an in-flight network with completed old research must run the new
judgment before it can plan again. With sufficient stock that is one judgment,
not another provider search or a mandatory repeat of broad discovery.

### Exact proposed refusal vocabulary

D3. Follow the existing artifact-loader boundary rather than invent a code per
bad field. Proposed codes and their firing points:

| Code | Where it fires | Prevented outcome | Valid variation accepted |
|---|---|---|---|
| TOPIC_OWNERSHIP_MISSING | Ownership loader in previewSiteDraws for a not-live plan; also build-pools when the required judgments input is absent | A theme-blind plan or a stock freeze with no assignment | A complete supplied judgment for the current stock, even on an old initialized network |
| TOPIC_OWNERSHIP_UNREADABLE | The same shared artifact loader on file-read/JSON failure | Corrupt/unreadable data treated as absence or an empty valid assignment | Valid JSON with arbitrary harmless whitespace/key order |
| TOPIC_OWNERSHIP_INVALID | Shared schema/reference validation at pool freeze, pool check and planner load | Unknown IDs, missing/extra/duplicate site rows, duplicate ownership, invalid shape | Every config site once, empty lists for non-applicable kinds, unowned surplus records, permuted member lists |
| TOPIC_OWNERSHIP_STALE | Frozen-artifact binding check before pool acceptance or prospective planning | Ownership reused for a different config or different frozen stock | Matching config/stock hashes despite an unrelated content-file change |

The shared library/parser is the one proposed by fit Taken B3-B5. At pool build
it validates raw judgments against the candidate combined stock before writes.
At plan time it validates the frozen artifact before the owned draw or any
network-plan commit. This table is a proposed stable vocabulary for the leaf,
not a claim that these codes already exist.

Raw judgments use identifiers and are frozen against the current candidate;
the model need not author hashes. A raw reference absent from that candidate
is INVALID. “Made for other stock” is STALE when the frozen artifact's binding
mismatches. If IDs still exist but their semantic suitability is wrong, that
is model judgment, not a fifth deterministic refusal.

The loader's existing MISSING/UNREADABLE/INVALID pattern is in
`.claude/skills/_shared/libraries/artifact-contract.ts`, indexed by
`.claude/skills/AREA.md` Key files, held from the opening map.
Do not add a second loader in network-plan.ts. The same failure should remain
visible through the research parity gate and planner.

D4. A missing/stale record during the research --check preflight is a resume
request, not a dead-end operator repair. Fit Taken B8 already gives the new
subroutine the job. It can use the existing exit-4 evidence-resume pattern,
name the file/axis, and route to judgment/top-up. The actual pool build and
not-live plan still refuse invalid/missing inputs rather than passing them.
Existing acceptable frozen pools must not be called EMPTY.

### Existing in-flight states

F4. Research done, no plan yet:
init's config/seed remains. The next planner attempt reports missing ownership
and the specific research step to run, before writing plan artifacts. Existing
observations are reusable input. Judge them, top up only if needed, freeze the
record with candidate stock, regenerate prospective fit/facts as necessary,
then plan normally. Do not rerun init or ask for a new config field.

F5. Plan recorded, never deployed:
the saved plan stays on disk until the operator runs the replan. A prospective
research run can add ownership and missing topical stock without changing
config, domains or seed. New prospective pages can stale fit/facts, so rebind
those through --pages plan, preview, then enter network-plan through the
predeploy route. Existing live/cycle exclusions do not decide adoption.
Owners: topic stock-refresh leaf for research; predeploy-replan-route for
preview/fresh plan; replan-walk for supported entry and downstream redo.

F6. Completed deploy or unresolved pending deploy anywhere in the network:
no adoption through this path. A never-deployed sibling of a live site still
belongs to a live network. Keep today's live update/maintenance behavior.
A live network without update history remains refused by PLAN_NETWORK_LIVE
under the already merged route, independently of the new ownership requirement.

### Rejected option and future cost

O4. Reject 2b. A warning lets old not-live networks continue theme-blind forever,
and a missing file becomes a permanent opt-out from the fix. The reporter's
next plan can silently keep its old wrong topic allocation. If the operator
meant warnings for missing files only, broken supplied ownership must still
be refused; do not extend 2b into silently ignoring malformed judgments.
The operator gives up consistent fitted plans in exchange for skipping adoption.

O5. Under 2a the operator gives up planning old research without first making
the new judgment. Existing stock may be reused, and live networks are exempt.

### Evidence

E4. Operator tier, 2026-11-11: fit.md Taken B5/B7/B10-B12 and this fork's Q2.
B7 explicitly leaves the new blocking policy to the operator. These notes do
not turn it into an agent-approved rule.

E5. Better-than-training, read 2026-11-11: network-plan.ts runPlan,
site-draws.ts previewSiteDraws/drawSeedHash, deployed-set.ts networkLiveStatus.
They establish the shared live boundary, original seed and prospective route.

E6. Better-than-training, read earlier this session: build-pools.ts main,
runRecordedBuild and runRecordedCheck. Recorded research is citations-only
today, so a missing ownership message alone cannot add the adoption route.
The planned-network leaf must change that not-live prospective arm.

### Pitfalls and what removes each

R4. New refusal with no usable remedy. Land the initial research producer with
activation, and land recorded-stock refresh before claiming the reporter is
supported. The message names the step, not an unsupported hand edit.

R5. Adding ownership reseeds the network. Keep ownership outside config;
network-plan.ts::poolHashes can bind it as a plan input without changing the seed.

R6. Code refuses because a judgment array is reordered or unused stock exists.
Validate IDs/ownership and hashes of the stock, not a prose format or a required
owner for every surplus record. Retain pool order for selection.

### Missing question

Q5. Is a missing ownership refusal enough for the operator to find the new
step in the walk? The leaf must name a supported research invocation for old
networks, since replan-walk adds network-plan entry, not a new research entry.
That can be the research skill's existing direct invocation, without adding
a new blueprint phase or recovery flag.

## Q3. One bounded real recording

### Pick, reason and bound

D5. Pick 3a with a narrow, explicit proposal: one recording attempt, one direct
model session, no automatic relaunch, at most USD 3, and the existing launcher's
30-minute timeout. It consumes USD 3 of the session's remaining USD 15 envelope,
not another USD 15 allowance. The door must confirm the remaining envelope
before the eventual invocation. Nothing paid is authorized by this file.

No existing recorder inspected fits an isolated new research subroutine.
Smallest proposed command, AFTER its script exists and the operator approves:

```sh
bun ./.claude/workflow/scripts/record-topic-ownership.ts \
  --grant "topic-theme-fit: one fixture ownership recording, at most USD 3, no retry" \
  --max-budget-usd 3
```

This is a proposed interface, not an executable command at current HEAD.
One attempted session is hard-coded, not a configurable multi-session runner.
Use arch-discover-providers' declared model/effort rather than a cheaper
substitute: currently claude-opus-5-5, medium, from its SKILL.md frontmatter.
I have no like-for-like measured dollar estimate for this new judgment.
USD 3 is a proposed ceiling, not a prediction that the run will finish inside it.
If the ceiling stops it, retain failure/cost evidence and do not auto-retry.

D6. Put the small recorder in the judgment/activation leaf, which owns the new
instruction and its real evidence. It needs no separate general recording
framework. Reuse satellite-replay-consumer.ts createReplayConsumer for an
isolated committed revision and session-trace.ts launchSkillSession for capture.
That launcher explicitly supports prompt-only sessions with no Skill dispatch.
A direct root session can read and execute the actual new subroutine and write
only the judgments in scratch, with no separate orchestration/repair sessions.
The recorder then runs the real build/freeze and prospective checks outside
the model session before copying the new result back.

The actual prompt must name the new subroutine, config and existing observations,
without an answer key. It must not instruct the model to preserve a desired
page allocation merely to keep golden files unchanged. For the existing broad
fixture, suitable whole-kind ownership can preserve picks, but the judgment
must reach that conclusion itself.

D7. The installed `claude --help` was checked locally, without a model call.
It documents `--max-budget-usd` for print mode. session-trace.ts SkillLaunch /
buildArgv currently do NOT expose that flag. Add one optional numeric dollar
limit to the existing launch argument projection for this caller, and test
that its argv carries the bound. Other callers stay as they are. Do not rely
on a session count or the 30-minute timeout as a dollar ceiling.
A prompt-only session also avoids uncertainty about a parent budget covering
separately launched skill children. Check and record the actual result cost.

### What existing recorders can and cannot do

F7. `.claude/workspaces/seo/satellite-network/test/fixture-network/tools/record-model-artifacts.ts`
is not a research recorder. Its pageBody/pageMarkdown/pageHtml functions build
synthetic prose and HTML; top-level code rewrites content/build/project files.
There is no real model launch. Do not use it for this proof.

F8. record-fixture-weave.ts is a real recorder for named content units, with
create/verify sessions and a session-count bound. record-homepage-chain.ts
records the multi-stage design/review chain under its own grant. Neither runs
one arch-discover-providers subroutine.

F9. run-satellite-live-replay.ts buildResearchHandoff / research prefix can run
the entire declared research finalize route. Its recordTrialSnapshot writes
a broad prefix snapshot. That is not a narrow new-subroutine recorder and
would include provider/pool/facts/fit work beyond this call's scope.
satellite-replay-consumer.ts researchFinalizeObjective explicitly replays
recorded observations because live search cannot rank the fictional client.
The shared phase-capture.ts captureStage also invokes a whole Skill handoff,
not an arbitrary research subroutine.

### What the existing fixture evidence is actually bound to

F10. The runtime replay checks inspected do not bind these families uniformly:

| Existing input/output | Binding and validator read | Effect of new judgment recording |
|---|---|---|
| 00-network/provider-observations.json and pool-observations.json | run-fixture-network.ts execProviderBuild/execPoolBuild feeds raw recorded data into real builders and schema/source checks. Their step reads list observations/config. No prompt-byte, subroutine-byte or session-metadata freshness comparison appears in these functions | Reuse unchanged. Add the new judgments as another input, not a rewritten old research recording |
| 00-network/captures and topic-facts-judgments.json | execTopicFacts runs actual freeze/check. topic-facts.ts binds config, selected pages, citations and capture digests and verifies excerpt/source validity | Reuse if prospective page/citation/capture inputs stay valid. If chosen pages move, current facts checks expose it |
| Dilutor eligibility in fixture runs | execDilutorFit synthesizes all-citations eligibility in the free fixture; execDilutorFitAssert checks config/pages/citations binding and emitted membership | This is script-test data, not another paid research judgment. Recompute through its existing producer if pages move |
| sites/*/04-content | execWeaveCopy copies recorded files, rebuilds session bodies, validates frontmatter. body-binding.ts checkPage/assertBodyBindings bind final body hashes to generation/evidence/manifest. Recording metadata stores revision, model, grant, sessions, actual cost, not current research prompt hashes | Leave untouched if selected pages and writer inputs remain the same. Changed briefs/content require the real named-unit recorder, beyond this one-call scope |
| sites/*/07-build and 07-project | execBuild copies them and checks sitemap.xml/robots.txt site URL; other build consumers track currentBuildInputHashes over actual site artifacts | New ownership under 00-network does not alone prove these rendered inputs changed. Rebuild only if actual consumed inputs move; do not edit old output as a substitute for a real producer |
| sites/*/08-domain | execDomainPurchase schema-checks purchase artifacts and writes the recorded domain into the fixture ledger | Ownership is unrelated; no domain recapture |
| homepage-chain/seed | seedChain copies an independent two-site pre-design tree | Main fixture judgment does not rewrite this network or its config/seed |
| homepage-chain/design-plan, site-packages, review | execChainDesignPlan and execChainSiteDesign copy hand-written fixtures, real directions/design/review validators check them. README labels these as hand-written, not new paid model recordings | No change merely from recording main-network ownership |
| homepage-chain/recordings/s1-display-copy | execChainDisplayCopy copies home-display sidecars and runs check-home-display. meta.json records source revision, session IDs, grant and cost, not a current research-prompt hash | Separate chain seed/input; no change if left untouched |
| homepage-chain/audit-evidence | assertChainEvidence recomputes chainEvidenceInputs/evidenceKeyForSite; manifest binds render/site inputs, selected ledger fields, config, frozen time and renderer/Lighthouse/Chromium versions | No main-network ownership hash in that key. Unchanged chain inputs keep it valid. Changing chain content/briefs/schema etc would stale the relevant state |

Paths for functions without an explicit prefix in that table:
`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`;
body-binding.ts under that workspace's lib/;
chainEvidenceInputs/evidenceKeyForSite in test/chain-evidence.ts;
currentBuildInputHashes in `.claude/skills/_shared/libraries/build-record.ts`.
The latter's input families are also enumerated by the inspected chain manifest.

F11. The content-recording metadata contains literal launch argv/prompts and
source revision as provenance. That is not a replay comparison against current
research prompt bytes. I found no current research prompt/subroutine fingerprint
beside the two raw observation recordings in fixture-network/00-network, and
execPoolBuild does not load one. This resolves my earlier unchecked point as
far as these actual replay consumers go: a new separate ownership recording
does not automatically invalidate all old research/content/chain evidence.

This is not a claim that unchanged runtime hashes authorize altering a model
recording by hand. Keep old recorded outputs intact. Freeze the new judgment
from its one real run, and check actual downstream inputs before saying the
one-call scope is sufficient. I did not audit every repository-wide historical
provenance policy beyond these named consumers and metadata.

D8. The new record should carry its own rendered prompt, new subroutine and
config/stock input hashes, model/effort, source revision, transcript/session ID,
judgments hash and actual cost. Reuse the real ownership freeze/check, not a
semantic word matcher. Capture metadata documents exactly what the paid proof
ran. It does not demand that the model produce a fixed phrasing or array order.
The free fixture replay must actually consume this recorded judgment.

### What the paid run proves, and what it does not

F12. It proves that the production judgment instruction can be followed by the
pinned model over the fixture's real config and stock, produces usable owned
sets, and passes the actual freeze/shared prospective draw. A human/thinking
reviewer assesses suitability, with transcript and source records available.
The script proves valid ownership/references/counts/groups, not meaning.

It does not prove every narrow medical theme is covered, future research can
always find enough sourced stock, or live updates are retrofitted. The main
fixture has only one info, one QA and one comparison site. It is weaker semantic
evidence for #583 than a network with competing narrow sibling themes.
The free three-theme/overlap/broken-ownership tests remain necessary but use
hand-authored judgment data. Do not call that data a real semantic recording.

The single existing-fixture recording also does not cover themed top-up WebSearch:
its existing stock may suffice, and that branch may never execute. Do not spend
extra searches, another model repair session or downstream re-recordings under
this one-run approval if it fails or changes inputs. Report the result instead.

### Cost evidence

F13. Concrete historical costs on disk, not a research price estimate:

- C1. sites/site-1/04-content/recording-meta.json: USD 0.569553, two Sonnet 5.5
  high sessions for chrome/create plus verify judgment, recorded 2026-11-11.
- C2. sites/site-2/04-content/recording-meta.json: USD 0.7167012, two Sonnet 5.5
  high sessions for a named top-N unit plus verify judgment, same date.
- C3. homepage-chain/recordings/s1-display-copy/meta.json: USD 0.4930963,
  two session IDs, 2026-10-24. The whole chain's spend.json records USD 6.256697.

These differ in task/model/context from one Opus medium ownership pass.
There is no measured like-for-like dollar figure found for the proposed run.
Do not add site-3 and site-4 metadata costs together: both report the same
24-session USD 13.7905741 shared weave run, not two independent bills.
The session's USD 15 cap is operator-tier context from this brief, not a
measurement of how much a research call costs.

### Rejected option, pitfalls and missing question

O6. Reject 3b as the preferred delivery: hand-written ownership proves script
consumption but leaves the changed model instruction untested. It remains an
honest operator choice if no paid call is approved. The operator gives up real
model-side evidence and receives only the deterministic implementation proof.

O7. Under 3a the operator gives up at most the approved USD 3 and accepts that
one bounded attempt can fail without a replacement recording.

R7. Calling a multi-stage recorder “one recording” hides extra sessions/cost.
Use the direct single-subroutine wrapper and launch limit, with CLI budget.

R8. Fixture judgment is edited to preserve current pages. Keep the actual model
output. If it moves effective writer inputs, stop the one-call delivery claim
and name the additional work. Do not silently patch old recordings.

R9. New research invalidates everything by assumption. Compare the actual named
input bindings above. Neither full-cascade pessimism nor blanket “unchanged
prompts mean valid” is justified.

Q6. Is a broad existing-fixture smoke recording enough for this approval, or
must the one paid case contain competing narrow themes? If the latter, choose
that case explicitly before the command is approved. Do not imply the current
four-site fixture already demonstrates the reporter's three-theme problem.

## Limits

Only this notes file was written. No git write, lifecycle mutation, model call,
network call, delegation or whole verification run. Local `claude --help` was
used solely to read supported flags. No paid invocation, test or temp probe
was run. No temporary files were created.
