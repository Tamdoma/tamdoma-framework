# Review B: chrome-copy

Base: `ccf6365578f73af526dbc905b5276e1b6a78663b`
Reviewed head: `4065ec3213927a31dca8e3927f5120a0f46dd0ef`
Verdict: `fix`

Blind review; peer review not read. No `AREA.md` in the diff. No
documented behavior changed beyond the plan's doc list; the
`docs/`, skill SKILL.md, and subroutine greps for stale nav, footer,
404, and chrome claims found nothing stale.

## Verification evidence (reviewer-run on the lane)

- `chrome-copy-e2e.test.ts`: 1 pass, 45 expects (implementer run at
  `a13078cc4`; the later head only retouches
  `variant-assignment.test.ts`, which the e2e never reads).
- Closure check on `renderers/1.2.0`: 11/11 files match, version
  1.2.0, released versions byte-untouched.
- Audit `run-fixtures.ts`: 122 PASS, 0 FAIL (implementer run,
  unchanged since).
- Base-vs-lane suite probe (scratch worktree at base, since
  removed): `editorial-identity-e2e` 2/0 base vs 1/2 lane,
  `content-batch-negative` 5/0 base vs 3/5 lane,
  `readable-outbound-links-e2e` 10/0 base vs 9/10 lane.

Implementation matches the plan on every decision D1-D14 and honors
the design exclusions (no menu button, header behaviour, captures,
or photos touched; `menu_label` carried and validated only). The
`site/chrome` unit-id deviation from the plan is sound and recorded.

## Findings

### F1: readable-outbound-links e2e broken by the new required chrome.json

AC5.1 fails: `verify-network` exits 1 (`HALT_NOOP`) because the
suite's fixture sites ship no `04-content/chrome.json` and the new
gate halts `VERIFY_CHROME_MISSING`. Repro:
`bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
→ 9 pass, 1 fail on the lane; 10 pass at base. Cites brief
criterion 9 (no new redness; precedent: `editorial-identity u9`
repaired red suites from new required fields). Repair: can a valid
`chrome.json` per fixture site matching `sectionRoots` of its
sitemap, same as U3 did for `verify-network.test.ts`.

### F2: content-batch-negative broken the same way

`full lane passes with no API key` and `unmapped finding leaves no
repairs envelope` fail (3/5 lane vs 5/5 base): the chrome halt fires
before the exercised paths, so the second case never reaches
`UNMAPPABLE_FINDING`. Same repair as F1 in that suite's fixtures.

### F3: editorial-identity e2e broken the same way

Main case fails at `verify-network` exit 1 (`HALT_NOOP`) instead of
the expected findings flow (1/2 lane vs 2/2 base). Same repair in
`editorial-identity-e2e.fixtures.ts` (affected sites suffice; the
peer is never read by verify).

### N1: backwards comment on the chrome default

`build-record.ts` says "chrome predates the key" where it means
records predate the key. One-line wording fix on the
backward-compat path.
