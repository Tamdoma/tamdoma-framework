# Report: contact-vendor-line

Serial-solo run (plan: every wave one unit). No workers, no sub-briefs.

Base: `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a` (AKROGON_BASE, unchanged after both refreshes — `origin/main` is the base commit).
Head: `abe9efba5252d7f700640944e77591cc85664ce1`.

## Changed files

- `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` (`7ed589efe3`, committed at plan.synthesis, before product code) — adds `VENDOR_CLAUSE`/`PRIVACY_CLAUSE` constants and a `subroutineSection` slicer; create-mode render asserts both clauses inside `## Subroutine: targeted/page-kind-contact`; new repair-mode test renders the same fixture contact unit with `repair: {kind: 'paragraphs', items: [...]}` (the shape `batch-lane repair` emits) and asserts `## Subroutine: targeted/repair-paragraphs` plus the two clauses in the contact slice; file-level test pins the exact `contact_form_fact` sentence. `Test-Change:` trailer on the commit.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` (`abe9efba52`) — adds the locked rule once: one sentence after the `contact_form_fact` paragraph in the LLM Template section ("The body names no form service or provider and describes no data collection, storage or privacy handling.") and the matching bullet in the Validation checklist.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name contact-vendor-render -- bun test --isolate ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` | `abe9efba52` | `check contact-vendor-render: 0` — 3 pass, 0 fail (create + repair renders carry both clauses; fact sentence pinned) |
| `akrogon run-check --name contact-fact-value -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t "contact brief carries contact_form_fact"` | `abe9efba52` | `check contact-fact-value: 0` — 1 pass (brief `contact_form_fact` value unchanged) |
| `akrogon verify` | `abe9efba52` | `verify leaf abe9efba5252d7f700640944e77591cc85664ce1: green` |

Red-first evidence (plan.synthesis, base `66bf99d1ae`): `check contact-vendor-render: 1` (both mode renders missing the rule), `check contact-fact-sentence-break: 1` (temporary sentence truncation), `check contact-fact-value-break: 1` (temporary value edit). Temporary edits discarded; recorded in `plan.md`.

Refreshes: two `git fetch` + `git rebase origin/main` runs, before U2 and after the product commit; both no-ops (`origin/main` == `66bf99d1ae`).

## Done-criteria

1. Rule present in the rendered injected context for a contact unit in first-write mode and repair mode; absent on base — proven by `contact-vendor-render` green on head, red on base (recorded in `plan.md`).
2. `contact_form_fact` rule and brief value unchanged — proven by the same file's green run (exact-sentence assertion) and `contact-fact-value` green.

## Known limitations

- Model adherence is unproven without a paid writer run; the leaf deliberately makes none (Correction 1). `readiness.yaml` records no grant.
- `akrogon phase` note: issue artifacts written only in the registered checkout — `plan.md` and this report live under the leaf folder, not on the branch.

## Doc updates

None beyond `page-kind-contact.md` (the product). No AREA.md, index or learnings affected.
