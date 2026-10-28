# design-lane proposed final shape (round: leaf review corrections, A's autopilot pick)

Corrections to Taken, marked [corr]. Everything not listed stays as Taken.

## Q1 [corr F1]
Outcome records written before the fix stay stale. No automatic redispatch and no migration. Stated limit, in the leaf design: a consumer network already stuck at network-homepage-design re-runs `check-site-design.ts` on each package and re-enters at network-build (the reporter's recovery), or names the sites for redesign. New dispatches after the fix record and re-check current. Drop "their units redispatch".

## Q2 [corr F2, criterion only]
Done-criterion 1 becomes a sequence: (a) prep admits a plan against an existing DONE `...-plan-1` log and the emitted plan log path is new; (b) with valid directions supplied, prep admits site designs against legacy `...-<site>-1` DONE logs and every emitted site log path is new.

## Q4 [corr F3, F4: narrowed]
- Dropped: chrome brief field (no per-site chrome brief exists), "never lowers / RENDERER_VERSION target" (single scalar intent; changing it would re-target unnamed built package sites, against B-built). design-prep's intent writer is unchanged.
- Kept: when design-prep lists a site in renderer-upgrade.json at a nav_routes version and the site's chrome.json is roots-shape, design-prep migrates it in the same step (nav_routes = section roots in sitemap order, labels unchanged) and validates it with the routes rule; refusal halts naming site and field.
- #431: under B-built a re-planned built network keeps its pins, and the existing writer instruction (chrome-copy-instruction.md, Which contract applies) already says pinned sites keep roots chrome; the gate refusal is correct. The defect is that `check-chrome-set.ts` formatFailure drops the refusal reason, so the operator saw only `field=nav_routes` and hand-wrote an upgrade file. Fix: each CHROME_SET_INVALID line also carries the reason, including the resolved renderer version and its source (upgrade intent, build record, or current).

## Q6 [corr F5, F6: changed]
- Dropped: design-prep contact repair admission (no dispatch route exists; would be a new subsystem).
- Kept: contact brief fact + page-kind-contact rule (no claim of no form, sending, storing, receipt or reply).
- Added: content-verify's session copy review (write-satellite-content verify route, the step that already emits session-judged `cross_site_copy_review` paragraph repairs) receives the same fact for contact pages and lists copy contradicting it as a paragraph repair through the existing repairs.json envelope. Retained copy in any network is repaired the next time it passes content-verify (operator re-entry at content-review for already-verified networks). Stated limit: no repair without that pass.
- Done-criteria are deterministic: the contact brief and the content-verify review input for a contact page both carry the fact. No model-behavior criterion (would need a paid recorded run).

## F7
Each design carries the full text of the applicable locks (B-frozen, B-built, B-contact) verbatim and excludes the others by name.
