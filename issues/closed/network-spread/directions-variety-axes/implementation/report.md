# Report: directions-variety-axes

Serial-solo implement (every plan wave holds one unit). Base `77206757568c` (unchanged; rebase onto `origin/main` fetched clean — no refresh moved the branch). Committed head `edaf878509`.

## Changed files (product)

| File | Commit | Change |
|---|---|---|
| `check-homepage-directions.ts` | bcfd9fc8 | Required `lockup`/`pinning` per entry (missing or other value refused); `DIRECTION_SPREAD_RULE`, `LOCKUP_VALUES`, `PINNING_VALUES` exports; per-axis spread enforcement at n ≥ 3 (distinct ≥ 2, no value > floor(2n/3)). |
| `network-plan.md` | bcfd9fc8 | Entry schema shows both fields; rule 6 carries the spread-rule sentence verbatim. |
| `site-design.ts` | 66eb5e96 + edaf8785 | `PINNING_VALUES`/`HeaderPinning`, `PINNING_POSITIONS`, `HEADER_SELECTOR_PRIORITY`; `SITE_PACKAGE_PINNING` line in `SITE_PACKAGE_RULES`; `checkPackagePinning`. |
| `site-design.md` / `site-design-repair.md` | 66eb5e96 | `SITE_PACKAGE_RULES` block regenerated verbatim; spec-fields list gains `lockup`/`pinning`. |
| `check-design-instructions.ts` | 66eb5e96 | `SITE_KEYS` gains the two keys; `network-plan.md` must contain `DIRECTION_SPREAD_RULE`. |
| `.claude/skills/AREA.md` | 66eb5e96 | `check-site-design.ts` line notes the spec pinning read. |
| `design-prep.ts` | af217c98 | Spec writer carries `lockup`/`pinning` (create and repair share it). |
| `check-site-design.ts` | edaf8785 | Spec read at `<root>/00-network/homepage-design-specs/<site>.yaml`; absent file/no key stands down, other value refused, sticky/static checked via `checkPackagePinning`. |

One deviation found during U3: absent/no-key stands down, but a spec carrying another `pinning` value is *refused* (design D5 wording "any other value" — caught by the planned test `a spec carrying another pinning value is refused`). Implemented accordingly.

## Proof (committed head, plan order)

- `check directions-axes-green: 0 .../check-directions-axes-green-1793714447084-3898452.log` — C1: all 5 axis cases green (10×separate refused; 7/10 static refused; missing/other refused; 5/5+6/4 accepted; 2-site exempt).
- `check prep-axes-green: 0 .../check-prep-axes-green-1793714465474-3899513.log` — C2: create spec, repair spec, and field-less→plan-repair→repaired sequence green. One planned literal fixed in-branch (non-string-direction entry now declares the fields so its violation list stays the intended two; trailer on af217c98).
- `check instructions-axes-green: 0 .../check-instructions-axes-green-1793714470599-3918003.log` — C3: spread-rule verbatim agreement, `SITE_PACKAGE_PINNING` in the published block, new spec keys pass.
- `check pinning-green: 0 .../check-pinning-green-1793714477908-3921306.log` — C4: sticky-no-rule refused, sticky-with-rule passes, static-with-rule refused, absent spec stands down, other value refused, committed packages green under seeded `static` specs.
- `check spine-green: 0 .../check-spine-green-1793714479861-3931315.log` — widened directions fixture (both fields declared) passes the real gate.
- `akrogon verify` on `edaf878509` → `verify leaf edaf87850966030f45a903c63c8f4baa75d5c756: green` (setup + cheap; `.../check-setup-1793714485798-3934293.log`, `.../check-cheap-1793714505177-3934293.log`). Wall time ≈ 30 s total. merge_checks (verify attempt) run only at merge.

## Red-first evidence (planning, reverted verifier confirmed)

Red logs from plan.synthesis remain under this folder (`check-*-red-*.log`); the deliberate naive check (no spec-presence guard) was reverted and the no-spec case now passes on the real code (`pinning-green`).

## Known limitations

- `lockup` is declared, propagated to the spec and machine-checked nowhere in the package (no deterministic read of logo artwork exists). Its effect on generated designs is unproven — plan.md recorded this open limit.
- Pinning is checked against `chrome.html`'s header hook, the declared stylesheet and chrome style elements; a header pinned through selectors node-html-parser cannot parse is not detected (selectors that fail to parse are treated as non-matches).

## check.repair — 2026-11-03

F1 repaired at `e36647e536a79aab23b01ed2b520400680a34502`: chrome style-element CSS now participates in the same pinning scan as the external stylesheet. Reproduction test commit `396dc8dfa867742a8a2945288ec5c975ceb5c8f4` precedes the fix and fails before it. The planned save-check proof passes after it, 32 tests. All five planned test-file proofs pass on the repaired head, 103 tests total. Full command/log references and red/green evidence are recorded in review-B.md. The installed phase command requires a prior verification receipt, so `akrogon verify` runs configured checks, including the planned satellite fixture spine, before retrying the merge move.

Verification completed: `verify leaf e36647e536a79aab23b01ed2b520400680a34502: green`. Cheap log: `implementation/check-cheap-1793715104743-190505.log`. The real chain package check passed for both sites.

## merge — 2026-11-03

Rebased onto `e9c38efadb2057b2a565df0aacf99289a03a387c`, preserving both sides of an import conflict with package-text-repeat. Updated that newly merged leaf's repair-test fixture with the required directions fields in `f158fd0b07246220dc5e7780d2f3db83c7854e25`, with assertions unchanged and a cited Test-Change trailer. Its narrow test passes 9/9 after reproducing the original failure. Full merge verification passed on this head after one unchanged-head retry for an unrelated browser-session collision. The prior browser failure is recorded as inconsistent. Rebase, red/green logs and merge evidence are recorded in review-B.md.
