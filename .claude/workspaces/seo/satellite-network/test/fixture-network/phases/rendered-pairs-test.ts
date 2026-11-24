// Rendered-pairs proof for the #63 fixture extension (satellite-review plan
// D19, criterion 4): two rendered site pairs without assignment labels, one
// visibly duplicated (same chrome and layout, different prose) and one visibly
// differentiated. The phase audits each site into a payload, runs the real
// network comparison, captures each site, writes schema-valid P1-only site
// reviews, then runs the real verify with committed variety findings that
// mark the duplicated pair same_design. Expected outcomes: the duplicated
// pair reads advisory 1 and exact 1 while the differentiated pair reads below
// 1 on both, and verify routes the pooled same-design pair into
// 00-network/homepage-design-blocked.json rows — operator-produced 'design'
// envelope entries, never dispatchable repair units (all-kind-design-review
// pooled-routing proof).
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type {
  ReviewRegion,
  SiteReview,
} from "../../../../../skills/_shared/libraries/satellite-review-records";
import type { CaptureState } from "../../../../../skills/_shared/libraries/satellite-site-capture";
import type { AuditHandoff } from "../../../../../skills/test-audit-satellite-network/scripts/audit-core";
import { currentBuildInputHashesSync } from "../../../../../../skills/_shared/libraries/build-record";
import { treeHashSync } from "../../../../../../skills/_shared/libraries/tree-hash";
import type { AdvisoryResult } from "../../../../../skills/test-audit-satellite-network/scripts/network-near-similarity";
import type { PageKind } from "../../../lib/satellite-vocabulary";
import {
  type Ctx,
  fail,
  freshCtx,
  insideRun,
  REPO,
  readJson,
  writeJson,
} from "./phase-lib";

const sha256 = (input: string): string =>
  createHash("sha256").update(input).digest("hex");
const writeText = (path: string, value: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
};

const FROZEN = "2026-05-10T12:00:00.000Z";
const REGIONS: ReviewRegion[] = ["chrome", "main"];
const PAIR_KINDS: PageKind[] = ["home", "article"];
const PAIR_NET = "rendered-pairs-2026-05";

// The verify leg resolves the network through networkArtifactRoot, so the
// whole phase stages artifacts and control files under PAIR_NET's real roots
// instead of the fixture NETWORK_ID ctx.artifactRoot points at.
const pairNetRoot = (ctx: Ctx): string =>
  join(ctx.runRoot, "seo", "satellite-network", PAIR_NET);
const pairCtlRoot = (ctx: Ctx): string =>
  join(ctx.runRoot, ".spec", "workspaces", "seo", "satellite-network", PAIR_NET);

// Two layout skeletons. Chrome is header/nav/footer; main is the rest. Prose
// differs per site while structure stays fixed, so the pair split is pure
// layout.
const FAVICON_LINK =
  '<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">';
const SKELETON_A = (title: string, text: string): string =>
  "<html><head><title>" +
  title +
  "</title>" +
  FAVICON_LINK +
  '</head><body><header><nav><a href="/">Home</a><a href="/articles/guide">Guide</a></nav></header>' +
  "<main><article><h1>" +
  title +
  "</h1><p>" +
  text +
  "</p><ul><li>one</li><li>two</li></ul></article></main>" +
  "<footer><span>Footer</span></footer></body></html>";
const SKELETON_B = (title: string, text: string): string =>
  "<html><head><title>" +
  title +
  "</title>" +
  FAVICON_LINK +
  '</head><body><header><div><a href="/">Home</a></div></header>' +
  "<article><h2>" +
  title +
  "</h2><p>" +
  text +
  '</p><img src="/logo.svg"></article><aside><ul><li>side</li></ul></aside>' +
  '<footer><a href="/">Back</a></footer></body></html>';

interface PairSite {
  siteId: string;
  skeleton: "A" | "B";
  prose: string;
}

