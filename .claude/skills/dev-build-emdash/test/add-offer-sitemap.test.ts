import { expect, test } from "bun:test";
import { runAddOfferRoutes, runAddOfferSchema, publishEntry, type AddOfferSchemaInput, type AddOfferReceipt } from "../scripts/add-offer";
import { createEmDashApi } from "../scripts/lib/emdash-api";
import { SECOND_OFFER, type OfferHub } from "./helpers/offer-hub";
import { git, startPublishHub, type PublishHub } from "./helpers/offer-hub-publish";

test("a later published offer is committed to the served-route record and listed in the sitemap", async () => {
  const fixture: PublishHub = await startPublishHub();
  try {
    const hub: OfferHub = fixture.hub;
    process.env["EMDASH_TOKEN"] = hub.token;
    const input: AddOfferSchemaInput = {
      compositionMaps: hub.compositionMaps,
      project: hub.projectDir,
      workspace: hub.workspace,
      offerSlug: SECOND_OFFER,
      siteUrl: hub.origin,
      evidenceDir: hub.evidenceDir,
      deployEvidenceDir: hub.deployEvidenceDir,
    };
    await runAddOfferSchema(input);
    const receipt: AddOfferReceipt = await runAddOfferRoutes(input);
    const token: string = await hub.restart();
    await publishEntry(createEmDashApi({ siteUrl: hub.origin, token }), receipt, hub.evidenceDir);

    const offer: Response = await fetch(hub.origin + "/" + SECOND_OFFER);
    expect(offer.status).toBe(200);
    // Convergence wait: the publish invalidation propagates through the
    // worker's cache layers after publishEntry resolves, so an immediate
    // fetch can legitimately read the pre-publish sitemap. The assertion
    // stays the same; only the read becomes convergence-based. A wrong
    // publish still fails the deadline.
    let xml = "";
    const deadline: number = Date.now() + 30000;
    while (Date.now() < deadline) {
      const sitemap: Response = await fetch(hub.origin + "/sitemap.xml");
      expect(sitemap.status).toBe(200);
      xml = await sitemap.text();
      if (xml.includes("/" + SECOND_OFFER + "</loc>")) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    expect(xml).toContain("/" + SECOND_OFFER + "</loc>");
    expect(xml).toContain("/spring-sale</loc>");
    const committed: string = git(hub.projectDir, "show", "HEAD:src/emdash/route-collections.json");
    expect(committed).toContain('"autumn_promo"');
    expect(committed).toContain('"spring_sale"');
  } finally {
    delete process.env["EMDASH_TOKEN"];
    await fixture.stop();
  }
}, 900000);
