# Slot B leaf review

Reviewed 2026-11-10 at HEAD d41fd0ce3f.
These are contract findings, not an implementation review.
The operator's update-cycle exception and designer button/link threshold are taken.
I do not reopen either.

Draft root:
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/

Inventory below means network-text-inventory under that root.
Gates means network-text-gates. Repo skill paths are under .claude/skills/.

## F1. R2 weakens the existing chrome comparison

File: Inventory design.md:99, R2. Also brief.md:17, criterion 1.

Wrong: filtering each chrome entry through isRepeatable before forming groups
removes a short prose entry even when another site's short label makes the pair
forbidden. The existing rule is pairwise: either side's eligibility is sufficient.
The draft promises the existing chrome results but cannot preserve them this way.

Evidence: test-audit-satellite-network/scripts/chrome-repeat.ts
compareChromeStrings uses isRepeatable(left) OR isRepeatable(right).
Its test "checkChromeRepeat refuses a label shadowed by same-value prose in either
site order" covers this exact property.
Free probe: nav_labels:/about = "Care notes" against menu_label = "Care notes"
returns a repeat today. Applying the draft's per-entry filter returns null.

Smallest fix: preserve all relevant chrome occurrences until the existing pair
eligibility has been evaluated. State that a qualifying chrome pair reports both
writable fields, including the short prose side. Do not redefine chrome eligibility
as independent membership in the generic length-filtered set.

## F2. Adding dropped code fragments does not compare the complete sentence

Files: Inventory design.md:107-109, R6; design.md:129, evidence preservation;
brief.md:18, criterion 2.

Wrong: the old sentence projection plus a separate prose entry for the dropped
inline code does not recover the text the visitor reads. Cross-format repeats
still escape. Criterion 2 also treats short unpunctuated list items as newly
uncovered prose, although today's sentence reader already compares them without
a four-word minimum.

Evidence: write-satellite-content/scripts/verify-network.ts
inlineProse/positionedPageSentences/pageSentences.
Free probe returned:
- `Read \`the same guide\` today.` -> `Read  today`.
- `Read the same guide today.` -> `Read the same guide today`.
- `- Shared label` -> `Shared label`.
Under R6 the missing code fragment has three words and is dropped. No entry equals
the other site's complete five-word sentence. The short list item already belongs
to the old body-sentence floor, contrary to criterion 2's blanket under-four pass.

Smallest fix: define complete comparison units with inline code/formatting expanded
inside their enclosing textual unit. Preserve the old evidence projection separately
for S3. Amend criterion 2 so its new four-word threshold does not weaken list text
already covered by the existing body-sentence rule. Require the coded/plain pair
above to collide, not merely two identical isolated code spans.

## F3. The type-key proof is not the claimed completeness proof

Files: Inventory brief.md:24, criterion 8; design.md:49 and :125, R12;
readiness.yaml:6-15. This is S1.

Wrong: Record<keyof T, Declaration> covers only T's immediate keys.
HomeDisplayField is absent from R12's type list. HomeDisplay.headline and lines
remain the same top-level keys when their nested text shape changes. SitemapPage
and the nested linkPlanClientLink shape are other unguarded typed input shapes.
S1's conclusion that this empties the inventory-completeness gap is too broad.

Evidence: write-satellite-content/scripts/home-display-contract.ts
HomeDisplay/HomeDisplayField; dev-render-satellite/scripts/site-dist.ts SiteInputs
and SitemapPage. The recorded O3 probe removes top-level keys only.

New free probe imported the real HomeDisplay type, extended headline with a
`subtitle: string`, made a simulated renderer read input.headline.subtitle, and
kept the declaration object at schema_version/headline/lines only.
The same strict compiler flags plus repo type roots exited 0.
The new rendered nested field had no declaration.

Smallest fix: extend the declaration contract to the actual nested text-bearing
shapes, including HomeDisplayField and SitemapPage, or use a typed recursive
boundary that covers those shapes. Demonstrate a missing nested declaration as
well as a missing top-level declaration. Scope criterion 8 honestly: type keys
alone do not prove arbitrary HTML attributes or renderer expressions are collected.
Update readiness.yaml's proof and limit rather than treating O3 as that proof.

## F4. The live-site criterion contradicts its update exception

File: Inventory brief.md:21, criterion 5; design.md:101, R4.

Wrong: criterion 5 first forbids every finding/repair on live, handed_off and
tearing_down sites "with or without an update cycle", then requires findings on
cycle-written pages of those same sites. Both clauses cannot be true.
R4 also writes its carrier predicate as writer AND writable OR cycle-pages AND
written-page, leaving the second branch apparently available to plan-owned text.

