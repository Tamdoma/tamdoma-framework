import { expect, test } from "bun:test";
import { SECTION_SHAPE_BY_ROLE } from "../../../_shared/schemas/section-shape-contract";
import { buildBlockMap } from "../../scripts/generate-emdash-block-map";
import {
  blockToSectionProps,
  heroFromEntry,
  menuToNavigation,
  siteEntryToChrome,
  type EmdashMenu,
  type NavPanels,
} from "../../kit/emdash/adapters";

const MENU: EmdashMenu = {
  id: "menu-1",
  name: "primary",
  label: "Primary",
  locale: "en",
  translationGroup: null,
  items: [
    { id: "m1", label: "Home", url: "/", children: [] },
    {
      id: "m2",
      label: "Services",
      url: "/services/",
      children: [
        {
          id: "m2a",
          label: "Residential",
          url: "/services/residential/",
          children: [
            { id: "m2a1", label: "Plumbing", url: "/services/plumbing/", children: [] },
          ],
        },
      ],
    },
    { id: "m3", label: "Areas", url: "/areas/", children: [] },
    { id: "m4", label: "Contact", url: "/contact/", children: [] },
  ],
};

test("menuToNavigation rebuilds the navigation.json spec", () => {
  const panels: NavPanels = {
    m2: { type: "dropdown" },
    m3: { type: "mega-menu" },
    m4: { type: "cta" },
  };
  expect(menuToNavigation(MENU, panels)).toEqual({
    desktop: {
      items: [
        { type: "link", label: "Home", href: "/" },
        {
          type: "dropdown",
          label: "Services",
          href: "/services/",
          groups: [
            {
              header: "Residential",
              headerClickable: true,
              headerHref: "/services/residential/",
              items: [{ label: "Plumbing", href: "/services/plumbing/" }],
            },
          ],
        },
        {
          type: "mega-menu",
          label: "Areas",
          href: "/areas/",
          categories: [],
        },
        { type: "cta", label: "Contact", href: "/contact/" },
      ],
    },
  });
});

test("menuToNavigation reads rendering intent from item cssClasses", () => {
  const menu: EmdashMenu = {
    ...MENU,
    items: [
      {
        id: "c1",
        label: "Locations",
        url: "/locations/north-town",
        children: [
          {
            id: "c1a",
            label: "Towns",
            url: "#",
            children: [
              { id: "c1a1", label: "North Town", url: "/locations/north-town", children: [] },
              { id: "c1a2", label: "South Ville", url: "/locations/south-ville", children: [] },
            ],
          },
        ],
      },
      { id: "c2", label: "Contact", url: "/about", cssClasses: "nav-cta", children: [] },
      {
        id: "c3",
        label: "Solutions",
        url: "#",
        cssClasses: "nav-mega-menu",
        children: [
          {
            id: "c3a",
            label: "By Industry",
            url: "#",
            cssClasses: "nav-mega-featured",
            children: [{ id: "c3a1", label: "Retail", url: "/solutions/retail", children: [] }],
          },
        ],
      },
    ],
  };
  expect(menuToNavigation(menu, {})).toEqual({
    desktop: {
      items: [
        {
          type: "dropdown",
          label: "Locations",
          href: "/locations/north-town",
          groups: [
            {
              header: "Towns",
              headerClickable: false,
              items: [
                { label: "North Town", href: "/locations/north-town" },
                { label: "South Ville", href: "/locations/south-ville" },
              ],
            },
          ],
        },
        { type: "cta", label: "Contact", href: "/about" },
        {
          type: "mega-menu",
          label: "Solutions",
          categories: [
            {
              label: "By Industry",
              featured: true,
              items: [{ label: "Retail", href: "/solutions/retail" }],
            },
          ],
        },
      ],
    },
  });
});

