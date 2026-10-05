# Return 1: regenerate-fixture.ts produces the replay canned set

Commit: a6cb7bdc0b997ca5bf89deb4b3a57f756aa364cc

## Changed files and reasons

- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (+78 lines)
  - Added `replayCannedDir` constant (`.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output`) next to `fixtureRoot`.
  - Added `replayCannedSuggestions` (same `as const` style) transcribing the five tracked replay `suggestions` arrays verbatim, keyed by template name.
  - After the existing drip canned-write loop: `rmSync(replayCannedDir, { recursive: true, force: true })` then a loop over the same five templates writing `<promptHash>.json` envelopes with `model_used: "fixture-replay"`. Drip loop and drip content untouched.

## Tests run

- `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (from worktree root): `regenerated .../drip-cadence-fixture`, exit 0.
- `git status --short .claude/workflow/scripts/fixtures/satellite-update-replay/` -> empty (byte-identical, criterion 2).
- `git status --short .claude/skills/write-satellite-publish-cadence/test/fixtures/` -> empty (drip path unchanged, criterion 4).
- `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` -> 17 pass, 0 fail.
- Stale cleanup (criterion 3): dropped `junk-stale.json` into the replay canned dir, regenerated -> file gone, exactly five `<sha256>.json` files remain, `git status` empty.
- `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity` -> 17 pass, 0 fail.
- `bun run contracts:verify` -> `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio contracts).

## Known limitations

- None known. Note: `tsc --noEmit` with strict flags reports one pre-existing error at `regenerate-fixture.ts:421` (`BuildInputHashes` missing `chrome`, `chrome_plan`); verified identical on HEAD (stashed check), unrelated to this change, and `.claude/skills/` is outside `tsconfig.hooks.json` scope.

## Unverified criteria

- None.
