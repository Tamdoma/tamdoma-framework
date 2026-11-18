# brief-1 report — headers-cache-region unit 1 (writer region core)

Commit: 1694b0c1e0 (detached HEAD, one commit on top of e313dd0e0e, owned file only)

## Changed files and reasons

- .claude/skills/_shared/libraries/csp/scripts/write-policy.ts — the whole unit:
  - Exported REGION_BEGIN/REGION_END (# tamdoma:headers:begin/end) once, emit-map naming.
  - renderHeaders keeps its signature, returns the region text (markers + /* security block + workers.dev noindex + /_assets/* immutable Cache-Control, in that order); 'cache-control' joined RESERVED_HEADERS so security.headers Cache-Control refuses inside renderHeaders. mergeSecurityHeaders and compileCsp untouched.
  - New exports readHeadersRegion(fileText, filePath?) and checkHeadersRegion(foreignText, regionText, publicDir) per brief-2's call sites; internal parseHeadersBlocks / parseHeaderLine / pathProvablyDisjointFromAssets / starBlockIsSignature / mergeHeaders implement the block parser, provably-disjoint rule, legacy signature classification and marked/adopt/head-insert merge.
  - run() computes region -> mergeHeaders -> checkHeadersRegion -> writes both outputs; any refusal exits 1 with 'write-policy: <detail>' before either write.

## Tests run

- akrogon run-check --name 'u1-region-tests' -- bun test ./.claude/hooks/tests/csp-headers-region.test.ts
  -> check u1-region-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/headers-cache-region/headers-cache-region/implementation/check-u1-region-tests-1795021732194-536132.log
  13 pass / 5 fail. Writer describes: 11 pass, 1 fail (mismatch below). Verifier describe: 4 fail / 1 pass — expected red, unit 2 owns verify-csp-freshness.ts.
- akrogon run-check --name 'u1-compiler-suite' -- bun test ./.claude/hooks/tests/csp-compiler.test.ts
  -> check u1-compiler-suite: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/headers-cache-region/headers-cache-region/implementation/check-u1-compiler-suite-1795021734114-536619.log
  24 pass / 3 fail, all whole-file pins owned by unit 4: the two '[...blocks.keys()]' toEqual shape tests (lines ~553, ~575) plus 'expect(result.headersText.startsWith("/*\n"))' at line 317 in the formspark test. Brief predicted two; the third is a whole-file pin of the same class.
- akrogon run-check --name 'u1-typecheck' -- bun run hooks:typecheck
  -> check u1-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/headers-cache-region/headers-cache-region/implementation/check-u1-typecheck-1795021745560-537302.log
  verify-csp-freshness.ts and write-profile.ts still compile against the new exports.
- akrogon run-check --name 'u1-emdash-profile' -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
  -> check u1-emdash-profile: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/headers-cache-region/headers-cache-region/implementation/check-u1-emdash-profile-1795021840023-540483.log
  55 pass — mergeSecurityHeaders unchanged; the emdash writer CLI run still exits 0.

## Mismatch returned to A (not fixed — test file owned elsewhere)

- .claude/hooks/tests/csp-headers-region.test.ts:217 'expect(text.split("/*\n").length - 1).toBe(1)' is arithmetically
  impossible under the sibling assertions. split('/*\n') counts substring occurrences, not lines equal to '/*':
  the required region emits '/*\n' three times (the /* path line, the trailing '/*' of the workers.dev rule,
  the trailing '/*' of /_assets/*) and the byte-exact foreign '/images/*' line adds a fourth. Bun reports
  'Expected: 1, Received: 4'; no output satisfying '/*\n' + '/_assets/*\n  Cache-Control: ... immutable'
  + foreign '/images/*' kept can score 1. Likely intent: split('\n/*\n') (line-start) or the line-equality
  filter used on line 216. Every other assertion in the test passes.

## Known limitations

- Foreign workers.dev-pattern rule setting X-Robots-Tag in a marked file stays byte-exact (design-kept limitation, brief section 5).
- Unmarked adoption refuses every non-signature block on the three signature paths (second /*/workers.dev/_assets rule, missing or foreign names, non-signature workers.dev or /_assets content) as a partial signature; an unmarked foreign /* rule with only non-region headers is refused, while the same block inside markers survives checkHeadersRegion. This asymmetry is plan D4.
- readHeadersRegion carries an optional filePath parameter (default '_headers') so thrown errors name the file; brief-2's documented call signature works unchanged.
- An empty public/_assets directory also refuses (existsSync on the path) — conservative reading of the framework-owned folder.

## Unverified criteria

- Criterion 2 adoption test fails only on the impossible assertion above; all other writer criterion tests are green.
- The verify-csp-freshness describe stays red (4/5) — unit 2's scope, as planned.
