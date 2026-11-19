# Brief 4: U4 render pre-pass

## 1. Goal

The render's dilutor-liveness pre-pass takes its halt code from the audit's per-site halt codes. It names only the URLs the audit lists in `details.not_covered`, and it ends its message with the shared remedy text. Plan decisions D11 and the D13 SKILL line (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/attested-dilutor-sources/attested-dilutor-sources/`).

## 2. Acceptance criteria

1. In `render-sites.ts`, each pre-pass `failures` entry keeps the caught `CheckResultHalt`'s `code`, next to `siteId` and the `urls` rows. It also keeps the set of that site's `details.not_covered` URLs.
2. The network halt code is `DILUTOR_LIVENESS_UNVERIFIED` when any failure's code is `DILUTOR_LIVENESS_UNVERIFIED`, else `DILUTOR_LIVENESS_FAILED`. The old re-derivation from row outcomes is removed.
3. A site's failing-URL list keeps only `urls` rows whose `url` is in that site's `not_covered`. The per-row text format is unchanged (`<siteId> <url> <outcome>` plus `(<reason>)` when the reason differs). An empty list keeps the existing `<siteId> (no cited dilutor URLs)` text.
4. The message is `"dilutor liveness pre-pass failed: " + <list> + ". " + DILUTOR_LIVENESS_REMEDY`, with `DILUTOR_LIVENESS_REMEDY` imported from the audit core next to the existing `runNamedCheck`/`CheckResultHalt` import.
5. `.claude/skills/dev-render-satellite/SKILL.md:159`: the pre-pass sentence changes "naming every failing URL with its site" so that it names every URL the audit does not count as covered, with its site. An attested `challenge`/`unverified` URL inside `strategy.audit_evidence_ttl_days` is covered, and `dead` never is. Add the remedy routing in a few words: UNVERIFIED goes to `attest-dilutor.ts`, FAILED to `predeploy-dilutor-swap.ts`.
6. Planned tests pass: `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`, all 8 cases, including describe `dilutor liveness pre-pass with attestations` and the existing criterion 1-5 cases (do not edit tests).

## 3. Read first

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`:
  - `LivenessRow` at about line 256;
  - the pre-pass at about lines 753-836: the `failures` array, the `CheckResultHalt` catch that parses `details`, and the code and message build;
  - the import of `runNamedCheck`, `CheckResultHalt` and `AuditHalt` from the audit core, about line 60-70.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `checkDilutorLiveness` (U2, on your base), with `details.not_covered: string[]`, `details.remedy` and `export const DILUTOR_LIVENESS_REMEDY`.
- The planned test file above.
- `.claude/skills/dev-render-satellite/SKILL.md:159`.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

- `render-sites.ts`:
  - the pre-pass `details` parse type gains `not_covered?: string[]`;
  - the failure entry type gains `code: string` and `notCovered: Set<string>`;
  - the code and message build are changed as in criteria 2-4;
  - `LivenessRow` is unchanged.
- `SKILL.md`: the one sentence.

Owned paths: `render-sites.ts` and `dev-render-satellite/SKILL.md`. Must land first: U2 (on your base). Shared test resource: none. Worktree created at commit: 939cf94f35df5102c1a6fd0138175f25051b697e (worktree /home/ivan/.akrogon/worktrees/framework/attested-dilutor-sources-u4).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Tests are locked. Return a mismatch with output instead.
- Do not copy the covered rule into `render-sites.ts`. The audit core owns it (plan D11, lesson: one function shared between writer and checker), so read `not_covered` only.
- Do not change the pre-pass handoff inputs. They already pass `ledger_path`, `network_config_path` and `frozen_time_iso`.
- Do not touch `audit-core.ts` or other units' files.
- Never run any `git stash` subcommand. Set work aside with a WIP commit, then `git reset --soft <creation commit>` and make the one returned commit.
- Never stop a process by pattern.

Reasons and exceptions restated: tests are locked (exception: none), there is one covered rule (exception: none), the handoff already carries the inputs (exception: none), other units own the other files (exception: a revised brief), and the stash is shared (exception: none).

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `render-sites.ts` (criteria 1-4).
3. Run the targeted test (criterion 6). Its fixture build takes about a minute.
4. Edit the SKILL line (criterion 5). Run the typecheck. Commit once.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u4-prepass -- bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`. All 8 cases must pass.
- `akrogon run-check --name u4-typecheck -- bun run skills:typecheck`. Must be clean.

## 8. Done when, evidence and report

Every criterion holds. Paste the `check` lines and a short excerpt. Commit message: `feat(dev-render-satellite): liveness pre-pass names only uncovered dilutor URLs and routes the remedy`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
