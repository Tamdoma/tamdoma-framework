# Return 2: canned staleness verifier + suite gate

Commit: c6bdb62ca03c268bd6395c38531840f22e61e661 `test(cadence-canned): canned pin verifier + gate before fixture regenerate`

## Red/green proof

Green at base:
```
$ bun .claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts
{
  "status": "pass"
}
EXIT=0
```

Red after `printf 'x' >> .claude/skills/write-satellite-publish-cadence/kit/prompt-templates/new-article.md`:
```
{
  "status": "fail",
  "failures": [
    "missing canned file for template new-article: expected .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/canned-llm-output/a16a975f8ba136c91edf0792d924b106c3d43251b13eba64a59f91feb5eaccd2.json",
    "unexpected canned files for templates new-article, refresh-without-rewrite, internal-linking, outbound-authority-linking, dilutor-refresh in .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/canned-llm-output: e981964fce6ae3b0bfdf73be0c5d8acfe7eaad55aa5052d9e181c3b4c722b710.json",
    "missing canned file for template new-article: expected .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/a16a975f8ba136c91edf0792d924b106c3d43251b13eba64a59f91feb5eaccd2.json",
    "unexpected canned files for templates new-article, refresh-without-rewrite, internal-linking, outbound-authority-linking, dilutor-refresh in .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output: e981964fce6ae3b0bfdf73be0c5d8acfe7eaad55aa5052d9e181c3b4c722b710.json"
  ]
}
run bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts to regenerate the canned sets
EXIT=1
```

Green after `git checkout -- new-article.md`:
```
{
  "status": "pass"
}
EXIT=0
```

## Changed files and reasons

- `.claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts` (new): standalone verifier. Hashes the five prompt templates with sha256, requires each of the two canned dirs to hold exactly `<hash>.json` per template, and checks each existing file's `_schema_version`, `prompt_template`, `prompt_hash`, `model_used`, and non-empty `suggestions` with string `idea_id`s (mirroring the C1 contract in fixtures-verify.test.ts). Every failure names the template and the canned dir; exit 1 prints the regenerate-fixture.ts command; pass prints `{"status":"pass"}`.
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`: one added line at 105, `run(["...verify-canned-prompts.ts"])` before the first `regenerate()` at line 106, so stale canned files fail red instead of being rewritten. Later regenerate() calls untouched.

## Tests run

- `bun .claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts` at base: exit 0, `{"status":"pass"}`.
- One-byte append to `kit/prompt-templates/new-article.md`: exit 1, failures name `new-article` and both canned dirs (output above). `git checkout` restored it: exit 0.
- `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: contracts: ok (pre-existing malformed outputs_written warnings in test-audit-backlink-portfolio only).
- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`: `drip fixture smoke: ok`, exit 0 (~1 min). `git status --short` afterward showed only the two changed files, nothing under the drip fixture.

## Known limitations

- Extra/unexpected canned files are reported against all five template names (the file set is a joint expectation), so a stray file names all templates rather than one. Still names the dir and the offending filenames.
- The `ponytail.md` read-first and `src/test-files.ts` mentioned in the brief do not exist in this worktree; Test-Change trailer convention was confirmed via recent git history instead (e.g. 2897ade6a).

## Unverified criteria

None.
