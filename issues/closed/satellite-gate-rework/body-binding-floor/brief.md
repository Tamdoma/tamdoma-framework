# Brief: body-binding-floor

## What

One shared check refuses a satellite page body that changed after its last review binding, wherever built output is about to be produced or approved.

1. `assemble-page.ts`'s deterministic source-to-final-body transform (client-link injection, sentinel removal, whitespace normalization that produce `finalBody`) becomes one exported pure function that `assemble` itself uses (B,C,A).
2. One shared check, taking a network and a list of site ids, recomputes each page's expected final body from the current `bodies/<slug>.body.md` through that function and returns every site and page whose result's hash differs from `generation.body_sha256` in the page's evidence draft or weave manifest entry (B,C,A).
3. `network-build` (`dev-render-satellite`) calls it for the sites it is about to render, before rendering any, and halts with one new code (name chosen by the plan) naming each site and page and `content-review` as the entry that rebinds them.
4. `assertReviewedBuilds` in `admin-satellite-approve/scripts/resolve-gate.ts` calls it for the site ids it already checks, so plain approve, `--from-recorded-intent` approve and reject's kept-set check all refuse with the same code (B,C,A).
5. content-verify's existing assembled-page check (`checkPage`, `body_hash_mismatch`) is unchanged (B,A).

## Why

Tamdoma/tamdoma-framework#347 rework, and today's route: build input hashes cover assembled `04-content/pages` and the weave manifest, never `bodies/`, and content-verify hashes the assembled page, not the body file. A `.body.md` edited after review and then built or approved renders the old assembled page with every downstream hash fresh, so the edit is lost without a signal.

## Done-criteria

1. On the fixture network built and at the gate, after one page's `bodies/<slug>.body.md` prose is edited, `network-build` halts with the new code naming that site, page and `content-review`, and leaves that network's `07-build/dist` trees and build records byte-identical (B,C,A).
2. With the same edit, plain `/satellite-approve` and `--from-recorded-intent` approve each refuse with the same code, the checkpoint gate stays pending and the ledger is byte-identical; `/satellite-reject` naming a different site refuses with the same code before recording any gate intent or changing any site state (B,C,A).
3. On the unedited fixture network, including pages whose body source carries the client-link sentinel, `network-build`, approve and reject proceed exactly as before the change (B,A).
4. `assemble-page.ts` produces byte-identical assembled pages and evidence drafts for the fixture network before and after the transform is extracted.
5. When `network-build` halts with the new code inside a blueprint dispatch, the dispatch record is finalized with outcome `blocked`, and a following `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at review-prep` is not refused for an unfinished blueprint-mode record (C,A).