test("a NavPanels entry overrides cssClasses intent", () => {
  const menu: EmdashMenu = {
    ...MENU,
    items: [{ id: "x", label: "Areas", url: "/areas/", cssClasses: "nav-mega-menu", children: [] }],
  };
  expect(menuToNavigation(menu, { x: { type: "cta" } }).desktop.items[0]).toEqual({
    type: "cta",
    label: "Areas",
    href: "/areas/",
  });
});

test("an item with children but no panel record becomes a dropdown of one group", () => {
  const menu: EmdashMenu = { ...MENU, items: [MENU.items[1]!] };
  const nav = menuToNavigation(menu, {});
  expect(nav.desktop.items[0]).toEqual({
    type: "dropdown",
    label: "Services",
    href: "/services/",
    groups: [
      {
        header: "Residential",
        headerClickable: true,
        headerHref: "/services/residential/",
        items: [{ label: "Plumbing", href: "/services/plumbing/" }],
      },
    ],
  });
});

test("siteEntryToChrome returns exactly the four chrome keys", () => {
  const entry = {
    id: "site",
    data: {
      id: "site",
      status: "published",
      header: { logo: { src: "/images/brand/logo.svg", alt: "Fixture" }, items: [], cta: { text: "Call", href: "/contact" } },
      footer: { columns: [] },
      logo: { src: "/images/brand/logo.svg", alt: "Fixture" },
      contact: {
        phone: "555",
        email: "a@b.c",
        address: "1 St",
        hours: "9-5",
        offices: [{ id: "buffalo-ny", name: "Buffalo NY", address: "1 St", phone: "555", phoneHref: "tel:+1555", office_type: "plb" }],
      },
    },
  };
  expect(siteEntryToChrome(entry)).toEqual({
    header: { logo: { src: "/images/brand/logo.svg", alt: "Fixture" }, items: [], cta: { text: "Call", href: "/contact" } },
    footer: { columns: [] },
    logo: { src: "/images/brand/logo.svg", alt: "Fixture" },
    contact: {
      phone: "555",
      email: "a@b.c",
      address: "1 St",
      hours: "9-5",
      offices: [{ id: "buffalo-ny", name: "Buffalo NY", address: "1 St", phone: "555", phoneHref: "tel:+1555", office_type: "plb" }],
    },
  });
});

test("blockToSectionProps folds <field>_alt into the image alt and emits camelCase props", () => {
  const block = {
    _type: "pages_client_gallery",
    heading: "Work",
    media_path: { provider: "cloudflare-images", id: "med_1", width: 800, height: 600 },
    media_path_alt: "Kitchen remodel",
    disclaimer: "Samples only",
  };
  expect(blockToSectionProps(block)).toEqual({
    heading: "Work",
    mediaPath: {
      provider: "cloudflare-images",
      id: "med_1",
      width: 800,
      height: 600,
      alt: "Kitchen remodel",
    },
    disclaimer: "Samples only",
  });
});

test("blockToSectionProps translates a bare string image value under its camelCase key", () => {
  const block = { _type: "cta", headline: "Hi", media_path: "/x.png", media_path_alt: "X" };
  expect(blockToSectionProps(block)).toEqual({
    headline: "Hi",
    mediaPath: { alt: "X", src: "/x.png" },
  });
});

test("heroFromEntry reads the fixed hero fields under their snake_case field slugs", () => {
  const entry = {
    id: "home",
    data: {
      id: "ulid-home",
      status: "published",
      eyebrow: "Welcome",
      heading: "Fixture Site",
      subheadline: "Sub",
      body: "Body copy",
      cta_text: "Call us",
      cta_href: "/contact",
      media_path: { id: "med_9" },
      media_path_alt: "Storefront",
      blocks: [{ _type: "x" }],
    },
  };
  expect(heroFromEntry(entry)).toEqual({
    eyebrow: "Welcome",
    heading: "Fixture Site",
    subheadline: "Sub",
    body: "Body copy",
    ctaText: "Call us",
    ctaHref: "/contact",
    mediaPath: { id: "med_9", alt: "Storefront" },
  });
});

