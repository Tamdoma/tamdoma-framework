# Brief 3 — prep emits homepage-variety + peer captures (U3, S4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/network-variety-review-u3`
Wave: W2. Chunks that must land first: U1 (records constants `VARIETY_SPEC_FILENAME`, `VARIETY_FINDINGS_FILENAME`), U2 (batch `units:` mapping for `homepage-variety` — prep `fit`/`create` halts on an unmapped `unit_type`). Shared test resource: none.

## 1. Goal

Prep's designed-network path captures every config site's `/` and appends the `homepage-variety` network unit, per plan D1 (peer captures), D3 (variety unit last, batch-carried), D14 (spec file), D18 (stale-peer recapture + halt), contract bump to 5.

## 2. Numbered acceptance criteria

- C1. With a designed site present and peers at other states (open, awaiting-repair, awaiting-review, rendered-review), prep captures `/` for every configured site and emits a `homepage-variety` unit whose unit file is `08-review/variety-spec.json` with `{ sites: <all site ids>, capture_manifest_paths: { <site>: <abs path to its capture manifest> } }`; the unit is appended last.
- C2. With a designed site present and no peer, spec holds only the designed site and the unit still emits.
- C3. Re-run after peers' captures exist: peers are not recaptured (reused), spec refreshes, the designed site is not re-dispatched.
- C4. A peer whose `capture/manifest.json` is missing or whose `capture_manifest_hash` mismatches the manifest file's sha256 is recaptured from disk, not assumed captured.
- C5. A peer in a state that cannot be captured halts `HALT: PEER_CAPTURE_UNAVAILABLE: <site_id>` naming the site and why (missing dist or review record).
- C6. With no designed site, no variety unit and no spec file — byte-identical to today's behavior.
- C7. `CAPTURE_CONTRACT_VERSION` is 5; when `anyDesigned`, the fingerprint payload covers every config site's `site_id`, `revision`, `dist_tree_hash`, `capture_manifest_hash` plus `homepage_variety: true` (undesigned peers may carry `capture_manifest_hash: null`). When undesigned, keep the previous open-sites-only payload so an old prep handoff resumes.

Planned tests (in the lane diff; run only these):

- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-prep`
  Expect all five `variety-prep` cases green after this unit.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — full file; note `CAPTURE_CONTRACT_VERSION` (line 33), `fingerprintPayload` (line 72), the designed-site branch (line 99), the dispatch fingerprint (line 141), per-state capture (line 185), the unit request (line 245), and where `spec.unit_requests` is written (line 284).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `captureSite`/`readCaptureManifest` signatures.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `VARIETY_SPEC_FILENAME`, `writeJsonAtomic` usage; `captureManifestHash` (line 107) and exported async `hashFileBytes(filePath)` (line ~809) for comparing a peer manifest's hash vs the file's sha256.
- `.claude/skills/_shared/libraries/homepage-design.ts` — `hasHomepageDesign`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Edit only `prepare-rendered-review.ts`. Concretely:

- `CAPTURE_CONTRACT_VERSION` 4 → 5, comment updated.
- `fingerprintPayload` gains an `allSites` branch: when `anyDesigned` build entries from `config.sites` (peer `capture_manifest_hash` from its manifest when one exists, else `null`) plus `homepage_variety: true`; otherwise the existing open-sites payload unchanged.
- Dispatch fingerprint (line ~141): same all-sites set when `anyDesigned`.
- Per-state loop (line ~185): add a peer branch — `awaiting-repair`/`awaiting-review`/`rendered-review` sites in a designed network get `captureSite(siteId, { kind: 'page', url_path: '/' })` (awaiting-review keeps its existing `/` entry; ensure no double entry). A peer whose `readCaptureManifest` result is missing or whose `capture_manifest_hash` mismatches `await hashFileBytes(manifestPath)` is recaptured; a peer whose state cannot supply a capture record (e.g. no dist / unknown state) throws `PrepHalt` with message `PEER_CAPTURE_UNAVAILABLE: <site_id> — <why>`.
- Unit request: when `anyDesigned` and `capturesComplete` (the full-capture path only, not the resume path — spec file must only be written on the full-capture path per plan S4), write `network/08-review/variety-spec.json` `{ sites, capture_manifest_paths }` (all configured site ids, abs paths under `network/<site>/08-review/capture/manifest.json`) via `writeJsonAtomic`, then append `{ unit_type: 'homepage-variety', unit_id: 'network', path: <abs spec path> }` to `spec.unit_requests` after the site entries.
- Keep `hasHomepageDesign` checks consistent with the existing anyDesigned computation.

## 5. Do-not, reasons and exceptions

- Do not emit peer site units — peers are comparison inputs, not review units (plan N-correction).
- Do not write the spec on the resume path (old handoff path) — the findings file it points at must describe current captures only.
- Do not add a second variety unit or a repair-request file — verify owns requests.
- Do not write or edit tests; do not touch other files. Restating: one file, the listed behaviors; conflicts return a mismatch.

## 6. Ordered steps

1. Contract version + `fingerprintPayload` all-sites branch (C7).
2. Dispatch fingerprint branch (C7).
3. Peer capture branch incl. stale-hash recapture and `PEER_CAPTURE_UNAVAILABLE` (C1, C4, C5).
4. Spec write + unit append on the full-capture path (C1, C2).
5. Run `--only variety-prep`; all five green (C1–C6).

Advisory: 1 file, ~6 edits, under ~16 turns.

## 7. Commands

- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-prep` (via `akrogon run-check --name u3-prep -- ...` from the unit worktree)

## 8. Done-when, evidence and report

All criteria met; the five `variety-prep` cases green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
