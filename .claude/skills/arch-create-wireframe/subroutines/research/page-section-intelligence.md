---
name: page-section-intelligence
parent_skill: arch-create-wireframe
inputs:
  required:
  - key: ia_path
    type: path
    description: Path to IA deliverable (architecture.md)
  - key: navigation_path
    type: path
    description: Path to navigation structure file
  - key: business_type
    type: string
    description: Business type (PLB, SAB, B2B, B2C, ECOMMERCE)
  - key: output_path
    type: path
    description: Where to write wireframe deliverables
  optional:
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (determines which section pattern library to reference)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon. Loads ecommerce section patterns additionally.
  - key: user_goals_path
    type: path
    description: Path to user goals/objectives file
  - key: user_audience_path
    type: path
    description: Path to user audience file
  - key: industry
    type: string
    description: Industry vertical - used by research subroutine for competitor discovery
  - key: niche
    type: string
    description: Niche within industry - refines competitor search queries
  - key: max_competitors_per_template
    type: number
    description: 'Max competitor URLs to analyze per template type (default: 3)'
  - key: max_total_research_pages
    type: number
    description: 'Max total browser pages across all templates (default: 15)'
  - key: media_path
    type: path
    description: Path to user-provided photos directory (informational only - wireframes no longer annotate photo slots)
  - key: business_data_path
    type: path
    description: Path to /.spec/shared/business/ for domain knowledge discovery.
outputs_written:
  - path: "[section_research_path]"
    description: "_section-research.yaml in the wireframe output directory"
---

# Subroutine: research/page-section-intelligence

## Purpose

Research competitive landscape, integrate domain knowledge from `/.spec/shared/business/`, and apply expert IA methodologies to produce a research-enriched section inventory. Outputs `_section-research.yaml` consumed by the definition subroutine for tier-aware section contracts.

## When to Use

