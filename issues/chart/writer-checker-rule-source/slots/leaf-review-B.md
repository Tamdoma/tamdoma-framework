# Leaf review: B

Corrections below are needed before handoff. Draft paths are under the supplied
scratchpad `leaves/` folder. Code paths are relative to the repo.
Read-only review, 2026-11-11. No recorder, paid call or network call ran.

## weave-recorder-session-limit

**None.** Q5: the active callers found are the two recorder test files and the
fixture README, all owned here. `CAPTURE_COMMAND` is written to new metadata;
no consumer found compares the current constant or grant with saved
`recording-meta.json`. Keep historical metadata unchanged.

## provider-ranking-contract

**F1. Define the actual sort and criterion branches before promising agreement.**
`brief.md` What and criterion 3 say “evidence order.” The evidence array's storage
order is not the rule. A free probe reversed the evidence array of an all-rated
Austin dossier while retaining the correct ranking order: `validateProviders`,
`loadProviderOrder` and `loadProvidersDossier` all accepted it. A helper that
requires array order would break criterion 7.

`build-providers.ts` `expectedEvidenceProviders` uses non-null ratings for
`google_rating`, non-null counts for `google_review_count`, and **every provider**
for other criteria. `compareRanked` sorts by the primary value under direction,
then review count descending for rating ties, then name. Its validator keeps the
existing unrated tail order. `generate-sitemap.ts` currently sorts evidence by
primary value only. The content loader checks monotonic values only and wrongly
requires evidence for every provider. They do not already hold identical sorts.

Name the producer's canonical rule explicitly, including ties and custom
criteria. Replace the common membership/order checks in all three holders.
Keep structural parsing, Maps admission, drawable filtering, pool size, slugs
and the client-rankability halt with their current callers. Clarify whether
criterion 7 means inputs previously accepted by **all three**, rather than each
caller's larger acceptance set. Those are different promises. This answers Q6.

## page-brief-construction

**F2. Criteria 2–3 and What erase a real phase difference unless bounded.**
`prepare-briefs.ts` `main` assigns windows with `fixedWindow: null` for affected
sites. `verify-network.ts` `rankedInventory` first fixes windows from saved
briefs, and `repairBrief` prefers `briefWindow(prep)`. Repair must preserve that
chosen window rather than become a fresh prep run. Define the shared fields
and explicit snapshot/window inputs in the brief, with repair-only
`topic_bindings` and `update` outside their equality claim.

Q7: direction and voice are not drawn inside `briefJson`. `siteInputs` loads
`editorial-direction.json` and the persona; `voiceFields` reads that same persona.
`contact_pair` comes from the sitemap. These are reloadable current records.
Exact historical values cannot be recovered if those records changed or are
absent. Verification explicitly supports pre-direction sites with no direction
file. State that compatibility behavior instead of leaving the implementer to
decide whether every repair must equal a newly prepared brief.

**F3. The proposed alternative baseline for criterion 5 is unreliable.**
The design permits comparison against the fixture's recorded briefs. Those
briefs predate current prep inputs: site-2's recorded provider context has null
Google profiles, while current `provider-observations.json` supplies profiles
and `briefJson` copies the rebuilt geography. Use actual base prep output for
the same inputs, not an assumed byte-identical historical brief.

**F4. Name the validator in criterion 4.** There is no separate dilutor-choice
brief schema or validation call in `repairBrief`/`main`. The existing
`page-brief.schema.json` permits `page_kind: dilutor_choice`; `main` currently
validates page units only. Name the intended existing schema rather than making
“passes its own” an instruction to invent another validator.

## finding-remedy-records

**F5. Its numeric chrome remedy conflicts with chrome-label-owner.**
The design says to interpolate `MAX_LABEL_LENGTH` into chrome remedies. Those
remedies are serialized into the brief, while chrome-label-owner criterion 2
forbids a numeric label limit in any brief and removes `label_constraints`.
Have the remedy refer to the provided label limit. The existing field supplies
it before P4, and P4's printed fact supplies it afterward. This needs no
dependency, but both contracts must say the same thing.

**F6. The shared procedure's single owner has no accepted home.**
The brief says draft conversion, hashing and assembly procedure “stays where it
is,” but criterion 4 requires it once in the writer's context. The three page
repair documents repeat those sections. `batch-lane.ts` groups by site, not
repair kind; `context-build.ts` `buildContext` selects every distinct repair
document in a mixed batch. Such a batch receives the common procedure again.
Assign its shared file and once-only inclusion to an owner. P3 currently
excludes `context-build.ts`, and P6 names only the retired-code lines in these
documents. Do not leave either implementer guessing that the other handles it.

**F7. Correct the literal interface description.** `repair.items` is on the
batch handoff's work item, not inside the `spec_path` brief. Say that `remedies`
is a top-level brief field, alongside the brief's existing facts, while the
handoff's `work.items[].repair.items` remains unchanged.

