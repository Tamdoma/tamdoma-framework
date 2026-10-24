# Leaf review B

Paths below refer to the supplied scratchpad `leaves/` tree unless repository-relative. Disagreements only.

## review-case-recorder

**F1 — The byte-identity criterion compares pre-run inputs with post-run outputs.**

- Change `brief.md:19` and `design.md:38,50`.
- Evidence: `run-unit-outcome-proof.ts` `seedPriorReview` writes `review_session_id: unit-outcome-seed/<site>`. `runKind` snapshots the **post-run** consumer tree, including worker outputs. The committed `rendered-review/seeded-files.json` labels itself accordingly, and its recorded `site-review.json` has `review_session_id: unit-outcome-rendered-review-r1-b1/u7-judge`. A faithfully converted seed cannot make its prior-review input byte-identical to that overwritten output. Copying the output into the seed would change model-facing input and invalidate the claimed recording reuse.
- Replacement criterion: “The converted stub case reproduces the original recorder's pre-launch model-facing input bytes, including the seeded prior review. The existing recording continues to replay against its preserved post-run snapshot and the case's expected verdict.”
- Replacement architecture: “Compare converted seeding with the original seeder's pre-launch inputs. Keep the existing post-run snapshot as recorded output, not as the definition of original input.”

## phone-chrome-fit

**F2 — The named existing browser proof path is not Playwright automation and does not supply the promised trace.**

- Change `design.md:46`; the same correction applies to `design-profiles/design.md:43`.
- Evidence: `.claude/skills/_shared/libraries/page-measure.mjs` imports/spawns the `blepsis` transport and sends operations through `bcOk`/the serve session. `managedChromiumPath` supplies the installed Chromium executable. That does not make its automation Playwright-based or enable Playwright tracing. Standing design requires browser proof flows through Playwright, headless Chromium and trace on.
- Replacement: “Use the existing Playwright test runner directly for browser interaction proof, with headless Chromium and tracing enabled. Run the real capture/measurement consumers for capture-contract evidence. `page-measure.mjs` uses blepsis automation with a Playwright-installed browser binary; it is not the Playwright trace mechanism. No new proof runner is built in this leaf.”

## design-profiles

**F3 — The producer promises to preserve the phone leaf's output without depending on it.**

- Change `state.yaml:6`, add the consumed output under `brief.md` What, and retain the responsibility at `design.md:31`.
- Evidence: `design.md:31` says this leaf keeps phone-chrome-fit's header fit and re-measures pinned offsets per profile. `phone-chrome-fit/design.md:34` explicitly assigns that later work here. Yet both leaves can currently implement and merge independently. If phone chrome lands after profiles, its measurements with today's fonts can replace the profile-specific result. Both own `templates/styles.ts` and new frozen releases.
- Replacement state: `blocked-by: [phone-chrome-fit]`.
- Replacement brief text: “Blocked by phone-chrome-fit: consumes its wrapping header, reachable toggle, phone fit measurements and pinned-offset behavior. Apply every profile without regressing those outcomes and re-measure pinned offsets using that profile's fonts.”

**F4 — The named spine stage has no criterion in its owning leaf.**

- Add a done-criterion to `brief.md` after line 26 and its owned surface to `design.md` Leaf architecture.
- Evidence: `review-profile-teeth/design.md:62` assigns the real profile-assignment/render stage to design-profiles. Its brief has no spine criterion. Shapes, Preflight and validation, requires each stage-owning leaf to carry a criterion putting its stage in the spine. The existing `.claude/hooks/tests/unit-outcome-spine.test.ts` currently exercises unit-outcome stages, not this profile-render chain.
- Replacement criterion: “The chart spine consumes this leaf's real profile-assignment and render outputs, with obsolete stand-ins for that stage removed.”
- Replacement architecture: “This leaf owns the assignment/render stage in the existing spine test surface. Review-profile-teeth owns joining that stage to its recorded captures/reviews and real verify/repair stages. Use the existing test runner; any additional runner machinery must be supplied by the prerequisite recorder leaf.”

## header-mark

**F5 — Fresh preview requires an assignment that does not exist, and the contract forbids creating it.**

- Change `brief.md:8,19` and `design.md:36,44`; add `photo-gate.ts` and the existing favicon lifecycle integration to owned surfaces.
- Evidence: `photo-gate.ts` `prepareSite` sends only mode/site root/site id to the frozen bundle. It invokes no favicon allocator. `site-dist.ts` prepare uses `favicon: null`. `render-sites.ts` `renderSites` creates the favicon plan later, and `commitFavicon` creates the first record during final render. For a fresh site's photo preview there is therefore no existing favicon record to read. A header leaf restricted to read-only records cannot satisfy every-render-mode output. Existing-record preservation is valid, but an absent record cannot remain absent while supplying the required recorded mark.
- Replacement: “Preserve existing favicon assignments, recipes and bytes. For a fresh site, integrate the existing network favicon allocator into photo preparation, materialize its first assignment/PNG before returning page previews, and reuse that same assignment during final build. Pass the plan/record through the prepare request as needed. No second allocator and no reassignment of existing marks.”
- Replacement criterion 2: “Rendering preserves every pre-existing favicon record, recipe and PNG. A fresh prepare may create the site's first assignment through the existing allocator; subsequent prepare, preview and final renders reuse it unchanged.”

## review-profile-teeth

**F6 — Reaching the human checkpoint with a second failure has no transition owner.**

- Change `brief.md:10,24` and `design.md:74,84` to assign the transition's consumers, not only a counter in verify.
- Evidence: blueprint `satellite-network-v2.md`, Close Branches, says a repair gate advances only after acceptance with an empty repairs list. `network-review-verify` is the repair gate preceding `network-human-gate`. `verify-rendered-review.ts` produces the review/repair envelope. Its current owned changes do not give the phase/status consumers a disposition meaning “repair limit reached, request operator decision while retaining a failed review.” Merely suppressing a second repair risks presenting an empty repair list as acceptance. Merely halting stops at the review gate, not the named human checkpoint.
- Replacement criterion: “A second judged failure ends automatic repair and creates an operator-decision state naming the site while preserving the failed verdict and blocking approval/purchase/deploy.”
- Replacement architecture: “This leaf owns the repair-cycle counter and the phase/status consumer changes that carry its exhausted disposition to the operator. Name the `advance-phase.ts`/gate acceptance and status-report integration before implementation. An empty repair list must not turn an exhausted failed review into acceptance. If the intended behavior is only a halt at the current review gate, explicitly amend the claimed human-checkpoint outcome.”