test("heroFromEntry accepts camelCase hero fields and folds the matching _alt sibling", () => {
  const entry = {
    id: "home",
    data: {
      ctaText: "Call us",
      ctaHref: "/contact",
      heroImage: { id: "med_9" },
      heroImage_alt: "Storefront",
    },
  };
  expect(heroFromEntry(entry)).toEqual({
    ctaText: "Call us",
    ctaHref: "/contact",
    heroImage: { id: "med_9", alt: "Storefront" },
  });
});

test("blockToSectionProps wraps a stored media record's file route in the /_image delivery URL", () => {
  const props = blockToSectionProps({
    _type: "x",
    media_path: {
      provider: "local",
      id: "med_1",
      meta: { storageKey: "key-123.png" },
      width: 800,
      height: 600,
    },
    media_path_alt: "Alt",
  });
  expect(props.mediaPath).toEqual({
    provider: "local",
    id: "med_1",
    meta: { storageKey: "key-123.png" },
    width: 800,
    height: 600,
    alt: "Alt",
    src: "/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2Fkey-123.png&w=1920&f=webp&q=80",
  });
});


test("blockToSectionProps leaves /_image, external and explicit-src values unchanged", () => {
  const wrapped = "/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2Fkey.png&w=1920&f=webp";
  const props = blockToSectionProps({
    _type: "x",
    a: wrapped,
    a_alt: "A",
    b: "https://cdn.example.com/x.png",
    b_alt: "B",
    c: { id: "med_9", src: "/custom.png", meta: { storageKey: "k.png" } },
    c_alt: "C",
  });
  expect(props).toEqual({
    a: { src: wrapped, alt: "A" },
    b: { src: "https://cdn.example.com/x.png", alt: "B" },
    c: { id: "med_9", src: "/custom.png", meta: { storageKey: "k.png" }, alt: "C" },
  });
});

test("blockToSectionProps folds _alt inside repeater rows and camelizes row keys", () => {
  const block = {
    _type: "client_gallery",
    images: [
      {
        slot: "logo",
        media_path: { provider: "cloudflare-images", id: "med_1", width: 800, height: 600 },
        media_path_alt: "Kitchen remodel",
      },
      { slot: "card", media_path: "/b.png", media_path_alt: "B" },
    ],
  };
  expect(blockToSectionProps(block)).toEqual({
    images: [
      {
        slot: "logo",
        mediaPath: {
          provider: "cloudflare-images",
          id: "med_1",
          width: 800,
          height: 600,
          alt: "Kitchen remodel",
        },
      },
      { slot: "card", mediaPath: { src: "/b.png", alt: "B" } },
    ],
  });
});



// section-lists criteria 1 and 2 (adapter half): the related-links items
// repeater carries a boolean isFeatured leaf, and a stored is_featured
// false and true both fold back to isFeatured props.
test("related-links round trip: boolean isFeatured leaf survives storage and folds to props", () => {
  const map = buildBlockMap();
  const row = map.find((entry) => entry.role === "related-links");
  const items = row?.fields.find((field) => field.name === "items");
  expect(items?.type).toBe("repeater");
  expect(items?.required).toBe(true);
  expect(items?.items?.map((item) => item.name)).toEqual([
    "title",
    "content",
    "href",
    "label",
    "id",
    "slug",
    "isFeatured",
  ]);
  expect(items?.items?.find((item) => item.name === "isFeatured")).toEqual({
    name: "isFeatured",
    type: "boolean",
    required: false,
  });
  expect(items?.items?.find((item) => item.name === "href")?.required).toBe(true);
  const stored = {
    _type: "related-links",
    _key: "related-page-routes",
    heading: "Related heading",
    items: [
      { title: "Alpha title", href: "/alpha", is_featured: true },
      { title: "Beta title", href: "/beta", is_featured: false },
    ],
  };
  expect(blockToSectionProps(stored)).toEqual({
    heading: "Related heading",
    items: [
      { title: "Alpha title", href: "/alpha", isFeatured: true },
      { title: "Beta title", href: "/beta", isFeatured: false },
    ],
  });
});

