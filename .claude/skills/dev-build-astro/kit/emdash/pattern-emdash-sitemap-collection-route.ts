/**
 * Collection sitemap route (src/pages/sitemap-[collection].xml.ts).
 * EmDash would serve a per-collection sitemap index at this path; the kit
 * owns /sitemap.xml as one flat urlset instead, so the project claims the
 * path and returns 404.
 */

import type { APIRoute } from "astro";

export const GET: APIRoute = () => new Response("Not Found", { status: 404 });