Q1: **none on the narrowed proof.** Free real emission/context proofs for the
same planted case and commit, paired with the paid run's consumer revision,
plant hashes and convergence, suffice for the stated wiring property. They do
not prove the model's reasoning or retain the exact runtime payload. No new
capture machinery is needed for that narrower claim.

Criterion 8 also needs F12 below, shared with the writer leaf.

## chrome-label-owner

F5 applies to criterion 2's promise about briefs.

**F8. Remove the unsupported review assurance.** The design says “the copy
review reads chrome.” No chrome/nav reader or declared chrome input exists
under `write-review-copy`; its satellite lane addresses page bodies and evidence.
Keep label quality explicitly unproven. Do not imply another stage checks it
or add a review loop here.

## display-design-rule-owner

**F9. Criterion 2 confuses printed documentation with executable validation.**
`sitePackageRules` produces prose. `validateSitePackage` executes separate
checks and never reads that prose. A probe changed `sitePackageRules`' manifest
fact override to 2: it printed 2 while package parsing still refused version 2.
Changing an arbitrary list sentence cannot change the checker. Require delivery
from the owner and, for a shared code fact, verify its existing consumers move
together. Do not imply the prose list is a rule engine or build one.

**F10. Delete only checkRuleBlock, not --check-subroutines.**
The design explicitly removes that whole branch. In
`check-design-instructions.ts`, `checkSubroutines` also checks the vendored
frontend skill reference, drawn-constraint rule and override, network-plan
direction rules and other instructions. The script also implements `--spec`.
Those guards have no retirement decision here. Preserve them and their tests
while removing the fenced `SITE_PACKAGE_RULES` equality check.

## satellite-writer-contract

**F11. Correct two contradictory acceptance statements.**
Criterion 5's “A name is not exempt from credit because provider names are
masked” must preserve the actual exception: digits inside a provider name do
not demand a binding. A free probe accepted `Acme Plumbing 57` with no bindings
and still rejected an unbound 4.9 rating. Real figures outside the masked name
remain subject to coverage. Do not introduce a new name-credit requirement.

The design also keeps “every CLAIM_BINDING_FAIL_CODES member.” That array
currently includes `RAW_URL_IN_TEXT` and `RANK_ITEM_LINK_FORBIDDEN`, the two
retired branches. Exclude and remove those members with their retired paths.

**F12. Correct the re-render claim in both paid designs.**
A throwaway call of a production render function is setup, not new proof
machinery. But `runFrozenBundle` alone does not refresh `build-record.json`.
`renderSiteRecorded` builds and writes the record **after** that call, including
input hashes, output hash and `built_at`.

A checked-in route exists: `run-sites.ts --network <id> --sites <site>
--frozen-time <iso> --audit-evidence-dir <recorded-evidence>`. Its `renderSites`
path uses `resolveRendererVersion`, which preserves an existing build pin unless
an upgrade is requested. Stage the complete fixture network and recorded audit
inputs, use that production path, then copy back only owned artifacts. Do not
claim a raw bundle call alone updates all recorded build metadata. This answers Q2.

Q4: **none.** Removing the display raw-address path is inside 4a's retirement at
every owned call site. `assertFieldClaimCoverage` calls the same raw-URL check.
`site-package-render.ts` `renderPackagePage` escapes headline/text bindings and
display lines, so the address becomes text. Actual links remain refused by
`homeDisplayFieldErrors` through `DISPLAY_LINK_FORBIDDEN`. The trace is now
established and need not remain an unresolved design question.

## Remaining direct answers

- **Q3: the normal successful paths fit the approved limits.** Baseline verify
  launches no model. Chrome-only launches no create: one repair plus one or two
  judgments uses 2 or 3 sessions. A clean page uses one create and one judgment
  (2); one repair followed by a second judgment brings it to 4. More repair
  waves must stop at the new limit and return to the operator. No increase is
  needed just for the baseline.
- **Q8: none.** The open network-text leaves change rule meaning and repeat
  readers. These leaves consume existing exports and move/deliver text. Neither
  needs the other's new API or output. Rebase the overlapping documents and
  expectation files without reintroducing copies. F10 still applies.
- **Q9: none on wider authorization.** The grants retain the approved exact
  units, one paid invocation each, 3/4 total sessions, current pins, no recovery,
  prerequisite and deterministic refresh. The earlier USD 3 was explicitly
  replaced. N1's shared USD 15 ceiling still binds through the copied decisions.

Free probes: 3 tests passed, 7 assertions. Temporary folders deleted:
`/tmp/leaf-review-b-jbd485nu` and `/tmp/leaf-review-b-151nzv3t`. The first probe
also included the fixture's unrated Denver geography and hit the known loader
defect before the evidence-order comparison. The passing comparison uses the
all-rated Austin geography. No draft or product file was edited.
