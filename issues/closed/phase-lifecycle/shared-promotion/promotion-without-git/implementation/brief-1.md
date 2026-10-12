# Unit 1: filesystem-only promotion + verifier remap

Worktree: /home/ivan/.akrogon/worktrees/framework/promotion-without-git-u1
AKROGON_BASE: 1b8d3a4373f3a6b898d1634b330a83ac5465a056

## 1. Goal

Make shared promotion a filesystem operation implementing plan decisions
D1–D7 and the promotion half of D8: no `git` calls; `promotion.yaml` written
inside the local root before one atomic `fs.renameSync`, then the
`promoted-to.txt` marker; record-match repair; refusal with paths; consumers
preservation; one shared obligation set; a read-only validated-record remap
the verifier uses. Criteria 1–4 of the brief are covered by this unit
together with units 2–3.

## 2. Numbered acceptance criteria

1. `promoteSharedDeliverableForHandoff` never runs `git` (no `git mv`, no
   `git add`, no `spawnSync` of git). Under a `.gitignore` carrying the
   shipped `.spec/` rule, a first promotion ends with artifacts at the shared
   root, `promotion.yaml` and `promoted-to.txt` written, and the git index /
   `git status` untouched.
2. A destination whose `promotion.yaml` `original_path` names this local root
   is finished: required artifacts are checked through the shared obligation
   collector, a missing/empty/partial marker or missing local root is
   repaired, and the result is `alreadyPromoted` with `consumers` bytes
   untouched. A missing/unparsable record, a record naming a different local
   root, or a missing required artifact is refused with the conflicting
   paths; a bare shared folder is never proof.
3. `runDeliverableVerification` accepts an optional `promotion` parameter
   `{ localRootRelative, sharedRootRelative }`; obligation paths under the
   local root remap to the shared root only when a validated record backs
   that mapping. All existing deliverable-verification tests stay green.
4. `promotion.yaml` keeps fields `promoted_from`, `promoted_at`,
   `promoted_by`, `artifact_kind`, `original_path`, `consumers`; a repair
   never rewrites it.

Planned tests (already committed, do not edit):
`bun test ./.claude/hooks/tests/shared-promotion.test.ts` — all 10 pass,
including the new `a retry over a cut-off promotion preserves existing
consumers entries`. In `./.claude/hooks/tests/promotion-recheck.test.ts`,
the first test `completion promotes shared deliverable with the git index
and status unchanged` must pass; other failures in that file belong to units
2–3 and are not this worker's concern.

## 3. Read-first list

- `.claude/hooks/infrastructure/shared-promotion.ts` (the file under rewrite)
- `.claude/hooks/infrastructure/deliverable-verification.ts` (obligation
  collectors and `obligationSatisfied`)
- `.claude/hooks/tests/shared-promotion.test.ts` and
  `.claude/hooks/tests/promotion-recheck.test.ts` (fixture shape)
- `.claude/hooks/infrastructure/paths.ts` (`resolveDeliverable`,
  `sharedDeliverablePath`, `normalizeRepoRelative`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (edit only these):
- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.claude/hooks/infrastructure/deliverable-verification.ts`

Required interfaces:

- `export function collectObligations(logPath: string | null, handoff,
  skillName): { obligations: DeclaredObligation[]; unknown: ObligationUnknown[] }`
  — new export in `deliverable-verification.ts`, the union of its existing
  route/unit/log-facts collectors (refactor the bodies, do not duplicate).
- `runDeliverableVerification(logPath, handoff, skillName, promotion?:
  { localRootRelative: string; sharedRootRelative: string })` — the remap
  applies inside obligation resolution: a normalized obligation path equal
  to or under `localRootRelative` resolves under `sharedRootRelative` when
  `promotion` is given.
- `export function validatedPromotionRoots(deliverablePath: string):
  { localRootRelative: string; sharedRootRelative: string } | null` in
  `shared-promotion.ts` — derives canonical roots via
  `deriveSharedDeliverableRoots`, reads `sharedRoot/promotion.yaml`, returns
  the roots only when the record parses and its `original_path` (normalized,
  trailing-slash-insensitive) equals `localRootRelative`. Unit 2's
  `posttool-core.ts` will call it; do not edit posttool-core.
- `promoteSharedDeliverableForHandoff(inputPath, logPath?)` — `logPath` is
  used only to feed `collectObligations` for the artifact check;
  `PromotionResult` gains optional `sharedRootPath: string`. Existing
  callers pass one argument and keep working.

Implementation notes:
- New promote order: ensure local root exists → refuse if shared root
  exists (handled by the record rule below) → write `promotion.yaml` into
  the local root → `fs.mkdirSync(dirname(sharedRootPath))` →
  `fs.renameSync(local, shared)` → `writeForwardingMarker`.
- Record rule on retry/`alreadyPromoted` probe: record present + match +
  artifacts present → repair marker/local root → `alreadyPromoted`. Record
  missing/unparsable/foreign or artifact missing → error string naming both
  conflicting paths.
- Delete `isGitTracked`, `runGit`, the `git mv` branch, the `git add`, and
  the `spawnSync` import. `promotion.yaml` write stays a plain
  `fs.writeFileSync` (fresh promote only; never rewrite on repair).
- Parse `promotion.yaml` minimally (line-oriented `key: value` is enough;
  `js-yaml` is already a dependency if you prefer it — `load` works on this
  file).
- "Required artifacts" = `collectObligations(logPath, handoff, skillName)`;
  a directory obligation is satisfied by the directory existing under the
  shared root, a file obligation by the file existing.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/hooks/posttool/` or `skill-completion.ts` — unit 2
  owns them; the interfaces above are your only contract with it.
- Do not edit any test file — planned tests are A's; a red planned test
  after your code is a mismatch, return it.
- Do not change `promotion.yaml` fields, marker format, root derivation, or
  `.gitignore` — locked decisions.
- Do not write `promotion.yaml` when a record already exists at the shared
  root — consumers preservation is criterion 4 of the brief.
- Do not add git staging of any kind anywhere — foreclosed by the design.
- Reasons restated: file ownership is partitioned across workers; the
  record and marker formats are consumer contracts; staging `.spec/` is the
  bug being removed. Exception for any conflict: return a mismatch with
  evidence and the smallest brief correction.

## 6. Ordered steps

1. In `deliverable-verification.ts`, extract the obligation union into
   exported `collectObligations`; add the optional `promotion` parameter and
   the shared-root remap in `obligationSatisfied` (criteria 3).
2. In `shared-promotion.ts`, delete git helpers; add the `promotion.yaml`
   reader + `validatedPromotionRoots`; rewrite `ensureSharedPromotion` to
   record-before-rename order and `promoteSharedDeliverableForHandoff` to
   the record rule (criteria 1, 2, 4).
3. Run `bun test ./.claude/hooks/tests/shared-promotion.test.ts` and
   `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` — all
   green.
4. Run the first test of `promotion-recheck.test.ts` (criterion 1) — green;
   note remaining reds are other units'.

Advisory size: 2 files, under ~20 turns.

## 7. Commands

Changed-tests command (run at least once before returning):
`AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed`

Plus the targeted proofs in step 3–4. Run `bun install --frozen-lockfile
--backend=copyfile` first in your worktree (deps are not installed).

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
