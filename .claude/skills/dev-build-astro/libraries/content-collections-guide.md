# Content Collections Guide

## Purpose

Content Collections provide type-safe content management for blogs, documentation, and other structured content using Zod schemas.

## Setup

### 1. Create Config File

**src/content.config.ts:**
```typescript
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

// Blog collection
const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().default('Anonymous'),
    heroImage: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// Docs collection
const docs = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number().default(0),
    category: z.string(),
  }),
});

// Export collections
export const collections = { blog, docs };
```

### 2. Create Content Folder Structure

```
src/content/
├── config.ts           # Collection schemas
├── blog/
│   ├── first-post.md
│   ├── second-post.md
│   └── third-post.mdx
└── docs/
    ├── getting-started.md
    └── api-reference.md
```

### 3. Content File Format

**src/content/blog/first-post.md:**
```markdown
---
title: "My First Post"
description: "An introduction to our blog"
pubDate: 2025-01-15
author: "Jane Doe"
heroImage: "/media/photos/blog/first-post.jpg"
tags: ["astro", "web development"]
---

# Welcome to Our Blog

This is the content of the blog post...
```

## Querying Collections

### Get All Entries

```astro
---
import { getCollection } from 'astro:content';

// Get all blog posts (excluding drafts)
const posts = await getCollection('blog', ({ data }) => {
  return data.draft !== true;
});

// Sort by date
const sortedPosts = posts.sort(
  (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
);
---
```

### Get Single Entry

```astro
---
import { getEntry } from 'astro:content';

const post = await getEntry('blog', 'first-post');
const { Content } = await post.render();
---

<article>
  <h1>{post.data.title}</h1>
  <time>{post.data.pubDate.toDateString()}</time>
  <Content />
</article>
```

### Filter by Tag

```astro
---
const posts = await getCollection('blog', ({ data }) => {
  return data.tags.includes('astro');
});
---
```

## Dynamic Routes

**src/pages/blog/[...slug].astro:**
```astro
---
import { getCollection } from 'astro:content';
import Layout from '../../layouts/Layout.astro';
import BlogPost from '../../components/BlogPost.astro';

export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { slug: post.slug },
    props: { post },
  }));
}

const { post } = Astro.props;
const { Content } = await post.render();
---

<Layout title={post.data.title}>
  <BlogPost
    title={post.data.title}
    pubDate={post.data.pubDate}
    author={post.data.author}
    heroImage={post.data.heroImage}
  >
    <Content />
  </BlogPost>
</Layout>
```

## Zod Schema Patterns

### Required vs Optional

```typescript
z.object({
  title: z.string(),              // Required
  description: z.string().optional(), // Optional
  order: z.number().default(0),   // Optional with default
})
```

### Date Handling

```typescript
z.object({
  pubDate: z.coerce.date(),       // Converts string to Date
  updatedDate: z.coerce.date().optional(),
})
```

### Enums

```typescript
z.object({
  status: z.enum(['draft', 'published', 'archived']),
  category: z.enum(['tutorial', 'news', 'guide']),
})
```

### Arrays

```typescript
z.object({
  tags: z.array(z.string()).default([]),
  authors: z.array(z.object({
    name: z.string(),
    email: z.string().email(),
  })),
})
```

### Nested Objects

```typescript
z.object({
  seo: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    image: z.string().optional(),
  }).optional(),
})
```

## TypeScript Integration

Collections are fully typed:

```typescript
import type { CollectionEntry } from 'astro:content';

// Type for a blog post
type BlogPost = CollectionEntry<'blog'>;

// Use in components
interface Props {
  post: BlogPost;
}
```

## Best Practices

1. **Use Zod defaults** - Provide sensible defaults for optional fields
2. **Validate early** - Schema errors caught at build time
3. **Keep schemas focused** - One collection per content type
4. **Use enums** - For fields with fixed options
5. **Document schemas** - Add comments for complex fields

## Migration from JSON Data

To migrate existing JSON data files to Content Collections:

**Before (src/data/blog.json):**
```json
[
  { "title": "Post 1", "content": "..." },
  { "title": "Post 2", "content": "..." }
]
```

**After (src/content/blog/post-1.md):**
```markdown
---
title: "Post 1"
---
Content here...
```
