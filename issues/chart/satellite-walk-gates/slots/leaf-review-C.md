# Leaf review, slot C

Citations read 2026-12-02. Paths relative to `.claude/`.

## leftover-pairs-reach-gate

F1 (missing consumer). design.md, design-prep surface: deleting the blocked half leaves `prep.blocked` in `homepage-design-prep.json` unsettled. Two scripts read it as a required array: `workflow/scripts/record-homepage-chain.ts:425,669,1033` and `workflow/scripts/run-satellite-live-replay.ts:1026`. If the field goes, `.blocked.length` throws.
Change: add both scripts to owned surfaces and state that the field is removed there too.

F2 (criterion 5 cannot be met as written). "No file in the repository" includes a recorded transcript that names the file twice: `workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/dispatch-2/transcript.jsonl` (grep count 2). A recording is not hand-edited.
Change: scope criterion 5 to scripts, docs and tests, excluding recordings.

F3 (owned surfaces incomplete). Two tests outside the named list pin the blocked file: `skills/dev-render-satellite/test/text-gate.test.ts:95,367` and `skills/dev-render-satellite/test/run-render-sites.test.ts:547-548`. The doc list also misses `rendered-review-verify.md` step 4, which names the `blocked rows for <sites>` halt line (:41).
Change: add the two tests and step 4.

F4 (criterion 2, wrong run). The absent-file and unparsable-file cases cannot show in "that verify run" on a network of two or more sites. Verify halts `VARIETY_FINDINGS_MISSING` or `VARIETY_FINDINGS_INVALID` before STATUS (`skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:1091-1106`).
Change: say those two cases are shown through the status report's own per-network run.

## photo-gate-holds-reply

F5 (criterion 3 not reachable inside owned surfaces). Gate args bind only non-empty string values from the handoff (`hooks/infrastructure/verification-gates.ts:270-278`). `site_ids` is an array and optional, so `${site_ids}` returns `GATE_INPUT_UNBOUND` in both the subset and the default case. The script gets no handoff path either. The design excludes hook changes and lists this as "open for the plan", but criterion 3 depends on it.
Change: decide before handoff. Smallest option inside the leaf: `photo-gate.ts` writes its resolved target list to a run record on every run, `awaiting_reply` included, and the gate script reads it. Then add `photo-gate.ts` to owned surfaces for that write. Otherwise lift the hook exclusion for array binding.

F6 (criterion 4, contradiction). "Sites below that version still treat a missing file as empty" holds for render-sites only. The design-prep floor carries no version condition. A site below `PHOTO_MIN_VERSION` can never get a file, because the gate halts `PHOTO_RENDERER_UNSUPPORTED` (`skills/dev-render-satellite/scripts/photo-gate.ts:447-452`).
Change: state that the design-prep floor applies the same version condition, or that such a site halts there with the upgrade route.
