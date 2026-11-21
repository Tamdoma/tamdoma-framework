# Brief: redesign-carries-reason

## What

design-prep.ts carries a redesign's reasons into the unit it emits, and the site-design unit is told what a redesign means. A request naming a site also gives `operator_reasons[<site>]`; prep puts that text into a `redesign` object in the spec of every operator-named unit, adds the pending gate reasons it already reads and the replaced revision when a saved package exists, gives every fresh unit over a saved package a `redesign` object, names the unit a redesign in its objective, and refuses a named site with no reason. units/site-design.md says the saved package is being replaced and the new one resolves every reason. The runbook and SKILL.md name the request file and both fields.

## Why

An operator-named redesign today emits the generic create objective with no reason, and prep consumes any pending gate request without passing its reasons on, so the designer kept the saved package and the same look-alike logo came back at the next gate (Tamdoma/tamdoma-framework#726). Each occurrence cost a full design, build, review and gate round; the operator had to append the reason to the handoff by hand.

## Done-criteria

1. A request naming a packaged site with `operator_reasons[<site>]` makes prep emit a unit whose spec carries `redesign` holding the replaced revision, the operator's text, the pending `design-review-request.json` reasons that survive the existing dead-reason filter, and that site's `homepage-design-blocked.json` reasons at the package's current revision; its objective names a redesign of that revision; `check-design-instructions.ts --spec` accepts the spec. Proof: own test, failing on main first.
2. A blocked row for the site at an earlier revision is not carried. Proof: own test, turning red under one deliberate break (dropping the revision filter). [corrected: B D4]
3. A request naming a site whose request is not yet consumed for that site with no `operator_reasons` entry, with a blank entry, with a non-object `operator_reasons`, or with a key outside `operator_named_sites` refuses `DESIGN_REQUEST_INVALID` naming the site or field and emits no unit; a request already consumed for a site needs no reason for it. Proof: own test, failing on main first. [corrected: B D3]
4. A fresh unit over a saved package whose plan inputs moved carries `redesign` with the replaced revision and no operator text; an operator-named site with no saved package gets a unit whose `redesign` carries the operator's text and no replaced revision; an unnamed create unit and a repair unit carry no `redesign`. [corrected: B D5] Proof: own test.
5. After `operator_reasons` is edited and prep reruns before the unit's run finished, the spec carries the new reason; a byte-identical rerun rewrites neither the handoff nor the spec. [corrected: C 2, reasons live only in the spec] Proof: own test, failing on main first.
6. units/site-design.md tells the worker that whenever `redesign` is present the new package resolves every listed reason, and that a replaced revision means the saved package in `output_dir` is being replaced and is read only to see what failed; [corrected: B final D1] `check-design-instructions.ts --check-subroutines` passes. Proof: the reviewing seat reads the text; the check runs in the leaf's tests. Unproven: that the text changes what the designer does.
7. The runbook's homepage-design row and SKILL.md name `00-network/homepage-design-request.json` with `operator_named_sites` and `operator_reasons`. Proof: the reviewing seat reads the text.
