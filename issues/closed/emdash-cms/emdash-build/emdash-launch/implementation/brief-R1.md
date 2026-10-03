# Brief R1: missing route CLIs + credential-path docs (A-F1, B-F3, B-F8 docs)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur1` (all paths below are relative to it).

## 1. Goal

Make every documented launch route command actually run: add CLIs to the three
module-only scripts, fix the credential-path doc lines, and lock all six route
commands with functional no-op-regression coverage.

## 2. Numbered acceptance criteria

1. `launch-core.ts` gains `import.meta.main` CLI with three modes matching the
   subroutine docs exactly: `--preflight --project --registry --deploy-config --evidence-dir`
   (runs `runLaunchPreflight`), `--launch` with the same four inputs plus
   `--conversion-receipt` and `--handoffs` (runs `runLaunch` with the REAL L4/L5/L7
   deps + `claimSetup` wired as the live driver does), `--recover-gate-close`
   `--deploy-config --evidence-dir` (runs `recoverGateClose` with real `closeGate`
   + client factory). Each writes its evidence file and exits non-zero with the
   code on failure (USAGE → 2).
2. `verify-go-live.ts` gains a CLI matching its doc line (`--domain --evidence-dir
   --deploy-config --go-live-evidence`, plus `--admin-user-id` and `--token-env`
   or explicit token input as the module needs; keep names stable and document them).
   `verify-client-acceptance.ts` gains a CLI matching its doc line (`--site-url
   --email --evidence-dir`, plus the user-id input its verifier needs). Both write
   their evidence JSON and propagate failures.
3. `route-cli.test.ts` (new, one file for the cross-script contract) proves for all
   SIX documented commands (the five above plus the existing first-boot CLI): each
   exits non-zero on missing required input, each writes its evidence file on a
   minimal stubbed success (stub network/subprocess at the module seam where the
   module allows injection; drive the real `cliMain`/parse path, not a copy), and
   each propagates a mid-run failure as non-zero exit. The pre-existing silent
   no-op (exit 0, no output, no evidence) fails every case.
4. Subroutine docs carry `--client-env <path>` on the first-boot, acceptance
   (labels), go-live-checks, and client-acceptance command lines; the launch-core
   doc lines gain the two extra launch flags from AC1.
5. `default-browser-policy` still passes (no `import ... playwright` static lines;
   follow the existing dynamic-import precedent).

## 3. Read-first list

- This brief; the six subroutine docs under
  `.claude/skills/dev-build-emdash/subroutines/launch/` (the contract under repair).
- `verify-first-boot.ts` CLI section (`parseArgs`/`cliMain`/`import.meta.main`)
  as the pattern to copy; `run-acceptance.ts` CLI as second precedent.
- `launch-core.ts` exports + `LaunchDeps` (real-dep wiring), `verify-go-live.ts`
  + `verify-client-acceptance.ts` module inputs, `ponytail.md` in the
  implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/launch-core.ts` (append CLI only), `scripts/verify-go-live.ts`
(append CLI only), `scripts/verify-client-acceptance.ts` (append CLI only),
`test/route-cli.test.ts` (new), five subroutine docs (command lines only).
Lands first: none. No shared resources. Do not touch module logic or other tests.

Binding facts: live driver wired `runLaunch` with real `runEmdashPreflight`,
`openGate`/`proveGate`/`closeGate`, `runPrep`/`runBringUp`, `runSiteImport`,
`claimSetup`, `createCfRestClient` (copy that wiring into `--launch`).
`recoverGateClose` needs `{closeGate, createCfRestClient}` + registry/config reads
for the account (mirror the live recovery driver: load registry + deploy config,
`resolveAccount`, real client). CLI evidence filenames: `preflight.json`,
`launch.json`, `go-live-checks.json`, `client-acceptance.json` (+ recovery writes
nothing new; print `closed=true/false`).

## 5. Do-not, reasons and exceptions

- Do not change module behavior, signatures, or finding codes (other repairs own
  the verifiers; CLI-only diff here). No exception.
- Do not weaken any existing test to fit the CLI. No exception.
- Do not add static `import ... playwright` lines (policy gate). Exception: none;
  use the dynamic-import precedent.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: behavior changes belong to sibling repairs; weakened tests
  hide regressions; policy violations fail the battery. Exceptions restated: only
  an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Append the three CLIs (AC 1, 2); hand-run each against missing input (non-zero)
   and `--help`-less usage error (exit 2).
2. Write `route-cli.test.ts` red (run it against the pre-fix prepend state by
   stashing the CLI hunks if needed), then green (AC 3).
3. Update the five doc command lines (AC 4); re-run the policy test (AC 5).
4. Run section 7 command; commit only owned paths (`emdash-launch R1: route CLIs
   and CLI coverage`); return the commit id.

Advisory size: about 9 files, under 30 turns. Work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-5 hold with pasted green runs of `route-cli.test.ts`, the policy
test, and the section 7 output, plus the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
