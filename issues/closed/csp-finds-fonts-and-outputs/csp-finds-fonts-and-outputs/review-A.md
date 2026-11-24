# Review A — csp-finds-fonts-and-outputs

- Base: `79ddb36cf2` (origin/main merge-base)
- Reviewed head: `a792e7f68f`
- Diff scope: `git diff 79ddb36cf2...HEAD` — 24 files, +329/−101.

## Verdict: ready

No Fixes, no Nits.

## What was checked

1. **Criterion 1 (discovery)**: `discovery.ts` returns
   `<project>/font-delivery.json` plus sorted
   `src/offers/<slug>/font-delivery.json`; both CLIs share it, so compile
   and recompute cannot diverge. `_font-delivery.json` and deeper paths
   are not discovered (sentinel test proves). Malformed discovered note
   exits 1 naming the file. Green:
   `check impl-csp-compiler: 0 implementation/check-impl-csp-compiler-1795355663833-3192161.log`.
2. **Criterion 2 (fixed outputs + exit 2)**: `REMOVED_FLAGS` is checked
   before value handling (flag-without-value still names the flag);
   outputs resolved under `path.resolve(project)` so cwd cannot matter;
   `src/emdash/csp-policy.json` written byte-equal only when `src/emdash/`
   is a directory. All covered by green cases in the same log.
3. **Criterion 3 (no caller carries the flags)**: swept
   `rg -uu -- '--font-delivery|--out-headers|--out-policy'` myself at
   review — only test rejection assertions, the two CLIs' own docs and
   `REMOVED_FLAGS` tables, and one historical recorded transcript
   (`fixtures/internal-gate-function/recordings/`, which also matches
   `write-policy` flags unrelated to this leaf — a transcript, not a
   caller). `check impl-removed-flag-sweep: 0
   implementation/check-impl-removed-flag-sweep-1795356406028-4122986.log`.
   Blueprint `development-build-verify` inputs verified live: bindings
   gone, `forms_path`/`analytics_config_path` intact; `font-setup`'s
   `font_delivery_path` input (design-stage note) correctly untouched.
4. **Criterion 4 (named tests)**: all green on head —
   `impl-csp-batch` (54/0), `impl-csp-spine` (20/0),
   `impl-write-profile-t60` (55/0), `impl-deploy-core` (467/0);
   `akrogon verify` on `a792e7f68f`: green.
5. **`Test-Change:` trailers**: all 11 branch-changed test paths
   (segment/basename rule) carry a trailer in `0058d6a77c` naming the
   change and reason; product commit `a792e7f68f` touches no test path.
6. **Docs**: `setup.md`, `build-verify.md`, `post-build-gate.md`,
   `csp-security-guide.md` name discovery + fixed outputs, carry no
   removed flag, and `setup.md` correctly drops the EmDash second run.
   No `AREA.md` in diff.
7. **Report/counts**: `grants: []`, no covered launches — count audit
   vacuous. `report.md` records the write-profile flake with both red
   logs, the load-39 host context, and the `--timeout 60000` green;
   marked `inconsistent` per the retry rule. Acceptable: the retry
   passed and the diff has no plausible cause in those timeouts.
8. **Exclusions honored**: `--embed` flag and its callers unchanged;
   no compatibility shim for removed flags (exit 2 as designed).

## Notes

- The `csp-spine` stage-6 test now exercises the writer's own
  `src/emdash/csp-policy.json` write instead of a manual copy — tighter
  to criterion 2, as planned.
- `verify-csp-freshness.ts` discovery runs on the resolved project path
  (checked `run()`): no relative-path hazard.
