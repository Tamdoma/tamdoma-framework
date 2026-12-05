import { afterAll, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { resolveShutdownRoutes } from "../scripts/link-resolution";

type TestPage = { readonly slug: string; readonly pageKind: string; readonly urlPath: string };

const PAGES: readonly TestPage[] = [
  { slug: "home", pageKind: "home", urlPath: "/" },
  { slug: "services", pageKind: "service", urlPath: "/services" },
  { slug: "best-tools", pageKind: "topn_list", urlPath: "/best-tools" },
];

const clientLink = { url: "https://client.example/", anchor_type: "branded", anchor_text: "Client Example", position: "footer" };
const bodyLink = { ...clientLink, position: "body" };

const tempRoots: string[] = [];

const buildSite = async (plan: Record<string, unknown>, pages: readonly TestPage[] = PAGES): Promise<{ siteRoot: string; deployLogPath: string }> => {
  const siteRoot = await mkdtemp(path.join(tmpdir(), "link-resolution-test-"));
  tempRoots.push(siteRoot);
  await mkdir(path.join(siteRoot, "03-ia"), { recursive: true });
  await mkdir(path.join(siteRoot, "04-content"), { recursive: true });
  await mkdir(path.join(siteRoot, "09-deploy"), { recursive: true });
  await writeFile(path.join(siteRoot, "03-ia", "sitemap.json"), JSON.stringify({
    _schema_version: "0.1.0",
    site_id: "test-site",
    pages: pages.map((page) => ({ url_path: page.urlPath, slug: page.slug, page_kind: page.pageKind })),
  }));
  await writeFile(path.join(siteRoot, "04-content", "link-plan.json"), JSON.stringify(plan));
  for (const page of pages) {
    const distDir = path.join(siteRoot, "07-build", "dist", page.urlPath.replace(/^\/+|\/+$/g, ""));
    await mkdir(distDir, { recursive: true });
    await writeFile(path.join(distDir, "index.html"), "<html><body></body></html>");
  }
  const deployLogPath = path.join(siteRoot, "09-deploy", "deploy_log.json");
  await writeFile(deployLogPath, JSON.stringify({ live_url: "https://site.example.test/" }));
  return { siteRoot, deployLogPath };
};

const planPage = (slug: string, pageKind: string, link: Record<string, unknown> | null): Record<string, unknown> =>
  ({ slug, page_kind: pageKind, ...(link === null ? {} : { client_link: link }), cross_links: [] });

const plan020 = (placement: string, pages: readonly Record<string, unknown>[], extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  schema_version: "0.2.0",
  site_id: "test-site",
  mode: "production",
  generated_at: "2026-05-05T00:00:00.000Z",
  client_url: "https://client.example/",
  site_placement: placement,
  total_pages: pages.length,
  anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
  pages,
  ...extra,
});

afterAll(async () => {
  await Promise.all(tempRoots.map((root) => rm(root, { recursive: true, force: true })));
});

test("0.2.0 footer plan with no linked page is rejected", async () => {
  const plan = plan020("footer", [
    planPage("home", "home", null),
    planPage("services", "service", null),
    planPage("best-tools", "topn_list", null),
  ]);
  const { siteRoot, deployLogPath } = await buildSite(plan);
  const resolved = await resolveShutdownRoutes(siteRoot, deployLogPath);
  expect(resolved.ok).toBe(false);
  if (resolved.ok) return;
  expect(resolved.code).toBe("LINK_PLAN_SCHEMA_UNSUPPORTED");
});

test("0.2.0 home plan without a home page is unresolved", async () => {
  const plan = plan020("home", [
    planPage("services", "service", null),
    planPage("best-tools", "topn_list", null),
  ], {});
  const noHome: readonly TestPage[] = [PAGES[1], PAGES[2]];
  const { siteRoot, deployLogPath } = await buildSite(plan, noHome);
  const resolved = await resolveShutdownRoutes(siteRoot, deployLogPath);
  expect(resolved.ok).toBe(false);
  if (resolved.ok) return;
  expect(resolved.code).toBe("LINK_TARGET_UNRESOLVED");
});

test("0.2.0 rank plan without rank_topn_slug is rejected", async () => {
  const plan = plan020("rank", [
    planPage("home", "home", null),
    planPage("services", "service", null),
    planPage("best-tools", "topn_list", bodyLink),
  ]);
  const { siteRoot, deployLogPath } = await buildSite(plan);
  const resolved = await resolveShutdownRoutes(siteRoot, deployLogPath);
  expect(resolved.ok).toBe(false);
  if (resolved.ok) return;
  expect(resolved.code).toBe("LINK_PLAN_SCHEMA_UNSUPPORTED");
});

test("0.2.0 rank plan targeting a slug missing from the sitemap is unresolved", async () => {
  const plan = plan020("rank", [
    planPage("home", "home", null),
    planPage("services", "service", null),
    planPage("best-tools", "topn_list", bodyLink),
  ], { rank_topn_slug: "missing-slug" });
  const { siteRoot, deployLogPath } = await buildSite(plan);
  const resolved = await resolveShutdownRoutes(siteRoot, deployLogPath);
  expect(resolved.ok).toBe(false);
  if (resolved.ok) return;
  expect(resolved.code).toBe("LINK_TARGET_UNRESOLVED");
});

test("unrecognized schema version is still rejected", async () => {
  const plan = { schema_version: "9.9.9", site_id: "test-site", pages: [planPage("home", "home", clientLink)] };
  const { siteRoot, deployLogPath } = await buildSite(plan);
  const resolved = await resolveShutdownRoutes(siteRoot, deployLogPath);
  expect(resolved.ok).toBe(false);
  if (resolved.ok) return;
  expect(resolved.code).toBe("LINK_PLAN_SCHEMA_UNSUPPORTED");
  expect(resolved.context.found).toBe("9.9.9");
});
