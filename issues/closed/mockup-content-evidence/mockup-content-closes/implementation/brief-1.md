# Brief 1: U1 closure code (mockup-content-closes)

## 1. Goal
Mockup `applied_content` closures are checked under two roots in Lens `resolve` and `verify-closures`: rendered paths under `--deliverable-dir`, the writer file under `--content-dir`. Implements plan decisions D1 to D7 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan.md`).

## 2. Numbered acceptance criteria
1. `bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts` passes, 76 pass, 0 fail. These planned tests are committed and locked. They cover: close with both roots (incl. the refine fixture), refuse without `--content-dir` naming the flag before any request, refuse escape from either root (incl. a writer symlink into the sibling deliverable), refuse a writer file lacking the applied text, accept an `applied_design` asset under the deliverable with a content root supplied, built-site content closures keep one root with no flag, the same relative path under two roots reads two files.
2. `npx biome lint integrations/lens` exits 0 (warnings allowed, as today).

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan.md` sections Decisions (D1 to D7) and Criterion 1.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan-sketch.patch`: a reference implementation of D1 to D7 that passed all 76 tests at planning. Pattern to copy.
- `integrations/lens/closure-proof.ts`, `integrations/lens/commands/closure-proof-input.ts`, `resolve.ts`, `verify-closures.ts`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owned paths: `integrations/lens/closure-proof.ts`, `integrations/lens/commands/closure-proof-input.ts`, `integrations/lens/commands/resolve.ts`, `integrations/lens/commands/verify-closures.ts`. Nothing must land first. No shared test resource (tests use temp dirs). Worktree created at commit 6024c25c71338d770bfb13f427db8000d3a968fc.

Interfaces the tests import from `closure-proof.ts` (binding):
- `export type EvidenceRoot = 'deliverable' | 'content'`
- `export interface LocatedEvidencePath { root: EvidenceRoot; path: string }`
- `export type ObservedEvidence = ReadonlyMap<EvidenceRoot, ReadonlyMap<string, ObservedFile>>`
- `verifyEditEvidence(evidence: EditEvidence, located: readonly LocatedEvidencePath[], observed: ObservedEvidence): EvidenceVerdict`. Two roots in `located`: each `present` literal must occur in at least one path under each root, failure detail names the root and its paths. One root: today's rule and detail strings unchanged. Unreadable detail stays `evidence path "<path>" has no readable UTF-8 content: <reason>`.
- `authorizeClosure(manifest, id, { appliedAnnotationsPath, observedContent: ObservedEvidence, contentRootSupplied: boolean })`.
- `locateEvidencePaths(disposition, evidence, contentRootSupplied): LocatedEvidencePath[]`: `content` only when content root supplied AND disposition `applied_content` AND path not `.html`/`.htm`; else `deliverable`.
- `isMockupContentEvidence(disposition, evidence)`: `applied_content` with at least one rendered and one non-rendered path.
- `closureEvidencePaths` becomes `closureEvidence(manifest, id): { disposition; evidence } | null`.
- `AuthorizedClosureProof.verifiedPaths` stays `string[]`.

In `closure-proof-input.ts`: `optionalContentRoot(args): string | null`; `loadObservedContent(roots: { deliverable: string; content: string | null }, proofs: ReadonlyArray<{ annotationId; disposition; evidence }>, context): Promise<ObservedEvidence>`. It refuses before any read when content is null and a proof has the mockup shape: `LENS_CLOSURE_PROOF_REQUIRED`, message contains `--content-dir`, remediation from `REMEDIATION_BY_COMMAND`. Per-root realpath containment, message `outside the <root> root "<realRoot>"`, never a common parent. Missing root dir raises `LENS_CLOSURE_EVIDENCE_UNREADABLE` naming the root. Each (root, path) read once.

## 5. Do-not, reasons and exceptions
- Do not write or edit any test or fixture: tests are locked after planning. A planned test that stays red once the code is right is a mismatch you return with the failing output.
- Do not touch docs, schema or blueprints: other units own them.
- Do not change parser rules (`assertEvidencePathShape`, E4) or `resolve.json` proof shapes: out of scope.
- Do not add fallbacks or broad try/catch beyond what the patch already mirrors from existing code.
- Never run any `git stash` subcommand: every worktree shares one stash. To set work aside, make a WIP commit and before returning `git reset --soft 6024c25c71338d770bfb13f427db8000d3a968fc` and make one unit commit.
- Reasons and exceptions: scope and interfaces come from the plan. The only exception is a revised brief from A. Return a mismatch with evidence instead of changing an interface.

## 6. Ordered steps
1. `git apply /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-content-evidence/mockup-content-closes/plan-sketch.patch` in the worktree.
2. Read the four files after the patch. Check each against D1 to D7. Remove anything not needed. Keep repo style.
3. Run the section 7 commands. Fix product code until green.
4. Commit once: `feat(lens): resolve and verify-closures check mockup content under both roots`. No co-author line.
Advisory size: 4 files, under 16 turns.

## 7. Commands
- `akrogon run-check --name u1-criterion-1 -- bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts`
- `akrogon run-check --name u1-lint -- npx biome lint integrations/lens`
Run `bun install --frozen-lockfile --backend=copyfile` once first in the worktree.

## 8. Done-when, evidence and report
Both commands exit 0, cite their `check <label>: <exit> <path>` lines. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
