# Plan: mockup-content-closes

Leaf L1 of fork `mockup-content-evidence` (#708). A mockup `applied_content` closure is checked under two roots: the rendered mockup under `--deliverable-dir`, the writer file under `--content-dir`. Base `AKROGON_BASE` 6e5e75854. Tests committed at 1719ef6b7, before any product code.

## Read first

- `integrations/lens/closure-proof.ts` (parser, E4 `assertContentPathCoverage`, `verifyEditEvidence`, `authorizeClosure`, `closureEvidencePaths`)
- `integrations/lens/commands/closure-proof-input.ts` (`loadObservedContent`, `assertContained`, `requireDeliverableRoot`)
- `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/verify-closures.ts`
- `integrations/tests/lens-closure-proof.test.ts`, `integrations/tests/lens-verify-closures.test.ts` (committed criterion tests)
- `.claude/skills/design-create-mockup/test/refine-fixtures/two-round-baseline/` (`deliverable/final.html`, `deliverable/_applied-annotations.json`, `content/homepage.md`, `snapshots/round-1.json`)
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, `verify-closures.md`, `data/lens-connector-handoff.schema.json`
- `integrations/lens/README.md` lines 18, 21, 199 (command usage)
- Blueprint resolve dispatch sentences: `local-business-website.md:1080`, `national-brand-website.md:1054`, `ecommerce-website.md:1055`, `advertising-landing-page.md:742`
- Grounding: `docs/reference-index.md` (Integrations line → `integrations/docs/README.md`). Lesson `learnings/LESSONS.md:64` (2026-09-12): a routed subroutine's own `inputs:` replaces the skill manifest, so `content_dir` must be declared in `resolve.md` and `verify-closures.md` frontmatter, not only in the schema.
- Reference sketch: `plan-sketch.patch` in this leaf folder. It is the temporary product edit used to prove the tests at planning (76 pass). It is non-binding; U1 may apply it and must review it against D1 to D8.

## Decisions

- **D1 Flag.** `--content-dir <path>` is optional on `resolve` and `verify-closures`. `optionalContentRoot(args): string | null` in `closure-proof-input.ts` returns `path.resolve` of the trimmed value or `null`. Its directory is realpath-resolved like the deliverable root. A missing directory raises `LENS_CLOSURE_EVIDENCE_UNREADABLE` naming the `content` directory.
- **D2 Routing.** In `closure-proof.ts`: `export type EvidenceRoot = 'deliverable' | 'content'`, `export interface LocatedEvidencePath { root: EvidenceRoot; path: string }`, and `export function locateEvidencePaths(disposition: ClosureDisposition, evidence: EditEvidence, contentRootSupplied: boolean): LocatedEvidencePath[]`. A path goes to `content` only when the content root is supplied, the disposition is `applied_content`, and the path is not `.html`/`.htm`. Rendered paths and every `applied_design` path go to `deliverable`. With no content root, every path goes to `deliverable`. This is the brief's routing read literally: a built-site entry run with `--content-dir` reads its non-rendered paths under the content root and fails loud if they are not there.
- **D3 Root-qualified observed content.** `export type ObservedEvidence = ReadonlyMap<EvidenceRoot, ReadonlyMap<string, ObservedFile>>`. `loadObservedContent(roots: { deliverable: string; content: string | null }, proofs: ReadonlyArray<{ annotationId: string; disposition: ClosureDisposition; evidence: EditEvidence }>, context)` locates each proof's paths with D2, reads each (root, path) once, and returns the nested map. The same relative path under two roots gives two entries.
- **D4 Containment per root.** Each read is realpath-contained in its own root. The message reads `outside the <root> root "<realRoot>"` (`deliverable` or `content`). Containment is never checked against a common parent. Evidence-path shape rules (no absolute path, no `..`, forward slashes, member of `touched_files`) stay in the parser unchanged.
- **D5 Mockup-shape refusal.** `export function isMockupContentEvidence(disposition, evidence): boolean` is true for `applied_content` with at least one rendered and one non-rendered path. `loadObservedContent` refuses before any read when the content root is `null` and any proof has that shape: `LENS_CLOSURE_PROOF_REQUIRED`, message `<Command> requires --content-dir <path> naming the writer folder: annotation "<id>" pairs a rendered surface with a writer file.`, with the command's own remediation (`connectors/resolve` or `connectors/verify-closures`). In resolve this runs before the snapshot read and the PATCH. In verify-closures it halts the audit.
- **D6 Present rule.** `verifyEditEvidence(evidence: EditEvidence, located: readonly LocatedEvidencePath[], observed: ObservedEvidence): EvidenceVerdict`. When `located` spans both roots, each `present` literal must occur in at least one path under each root. The failure detail names the root and its paths. With one root, today's rule and today's detail strings stay. `absent` literals must occur in no path under any root, as today. Unreadable detail stays `evidence path "<path>" has no readable UTF-8 content: <reason>`.
- **D7 Callers.** `closureEvidencePaths` becomes `closureEvidence(manifest, id): { disposition: ClosureDisposition; evidence: EditEvidence } | null`. `authorizeClosure(manifest, id, { appliedAnnotationsPath, observedContent: ObservedEvidence, contentRootSupplied: boolean })` locates with D2 and calls D6. `verify-closures` builds one proof per resolved annotation that has evidence, loads once, and calls `verifyEditEvidence` with `locateEvidencePaths(..., roots.content !== null)`. `AuthorizedClosureProof.verifiedPaths` stays `string[]` (the evidence paths), so `resolve.json` proof references keep their shape.
- **D8 Connector remedy (the design's open question).** Add to the halt-code list in `resolve.md` Step 3: "`LENS_CLOSURE_PROOF_REQUIRED` naming `--content-dir` — an `applied_content` entry pairs the rendered mockup with a writer file and the handoff carries no `content_dir`. Set `inputs.content_dir` to the folder refine received as `content_path` and re-dispatch. Never move the writer file into the deliverable or edit the manifest." The `LENS_CLOSURE_EVIDENCE_UNREADABLE` remedy reads "Correct `deliverable_dir`, `content_dir`, or the evidence paths". `verify-closures.md` gets the same flag line and names the same remedy.

Brief and design agree. No conflict note.

## Known limits

These hold after this leaf lands and are not fixed here:

1. A multi-string annotation closes with one literal pair checked until `mockup-content-syncs-every-string` lands.
2. The refine text still says "deliverable-relative" and "writer deliverable relative path". A run that writes the writer path another way fails loud.
3. A `present` literal holding inline markup cannot match the markdown writer file.
4. A built-site content edit touching a static `.html` source would halt asking for `--content-dir`. Today `apply-site-annotations.md` forbids that edit.

## Waves

One wave, three units. Paths are disjoint, no unit needs another, and no live or shared test resource is used (tests write temp dirs only).

### Wave 1

- **U1 Closure code.** Owns `integrations/lens/closure-proof.ts`, `integrations/lens/commands/closure-proof-input.ts`, `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/verify-closures.ts`. Implements D1 to D7. Proof: criterion 1 command below. Writes no test.
- **U2 Connector docs and schema.** Owns `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`, `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md`, `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, `integrations/lens/README.md`.
  - `resolve.md`: frontmatter `inputs.optional` gains `content_dir` (path, "Mockup review only: the writer folder refine received as `content_path`; required when an `applied_content` entry pairs `final.html` with a writer file."). Step 3 command gains `--content-dir "<content_dir>"` when the handoff sets it. D8 bullet and UNREADABLE wording.
  - `verify-closures.md`: frontmatter `inputs.optional` gains `content_dir`. Step 2 command gains `--content-dir "<content_dir>"` when set, with the D8 remedy line.
  - Schema: `inputs.properties.content_dir: { "type": "string", "minLength": 1 }`. Not required.
  - `README.md` lines 18 and 21 gain `[--content-dir <path>]`. Line 199 says the mockup writer file is checked under `--content-dir`.
- **U3 Blueprints.** Owns `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. In each mockup-refine checkpoint sentence, the `route: resolve` dispatch names `content_dir` (the folder refine received as `content_path`) beside `applied_annotations_path` and `resolve_confirmed: true`. No other blueprint text changes.

## Docs affected

- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` (agent doc, U2)
- `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md` (agent doc, U2)
- `integrations/lens/README.md` (human doc, U2)
- The four blueprints (agent docs, U3)

## Criteria, observations and proof

### Criterion 1: two-root closure behavior

- **Boundary:** the `resolve` and `verify-closures` command functions (and the integration runner for one canonical resolve), on real files in temp sibling `deliverable/` and `content/` folders and on the committed refine fixture. Lens HTTP is a mocked `fetch`.
- **Before:** the writer path is read under the deliverable root, so a mockup content entry refuses `LENS_CLOSURE_EVIDENCE_UNREADABLE` and never closes. **After:** it closes with both roots, refuses typed otherwise.
- **Product failure caught:** a client text edit on a mockup that can never close, or that closes while the writer file lost the sentence, or reads outside its root.
- **Command:** `akrogon run-check --name criterion-1 -- bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts` (the brief's command, the repo's `bun:test` runner).
- **Size:** seconds (76 tests, about 0.1 s). **Rerun trigger:** any change to the four U1 files, the two test files or the refine fixture. No model or outside stage.

Brief clause to test:

| Brief clause | Tests |
|---|---|
| Close with both roots | `Lens resolve on the refine fixture layout > closes the content annotation and both design annotations with both roots`; `PATCHes only after proof and returns the exact proof reference`; `passes one canonical resolve through the runner with PATCH proof`; `verify-closures substantiates a mockup content closure checked under both roots` |
| Refuse without `--content-dir`, naming it | `refuses a mockup content entry without --content-dir, naming the flag, before any request`; `Lens resolve on the refine fixture layout > refuses the content annotation without --content-dir ...`; `verify-closures refuses a mockup content closure without --content-dir, naming the flag` |
| Refuse an escape from either root | `refuses a symlinked rendered path that escapes the deliverable root before reading it`; `refuses a symlinked writer path that escapes the content root before reading it`; `refuses a writer path that resolves into the sibling deliverable root`; `verify-closures refuses a writer path that escapes the content root before reading it` |
| Refuse a writer file lacking the applied text | `refuses a writer file that lacks the applied text even when the rendered mockup carries it, and issues no PATCH`; `verify-closures reports a writer file that lacks the applied text as unsubstantiated` |
| Accept an `applied_design` asset under the deliverable root | `accepts a design asset edit under the deliverable root while a content root is supplied`; `verify-closures reads one relative path under each root for the entry that routes there` |
| Built-site content and design behave as before | `regression: a built-site content closure keeps the single-root route with no --content-dir`; `regression: verify-closures substantiates a built-site content closure with no --content-dir`; the `Lens closure scripted round` cases; the existing verify-closures `applied_design` cases |
| Existing single-root mockup cases moved to the sibling layout | every `Lens resolve closure boundary` case now passes `writeSiblingRoots()`; unit calls take `ObservedEvidence` |

Red at planning, base code with the committed tests: `check red-criterion-1: 1 .../implementation/check-red-criterion-1-1795064010357-3818129.log`, 48 pass, 28 fail. The new cases fail for the missing behavior. Examples from that log: the writer-lacks-text case receives `LENS_CLOSURE_EVIDENCE_UNREADABLE` instead of `PRESENT_ABSENT` (the writer path is read under the deliverable). Both no-`--content-dir` cases receive `UNREADABLE` instead of `PROOF_REQUIRED`. Both content-escape cases receive `UNREADABLE` instead of `PROOF_INVALID`. The verify-closures refusal and escape cases resolve instead of throwing. Moved cases fail on the new `ObservedEvidence` and `contentRootSupplied` interface or on the sibling layout. Six new cases are green on base because base already behaves that way (the deliverable escape, the design asset, both built-site regressions, the same-path-per-root case). Their red is shown by the violation edits below.

With `plan-sketch.patch` applied: `check sketch-green: 0 .../implementation/check-sketch-green-1795064063325-3824822.log`, 76 pass. The patch was then reverted.

#### Conditions checked against the decisions

Each condition was traced from where the value is made (args → roots → `locateEvidencePaths` → `loadObservedContent` map → `verifyEditEvidence`) to its last use. Verify-closures loops over many annotations sharing one loaded map, so the loop was traced too. Each violation edit was made on the sketch, run through the criterion command, and reverted before the test commit.

| Condition | Decision | Case | Violation edit and red output |
|---|---|---|---|
| A writer file that lost the sentence must not pass on the rendered page alone | D6 | resolve and verify-closures writer-lacks-text cases | Present rule over all paths as one set: `check violation-any-path-present: 1 .../check-violation-any-path-present-1795064076598-3827094.log`, both cases fail |
| No `--content-dir` on a mockup content entry must refuse, naming the flag | D5 | three no-`--content-dir` cases | Refusal removed: `check violation-no-content-dir-refusal: 1 .../check-violation-no-content-dir-refusal-1795064076825-3827196.log`, all three fail |
| No Lens request happens before the refusal | D5, D7 ordering | the no-`--content-dir` resolve cases assert `requests` is empty | PATCH issued before the evidence read: `check violation-patch-before-read: 1 .../check-violation-patch-before-read-1795064088900-3829097.log`, both refusal cases fail (18 fail in all) |
| A writer path must not resolve into the sibling deliverable through a shared parent | D4 | `refuses a writer path that resolves into the sibling deliverable root` | Containment against the root's parent: `check violation-common-ancestor: 1 .../check-violation-common-ancestor-1795064089150-3829266.log`, that case fails |
| A writer path must stay inside the content root | D4 | content-escape cases (resolve twice, verify-closures once) | Containment skipped for the content root: `check violation-no-content-containment: 1 .../check-violation-no-content-containment-1795064089384-3829370.log`, all three fail |
| A design asset edit reads under the deliverable even with a content root supplied | D2 | design-asset case; same-path-per-root case | Routing by extension only: `check violation-extension-only-routing: 1 .../check-violation-extension-only-routing-1795064101211-3830640.log`, both fail |
| A built-site content entry keeps one root and needs no flag | D2, D5 | both built-site regression cases | Every `applied_content` entry treated as the mockup shape: `check violation-built-site-two-root: 1 .../check-violation-built-site-two-root-1795064101452-3830730.log`, both fail |
| The same relative path under two roots, across loop iterations, reads two files | D3 | `verify-closures reads one relative path under each root for the entry that routes there` | One path-keyed map shared by both roots: `check violation-path-only-keys: 1 .../check-violation-path-only-keys-1795064101702-3830857.log`, that case fails |

Traced reasons, no case needed:

- Absolute and `..` evidence paths are refused by `assertEvidencePathShape` in the parser before any root is chosen. D4 does not touch that path, and existing parser cases cover it.
- Nothing must stay fresh or be retried. Each command reads its roots once per invocation, and the map is not kept across invocations.

### Criterion 2: dispatch, schema, connector steps and limits named

Read by the reviewing seat. B reads:

- `resolve.md` and `verify-closures.md`: `content_dir` declared under `inputs.optional`, passed as `--content-dir` when set, D8 remedy present.
- `lens-connector-handoff.schema.json`: optional `inputs.content_dir`, string, `minLength: 1`, not in `required`.
- The four blueprint sentences listed under U3 name `content_dir` on the `route: resolve` handoff.
- This plan's "Known limits" section states the four limits.

Mechanical guard: none is planned, because the brief assigns this criterion to review. The configured `cheap` check (`contracts:verify`, `lint`, typechecks) parses the edited schema and docs at implement end.

## Verification at implement end

1. `akrogon run-check --name criterion-1 -- bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts` is green, 76 pass.
2. The configured `cheap` check.
3. `git --no-pager diff 1719ef6b7..HEAD -- integrations/tests` is empty: workers write no test.

## Record

- Grants: none (`grants: []`). No paid or live operation. No count lines.
- Credentials: the design names none. `akrogon status mockup-content-closes` shows no `Missing:` lines.
- Setup: the worktree had no `node_modules`. `bun install --frozen-lockfile --backend=copyfile` (the configured `setup`) was run before the baseline. Baseline: `check base-lens-tests: 0 .../implementation/check-base-lens-tests-1795063767768-3751805.log`, 62 pass.
- Recordings: no committed `meta.json` or recording file names `connectors/resolve`, `connectors/verify-closures`, the handoff schema or the four blueprints (grep 2026-11-19). The doc changes need no re-record.
- Lesson: none new.
