# Review A: first-boot-acceptance

- Base reviewed: `b7b3010176` (origin/main)
- Head reviewed: `92041d27c5`
- Verify evidence: implement's green receipt `verify leaf 92041d27c5…: green`, setup log `check-setup-1795893329631-1143755.log`, cheap log `check-cheap-1795893350509-1143755.log`; criterion proofs `check-final-proof-served-page-1795893196047-1089500.log` (6/6) and `check-final-proof-firstboot-1795893324692-1091594.log` (46/46). No `checks` command rerun by this seat — no code change since, no missing evidence, no specific concern beyond the findings below, none of which a rerun would change.

## Verdict: fix

## Fixes

### F1 — draft-create registers no undo; a failing step leaves the acceptance draft page live

Actual realistic source: a real acceptance run against a client EmDash site — the exact invocation `subroutines/launch/acceptance.md` prescribes. The draft flow (run-acceptance.ts, `acc-draft-` block, lines ~200–230) creates a temp page (`draft create` POST), then any of `hidden-draft` (draft leaked), `publishRevision` failing, or `draft-publish` (not served) throws through `mark`. `runUndos` then unwinds the registry — which contains no entry for the draft because `registerUndo` is never called between the create and its happy-path DELETE (verified: no `registerUndo` in that region). The published, marker-bearing page `acc-draft-<stamp>` stays live and served on the client site. Consequence today: the failure mode design decision 4a was locked to eliminate ("live edits, temp pages and media left after a thrown step") persists on one of the six write paths — a leftover published garbage page on a client site. The happy-path DELETE additionally swallows failure with `.catch(() => null)`, so even a successful run can leave the draft when the delete 500s. Criterion hit: done-criterion 2 ("every write made so far is undone newest-first") and design 4a's stated pitfall. The fix is mechanical: register a `draft-create` undo deleting the temp entry right after the create succeeds, discharge it after a confirmed delete, and drop or surface the silent catch.

### F2 — no test catches a wrong served-read URL in check 5

Criterion 3 requires check 5 to find the values "at the urlPattern URL". The happy-path test (`check 5 writes all six values…`) never asserts the exact URL the product reads, and the stub's serving route matches only the URL's last path segment (test file lines 202–207: `segments[segments.length - 1]`). Trace: if the product regression read `base + "/" + slug` (the pre-leaf hard-coded behavior) instead of `urlForPattern(urlPattern, slug)`, the stub would still resolve the temp by slug and serve 200 with the content — the test stays green. Consequence today: a regression restoring the wrong URL shape passes the suite while first boot fails on real converted sites whose urlPattern carries a collection prefix (the class of site #908 is about). No test would catch this failure of the criterion's named aspect. The fix belongs to A (test work): record or assert the exact served URL (e.g. capture fetched URLs in the stub or add a route that 404s non-pattern paths) so the wrong URL turns the test red.

### F3 — leftover `eventDate` assertion fails first boot on verbatim-carrying homes

Actual realistic source: a real converted site whose home entry holds a date-typed custom field (the schema-driven conversion writes such fields; `eventDate` is the kit's own example). Check 5 now clones the live entry verbatim (design 5a: no field drops — the `delete fixtureData["eventDate"]` lines are gone), so the clone carries `eventDate` into the create. Yet the roundtrip assertions still contain the pre-rewrite check `"eventDate" in data` → `fail("5", …, "omitted date appeared after write")` (verified present in the rewritten checkFive). That assertion made sense only when the fixture deliberately omitted the field to test schema passthrough of omitted values; with a verbatim clone the field is present *by design*, so every such home fails first-boot check 5 with a false positive. Consequence today: criterion 3's happy path is unreachable on a real class of converted sites. The fix is mechanical: remove the stale assertion (the schema-passthrough behavior it once probed no longer exists as a fixture behavior), or reframe it against a field the clone provably lacks.

## Nits

- N1: test `acceptance reports a failing undo beside the original failure` asserts `undo.includes("menu write down") || undo.includes("undo")` — the second disjunct is trivially true for any `err.undo` content since entries carry the `undo <label>:` prefix, so the assertion cannot distinguish a *menu*-undo failure from any other. Reproduction: read the assertion. Deferred: the ordering test does pin undo semantics for other steps; promoting evidence would be a failing undo of a non-menu step passing this test.
- N2: the happy-path media DELETE keeps `.catch(() => null)` followed by unconditional `dischargeUndo("media-upload")` — a failed delete leaks the upload on a green run. Pre-existing shape the leaf did not widen; the failure-mode coverage now exists only on failure exits. Promoting evidence: a live run whose media delete 500s.
- N3: the acceptance draft flow hard-codes collection `pages` for create/publish/DELETE — a custom-collection acceptance target cannot pass this step. Outside both #909 (undo behavior) and #908 (check 5); likely a sibling epic leaf's scope. Promoting evidence: the epic assigning it here or an operator report from a `pages`-less acceptance run.
- N4: `seedTextFieldFor` falls back to `versions[0]` when `currentVersion` matches no version entry; a corrupt seed could silently write into a stale field shape. Seeds are machine-written consistently, so unreachable in practice today.
- N5: implement report records worker u1's early flake of served-page-proof test 4 (poll count 2 vs ≥3 on cold cache). Passed 5/5 since including both final proofs; no leaf-caused mechanism identified. Promoting evidence: a repeat on a warm cache.
- N6: plan.md slice 4 prescribed editing `scripts/check-emdash-cleanup-retained.sh` and `docs/manual/emdash.md`, neither of which exists in this checkout — plan defect, harmlessly skipped and recorded in report.md. No action.

## Docs judgment

Opened the doc pages for the changed behavior: `dev-build-emdash/SKILL.md` (subroutine tables), `subroutines/launch/first-boot.md`, `subroutines/launch/acceptance.md`, `.claude/extensions/emdash-cms/extension.md`. None specifies the old hard-coded fixture, `/pages/` literals inside check 5, or pre-undo failure semantics; the acceptance doc's "with revert" description remains accurate under the undo extension. No documented behavior changed; no AREA.md exists in the diff scope.

## Test-Change trailers (informational; B owns the formal judgment)

Two trailers present in range, matching the changed test files; the first-boot trailer cites design #908 for the dropped assertions and the redo-count narrowing cites check 4's legitimate temp — both consistent with what the diff shows.
