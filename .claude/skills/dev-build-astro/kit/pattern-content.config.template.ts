/**
 * Content Collections Configuration Template
 *
 * Defines schemas for type-safe content management.
 * Supports blog posts, documentation, and custom collections.
 *
 * Usage:
 * 1. Copy to src/content.config.ts (Astro 5.x) or src/content/config.ts (Astro 4.x)
 * 2. Define collections matching your content structure
 * 3. Create content files in src/content/[collection-name]/
 *
 * Reference: libraries/content-collections-guide.md
 */

import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Blog Collection Schema
 *
 * For markdown/MDX blog posts with frontmatter validation.
 */
const blog = defineCollection({
  // Astro 5.x: Use loaders for content sources
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    // Required fields
    title: z.string().min(1).max(100),
    description: z.string().min(10).max(160),
    pubDate: z.coerce.date(),

    // Optional fields
    updatedDate: z.coerce.date().optional(),
    author: z.string().default('Anonymous'),
    image: z
      .object({
        src: z.string(),
        alt: z.string(),
      })
      .optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
  }),
});

/**
 * Documentation Collection Schema
 *
 * For structured documentation with navigation support.
 */
const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    // Navigation ordering
    order: z.number().default(999),
    // Section grouping
    section: z.string().optional(),
    // Hide from navigation
    hidden: z.boolean().default(false),
  }),
});

/**
 * Team/Authors Collection Schema
 *
 * For team member profiles or blog authors.
 */
const authors = defineCollection({
  loader: glob({ pattern: '**/*.{md,json}', base: './src/content/authors' }),
  schema: z.object({
    name: z.string(),
    role: z.string().optional(),
    bio: z.string().optional(),
    avatar: z.string().optional(),
    social: z
      .object({
        twitter: z.string().optional(),
        github: z.string().optional(),
        linkedin: z.string().optional(),
      })
      .optional(),
  }),
});

/**
 * Services/Products Collection Schema
 *
 * For service pages or product listings.
 */
const services = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    icon: z.string().optional(),
    image: z.string().optional(),
    price: z.string().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(999),
  }),
});

/**
 * Export Collections
 *
 * Only export collections you're using.
 * Remove unused collections to keep config clean.
 */
export const collections = {
  blog,
  docs,
  authors,
  services,
};

/**
 * Usage Examples:
 *
 * // In a page or component:
 * import { getCollection, getEntry } from 'astro:content';
 *
 * // Get all blog posts (excluding drafts)
 * const posts = await getCollection('blog', ({ data }) => !data.draft);
 *
 * // Get single entry by slug
 * const post = await getEntry('blog', 'my-first-post');
 *
 * // Sort by date
 * const sortedPosts = posts.sort(
 *   (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
 * );
 *
 * // Filter by tag
 * const taggedPosts = posts.filter((post) =>
 *   post.data.tags.includes('astro')
 * );
 */
