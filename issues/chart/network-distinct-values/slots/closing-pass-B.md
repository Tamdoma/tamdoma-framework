# Slot B: closing-pass fork notes

Independent notes, 2026-11-10, HEAD d41fd0ce3f.
Read closing-pass.md Question/Carries and the two prior Taken sections only.
No Findings or other slot's closing-pass notes read.
Picks: 1a, 2a, 3a, 4a, 5a.
The taken plan-owned/input-only rule is binding here. I do not reopen it.

## Evidence key

All skill paths below are relative to .claude/skills/.

- BUILD: dev-render-satellite/scripts/render-sites.ts renderSites.
- CLI: dev-render-satellite/scripts/run-sites.ts main.
- VERIFY: write-satellite-content/scripts/verify-network.ts.
- PACKAGE: _shared/libraries/site-design.ts.
- DISPLAY: write-satellite-content/scripts/home-display-contract.ts.
- CLAIMS: write-satellite-content/scripts/content-weaver-contract.ts.
- CYCLE: .claude/workspaces/seo/satellite-network/lib/update-cycle.ts affectedSites.
- BLUEPRINT: .claude/workspaces/seo/blueprints/satellite-network-v2.md.

Source evidence below is better-than-training, inspected 2026-11-10.
Operator evidence is the prior Taken sections and this fork's Carries, dated
2026-11-10. No practitioner or model-knowledge claim is needed.

## Q1. Closing-pass host

D1. Pick 1a. Put the complete comparison in the common network-build entry,
after read-only configuration, target and renderer resolution, before rendering
or other build mutations. Invoke the same collector used for the early check.
Do not implement it only as a shell instruction in one blueprint route.

Reason: network-build can be entered directly. The last design step is not a
mandatory predecessor on every run. BUILD is the common CLI consumer and already
has a pre-write body-binding refusal. The new check belongs at that boundary.
It must inspect every required peer/source, not only the requested build subset.
Source expectations follow each site's actual render contract.

Cost: a late failure stops build and requires manual re-entry at its source owner.
The complete inventory is read again at each build attempt. This is the chosen
closing comparison, not a second parser over dist and not a new blueprint phase.

Rejected options:
- O1b. Reject 1b as the sole closing gate. It gives earlier designer feedback,
  but BLUEPRINT explicitly permits --at network-build. A design-only success
  cannot authorize a later build after content, display or placements change.
  The existing package save feedback can use the shared collector without
  becoming the authoritative network-clean claim.
- O1c. Reject 1c. Another phase changes blueprint indexes, entry paths and
  coordination while BUILD still needs protection from direct entry.
  The existing command boundary supplies the required stop with fewer parts.

Evidence:
- E1. operator, 2026-11-10: text-check B1 requires one complete pre-build pass;
  source reading and stage-specific expected sets are already taken.
- E2. better-than-training, 2026-11-10: BLUEPRINT Entry and manifest permit
  content-review, photo-gate, homepage-design, network-build and review-prep entry.
- E3. better-than-training, 2026-11-10: CLI main calls BUILD renderSites.
  BUILD reads config/ledger, selects targets and calls assertBodyBindings before
  rendering. Later it can write failure receipts, an upgrade intent, assignments,
  site outputs, audits and the build report. Put the new refusal before those
  mutations, not after the per-site loop.
- E4. better-than-training, held source inspection 2026-11-10:
  design-satellite-homepage/SKILL.md Phase lane runs the existing package network
  check after a design round. dev-render-satellite/scripts/site-package-render.ts
  checkPackagePagesRender already provides pre-build composition semantics.

Pitfalls and what removes them:
- R1. A direct build, subset build or --dev-source path bypasses the comparison.
  Call it at the shared BUILD boundary and test those entry shapes. A subset
  chooses writable targets, not a smaller universe in which collisions vanish.
- R2. An existing prepass writes before the repeat failure.
  Check the new gate's ordering against recordPrepassFailure, upgrade intent,
  ensureNetworkAssignments and renderSiteRecorded. A failing text gate must leave
  site sources, build outputs and their receipts unchanged.
- R3. A previous clean result authorizes changed inputs.
  Recollect on build entry. Do not add a reusable acceptance token or cache whose
  freshness becomes a second contract. Existing hashes still protect later review.

Q6. Is direct review-prep entry against an already-built in-flight network allowed
to accept a build made before this rule, without returning to network-build?
The blueprint supports that entry. Name its upgrade/re-entry prerequisite before
claiming every in-flight network must pass the new closing rule. Do not silently
turn review-prep into another closing pass in this leaf.

## Q2. Late finding reaches its owner

D2. Pick 2a. Stop and report the source owner's existing route.
Each finding names both collision participants, its normalized text, the writable
site, original source file/field, owner kind and repair route. Missing required
input is a different input failure, with site/path and read/parse reason.
Nothing writes a repair under a peer or dispatches another skill automatically.

