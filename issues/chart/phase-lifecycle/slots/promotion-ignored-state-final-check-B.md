# Promotion ignore alternative: Slot B focused check

Read 2026-10-12. Read-only inspection of 53 `.spec` roots discovered under `/home/ivan/Work` to bounded depth, excluding node_modules, Git internals, issues, temporary trees and directory symlinks. This is a sample, not every consumer. File sizes/types and paths were inspected; no credential values are reproduced. Only this requested return file was written.

## 1. Pick, reason, cost

**D1. Keep filesystem-only promotion for this fix.** The operator permits changing ignores, so the old ignore policy is not an absolute constraint. Nevertheless, removing the ignore rule does not solve the complete problem: promotion only stages, step commits still exclude `.spec`, and interrupted moves still need recovery. Filesystem-only promotion fixes the actual failure with fewer changes and no accidental inclusion of existing runtime files.

**D2. If versioned results are desired, target `.spec/shared/deliverables/`, not all `.spec/shared/`.** The narrower subtree currently contains compact reports in the sampled consumers. It could be versioned deliberately with an explicit commit owner and media policy. Cost: correct parent-directory ignore exceptions, consumer-update behavior, scoped commit ownership, validation of staged files, and retry handling for promotion's still-ignored local marker. This is an additional publication decision, not merely deleting one ignore line.

## 2. Alternatives rejected or conditional

- **O1. Un-ignore all `.spec/`: reject.** Exposes handoffs, mutable hook state, backups, logs, workspace scratch/output, infrastructure configuration, client source documents and media to ordinary broad Git adds. It is much broader than saving approved results.
- **O2. Un-ignore all `.spec/shared/`: reject as stated.** Most observed large media lives under `shared/business/`, so this retains much of the size problem. `shared/infrastructure/` is also outside the requested promoted-result boundary.
- **O3. Un-ignore only shared deliverables: viable if versioning is explicitly wanted.** Do not assume existing promotion staging now succeeds: it adds both shared and local roots, and the local forwarding marker would remain ignored (`shared-promotion.ts:285`). A separate scoped commit path is also required because step commits exclude these files. Prefer explicit promoted-artifact selection over staging a whole shared tree.

## 3. Evidence, tier, source, date

All evidence read/measured 2026-10-12. Paths without a prefix are relative to the framework repository. Measurements are better-than-training evidence, not a secret-content audit.

- **E1 · operator:** the focused-check brief records permission to reconsider the ignore rule and the concern about large images/videos. The permission changes the available options, not the behavior of the existing commit code.
- **E2 · local measurement:** framework `.spec` uses **1.7 MiB on disk**. Its largest file is `.spec/orchestrator/handoffs/library-regression-1.libraries.md`, **137,278 bytes**. Hook-state JSON is **90,843 bytes**, with a **77,542-byte** backup. It also contains logs, temporary handoff fragments, workspace state, and `shared/infrastructure/{deploy-accounts,emdash-fleet}.yaml`. `file` identifies hook state as JSON text.
- **E3 · local measurement:** All American Carpet Cleaning's `.spec` uses **716 MiB on disk**, **747,077,050 logical bytes**. Stopsol has **384,932,961 logical bytes**; Yale Pest has **272,426,064**. Types include JPEG, PNG, WebP, HEIC, MOV, MP4, ZIP, JSON and Markdown. The sample's three largest files are:
  - Above N Beyond Office Cleaning: `.spec/shared/business/media/photos/Above N Beyond Office Cleaning -20260520T095420Z-3-001.zip`, **62,126,622 bytes (59.2 MiB)**.
  - All American Carpet Cleaning: `.spec/shared/business/from-client/GMB Posting Pictures (content, pics)_/FinalVideo_1659205359.692129.mov`, **50,159,397 bytes (47.8 MiB)**, confirmed QuickTime movie.
  - Same client: `Banners - Heros/shutterstock_1475632466.jpg` under that folder, **39,075,543 bytes (37.3 MiB)**, confirmed JPEG.
- **E4 · local measurement:** Across the sampled roots, **one file exceeds 50 MiB and none exceeds 100 MiB**. Shared deliverables specifically contain **163 files totaling 13,009,276 bytes**, largest **4,613,292 bytes**: Comfort First Heating & Cooling's `seo/backlink-portfolio-audit/yourcomfortfirst.com/link-grades.json`. These current sizes support considering the deliverables-only variant, not a permanent guarantee that it stays small.
- **E5 · primary documentation:** GitHub warns above 50 MiB and blocks ordinary Git files above 100 MiB; larger files require an alternative such as Git LFS. Thus the measured sample has no file above the ordinary hard limit, although accumulated binary history remains a cost. [GitHub file limits](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github).
- **E6 · source and measurement:** `.gitignore:3-4` ships the `.spec/` rule. All American Carpet Cleaning's `git check-ignore -v` confirms its consumer rule at `.gitignore:3`. `.claude/skills/admin-factory-update/scripts/root-files.ts:20-23,677-681` manages the consumer `.gitignore` marker block. A shipped change propagates through eligible updates to consumers using that managed block, subject to the updater's conflict handling and any additional consumer ignore rules. It does not automatically stage previously ignored files, but makes them eligible for later broad adds.
- **E7 · source:** `.claude/hooks/infrastructure/step-commit.ts:31-38` independently blocklists `.spec/`. `shared-promotion.ts:273-285` uses git mv/add but never commits. `admin-factory-update/scripts/run-factory-update.ts:295-312` also protects `.spec` from updater ownership. Removing ignores therefore creates no automatic commit owner. Manual `git add`/commit can include newly unignored files; promotion can contaminate a later ordinary commit's index without publishing anything itself.
- **E8 · bounded inspection:** filenames include `shared/business/media/credentials.md`, but that name alone does not establish authentication secrets; it can describe business credentials. No claim that `.spec` contains live tokens, or is secret-free, is justified by this metadata scan. Handoffs, logs and infrastructure files remain potential carriers of private data. Design-token files likewise are not authentication tokens merely because of their names.

## 4. Pitfalls and removers

- **R1. Ignore exceptions do nothing because the parent remains excluded.** Replace the blanket parent rule with rules that leave the ancestor directories traversable, ignore their other children, and permit only `shared/deliverables`. Verify with real `git check-ignore` and status in a consumer fixture before shipping.
- **R2. “Ignore large files” is treated as a Git pattern.** `.gitignore` has path patterns, not byte-size predicates. Size enforcement needs a pre-stage/pre-commit check; extension rules can exclude known media/archive types but miss oversized JSON, PDF or renamed binaries. LFS needs deliberate setup and storage policy. None should silently remove required runtime artifacts from promotion.
- **R3. Existing files are assumed untracked after adding rules.** Ignore changes do not untrack already tracked files. Avoid mass index migration here. Publication, if chosen, selects exact artifacts and leaves runtime state excluded.
- **R4. Narrow un-ignore is called a complete fix.** Local marker staging still fails, `.spec` commit ownership is still absent, and partial-move recovery still matters. Keep those observable requirements explicit.

## 5. Missing question

**Q1. Is the desired outcome only reliable local promotion, or also committed results available in other clones/worktrees?** For reliable promotion, retain filesystem-only 1a. For versioned results, choose the deliverables-only publication variant explicitly and assign its commit owner. The measured files do not justify un-ignoring all runtime state.
