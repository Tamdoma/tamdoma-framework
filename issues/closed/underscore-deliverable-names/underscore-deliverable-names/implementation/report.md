# Implementation report: underscore-deliverable-names

Mode: serial-solo (one unit, one wave). A implemented with no workers.

Base: `7556d9d9b87339faf32d317eaeb876aaab4a84d1` (`AKROGON_BASE`, equal to `origin/main` after fetch). The refresh did not move the branch: head was `4dc9fdcb0` before and after.

Committed head: `6954b1e5aa682c3e6a199954cfdc1c928b16036e`.

## Changed files

- `.claude/hooks/validation/validate-spec-path.ts:112`: the workspace deliverable name capture is now `(_?[a-z0-9-]+)`, the #735 diff verbatim (plan D1). Commit `6954b1e5a`.
- `.claude/hooks/tests/validate-spec-path.test.ts`: one case added at planning (commit `4dc9fdcb0`, `Test-Change` trailer). No existing expectation changed.

## Criterion proofs

| Criterion | Test | Command | Commit | Result |
|---|---|---|---|---|
| 1. Finalize names pass under flat `mockups/` and `mockups/<project>/` | `workspace-state-scoping > mockups finalize underscore-named notes pass spec-path validation and traversal stays blocked` | `akrogon run-check --name c12-green -- bun test --isolate ./.claude/hooks/tests/validate-spec-path.test.ts` | `6954b1e5a` | green, 13 pass / 0 fail, `check c12-green: 0 implementation/check-c12-green-1795096260106-4126893.log` |
| 2. `..` in such a path stays refused "Path traversal" | same test | same command | `6954b1e5a` | green, same log |

Red evidence from planning (see `plan.md`): `check-c1-red-main-1795096197513-4106286.log` (base refuses `_variant-notes.md` with "Malformed structured deliverables path") and `check-c2-red-break-1795096204378-4106935.log` (traversal allowed once the `..` check is disabled).

## Other commands

- `akrogon run-check --name typecheck -- bun run hooks:typecheck` on `6954b1e5a`: exit 0, `check-typecheck-1795096268023-4127068.log`.
- `akrogon verify` on `6954b1e5a`: `verify leaf 6954b1e5aa682c3e6a199954cfdc1c928b16036e: green`. Logs are `check-setup-1795096271686-4128736.log` and `check-cheap-1795096293738-4128736.log`. Wall time was about 45 s (setup log 14:51:11, cheap log written by 14:51:33, longest lane 22 s). The cheap log shows biome `useOptionalChain` notes in untouched files, which do not fail the run.

## Limitations

- No fresh mockups-finalize run was made. The proof replays the recorded finalize names through `validateSpecPath` (plan D4). The leaf changes no model-facing input.
- Category (root) and shared deliverable patterns still refuse leading-underscore names. This is out of scope by design.

No grants, credentials, paid or live runs. No docs affected. No lessons touched.
