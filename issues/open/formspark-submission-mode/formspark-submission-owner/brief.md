# Brief: formspark-submission-owner

## What
A generated Formspark form has exactly one submission owner. Static mode submits natively; AJAX mode submits through one fetch handler. When `spam_protection: botpoison` is declared, static mode binds the Botpoison SDK declaratively and carries no custom submit handler, and AJAX mode generates the challenge explicitly, posts `_botpoison` in the body, and carries no SDK auto-submit attribute. Forms without declared protection keep their mode's plain behaviour with no challenge dependency. The form-integration validator fails a form that carries both the SDK binding and a Formspark submit handler, and defines evidence per transport without depending on the `X-Formspark-Status` header.

## Why
The Botpoison SDK resolves its challenge and then calls the native `HTMLFormElement.prototype.submit`, which no `preventDefault` in our handler can cancel. Our recipe applies the SDK binding in both modes, so AJAX forms submit twice and redirect to submitted.formspark.io (GitHub Tamdoma/tamdoma-framework#17).

## Done-criteria
1. `_shared/libraries/formspark/INDEX.md` rule `botpoison` (:93-115) states the two protected modes as alternatives with one owner each and the exact markup of each, and states that an undeclared `spam_protection` adds nothing; rule `status-header` (:117-133) states that browser success must not depend on `X-Formspark-Status` being readable, an unexposed header is unavailable evidence, and direct HTTP evidence follows its own contract; AJAX evidence is one request, response status, inline success state; static evidence is navigation to the provider confirmation page.
2. `_shared/subroutines/forms/formspark.md` Step 3 applies the SDK binding only when mode is static and protection is declared, and the explicit challenge only when mode is ajax and protection is declared; `_shared/schemas/forms-config.md` gains no new field.
3. `_shared/subroutines/validation/form-integration.md` gains a blocking check `MIXED_SUBMISSION_OWNER` that fails a form carrying both the SDK data attribute and a submit handler posting to Formspark, with file and line; PASS conditions (:172-183) distinguish "UI flow verified" from "delivery unverified"; the no-live-probe rule (:78-108) stays.
4. Playwright (headless Chromium, trace on, no video, consumer dev dependency) fixtures for all four mode and protection combinations with the SDK stubbed and the network intercepted: AJAX success sends exactly one request with the header absent from the response and no navigation; AJAX challenge failure and HTTP failure restore the UI and send no second request; a double click sends one request; static mode navigates exactly once; unprotected fixtures never load the SDK. A mixed-markup fixture fails the validator (negative test).
5. `bun run hooks:parity && bun run contracts:verify` pass.