// site-5/site-6 share chrome and layout with different prose (visibly
// duplicated); site-7/site-8 differ in chrome and layout (visibly
// differentiated). No variant-assignment.json is written: the review runs
// without assignment labels.
const PAIR_SITES: PairSite[] = [
  {
    siteId: "site-5",
    skeleton: "A",
    prose: "Cottonwood monsoon drain checks for midtown blocks.",
  },
  {
    siteId: "site-6",
    skeleton: "A",
    prose: "Silverbell water heater notes for foothill homes.",
  },
  {
    siteId: "site-7",
    skeleton: "A",
    prose: "Sabino canyon fixture care reminders.",
  },
  {
    siteId: "site-8",
    skeleton: "B",
    prose: "Rincon ridge shutoff valve checklist.",
  },
];

const PAGES = [
  { url_path: "/", page_kind: "home" as PageKind, slug: "home", depth: 1 },
  {
    url_path: "/articles/guide",
    page_kind: "article" as PageKind,
    slug: "guide",
    depth: 2,
  },
];

// site-8 also differs on URL slugs, matching a different sitemap.
const ALT_PAGES = [
  PAGES[0],
  {
    url_path: "/guides/checklist",
    page_kind: "article" as PageKind,
    slug: "checklist",
    depth: 2,
  },
];

const writePairSite = (ctx: Ctx, spec: PairSite): string => {
  const siteRoot = join(pairNetRoot(ctx), spec.siteId);
  const dist = join(siteRoot, "07-build", "dist");
  const html = (pageTitle: string) =>
    (spec.skeleton === "A" ? SKELETON_A : SKELETON_B)(pageTitle, spec.prose);
  const articlePath =
    spec.skeleton === "B" ? "guides/checklist" : "articles/guide";
  writeText(join(dist, "index.html"), html(spec.siteId + " Home"));
  writeText(
    join(dist, articlePath, "index.html"),
    html(spec.siteId + " Guide"),
  );
  writeText(
    join(dist, "404.html"),
    "<html><head>" + FAVICON_LINK + "</head><body><p>not found</p></body></html>",
  );
  writeText(join(dist, "robots.txt"), "User-agent: *\nAllow: /\n");
  writeText(
    join(dist, "sitemap.xml"),
    "<urlset><url><loc>/</loc></url></urlset>",
  );
  writeJson(join(siteRoot, "01-persona", "persona.json"), {
    _schema_version: "1.0.0",
    site_id: spec.siteId,
    working_title: spec.siteId + " Fixture",
    archetype: "guide",
    voice_seed: "voice-" + spec.siteId,
  });
  writeJson(join(siteRoot, "03-ia", "sitemap.json"), {
    site_id: spec.siteId,
    pages: spec.skeleton === "B" ? ALT_PAGES : PAGES,
  });
  writeJson(join(siteRoot, "04-content", "link-plan.json"), { links: [] });
  writeJson(join(siteRoot, "04-content", "dilutors.json"), { urls: [] });
  // chrome.json required by the audit's checkChromeRepeat; strings carry the
  // siteId so deliberately similar pair sites never share a chrome string.
  writeJson(join(siteRoot, "04-content", "chrome.json"), {
    _schema_version: "1.0.0",
    site_id: spec.siteId,
    nav_labels: {},
    menu_label: "Menu " + spec.siteId,
    not_found: {
      heading: "Not found on " + spec.siteId,
      body: "This page is missing on " + spec.siteId + ".",
      return_link: "Return home to " + spec.siteId,
    },
    footer_line: "Footer line for " + spec.siteId + ".",
  });
  // buildPayload scopes content shingles to weave-manifest pages whose slugs
  // are dist page slugs ('index' for '/', else the url path without its leading
  // slash), matching slugForHtml (content-batch).
  writeJson(join(siteRoot, "04-content", "weave-manifest.json"), {
    _schema_version: "1.0.0",
    site_id: spec.siteId,
    placed_dilutor_urls: [],
    pages: (spec.skeleton === "B" ? ALT_PAGES : PAGES).map((page) => ({
      slug:
        page.url_path === "/" ? "index" : page.url_path.slice(1),
      kind: page.page_kind,
      links: [],
    })),
  });
  writeJson(join(siteRoot, "06-images", "image-manifest.json"), {
    _schema_version: "1.0.0",
    images: [],
  });
  // design_system_uniqueness compares recorded tokens hashes: real sites
  // never share a design system, so the fixture's tokens differ per site.
  writeText(
    join(siteRoot, "05-design-system", "tokens.yaml"),
    "theme_mode: light\naccent: " + spec.siteId + "\n",
  );
  // one-build-freshness-rule: real input hashes and the config
  // preferred_name as site_url so the held-site freshness read is clean.
  writeJson(join(siteRoot, "07-build", "build-record.json"), {
    _schema_version: "1.0.0",
    site_id: spec.siteId,
    renderer_version: "1.0.0",
    site_url: "https://" + spec.siteId + "-pair.example",
    dist_tree_hash: treeHashSync(join(siteRoot, "07-build", "dist"), []),
    input_hashes: currentBuildInputHashesSync(siteRoot),
  });
  return siteRoot;
};

