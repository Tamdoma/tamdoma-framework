---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: national
business-model: B2C
status: draft
project: [project-name]
---

# [Business Name] — Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 💡 | SOLUTION (product/feature) |
| 📚 | RESOURCE (blog/guide) |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Products | /products | CUSTOM | CUSTOM | "[products keyword]"
│   ├── 💡 [Product/Feature 1] | /products/[slug] | SOLUTION | SOLUTION | "[product keyword]"
│   ├── 💡 [Product/Feature 2] | /products/[slug] | SOLUTION | SOLUTION | "[product keyword]"
│   └── 💡 [Product/Feature 3] | /products/[slug] | SOLUTION | SOLUTION | "[product keyword]"
├── 📂 Use Cases | /use-cases | CUSTOM | CUSTOM | "[use cases keyword]"
│   ├── 💡 [Use Case 1] | /use-cases/[slug] | SOLUTION | SOLUTION | "how to [verb]"
│   └── 💡 [Use Case 2] | /use-cases/[slug] | SOLUTION | SOLUTION | "how to [verb]"
├── 📂 Pricing | /pricing | CUSTOM | CUSTOM | "[pricing keyword]"
├── 📂 About | /about | CUSTOM | SECONDARY | "about [company]"
├── 📄 Help Center | /help | SECONDARY | SECONDARY | "[company] help"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact [company]"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | [n] | [list] |
| SOLUTION | [n] | [list] |
| RESOURCE | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| [Page] | [/url] | [sections] |

## Content Hub Map

Written only when `mapping/content-hub` returns at least one article. The hub row and its article rows then join the tree.

| Pillar | Spoke Articles | Target Cluster |
|--------|---------------|----------------|
| [Pillar 1] | [list of spokes] | [keyword cluster] |

## Handoff Notes

### Decisions

- [every merge with its reason; kept live URLs; the homepage/offering keyword choice]

### Open

- [unread pages with reasons; title suggestions; recorded-fact conflicts]
