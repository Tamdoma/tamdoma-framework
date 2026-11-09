# Design: providers-maps-read

## Binding decisions, verbatim

From issues/chart/fork-tool-boundary/forks/maps-route.md, Taken (A's pick under full autopilot, 2026-11-08, not operator words, with the operator's Q2 answer "o1 | q3 yes" as correction C1-C4):

Q1 (path and failure rule): the providers worker reads Maps through the existing `connectors/browser-automation` (blepsis) inside `discovery/search-providers`, using blepsis's default dedicated profile. WebSearch stays the discovery tool for providers, websites and facts. For every provider whose Google fields enter the dossier, client included, the worker opens the Maps profile (a WebSearch-surfaced profile is still opened; without one, a scoped `/maps/search/?api=1&query=<name, city>` search) and reads only the selected business's values. Each review-city provider observation records one Maps read: `url` read, `observed_at`, and an outcome of exactly two kinds:

- `profile`: the selected business is confirmed by name and city; the observation carries a non-null profile URL in the build-accepted form, a non-null review count (0 only when Maps displays that the business has no reviews) and a non-null rating unless the count is 0; each Google field's `source_url` is the profile URL read.
- `no_listing`: a completed scoped search showed no listing for the provider and city; all three Google fields are `null`.

Everything else halts the step with `PROVIDER_MAPS_READ_FAILED` naming provider, city, URL, operation, page state or blepsis error and the next repair, and writes no observations: connector or launch failure, consent page, a limited view that hides a required value (C2), captcha or unusual-traffic page, timeout, unrecognized layout, a required value not visible, and multiple plausible listings or uncertain ownership. `build-providers.ts` refuses (named halt) a review-city provider without a Maps read record, and any observation whose fields contradict its outcome. The step-2 preflight also checks provider observations, so a network whose provider observations lack Maps read records resumes at `search-providers` and rebuilds `providers.json` without rebuilding valid pools. The halt's repair text for consent or hidden values names the operator's cookie choice in blepsis's dedicated profile and the headed requirement (C3).

Reason: the rule (orchestrator.md Browser Access Tier 1) already names the connector, but the step lacked a named producer for a required output. The worker drives the connector, so no Maps scraper is added. The outcome-consistent record turns "read failed" and "no listing" into different recorded states the build can check (signposts 5a, 6a). Networks gathered before this change recover through the existing network-research rerun, because their observations lack the record (signposts 4a). No new spend or credential (3a).

Rejected: a deterministic Maps scraper script; WebSearch-only with nulls (silent wrong ranking and lost links); Places API, BrightLocal or DataForSEO as default (billing and per-consumer credentials, 3a); personal Chrome, logged-in account, UA spoofing, captcha solving or alternate fetch (Tier 4, masks failure); an `unconfirmed` outcome that freezes nulls; a read record without values.

Standing consultant dissent: none. Scope limit recorded (B R4): a dossier the operator rejected after it carries Maps read records is not invalidated by this change.

