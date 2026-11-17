---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: national
business-model: B2B
status: draft
project: [project-name]
---

# [Business Name] — Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME |
| 📂 | CUSTOM (hub/landing) |
| 💡 | SOLUTION |
| 🏭 | INDUSTRY |
| 📚 | RESOURCE |
| 📄 | SECONDARY |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Solutions | /solutions | CUSTOM | CUSTOM | "[solutions keyword]"
│   ├── 💡 [Solution 1] | /solutions/[slug] | SOLUTION | SOLUTION | "[solution keyword]"
│   ├── 💡 [Solution 2] | /solutions/[slug] | SOLUTION | SOLUTION | "[solution keyword]"
│   └── 💡 [Solution 3] | /solutions/[slug] | SOLUTION | SOLUTION | "[solution keyword]"
├── 📂 Industries | /industries | CUSTOM | CUSTOM | "[industries keyword]"
│   ├── 🏭 [Industry 1] | /industries/[slug] | INDUSTRY | INDUSTRY | "[solution] for [industry]"
│   └── 🏭 [Industry 2] | /industries/[slug] | INDUSTRY | INDUSTRY | "[solution] for [industry]"
├── 📂 Pricing | /pricing | CUSTOM | CUSTOM | "[pricing keyword]"
├── 📂 About | /about | CUSTOM | SECONDARY | "about [company]"
├── 📄 Careers | /careers | SECONDARY | SECONDARY | "careers at [company]"
├── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact [company]"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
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

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| [Page] | [/url] | [sections] |

## Content Hub Map

Written only when `mapping/content-hub` returns at least one article. The hub row and its article rows then join the tree.

| Pillar | Spoke Articles | Target Cluster |
|--------|---------------|----------------|
| [Pillar 1] | [list of spokes] | [keyword cluster] |
| [Pillar 2] | [list of spokes] | [keyword cluster] |

## Handoff Notes

### Decisions

- [every merge with its reason; kept live URLs; the homepage/offering keyword choice]

### Open

- [unread pages with reasons; title suggestions; recorded-fact conflicts]
