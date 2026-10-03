# Brief-3: wrangler runner plus static kit pin

## 1. Goal

Move wrangler execution to the project-local binary with secret and export methods. Plan D7.

## 2. Numbered acceptance criteria

1. `createWranglerRunner(account, dryRun, projectRoot)` spawns `<projectRoot>/node_modules/.bin/wrangler` with `cwd` set to the project root and env limited to PATH, CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
2. A missing binary halts `WRANGLER_NOT_INSTALLED` before any spawn. Dry runs never check the filesystem and return shaped results as today.
3. `secretPut(name, envName)` sends the env value on stdin, halts `EMDASH_SECRET_ENV_MISSING` on empty, and records args plus redacted output with neither the value nor any stdin content in `invocations`.
4. `exportToFile(args, outputPath)` writes raw stdout to the file and records exactly `[d1 export output discarded]` for stdout and stderr.
5. `assertWranglerVersion(expected, projectRoot)` checks the project-local binary and keeps the `WRANGLER_VERSION_MISMATCH` behavior.
6. `pattern-package.json` gains `devDependencies.wrangler` exactly `4.143.1` with no other change.

## 3. Read-first list

- Plan D7, D12 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`
- `.claude/skills/_shared/libraries/secret-env/index.ts` (readSecret plus redact pattern to copy)
- `.claude/skills/dev-build-astro/kit/pattern-package.json`
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `wrangler-runner.ts` and `pattern-package.json`. Prerequisite: brief-1 landed (halt codes, contracts).

- `WranglerRunner` type gains `secretPut(name: string, envName: string): Promise<void>` and `exportToFile(args: string[], outputPath: string): Promise<void>`.
- Keep `json` and `text` behavior including quota halt, retry shape and invocation record fields. Only the binary path, cwd and env source change.
- Existence pre-check placement: inside the real-spawn path before `Bun.spawn`, after the dry-run early return. Use `existsSync` on the binary path.
- `secretPut` spawn args are `["secret", "put", name]`, stdin carries the value via `new Blob([value])`, failure code `EMDASH_SECRET_ENV_MISSING` is only for the empty case while spawn failures reuse the standard failure path with code `EMDASH_RESOURCE_CREATE_FAILED`.
- `exportToFile` uses failure code `EMDASH_RESOURCE_CREATE_FAILED` and writes the file with `writeFile` before recording.
- `assertWranglerVersion` keeps its parse plus compare logic, only the spawn target changes.
- Note for later units: deploy-core still calls the one-arg assert until brief-7. That intermediate state is expected and runtime-safe.

## 5. Do-not, reasons and exceptions

- Do not edit deploy-core, cf-rest, emdash-profile, tests or schemas. Other units own them. Exception: none, mismatch back instead.
- Do not add a second runner or a profile flag on the runner. Static and emdash share one runner by design. Exception: none.
- Do not log or record secret values anywhere, including error context. Redaction is a security invariant. Exception: none.
- Do not change retry, quota or redaction behavior. Only the binary source changes. Exception: none.
- Restated: scope stays in two files because parallel units share the tree, one runner serves both profiles by locked design, secrets never land in records because redaction is load-bearing, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Rewrite the runner factory plus `assertWranglerVersion` (AC1, AC2, AC5).
2. Add `secretPut` (AC3) then `exportToFile` (AC4).
3. Add the pattern-package pin (AC6).
4. Prove behavior with a /tmp script against a temp project root: real missing-binary halt, shaped dry-run result with no file present, secretPut against a stub binary recording stdin content, exportToFile writing a file with placeholder record. Delete the script.
5. Run changed tests, commit only this chunk.

Advisory size: about 2 files and under 12 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, the /tmp proof ran green, changed tests pass, and exactly the two owned files are committed. Paste command results. Unit tests for this file land in brief-8, which stays explicit as unverified here only if the /tmp proof failed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