Binding avoidance mechanisms:
- A failed or partial read never becomes `null` or 0. It halts with `PROVIDER_MAPS_READ_FAILED` and the repair.
- Ambiguous identity halts. Only a completed scoped search with no listing records `no_listing`.
- Agents never make cookie or consent choices for the operator. H1 (the operator's own cookie choice in the dedicated profile) was done 2026-11-08.
- Preflight correction (B's final-check F1): the step-2 preflight's successful early return requires current provider output, not only read records. It completes only when `providers.json` matches a build from the current provider observations under this contract. Otherwise it resumes at `search-providers` (observations missing or lacking records) or at `finalize/build-providers-file` (observations complete, providers missing or stale), propagating any build halt such as `CLIENT_NOT_RANKABLE`.
- C1: the Maps step reads through `blepsis launch --headed` in blepsis's dedicated profile. The hidden default runtime is not used for Maps reads. No user-agent override, no account sign-in.
- C3: a headed launch that fails, for example because no graphical session exists, halts `PROVIDER_MAPS_READ_FAILED` and names the headed requirement.
- C4: Open for the plan: how the step switches from an already-running hidden blepsis browser to headed (blepsis help: run `blepsis quit` before switching modes). The step never closes a blepsis browser another running step is using. If it cannot switch safely, it halts with the repair named.

Charting proofs (readiness.yaml `proofs`): the anonymous hidden read (limited view, no count); p3, hidden after Accept all (limited view, no count); p3b, headed after Accept all (profile URL, rating 4.5 and the selected business's 7,045 reviews read, banner present).

Session signposts (issues/chart/fork-tool-boundary/forks/signposts.md, A's picks): 3a no new spend, 4a no new repair commands, 5a remove the failure class at its source, 6a a halt names its fix. The others do not shape this leaf.

Excluded here: the PreToolUse personal-browser deny (owner: leaf worker-browser-deny). Paid data APIs. Review text. Bulk or parallel Maps reads: one read per provider, sequential.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Criteria 2 and 3 are proven by tests in `.claude/skills/arch-discover-providers/test/build-providers.test.ts` that run the real build against hand-written observation fixtures in `test/fixtures/`, one case per refusal clause plus the two accepted shapes. Existing fixtures that lack read records are updated so they still describe accepted inputs. Hand-written fixtures are labelled as such.
- Criterion 4 is proven by tests that drive the real preflight command over temporary network folders for each resume route and the exit-0 case, including "acquisition succeeded, build halted or never ran".
- Criterion 1 is a model-facing instruction. Writer and checker share one rule definition: the subroutine states the build's acceptance rule, and the build is the checker. Its proof is the instruction text plus criteria 2 to 4. No live Maps or model run is a done-criterion: p3b observed the external read at charting. Re-observe only if the connector, Google's page or the read contract changes.
- New behavior shows one deliberate break turning red: removing the missing-record refusal turns its case red.
- No machinery is built.

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`: the Maps read steps, the record, the halt, and the replacement for step 6's "null for genuinely unavailable" rule for Google fields of review-city providers.
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json`: the read record on observations.
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`: the record checks, through the existing `HaltError` and `HALT: <CODE>: <detail>` emission in main. The new halt code's name is the planner's choice, and it is listed in `subroutines/finalize/build-providers-file.md`'s halt list.
- The step-2 preflight in `SKILL.md` Process step 2 and the script it runs. Today that is `bun scripts/build-pools.ts --check --pages plan` (pools only, exits 0/1/3/4). Open for the plan: whether the provider check lives in `build-pools.ts --check`, gaining a provider verdict and resume target, or in a provider `--check` run beside it in step 2. Either way, step 2 reports one combined result, the citation-refresh path keeps running no provider search, and existing exit meanings stay intact for their callers.
- `SKILL.md` Process steps 2 and 3, and `subroutines/finalize/build-providers-file.md` halt list.
- Tests and fixtures under `.claude/skills/arch-discover-providers/test/`.
- Outside fixture inputs that feed the real builder, and their consumers (A,B): `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` execProviderBuild reads `fixture-network/00-network/provider-observations.json`, and `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` reads the bookstore `provider-observations.json` and calls `buildProviders`. Both fixtures are fictional, so they gain synthetic read records labelled synthetic, and both consumers pass on the leaf head.

Consumers of changed state:
- rankGeography and rankWithOverride in `build-providers.ts` read `google_rating` and `google_review_count`. Their ranking is unchanged, and the new checks run before ranking.
- The GBP form check (`PROVIDERS_GBP_INVALID`) stays. A `profile` read's URL must also pass it.
- Downstream readers of `providers.json` are unchanged, because the output shape does not change. Open for the plan: confirm no reader of `provider-observations.json` beyond those named above breaks on the added record.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` buildResearchOutputs runs the real build on a consumer's recorded `provider-observations.json` (A,B). Those recordings come from real runs and lack read records, so after this leaf the replay's provider build halts with the missing-record code. This is the intended recovery signal (signposts 4a), not a regression. The leaf does not hand-patch recordings (standing design's recording rule). Re-recording runs through that consumer's next network-research rerun, which the operator owns. Open for the plan: whether any blocking check runs this replay over such a recording; if one does, raise it as a blocker before the change merges.

Exclusions: no paths under `issues/`. No change to blepsis or to the connector subroutine. No hook or settings change.
