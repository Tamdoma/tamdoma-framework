# Blind notes: undersized-photo, seat C

Inspected on main, 2026-10-24: `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`, `.claude/hooks/validation/validate-photo-intake.ts`, `.claude/skills/_shared/scripts/image-slot-assignment.ts`, `.claude/skills/dev-render-satellite/scripts/photo-image.ts`, `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`, `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`.
Evidence tiers: BT = inspected live code or named file today; unverified report = intake #385 text, not re-measured; model-knowledge = general facts and arithmetic.

## Q1 Where and how is a too-small photo caught?

### 1. Pick

Hold at the existing info-gathering approval gate, answered fix or proceed, but not through `excluded`. The optimizer keeps generating the derivative and the entry stays in `entries`. The gate adds one triage leftover per entry below the Q2 floor, read from the `width`, `height` and `kind` fields the photo map already carries. Fix means supply the original and rerun intake. Proceed means the operator accepts it, and the derivative is usable because it exists.

Reason: info-gathering is the earliest point where asking the client for an original is cheap, before design and build. The fix/proceed triage machinery already exists at this gate. The map already records output dimensions, and below the 1920 width cap output dimensions equal source dimensions, so the gate can judge a sub-1920 floor with no optimizer, recipe or map-schema change. Cost: a gate-only change plus its tests, and one proceed answer per legitimately small photo.

### 2. Rejected

- Reuse the `excluded` flow: excluded sources get no derivative and `image-slot-assignment.ts` pool-picks only from `entries`. A proceed answer would approve a photo that can never be placed, and a valid small-slot use is blocked. Wrong tool.
- Printed warning only: the optimizer prints one JSON summary line that an agent consumes. A warning there can be dropped without anyone answering for it. The reported defect is exactly that no signal reached a person, so this does not meet the destination of "caught with a request for the original".
- Judge at placement: `SlotAssignment` carries page, section, slot and image, and no width or height anywhere in the assignment or publish path. Placement judging needs rendered-size data plumbed back from components, which is a new system, and the originals request would come after design is built around the photo.
- Guidance only: asking for originals in skill text relies on the agent reading dimensions nothing surfaces to it. Good wording for the leftover's action text, not a mechanism.

### 3. Evidence

- BT, 2026-10-24, `photo-intake-optimizer.ts`: metadata is already read per photo, entries store output `width`/`height`/`kind`, resize is `width: 1920, withoutEnlargement: true`, excluded sources `continue` before conversion and get no output.
- BT, 2026-10-24, `validate-photo-intake.ts`: gate refuses only missing, stale, failed maps and `excluded` uploads with open or fix dispositions; `leftoversFor` builds one leftover per excluded entry and holds approval until fix or proceed. It already refuses recipe-version mismatch, so any map it judges was written by the current optimizer.
- BT, 2026-10-24, `image-slot-assignment.ts`: `SlotAssignment` and pool picking use `entries` only, no size data.
- Unverified report, intake #385: the reported project likely never ran intake (`.spec/shared/business/media/web/` absent), so no intake-side catch would have caught that incident. This pick protects projects on the current lifecycle; it does not retro-fix hand-made derivatives.

### 4. Pitfalls

- Proceed on an excluded photo leaves no derivative: removed by judging `entries`, never moving a small photo to `excluded`.
- Logos would be flagged (small, or 0 dimensions for unprobable files): removed by exempting `kind: 'logo'`; the gate's map parser must start requiring `kind`, `width` and `height` on entries it judges, and a map lacking them is a failed map with a rerun message, never a silent pass.
- The same photo holds approval again at every checkpoint: removed by the existing triage rule, where a disposition persists under an evidence revision from the source hash; replacing the photo re-keys it.
- A photo destined only for a small slot is judged by a universal floor: accepted cost. Proceed is the escape, and Q2 keeps the floor where this is rare.

### 5. Not asked by the fork

- If a project can reach production without running intake at all, as the reported one apparently did, what makes the gate fire on the next project? A catch inside intake does nothing for pools that bypass it.
- How many holds does a big pool create? An ecommerce pool with many supplier photos under the floor gets one leftover per photo unless triage can answer them as a group.

## Q2 What is the floor?

### 1. Pick

Longest side below 1920 px counts as too small, measured on the entry's recorded dimensions (logos exempt). Flag on `< 1920`, pass on `>= 1920`.

Reason: at intake the slot is unknown, so the floor cannot promise sharpness in a slot. Its job is to spot a file that looks like a shrunk derivative and ask for the original while client contact is fresh. Reported derivatives sat at 605 px longest side and at 1800 px long edge; real originals are far above (phone and camera originals roughly 3000 to 4000 px, common professional exports 2048 px). 1920 sits in the empty band between the two clusters: it catches both reported derivative sets and spares 2048 px exports. Longest side, not width, because a portrait photo's working dimension is its height (the tall-cell case in sibling fork #386), and a width floor would flag good portrait originals. It also reuses the one number the system already keeps: we keep 1920, and below 1920 we ask. Bonus: with the width-only resize, output longest side is below 1920 exactly when source longest side is, so the Q1 gate-only shape can judge it precisely. Cost: every legitimate photo under 1920 longest side costs one proceed answer.

### 2. Rejected

- 1600 px longest side: misses the reported 1800 px derivative pool, which was most of the incident. Its only support is the satellite lane's 1600 px longest-side cap in `photo-image.ts`, which is a maximum rejecting photos above it, for smaller satellite slots. An opposite-direction number is not an anchor for a floor.
- Width-only at any value: false-flags portrait originals and compounds the optimizer's existing width-only resize bias.
- 2880 or 3840 px (full-width hero at DPR 2): flags most real pools including good 2048 and 3000 px originals, proceed becomes routine and the hold loses force, and it is unjudgeable from capped output dimensions so it forces an optimizer and schema change.
- A per-slot floor at intake: slot size does not exist at info-gathering (see Q1).
- A quality or byte-size heuristic instead of dimensions: the incident also had q50/q55 files, but estimating JPEG quality after re-encode is new machinery with weak reliability, while dimensions are already recorded.

