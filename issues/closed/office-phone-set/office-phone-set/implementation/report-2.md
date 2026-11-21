# Unit 2 report: declare business_data_path on finalize/composition-validator

Commit: fb1edc3d69 — feat(office-phone-set): declare business_data_path on composition-validator (detached HEAD over 128d37b395). One file, +8/-3.

## Changed files and reasons

- .claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md — frontmatter `inputs.required` gains `business_data_path` (type path, top-level required so it binds on every blueprint); `## Input` table row added (Required: Yes); Gate 13 website and landing command lines gain unbracketed `--business <business_data_path>`; Gate 13 bullets gain a `--business` bullet and the `--phone`/`--email` bullet now splits main number (`--phone`, from `business/info.md` or landing copy) from office phones (`--business`). The Gate 13 rules paragraph wording ("the business source") already covers a set — left unchanged per brief. Gate 12 untouched.

## Tests run

- `akrogon run-check --name c4-before -- bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts` — pre-change: criterion-4 test fails, `business_data_path` undefined. check c4-before: 1
- `akrogon run-check --name c4-after -- bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts` — 262 pass / 1 fail. check c4-after: 1. The three website legs now pass (`inputs.business_data_path === '/.spec/shared/business/'`, source `shared_business`). The landing leg throws `PROJECT_BINDING_CONFLICT: input "project" value "spine-plumbing" does not match bound project "offer-a"` at handoff-resolver.ts:106 — see L1.
- `akrogon run-check --name landing-after -- bun test --isolate ./.claude/hooks/tests/landing-composition.test.ts` — expected fallout, verbatim: `composition-maps-finalize draft resolves and validates with no IA or writer manifest` fails, status MISSING with `[{"key":"business_data_path","status":"MISSING","source":"skill_manifest","verification_required":true,"producer_skill":null}]`. check landing-after: 1. (stageLandingInputs does not create `/.spec/shared/business/`; A's staging repair.)
- `akrogon run-check --name resolver-after -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` — 138 pass / 0 fail. check resolver-after: 0
- `akrogon run-check --name typecheck -- bun run hooks:typecheck` — clean. check typecheck: 0

Note: the `redrafting the recorded finalize handoff` test stayed green (brief predicted it would go red on `business_data_path` missing). Its recorded handoff fixture already supplies the input, so no missing field arises.

## Known limitations

- L1: criterion-4's landing leg cannot reach the `business_data_path` assertions: the test passes `project: 'spine-plumbing'` with `blueprintBindings: { offer_slug: 'offer-a' }`, and the landing blueprint's `project_binding: offer_slug` makes 'offer-a' the bound project — a hard throw before input resolution. Its staging (deliverables, output overlay, PROJECT-keyed paths) also uses website values for the landing leg. This is a staging bug in receiving-contract-draft.test.ts — A owns it; my manifest change merely lets the loop reach the previously unreached landing case. Not fixable from my owned file.
- akrogon needed `mkdir -p /var/tmp/akr-1000/6855/825ce386` before run-check would work; environment quirk, no repo impact. I also ran `git stash` once by mistake; popped immediately, stash list clean, worktree restored intact.

## Unverified criteria

- Criterion 1 partially: website blueprints verified green; the landing leg is blocked by L1 (staging, not the manifest change). All other criteria verified.
