# small-truths notes, slot A (written before reading B or C)

## Q1 #993: pick b (flatten)
- Validator has no unknown-key refusal: `manifestInputsToValidate` checks required, active variant required, and provided typed top-level optionals only. A variant-only optional moved to top-level optional is checked the same way whenever it is provided. `target_url` is already both top-level optional and variant optional in test-audit-technical-seo (duplicate). So `variants[].optional` carries no behavior today; flattening removes the field, the type gap and the test cast at once.
- Cost: per-variant descriptions merge into one description per key.
- Rejected a: adds a second walk to five sites for a field that changes no validation outcome. Rejected c: the type gap keeps inviting new scans that miss entries (the lesson case).
- Evidence: better-than-training, validate-handoff-schema.ts `manifestInputsToValidate`, `buildInputTypeMap`, `validateManifestStructure`, 2026-12-02.
- Pitfall: a skill doc or orchestrator prose reads the variant optional list as "only for this variant" guidance. Removed by keeping the key's description saying when it applies.

## Q2 #966/#991: pick d (new): one masking pass
- One function returns the config text with comment and string bodies blanked to spaces, same length. Every classifier search and the three scanners (`balancedEnd`, `hasTopLevelComma`, `enclosingBrace`) run on the masked text, and their own quote-state code is deleted. Splices still slice the original text at the same offsets. This replaces three hand-written string state machines with one that also knows comments (signpost 6a, if net lines drop; the leaf proves it by diff stat).
- #966's general mechanism (marker-based classification) has one live instance, the commented config, which this removes. A parse-the-output guard (c) guards shapes nobody has shown: close #966 under 1a with the comment instance delivered.
- Rejected a: the script is live (version-migration.md runs it with `node`) and commented config is an ordinary authored shape. Rejected b: rewriting a 1,283-line live migrator onto an AST is a large change, and consumer `node` resolution of `@babel/parser` is unproven.
- Pitfall: a value extracted from masked text loses its string content (e.g. `'self'`). Removed by a binding rule: find on masked, slice on original.

## Q3 #979: pick a (delete)
- `kit/status-lead.js` emits `generate_lead` both ways (`dataLayer.push` and `gtag('event', 'generate_lead'`), so the test's emission check reads it instead. No generator copies `kit/thank-you.astro` (grep 2026-12-02: only `generate-status-pages.mjs` targets `src/pages/thank-you.astro`).

## Q4 #985: pick a (no launch)
- Live direct callers exist: `workflow/scripts/run-variant-count-proofs.ts` and `record-mockup-bundle.ts` dispatch `design-variant-batch` by name. Adding Bash cannot break anything, so a paid launch to prove the block buys nothing. c is wrong because direct callers exist.

## Q5 #980: pick a
- The kit controller and its rule are what builders copy. The delivery fixture pages are inputs to delivery tests, not playback tests.

## Q6 #960: pick a
- Tests pass `--fixtures-root` with parent folders, so the flag stays. Root-as-fixture plus zero-case failure is about four lines per runner.

## Q7 #968: pick a
- Charting proof run 2026-12-02 (see fork Findings): default output never printed the planted error; `--diagnostic-level=error` printed it first with location; clean tree exit 0.

## Q8 #971: pick a
- Charting proof 2026-12-02: `buildReleaseCommit` with `ref: "HEAD"` on a detached checkout 40 commits back built a release whose parent is HEAD and whose tree has no `issues/`. With `ref: "main"` it failed with the `git rm` error. Cause traced: `git rm --cached` refuses entries whose staged content differs from both the working tree and HEAD.

## Q9 #976: pick a
- The stale-evidence test never runs anywhere but one machine; deleting it is deleting a false expectation (standing design), after naming the stub tests that cover the repaired cases.