Reason: the current lanes do not share one repair protocol. A page needs body/
evidence assembly, chrome and display have file-only units, packages have a
revision/allowance, and alt uses photo placements. The current blueprint already
provides re-entry to their owner phases. Diagnostics must make that return concrete.

Cost: someone must choose and run the existing owner route and then return through
build. This does not promise automatic convergence or reset an exhausted allowance.
For several source types, the report must retain several routes rather than
pretending one paragraph repair can change everything.

Rejected option:
- O2b. Reject 2b. A router needs persisted dispatch/return state across content,
  placement and design protocols, plus budget and lifecycle decisions.
  That is new orchestration, not necessary to make these findings repairable.

Evidence:
- E5. operator, 2026-11-10: source-owned repairs and the existing spent-package
  stop are taken. No new automatic orchestration is required by those outcomes.
- E6. better-than-training, 2026-11-10: VERIFY repairBrief has separate page,
  chrome and display branches. write-satellite-batch/SKILL.md Work describes
  page assembly and file-only chrome/display repair.
- E7. better-than-training, held source inspection 2026-11-10:
  design-satellite-homepage/scripts/design-prep.ts consumes design-review requests
  and blocks another ordinary repair at the allowance;
  dev-render-satellite/scripts/photo-gate.ts replyEntries/buildPhotosDoc consume
  corrected placement entries; BLUEPRINT Entry supplies the return phases.
- E8. better-than-training, held source inspection 2026-11-10:
  test-audit-satellite-network/subroutines/phases/rendered-review-verify.md Process
  already distinguishes content/photo halts, chrome operator disposition and
  design requests. There is no universal automatic late writer route today.

Pitfalls and what removes them:
- R4. A route name alone still sends the operator to guess the target field.
  Keep exact path/field and the page or placement identity in the diagnostic,
  including an SVG/attribute location for package-owned text.
- R5. One authored field appears on many pages and creates many repairs.
  Deduplicate by source field, retaining its output locations for context.
  A repeated footer across a site's pages is one field, not a repair per page.
- R6. Returning through a writer leaves stale photos/build/review acceptance.
  Require normal validation, then build and review again. The existing body,
  photo and build/capture hashes already catch stale artifacts.

Q7. Which exact existing invocation does each report name? Page/chrome/display
unit identifiers and a design-review request are not interchangeable with a
blueprint phase name. The leaf must prove that each named route can consume the
reported target without a new router or an unrequested state edit.

## Q3. Which of two working sites is repaired

Today's rule first:
VERIFY repeatFindings groups nonexempt sentences by normalized text and distinct
site. For every affected site in sites, it adds a finding to every carrying page
when the group spans at least two sites. Thus both affected sites get repairs.
headingRepeatFindings applies the same carrier rule. Read-only peers contribute
matches but are absent from the writable sites loop and get no repair.
Source: VERIFY repeatFindings/headingRepeatFindings, read directly 2026-11-10.

D3. Pick 3a. Preserve that rule for all writer-owned sources.
Two affected writer-owned fields on different sites both receive findings.
A live/read-only peer, plan-owned field or renderer-fixed field never receives
this rule's repair. Plan/writer collisions follow taken B9 and its existing
factual exceptions. Two plan-owned equals remain input only.

Reason: all offending affected carriers see the concrete constraint and peer
text under the existing contract. There is no new arbitrary winner or reservation.
A repair can remove a collision on one side; the next comparison then drops the
now-resolved finding rather than requiring an obsolete second rewrite.

Cost: the first report may name two owner routes when changing one would suffice.
This is today's explicit policy, not minimum-edit selection. Manual re-entry can
repair one route, rerun, and avoid dispatching a finding that no longer exists.

Rejected option:
- O3b. Reject 3b. Config order does not establish that the earlier text has a
  stronger claim. A fixed later-side policy changes existing floor behavior and
  adds priority semantics to every cross-source collision without a requirement.

Evidence:
- E9. operator, 2026-11-10: B5/B9 fix writable-site and owner boundaries;
  the old floor's deterministic proofs are carried.
- E10. better-than-training, 2026-11-10: VERIFY repeatFindings and
  headingRepeatFindings loop over every affected carrying site, not one chosen side.
  Their diagnostic names the other carrying sites.
- E11. better-than-training, held measured result 2026-11-10:
  the ten-site heading proof passed with 24 carrier findings, not one winner
  per repeated heading. The earlier two-site floor cases assert both pages.

Pitfalls and what removes them:
- R7. A serialized report continues to dispatch findings resolved by another edit.
  Recompute before another manual repair/build attempt. Do not make report rows
  permanent assignments. The source collector is the current truth.
