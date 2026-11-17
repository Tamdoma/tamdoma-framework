---
name: semantic-description-guide
description: Guide for writing clear, discoverable skill descriptions using LLM-friendly principles
---

# Semantic Description Guide for Skills

Write descriptions so a human or orchestrator can quickly recognize the right skill from the skill list alone. The goal is clarity, specificity, and separation from nearby skills.

## Core Goal

A strong description answers four questions fast:

1. What does this skill produce?
2. Who or what is it for?
3. How does it work or what standards does it follow?
4. What nearby skill is it not?

## The 6 Principles

### 1. Specific Outputs

Name the concrete deliverables, not vague categories.

Bad:

```yaml
description: Creates business content.
```

Good:

```yaml
description: |
  Writes homepage copy, service descriptions, about-page text, and local landing pages.
```

### 2. Clear Subject-Verb-Object

Every sentence should say who does what to what.

Bad:

```yaml
description: For websites, design work is handled.
```

Good:

```yaml
description: |
  Designs website architecture for service businesses.
```

### 3. High Information Density

Prefer content words over filler.

Bad:

```yaml
description: |
  This is a skill that is used for the purpose of creating content for websites.
```

Good:

```yaml
description: |
  Writes conversion-focused website copy for service businesses.
```

### 4. Close Related Terms

Keep related concepts near each other so the description reads as one coherent job.

Bad:

```yaml
description: |
  Handles website work for businesses in many places and later creates page structure.
```

Good:

```yaml
description: |
  Creates page structure and navigation for multi-location service business websites.
```

### 5. Chained Reasoning

Let sentence B build on sentence A instead of starting a new topic.

Good:

```yaml
description: |
  Creates website architecture from business requirements. The architecture defines
  page hierarchy, navigation, and URL structure for later content and design work.
```

### 6. Strong Anchoring

Repeat the central entity before the description drifts into tools or side details.

Good:

```yaml
description: |
  Creates interactive mockups in HTML and Tailwind CSS. These mockups include
  working navigation and reusable section patterns for stakeholder review.
```

## Working Formula

Use this pattern:

```text
[Action verb] + [specific outputs] + [domain/examples] + [method/standard]
```

Example:

```yaml
description: |
  Builds Cloudflare Workers APIs and Pages frontends for production web apps.
  Implements Hono middleware, D1 integration, auth patterns, and deployment-safe configuration.
```

## Three Useful Layers

Most strong descriptions have three layers:

1. Action + output
2. Domain examples or use cases
3. Method, standards, or distinguishing constraints

Example:

```yaml
description: |
  Writes website copy and landing-page content for plumbers, electricians, dentists,
  and other service businesses. Produces homepage copy, service-page sections, and
  local SEO content using conversion-focused structure and domain terminology.
```

## Disambiguation

If two skills are adjacent, add the difference explicitly.

Examples:

- Architecture skill: mention structure, hierarchy, URLs, navigation
- Writing skill: mention copy, headlines, body text, calls to action
- Design-system skill: mention tokens, variables, components, rules
- Mockup skill: mention prototype, HTML, preview, interactive layout

Direct negation is allowed when helpful:

```yaml
description: |
  Designs information architecture and navigation. Does not implement pages or write copy.
```

## Length Guidance

- Long enough to carry the 6 principles: concrete examples, disambiguation, deliverable anchoring
- Trim repetition unless the skill truly spans multiple outputs

## Review Checklist

Before finalizing a description, verify:

- It names the deliverable clearly.
- It includes concrete examples when the domain is broad.
- It distinguishes the skill from nearby skills.
- It uses direct, dense prose instead of keyword lists.
- It avoids references to deleted router-era artifacts.

## Common Failures

- Generic categories without examples
- Passive voice with no clear actor
- Tool lists with no stated outcome
- Repeating the skill name instead of describing the work
- Description text that depends on a separate discovery corpus to make sense

## Template

```yaml
description: |
  [Action verb] [specific output] for [domain/audience/examples].
  Produces [deliverable 1], [deliverable 2], and [deliverable 3] using [method/standard].
  [Optional: clear distinction from a nearby skill].
```
