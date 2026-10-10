# Review A — action-function-checks (check.review, initial)

Base `08a6c3a0d`, reviewed head `e83e3f9a7` (8 commits).

## Verification evidence

- `git diff 08a6c3a0d..HEAD` — 127 files: lib/CLI changes, four guidance
  docs, validator doc (Gate 10 geo-only, Gate 13 added), verifiers,
  fixtures, action-check suite, action-activation e2e, spine test +
  capture.ts + re-recorded stage-2, package.json wiring, 2 citation
  commits.
- AREA.md path check: every path named in `.claude/hooks/AREA.md` and
  `.claude/skills/AREA.md` resolves (`hooks/index.ts`, enforcement engine,
  `validation/`, `spec-sandbox-preload.ts`, `_template`, `_principles`,
  `_shared` libraries/scripts, `skill-shape-contract.md`,
  `arch-discover-providers/`). No dead pointers.
- Scrub greps: no `CTA_TERMINAL_MISSING` / `CTA-terminal` / `rule 17` left
  in `.claude/`, docs, fixtures. Only historical mention inside
  `declared-surfaces` recording `log.md` (a record, correctly untouched).
- Rule-17 numbering preserved (18/19/21 unrenumbered) — verified in
  contracts.md.
- Reproduced `contact-mismatch` finding live via `checkBinding`:
  business `+1 (555) 010-0100` vs literal `(555) 010-0100` emits
  `contact-mismatch` (same NANP number).
- Suite evidence from the implementation report re-verified at review
  time: action-check 16/16, composition-rules, canonical-section-coherence,
  hero-check, spine 71/71, e2e 5/5, hooks:parity, contracts:verify,
  hooks:typecheck clean, hooks:selftest 2984 pass / 0 fail.
- `arch-design-landing-wireframe/` untouched in the diff (criterion 7).

## Findings

### Fix

**F1 — `contact-mismatch` fires on NANP country-code formatting.** In
`candidate-binding.js` `normPhone`, `+1 (555) 010-0100` (a business-source
value) normalizes to `15550100100` while the same number written
`(555) 010-0100` normalizes to `5550100100`; the comparison is strict
digit equality. Realistic source: `business/info.md` `phone` written with
the `+1` prefix (standard intake form) against copy carrying the number
without it — a real content source, not handcrafted. Consequence today:
a Gate 12/13 `HALT` on a composition whose phone/email is factually
correct, misrouting a false finding to `design-create-compositions`.
Criterion hit: criterion 2 (matching contact must pass). Fix: normalize
NANP numbers to a canonical comparison form (drop a leading `1` on an
11-digit value, or compare on the last 10 digits) inside `normPhone`.

### Nits

- **N1** — No action-check case exercises a same-page `#frag` anchor that
  is absent while the page's own route is known (`/route/` in fragments,
  `#frag` missing). Symmetric logic makes a failure unlikely; a case would
  close the only untested fragment branch. Missing evidence to promote:
  a defect demonstration.
- **N2** — `--intake-root` without `--forms-config` is accepted and
  silently unused (the CLI enforces the reverse pairing only). Repro:
  pass `--intake-root` alone; flag is ignored. Deferred: harmless.
- **N3** — `UNVERIFIED` lines print inside the per-page loop while
  findings print after; stdout order interleaves records before findings.
  Deterministic output, verifier sorts; cosmetic only.
- **N4** — Validator Gate 13 text does not state whether it is the same
  CLI invocation as Gate 12 with flags or a second pass; either reading
  is valid. Cosmetic wording.
- **N5** — `PHONE_PROP`/`EMAIL_PROP` match `*tel*`/`e-mail` variants
  broadly (`telegram` escapes via `(^|_)tel` anchoring, but a prop like
  `notify_email_copy` only fires when a real value mismatches — benign
  over-reach. Deferred: fires only on actual contact-shaped values.

## Verdict

`fix` — F1 is a real defect with a concrete false-HALT path; all other
observations are Nits.
