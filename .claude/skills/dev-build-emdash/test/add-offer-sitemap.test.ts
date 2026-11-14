import { expect, test } from "bun:test";
import { runAddOfferRoutes, runAddOfferSchema, publishEntry, type AddOfferSchemaInput, type AddOfferReceipt } from "../scripts/add-offer";
import { createEmDashApi } from "../scripts/lib/emdash-api";
import { SECOND_OFFER, type OfferHub } from "./helpers/offer-hub";
import { git, startPublishHub, waitForRestart, type PublishHub } from "./helpers/offer-hub-publish";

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
    const token: string = await waitForRestart(hub.origin);
    process.env["EMDASH_TOKEN"] = token;
    await publishEntry(createEmDashApi({ siteUrl: hub.origin, token }), receipt, hub.evidenceDir);

    const offer: Response = await fetch(hub.origin + "/" + SECOND_OFFER);
    expect(offer.status).toBe(200);
    const sitemap: Response = await fetch(hub.origin + "/sitemap.xml");
    expect(sitemap.status).toBe(200);
    const xml: string = await sitemap.text();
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
