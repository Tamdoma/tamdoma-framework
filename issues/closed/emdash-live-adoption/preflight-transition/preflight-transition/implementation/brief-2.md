# Brief 2 — U2: prep review override + ownership manifest + docs

## 1. Goal

Plan D2, D3, D4, D5. Prep's EmDash branch turns an existing review block's `mode` to `off` inside its one schema-validated write, keeps the block's other fields, and keeps an absent review block absent. The ownership manifest names `prep` as a review writer. Stale halt text and docs are corrected.

## 2. Acceptance criteria

1. `runPrep` with `runtime: "emdash"` writes `worker.runtime: emdash` and `review.mode: "off"` when the preserved config's review block had `mode: "on"`, keeping `wrapper_path` and any `build_evidence_path`/`probe_evidence_path`.
2. A preserved `review.mode: "off"` stays off; a config with no review block gets none.
3. Static prep output is unchanged (the `static parity` tests prove byte-identity).
4. `PROJECT_DEPLOY_OWNED_REGIONS.review.writers` is `["review_deploy", "go_live", "prep"]` (owner stays `review_deploy`).
5. The `UPLOAD_SCOPE_UNSUPPORTED` halt text at `deploy-core.ts:391` no longer says `launch-preflight` set the state; it names prep instead.
6. `subroutines/prep/emit-deploy-config.md` and `dev-cf-workers-deploy/SKILL.md` state that emdash prep writes `worker.runtime: emdash` and turns a preserved `review.mode` to `off`.

Planned tests already in the leaf diff (do not edit): `emdash prep turns a preserved review block's mode off keeping other fields, and absent stays absent` and the `owned-region manifest` `toEqual` in `test/deploy-core.test.ts`. Both were committed red on the leaf branch; your change turns them green.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `projectConfigFromPrep` at :426-499 (review line :497, `emdash` block :437-457), `assertUploadScope` halt at :391, `runPrep` write at :2222.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `ProjectDeployConfig.review` at :123-128, `PROJECT_DEPLOY_OWNED_REGIONS` at :148-197.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — last line (:120).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — :284 emdash prep delta line.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`

Changes:
- In `projectConfigFromPrep`, gate on the computed `emdash` constant (`const emdash: EmdashConfig | undefined = handoff.inputs.runtime === "emdash" ? {...} : undefined` at :437), not a re-read of `handoff.inputs.runtime`. Replace
  `...(preserved.review === undefined ? {} : { review: preserved.review }),`
  with the emdash-gated override: when `emdash !== undefined`, spread `preserved.review` with `mode: "off"`; otherwise keep `preserved.review` as-is. One expression; keep the object-literal style of the surrounding code.
- `assertUploadScope` halt text (:391): change `launch-preflight may already have set` to name prep as the writer (e.g. `a previous emdash prep may already have set`).
- `contracts.ts`: add `"prep"` to the `review` region's `writers` array (after `go_live`).
- `emit-deploy-config.md` last line: extend "Under `runtime: emdash`, prep skips the finalizer and wrapper and renders no config." with "and writes `worker.runtime: emdash`, turning a preserved `review.mode` to `off`."
- `SKILL.md:284`: append the same two deltas to the `runtime: emdash` prep sentence.

Prerequisites landed: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `launch-core.ts`, `convert-fit.ts`, any test file, or `runJoinPrep` — unit 1/3 paths, locked tests, or out of the brief's "Prep's EmDash branch" scope (join prep is a different function).
- Do not add a second write; the override rides inside the existing single `writeYamlAtomic` write — a separate write would split the one schema-validated config write the brief requires.
- Do not run `akrogon verify` or the full suite; only the targeted commands in section 7.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: out-of-scope edits and test edits are forbidden because the wave runs three workers in parallel on disjoint paths and planned tests are committed; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree if `node_modules` is absent.
2. Edit `deploy-core.ts` review line and halt text (AC1, AC2, AC5).
3. Edit `contracts.ts` writers (AC4).
4. Edit the two docs (AC6).
5. Run the section-7 commands.
6. Commit only the four files, message `feat(deploy-prep): emdash prep turns preserved review.mode off; manifest names prep writer`.

Advisory size: ~4 files, under 20 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name 'u2-prep-review' -- bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash prep"`
- `akrogon run-check --name 'u2-manifest' -- bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "owned-region manifest"`
- `akrogon run-check --name 'u2-static-parity' -- bun test --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "static parity"`

## 8. Done-when, evidence and report

All section-7 commands exit 0 and the diff touches only the four owned files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
