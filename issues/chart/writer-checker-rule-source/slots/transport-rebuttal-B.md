# Transport rebuttal B

## 1. A's static/code split

Disagreement with the split: none. A single statically injected Markdown file
can own prose with no code-derived values. DISPLAY_COPY_RULE need not remain
an otherwise-unused TypeScript constant. Delete that copy and its equality
assertions when the Markdown becomes the owner. The same applies to P6 prose.
The file must actually reach each relevant writer through existing injection;
a document reference alone does not establish delivery.

Evidence: context-build.ts `buildContext` already reads kit/contracts/libraries
into the rendered context. My chrome repair probe established the difference
between a reference and injected contents. No new generator is needed for
static prose. Code-derived bounds/lists still come from their actual owner.

One separate merged line is wrong:

> B's objection to 1a: no brief exists for ... the design routes

I did not claim that. Design already has YAML specs. In
`design-satellite-homepage/scripts/design-prep.ts`, `siteSpecRel`,
`networkPlanSpecRel`, `siteHandoff`, `planHandoff` and `writeSpec` establish
those artifacts. `subroutines/units/site-design.md`, Inputs, tells the writer
to read its spec. The missing create briefs are chrome and display.
Correct that attribution and the resulting cost argument for design.

## 2. Smallest computed-value selection

Use a local `const computedRuleSections: string[]` inside
`_shared/scripts/context-build.ts` `buildContext`, after its existing
`selected` documents and `routeName` are resolved.

Populate it with explicit guarded appends for the known consumers, using
existing `skillName` and `selected` values. For example, chrome bounds apply
to satellite prep or a selected repair-chrome document; site-package rules
apply to a selected site-design or site-design-repair document. Each branch
runs once even when both design documents are selected.

Import the existing owner exports: MAX_LABEL_LENGTH from chrome-copy.ts and
sitePackageRules from site-design.ts. A printed fact names the bound; static
prose refers to that fact instead of restating its number.

No new frontmatter key, renderer-name lookup table, callback registration or
registry is needed. The declaration lives in buildContext, not skill metadata.
`selected` already expresses direct and batch document selection, and Log facts
already demonstrates computed inclusion in that same function.

The merged objection that a domain import necessarily violates “no new
machinery” is too broad. It adds a call to existing orchestration, not a rule
language or a second contract framework.

## 3. P2 as a prerequisite

A mandatory P2-before-P3/P4/P6 order is unnecessary.

- P3 can attach selected remedies once in verify-network.ts `main`, after
  `repairBrief` returns and before page-schema validation and output staging.
  That covers copied/synthesized page bases and the early chrome/display
  returns without inserting the same field into multiple constructors.
- P4's computed chrome bounds use the context path and chrome owner, not page
  brief construction.
- P6's shared prose uses static context injection, not page brief construction.

Evidence: the inspected `repairBrief` branches return to one composition loop
in `main`; buildContext independently selects instruction documents.

Each leaf must name that integration point and preserve its contract when P2
lands. Sharing a filename is not a dependency. If a later design instead adds
new per-page facts to both base constructors, that particular change may need
P2 or a shared projection. It is not a reason to block all three leaves now.

## 4. Finding-code count

The merged line “ITEM_KIND holds 52 codes, not 53” is wrong at the inspected
HEAD d41fd0ce3f062f52158fe65d0539473eee82e8c5.

My scope-fork extraction counted 53 entries in verify-network.ts ITEM_KIND,
including home_display_invalid and display_link_forbidden. The probe printed
the full declaration and count. Its writer-document search independently
identified claim_bindings_missing and generation_missing as the two absent
literal names. See scope-B E7 and its Verification record.

Use 53 for that declaration. If 52 means a subset, name the excluded code and
the reason rather than present it as the declaration's entry count.

No new source reads, probes, temporary folders or paid calls were needed for
this rebuttal. Evidence above is the already-inspected code and prior probes.