- R8. Plan inputs or live peers become repairs because they belong to a group.
  Separate occurrence collection from repair eligibility, and assert eligibility
  per source origin before emitting the owner route.
- R9. Several occurrences on one site alone trigger a cross-site failure.
  Preserve the distinct-site group condition and B2 source-field deduplication.

Q8. Confirm that both-side reporting is not a requirement to execute both repairs
from a stale report. One rewrite followed by a clean recomparison is sufficient.

## Q4. Allowed repeats on newly covered writer sources

D4. Pick 4a. Reuse existing supplied-fact, quotation and bound-claim marks within
their actual source and scope. The mark must identify the compared string/unit,
using the existing normalization and evidence semantics. A field without such
support receives no new factual exemption merely because its writer calls it data.
Do not add per-source exception lists or new writer-authored exemption fields.

This adds to, rather than replaces, taken owner/role rules: renderer-fixed text
never fails, plan-made input does not fail by itself, decorative empty alt stays
valid, and the fixed contact-label projection is not independently invented prose.
Nav-label equality still follows its existing any-length rule.

Reason: existing evidence can establish deliberate factual reuse without another
editable list. It also bounds the claim: a package literal or alt field normally
has no claim/quotation bindings today, so it cannot inherit all facts from a nearby
page or another source. Do not use a page-level fact as a global phrase permission.

Cost: factual-looking package/alt prose without source evidence may need ordinary
rewriting or a concrete operator stop. This fork does not invent a new evidence
format to exempt it. Meta descriptions also lack a separate metadata-specific
claim-binding collection today; body evidence is not automatically a mark on the
meta field. The leaf must state which existing data actually applies.

Rejected option:
- O4b. Reject 4b. Per-source lists let arbitrary authored copy become its own
  exception, multiply maintenance and weaken the taken requirement to catch repeats.
  They do not prove the text is a fact or belongs in the exempt position.

Evidence:
- E12. operator, 2026-11-10: existing factual/data exceptions and source ownership
  are taken. No global list of allowed strings is permitted by text-check's rules.
- E13. better-than-training, held source inspection 2026-11-10:
  VERIFY collectPageCopy builds exact exemption norms from supplied facts,
  quotations and claim/topic bindings. rankedDataRows/isDossierRow retain the
  specific structural dossier-row exception.
- E14. better-than-training, 2026-11-10:
  DISPLAY parseDisplayField carries per-field claims; CLAIMS
  assertFieldClaimCoverage resolves them against dossier values through the current
  validator. A shape-valid claims array is not itself proof of factual validity.
  Reuse the existing validated result, rather than duplicating validation.
- E15. better-than-training, held source inspection 2026-11-10:
  photos.schema.json and photo-image.ts provide placement/alt validity, not claim
  bindings; PACKAGE packageSentences reads literals without an evidence record.
  ASSEMBLE copies draft.meta_description but does not create meta-specific bindings.

Pitfalls and what removes them:
- R10. Any marked substring exempts a larger authored sentence.
  Preserve the exact matched-unit rule. A provider's name inside a copied
  promotional paragraph does not exempt the paragraph.
- R11. Claim-shaped metadata bypasses the existing factual check.
  Consume the validated source contract. Malformed or invalid evidence stays
  an input/validation failure, never success-shaped exemption.
- R12. Exceptions leak from a body's evidence into unrelated package literals.
  Carry source/field identity with every mark. Existing dossier rows remain
  position-specific, and unrelated sources without marks stay unexempt.

Q9. How is each existing mark associated with a newly covered field, especially
meta_description? Require a concrete existing association before claiming that
all five newly covered source families can use all three mark kinds.

## Q5. Live site with no update cycle

D5. Pick 5a. For this rule a live site is a read-only peer, even if CYCLE returns
it among affected sites. Its text contributes to comparisons when work is accepted
elsewhere, but receives no repair. Archived/aborted peers remain excluded.
If this rule has no writable acceptance work, retain the taken stand-down.

Reason: CYCLE is a generic workflow selector. With no cycle it returns every
config site, without consulting site state. That is not a permission to rewrite
live text under a newly introduced repeat rule. This fork explicitly resolves
that gap in favor of the taken live-site guarantee.

Cost: live-only repeats remain unchanged and can force a building writer to choose
other text. Live state must be considered in both early and closing comparisons,
and explicit --sites must not override this rule's read-only ownership.

Rejected option:
- O5b. Reject 5b. Today's fallback selects all config sites when no cycle exists.
  Following it literally can emit repairs on live sites, contrary to B5.

Evidence:
- E16. operator, 2026-11-10: text-check B5/B7 require live read-only peers,
  archived/aborted exclusions, and stand-down when nothing new is accepted.
