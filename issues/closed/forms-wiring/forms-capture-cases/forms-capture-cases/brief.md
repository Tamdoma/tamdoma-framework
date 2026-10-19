# Brief: forms-capture-cases

## What
The existing wiring proof (`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`) gains a read-only request boundary and three cases through its existing `--case` registration (B leaf review F1-F3):
1. Boundary: for the new cases, real Formspark GETs pass and any provider mutation is refused before it is sent. Existing cases are unchanged.
2. `real-site-repeat-empty`: a site with no `offer_slug`, whose deliverables already hold a forms.yaml with one declaration, runs a build with no form entries. Call budget `zero`.
3. `real-site-first-form-status`: a site with one form entry, a seeded ready receipt for a retained protected proof form, and no project status component or page data builds through finalize and the post-build gate, with no browser submit. Call budget `get-only`.
4. `real-site-form-marker`: a composition carrying the `{ literal: "formspark" }` marker on its form action, with the same seeded receipt, goes through the real Gate 12 and build to the post-build gate, with no browser submit. Call budget `get-only`.

## Why
forms-declaration-scope, deferred-form-action and project-status-pages need real sessions on these inputs, and no product leaf may extend proof machinery to prove itself (standing design line 10). The existing `real-landing-noform` case covers only a fresh empty run bound to an offer (`:1553-1559`). `real-site-form` always submits through Blepsis (`:1532`) and plants the final endpoint, not the marker (`lib/blueprint-fixture.ts:91-101`). The call-log shim forwards requests after logging them (`lib/fetch-call-log-shim.ts:54-61`), so it detects a write only after it happened.

## Done-criteria
1. `--case real-site-repeat-empty`, `--case real-site-first-form-status` and `--case real-site-form-marker` each run alone, and every existing case runs unchanged.
2. A synthetic provider mutation attempted inside a new case is refused before sending and fails the case by name. A GET passes.
3. Each new case records its sessions, outputs and call log. `real-site-repeat-empty` makes zero provider requests. The two form cases also record the retained form's identity and real read-back readiness (B final F2).
4. Broken case: removing the prior forms.yaml from `real-site-repeat-empty` fails that case by name.
5. The case verdicts state today's behavior and are recorded with revision, date and command, for the product leaves to change.