Evidence: the leaf's own C10/R9 and closing-pass Taken Q6/C10 authorize only the
cycle-written pages on an otherwise read-only site. B9 still forbids plan carriers.

Smallest fix: state the no-cycle/site-field prohibition, then the explicit
cycle-page exception. Write R4 as owner = writer AND (site writable OR eligible
cycle page). This resolves the contradiction without changing the taken exception.

## F5. R8 can exempt every heading from its own comparison

File: Inventory design.md:121, R8.

Wrong: R8 lists "the page's own headings" as marks and says a mark exempts a unit
of that page. Applied to heading entries, each heading marks itself and disappears
from R2. Existing behavior is deliberately narrower.

Evidence: VERIFY collectPageCopy adds headings to exemptNorms for sentence input.
VERIFY headingRepeatFindings checks only section_root_titles as heading exemptions.
The existing heading floor would be lost if the common exempt flag uses R8 as written.

Smallest fix: declare exemption applicability by role as well as source/field.
Retain the existing heading-only section-root exception and the sentence-only
heading/title marks. Do not copy the sentence exemption set onto heading entries.

## F6. R8 denies existing display-field claim support

File: Inventory design.md:121, R8.

Wrong: it explicitly groups home display with sources that carry no marks and
therefore get no exemption. Display fields already carry claims for their own text.
This contradicts the chosen reuse of bound claims where the source carries them.

Evidence: write-satellite-content/scripts/home-display-contract.ts
HomeDisplayField/parseDisplayField; content-weaver-contract.ts
assertFieldClaimCoverage; home-display.ts homeDisplayFieldErrors.
Each field has its own claims array and existing dossier validation.
closing-pass Taken Q4/C8 permits an existing bound mark on the exact source unit.

Smallest fix: reuse validated headline/line claims for their exact matched units.
Keep metadata, package and alt fields without applicable source marks unexempt.
Name the existing validator/result being consumed, rather than adding a new
exemption format or treating any claim-shaped object as valid.

## F7. R7 guesses source ownership from text equality

File: Inventory design.md:120, R7; brief.md:20, criterion 4.

Wrong: any package literal equal to one of its own site's plan values becomes
plan-owned. Every site has a Contact title. An independently authored designer H2
"Contact" consequently becomes immune on every site, even though criterion 4
requires a writer-owned heading matching another site's planned title to fail.
The handoff exception relaxes button/link text, not heading ownership.

Evidence: dev-render-satellite/scripts/site-package-render.ts
expandPackageBindings gives real plan bindings an identifiable origin.
PACKAGE checkContactForm and the drawn profile identify actual plan-provided
form-label slots. Neither establishes that an arbitrary matching H2 is plan-made.
Taken B9 distinguishes writer-owned collisions from plan-owned input.

Smallest fix: retain plan ownership for known bindings and specifically identified
plan-provided slots. Equality with a site's plan value alone must not promote
an unrelated package literal to plan ownership. Add the Contact H2 counterexample
to the observable ownership criterion.

## F8. The persisted request defeats the promised one-side repair

Files: Gates brief.md:21, criterion 5; design.md:71, G4 and :89, request consumer.
Owned surfaces currently omit design-prep.ts.

Wrong: the build can write a request for the package side of a body/package
collision. If the operator repairs the body side and re-enters at content-review,
the normal forward pipeline reaches homepage-design. The unconsumed request
still causes a package repair although the repeat is already gone.
The design explicitly admits this cost, while criterion 5 promises no repair on
the other side. This is not just an obsolete report sitting unused on disk.

Evidence: BLUEPRINT Workflow runs content-review -> content-verify -> photo-gate ->
homepage-design -> build. design-satellite-homepage/scripts/design-prep.ts checks
an unconsumed reviewRequest and sets repair from its reasons without recomparing
that request's text finding. isConsumed does not check whether the repeat remains.

Smallest fix: either own the narrow design-prep request-consumption change that
revalidates text-repeat reasons before dispatch, preserving unrelated reasons and
the allowance, or narrow criterion 5 and explicitly give up the no-obsolete-repair
promise. Do not leave the implementer to reconcile it outside owned surfaces.
If the promise is kept, prove the body-first mixed-source repair through the
normal re-entry path, not only a direct second call to renderSites.

## F9. The CSS rule leaves variable-produced words undecided

Files: Gates brief.md:24, criterion 8; design.md:81-83, CSS rule; design.md:72, G5.
This bears on S4.