test("round trip: contract -> generated map -> seed-shaped stored values -> section props", () => {
  // The generated map is the schema source the conversion turns into seed
  // blockTypes; these stored values take exactly its field/sub-field slugs.
  const map = buildBlockMap();
  const mapRow = (role: string) => {
    const row = map.find((entry) => entry.role === role);
    if (!row) throw new Error(`no map row for ${role}`);
    return row;
  };

  const faq = mapRow("faq");
  expect(faq.fields.map((field) => field.name)).toEqual(["heading", "items", "outro"]);
  const faqItems = faq.fields.find((field) => field.name === "items");
  expect(faqItems?.type).toBe("repeater");
  expect(faqItems?.items?.map((item) => item.name)).toEqual(["question", "answer"]);

  const storedFaq = {
    _type: "faq",
    _key: "faq-1",
    heading: "Fixture FAQ",
    items: [
      { question: "First fixture question?", answer: "First fixture answer." },
      { question: "Second fixture question?", answer: "Second fixture answer." },
    ],
    outro: "Fixture FAQ outro.",
  };
  const faqProps = blockToSectionProps(storedFaq);
  expect(faqProps).toEqual({
    heading: "Fixture FAQ",
    items: [
      { question: "First fixture question?", answer: "First fixture answer." },
      { question: "Second fixture question?", answer: "Second fixture answer." },
    ],
    outro: "Fixture FAQ outro.",
  });
  for (const key of Object.keys(faqProps)) {
    expect(
      Object.keys(SECTION_SHAPE_BY_ROLE.faq.component_props),
      `faq prop ${key}`,
    ).toContain(key);
  }

  const gallery = mapRow("client-gallery");
  const photos = gallery.fields.find((field) => field.name === "photos");
  expect(photos?.type).toBe("repeater");
  expect(photos?.items?.map((item) => item.name)).toEqual([
    "heading",
    "caption",
    "src",
    "alt",
    "width",
    "height",
    "candidates",
  ]);

  const storedGallery = {
    _type: "client_gallery",
    _key: "cg-1",
    headline: "Fixture gallery",
    subhead: "Fixture gallery subhead.",
    photos: [
      {
        heading: "Fixture client logo",
        caption: "Fixture client logo caption.",
        src: "/images/client-logo.png",
        alt: "Fixture client logo",
        width: "800",
        height: "600",
        candidates: "/images/client-logo.png 1x",
      },
      {
        heading: "Fixture client card",
        caption: "Fixture client card caption.",
        src: "/images/client-card.png",
        alt: "Fixture client card",
        width: "800",
        height: "600",
        candidates: "/images/client-card.png 1x",
      },
    ],
  };
  const galleryProps = blockToSectionProps(storedGallery);
  expect(galleryProps).toEqual({
    headline: "Fixture gallery",
    subhead: "Fixture gallery subhead.",
    photos: [
      {
        heading: "Fixture client logo",
        caption: "Fixture client logo caption.",
        src: "/images/client-logo.png",
        alt: "Fixture client logo",
        width: "800",
        height: "600",
        candidates: "/images/client-logo.png 1x",
      },
      {
        heading: "Fixture client card",
        caption: "Fixture client card caption.",
        src: "/images/client-card.png",
        alt: "Fixture client card",
        width: "800",
        height: "600",
        candidates: "/images/client-card.png 1x",
      },
    ],
  });
  for (const key of Object.keys(galleryProps)) {
    expect(
      Object.keys(SECTION_SHAPE_BY_ROLE["client-gallery"].component_props),
      `gallery prop ${key}`,
    ).toContain(key);
  }

  // body-prose prose units round-trip under the items repeater.
  const proseProps = blockToSectionProps({
    _type: "body_prose",
    heading: "Prose",
    content: "Body.",
    intro: "Intro.",
    items: [
      { heading: "H3", content: "First." },
      { content: "Second." },
    ],
  });
  expect(proseProps).toEqual({
    heading: "Prose",
    content: "Body.",
    intro: "Intro.",
    items: [
      { heading: "H3", content: "First." },
      { content: "Second." },
    ],
  });
  for (const key of Object.keys(proseProps)) {
    expect(
      Object.keys(SECTION_SHAPE_BY_ROLE["body-prose"].component_props),
      `prose prop ${key}`,
    ).toContain(key);
  }
});

