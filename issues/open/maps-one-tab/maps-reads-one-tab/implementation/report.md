# Implementation report: maps-reads-one-tab

## Branch state

- Refresh at pass start: leaf branch rebased onto `origin/main`; prior base/head `26fe92195e85041d8639e0e7f334bee0de2aef3e` (no leaf commits yet, fast-forward), new base `39324d9017e5ce5a30095fbf1f84085257421823`, no conflicts.
- Base: `39324d9017e5ce5a30095fbf1f84085257421823`
- Committed head: `cbce054920f4dc7b0dfdad637aba5a3401b80055` — `fix(arch-discover-providers): read maps listings in the launch tab, one stop per batch`

## Changed files and reasons

- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` — the leaf's only owned surface, three edits per plan D1/D2/D3:
  1. Read-section intro: resolve the batch tab once with `blepsis list_tabs` (the `about:blank` target the launch opened, the first when several show), every provider read runs `blepsis navigate <target> <url>` against it, no `open_tab`; a lookup failure halts `PROVIDER_MAPS_READ_FAILED` with the lookup as the failed operation.
  2. "Open the listing": both `open_tab` invocations replaced with navigating the batch tab (surfaced Maps URL direct, scoped search URL otherwise); the select-business, name-and-city confirmation, ambiguous-identity halt and accepted-URL sentences unchanged verbatim.
  3. End-of-read sentence: `blepsis stop <target>` once after the last provider's read instead of per provider; the `blepsis quit` clause unchanged verbatim.

No test files touched, no `Test-Change` trailer owed. No worker run: serial-solo per plan D5. No implementation-only constraint was missing from plan.md; nothing appended under `## Implementation notes`.

## Commands run and results

- Planning-kept surface evidence (check surface-grep: 0 `implementation/check-surface-grep-1795913833841-480634.log`): `open_tab` only at line 20 pre-edit; no other per-provider tab language in the skill.
- `akrogon verify` on committed head `cbce054920f4dc7b0dfdad637aba5a3401b80055`, base `39324d9017e5ce5a30095fbf1f84085257421823`: green. `verify setup: 0` (`implementation/check-setup-1795913913993-523706.log`), `verify cheap: 0` (`implementation/check-cheap-1795913936056-523706.log`). Wall time: minutes (about 7 minutes total for both runs).

## Done-criterion proofs

### Criterion 1 — every provider read in the launch tab, one `navigate` per provider, no `open_tab`, one `stop` after the last read; confirmation, halts and `quit` unchanged

The criterion locks its own proof: the reviewing seat reads the step against charting proof p1; no wording test is added, no proof command exists. Evidence for the review read:

- The diff of `search-providers.md` on head `cbce054920f4dc7b0dfdad637aba5a3401b80055` versus base `39324d9017e5ce5a30095fbf1f84085257421823` (3 insertions, 3 deletions, one file).
- Charting proof p1 at `issues/chart/framework-small-fixes/forks/maps-one-tab.md` in the main checkout: `navigate` reuses the launch tab across several pages on one target id, no new page target (headless).
- Post-edit surface check: the only `open_tab` string left in the skill is the negation "no `open_tab` runs" in the intro sentence; both invocation sites are gone.

Result: proof is the review read, pending at check.review — no mechanical proof exists by design.

## Known limitations and unverified criteria

- Headed window behavior under Hyprland is unproven (p1 was headless by hard limit); recorded in plan.md and the design as a deliberate exclusion.
- No end-to-end live batch run exists: the design excludes a live headed Google run during implementation (operator's screen, signposts 5a). The runtime behavior of the prose step is verified by the review read only.
- The `about:blank`-first-when-several tie-break is unexercised: p1 observed exactly one `about:blank` launch tab; the multi-blank case (an extension opening extra blank tabs) is covered by the halt path, not observed live.

## Paid sessions, credentials, retries

No paid calls, no env inputs (`env_names` empty, no `Missing:` lines), no red checks, no retries, no known-red judgment needed, no blocked checks.
