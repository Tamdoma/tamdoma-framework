# Brief: formspark-build-wiring

## What
Make every form-wiring blueprint get its Formspark forms from the build instead of from operator-typed IDs:
- A new `dev-build-astro` prep subroutine `prep/forms-provision` reads `/.spec/shared/business/goals/conversion.md` (and each bound offer's campaign brief), decides the form list with keys, `Client - Where - What` name parts and recipients, checks it against the forms the build renders, and runs `bun run integration formspark provision`. It halts once with the full list when the command reports problems or pending pastes.
- `forms/formspark` takes a form key and wires that key's `ready` receipt entry (form ID and Botpoison public key), refusing anything else.
- `forms-config` and `validation/form-integration` match each rendered form by route plus action, then trace its declared `form_key` to that key's receipt entry. (A,B)
- Every `form-access-key.txt` reference is removed, including the requirement that a form intake file exist during info gathering or offer reservation: the advertising-landing-page blueprint, offer reservation and its `form_intake_path` input, page assembly, forms declaration, the deploy join-prep check, the handoff schema expectations and their fixtures. A first build reaches prep without a preexisting receipt. (A,B)
- The local-business, national-brand and ecommerce website blueprints and the global template run the same prep step.

Consumes from formspark-integration (blocked-by): the `formspark provision` command, its input shape, exit statuses and summary, and the receipt `/.spec/shared/business/integrations/formspark.yaml` (`formspark-receipt-v1`).

## Why
The operator currently creates forms by hand and types IDs into intake files, and the website blueprints have no form-ID source at all. This leaf makes the build decide, create and wire forms through the integration while keeping per-offer isolation and the existing single writer of forms.yaml.

## Done-criteria
1. A real dispatch of each blueprint's form-bearing build path (advertising landing page unbound, advertising landing page bound to an offer on a static hub and on an EmDash hub, local-business, national-brand, ecommerce, global template) on a fixture consumer project wires each rendered form to its own `ready` receipt entry, and `validation/form-integration` passes its provenance check with protected delivery WARN.
2. A no-form fixture build makes zero Formspark API calls and writes no receipt.
3. A two-offer build gives each offer its own forms and keys; neither offer's pages reference the other's form ID; rerunning the build makes no POST.
4. A build whose list includes a new key stops in prep before any page batch, naming the paste for the new form, and wires nothing to it. An unclear purpose, a missing recipient in conversion.md, or a rendered form with no listed purpose stops the build before any POST, with all such problems listed together.
5. A built protected page submits a labeled test ("TAMDOMA VALIDATION TEST — ignore") through headless Chromium to a retained fixture and Formspark answers with `formspark-status: ok`.
6. No live path under `.claude/` or `integrations/` reads, writes or names `form-access-key.txt`. The forms validator accepts one form ID shared by several routes, and rejects a rendered form with no entry for its route and action, an entry whose form ID differs from its key's receipt entry, whose owner differs from the page's scope, whose workspace is unrecorded, or whose entry is not `ready`. (A,B)
7. The build's final report lists each form's recipients as "confirmation unknown" from the provision result and reports protected delivery as WARN without retrying to clear it. (A,B)
