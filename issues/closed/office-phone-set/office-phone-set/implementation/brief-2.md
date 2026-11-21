# Unit 2: declare business_data_path on finalize/composition-validator

Worktree: `/home/ivan/.akrogon/worktrees/framework/office-phone-set-u2` (created at commit `128d37b39586a9663b2212870f544a621e7f6471`, the leaf branch head `office-phone-set`).

## 1. Goal

Implement plan decision D5: `finalize/composition-validator` declares `business_data_path` as a required input and Gate 13 carries it on both `check-candidate-bindings.js` commands. The handoff-resolver `draft` then binds `/.spec/shared/business/` via the registry's `shared_business_mode: exact` entry — no registry or blueprint edits (plan D6; the criterion-4 draft test proves it without blueprint rows).

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts` — the test `finalize drafts bind business_data_path from the shared-business contract` passes: all 3 website blueprints + the landing blueprint draft `inputs.business_data_path === '/.spec/shared/business/'` with a `resolved_fields` entry `source === 'shared_business'` (currently red: `inputs.business_data_path` is undefined).
2. `bun test --isolate ./.claude/hooks/tests/landing-composition.test.ts` — `composition-maps-finalize draft resolves and validates` goes green ONLY after A's staging repair lands; for your run expect `business_data_path` to move from absent to `missing_fields` absent-vs-present change — see step 5 for the exact expectation.
3. `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` stays green.
4. `bun run hooks:typecheck` stays green (frontmatter-only change should be inert, but the subroutine file is compiled into typed surfaces elsewhere — verify).

## 3. Read-first

- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — frontmatter `inputs.required` (top), `## Input` table (~line 76), Gate 13 (~line 374).
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveDependencyEntry`/`resolveCanonicalCandidate` (~lines 952-984), `activeRequiredEntries` (~line 149).
- `.claude/workflow/skill-dependencies.yaml` — `business_data_path` entry already has `shared_business_mode: exact` + `canonical_paths: [/.spec/shared/business/]` and an `input_producers.business_data_path` row; NO registry edit needed.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`** — the only file you edit:

- Frontmatter `inputs.required`: add `business_data_path` (type `path`) — top-level `required`, NOT `optional` and NOT under a variant (only `required` + active `variants[].required` reach `resolveDependencyEntry`; the draft must bind it on every blueprint). Description: the business data root whose `facts/gbp-profiles.yaml` supplies the allowed office phone set for Gate 13 contact checks.
- `## Input` table: add the `business_data_path` row (Required: Yes) matching the frontmatter description.
- Gate 13 website command line: add `--business <business_data_path>` as an unbracketed flag (the handoff always supplies it; bracketed `[--mockup F]`/`[--component-library F]` stay bracketed).
- Gate 13 landing command line: same addition.
- Gate 13 bullets: add a `--business` bullet — it carries `business_data_path`; its `facts/gbp-profiles.yaml` `offices[].phone` entries join the allowed phone set for `contact-mismatch`; a passed dir with no file, or all-null `offices[].phone`, skips phone checks; a malformed record stops the check. Update the `--phone`/`--email` bullet to say `--phone` carries the business's main number (website: `business/info.md`'s main phone; landing: the landing copy's phone when it has one) and that office phones come from the record via `--business`. Keep the existing sentence structure and the `/.spec/shared/business/` reference.
- Update the `contact-mismatch` mention in the Gate 13 rules paragraph only if the wording stays accurate as-is — "the business source" already covers a set; prefer the smaller diff.

Owned paths: that one file only.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, blueprint YAML, `skill-dependencies.yaml`, or `.claude/hooks/**` — A owns the `landing-composition.test.ts`/`receiving-contract-draft.test.ts` staging repairs and the registry already supplies `shared_business_mode: exact`. A test that stays red for a staging reason is reported, not fixed; a wrong planned test is a mismatch.
- Do not add `business_data_path` under `optional` or a variant — the draft would never bind it (see section 4).
- Do not touch Gate 12's command line — the flag is a Gate 13 contact-check input only.
- Do not edit `design-create-compositions/SKILL.md` — its "If business_data_path is present" wording is already correct (plan note).
- Do not run `git stash` — all worktrees share one stash; WIP commit + `git reset --soft <creation commit>` + one recommit instead.
- Return a mismatch naming the conflicting requirement and the smallest brief correction instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the subroutine file, the resolver code path and `ponytail.md`. Run the criterion-4 test to see `business_data_path` undefined.
2. Make the four edits (frontmatter, input table, two command lines, bullets).
3. Run `bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts` — criterion-4 test green; the `redrafting the recorded finalize handoff` test goes red with `business_data_path` missing (expected; A's staging repair resolves it — report it, do not fix).
4. Run `bun test --isolate ./.claude/hooks/tests/landing-composition.test.ts` — expect `composition-maps-finalize` to go from RESOLVED to missing `business_data_path` (same expected staging fallout; report it).
5. Run `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` and `bun run hooks:typecheck`; both green.
6. Commit ONE commit on the detached head (message e.g. `feat(office-phone-set): declare business_data_path on composition-validator`).

Advisory size: 1 file, under ~15 turns.

## 7. Commands

- `bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts`
- `bun test --isolate ./.claude/hooks/tests/landing-composition.test.ts`
- `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`
- `bun run hooks:typecheck`
- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent or stale.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; read cited logs with `akrogon log <path>`.

## 8. Done-when, evidence and report

The file edits above; criterion-4 green; the two named staging fallouts reported verbatim (they are expected and A resolves them on the lane); resolver suite and typecheck green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
