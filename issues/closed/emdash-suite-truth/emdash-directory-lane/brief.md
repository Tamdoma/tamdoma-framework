# Brief: emdash-directory-lane

## What

`test:emdash-conversion` (one `bun test` over the whole `.claude/skills/dev-build-emdash/test/` directory) becomes its own top-level entry in `framework:verify:core`, with a `--parallel` value (files run side by side) (B) from a measurement on the same host. The six hand-listed subset scripts that copy part of that directory (`test:static-parity`, `test:emdash-routes`, `test:emdash-launch`, `test:emdash-upgrade`, `test:emdash-offer-join`, `test:emdash-content-fixes`) and their lane entries are deleted. The receipt self-test (`scripts/verify-content-fix-receipt.ts --self-test`, today chained by `&&` inside `test:emdash-content-fixes`) moves into the existing `test/content-fix-flow.test.ts`, which already tests that script (C). The two remaining stale reds are fixed: the label expectations read the kit label catalog (`dev-build-astro/kit/emdash/labels/hr.json`), and the media-less import case follows Q3.

Consumes from `emdash-offer-production-hub`: the offer-flow tests green on main. Consumes from `emdash-consent-gate`: the spine's conversion stage and route-fidelity green on main and the spine on its own browser runtime. Without both, the directory cannot pass when placed in verify. This leaf's whole-directory pass is the proof that the spine full run passes (#941) (B); a later-stage spine red reported by `emdash-consent-gate` becomes a leaf the door adds to this leaf's `blocked-by`.

## Why

Hand-listed test scripts are the inflow of a stock of unrun tests: about 55 files in this directory reach no verify lane today, every new file starts unreached, and the same drift came back after chart `emdash-base-red` (2026-10-27). One directory script reaches new files by construction and removes the copies. Reports #941, #942 and #945 were filed because these tests did not run in verify.

## Done-criteria

1. Every test file in `.claude/skills/dev-build-emdash/test/` runs exactly once per framework verify run, through one directory script, and no other verify script names a file in that directory. Proof: `bun run test:wiring-checks` (in the destination's `checks`), whose alias test reads `package.json`.
2. A new test file added to that directory runs in verify with no script edit. Proof: one deliberate break on the leaf branch (a new always-failing file in the directory) turns the directory script red; it is removed before review.
3. The directory script passes on the leaf head, including the spine full run, and a failing test title from a file in the directory resolves to that script for rerun. Proof: the directory script exits 0; `.claude/hooks/scripts/rerun-named-failures.ts` given a test title from a file in the directory (the `bunTestScript` path, which rejects `&&`) selects `test:emdash-conversion` (B,C).
4. The acceptance label checks, Croatian and English, read every expected value they assert (field labels, block labels, select options) from the kit label catalogs (`dev-build-astro/kit/emdash/labels/`) instead of hand-copied strings, and pass against the current catalogs (B). Proof: the label tests pass on head, the Croatian case red on base (#942, #945).
5. The media-less import case is settled by its cause, found first from the commits after 2026-10-27 that touched fill, export or import: if a real path still exports a zero-principal package, the case is built through that path and passes; if none does, the case and the skip branch in `scripts/import.ts` that only it reached are deleted together with the commit cited. A product regression stops the leaf and is reported to the door. Proof: the import tests pass on head, and the report names the commit.