- E17. better-than-training, 2026-11-10: CYCLE affectedSites returns config sites
  when lastCycle is null; otherwise it filters the last cycle's open ids.
  It never checks ledger site.current_state.
- E18. better-than-training, 2026-11-10: VERIFY main currently uses that selector
  and computes peers as ledger sites outside it; BUILD defaults its targets to
  the same selector but also accepts explicit target ids. The exact-rule ownership
  filter must not simply inherit either target list as write permission.

Pitfalls and what removes them:
- R13. Fixing generic affectedSites silently changes planning, update and build
  behavior beyond this chart. Keep the repeat rule's repair-eligibility decision
  local unless a shared change is proven necessary and separately scoped.
- R14. A live flag is ignored because a field is tagged writer-owned.
  Repair requires both a writer-owned field and a writable site. The field's
  original author is not current write authorization.
- R15. An explicit update cycle on a live baseline is mistaken for blanket
  permission from this new rule. Apply the taken read-only boundary to this rule,
  without changing the existing update workflow's broader permissions.
  If state transitions should admit that site, name the established transition.

Q10. For a live site inside an explicit open update cycle, what existing state
transition makes it writable for this rule? The question names the no-cycle case,
but 5a's "never writable" language must not silently rewrite update semantics.

## Split

L1. One source inventory and exact floor, integrated at content verification.
Outcome: a stage-aware collector covers the taken source families, emits one
occurrence per authored field with role/origin/owner, preserves the existing
body/chrome policies and model-review boundary, and applies the taken live/peer
and factual-exemption rules. Replace the early separate exact readers with it.

Done-criteria:
- C1. A slim ten-site case through the real content verification path proves
  both-side writer findings, affected-to-live-peer findings, plan input collisions,
  plan-plan silence, source-field deduplication and no peer repairs/writes.
- C2. Source extraction proves title/meta/display/photo/package attribute and
  SVG origins using real consumer inputs/composition. Inline formatting and code
  cannot hide covered text. Existing raw-HTML refusal is not weakened.
- C3. Required-source absence fails with site/path. The explicitly changed
  missing-peer tests now fail while retaining non-mutation assertions.
  Future/unsupported sources are not accidentally required at the early stage.
- C4. Existing supported factual marks apply only to their identified units.
  Invalid evidence fails. Unmarked sources gain no exception list.
  Early success reports its checked surface, never "network clean."
- C5. Existing body/chrome/dossier and bound model-verdict proofs remain valid,
  apart from the deliberately changed missing-peer and live-ownership expectations.
  No planning draw or recorded plan bytes change. No paid recording is needed.

L2. Closing build refusal and concrete manual owner return.
Depends on L1. Outcome: the shared BUILD entry checks the complete network source
set before any build mutation, including direct/subset/dev-source entry shapes,
and emits exact owner-route diagnostics rather than automatic dispatch.
Replace the package sentence comparator with the shared collector at its existing
feedback boundary, so it cannot become a second policy. Only BUILD's complete
comparison may report the network clean.

Done-criteria:
- C6. Its own slim ten-site production-path case contains a collision across
  an early body/meta source and a late display/package/alt source. The direct
  build refuses before site/build/ledger/assignment writes and names the correct
  source field and existing owner route for every writable carrier.
- C7. Repair one participant through the stated route and rerun. The resolved
  collision disappears without executing a stale repair on the other side.
  A clean complete source set reaches the existing build path.
- C8. Prove page, chrome, display, design and placement return diagnostics against
  their real contracts. A spent package allowance retains its existing stop.
  Source correction cannot reuse stale photo/build/review evidence.
- C9. Required peer inputs are derived from membership/stage/renderer expectations,
  not file presence. Live peers and plan-owned input are never repair targets.
  Test both a historical ledger peer and a live site with no update cycle.
- C10. Retain existing exact package-sentence regression behavior where eligible,
  while covering newly eligible short headings/attributes under taken roles.
  No standalone 10-site fixture expansion, new blueprint phase, automatic router,
  per-source exemption lists or paid proof.

L1 can be checked independently through the early production consumer and source
contract tests. L2 can be checked independently against landed L1 using the real
build entry. Run their actual production seam during L2 implementation, not only
unit fixtures until a later integration-only leaf.

Pre-handoff observations, not extra implementation leaves: the taken text-check
record still asks for free evidence on supported raw-HTML refusal and current
package CSS text use. Complete those observations before fixing the relevant
collector/producer acceptance criteria. A discovered compatibility change needs
its explicit taken treatment, not an unannounced cleanup leaf.

No new test/probe, paid call, outside call, network call or other agent in this
turn. New evidence was local source reading only. Earlier map measurements are
held evidence, not new proof of the proposed implementation.
Only closing-pass-B.md was written. No git writes or temporary helpers.