### 3. Evidence

- Unverified report, intake #385: blurred sources were 605x554 concern crops, q50 service cards, 1920 px q55 service heroes, and a pool described as derivatives at 1800 px long edge q82; replacing them with originals up to about 4000 px fixed the blur.
- BT, 2026-10-24, `photo-intake-optimizer.ts`: `withoutEnlargement: true` means sources under the cap pass through at their own size, so a floor under 1920 reads source size faithfully from the map.
- BT, 2026-10-24, `photo-image.ts`: `MAX_LONGEST_SIDE = 1600` with rejection above it. Confirms 1600 is a satellite maximum, not a floor precedent.
- Model-knowledge: display demand at DPR 2 is roughly 800 px for a 400 CSS px card, 1400 px for a half-width section, 2880 px for a 1440 CSS px hero. A source under 1920 longest side cannot cover an 800 CSS px slot at DPR 2 in either orientation; that is "too small for anything prominent", which is all an intake screen can claim.

### 4. Pitfalls

- EXIF rotation swapping width and height: removed by judging longest side on the entry's post-`rotate()` output dimensions. Longest side is rotation-invariant anyway.
- Capped derivatives landing exactly on 1920 wide: removed by flagging strictly below 1920.
- A large but badly compressed file (the 1920 px q55 hero) passes any size floor: accepted and stated. This floor catches small files only; quality blur is a separate defect the fork should name as out of scope or take up separately.
- Pools of legitimately modest photos (old client photos, supplier images at 1500 px): real cost, one proceed each. If that proves common the floor value is one constant to lower, with the 1800 px incident as the counterweight.

### 5. Not asked by the fork

- Is there a real photo pool on hand to count how many current entries fall under candidate floors before picking the number? The value above is argued from one incident's sizes, not measured across projects.
- Does the satellite lane need its own floor, or do its supplied photos arrive pre-sized by whoever feeds it?

## Q3 What happens to the optimizer's 1920 px resize width?

### 1. Pick

Keep 1920 in this fork.

Reason: the reported blur came from sources below the cap, which `withoutEnlargement` never shrinks, so raising the cap fixes none of the reported defect class. The destination of this fork is catching small sources and asking for originals, and originals are kept unmodified in the source pool, so keeping the cap loses nothing now and a later raise re-derives from the same sources. Cost of keeping: a full-width hero on a 2x desktop screen gets at most a 1920 px candidate, about 0.67 image pixels per screen pixel at 1440 CSS px wide. That ceiling is real but unproven as a client-visible defect on its own: the incident's 1920 px heroes were q55, so size and quality are confounded in the only evidence available.

### 2. Rejected

- Raise the cap for everything (2560 or 3840): a `RECIPE_VERSION` bump marks every consumer's photo map stale and re-encodes every derivative in every live repo, growing derivative bytes pool-wide for the few slots that could use more than 1920. It pays that churn inside an unrelated fork, on confounded evidence, and a larger derivative only helps where component `sizes` and candidate generation ask for it, which is sibling fork #386's subject.
- Larger derivatives only for large slots: no slot-size data exists in assignment or publish (Q1 evidence), so this is new plumbing for an unproven need.
- Lower the cap: nobody proposed it and it makes the hero ceiling worse for a byte saving the browser-side srcset already handles by candidate choice.

### 3. Evidence

- BT, 2026-10-24, `photo-intake-optimizer.ts`: resize is `width: 1920, withoutEnlargement: true` at WebP q80; output names are hashed from source path and bytes only, so a future cap raise keeps paths stable but changes output hashes, map revision and every derivative's bytes.
- BT, 2026-10-24, `validate-photo-intake.ts` and `mockup-bundle.ts`: both refuse or null out on recipe-version mismatch, so any recipe bump forces an intake rerun in every consumer before approval passes.
- BT, 2026-10-24, `pattern-optimized-image-template.astro`: local srcset candidates are built from the imported image's own width and capped at source width, so the 1920 derivative bounds every candidate the browser can pick on that path.
- Unverified report, intake #385: hero sources were 1920 px at quality 55, replaced by originals up to about 4000 px. Size and quality changed together; the report does not show a q80 1920 derivative from a good original reading as blurred.
- Model-knowledge: WebP q80 byte size grows steeply with width (order of +60% or more from 1920 to 2560 for photo content); the cost lands on every repo and clone, while the benefit lands only on wide-slot, high-DPR views.

### 4. Pitfalls

- Asking a client for 4000 px originals and then shrinking them to 1920 looks contradictory: removed by the leftover's own wording. The original also buys freedom from double JPEG compression, crop headroom, and a reversible derivative, since sources are never modified.
- Deciding the cap inside this fork couples it to #386's `sizes` fix landing correctly: removed by keeping the cap here and letting any raise be its own change, measured on rendered heroes after `sizes` guidance is right.
- Keeping the cap silently accepts the hero ceiling forever: removed by naming the measurement that would reopen it: same hero rendered from the same original with the derivative capped at 1920 versus a wider cap, judged at DPR 2. Until that exists, "keep" is the default, not a verdict.

### 5. Not asked by the fork

- What is the widest slot a pool photo actually fills in shipped sites, and at what DPR? The cap argument is currently run on a hypothetical 1440 CSS px hero.
- Who pays for derivative bytes in consumer repos today, and is pool size already a complaint? A raise decision needs that number, not a guess.
