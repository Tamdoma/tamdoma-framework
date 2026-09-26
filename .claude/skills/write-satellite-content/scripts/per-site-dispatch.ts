import * as fs from "node:fs";
import * as path from "node:path";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import {
  assertClientLinkSourceParity,
  assertKnownProperNouns,
  assertMethodologyNote,
  assertNoCrossLinks,
  assertNoSilentlyDroppedClientLinks,
  assertSourcedNumbers,
  buildReviewProperNounAllowlist,
  injectClientLink,
  injectDilutors,
  isReviewPageKind,
  loadProvidersDossier,
  renderRefusals,
  selectGeography,
  serializeMarkdownDocument,
  type Dilutor,
  type DossierGeography,
  type LinkPlanPage,
  type Refusal,
  type RefusalReason
} from "./content-weaver-contract";
import { generateReplay } from "./llm/replay";
import type { GenerationEvidence, GenerationRequest } from "./llm/provider";

export type PerSiteDispatchHandoff = {
  mode: "per-site";
  site_id: string;
  output_dir: string;
  providers_path: string;
  target_city?: string;
  pages: LinkPlanPage[];
  generation_requests_by_slug: Record<string, GenerationRequest>;
  dilutors_by_slug: Record<string, Dilutor[]>;
  frontmatter_by_slug: Record<string, {
    _schema_version: string;
    title: string;
    meta_description: string;
    schema_payload_path: string;
    url_path: string;
    _weaver_seed: string;
    _weaver_skill_version: string;
    _weave_run_id: string;
  }>;
  anchor_judgments_by_slug?: Record<string, {
    body_sha256: string;
    judgments: Array<{
      anchor_text: string;
      target_url: string;
      verdict: 'YES' | 'NO';
      rationale: string;
      session_id: string;
      tool_use_id: string;
    }>;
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
  const providersPath = resolveRepoPathField(handoff.providers_path);
  const dossier = loadProvidersDossier(providersPath);
  const reviewPages = handoff.pages.filter((page) => isReviewPageKind(page.page_kind));
  let reviewContext: { geography: DossierGeography; allowlist: string[] } | null = null;
  if (reviewPages.length > 0) {
    if (handoff.target_city === undefined) {
      throw new Error("MISSING_INPUT: target_city");
    }
    if (!dossier.active) {
      throw new Error("PROVIDERS_SCHEMA_INVALID: dossier is inactive but review pages are planned");
    }
    const geography = selectGeography(dossier, handoff.target_city);
    reviewContext = { geography, allowlist: buildReviewProperNounAllowlist(geography, undefined) };
  }
  const postWeaveFailures: Array<{ slug: string; reason: RefusalReason; message: string }> = [];
  const runReviewPageChecks = (page: LinkPlanPage, written: string): void => {
    const context = reviewContext;
    if (context === null) {
      return;
    }
    const checks: Array<{ reason: RefusalReason; run: () => void }> = [
      { reason: "unsourced_number", run: () => assertSourcedNumbers(written, context.geography) },
      { reason: "unknown_proper_noun", run: () => assertKnownProperNouns(written, context.allowlist) },
      ...(page.page_kind === "provider_review" ? [] : [{ reason: "methodology_note_missing" as RefusalReason, run: () => assertMethodologyNote(written, context.geography.ranking.criterion) }])
    ];
    for (const check of checks) {
      try {
        check.run();
      } catch (error) {
        if (error instanceof Error && error.message.startsWith(check.reason.toUpperCase())) {
          postWeaveFailures.push({ slug: page.slug, reason: check.reason, message: error.message });
          refusals.push({
            page_slug: page.slug,
            planned_anchor: page.client_link.anchor_text,
            planned_position: page.client_link.position,
            planned_target_url: page.client_link.url,
            reason: check.reason,
            candidate_section_excerpt: "",
            probe_response: null,
            weaver_recommended_action: "Regenerate the page so every number, proper noun, and methodology note matches the providers dossier."
          });
        } else {
          throw error;
        }
      }
    }
  };
  const pagesDir = path.join(outputDir, "pages");
  fs.mkdirSync(pagesDir, { recursive: true });
  const refusals: Refusal[] = [];
  const manifestPages: Array<{
    slug: string;
    kind: string;
    generation: GenerationEvidence;
    links: Array<{ kind: "client" | "dilutor"; anchor_text: string; anchor_type: string; target_url: string; position: "footer" | "body" | "dilutor" }>;
    anchor_judgments_body_sha256?: string;
    anchor_judgments?: NonNullable<PerSiteDispatchHandoff["anchor_judgments_by_slug"]>[string]["judgments"];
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
    const pagePath = path.join(pagesDir, `${page.slug}.md`);
    const anchorJudgments = handoff.anchor_judgments_by_slug?.[page.slug];
    fs.writeFileSync(pagePath, serializeMarkdownDocument({
      slug: page.slug,
      kind: page.page_kind,
      _schema_version: frontmatter._schema_version,
      title: frontmatter.title,
      meta_description: frontmatter.meta_description,
      schema_payload_path: frontmatter.schema_payload_path,
      url_path: frontmatter.url_path,
      _weaver_seed: frontmatter._weaver_seed,
      _weaver_skill_version: frontmatter._weaver_skill_version,
      _weave_run_id: frontmatter._weave_run_id
    }, injected));
    if (isReviewPageKind(page.page_kind)) {
      runReviewPageChecks(page, fs.readFileSync(pagePath, "utf8"));
    }
    manifestPages.push({
      slug: page.slug,
      kind: page.page_kind,
      generation: generation.evidence,
      ...(anchorJudgments === undefined ? {} : {
        anchor_judgments_body_sha256: anchorJudgments.body_sha256,
        anchor_judgments: anchorJudgments.judgments
      }),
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
  if (postWeaveFailures.length > 0) {
    throw new Error(`POST_WEAVE_CHECKS_FAILED: ${postWeaveFailures.map((failure) => `${failure.slug} ${failure.message}`).join("; ")}`);
  }
}

if (require.main === module) {
  const handoffPath = process.argv[2];
  if (handoffPath === undefined) {
    throw new Error("MISSING_INPUT: handoff_json_path");
  }
  void runPerSiteDispatch(handoffPath);
}