// favicon-audit: each held pair site carries a recorded mark and the PNG its
// pages link, drawn with the shared catalog so record, dist and bytes agree.
// Marks differ per site (shape indexed by site number, letter per site).
const writePairFavicon = async (
  ctx: Ctx,
  siteId: string,
  index: number,
): Promise<{ mark_id: string; linked_href: string; linked_sha256: string }> => {
  const draw = await import(
    join(REPO, ".claude", "shared", "favicon-marks", "draw.ts")
  );
  const shapeList = ["roundel", "rounded-square", "hexagon", "shield", "diamond", "chamfer"];
  const letter = String.fromCharCode(65 + index);
  const mark = draw.markId(
    shapeList[index % shapeList.length] as Parameters<typeof draw.markId>[0],
    "ring",
    letter,
  );
  const [shape, accent] = mark.split(":") as [
    Parameters<typeof draw.drawFaviconPng>[0]["shape"],
    Parameters<typeof draw.drawFaviconPng>[0]["accent"],
  ];
  const tools = draw.faviconToolVersions();
  const recipe = {
    catalog_version: "1.0.0",
    library_version: "1.0.0",
    size: 96,
    colors: { bg: "#f4f6f8", ink: "#36414c", accent: "#376103" },
    font_file: ".claude/shared/favicon-marks/fonts/LiberationSans-Bold.ttf",
    font_sha256: draw.faviconFontSha256(),
    sharp_version: tools.sharp,
    libvips_version: tools.libvips,
  };
  const svg = draw.drawFaviconSvg({ shape, accent, letter, recipe });
  const png = await draw.drawFaviconPng({ shape, accent, letter, recipe });
  const pngSha = createHash("sha256").update(png).digest("hex");
  const siteRoot = join(pairNetRoot(ctx), siteId);
  writeJson(join(siteRoot, "07-build", "favicon-assignment.json"), {
    schema_version: "1.0.0",
    site_id: siteId,
    shape,
    accent,
    letter,
    mark_id: mark,
    recipe,
    svg_sha256: createHash("sha256").update(svg).digest("hex"),
    png_href: "/favicon.png",
    png_sha256: pngSha,
    png_size: 96,
  });
  writeFileSync(join(siteRoot, "07-build", "dist", "favicon.png"), png);
  // build-freshness: the favicon lands inside dist during the build the
  // fixture models, so the record re-pins dist_tree_hash over the
  // post-favicon tree.
  const recordPath = join(siteRoot, "07-build", "build-record.json");
  if (existsSync(recordPath)) {
    const record = readJson(recordPath) as Record<string, unknown>;
    record.dist_tree_hash = treeHashSync(join(siteRoot, "07-build", "dist"), []);
    writeJson(recordPath, record);
  }
  return { mark_id: mark, linked_href: "/favicon.png", linked_sha256: pngSha };
};

