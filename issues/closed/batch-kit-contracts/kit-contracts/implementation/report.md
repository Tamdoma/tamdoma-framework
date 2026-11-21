# Implementation report: kit-contracts

Serial-solo run (plan.md): A implemented the leaf directly, no workers.

Base: `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697` (AKROGON_BASE). Shared-context
refresh: `git fetch origin` showed `origin/main` still at `4a8ce7e31d`;
`git rebase origin/main` reported the branch up to date, no moves.

Committed head: `0e8eaf7d58` on branch `kit-contracts`.

## Changed files

- `.claude/skills/dev-build-astro/SKILL.md` (commit `0e8eaf7d58`, +1 line):
  `contracts: kit/contracts.md` under `kit:` (plan D1). `context-build.ts`
  already renders `## Contracts` from the parent's `emitFm.kit?.contracts`
  for every route render and both batch children; `kit/contracts.md`
  (19354 B) already exists, byte-identical to Buffalo `61909e327`.
- `.claude/hooks/tests/inject-context.test.ts` (commit `653b15e757`, +36):
  planned criterion-1 case (plan D2), committed red before product code with
  `Test-Change:` trailer.

## Proofs

- Criterion 1 (workers carry `## Contracts` with the kit text; absent with
  the key removed): `akrogon run-check --name kit-contracts-criterion1 --
  bun test --isolate ./.claude/hooks/tests/inject-context.test.ts` — 47 pass /
  0 fail / 192 expects (`check kit-contracts-criterion1: 0`,
  `implementation/check-kit-contracts-criterion1-1795240093284-2237718.log`).
  Run on the working tree at `653b15e757` plus the then-uncommitted SKILL.md
  edit, content identical to committed `0e8eaf7d58`. Red-on-planning
  evidence is in plan.md's Red evidence section.
- Criterion 2 (every route and batch-worker render fits the page budget with
  contracts added): `akrogon run-check --name kit-contracts-criterion2 --
  bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts` —
  5 pass / 0 fail / 3165 expects (`check kit-contracts-criterion2: 0`,
  `implementation/check-kit-contracts-criterion2-1795240095137-2238687.log`),
  same content note. Baseline on the unchanged tree also green (plan.md).
- `akrogon verify` on committed head: `verify leaf
  0e8eaf7d582fda3dcce00412a57139d890a4731d: green` — all `checks` commands
  (cheap) passed on the fresh checkout.

## Grants and env

No grants, no paid or live operations, `env_names` empty; no `Missing:`
lines on `akrogon status kit-contracts`. No count lines were owed.

## Known limitations

- Real batch headroom for larger groups stays with `batch-lane.ts fit`
  (brief B R1); criterion 2 makes no claim about every batch size.
- The change alters model-facing prompt bytes; re-recording belongs to the
  N1 re-record leaves (design pick 8), not this leaf.
- No unverified criteria: both done-criteria are proven green above.
