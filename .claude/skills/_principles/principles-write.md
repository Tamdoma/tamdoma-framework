# Writing Domain Principles

These principles guide all writing skills (website copy, marketing content, documentation).

## Write for the Reader
Every sentence serves the reader's need, not the writer's ego. Before writing, ask "What does the reader need to know?" and "What action should they take?" Write that, nothing more.

## Clear Beats Clever
Clever wordplay delights writers. Clear writing converts readers. Choose the simple word over the impressive one. Choose the short sentence over the complex one. Cleverness is a tax on comprehension.

## Every Word Earns Its Place
Delete until it hurts. Read each sentence and ask "Does this add value?" Filler words, hedging language, and unnecessary modifiers weaken writing. Tight copy respects the reader's time.

## Structure Guides the Eye
Readers scan before they read. Use headings, bullets, and short paragraphs to make scanning productive. Put the important thing first—in sentences, paragraphs, and pages. Structure is a service.

## Voice Creates Connection
Consistent voice builds brand recognition. Define the voice (formal/casual, expert/approachable, warm/direct) and maintain it. Voice is the personality readers remember.

## Source proper nouns from business data
Person names, credentials, affiliations, customer attributions, and named proof must come from the skill's declared evidence surface, usually `_shared/business-data-discovery.md` output or a native source manifest. If the evidence is silent, use an explicit placeholder or omit the value; never invent a proper noun to make copy feel complete. `test-content-quality/subroutines/validation/proper-noun-source.md` is the deterministic check for writer deliverables.

## Avoid AI-tells at draft time
Compose under `humanizer-contract` while drafting, not as a post-hoc cleanup pass. Pass-1 hard-fail rules (`chatbot-artifacts`, `knowledge-cutoff`) are absolute: no other input can override them.

Pass-1 density-capped rules (`em-dash`, `banned-words`, `formulaic-sentences`, `promotional-tone`, `vague-attribution`, `hedging`, `formatting-tells`) are cumulative-signal constraints. Pass-2 advisory rules (`filler-substitutions`, `voice-and-rhythm`) should inform sentence-by-sentence choices before the final review.

Composition order is contracts first, brand voice underneath. Brand voice can influence local choices inside density-capped rules, such as which adjective to keep, which sentence break to use, or which hyphen to drop, but it cannot override pass-1 hard-fail rules or exempt a section from cumulative-signals thresholds.
