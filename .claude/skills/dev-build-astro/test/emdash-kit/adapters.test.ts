import { expect, test } from "bun:test";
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
      footer: { columns: [], contact: { phone: "555" } },
      logo: { src: "/images/brand/logo.svg", alt: "Fixture" },
      contact: { phone: "555", email: "a@b.c", address: "1 St", hours: "9-5" },
    },
  };
  expect(siteEntryToChrome(entry)).toEqual({
    header: { logo: { src: "/images/brand/logo.svg", alt: "Fixture" }, items: [], cta: { text: "Call", href: "/contact" } },
    footer: { columns: [], contact: { phone: "555" } },
    logo: { src: "/images/brand/logo.svg", alt: "Fixture" },
    contact: { phone: "555", email: "a@b.c", address: "1 St", hours: "9-5" },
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