Invoke during Step 2.5 of arch-create-wireframe, after IA extraction (Step 2) and before section definition (Step 4).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_type` | string | Yes | Business type (PLB, SAB, B2B, B2C, ECOMMERCE) |
| `template_types` | array | Yes | Template types from IA extraction |
| `ia_sections` | object | Yes | Sections per template type from IA extraction |
| `business_data_path` | path | No | Path to `/.spec/shared/business/` for domain knowledge |
| `industry` | string | No | Industry vertical (e.g., "plumbing", "SaaS", "fashion") |
| `niche` | string | No | Niche within industry (e.g., "emergency plumbing", "HR SaaS") |
| `max_competitors_per_template` | number | No | Max competitor URLs to analyze per template type (default: 3) |
| `max_total_research_pages` | number | No | Max total browser pages across all templates (default: 15) |

## Process

### Step 1: Set Up Browser Session

Invoke subroutine: `connectors/browser-automation`
- operation: `list_tabs`

If no debug Chrome is reachable (`chrome_not_found` / `connection_refused`), fall back per the Degraded-Mode Fallback rules at the bottom of this file.

Opened research tabs are tracked in this subroutine as a local array `research_targets: []`. Each element is the `targetId` printed by `open_tab`. There is no server-side session concept in the `browser-core` surface; the tabs are independent Chrome tabs and the subroutine is responsible for closing them in Step 6.

### Step 2: Competitive Page Analysis (Source 1)

For each template type in `template_types` (respecting `max_total_research_pages` across all templates):

**2a. Find competitor URLs:**

Use WebSearch with queries:
- `"[business_type] [template_type] page examples [industry]"`
- `"best [industry] website [template_type] page"`

Select up to `max_competitors_per_template` URLs from results. Prefer top-ranking pages from different competitors.

**2b. Extract section structure per URL:**

For each competitor URL:

1. Open a fresh tab and navigate to the competitor URL:
   ```
   connectors/browser-automation → open_tab
   - url: [competitor_url]
   ```
   Record the printed `targetId` in `research_targets`.

2. No capture preset is needed: the extraction script runs in the live page context and requires no special capture configuration. If the operator wants ad blocking or other scraping-friendly behavior, they configure it at the Chrome profile level before launching debug Chrome.

3. Extract structural metadata via JS execution:
   ```
   connectors/browser-automation → eval
   - target: [targetId]
   - expr: (extraction script — see Extraction Script below)
   ```

4. Per-URL timeout: 30s navigate + 15s extraction. Skip URLs that timeout and log as degraded. Treat typed errors on the `browser-core` adapter (`action_failed`, `cdp_protocol_error`) as per-URL failures, not subroutine-level failures — continue to the next URL.

**2c. Aggregate into frequency matrix:**

For each template type, build a matrix of which sections appear across how many competitor pages.

#### Extraction Script

The JS extraction script returns **only normalized structural metadata**. This is the sanitization boundary for untrusted competitor content. Raw page text, HTML, or arbitrary strings must never appear in the output.

```javascript
(() => {
  const DISCOVERY_SIGNALS = Object.freeze({
    HEADING: 'heading',
    ARTICLE: 'article',
    LANDMARK: 'landmark',
    WIDGET: 'widget',
    ACCORDION: 'accordion',
    STRUCTURED_DATA: 'structured_data',
    LAZY_MEDIA: 'lazy_media'
  });

  const MAX_SECTIONS = 30;
  const sections = [];

  const isVisible = element => {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none'
      && style.visibility !== 'hidden'
      && rect.width > 0
      && rect.height > 0;
  };

  const sectionName = element => {
    const label = element.getAttribute('aria-label')
      || element.getAttribute('data-section')
      || element.id
      || element.className
      || element.tagName.toLowerCase();
    return String(label).trim().substring(0, 80);
  };

  const hasAncestor = (element, ancestors) => ancestors.some(ancestor => ancestor.contains(element));
  const capturedAncestors = [];

  const capture = (element, discovery_signal, heading) => {
    const parent = element.closest('section,article,div[class],main') || element;
    if (!isVisible(element) || sections.length >= MAX_SECTIONS || hasAncestor(element, capturedAncestors)) return;
    const section = {
      name: heading || sectionName(element),
      discovery_signal
    };
    if (parent) {
      const els = parent.querySelectorAll('p,ul,ol,form,img,video,blockquote,table');
      section.element_types = [...new Set([...els].map(e => e.tagName.toLowerCase()))];
      section.has_cta = !!parent.querySelector('a[href*="contact"],a[href*="call"],button,.btn,[class*="cta"]');
      section.has_form = !!parent.querySelector('form');
      section.has_testimonial = !!parent.querySelector('[class*="testimonial"],[class*="review"],[class*="quote"]');
      section.has_trust = !!parent.querySelector('[class*="trust"],[class*="badge"],[class*="cert"],[class*="award"]');
    }
    sections.push(section);
    capturedAncestors.push(parent);
    return parent;
  };

  const headingAncestors = [];
  const headings = [...document.querySelectorAll('h1,h2,h3')];
  headings.forEach(h => {
    const parent = capture(h, DISCOVERY_SIGNALS.HEADING, h.textContent.trim().substring(0, 80));
    if (parent) headingAncestors.push(parent);
  });

  const gapFillers = [
    { selector: 'article', signal: DISCOVERY_SIGNALS.ARTICLE },
    { selector: 'section,[role="region"],[role="main"]', signal: DISCOVERY_SIGNALS.LANDMARK },
    { selector: 'iframe[src*="youtube"],iframe[src*="vimeo"],[class*="flowbox"],[class*="ugc"]', signal: DISCOVERY_SIGNALS.WIDGET },
    { selector: '[class*="accordion"],[data-accordion]', signal: DISCOVERY_SIGNALS.ACCORDION },
    { selector: '[itemtype*="FAQPage"]', signal: DISCOVERY_SIGNALS.STRUCTURED_DATA },
    { selector: '[data-lazy-load],[loading="lazy"][src*="video"]', signal: DISCOVERY_SIGNALS.LAZY_MEDIA }
  ];

  gapFillers.forEach(({ selector, signal }) => {
    [...document.querySelectorAll(selector)].forEach(element => {
      if (sections.length >= MAX_SECTIONS) return;
      if (hasAncestor(element, headingAncestors)) return;
      capture(element, signal);
    });
  });

  return { url: location.href, title: document.title.substring(0, 100), section_count: sections.length, sections };
})()
```

### Step 3: Domain Knowledge Integration (Source 2)

If `business_data_path` is provided, read available domain knowledge using structural discovery per `_shared/business-data-discovery.md`:

| File | What to Extract | Maps To |
|------|----------------|---------|
| `.spec/shared/business/usp.md` | Unique differentiators | Section opportunities (e.g., unique process -> "Our Process" section) |
| `goals/audience.md` | Target customer profiles | Section needs (e.g., skeptical audience -> FAQ required; B2B -> ROI sections) |
| `goals/conversion.md` | Primary/secondary CTAs | Section placement (e.g., phone CTA -> click-to-call; form CTA -> early lead capture) |
| `customers/testimonials.md` | Social proof inventory | Whether testimonial/trust sections are warranted (content exists to fill them) |
| `media/credentials.md` | Certifications, awards | Whether credentials section is warranted |
| `.spec/shared/business/competitors.md` | What to avoid/emulate | Direct competitive intelligence from user |

Skip any files that don't exist. Source 2 never requires external services and always succeeds for available files.

### Step 4: Expert Methodology Application (Source 3)

Apply established IA frameworks to evaluate and order the research findings. This is the canonical methodology reference — other skill files reference this section.

| Expert / Source | Methodology | Application |
|---|---|---|
| **Abby Covert** ("How to Make Sense of Any Mess") | 7-step IA process: identify the mess, state intent, face reality, choose direction, measure distance, play with structure, prepare to adjust | Frame research as: current mess (IA sections) -> intent (conversion goals) -> reality (competitive landscape) -> direction (gap-informed sections) |
| **Nielsen Norman Group** (Page Laubheimer) | IA pillars: structure, organization, labeling, metadata. "Words are the interface for IA" | Section naming must follow user mental models; identify what labels competitors use vs. what users expect |
| **Steve Krug** ("Don't Make Me Think") | Web conventions as friends; F-pattern scanning; satisficing; billboard design | Section ordering follows scanning conventions; mandatory sections above-fold; convention compliance as research criterion |
| **Baymard Institute** | 700+ research-backed UX guidelines from 4,400+ usability test sessions; progressive disclosure | Ecommerce: section requirements backed by Baymard research; section grouping and disclosure patterns |
| **CXL** (Peep Laja) | Content-first IA; progressive disclosure for conversion; buyer journey alignment (awareness -> consideration -> decision) | Sections map to buyer journey stages; service pages need problem-awareness before solution before decision |

Apply to research findings:
1. **Krug convention test:** Do competitor pages follow expected patterns? Note deviations.
2. **CXL buyer journey mapping:** Does the section order follow awareness -> consideration -> decision?
3. **NN/g labeling principle:** Are section names user-facing or internal jargon?
4. **Baymard progressive disclosure:** Are sections grouped logically with appropriate detail levels?

### Step 5: Gap Analysis

Synthesize all three sources into a per-template-type gap analysis:

- **Consensus sections** — Present on majority of competitors. Must-have baseline.
- **IA gaps** — Present on competitors but missing from IA deliverable.
- **Competitor gaps / Domain opportunities** — NOT on any competitor but warranted by: business USPs competitors lack, audience needs competitors ignore, conversion goals competitors don't optimize for, available content (testimonials, credentials) competitors don't leverage.
- **Anti-patterns** — Sections competitors include that violate expert methodology (Krug conventions, Baymard guidelines). Should be avoided.

**Filter step:** Reject patterns that don't translate to wireframes (video-only, interactive-only, app-embedded).

### Step 6: Teardown

Close every tab opened in Step 2 — **always**, regardless of success or failure:

For each `targetId` in `research_targets`, evaluate `window.close()` against it:

```
connectors/browser-automation → eval
- target: [targetId]
- expr: window.close()
```

Then stop the per-tab daemons:

```
connectors/browser-automation → stop
```

Teardown must execute in both success and failure paths. If any individual `eval` fails (tab already closed, crashed, or the window.close was blocked by the page), ignore the error and continue to the next tab. `stop` without a `target` argument stops all per-tab daemons the subroutine started.

### Degraded-Mode Fallback

If WebSearch or browser automation is unavailable or fails:

1. **Source 1 partially fails** (some URLs timeout/error): Proceed with available competitor data. Log failed URLs in `degraded_reasons`.
2. **Source 1 completely fails** (no competitor data): Set `research_status: domain_only`. Proceed with Source 2 (domain knowledge) and Source 3 (expert methodology) — these never require external services.
3. **Source 2 partially fails** (some business files missing): Proceed with available files. Missing files are expected — business folder may be sparse.

Partial coverage is acceptable. The key invariant: `_section-research.yaml` is always produced, even if research is degraded. The `research_status` and `degraded_reasons` fields communicate what actually happened.

## Output

Write `_section-research.yaml` to the wireframe output directory:

```yaml
research_status: complete | degraded | domain_only
coverage:
  templates_researched: N
  competitors_analyzed: N
  urls_failed: N
