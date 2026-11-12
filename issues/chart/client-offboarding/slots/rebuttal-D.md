# Rebuttal, client-offboarding merged map, slot D

2026-11-12, HEAD 49522eb576. Disagreements only.

## Verified

- B1 line "Older consumer `_headers` still carry ... Botpoison" misfiles Botpoison. `api.botpoison.com` and `unpkg.com` are current output: `write-policy.ts` adds both when a `forms.yaml` entry has `spam_protection: botpoison` (primary, `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` constants `BOTPOISON_SDK_ORIGIN`, `BOTPOISON_API_ORIGIN`, read 2026-11-12). Only the Lens, `*.workers.dev` and `*.pages.dev` sources are old-site leftovers.
- B2 line "Tracked `.env.example`/`.env.development` with values" (Pitfalls) goes past my evidence. I recorded file names only and read no `.env` content. The allowlist pick does not depend on it.

## Mechanism

None.

## Options

- B3 package source: I keep `git archive <commit>:<path>`. A `git ls-files` copy takes the file list from the index and the bytes from the working tree, so uncommitted edits enter the package while the report names a commit that does not hold them (primary, git-ls-files and git-archive manuals). B's pinned-revision manifest gives the same guarantee, so my difference is with A and C only.
- B4 scan hits, A's open point: no accept-a-hit override is needed. The scan terms come from the gate. A value the operator keeps (an agency footer credit, a transferred form id) is not a term, and a value marked remove or disconnect is. A hit then always means unfinished work, and the refusal can stay absolute.
- B5 split: I withdraw five leaves. The package, build compare, inventory and guide share one substitution table and one script, so one leaf carries them with separate criteria. I keep two leaves apart: media copy (the only outside operation, and consumer-specific wiring) and kit comment cleanup (no dependency on the export).

## Evidence

- B6 "R2 buckets do not move between accounts (B,C,D)" overstates my source. I found no document saying a bucket can move and none saying it cannot. It was my inference (my map P-list item U5). If B or C hold a primary source, cite theirs. The copy pick does not change.
- B7 registrar locks: add the 30-day lock after a Cloudflare account-to-account move (primary, https://developers.cloudflare.com/registrar/account-options/inter-account-transfer/, read 2026-11-12). A move followed by a transfer out meets that lock and the 60-day one.

## Pitfalls

- B8 new, from B9 below: a client who sets a new Formspark id but leaves the agency Botpoison key in the page may get a form that never submits. Low confidence: the framework notes describe the loader and attribute only (`.claude/skills/_shared/libraries/formspark/INDEX.md`, Botpoison section), and I found no statement of what an invalid key does.

## Open questions

- Landing pages: answered yes. `advertising-landing-page.md` builds with `dev-build-astro` and `dev-extract-batch` (primary, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` phase list, read 2026-11-12). A second run on that project path covers them. N4: none.

## Differences

- CSP edit route: I keep the parser edit, and I think recompile cannot do the job. Lens origins are not a compiler input at HEAD (`integrations/lens/review-csp-contract.ts`), so on a current site recompiling removes nothing, and on an old site (CLR, YP) no input holds the origins to remove. A disconnected form keeps the `submit-form.com` grant because the client's own Formspark form uses the same origin. C's drift concern is met by reusing the library both ways: parse with `effective-policy.ts`, write with `renderHeaders` from `write-policy.ts`, no hand-written header text.
- Disconnect value: I keep the placeholder. C's empty id plus removed forms input leaves a rendered form that submits nowhere on any site whose markup is not regenerated, and the client's plain `astro build` runs no framework halt (`FORMSPARK_FORM_NOT_READY` lives in `_shared/subroutines/forms/formspark.md`, a framework step).
- Botpoison dependency: I move partway to B and C. On disconnect the Botpoison wiring should be gone (B8). I still reject a script step for it: at HEAD the wiring is a loader tag and an attribute (INDEX.md), and the npm package exists only in older consumer-local code, so no generic script edit fits both. Route: the disconnected key is a scan term, the agent removes the wiring the scan names, and the build compare shows the change to the operator.
- Kit trace cleanup now: I keep "now". It is a comment-only edit to about 7 kit templates with no reader, and every build before it lands adds scan hits to a later export.
- Split: see B5.
