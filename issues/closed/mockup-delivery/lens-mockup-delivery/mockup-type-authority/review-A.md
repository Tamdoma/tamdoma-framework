# Review A: mockup-type-authority

- Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`
- Reviewed head: `4fd1a6b521566655d9272792676bc0a195aa3dc6`
- Plan decisions checked: D1-D8, including the 2026-10-08 implementation notes
  (`--check-mime` flag, release `--self-test`).

## Verification evidence (rerun at reviewed head)

- `bun test lens.test.ts lens-mockup-support.test.ts static-http.test.ts` —
  104 pass, 0 fail.
- `bun check-mockup-types.ts --self-test` — recorded-pass,
  mime-changed-names-extension, reorder-passes.
- `biome lint` over all touched code files — exit 0 (warnings only, no errors).
- Diff inspection of `doctor.ts`, `upload.ts`, `shared.ts` hunks, prose hunks,
  and release-script filesystem reads (`--recorded` arg and self-test fixture
  only; no Lens checkout read).
- Live evidence accepted from the report (same head): release match 18 pairs,
  doctor ok with `support` passing.
- No `AREA.md` in the diff; no index-pointer check needed.
- Changed behavior docs opened: `integrations/lens/README.md` (updated with the
  gate), producer prose (updated, no inlined lists), font gate and photo copier
  (correctly untouched per design exclusions).

## Findings

No Fix. All seven done-criteria hold with tests that would catch their failure,
both `checks` commands pass, and the wave-boundary `lens.test.ts`/README touches
in the U3 commit are declared in the report and required by the gate.

### Nits

- N1: `in` used on plain-object admission maps admits prototype-chain names.
  `validateMockupFile` (`shared.ts`) and `isMockupAdmitted`
  (`review-variants.mjs`) test `extension in LENS_MOCKUP_CONTENT_TYPES`; verified
  `("__proto__" in {}) === true` while `Object.hasOwn` is false, so a file named
  `x.__proto__` would pass pre-validation. Deferred: no realistic authoring path
  produces such names (producer-controlled variant paths), and the Lens validator
  stays final with fail-loud mirror semantics, so there is no consequence today.
  Promote to Fix if an untrusted path source ever feeds pre-validation.
- N2: MIME-mismatch gap wording says "lacks". `checkMockupSupport` reports
  `Lens lacks mockup type "<ext>"` even when Lens carries the extension with a
  different MIME. Deferred: the message still names the extension and the
  `deploy Lens first` remedy, and no MIME drift exists today (live check matches
  18/18). Promote to Fix if a real Lens MIME change makes the wording mislead a
  triage.

## Verdict

`nits`
