# Brief: internal-gate-function

## What
Two dev-build-astro internal gates stop halting on form:
- The mockup fidelity gate (fidelity-gate.md:55, 60). Today it halts on an exact class string, attribute or element order, or verbatim wording mismatch.
- The pre-page gate check 8 (pre-page-gate.md:69). Today it halts on structured-entry markers.

Each becomes a functional check plus review findings:
- The fidelity gate blocks when a mockup section, its content or its interactive or data binding is missing from the component.
- Pre-page check 8 blocks when a composition-driven page's data lacks the sections and content its composition declares.
- Form differences become findings for the rendered review.

## Why
#172 and the standing lens: these gates stop correct builds over form (a reordered class string, a paraphrase that keeps meaning, a missing `parseStatus` marker) and send them back for hand repair. Their real purpose is to catch lost sections, content and bindings.

## Done-criteria
1. A component that matches the mockup in sections, content and bindings but differs in class string order or attribute order passes the fidelity gate. The difference is recorded as a review finding.
2. A component missing a mockup section, its content or its binding fails the fidelity gate with a named reason.
3. A composition-driven page whose data carries every declared section and its content passes pre-page check 8, even when it lacks the structured-entry markers. The missing markers are recorded as a review finding.
4. A composition-driven page whose data is missing a declared section fails pre-page check 8 with the page and section named.
5. One real dev-build-astro component-build run and one real page-assembly-prep run, on fixtures with only form differences, each finish their gate with a non-blocking review finding instead of a fix or HALT. Those recordings replay through the real fidelity and pre-page checks in a blocking check. (B)
