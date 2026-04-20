---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: national-b2b
status: draft
project: [project-name]
---

# [Business Name] — Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | National B2B |
| Business Model | B2B |
| Industry | [industry] |
| Solutions | [count] core solutions |
| Target Industries | [count] verticals |

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 💡 | SOLUTION |
| 🏭 | INDUSTRY |
| 📚 | RESOURCE |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url/ | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Solutions | /solutions/ | CUSTOM | CUSTOM | "[solutions keyword]"
│   ├── 💡 [Solution 1] | /solutions/[slug]/ | SOLUTION | solution-page | "[solution keyword]"
│   ├── 💡 [Solution 2] | /solutions/[slug]/ | SOLUTION | solution-page | "[solution keyword]"
│   └── 💡 [Solution 3] | /solutions/[slug]/ | SOLUTION | solution-page | "[solution keyword]"
├── 📂 Industries | /industries/ | CUSTOM | CUSTOM | "[industries keyword]"
│   ├── 🏭 [Industry 1] | /industries/[slug]/ | INDUSTRY | industry-page | "[solution] for [industry]"
│   └── 🏭 [Industry 2] | /industries/[slug]/ | INDUSTRY | industry-page | "[solution] for [industry]"
├── 📂 Resources | /resources/ | CUSTOM | CUSTOM | "[resources keyword]"
│   ├── 📚 [Pillar Topic] | /resources/[pillar]/ | RESOURCE | resource-page | "[pillar keyword]"
│   │   ├── 📚 [Spoke Article] | /resources/[pillar]/[slug]/ | RESOURCE | resource-page | "[long-tail keyword]"
│   │   └── 📚 [Spoke Article] | /resources/[pillar]/[slug]/ | RESOURCE | resource-page | "[long-tail keyword]"
│   └── 📚 [Case Study] | /case-studies/[slug]/ | RESOURCE | case-study-page | "[customer] case study"
├── 📂 Pricing | /pricing/ | CUSTOM | CUSTOM | "[pricing keyword]"
├── 📄 About | /about/ | SECONDARY | SECONDARY | "about [company]"
├── 📄 Careers | /careers/ | SECONDARY | SECONDARY | "careers at [company]"
├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | "contact [company]"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | [n] | [list] |
| SOLUTION | [n] | [list] |
| INDUSTRY | [n] | [list] |
| RESOURCE | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Content Hub Map

| Pillar | Spoke Articles | Target Cluster |
|--------|---------------|----------------|
| [Pillar 1] | [list of spokes] | [keyword cluster] |
| [Pillar 2] | [list of spokes] | [keyword cluster] |

## Handoff Notes

- **Completed:** [what was done]
- **Decisions:** [choices made and why]
- **Content Strategy:** Pillar-spoke architecture with [n] clusters
- **Open:** [questions or incomplete items]
