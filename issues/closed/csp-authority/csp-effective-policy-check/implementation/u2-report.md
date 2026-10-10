# U2 report: csp-spine stages 7-8

Commit: 4245a2e1119dc7f78b3e4774ebf9ceaa1e709dc6 — "csp: implement spine stages 7-8 effective/served policy checks (U2)"

## Changed files and reasons

- `.claude/hooks/tests/csp-spine.test.ts` — replaced the two `test.todo` stand-ins with real stage 7-8 suites; added `CHECK_EFFECTIVE_POLICY`/`STAGE8_CAPTURE`/`FIXTURE_BASE_URL` constants, `CliFinding` type, `runCheckEffectivePolicy`/`cliFindings` helpers; updated header comment (stages 7-8 described as real/replay) and the stage-table test (every stage must be real or recorded — stand-in modes no longer permitted).
- `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json` — new committed capture, hand-written, shaped on the 2026-10-06 door proof: `/` 200 with the compiled `_headers` CSP + built `index.html` body (self-contained, no --dist-root needed); `/index.html` 307 with the same CSP and `location: /`; `/dyn` 200 with `content-security-policy: default-src 'none'` pinned via `expected_csp`. Provenance: source names it hand-written until the live Worker run, date 2026-10-08, command "n/a — hand-written", revision_hint 18abe39892abe7e52075325645d91e161c513591 (HEAD at commit time).
- `.claude/hooks/tests/fixtures/csp-spine/stages.json` — stage 7 mode "real", stage 8 mode "recording"; both provenance strings name the actual surfaces (CLI invocation; capture file + hand-written/live status); note updated.
- `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md` — new stage-8 entry: capture format (routes with status/headers/body?/expected_csp?), door-proof shape, hand-written provenance, and that scripts/live-worker-proof.ts replaces it with the live capture.

## Tests run

- `bun test ./.claude/hooks/tests/csp-spine.test.ts` — 18 pass, 0 fail, 141 expect() calls (stages 7 green + red, stage 8 replay + mutation red case all verified).
- `AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings in test-audit-backlink-portfolio docs only).
- `bun install` run in worktree first (D13).

## Known limitations

- The stage-8 capture is hand-written, not live evidence; provenance.source says so and U5 recaptures it. A later live capture will carry real served status lines/headers rather than the door-proof-shaped ones.
- The capture embeds the current built index.html; if the fixture page gains new request kinds, the embedded body stays valid (it is a record of what was served) but the live recapture supersedes it.

## Unverified criteria

None. ACs 1-6 verified by the green spine run; the stage-7 red case produces a finding with directive frame-src and the youtube request URL; the stage-8 red case fails exit 1 on the mutated capture.
