// Split astro:content imports — exercises the z-import step on a file where
// the first astro:content import does not carry z.
import { defineCollection } from 'astro:content';
import { z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
  }),
});

export const collections = { blog };
