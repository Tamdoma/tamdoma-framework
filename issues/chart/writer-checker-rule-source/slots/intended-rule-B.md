# Intended rule: B's blind notes

Picks: **1a, 2a, 3a**. Citation credit stays a carry, with the precise limits below.

Evidence inspected 2026-11-11 at `d41fd0ce3f062f52158fe65d0539473eee82e8c5`.
Paths below are relative to `.claude/skills/`, except paths starting `issues/`.
Direct source and free probes establish behavior. Recorded decisions establish authority.
No paid or outside call. No product files changed.

## Q1: 1a, delete the word count

1. **Pick, reason, cost.** Keep nonblank, descriptive labels and the exported
   22-character limit. Delete the 1–3-word requirement and its repair-brief fields.
   `_shared/libraries/chrome-copy.ts` `requireLabel` measures characters only.
   Four short words can fit safely. Accepted cost: no fixed word-count preference.
2. **Rejected.** 1b adds a refusal without a demonstrated visitor benefit.
   1c avoids a refusal but retains an arbitrary second size rule.
   Page meaning is the useful writing advice.
3. **Evidence and authority.** Source inspection, plus the earlier free four-word
   parser probe in `slots/map-B.md`. The downstream dependency is
   `dev-render-satellite/scripts/measure-header-offsets.ts`, its
   `header-measurements.json`, and `test/fixture-ctx.ts` labels sized to
   `MAX_LABEL_LENGTH`. Longer labels can wrap and make sticky headers hide content.
   `issues/chart/satellite-check-latitude/forks/content-caps.md` records A's
   autopilot correction on 2026-10-24. This chart's `forks/scope.md` Taken is the
   operator's 2026-11-10 decision keeping that cap and declining a new word refusal.
4. **Pitfalls and removal.** Remove the word fields in
   `write-satellite-content/scripts/verify-network.ts` `repairBrief` as well as
   `subroutines/shared/chrome-copy-instruction.md` and repair wording.
   Nonblank validation and the character cap still protect the measured layout.
5. **Unasked question.** Does any measured offset depend on words rather than
   characters? The inspected harness provides no such dependency.

## Q2: 2a, assembly owns the slug

1. **Pick, reason, cost.** In `write-satellite-content/scripts/assemble-page.ts`
   `assemble`, write `slug` from the validated brief **after** `...rawDraft`.
   Remove the draft comparison. Keep final-evidence identity and body checks.
   Cost: a copied stale draft slug no longer signals a mix-up. Body hashes,
   judgment matching and binding resolution still check their respective joins.
2. **Rejected.** 2b makes the writer repeat an identity the invocation already
   supplies. It preserves the missing-field failure without improving assembly's
   choice of page or evidence path, both already derived from `brief.slug`.
3. **Evidence, readers and authority.** Direct source inspection finds these
   readers of the slug property:
   - `assemble-page.ts` `assemble`: compares `draft.slug`, spreads the draft into
     final evidence, then validates `data/page-evidence.schema.json`, which requires
     `slug`. A rerun reads that final file as its draft again.
   - `finalize-network.ts` `main`: reads an unassembled draft's `doc.slug` before
     calling assembly. Its `doc.slug ?? filename` decides the brief/body paths.
   - `finalize-network.ts` `loadSite`: keys saved evidence by `doc.slug ?? filename`.
     That map feeds `slugOrder`, `manifestEntry`, refusals and `resolveCycleSite`.
   - `verify-network.ts` `checkPage`: compares saved `evidence.slug` with the
     manifest page slug. Keep `evidence_slug_mismatch` and its remedy for this reader.
   Other evidence loaders (`prepare-briefs.ts` `evidenceFor`, verification's
   `evidenceDoc`, `evidenceJson`, `peerEvidenceDoc`) read other fields, not its slug.
   The renderer and audit use page/sitemap/manifest identities, not this property.
   No earlier decision specifically assigns draft-slug ownership. The operator's
   2026-11-10 signpost requires networks in flight to receive fixes.
4. **Pitfalls and removal.** Cover finalization's unassembled-draft route too:
   select that draft's brief from its filename, not its obsolete authored slug.
   Saved matching drafts must remain accepted, without migration or field removal.
   A temporary two-change assembler copy proved this: legacy draft passes,
   omitted slug fails before and passes after, stale copied slug is overwritten,
   stale judgment hash still fails. Finalization routing was inspected, not run
   under that patch. Its missing-slug and saved-draft cases belong in leaf proof.
5. **Unasked question.** Can finalization bypass script ownership before assembly?
   Yes, through `main` above. Changing only `assemble` leaves that dependency.

## Q3: 3a, require every child target

1. **Pick, reason, cost.** Keep child coverage and let the writer choose useful
   words and repeats. `verify-network.ts` `checkPage` compares a Set of body target
   paths with sitemap children. Visitors retain access to every child. Accepted
   cost: a clumsy repeat or weak label is a writing judgment.
2. **Rejected.** 3b adds count and title-equality refusals without a downstream
   dependency. A descriptive contextual link can differ from the full page title.
3. **Evidence and authority.** `issues/closed/satellite-plan-fit/hub-child-links/`
   `hub-child-links/design.md` and `brief.md` require coverage, including updates
   and zero-child hubs. The design records A under autopilot, 2026-10-17, not an
   operator answer. Neither contract requires exact count or title text.
   `dev-render-satellite/scripts/site-package-render.ts` `packageItemsHtml`
   generates its own title-labelled child list from the sitemap. `renderPackagePage`
   inserts it separately from authored body links. `site-dist.ts` `fillSchemaPayload`
   likewise builds child schema names and URLs from the sitemap.
   Audit `link-payload-core.ts` `evaluateSiteReachability` uses target reachability,
   not child link text or multiplicity. `evaluateClientLinkPlan` counts and compares
   **client** links, not hub children. Audit `audit-core.ts` `buildPayload` includes
   rendered text in general overlap analysis, without a hub title-equality rule.
4. **Pitfalls and removal.** Remove “exactly once” and compulsory title text from
   both hub templates. Keep `hub_child_link_missing`, current repair children and
   rendered reachability. Rendered pages can already have body and generated-list
   links to one child, so body-only count enforcement would not guarantee one
   rendered occurrence. A free reachability probe accepted repeated links and
   different words, and rejected an unreached child.
5. **Unasked question.** Should the generated list alone satisfy body coverage?
   That would retire another refusal. It is outside these options and is not
   needed for 3a.

## Citation-credit carry

The carry is right. `issues/closed/claim-gate-scope/inline-claim-credit/design.md`
records A's autopilot decision and precise corrections on 2026-11-05, not operator
words. `content-weaver-contract.ts` `assertClaimBindings`, `googleForm`,
`maskProviderNames` and the digit scanner implement them. Google-form bindings
require profile credit. Other bindings name their source host even when the
provider has a profile. Heading figures still need resolved bindings and matching
non-heading credit within the section. Name masking is not a general exemption
for real figures. Preserve existing page-level Source compatibility without
offering it as new writer guidance. Updating stale text needs no new policy
question. The operator separately retired the raw-URL refusal on 2026-11-11 in
`forks/check-reduction.md` Taken.

Free probe: 4 tests passed, 0 failed, 15 assertions. Temporary source and fixtures
were deleted, including `/tmp/intended-rule-b-hi2n8ugn`. The probe changed only
assembly's draft comparison and final slug assignment in its temporary copy.
