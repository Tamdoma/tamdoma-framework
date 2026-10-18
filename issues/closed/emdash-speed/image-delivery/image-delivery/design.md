# Design: image-delivery

## Binding decisions, verbatim

### Image delivery
Verbatim from [image-delivery](../../../../chart/emdash-speed/forks/image-delivery.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../../chart/emdash-speed/slots/forks-merged.md) items 9-12, [forks-rebuttal-B](../../../../chart/emdash-speed/slots/forks-rebuttal-B.md) R1, R5.

- Delivery: the adapter is the one point every CMS image passes. For a stored media record with a storage key, and for a same-origin raw file-route string, it emits `src` as `/_image?href=<encoded file route>&w=1920&f=webp`. It never wraps a value already pointing at `/_image`, leaves other strings and existing `src` values unchanged, and keeps the record's id and storage key. Core `Image` prefers `img.src` over the storage key (`node_modules/emdash/src/components/EmDashImage.astro:139-140`), so the kit wrapper passes the stored record without the adapter's delivery `src` when it has a storage key, and wrapper consumers are not transformed twice. (A; B R1 agrees it has fewer moving parts for this outcome)
- The media lock stays. This leaf delivers resizing through the IMAGES binding for every converted component. Responsive selection and hero priority for converted components remain unmet against 2a, recorded as a gap. B's census route (`convert-fit.ts:314,351`, wrapper copied through write-profile, unsupported consumers fail by component and slot) is offered as a follow-up seed. No codemod of arbitrary components. (A; B dissent: the adapter change is not completion of 2a)
- Sensor: compare unwraps a served `/_image` src to its `href`, fetches that original and requires its sha1 to equal the approved image's sha1. One rule proves slot identity and original integrity, so two same-sized images swapped fail. The served src must return a successful decodable image, and alt, dimensions and crop keep their checks (`compare.ts:284-296`). A failed fetch of an expected image fails. The 20 MiB budget stays and applies to served bytes. (A,B on identity and failed fetch)
- Ship delivery and sensor as one leaf (B R5).

Rejected: wrapper wiring by rewriting arbitrary components (breaks picture sources, imports and crops, B R1 conceded). A separate delivery byte budget (compare runs at conversion on already optimized imports, so it never sees the later client uploads that #264 is about. The adapter cap guards those structurally, A. B asked for one, recorded). A new original-integrity check (upload already enforces it, A).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: the kit fixture through the Playwright spec `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (`bun run test:e2e:emdash-kit`, `package.json:22`), which starts `startLocalEmDash` with local IMAGES (`kit/emdash/local-dev.ts:50`). `bun run test:emdash-kit` skips that suite under Bun (`e2e.spec.ts:17,175`). Conversion output through `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts:47,187`. (B F1)
- Local IMAGES supports width and format at low fidelity (https://developers.cloudflare.com/images/optimization/binding/#local-development). Criterion 2 asserts content type and width only, not bytes or encoder quality.
- The custom-domain `/_image` call on the URL shape this leaf emits was proven 2026-10-18 (fork Findings), and workers.dev on 2026-09-30 (emdash-cms media.md S4). No outside call is needed in the leaf.
- Existing tests: `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` and `.claude/skills/dev-build-emdash/test/unit/compare.test.ts`. Expectations of raw file-route `src` and served-byte digest equality change with a `Test-Change:` trailer citing #264 and this brief.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`withAlt`), `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro`, `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` image capture and `compareImages`, the two test files above, `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` with the fixture page, plain-image section component and wider-than-1920 media it needs, `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts`, the kit fixture copies of the adapter and wrapper under `.claude/skills/dev-build-astro/test/emdash-kit/site/src/`, and docs lines that describe the image `src` or the byte-identity check (`.claude/skills/dev-build-astro/kit/README.md`, `kit/quickref.md`, `.claude/skills/dev-build-emdash/subroutines/convert.md`).

Literal interfaces: `/_image?href=<encoded>&w=1920&f=webp`, the wrapper's delivery-URL recognition, the file route prefix `/_emdash/api/media/file/`, `CapturedImage`, `CompareIssue` kinds `image-digest`, `image-alt`, `image-dimensions`, `image-crop`, `image-size-budget`, `IMAGE_SIZE_BUDGET`.

States and their consumers: `CapturedImage.sha1` means the original's digest for a recognized transform and the served digest otherwise, with delivery status and served size kept separately observable. Its consumers are `compareImages` and the crawl-compare report (`.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`, `add-offer.ts`).

Exclusions: section component rewrites, srcset and priority for converted components, page cache lifetime, media cache headers (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:20` already covers `/_image`), admin CSP (emdash-launch admin-csp).

Dependencies: none.

Open for the plan: whether capture records the unwrapped original href alongside the served src for the report.