test("child_listing unpacks flat items and packed groups, keeping adjacent equal headings as two groups", () => {
  const props = blockToSectionProps({
    _type: "child_listing",
    _key: "child_listing-services-1",
    heading: "Services",
    intro: "Intro.",
    items: [
      { title: "Featured", content: "Featured copy.", href: "/featured" },
      { title: "Pill", href: "/pill" },
    ],
    groups: [
      { heading: "More services", title: "Ants", content: "Ants copy.", href: "/ants" },
      { title: "Bees", href: "/bees" },
      { heading: "More services", title: "Cats", href: "/cats" },
      { title: "Dogs", content: "Dogs copy.", href: "/dogs" },
    ],
    outro: "Outro.",
  });
  expect(props).toEqual({
    heading: "Services",
    intro: "Intro.",
    items: [
      { title: "Featured", content: "Featured copy.", href: "/featured" },
      { title: "Pill", href: "/pill" },
    ],
    groups: [
      {
        heading: "More services",
        items: [
          { title: "Ants", content: "Ants copy.", href: "/ants" },
          { title: "Bees", href: "/bees" },
        ],
      },
      {
        heading: "More services",
        items: [
          { title: "Cats", href: "/cats" },
          { title: "Dogs", content: "Dogs copy.", href: "/dogs" },
        ],
      },
    ],
    outro: "Outro.",
  });
});

test("offer-prefixed child_listing unpacks only for its own collection slug", () => {
  const block = {
    _type: "spring_sale_child_listing",
    _key: "spring_sale_child_listing-spring-sale-1",
    heading: "Services",
    groups: [
      { heading: "Group", title: "Ants", href: "/ants" },
      { title: "Bees", href: "/bees" },
    ],
  };
  expect(blockToSectionProps(block, "spring_sale")["groups"]).toEqual([
    {
      heading: "Group",
      items: [
        { title: "Ants", href: "/ants" },
        { title: "Bees", href: "/bees" },
      ],
    },
  ]);
  expect(blockToSectionProps(block, "other_sale")["groups"]).toEqual(block.groups);
  expect(blockToSectionProps(block)["groups"]).toEqual(block.groups);
});

test("a non-child-listing block keeps its groups repeater rows unchanged", () => {
  const rows = [
    { heading: "Group", title: "Ants", href: "/ants" },
    { title: "Bees", href: "/bees" },
  ];
  expect(
    blockToSectionProps({ _type: "regional_child_listing", heading: "Areas", groups: rows }, "spring_sale")["groups"],
  ).toEqual(rows);
  expect(
    blockToSectionProps({ _type: "regional_child_listing", heading: "Areas", groups: rows })["groups"],
  ).toEqual(rows);
});

test("a child_listing whose first groups row has no heading fails naming the block as invalid", () => {
  expect(() =>
    blockToSectionProps({
      _type: "child_listing",
      heading: "Services",
      groups: [{ title: "Ants", href: "/ants" }],
    }),
  ).toThrow(/invalid.*child_listing|child_listing.*invalid/i);
  expect(() =>
    blockToSectionProps({
      _type: "spring_sale_child_listing",
      heading: "Services",
      groups: [{ heading: "", title: "Ants", href: "/ants" }],
    }, "spring_sale"),
  ).toThrow(/invalid.*child_listing|child_listing.*invalid/i);
});