Wrong: the design enumerates literal string words and attr(), but says nothing
about var() values. For example:
`--caption: "The same written sentence"; content: var(--caption);`
The content value has neither a string literal nor attr(), yet produces words
outside the collector. This retains the bypass class the new refusal is meant
to remove. "How values are read, including escapes" does not settle this behavior.

Evidence: PACKAGE validateSitePackage/checkSafety currently does not establish a
resolved CSS-content contract. C12 and criterion 8 require refusing word-producing
content, not just the two named syntactic forms.

Smallest fix: explicitly reject unresolved/variable-driven content or resolve its
value before deciding. Keep the taken glyph and counter cases. Apply the same
function at save, build and review-prep, including saved packages on frozen pins.
No separate scanner or renderer regeneration is needed.

## F10. A single-package CSS failure does not fit the gate's finding type

Files: Gates design.md:68-72, G1/G3/G5; Gates brief.md:18 and :24.

Wrong: G1 defines every finding as a RepeatGroup with at least two sites, and G3
requires both sites and the other holders. G5 adds a CSS violation as a design
finding. A single package can violate CSS content without a repeat or a second
site. The consumed RepeatGroup interface cannot represent that case honestly.

Evidence: Inventory design.md Literal interface requires a multi-site group;
Gates criterion 8 independently refuses a package with word-producing CSS.
PACKAGE validateSitePackage returns per-package SitePackageViolation records.

Smallest fix: name a separate single-source package-violation diagnostic in the
gate, using the same owner route/request path. Keep the two-site report contract
for repeat findings. Do not fabricate another holder or misclassify CSS as an
unreadable source. List this report variant as settled, not an implementation guess.

## F11. Required build sources need target context that G1 forbids passing

File: Gates design.md:68-69, G1/G2.

Wrong: G1 says there is no site list from the caller. G2 requires every consumed
source for each site this run builds/prepares, but permits missing late sources
on other unbuilt sites. An explicit subset build's selected targets exist in
renderSites; the gate cannot reconstruct that selection from network state alone.

Evidence: BUILD renderSites sets targets = siteIds ?? affectedSites(ledger, config).
Two calls on identical network state can select different --sites lists.
The collector's site modes do not encode that call-specific target selection.

Smallest fix: pass selected build/review targets as required-source context,
never as comparison membership. The compared universe remains the whole network.
State this distinction in the gate interface and test an unbuilt targeted site
versus an unbuilt untargeted peer on the same network state.

## S1-S5 disposition and files without an independent finding

- S1: disagreement F3. The recorded top-level-key experiment is insufficient.
- S2: no independent disagreement with lane-restricted repair dispatch. F8 concerns
  the persisted request's later consumer, not permission to auto-route another lane.
- S3: no independent disagreement with preserving collectCopyEvidence, its old
  projection and its old peer set. F2 requires a complete comparison projection
  alongside it, not changing accepted evidence bytes. The byte-preservation
  criterion still needs the leaf's actual command-boundary proof.
- S4: save/build/review-prep reuse is the right placement. F9-F10 leave the CSS
  predicate and its failure representation incomplete.
- S5: no independent disagreement found after tracing the named skillSourceTree
  pin to design-create-components and the proposed ownership. This does not
  authorize changing recordings. The free fixture metadata probe below is narrow.

Inventory brief.md, design.md and readiness.yaml have the findings identified above.
Gates brief.md and design.md have the findings identified above.
Gates readiness.yaml: no independent disagreement. It states the limitations of
its base-suite and stylesheet observations rather than claiming the new code works.

## Probes and limits

P1. Inline Bun probe imported the existing compareChromeStrings/isRepeatable and
pageSentences functions. Results are recorded in F1/F2. It wrote no files.
An existing AJV unknown-uri-format warning was printed during imports.

P2. Strict tsc probe imported the real HomeDisplay type and added a nested rendered
subtitle while retaining only its parent declarations. Exit 0, as recorded in F3.
Used the repo's installed tsc with strict/bundler/ES2022/skipLibCheck flags and repo
Bun type roots. The temporary folder /tmp/ndv-review-types-_7qi43u1 was deleted,
and absence was checked. No checkout file was changed by the probe.

P3. Read-only Bun inventory of the four fixture sites' page frontmatter found
zero cross-site repeated meta descriptions of four normalized words or more.
This supplies no full-collector or all-recordings proof, but I found no metadata
counterexample to the no-recording-change premise in that fixture.

No implementation tests or full merge gate were run for these unimplemented drafts.
No paid call, outside call, network, agent or git write. Only leaf-review-B.md was
written in the repo; scratch drafts were not edited.
