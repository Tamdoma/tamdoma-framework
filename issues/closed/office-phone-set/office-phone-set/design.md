# Design: office-phone-set

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/contracts.md (A's picks under full autopilot, not operator words)

Question:

#### 1 · Where should the phone checker get the list of correct phone numbers?

The composition checker (a script that reads each planned page and flags wrong values) compares every phone on a page with one number the agent types as `--phone`. Contact and locations pages that show two offices fail on the second office's real number. The offices' phones already sit in a structured file, `facts/gbp-profiles.yaml`, which the page writer already copies from.

Research: better-than-training · `admin-add-business-records/scripts/business-facts.ts` `readGbpProfiles`, `write-content/subroutines/prep/extract-unit-specs.md` "Office phones", `check-candidate-bindings.js` flag loop, read 2026-11-21 · the checker can read the same office record the writer used · it removed the agent-typed comma list from the options.

- **1a (recommended)** The checker reads the office phones from the record when given the business folder, adds the one main number from `--phone`, and fails any phone outside that set. The record alone turns the check on. Writer and checker use one source.
- **1b** Same, but when the record exists the `--phone` number is ignored. A correct main number that no office row holds (a toll-free line) fails, and nothing in the build can fix it.
- **1c** Buffalo's port: the agent types every allowed number, comma-separated. The agent that wants the finding gone writes the list.

How to choose: 1a is safe for every business shape. Pick 1b only if every main number is always an office phone.

Pitfalls avoided: a third number no record holds fails (done-criterion); an absent record keeps today's one-number check and a broken record stops loudly (done-criterion); one-number findings keep today's text (done-criterion); the right office on the right page stays unproven, a stated limit.

#### 6 · How do the leaves split and which recordings go stale?

Research: better-than-training · `.claude/hooks/tests/fixtures/composition-spine/recordings/{stage-2,finalize,landing/finalize}` contain the Gate 13 text; held drafts in `issues/chart/assembly-finalize/slots/leaf-drafts/assembly-recordings/`, read 2026-11-21 · three held re-record drafts cover the stale families · no new re-record leaf.

- **6a (recommended)** Five leaves under four owners, no order between them. The held composition-spine re-record grows to stage-2, finalize and landing finalize, blocked by the phone leaf and the family leaf; the held schema-spine re-record waits on the family leaf; the held gate-route-binding re-record waits on the fragment leaf. All stay held on needs row N1.
- **6b** One leaf per report: #748's two outcomes share one leaf and cannot be checked apart.

Pitfalls avoided: re-records run only under an approved grant, each stage at most 2 attempts; stage-2 records before stage-6 because stage-6 reads its output.

Taken (A's picks, 2026-11-21, with focused-check corrections):

1. Phone source, 1a (signposts 4a: fix the false check; built-in value: anticipate breakages). The checker reads `offices[].phone` from `facts/gbp-profiles.yaml` under the business data folder through `business-facts.ts` `readGbpProfiles` when `factsFileExists`, and the expected set is those phones plus the single `--phone`. The record arms the rule without `--phone`; an empty office set with no `--phone` skips like an absent record (D C7); a malformed record throws. The business folder reaches Gate 13 through the receiving route's bound inputs (the four blueprints' `composition-maps-finalize` rows bind `business_data_path`, B F4), and the CLI turns the repo-rooted `/.spec/...` spelling into the checkout path at its boundary (B F4). On landing, `--phone` carries the landing copy's phone when it has one (D C7). One-member sets print today's finding text. Rejected 1b (a correct main number in no office row fails with no repair, D) and 1c (the agent writes its own expected list, B ran it). Standing dissent: B prefers 1b (a typed `--phone` could approve a wrong number). Stated limit: right office on right page is not proven.

6. Split and recordings, 6a (signposts 5a). Owners `office-phone-set/office-phone-set` (#742), `recorded-photo-identity/recorded-photo-identity` (#743), `template-family-key/template-family-key` (#744), `form-link-truth/{binding-form-rule, built-fragment-targets}` (#748); no blocked-by among them. Held assembly-finalize drafts: `composition-spine-rerecord` grows to stage-2, website finalize, the whole landing walk (prep, compose, finalize, since `capture-landing-composition.ts` always runs all three and rewrites `recordings/landing/`, B F7), then stage-6 and stage-10; a verified stage-2 is committed before website finalize, stage-6 and stage-10, which consume it (B F7); blocked-by adds `office-phone-set` and `template-family-key`. `schema-spine-rerecord` adds `template-family-key`. `gate-route-binding-rerecord` adds `built-fragment-targets`. Each stage at most 2 attempts; all stay held on needs row N1. Rejected 6b.

Excluded binding decisions: the other picks in forks/contracts.md belong to their own leaves; signposts 1 and 7 do not apply to this leaf.


/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: every done-criterion is a deterministic check with one right answer (a number is in the record or not); proof is fixtures and own tests at the CLI boundary, no live run. No recording is re-recorded here: the Gate 13 text change makes composition-spine `stage-2`, `finalize` and `landing/*` stale by content, and the held assembly-finalize draft `composition-spine-rerecord` re-records them after this leaf lands (forks/contracts.md pick 6). Fixtures use invented numbers and business data.

## Held disagreements

- not a decision, the decision stands: against pick 1a's union. B: a typed `--phone` could approve a wrong third number once a record exists (slots/map-rebuttal-B.md). Consequence if built as written: one agent-typed scalar can still pass a wrong number. Raised by B; unanswered by the operator.

## Leaf architecture

Owned surfaces: `check-candidate-bindings.js` flag parsing and `businessContact` construction; `test/verify-action-check-fixtures.js` flag forwarding; `candidate-binding.js` contact rule; `composition-validator.md` Gate 13 command lines, the `--phone` bullet and frontmatter inputs; the four blueprints' `composition-maps-finalize` input binding, only if the subroutine declaration does not reach the draft; fixture cases.

Literal interfaces: the record file is `facts/gbp-profiles.yaml` (`GBP_FILE`); `readGbpProfiles(businessDir)` throws `MISSING_BUSINESS_DATA` when absent, so the CLI checks `factsFileExists` first; `GbpOffice.phone` is `string | null`. Normalization stays `normPhone` (no fourth copy). Repo-rooted paths resolve through `_shared/libraries/repo-paths` `resolveDeclaredArtifact` (test override `TAMDOMA_TEST_SPEC_ROOT`).

State the change alters and its consumers: the expected contact set read by `checkBinding` (`options.businessContact`). Callers: `check-candidate-bindings.js` (changed), `dev-build-astro/scripts/check-extracted-entries.js` (passes no contact option; unchanged). The handoff drafter (`.claude/hooks/infrastructure/handoff-resolver.ts` `draft`, `resolveDependencyEntry`, `resolveCanonicalCandidate`) binds `business_data_path` from `.claude/workflow/skill-dependencies.yaml`. Open for the plan: the flag name, and whether `.claude/workflow/skill-dependencies.yaml` changes (regenerate only on a real `contracts-verify.ts` diff).

Exclusions: right office on right page (stated limit); a structured main-contact record (recorded only); `looksLikeRef` (`path-like-copy`) and `sectionComponent` use (`variant-component-lookup`), both extraction-lane; Buffalo data (signpost 6a).
