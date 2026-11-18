# Rebuttal D: installed-site-recovery

Slot D, head `def6a2465a`, read 2026-11-18. Disagreements and changed picks only.

## Corrections to my own map

- **#680.** B is right and my map was wrong. `advance-phase.ts:886-891` closes an ordinary phase when each failed record is superseded or `recordExcusedByAcceptance` (`:228-231`). My "acceptance calls the checked advance" pick is withdrawn. See Q4.
- **#684.** I withdraw "adopt inside promotion". The path drops the workspace, so `original_path` is not derivable, and lock 5a allows a state write only where it is. I join B and C: a checked recovery command, named by the refusal.
- **#677.** I withdraw "build route installs build-origin itself". See Q3.

## Where the merge misstates the code

- **"`migrate-to-baseline.js` has no build-origin step" (C).** The script already knows the helper: `migrate-to-baseline.js:229` lists `build-origin` in `HELPER_SPEC_NAMES` and `:230-231` rewrite its import form. What it lacks is installing the file when absent, and its preflight halts on unrecognized shapes (`:424-438`). The leaf is "widen preflight and add the install", not "new step from nothing".
- **Leaves line says D joins #678 and #680.** With #680 reduced to a doc and output fix (Q4), I now keep them apart. #680 no longer touches the tuple writers.

## Q1. Foreign rule with the same source as a region rule

- Identical target: **allowed**. The region is placed above foreign rules and Cloudflare applies the top-most rule, so the foreign line is dead and harmless. Refusing would force an edit to a client-owned line, which 5a tells the writer to keep.
- Different target: **refused at emission, naming both lines**. I reject B's "record for map review". The region wins silently on deploy, so a recorded note changes live behavior of a client rule before anyone reads it. The approved map is already frozen at `redirect-map-review`. A refusal sends the operator back there with the two lines, which is the one place that decision is made.
- Caveat for the leaf: a foreign splat is never "same source". The whole-file duplicate check must compare exact source strings only.

## Q3. Who still runs a gated build on a pre-build-origin site

After Q2 removes the extension, the remaining callers are:

- `local-business-website.md:221,235`
- `national-brand-website.md:210,224`
- `ecommerce-website.md:210,224`
- `advertising-landing-page.md:180,194`

Each of these walks runs `phases/setup` first (`data-extraction-prep` at `local-business-website.md:165`, `national-brand-website.md:160`, `ecommerce-website.md:160`, and `offer-data-extraction-prep` at `advertising-landing-page.md:134`). On an existing project `setup.md:52-54` ends the entry and writes nothing. So an old site re-entered at `wireframing-prep`, or an old hub taking a new landing offer, reaches the gates with no build record. The leaf does not shrink to a string.

Pick: **migrate-to-baseline step** (C). It is the existing owner of project-file migration (`version-migration.md:49-52`) and already parses the helper bindings. A build-time install would be a second writer of `astro.config.mjs`. A separate recovery command (B) duplicates the migrator's preflight. The refusal at `verification-gates.ts:313` names the migration command. Page-map gates keep the recorded skip.

## Q4. Which close path for #680

Neither path as written does all three things.

- Bare `advance-phase.ts --from`: runs the step commit (`:951-957,1009-1016`). It does not run route-bound gates (`:655-658,669`), and the file has no promotion call at all.
- `recheck-completion.ts`: goes through `completeDispatch`, which owns gates, promotion (`posttool-core.ts:258-274`) and commit. Today it re-blocks, because `skill-completion.ts:338-340` skips gates on any log failure and `:372-376,388` excuses only gate-produced findings.

Pick: **C's option**. Make completion excuse accepted-current log residue, then acceptance prints the recheck command. Reason: the #684 run shows `seo-analysis` in `technical-seo-audit` promotes at completion (`technical-seo-audit.md:73`). Closing such a phase through the bare advance would skip promotion and the next blueprint finds no pack. B's option is right only for phases with no route-bound gates and no shared output, which the caller cannot tell. One path that is always complete beats two with a rule for choosing.

Then fix `advance-phase.ts:3-5` so the header matches what `:873-895` does.

## Q6. Plan under `user/`, and `consumers:`

- Nothing breaks. Readers of `execution_plan_path` are three files: `technical-seo-fix.md`, `test-verify/SKILL.md:327` and `remediation-coverage.md:35-43`. The last reads the path from the apply handoff's inputs and treats the plan as a plain file. No manifest gives it a `path_class`, and `apply-change` has `required: []`. The seed's run used `user/` and Phase 3 worked. The only edits are blueprint text: `technical-seo-fix.md:94,137` and `consumer_artifact_dir` at `:127`.
- `consumers:` readers: none. A grep of `.claude` for files naming both `consumers` and `promotion` returns `shared-promotion.ts` (`:327` seeds `[]`, `:433` carries it), the blueprint text, one reference-pack `promotion.yaml`, and unrelated prose. No code or doc reads the field. I keep "delete the append" and reject C's new script and B's scoped operation: both build a writer for a value with no reader.

## Still rejected

- Dropping the `agentId` condition for every caller (A, E). `matchDeclaredOutputWindow` matches by path only (`hook-state-tracking.ts:2564-2566`), so the main session could write into a live forked worker's window.
