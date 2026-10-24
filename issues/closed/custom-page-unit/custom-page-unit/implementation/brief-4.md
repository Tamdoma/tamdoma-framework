# Sub-brief U4: happy-case recapture (paid, grant-bound)

## 1. Goal

Re-record the website-lane `happy` case at the implementation head so the recording shows the two new custom-page units. Plan decision D7(a), leaf criterion 4. This is a PAID model run under readiness.yaml grant 1 — exactly one run remains; a second attempt is not permitted.

## 2. Acceptance criteria

- `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/` is re-recorded by the real capture at this worktree HEAD: its `meta.json` `recorded_at` is newer than the previous recording and its artifacts contain a written `custom-pages/services.md` and `custom-pages/new-patients.md`, six manifest units total (`contact, homepage, new-patients, services, sports-injury, summit`), the two custom-page specs carrying `unit_type: custom-page`, `inputs.page_title` (`Services`, `Patient Resources`), `has_child_pages` true for `services` and false for `new-patients`, and `inputs.sections: null`.
- The capture exits 0. A nonzero exit or a `failure-happy-*` evidence dir is returned to A as a failed run — never rerun.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` header (case semantics: happy = prep, batch-lane create, write-batch dispatch, sync, verify route)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia/ia.md` — the seeded rows (already committed: `/services/` CUSTOM hub, `/new-patients/` CUSTOM)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- The capture writes into `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/` (recorded sessions, artifacts, meta.json). Commit the whole `website/happy/` diff it produces. No other file is owned.
- Chunks that must land first: already landed (U1 script + Step 4, U2 subroutine + registries, U3 fixture rows — all committed in this worktree's HEAD).
- The capture requires a clean committed worktree: you start clean; do not edit anything else before the run.

## 5. Do-not

- Run the capture EXACTLY ONCE through `akrogon run-check` (§7). The grant leaves one run; a failure is reported, not retried — this is a hard bound, not a guideline.
- Do not hand-edit anything under `website/happy/` — the recording is produced, never patched.
- Do not touch `inputs/refine/`, `inputs/repair/`, `review/`, `verify/`, `website/refine/`, `website/repair/`, `review-plants.ts` or any test file (later waves own them).
- Do not run `bun test` on `client-voice-spine.test.ts` lanes that read `review/`, `verify/`, `refine/` or `repair/` recordings — they are stale by design until A's later wave; their redness is expected, not yours.
- Return a mismatch or failure with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` (already vendored in most worktrees; run anyway if `node_modules` is absent or stale).
2. Confirm the worktree is clean (`git status --short` empty).
3. Run the §7 capture command once, with your shell timeout set to at least 1800 seconds (the capture takes ~6 minutes). This is the LAST remaining grant-1 run — a failure here is terminal for the leaf, so preserve evidence: on failure, copy the `failure-happy-*` dir's session transcript and prep log paths into your report verbatim.
4. Inspect the produced `website/happy/` diff: `git status`, `git diff --stat HEAD -- .claude/hooks/tests/fixtures/client-voice-spine/website/happy`. Verify the §2 artifacts exist: `artifacts/.../content/custom-pages/services.md`, `.../new-patients.md`, the six-unit manifest, the two specs' fields.
5. Run the §7 replay commands.
6. Commit all of `website/happy/` (message `test(custom-page-unit): recapture happy recording with custom-page units`, trailer `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/website/happy/ re-recorded at the implementation head under grant 1 after fixture IA gained the two CUSTOM rows; recorded output replaces the previous four-unit recording`).

## 7. Commands

- `akrogon run-check --name u4-happy-capture -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy --evidence-root /home/ivan/.akrogon/worktrees/framework/custom-page-unit-u4/.temp/happy-evidence` — cite the `check u4-happy-capture: <exit> <path>` line; a caller-named evidence root is kept, so on exit 1 the `failure-happy-*` dir under it survives — read its session transcript, quote the failing step in your report, and name the dir path (do not commit it).
- After a green capture:
  - `akrogon run-check --name u4-replay-prep -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'replayed happy prep'`
  - `akrogon run-check --name u4-replay-write -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'replayed happy write-batch'`

## 8. Done-when

Green capture, §2 artifacts verified, both replay runs exit 0, recording committed; report the commit id. If any replay stays red because it reads a downstream (review/verify/refine/repair) recording or a plant file, that is expected — verify the failing assertion names a downstream path before reporting it as expected, otherwise return it as a failure.

Changed files and reasons: <paths and why>
Tests run: <commands and check-line results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
