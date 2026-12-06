# emdash-trim-area C3: which leaf the boot-flake proof waits on

## Question

1. `emdash-trim-area` stopped `failed` at check.repair (review-B.md 2026-12-06, "C3 red: emdash serial-group proof needs unmerged verify-area-collapse, which is blocked by emdash-trim-area"). Its report (`implementation/report.md:679`) says the retained boot-flake family (deadline, local-dev, static-parity, route-fidelity, client-acceptance, crawl-compare) comes from cross-lane parallelism starving dev-server boots, which the serial group removes. How does the leaf move on?
   - (a) A's reading: there is no cycle. The emdash serial script and the heavy chain are built by `verify-area-lanes` (brief: "Split `test:emdash-conversion` ... the tests that start a browser, a server or a build go into one named serial script"), which has `blocked-by: []` and is in check.fix. The emdash design's exclusion line names `verify-collapse` because it was written before lane-shape moved the serial split to `verify-area-lanes`. Recovery: add `verify-area-lanes` to `emdash-trim-area` `blocked-by`; after `verify-area-lanes` merges, the watch runs `akrogon phase emdash-trim-area check.repair` (`--check` answers ok), and B rebases and proves C3 on the serial lane, together with F6 and F7.
   - (b) Move the C3 boot-flake proof into `verify-area-collapse` and land `emdash-trim-area` without it.
   - (c) Retire `emdash-trim-area` and supersede it under a fresh slug.

### Carries

- Leaf: issues/open/lean-tests/test-trim/emdash-trim-area/ (brief.md C3, design.md:202 exclusions, review-B.md:395-419, implementation/report.md:660-700).
- issues/open/lean-tests/test-trim/verify-area-lanes/brief.md:5,13-16; forks/lane-shape.md Taken; ISSUE.md supersession note.
- Locks: contracts not edited after handoff; flaky 1a (surviving browser, server and build tests run one at a time).

## Findings

- B, C, D (slots/emdash-c3-B.md, -C.md, -D.md): `verify-area-lanes` serializes only 4 of the 6 boot-flake files (`static-parity`, `route-fidelity`, `client-acceptance`, `crawl-compare`, in `test:emdash-conversion:serial` on its branch at `package.json:67`). `local-dev-deadline` and `local-dev` stay in `test:emdash-kit`, whose serial script comes from `verify-area-collapse`, so for those two the cycle is real. The report blames cross-lane contention, which an in-lane serial script does not remove (B F3), and a serialized lane would not prove contention was the cause (D). B routes F4's causal work and F7 to the writer, which needs check.fix, not check.repair (B W2, C).

## Taken
- Taken 2026-12-06 by A (semi-autopilot; the watch relayed the stop), after B, C, D: (d), A's option built from B's amendment and D's condition. The serial lane is not a proof input for C3. The leaf returns to its writer with the slot-less operator recovery `akrogon phase emdash-trim-area check.fix`. C3 for the boot-flake family is met inside the leaf as the brief already allows (`brief.md:15`): each R file is either deleted under the cut rule (a kept end-to-end test proves its outcome) or has its flaky cause forced red and then fixed in the owning test, helper or product source, gone after under the same forcing (for example the CPU-limited run the leaf already used for the spine). The writer also redoes F4's causal choices, F5 and F7 per review-B.md, and B repairs F6. No contract is edited, no slug changes, and `verify-area-collapse` keeps its blocker. Rejected: (a), whose wait does not cover the two kit files or the cross-lane cause (B, C, D); (b), which waives a handed criterion (B, C, D); (c), which C and D picked to break the cycle, but which redoes reviewed work, while (d) removes the dependency by the brief's own route (B: "The stop is a dependency, not a bad contract"). Dissent: C and D picked (c).
