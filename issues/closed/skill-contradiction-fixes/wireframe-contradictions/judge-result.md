# Judge Result — arch-create-wireframe candidate rows (unit U2)

Blind judgments. Verdict: which side's text is correct, or coexist / cannot-decide.
"contract-over-example" is recorded where a stated rule was weighed against a conflicting example or template.

### Row R1
- verdict: side B correct
- reason: process-wireframing.md owns the canonical step numbering — it self-declares coverage of Steps 2-9 and the progress block, quickref, and every subroutine "when to use" line (Step 2 = Read IA, Step 2.5 = research, Step 4 = define) all reference that scheme; SKILL.md's "Step 2: Detect Scope" heading collides with process Step 2 and adds an unnumbered extra step, so SKILL.md's headings are the stale side.

### Row R2
- verdict: side B correct
- reason: section-referencing maps to process-wireframing.md Step 5 (Reference Section Pattern Libraries); SKILL.md Step 6 is Write Wireframe Files, and the stale "Step 6" appears in both the SKILL.md table and the subroutine's when-to-use line, both pointing at the wrong step under the canonical numbering.

### Row R3
- verdict: side B correct
- reason: the operative contract — batch SKILL.md `units: template-type: patterns/section-referencing` plus the prep subroutine — says definition and pattern steps run in batch workers; parallel_notes is a stale description that omits patterns.

### Row R4
- verdict: side A correct
- reason: the numbered "Required Content" rule is backed by the writer-side contract (wireframe-merge emits Omission Waivers); the "### Format" template simply lacks the section.
- contract-over-example: applied

### Row R5
- verdict: side B correct
- reason: both lists claim to define the same `_wireframe-notes.md`; wireframe-merge.md is the operative single-writer contract for that file (Pattern Decisions, Custom Patterns), so the kit-side list is the stale copy.

### Row R6
- verdict: side B correct
- reason: contracts.md is declared "the authoritative template-to-wireframe mapping" by process-wireframing.md Step 3 and covers all three scopes; the extraction subroutine's 5-row local table is an incomplete stale copy.
- contract-over-example: applied

### Row R7
- verdict: coexist
- reason: tier markers are internal annotations ("do NOT appear in the final wireframe output") while `source_tier` is the emitted sidecar enum; anti-pattern is correctly excluded from emitted tiers in all three texts.

### Row R8
- verdict: coexist
- reason: `produces` declares the public deliverable (wireframes dir); manifest, batch assignments, and affected_files are internal control artifacts or subroutine outputs, which `produces` conventionally does not enumerate (cf. peer skills).

### Row R9
- verdict: side B correct
- reason: research_status's closed enum is `complete | degraded | domain_only` and the file is always produced; the prep phase gate's "complete or degraded" drops `domain_only`, a legal degraded state that would falsely HALT.

### Row R10
- verdict: side B correct
- reason: Step 0.5, process Step 2.5, and the research subroutine all consume the optional `business_data_path`; the SKILL.md inputs manifest is missing the optional key.

### Row R11
- verdict: side B correct
- reason: SKILL.md context_loading is the operative mechanism — full and most subroutine targets eagerly inject all three libraries, so quickref's "load libraries/* only when deeper reference is needed" is stale.

### Row R12
- verdict: side B correct
- reason: disk has no `subroutines/batch/` directory and has `subroutines/targeted/` plus a declared `targeted` route; the "Supported partitions" line listing `batch` and omitting `targeted` is stale.

### Row R13
- verdict: side B correct
- reason: libraries define the canonical kebab-case section IDs (`services-grid`, `cta-banner`); the subroutine's pattern tables use display names ("Services Grid") instead of the canonical IDs the contract requires.

### Row R14
- verdict: side B correct
- reason: `cta-banner` is the canonical ID in contracts.md, the local library, and the process format block; the definition subroutine's example emits `cta`, which its own "match library names" rule contradicts.
- contract-over-example: applied

### Row R15
- verdict: side A correct
- reason: the merge gate halts only on pending/in_progress (residue), while completed-vs-failed counting and the script's `status === 'complete'` filter both treat `failed` as terminal — consistent, not contradictory.

### Row R16
- verdict: side B correct
- reason: the 11-entry progress block (Steps 1-10 incl. 2.5) matches the canonical process numbering and omits Step 0.5; SKILL.md's unnumbered 0.5 plus its off-by-one Step 2/3 headings produce the apparent drift — the file-coverage statement and progress block are internally consistent.

### Row R17
- verdict: side A correct
- reason: batch machinery consumes `research_path` (batch.reads/inject) and `output_dir` (batch-lane/advance-phase resolve unit paths against it), so the manifest contract requires fields the traceability script's narrower ManifestUnit interface and fixtures legitimately omit — the script is not the manifest authority.

### Row R18
- verdict: side A correct
- reason: `subroutine_path: arch-template-build-batch` resolves to an existing named batch skill whose `batch.parent` points back; the template comment describes the same convention — same value, two phrasings.

### Row R19
- verdict: cannot decide
- reason: the YAML inputs block declares ia_path, navigation_path, business_type, output_path while the doc's own Input table lists only ia_path and navigation_path — both live in the same file and neither names the other authoritative, so I can't tell whether the table is incomplete or the YAML over-declares (the subroutine never uses business_type/output_path).

### Row R20
- verdict: side B correct
- reason: the body's "Never use Bash" matches the template's writer-batch rule `allowed-tools: [Read, Write]` (this is a wireframe writer batch, not an extraction/assembly batch); the frontmatter's extra Bash is the over-permissive side.
- contract-over-example: considered-not-decisive
