# Framework developer checks

This folder is not shipped in a release. In a framework checkout, run the
full hook verification with `bun run hooks:verify`. The release
`package.json` does not carry that script, so client projects never inherit
the framework's own test lanes.

Run `bun run hooks:selftest` from the framework repo root so the `bunfig.toml` preload
isolates each test file in a temporary `.spec/` root. Use one
`<module>.test.ts` file per module with `bun:test`. Exercise hooks in
process or through `harness/run-hook.ts` inside the sandbox. Pass the
sandbox root to child processes. For fixture installs, use
`.claude/skills/_shared/libraries/fixture-install/index.mjs` to keep
packages out of the committed fixture.