// Strict-schema ledger for the four pair sites; updateNetworkLedger validates
// it when the comparison appends its phase event.
const writePairLedger = (ctx: Ctx, siteIds: string[]): void => {
  writeJson(join(pairCtlRoot(ctx), "ledger.json"), {
    _schema_version: "0.4.0",
    network_id: PAIR_NET,
    config_hash: "hash",
    current_state: "building",
    created_at: FROZEN,
    updated_at: FROZEN,
    sites: siteIds.map((siteId) => ({
      site_id: siteId,
      site_type: "partner_business",
      current_state: "built",
      artifact_root: "seo/satellite-network/" + PAIR_NET + "/" + siteId,
      domain: null,
      drip_state: "pending",
      drip_last_run_ts: null,
      last_updated_at: FROZEN,
    })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: [],
  });
};

const writePairConfig = (ctx: Ctx, siteIds: string[]): void => {
  const config = readJson<Record<string, unknown>>(
    join(ctx.controlRoot, "satellite-network-config.json"),
  );
  config.network_id = PAIR_NET;
  config.network_comparison_min_sites = 4;
  config.sites = siteIds.map((siteId) => ({
    site_id: siteId,
    site_type: "partner_business",
    working_title: siteId + " Fixture",
    persona_angle: "Pair fixture publisher",
    target_city: "Tucson",
    region: "AZ",
    target_keywords: ["fixture pair"],
    domain: { mode: "new", preferred_name: siteId + "-pair.example" },
  }));
  writeJson(join(pairCtlRoot(ctx), "satellite-network-config.json"), config);
};

interface CaptureManifestPage {
  url_path: string;
  page_kind: string;
  captures: Array<{ width: number; state: CaptureState; png: string }>;
}

const sha256FileBytes = (filePath: string): string =>
  sha256(existsSync(filePath) ? readFileSync(filePath, "utf8") : "");

const treeHashFor = async (dirPath: string): Promise<string> => {
  const mod = await import(
    join(REPO, ".claude", "skills", "_shared", "libraries", "tree-hash.ts")
  );
  return mod.treeHash(dirPath, []);
};

// A schema-valid P1-only site review bound to current build, dist and
// capture: one passing entry per captured tuple with capture evidence. The
// same-look verdict lives in the variety findings, not the site review.
const writePairReview = async (ctx: Ctx, site: PairSite): Promise<void> => {
  const records = await import(
    join(
      REPO,
      ".claude",
      "skills",
      "_shared",
      "libraries",
      "satellite-review-records.ts",
    )
  );
  const siteRoot = join(pairNetRoot(ctx), site.siteId);
  const manifestPath = join(siteRoot, "08-review", "capture", "manifest.json");
  const manifest = readJson<{ pages: CaptureManifestPage[] }>(manifestPath);
  const p1: SiteReview["p1"] = manifest.pages.flatMap((page) =>
    page.captures.map((capture) => ({
      url_path: page.url_path,
      width: capture.width as 360 | 390 | 1024 | 1440,
      state: capture.state,
      result: "pass" as const,
      evidence: [
        {
          capture_path: "08-review/capture/" + capture.png,
          selector: null,
          note: "fixture capture",
        },
      ],
    })),
  );
  await records.writeSiteReview(siteRoot, {
    _schema_version: "1.0.0",
    site_id: site.siteId,
    build_record_hash: sha256FileBytes(
      join(siteRoot, "07-build", "build-record.json"),
    ),
    dist_tree_hash: await treeHashFor(join(siteRoot, "07-build", "dist")),
    capture_manifest_hash: sha256FileBytes(manifestPath),
    review_session_id: "rendered-pairs-" + site.siteId,
    p1,
    result: "pass",
    findings: [],
  });
};

export async function runPhase(): Promise<void> {
  const ctx = freshCtx(PAIR_NET);
  const siteIds = PAIR_SITES.map((site) => site.siteId);
  writePairConfig(ctx, siteIds);
  writePairLedger(ctx, siteIds);

  await insideRun(ctx, async () => {
    const audit = await import(
      join(
        REPO,
        ".claude",
        "skills",
        "test-audit-satellite-network",
        "scripts",
        "audit-core.ts",
      )
    );
    const capture = await import(
      join(
        REPO,
        ".claude",
        "skills",
        "_shared",
        "libraries",
        "satellite-site-capture.ts",
      )
    );
    const records = await import(
      join(
        REPO,
        ".claude",
        "skills",
        "_shared",
        "libraries",
        "satellite-review-records.ts",
      )
    );
    const verify = await import(
      join(
        REPO,
        ".claude",
        "skills",
        "test-audit-satellite-network",
        "scripts",
        "verify-rendered-review.ts",
      )
    );
    const roots = PAIR_SITES.map((site) => writePairSite(ctx, site));

    const payloadPaths: string[] = [];
    for (const [index, site] of PAIR_SITES.entries()) {
      const favicon = await writePairFavicon(ctx, site.siteId, index);
      const payload = await audit.buildPayload(
        roots[index],
        site.siteId,
        sha256("rendered-pairs|" + site.siteId),
      );
      if (
        (payload as { _schema_version: string })._schema_version !== "3.2.0" ||
        (payload.tag_shingles ?? []).length !== PAGES.length * REGIONS.length
      ) {
        fail("PAIR_PAYLOAD", site.siteId + " payload missing tag shingles");
      }
      const payloadPath = join(
        roots[index],
        "08-audit",
        "per-site-comparison-payload.json",
      );
      writeJson(payloadPath, { ...payload, favicon });
      payloadPaths.push(payloadPath);
    }

    const handoff: AuditHandoff = {
      $schema: "handoff-v1",
      inputs: {
        mode: "network-comparison",
        network_id: PAIR_NET,
        network_root: pairNetRoot(ctx),
        network_config_path: join(
          pairCtlRoot(ctx),
          "satellite-network-config.json",
        ),
        ledger_path: join(pairCtlRoot(ctx), "ledger.json"),
        payload_paths: payloadPaths,
        frozen_time_iso: FROZEN,
      },
      outputs: {
        network_dir: join(pairNetRoot(ctx), "09-network"),
        log_path: join(
          pairNetRoot(ctx),
          "09-network",
          "network-audit.log.json",
        ),
      },
    };
    const comparison = (await audit.runNetworkComparison(handoff)) as {
      overall_status: string;
      pairwise: Array<{
        left_site_id: string;
        right_site_id: string;
        metric: string;
        value: number;
      }>;
      advisory_near_similarity: AdvisoryResult[];
    };

    for (const [index, site] of PAIR_SITES.entries())
      await capture.captureSite(roots[index], null);
    const pairs: Array<{
      name: string;
      left: PairSite;
      right: PairSite;
      sameDesign: boolean;
    }> = [
      {
        name: "duplicated",
        left: PAIR_SITES[0],
        right: PAIR_SITES[1],
        sameDesign: true,
      },
      {
        name: "differentiated",
        left: PAIR_SITES[2],
        right: PAIR_SITES[3],
        sameDesign: false,
      },
    ];
    for (const site of PAIR_SITES) {
      await writePairReview(ctx, site);
    }

    const exactFor = (left: string, right: string): number | undefined =>
      comparison.pairwise.find(
        (row) =>
          row.left_site_id === left &&
          row.right_site_id === right &&
          row.metric === "dom_structural_similarity",
      )?.value;

    const report = {
      network_id: PAIR_NET,
      overall_status: comparison.overall_status,
      pairs: pairs.map((pair) => ({
        pair: pair.name,
        sites: [pair.left.siteId, pair.right.siteId],
        same_design: pair.sameDesign,
        exact_dom_structural_similarity: exactFor(
          pair.left.siteId,
          pair.right.siteId,
        ),
        advisory: PAIR_KINDS.flatMap((kind) =>
          REGIONS.flatMap((region) => {
            const row = comparison.advisory_near_similarity.find(
              (entry) =>
                entry.left_site_id === pair.left.siteId &&
                entry.right_site_id === pair.right.siteId &&
                entry.page_kind === kind &&
                entry.region === region,
            );
            return row === undefined
              ? []
              : [
                  {
                    page_kind: kind,
                    region,
                    jaccard: row.jaccard,
                    containment: row.containment,
                  },
                ];
          }),
        ),
      })),
    };
    writeJson(
      join(pairNetRoot(ctx), "08-review", "rendered-pairs-report.json"),
      report,
    );

    if (comparison.overall_status !== "pass")
      fail(
        "PAIR_COMPARISON",
        "network comparison did not pass: " + comparison.overall_status,
      );
    const dup = report.pairs[0];
    const diff = report.pairs[1];
    if (dup.exact_dom_structural_similarity !== 1)
      fail(
        "PAIR_EXACT",
        "duplicated pair exact value " + dup.exact_dom_structural_similarity,
      );
    if (!dup.advisory.every((row) => row.jaccard === 1))
      fail(
        "PAIR_ADVISORY",
        "duplicated pair advisory below 1: " + JSON.stringify(dup.advisory),
      );
    if (diff.exact_dom_structural_similarity === 1)
      fail("PAIR_EXACT", "differentiated pair exact value stayed 1");
    if (!diff.advisory.every((row) => row.jaccard < 1))
      fail(
        "PAIR_ADVISORY",
        "differentiated pair advisory stayed 1: " +
          JSON.stringify(diff.advisory),
      );

    // A labelled sample pairs file beside the report shows the calibration
    // input shape on real tag sequences.
    const similarity = await import(
      join(
        REPO,
        ".claude",
        "skills",
        "test-audit-satellite-network",
        "scripts",
        "network-near-similarity.ts",
      )
    );
    const tokensOf = (root: string): { chrome: string[]; main: string[] } =>
      similarity.tagRegions(
        readFileSync(join(root, "07-build", "dist", "index.html"), "utf8"),
      );
    writeJson(
      join(pairNetRoot(ctx), "08-review", "labelled-pairs.sample.json"),
      {
        pairs: [
          {
            left: tokensOf(roots[0]).chrome,
            right: tokensOf(roots[1]).chrome,
            label: "similar",
          },
          {
            left: tokensOf(roots[2]).chrome,
            right: tokensOf(roots[3]).chrome,
            label: "different",
          },
        ],
      },
    );

    // Pooled-routing proof (all-kind-design-review): every site pair shares
    // home and article, so the committed lattice is six pairs x 2 kind rows +
    // 2 chrome rows; the duplicated pair's rows carry same_design and every
    // other row clears it. With no site carrying a package, verify can hold
    // the allowance on neither member: the pair routes to blocked rows in
    // 00-network/homepage-design-blocked.json and operator-produced 'design'
    // envelope entries instead of a dispatchable design-review-request.
    const sharedKinds = ["home", "article"];
    const manifestHashOf = (siteId: string): string =>
      sha256FileBytes(
        join(pairNetRoot(ctx), siteId, "08-review", "capture", "manifest.json"),
      );
    const reasons = (same: boolean): Record<string, string> =>
      same
        ? {
            composition: "Identical chrome and layout on both: same header, nav, article body and footer blocks in the same order.",
            type: "Same rendered type scale and families across the pair.",
            colour: "Same ground and accent read on both sites.",
            imagery: "Both pages carry the same flat mark; no photography on either.",
          }
        : {
            composition: "Different layout: the header, main body and footer blocks diverge between the sites.",
            type: "Different rendered type families and scale.",
            colour: "Different ground and accent read.",
            imagery: "Different mark treatment between the sites.",
          };
    const varietyPairs = siteIds.flatMap((left, i) =>
      siteIds.slice(i + 1).flatMap((right) => {
        const same = ["site-5", "site-6"].includes(left) && ["site-5", "site-6"].includes(right);
        return [
          ...sharedKinds.map((kind) => ({
            sites: [left, right] as [string, string],
            same_design: same,
            reasons: reasons(same),
            state: "default" as const,
            page_kind: kind as PageKind,
          })),
          {
            sites: [left, right] as [string, string],
            same_design: same,
            reasons: reasons(same),
            state: "desktop-chrome" as const,
          },
          {
            sites: [left, right] as [string, string],
            same_design: same,
            reasons: reasons(same),
            state: "phone-menu-open" as const,
          },
        ];
      }),
    );
    await records.writeVarietyFindings(pairNetRoot(ctx), {
      _schema_version: "1.1.0",
      review_session_id: "rendered-pairs/variety",
      sites: siteIds,
      capture_manifest_hashes: Object.fromEntries(
        siteIds.map((siteId) => [siteId, manifestHashOf(siteId)]),
      ),
      pairs: varietyPairs,
      homepage_photos: {
        sites: siteIds.map((site) => ({ site, photos: [] })),
        call: "not_converged",
        reason: "fixture: no two home pages show the same photo subject",
        groups: [],
      },
    });
    const gateHandoffPath = join(
      pairNetRoot(ctx),
      "08-review",
      "handoffs",
      "rendered-pairs-verify.json",
    );
    writeJson(gateHandoffPath, {
      $schema: "handoff-v1",
      id: "rendered-pairs-verify",
      phase: "network-review-verify",
      inputs: { network_id: PAIR_NET },
      outputs: {
        log_path:
          "seo/satellite-network/" + PAIR_NET + "/08-review/logs/rendered-pairs-verify.log.json",
      },
    });
    const envelope = await verify.verifyRenderedReview(gateHandoffPath);

    const blocked = readJson<
      Array<{ site: string; revision: number; reasons: string[]; at: string }>
    >(join(pairNetRoot(ctx), "00-network", "homepage-design-blocked.json"));
    const blockedSites = blocked.map((row) => row.site).sort();
    if (blockedSites.join(",") !== "site-5,site-6") {
      fail(
        "PAIR_BLOCKED",
        "homepage-design-blocked.json rows " + JSON.stringify(blockedSites) + " expected site-5,site-6",
      );
    }
    for (const row of blocked) {
      if (row.reasons.length === 0)
        fail("PAIR_BLOCKED", row.site + " blocked row carries no reasons");
    }
    const dispatchable = envelope.repairs.filter(
      (repair) => repair.producer !== "operator",
    );
    if (dispatchable.length > 0) {
      fail(
        "PAIR_DISPATCH",
        "verify emitted dispatchable repair units for the pooled pair: " +
          dispatchable.map((repair) => repair.unit_id).join(","),
      );
    }
    for (const siteId of siteIds) {
      if (
        existsSync(
          join(
            pairNetRoot(ctx),
            siteId,
            "05-design-system",
            "design-review-request.json",
          ),
        )
      ) {
        fail("PAIR_REQUEST", siteId + " got a design-review-request on a pooled network");
      }
    }
  });

  const kept = [
    "08-review/rendered-pairs-report.json",
    "08-review/labelled-pairs.sample.json",
    "00-network/homepage-design-blocked.json",
  ].filter((name) => existsSync(join(pairNetRoot(ctx), name)));
  if (kept.length !== 3)
    fail(
      "PAIR_ARTIFACTS",
      "expected report, labelled sample and blocked rows: " + kept.join(","),
    );
  console.log("RENDERED_PAIRS PASS artifacts=" + kept.join(","));
}

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error("RENDERED_PAIRS FAIL " + (error as Error).message);
    process.exit(1);
  }
}
