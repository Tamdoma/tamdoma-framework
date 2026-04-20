---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: national-b2c
status: draft
project: [project-name]
---

# [Business Name] — Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | National B2C |
| Business Model | B2C |
| Industry | [industry] |
| Products/Features | [count] |
| Target Audience | [description] |

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 💡 | SOLUTION (product/feature) |
| 📚 | RESOURCE (blog/guide) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url/ | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Products | /products/ | CUSTOM | CUSTOM | "[products keyword]"
│   ├── 💡 [Product/Feature 1] | /products/[slug]/ | SOLUTION | solution-page | "[product keyword]"
│   ├── 💡 [Product/Feature 2] | /products/[slug]/ | SOLUTION | solution-page | "[product keyword]"
│   └── 💡 [Product/Feature 3] | /products/[slug]/ | SOLUTION | solution-page | "[product keyword]"
├── 📂 Use Cases | /use-cases/ | CUSTOM | CUSTOM | "[use cases keyword]"
│   ├── 💡 [Use Case 1] | /use-cases/[slug]/ | SOLUTION | solution-page | "how to [verb]"
│   └── 💡 [Use Case 2] | /use-cases/[slug]/ | SOLUTION | solution-page | "how to [verb]"
├── 📂 Pricing | /pricing/ | CUSTOM | CUSTOM | "[pricing keyword]"
├── 📂 Blog | /blog/ | CUSTOM | CUSTOM | "[blog keyword]"
│   ├── 📚 [Article 1] | /blog/[slug]/ | RESOURCE | resource-page | "[topic keyword]"
│   └── 📚 [Article 2] | /blog/[slug]/ | RESOURCE | resource-page | "[topic keyword]"
├── 📄 About | /about/ | SECONDARY | SECONDARY | "about [company]"
├── 📄 Help Center | /help/ | SECONDARY | SECONDARY | "[company] help"
├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | "contact [company]"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | [n] | [list] |
| SOLUTION | [n] | [list] |
| RESOURCE | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Content Hub Map

| Pillar | Spoke Articles | Target Cluster |
|--------|---------------|----------------|
| [Pillar 1] | [list of spokes] | [keyword cluster] |

## Handoff Notes

- **Completed:** [what was done]
- **Decisions:** [choices made and why]
- **Content Strategy:** [description of content approach]
- **Open:** [questions or incomplete items]
