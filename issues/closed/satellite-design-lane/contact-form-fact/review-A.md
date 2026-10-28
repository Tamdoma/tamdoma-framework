# Review A: contact-form-fact

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`
Reviewed head: `c0e5532e038e6285f6db10c3a574ff71b720e87b` (2 commits: tests `2674b2ff6`, product `c0e5532e0`)
Diff: 5 files, +60, zero deletions.

## Criterion-by-criterion

1. **Contact brief states the fact; no other kind carries it.** `briefJson` emits `contact_form_fact` on `fields.page_kind === 'contact'` — the single emission point covering first-build, new_article and refresh paths; schema declares the string so `additionalProperties:false` holds. The C1 test runs the real `prepare-briefs.main` on a tmp fixture (contact + about + article + auto-home), asserts the literal sentence on contact, absence on three other kinds, and schema validity on all four. Presence red shown at plan (`Received: undefined`), absence side broken under a deliberate all-kinds emission (`check-c1-break-allkinds-1793130673247-624301.log`). Green on head (`check-c1-contact-fact-1793130840225-630603.log`, 35 pass).
2. **Contact instruction states the rule.** `page-kind-contact.md` names the field in inputs, states the fact and the never-claim rule in the LLM Template, and adds the matching `## Validation` line. The C2 test asserts the field name, a prohibition verb, and each forbidden claim word. Red at plan (`check-c2-contact-instruction-1793130678783-624535.log`), green on head (`check-c2-contact-instruction-1793130841129-630705.log`, including the pre-existing live-prep context test which exercises the injected subroutine end to end).
3. **`SITE_PACKAGE_CONTACT_FORM` unchanged.** `git diff --quiet <base> -- site-design.ts` exit 0 (`check-c3-site-design-unchanged-1793130836133-630414.log`); zero leaf changes under `_shared/libraries/`.

## Contracts and consumers

- `repairBrief` (verify-network.ts) spreads the stored prep brief — the field flows to contact repair briefs verbatim; confirmed in source, no change needed, matching plan D4.
- `finalize-network`, `assemble-page`, `update-units` read named brief keys only; no consumer whitelists the brief key set, so the new optional property cannot break a reader. `assemble-page`'s `validateBriefSchema` compiles the same updated schema.
- `context-build.ts` splices the brief file verbatim into `## Unit brief:` and `page-kind-contact.md` into `## Subroutine:` — writer sees both without machinery.
- The fact string ("messages are not delivered") does not match the `contact-no-reply` ban patterns (`/no.?reply/i` etc.); the existing live test still passes.
- Design locks respected: forward fix only, no repair lane, no endpoint, no form removal; `contact_pair` untouched.
- Recorded briefs under `.claude/hooks/tests/fixtures/` lack the field — harmless, the field is optional and they are inputs, not produced artifacts.

## Checks

`akrogon verify` on `c0e5532e0` → `verify leaf c0e5532e0...: green` (all `checks` incl. `cheap`).

Outside-diff red handled at implement: `site-design.test.ts` "contact rule … action allowed" fails identically at base `4d6c1ff7` (stale test vs `773deea1a`'s action rejection); filed Tamdoma/tamdoma-framework#447. Not a leaf defect — the leaf touches no file in `_shared/libraries/` and no criterion depends on it.

## Docs

`page-kind-contact.md` is the behavior change itself; no other doc enumerates brief fields. SKILL.md's subroutine table line ("Generate contact page body Markdown without a body-link host") stays accurate.

## Findings

None at Fix level. No Nits recorded: the C2 keyword assertions cover each prohibited claim individually, and stricter phrasing checks would be prose-fragility, not correctness.

## Verdict

ready
