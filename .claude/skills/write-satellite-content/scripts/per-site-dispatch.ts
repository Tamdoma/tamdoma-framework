import * as fs from "node:fs";
import * as path from "node:path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import {
  assertClientLinkSourceParity,
  assertNoCrossLinks,
  assertNoSilentlyDroppedClientLinks,
  injectClientLink,
  injectDilutors,
  renderRefusals,
  serializeMarkdownDocument,
  type Dilutor,
  type LinkPlanPage,
  type Refusal
} from "./content-weaver-contract";
import { generateReplay } from "./llm/replay";
import type { GenerationRequest } from "./llm/provider";

export type PerSiteDispatchHandoff = {
  mode: "per-site";
  site_id: string;
  output_dir: string;
  pages: LinkPlanPage[];
  generation_requests_by_slug: Record<string, GenerationRequest>;
  dilutors_by_slug: Record<string, Dilutor[]>;
  frontmatter_by_slug: Record<string, {
    title: string;
    meta_description: string;
    schema_payload_path: string;
    layout_plan_path: string;
    _weaver_seed: string;
    _weaver_skill_version: string;
    _weave_run_id: string;
  }>;
};

export async function runPerSiteDispatch(handoffPath: string): Promise<void> {
  const handoff = JSON.parse(fs.readFileSync(handoffPath, "utf8")) as PerSiteDispatchHandoff;
  const outputDir = resolveRepoPathField(handoff.output_dir);
  const skillDir = path.resolve(".claude", "skills", "write-satellite-content");
  const phaseContract = fs.readFileSync(path.join(skillDir, "subroutines", "phases", "per-site.md"), "utf8");
  if (!phaseContract.includes("validation/preflight") || !phaseContract.includes("validation/post-weave")) {
    throw new Error("PER_SITE_PHASE_CONTRACT_INCOMPLETE");
  }

  assertNoCrossLinks(handoff.pages);
  const pagesDir = path.join(outputDir, "pages");
  fs.mkdirSync(pagesDir, { recursive: true });
  const refusals: Refusal[] = [];
  const manifestPages: Array<{
    slug: string;
    kind: string;
    links: Array<{ kind: "client" | "dilutor"; anchor_text: string; anchor_type: string; target_url: string; position: "footer" | "body" | "dilutor" }>;
  }> = [];
  const placedDilutorUrls: Array<{ site_id: string; page_slug: string; url: string; iso_timestamp: string }> = [];
  const isoTimestamp = new Date().toISOString();

  for (const page of handoff.pages) {
    const generation = await generateReplay(handoff.generation_requests_by_slug[page.slug]);
    const linked = injectClientLink(generation.text, page);
    if (linked.refusal !== null) {
      refusals.push(linked.refusal);
    }
    const injected = injectDilutors(linked.body, handoff.dilutors_by_slug[page.slug], page.slug, 0, 10);
    const frontmatter = handoff.frontmatter_by_slug[page.slug];
    fs.writeFileSync(path.join(pagesDir, `${page.slug}.md`), serializeMarkdownDocument({
      slug: page.slug,
      kind: page.page_kind,
      title: frontmatter.title,
      meta_description: frontmatter.meta_description,
      schema_payload_path: frontmatter.schema_payload_path,
      layout_plan_path: frontmatter.layout_plan_path,
      _weaver_seed: frontmatter._weaver_seed,
      _weaver_skill_version: frontmatter._weaver_skill_version,
      _weave_run_id: frontmatter._weave_run_id
    }, injected));
    manifestPages.push({
      slug: page.slug,
      kind: page.page_kind,
      links: [
        ...(linked.refusal === null ? [{
          kind: "client" as const,
          anchor_text: page.client_link.anchor_text,
          anchor_type: page.client_link.anchor_type,
          target_url: page.client_link.url,
          position: page.client_link.position
        }] : []),
        ...handoff.dilutors_by_slug[page.slug].map((dilutor) => ({
          kind: "dilutor" as const,
          anchor_text: dilutor.title,
          anchor_type: "dilutor",
          target_url: dilutor.url,
          position: "dilutor" as const
        }))
      ]
    });
    placedDilutorUrls.push(...handoff.dilutors_by_slug[page.slug].map((dilutor) => ({
      site_id: handoff.site_id,
      page_slug: page.slug,
      url: dilutor.url,
      iso_timestamp: isoTimestamp
    })));
  }

  fs.writeFileSync(path.join(outputDir, "weave-manifest.json"), `${JSON.stringify({
    _schema_version: "1.0.0",
    site_id: handoff.site_id,
    placed_dilutor_urls: placedDilutorUrls,
    pages: manifestPages
  }, null, 2)}\n`);
  fs.writeFileSync(path.join(outputDir, "refusals.json"), `${JSON.stringify({
    _schema_version: "1.0.0",
    refusals
  }, null, 2)}\n`);
  fs.writeFileSync(path.join(outputDir, "refusals-explained.md"), renderRefusals(refusals));

  const manifestLinksBySlug = Object.fromEntries(manifestPages.map((page) => [page.slug, page.links]));
  const emittedSourceBySlug = Object.fromEntries(handoff.pages.map((page) => [
    page.slug,
    fs.readFileSync(path.join(pagesDir, `${page.slug}.md`), "utf8")
  ]));
  assertNoSilentlyDroppedClientLinks(handoff.pages, manifestLinksBySlug, refusals);
  assertClientLinkSourceParity(handoff.pages, emittedSourceBySlug, refusals);
}

if (require.main === module) {
  const handoffPath = process.argv[2];
  if (handoffPath === undefined) {
    throw new Error("MISSING_INPUT: handoff_json_path");
  }
  void runPerSiteDispatch(handoffPath);
}
