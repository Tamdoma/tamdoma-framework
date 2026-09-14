# Section 8 report: overlay-resolution-dedupe

## Acceptance criteria

### C1 — one new --prior-log CLI test, suite green
`bun test ./.claude/hooks/tests/handoff-resolver.test.ts` → 51 pass, 0 fail.
New test only addition in test file:
```
test('CLI accepts repeated --prior-log flags', () => {
  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft', 'write-content', '--mode', 'direct',
    '--prior-log', 'a', '--prior-log', 'b'
  ], { cwd: sourceRoot, encoding: 'utf8', env: childEnvironment });
  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
}, { timeout: 120000 });
```
Output tail:
```
(pass) CLI rejects the removed --subroutines flag [56.79ms]
(pass) CLI rejects removed singular selected-target flag [57.67ms]
(pass) CLI accepts repeated --prior-log flags [75.36ms]
(pass) CLI carries satellite blueprint phase inputs into deploy handoff [92.24ms]
(pass) CLI carries pitch blueprint phase inputs into deploy handoff [78.12ms]
(pass) CLI overlay overrides blueprint phase inputs for required keys [78.04ms]
 51 pass
 0 fail
Ran 51 tests across 1 file. [1009.00ms]
```

### C2 — dedupe verified by grep
```
$ grep -n resolveInRepo .claude/hooks/infrastructure/handoff-resolver.ts
exit:1 (no output)

$ grep -n "overlayPathError(" .claude/hooks/infrastructure/handoff-resolver.ts
163:function overlayPathError(entry: ManifestEntry, value: unknown): string | null {
663:  const pathError = overlayPathError(entry, value);

$ grep -n checkOverlayEntryPath .claude/hooks/infrastructure/handoff-resolver.ts
661:function checkOverlayEntryPath(entry: ManifestEntry, value: unknown, context: DraftResolutionContext): boolean {
687:  if (!checkOverlayEntryPath(entry, value, context)) {
814:    if (entry && !checkOverlayEntryPath(entry, value, context)) {

$ grep -n validateRemainingOverlayEntry .claude/hooks/infrastructure/handoff-resolver.ts
exit:1 (no output)
```
One call site (line 663) inside `checkOverlayEntryPath`; two callers (`resolveOverlayEntry`, `applyRemainingOverlayInputs`).

### C3 — existing assertions unedited and green
`git diff --stat` for test file: only +20 insertion, no edits:
```
.claude/hooks/tests/handoff-resolver.test.ts | 20 ++++++++
```
Pinned reasons still present and green:
```
343:  expect(report.ambiguous_fields[0].reason, ...).toBe('invalid_overlay_missing_on_disk');
361:  expect(report.ambiguous_fields[0].reason, ...).toBe('invalid_overlay_path_security');
381:  expect(report.ambiguous_fields[0].reason, ...).toBe('invalid_overlay_missing_on_disk');
```
Suite green per C1 (51 pass).

### C4 — parity and contracts exit 0
```
$ export AKROGON_BASE=bd2ad80f48db2f5bb2c4ffe031391966875ef1e8
$ bun run hooks:parity
 13 pass / 0 fail — PARITY_EXIT:0
$ bun run contracts:verify
contracts: ok — CONTRACTS_EXIT:0
(warnings only for unrelated test-audit-backlink-portfolio malformed outputs_written)
```

### C5 — checksums regenerated last
```
$ bun .claude/hooks/scripts/generate-checksums.ts
Wrote 204 checksums to checksums.json
CHECKSUM_EXIT:0

$ git diff .claude/hooks/checksums.json | grep handoff-resolver
-    "infrastructure/handoff-resolver.ts": "73a6d2e36a7932f3aadfec4289699d7f806fc8f80d1f40b24a397ac104039d7f",
+    "infrastructure/handoff-resolver.ts": "9da418ab231f1a1dcf6f021c8878e042d434fb6b4cf1cf25f5531d66295986e1",
-    "tests/handoff-resolver.test.ts": "49edf1361ea35911b76c0e1d295c8ea1fa52ea6cc1bf006c13e1085b0caad841",
+    "tests/handoff-resolver.test.ts": "1817fcbdb93d14e76bf05edf3613882fa1807fc0d8bd8dd7decf18c24aad4f62",
```
No writes to owned files after this step.

## Changed files and reasons
- `.claude/hooks/infrastructure/handoff-resolver.ts`: added `checkOverlayEntryPath`, simplified `resolveOverlayEntry` to call it, deleted `validateRemainingOverlayEntry`, updated `applyRemainingOverlayInputs` caller, removed `resolveInRepo` import, simplified `parseCliArgs` prior-log handling and narrowed `values` to `Record<string,string>`.
- `.claude/hooks/tests/handoff-resolver.test.ts`: added `CLI accepts repeated --prior-log flags` test.
- `.claude/hooks/checksums.json`: regenerated via script (last write).

## Tests run
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` (before resolver edit): 51 pass, 0 fail — new test already green, expected.
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` (after edit): 51 pass, 0 fail.
- `bun run hooks:parity` with AKROGON_BASE set: 13 pass, exit 0.
- `bun run contracts:verify` with AKROGON_BASE set: ok, exit 0.
- `bun run hooks:typecheck`: exit 0 (extra check for Record narrowing).
- `bun .claude/hooks/scripts/generate-checksums.ts`: 204 checksums written, exit 0.

## Known limitations
None known. Note: checksums regen also added missing entries for untouched files (stale baseline drift); touched-file hashes are updated as required.

## Unverified criteria
None.
