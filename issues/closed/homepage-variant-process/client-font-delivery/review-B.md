# Review B: client-font-delivery

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `621b9c025e6c5d5ff0b9276fd60a40ad0cf12cef`
Verdict: `nits`

Blind review. Peer's review not read. `debate: no`, so no positions or rebuttals exist.

## Coverage

Checked the full diff (77 files) against brief criteria 1-15, plan AC1-AC15, D1-D12, N1-N6, and design exclusions. No `AREA.md` in the diff. No `issues/` paths on the branch. No exclusion violated: no token-shape, variant-builder, `_variant-code`, Lens, or network-probe changes.

Changed behavior against its describing docs: check-21 header comment updated to the note-vs-dist rule; new script usage header states modes and exits; font-setup verification section names the note read; `verification-gates.md` and build-assembly checklists still describe evidence as `@font-face` or `<link>`, which remains true. One line: no other documented behavior changed.

Tests run real units on real files: both self-tests execute the shipped check functions against fixture dirs, no mocks. Output-line assertions target literal consumer contracts (HALT-matched codes), which is the allowed exception.

## Verification evidence

Reran myself (worktree root):
- `bun run test:font-inputs` → 11/11 `[PASS]`, exit 0.
- `node .../verify-astro-architecture.js --self-test-font-delivery` → 10/10 `[PASS]`, exit 0.
- Read `check-font-delivery.ts` fully: D3/D4/D5/N1/N2/N3/N5 hold, exact output lines, exit 1 on gaps, no network imports.
- Read rewritten `checkFontDeliveryEvidence` fully: D6/D7/N4 hold, exact `href` equality, traversal-contained `src` resolution, `{ok, files, message}` shape preserved and compatible with the check-21 reporter.
- Confirmed fixtures test what they claim: nested `fonts/brand/x.woff2` identical at variant and components stages; wrong-kit uses same host with different kit id; missing-weight has valid src files and lacks only the 700 face; all-sources-pass declares all four sources with correct access states.
- Read font-setup rewrite, all library hunks, gate insertions, and package.json wiring: AC1-AC3, AC6, AC7, AC11-AC13 hold; edits stay inside locked lines.
- Confirmed E2E logs exist with real output under worktree `.temp/homepage-variant-process/client-font-delivery/`.
- Relied on the report for `hooks:verify`, `skills:scan`, `contracts:verify`, `sections:scan`, and biome (all exit 0, full output described); no code change or gap of mine requires rerunning them.
- Confirmed the test-allowlist removal is prescribed by the failing test's own message and the SKILL.md catalog fix matches the new frontmatter. Confirmed undeclared `font_delivery_path` is not a contract defect: the suite's own fixture test states undeclared keys do not conflict.

## Findings

No Fix. Each item below is a Nit with its reason.

- N1: `font-setup.md` Step 4 templates `format('woff2')` and Step 6 templates `type="font/woff2"` for local families, but local files may be `.woff` or `.ttf`. Reason: an agent copying the template for a `.ttf` file emits a wrong format hint, which can make a browser skip a usable font. Suggest one line: match `format()`/`type` to the file extension. Not criterion-backed, so Nit.
- N2: build self-test asserts `missing-weight` with substring `weight`, which the missing-file message also contains (`... weight 400 400 ... has no src file ...`). Reason: a future fixture break that swaps those two failures would still pass for the weight case. Today's fixtures fail for the right reasons (verified above), so this weakens mutation detection only. Suggest asserting `covers` vs `src file`. Nit.

## Limitations and unverified

None. Report limitations (no kit probing, `font-family`-only scan, numeric weights, missing publish Steps 2.5/2.6, out-of-scope Google lines, coverage-file side effect, CSP `#` comments) are accurate and accepted.