degraded_reasons: []  # empty if complete; otherwise list of {template, reason}
methodology_applied: [Covert, NN/g, Krug, Baymard, CXL]
templates:
  [template_type]:
    competitor_urls:
      - url: [url]
        sections_found:
          - name: [section name]
            discovery_signal: heading | article | landmark | widget | accordion | structured_data | lazy_media
    consensus_sections:
      - name: [section name]
        section_key: [normalized kebab-case section key]
        frequency: [n of m competitors]
        expert_backing: [methodology reference]
    ia_gaps:
      - name: [section name]
        section_key: [normalized kebab-case section key]
        competitor_evidence: [which competitors have it]
        rationale: [why it should be added]
    opportunity_sections:
      - name: [section name]
        section_key: [normalized kebab-case section key]
        source: usp | audience | conversion | testimonials | credentials
        rationale: [why domain knowledge warrants this section]
    anti_patterns:
      - name: [section name]
        why_avoid: [reason]
        expert_reference: [methodology citation]
    recommended_order: [research-informed ordering following buyer journey]
    domain_insights:
      usp_driven: []
      audience_driven: []
      conversion_driven: []
```

## Validation

- [ ] Research attempted for all template types in `template_types`
- [ ] All research tabs opened in Step 2 are closed in Step 6 (teardown executed)
- [ ] Per-tab daemons stopped via `stop` in Step 6
- [ ] Runtime caps respected (`max_competitors_per_template`, `max_total_research_pages`)
- [ ] Per-URL timeout enforced (30s navigate + 15s extraction)
- [ ] Pass 2 structural gap-fill executed with only the closed allowlist of `discovery_signal` values
- [ ] `discovery_signal` present on every `sections_found` entry
- [ ] `section_key` present on every `consensus_sections`, `ia_gaps`, and `opportunity_sections` entry
- [ ] Gap analysis produced for each template type
- [ ] Domain knowledge consumed from available `/.spec/shared/business/` files
- [ ] `_section-research.yaml` produced with `research_status`, `coverage`, `degraded_reasons`
- [ ] `research_status` accurately reflects actual coverage
- [ ] Extraction scripts return only structural metadata (no raw page text/HTML)
- [ ] Anti-patterns identified with expert methodology citations
- [ ] Filter applied: video-only/interactive-only/app-embedded patterns rejected
