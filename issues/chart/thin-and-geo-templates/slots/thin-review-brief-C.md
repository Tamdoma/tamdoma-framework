# Leaf review, thin-states-declared, slot C

Re-audit of the thin-states-declared leaf against framework main bc8ea67550 (/home/ivan/Work/infra/tamdoma/framework), now that page-data-by-script is closed and need N3 is supplied.

## Read

- Fork with Correction 3 and charting proof: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/forks/thin-state.md
- Draft: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b90d1075-1be8-4bca-a74c-e380c6b4b437/scratchpad/thin-collection-state/thin-states-declared/{brief.md,design.md,readiness.yaml}
- Walk sources (N3: "copy the code"): /home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/components/layout/{SectionNote.astro,SectionTrustSignals.astro,SectionFaq.astro,SectionServicesGrid.astro} and website/src/styles/variant.css section-note

Reading rule: read process text by named section; locate the section before reading it; batch independent reads in one call with output bounded to those sections; read content you already hold at most once this session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Never read by line range.

## Task

Find concrete defects only: a claim about main that is false (path, function, observed output), a criterion that cannot be proven as written or proves the wrong thing, an owned file missing or a consumer that breaks, a walk line N3 made canonical that the draft drops or changes, and anything the leaf should remove instead of add. For each: evidence and the smallest fix. No praise or restatement. If nothing, one line saying so.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/thin-review-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/thin-review-C.md"
