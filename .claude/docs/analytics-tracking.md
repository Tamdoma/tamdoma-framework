# Analytics & Tracking Automation Guide

This document explains how Tamdoma automates the entire analytics setup process - from creating Google Tag Manager containers to configuring Google Analytics 4 properties and tracking events.

---

## Executive Summary

**Tamdoma can fully automate your analytics infrastructure:**

| What | Manual Process | With Tamdoma |
|------|----------------|--------------|
| Create GTM container | Login, click, configure | **Automatic via API** |
| Create GA4 property | Login, click, configure | **Automatic via API** |
| Set up triggers | Manually create each one | **Automatic from goals** |
| Set up tags | Manually create each one | **Automatic from goals** |
| Mark conversions | Go to GA4, find events, toggle | **Automatic via API** |
| Publish container | Click publish, name version | **Automatic via API** |
| Add Microsoft Clarity | Create project, copy code, paste | **Automated tag + guided setup** |

The key innovation: **Goal-based tracking**. You tell Tamdoma what you want to track (forms, purchases, phone calls), and it automatically creates all the necessary GTM triggers, GA4 events, and marks conversions.

---

## What Is This? (For Non-Technical Users)

### The Problem: Analytics Setup Is Complicated

Setting up proper analytics tracking traditionally requires:

```
┌─────────────────────────────────────────────────────────────────┐
│                    THE OLD WAY (Manual)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. Create Google Tag Manager account                           │
│     └─ Go to tagmanager.google.com                              │
│     └─ Create account                                           │
│     └─ Create container                                         │
│     └─ Copy container code                                      │
│                                                                 │
│  2. Create Google Analytics 4 property                          │
│     └─ Go to analytics.google.com                               │
│     └─ Create property                                          │
│     └─ Create data stream                                       │
│     └─ Get measurement ID                                       │
│                                                                 │
│  3. Configure GTM for GA4                                       │
│     └─ Create GA4 Configuration tag                             │
│     └─ Create All Pages trigger                                 │
│     └─ Link measurement ID                                      │
│                                                                 │
│  4. Set up custom events (FOR EACH EVENT!)                      │
│     └─ Create trigger (form submit, button click, etc.)         │
│     └─ Create GA4 event tag                                     │
│     └─ Link trigger to tag                                      │
│     └─ Test in preview mode                                     │
│                                                                 │
│  5. Mark conversions in GA4                                     │
│     └─ Go to GA4 Admin                                          │
│     └─ Find each event                                          │
│     └─ Toggle "Mark as conversion"                              │
│                                                                 │
│  6. Publish GTM container                                       │
│     └─ Create version                                           │
│     └─ Name and describe                                        │
│     └─ Publish                                                  │
│                                                                 │
│  TIME: 2-4 hours for basic setup                                │
│  EXPERTISE: Requires GTM/GA4 knowledge                          │
│  ERROR-PRONE: Easy to misconfigure triggers                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### The Solution: Tell Tamdoma What You Want to Track

```
┌─────────────────────────────────────────────────────────────────┐
│                    THE NEW WAY (Tamdoma)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  YOU SAY:                                                       │
│  "Set up analytics for my plumbing business.                    │
│   Track contact form submissions and phone calls."              │
│                                                                 │
│                         │                                       │
│                         ▼                                       │
│                                                                 │
│  TAMDOMA DOES:                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  1. Creates GTM container (GTM-REAL1234)                  │   │
│  │  2. Creates GA4 property + data stream (G-REAL123456)    │   │
│  │  3. Creates "Form Submit" trigger                        │   │
│  │  4. Creates "Phone Click" trigger                        │   │
│  │  5. Creates GA4 event tags for each                      │   │
│  │  6. Marks form_submission and phone_call as conversions  │   │
│  │  7. Publishes the GTM container                          │   │
│  │  8. Generates implementation guide for your developer    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  TIME: ~30 seconds                                              │
│  EXPERTISE: None required                                       │
│  ERROR-FREE: Deterministic, tested configurations               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## How It Works

### The Complete Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                 ANALYTICS AUTOMATION FLOW                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  STAGE 1: YOU DEFINE GOALS                                      │
│  ═════════════════════════                                      │
│                                                                 │
│  You say what you want to track:                                │
│  • "Track form submissions"     → goal_type: form_submission    │
│  • "Track purchases"            → goal_type: purchase           │
│  • "Track phone clicks"         → goal_type: phone_click        │
│                                                                 │
│         ┌─────────────────┐                                     │
│         │   YOUR GOALS    │                                     │
│         │  (plain words)  │                                     │
│         └────────┬────────┘                                     │
│                  │                                              │
│                  ▼                                              │
│                                                                 │
│  STAGE 2: TAMDOMA MAPS GOALS TO CONFIGURATION                   │
│  ═══════════════════════════════════════════                    │
│                                                                 │
│  Each goal type has a DETERMINISTIC mapping:                    │
│                                                                 │
│  ┌──────────────────┐     ┌──────────────────────────────────┐ │
│  │ form_submission  │ ──► │ Trigger: Form Submission          │ │
│  │                  │     │ Event: generate_lead              │ │
│  │                  │     │ Selector: form[data-track-form]   │ │
│  │                  │     │ Conversion: Yes                   │ │
│  └──────────────────┘     └──────────────────────────────────┘ │
│                                                                 │
│  ┌──────────────────┐     ┌──────────────────────────────────┐ │
│  │ purchase         │ ──► │ Trigger: Custom Event (dataLayer) │ │
│  │                  │     │ Event: purchase                   │ │
│  │                  │     │ Includes: items, value, currency  │ │
│  │                  │     │ Conversion: Yes                   │ │
│  └──────────────────┘     └──────────────────────────────────┘ │
│                                                                 │
│         ┌─────────────────┐                                     │
│         │   GTM PAYLOADS  │                                     │
│         │  (ready to use) │                                     │
│         └────────┬────────┘                                     │
│                  │                                              │
│                  ▼                                              │
│                                                                 │
│  STAGE 3: PLAN OR APPLY                                         │
│  ═══════════════════════                                        │
│                                                                 │
│           ┌──────┴──────┐                                       │
│           │             │                                       │
│           ▼             ▼                                       │
│    ┌────────────┐ ┌────────────┐                                │
│    │ mode=plan  │ │ mode=apply │                                │
│    │            │ │            │                                │
│    │ Preview    │ │ Create via │                                │
│    │ what would │ │ API and    │                                │
│    │ be created │ │ publish    │                                │
│    └────────────┘ └────────────┘                                │
│                                                                 │
│  PLAN MODE outputs:           APPLY MODE outputs:               │
│  • analytics-config.yaml      • (all plan files, plus...)       │
│  • gtm-desired-state.json     • outputs.json (real IDs)         │
│  • client-side-tracking.md    • Published GTM container         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Plan vs Apply Modes Explained

```
┌─────────────────────────────────────────────────────────────────┐
│                    PLAN vs APPLY MODES                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  PLAN MODE (Safe Preview)                                       │
│  ════════════════════════                                       │
│                                                                 │
│  Like a restaurant showing you the menu                         │
│  before you order.                                              │
│                                                                 │
│  • No API calls made                                            │
│  • No resources created                                         │
│  • Shows exactly what WOULD happen                              │
│  • Review with stakeholders                                     │
│  • Safe to run multiple times                                   │
│                                                                 │
│  Output: gtm-desired-state.json                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ {                                                        │   │
│  │   "triggers": [                                          │   │
│  │     {"name": "Contact Form - Form Submit", ...},         │   │
│  │     {"name": "Purchase - DataLayer Event", ...}          │   │
│  │   ],                                                     │   │
│  │   "tags": [                                              │   │
│  │     {"name": "GA4 - generate_lead", ...},                │   │
│  │     {"name": "GA4 - purchase", ...}                      │   │
│  │   ],                                                     │   │
│  │   "conversions": ["generate_lead", "purchase"]           │   │
│  │ }                                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  APPLY MODE (Execute)                                           │
│  ════════════════════                                           │
│                                                                 │
│  Like actually placing the order.                               │
│  The kitchen starts cooking.                                    │
│                                                                 │
│  • Makes real API calls                                         │
│  • Creates real resources                                       │
│  • Publishes live GTM container                                 │
│  • Requires API credentials                                     │
│  • Can be rolled back (previous version saved)                  │
│                                                                 │
│  Output: outputs.json                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ {                                                        │   │
│  │   "container_id": "GTM-ABC123",                          │   │
│  │   "measurement_id": "G-XYZ789",                          │   │
│  │   "published_version": "42",                             │   │
│  │   "triggers_created": [...],                             │   │
│  │   "tags_created": [...],                                 │   │
│  │   "conversions_marked": ["generate_lead", "purchase"]    │   │
│  │ }                                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## The 22 Goal Types

Tamdoma supports 22 built-in goal types, covering lead generation, engagement, and full e-commerce funnels.

### Lead Generation & Engagement (9 types)

```
┌─────────────────────────────────────────────────────────────────┐
│              LEAD GENERATION & ENGAGEMENT GOALS                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  form_submission                                                │
│  ════════════════                                               │
│  What: Contact forms, quote requests, newsletter signups        │
│  GA4 Event: generate_lead                                       │
│  GTM Trigger: Form Submission                                   │
│  Default Selector: form[data-track-form]                        │
│  Conversion: ✓ YES (automatically marked)                       │
│                                                                 │
│  phone_click                                                    │
│  ═══════════                                                    │
│  What: Click-to-call links (tel: links)                         │
│  GA4 Event: phone_call                                          │
│  GTM Trigger: Click - Just Links                                │
│  Default Selector: a[href^="tel:"]                              │
│  Conversion: ✓ YES                                              │
│                                                                 │
│  signup                                                         │
│  ══════                                                         │
│  What: Account creation, newsletter signup                      │
│  GA4 Event: sign_up                                             │
│  GTM Trigger: Custom Event (dataLayer)                          │
│  Trigger Source: dataLayer.push({event: 'sign_up'})             │
│  Conversion: ✓ YES                                              │
│                                                                 │
│  cta_click                                                      │
│  ═════════                                                      │
│  What: Call-to-action button clicks                             │
│  GA4 Event: cta_click                                           │
│  GTM Trigger: Click - All Elements                              │
│  Default Selector: [data-track-cta]                             │
│  Conversion: No                                                 │
│                                                                 │
│  email_click                                                    │
│  ═══════════                                                    │
│  What: Mailto link clicks                                       │
│  GA4 Event: email_click                                         │
│  GTM Trigger: Click - Just Links                                │
│  Default Selector: a[href^="mailto:"]                           │
│  Conversion: No                                                 │
│                                                                 │
│  scroll_depth                                                   │
│  ════════════                                                   │
│  What: How far users scroll down the page                       │
│  GA4 Event: scroll                                              │
│  GTM Trigger: Scroll Depth                                      │
│  Thresholds: 25%, 50%, 75%, 90%                                 │
│  Conversion: No                                                 │
│                                                                 │
│  video_play                                                     │
│  ══════════                                                     │
│  What: YouTube video engagement                                 │
│  GA4 Event: video_start                                         │
│  GTM Trigger: YouTube Video                                     │
│  Tracks: start, pause, progress (25/50/75%), complete           │
│  Conversion: No                                                 │
│                                                                 │
│  file_download                                                  │
│  ═════════════                                                  │
│  What: PDF downloads, resource downloads                        │
│  GA4 Event: file_download                                       │
│  GTM Trigger: Click - Just Links                                │
│  Default Selector: a[href$=".pdf"]                              │
│  Conversion: No                                                 │
│                                                                 │
│  outbound_click                                                 │
│  ══════════════                                                 │
│  What: Clicks to external websites                              │
│  GA4 Event: outbound_click                                      │
│  GTM Trigger: Click - Just Links                                │
│  Detection: Links to different domain                           │
│  Conversion: No                                                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### E-commerce (13 types)

```
┌─────────────────────────────────────────────────────────────────┐
│                    E-COMMERCE FUNNEL GOALS                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  THE E-COMMERCE FUNNEL                                          │
│                                                                 │
│  ┌─────────────────┐                                            │
│  │   view_item     │  User views a product page                 │
│  └────────┬────────┘                                            │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐                                            │
│  │  add_to_cart    │  User adds product to cart                 │
│  └────────┬────────┘                                            │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐                                            │
│  │   view_cart     │  User views their cart                     │
│  └────────┬────────┘                                            │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐                                            │
│  │ begin_checkout  │  User starts checkout  ← CONVERSION        │
│  └────────┬────────┘                                            │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐                                            │
│  │add_shipping_info│  User enters shipping                      │
│  └────────┬────────┘                                            │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐                                            │
│  │add_payment_info │  User enters payment                       │
│  └────────┬────────┘                                            │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐                                            │
│  │    purchase     │  Transaction complete  ← CONVERSION        │
│  └─────────────────┘                                            │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  OTHER E-COMMERCE EVENTS                                        │
│                                                                 │
│  • view_item_list    - User views category/search results       │
│  • select_item       - User clicks on a product in a list       │
│  • remove_from_cart  - User removes item from cart              │
│  • add_to_wishlist   - User saves item for later                │
│  • view_promotion    - User sees a promotional banner           │
│  • refund            - Order is refunded                        │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  ALL E-COMMERCE EVENTS:                                         │
│  • Use dataLayer.push() to fire                                 │
│  • Include items array with product details                     │
│  • Include value and currency for transactions                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Custom Goals (Escape Hatch)

```
┌─────────────────────────────────────────────────────────────────┐
│                    CUSTOM GOALS (ESCAPE HATCH)                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  When none of the 22 built-in goal types fit, use CUSTOM.       │
│                                                                 │
│  EXAMPLE: Track when users start a live chat                    │
│                                                                 │
│  goals:                                                         │
│    - goal_type: custom                                          │
│      name: "Live Chat Started"                                  │
│      custom:                                                    │
│        ga4_event: "chat_started"                                │
│        trigger_type: customEvent                                │
│        trigger_source: dataLayer                                │
│        dataLayer_event: "intercom_chat_opened"                  │
│        params:                                                  │
│          chat_type: "support"                                   │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  CUSTOM TRIGGER TYPES AVAILABLE:                                │
│                                                                 │
│  • pageview         - Page loads                                │
│  • click            - Any element click                         │
│  • linkClick        - Link clicks only                          │
│  • formSubmission   - Form submits                              │
│  • scrollDepth      - Scroll percentage                         │
│  • youTubeVideo     - YouTube player events                     │
│  • customEvent      - dataLayer.push events                     │
│  • timer            - Time-based triggers                       │
│  • historyChange    - SPA navigation                            │
│  • windowLoaded     - Full page load                            │
│  • domReady         - DOM ready                                 │
│                                                                 │
│  TRIGGER SOURCES:                                               │
│                                                                 │
│  • selector         - CSS selector (for clicks, forms)          │
│  • dataLayer        - dataLayer.push event name                 │
│  • url              - URL pattern matching                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## E-commerce Platform Support

Tamdoma generates platform-specific implementation guides based on your e-commerce platform.

```
┌─────────────────────────────────────────────────────────────────┐
│                E-COMMERCE PLATFORM SUPPORT                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  SHOPIFY                                                        │
│  ═══════                                                        │
│  Implementation: Shopify Pixels API                             │
│  Location: theme.liquid                                         │
│                                                                 │
│  Example code generated:                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ analytics.subscribe('product_viewed', (event) => {       │   │
│  │   dataLayer.push({                                       │   │
│  │     event: 'view_item',                                  │   │
│  │     ecommerce: {                                         │   │
│  │       items: [{                                          │   │
│  │         item_id: event.data.productVariant.id,           │   │
│  │         item_name: event.data.productVariant.product...  │   │
│  │       }]                                                 │   │
│  │     }                                                    │   │
│  │   });                                                    │   │
│  │ });                                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  WOOCOMMERCE                                                    │
│  ═══════════                                                    │
│  Implementation: GTM4WP Plugin                                  │
│  Setup: Install plugin, enable data layer                       │
│                                                                 │
│  The plugin automatically pushes events:                        │
│  • view_item on product pages                                   │
│  • add_to_cart when adding to cart                              │
│  • purchase on thank-you page                                   │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  MAGENTO                                                        │
│  ═══════                                                        │
│  Implementation: Built-in GTM Extension                         │
│  Setup: Admin > Stores > Configuration > Sales > GTM            │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  BIGCOMMERCE                                                    │
│  ═══════════                                                    │
│  Implementation: Stencil Event Handlers                         │
│  Location: Theme JavaScript files                               │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  CUSTOM                                                         │
│  ══════                                                         │
│  Implementation: Manual dataLayer.push                          │
│                                                                 │
│  Example code generated:                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ // On product page load                                  │   │
│  │ dataLayer.push({                                         │   │
│  │   event: 'view_item',                                    │   │
│  │   ecommerce: {                                           │   │
│  │     items: [{                                            │   │
│  │       item_id: product.sku,                              │   │
│  │       item_name: product.name,                           │   │
│  │       price: product.price,                              │   │
│  │       quantity: 1                                        │   │
│  │     }]                                                   │   │
│  │   }                                                      │   │
│  │ });                                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## What Gets Created

### Output Files

```
┌─────────────────────────────────────────────────────────────────┐
│                    OUTPUT FILES EXPLAINED                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/   │
│  │                                                              │
│  ├── analytics-config.yaml                                      │
│  │   └─ Machine-readable config consumed by build skills        │
│  │   └─ Contains: IDs, consent settings, goal mappings          │
│  │                                                              │
│  ├── gtm-desired-state.json                                     │
│  │   └─ Exact API payloads that will be sent to GTM             │
│  │   └─ Contains: triggers, tags, variables (as JSON)           │
│  │   └─ Review this to see exactly what will be created         │
│  │                                                              │
│  ├── client-side-tracking.md                                    │
│  │   └─ Documentation for your developers                       │
│  │   └─ Contains: dataLayer events to implement                 │
│  │   └─ Platform-specific code examples                         │
│  │                                                              │
│  ├── outputs.json (only if mode=apply)                          │
│  │   └─ Real IDs of created resources                           │
│  │   └─ Contains: container_id, triggers, tags, versions        │
│  │                                                              │
│  ├── implementation-guide.md                                    │
│  │   └─ Full implementation instructions                        │
│  │   └─ Contains: fetched documentation, code patterns          │
│  │                                                              │
│  ├── api-log.md                                                 │
│  │   └─ Record of all API calls made                            │
│  │   └─ Contains: endpoints, responses, errors                  │
│  │                                                              │
│  └── notes.md                                                   │
│      └─ Decisions and assumptions                               │
│      └─ Contains: mode reasoning, warnings, next steps          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### What's Created in GTM/GA4 (Apply Mode)

```
┌─────────────────────────────────────────────────────────────────┐
│            RESOURCES CREATED IN GTM/GA4 (APPLY MODE)            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  GOOGLE TAG MANAGER                                             │
│  ═══════════════════                                            │
│                                                                 │
│  Container (GTM-REAL1234)                                        │
│  │                                                              │
│  ├── Variables (for e-commerce)                                 │
│  │   ├── ecommerce.items                                        │
│  │   ├── ecommerce.value                                        │
│  │   ├── ecommerce.currency                                     │
│  │   └── ecommerce.transaction_id                               │
│  │                                                              │
│  ├── Triggers                                                   │
│  │   ├── All Pages (Tamdoma-created)                             │
│  │   ├── Contact Form - Form Submit                             │
│  │   ├── Phone Click - Link Click                               │
│  │   ├── Purchase - DataLayer Event                             │
│  │   └── (one per goal)                                         │
│  │                                                              │
│  ├── Tags                                                       │
│  │   ├── GA4 Configuration                                      │
│  │   ├── GA4 - generate_lead                                    │
│  │   ├── GA4 - phone_call                                       │
│  │   ├── GA4 - purchase                                         │
│  │   └── (one per goal)                                         │
│  │                                                              │
│  └── Version (published)                                        │
│      └── "Goal-based Setup - 2026-01-30"                        │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  GOOGLE ANALYTICS 4                                             │
│  ═══════════════════                                            │
│                                                                 │
│  Property                                                       │
│  │                                                              │
│  ├── Data Stream (G-REAL123456)                                 │
│  │   └── Web stream for your domain                             │
│  │                                                              │
│  └── Conversion Events                                          │
│      ├── generate_lead ✓                                        │
│      ├── phone_call ✓                                           │
│      ├── sign_up ✓                                              │
│      ├── begin_checkout ✓                                       │
│      └── purchase ✓                                             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Privacy & Consent

Tamdoma configures GDPR-safe defaults automatically.

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRIVACY & CONSENT                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  DEFAULT BEHAVIOR (GDPR-SAFE)                                   │
│  ════════════════════════════                                   │
│                                                                 │
│  Consent Mode v2 is configured with:                            │
│                                                                 │
│  • analytics_storage: denied                                    │
│  • ad_storage: denied                                           │
│  • ad_user_data: denied                                         │
│  • ad_personalization: denied                                   │
│                                                                 │
│  This means:                                                    │
│  • No analytics/ad cookies are set until consent                │
│  • Cookieless pings may still be sent (Consent Mode behavior)   │
│  • If you need zero requests, delay loading tags until consent  │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  CONSENT MODES                                                  │
│  ═════════════                                                  │
│                                                                 │
│  none:                                                          │
│  • No consent UI implemented                                    │
│  • Tracking follows privacy.consent.default                     │
│  • Set default: granted to track immediately                    │
│  • Use for: Internal tools, non-regulated markets               │
│                                                                 │
│  external_cmp:                                                  │
│  • You use OneTrust, Cookiebot, etc.                            │
│  • Tamdoma sets up GTM to listen for consent signals            │
│  • CMP controls when tracking activates                         │
│                                                                 │
│  simple_banner:                                                 │
│  • Basic cookie consent banner                                  │
│  • Built into the tracking code                                 │
│  • Good for simple compliance needs                             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Microsoft Clarity (Optional)

Tamdoma can optionally add Microsoft Clarity for heatmaps and session recording.

```
┌─────────────────────────────────────────────────────────────────┐
│                    MICROSOFT CLARITY                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  WHAT IS CLARITY?                                               │
│  ════════════════                                               │
│                                                                 │
│  Free tool from Microsoft that shows:                           │
│  • Heatmaps - where users click, scroll, move                   │
│  • Session recordings - watch real user sessions                │
│  • Rage clicks - spots where users click repeatedly             │
│  • Dead clicks - clicks that do nothing                         │
│  • Quick backs - users who leave immediately                    │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  HOW IT'S ENABLED                                               │
│  ═════════════════                                              │
│                                                                 │
│  Tamdoma will ASK if you want Clarity:                          │
│                                                                 │
│  "Do you want Microsoft Clarity for heatmap and                 │
│   session recording?"                                           │
│                                                                 │
│  Options:                                                       │
│  • Yes (Recommended) - Enables Clarity via GTM                  │
│  • No - Skip Clarity, only GA4 tracking                         │
│                                                                 │
│  To skip the question, set in handoff:                          │
│  providers.clarity: true                                        │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  REQUIREMENTS                                                   │
│  ════════════                                                   │
│                                                                 │
│  • GTM container (not supported with ga4-direct)                │
│  • Clarity project ID from https://clarity.microsoft.com        │
│  • GA4 measurement ID for a declined GTM import                 │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  WHAT GETS CREATED                                              │
│  ══════════════════                                             │
│                                                                 │
│  In gtm-desired-state.json:                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ {                                                        │   │
│  │   "name": "Clarity - Session Recording",                 │   │
│  │   "type": "html",                                        │   │
│  │   "firingTriggerId": ["__TRIGGER_REF__all_pages__"],     │   │
│  │   ...                                                    │   │
│  │ }                                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  In GTM (when applied):                                         │
│  • Custom HTML tag with Clarity script                          │
│  • Fires on All Pages                                           │
│  • Uses {{Clarity Project ID}} variable                         │
│                                                                 │
│  In gtm-container-import.json (declined GTM only):              │
│  • Populated Clarity Project ID Constant                        │
│  • Supported-version typed consent representation               │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  PRIVACY & CONSENT (CRITICAL)                                   │
│  ═════════════════════════════                                  │
│                                                                 │
│  **Clarity does NOT automatically respect Consent Mode.**       │
│  The GTM tag must be explicitly configured to require consent:  │
│                                                                 │
│  • Set tag Consent Settings: require analytics_storage          │
│  • If consent is denied, tag will NOT fire (privacy-safe)       │
│  • The generated gtm-desired-state.json includes this setting   │
│  • Verify: With consent denied, Clarity makes NO requests       │
│                                                                 │
│  ─────────────────────────────────────────────────────────────  │
│                                                                 │
│  TWO SETUP PATHS                                                │
│  ═══════════════                                                │
│                                                                 │
│  Declined GTM import:                                           │
│  1. Obtain both public IDs before generation                    │
│  2. Set ga4.measurement_id in the integrations YAML             │
│  3. Set analytics_requirements.clarity.project_id               │
│  4. Import the generated, populated container file              │
│                                                                 │
│  Credentialed API / manual setup:                               │
│  1. Deploy through the API path                                 │
│  2. After deployment, create Constant "Clarity Project ID"      │
│  3. Set the Constant to the Clarity project ID                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

The declined import route HALTs before writing when either required public ID
is empty. The credentialed API route retains the existing post-deployment
manual Constant step; neither route emits an empty Constant.

---

## One-Time Setup Required

Before using analytics automation, you need to configure API credentials.

```
┌─────────────────────────────────────────────────────────────────┐
│                    ONE-TIME SETUP                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  This is done ONCE per organization, not per project.           │
│                                                                 │
│  STEP 1: Google Cloud Project                                   │
│  ═════════════════════════════                                  │
│  1. Go to console.cloud.google.com                              │
│  2. Create a new project (or use existing)                      │
│  3. Note the project ID                                         │
│                                                                 │
│  STEP 2: Enable APIs                                            │
│  ═══════════════════                                            │
│  1. Go to APIs & Services > Library                             │
│  2. Search and enable:                                          │
│     • Tag Manager API                                           │
│     • Google Analytics Admin API                                │
│                                                                 │
│  STEP 3: Create OAuth Credentials                               │
│  ═════════════════════════════════                              │
│  1. Go to APIs & Services > Credentials                         │
│  2. Create OAuth 2.0 Client ID                                  │
│  3. Application type: Desktop app                               │
│  4. Download the JSON file                                      │
│                                                                 │
│  STEP 4: Get Refresh Token                                      │
│  ════════════════════════════                                   │
│  1. Use the OAuth flow to authorize                             │
│  2. Grant access to Tag Manager and Analytics                   │
│  3. Capture the refresh token                                   │
│                                                                 │
│  STEP 5: Configure Environment Variables                        │
│  ═══════════════════════════════════════                        │
│  Add to your .env file:                                         │
│                                                                 │
│  GOOGLE_OAUTH_CLIENT_ID=your-client-id                          │
│  GOOGLE_OAUTH_CLIENT_SECRET=your-client-secret                  │
│  GOOGLE_OAUTH_REFRESH_TOKEN=your-refresh-token                  │
│                                                                 │
│  STEP 6: Configure Account IDs                                  │
│  ═════════════════════════════                                  │
│  Create /.spec/shared/business/integrations/google-analytics.yaml:         │
│                                                                 │
│  gtm:                                                           │
│    parent_account_id: "123456789"     # greenfield create       │
│    container_public_id: "GTM-XXXXXX"  # or an existing container│
│  ga4:                                                           │
│    parent_account_id: "987654321"     # greenfield create       │
│    measurement_id: "G-XXXXXXXXXX"     # or an existing stream   │
│  analytics_apply:                                               │
│    decision: declined                 # ship un-configured      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Example Usage

### Simple Lead Generation Site

```
┌─────────────────────────────────────────────────────────────────┐
│                EXAMPLE: LEAD GENERATION SITE                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  YOU SAY:                                                       │
│  "Set up analytics for my plumbing business website.            │
│   Track contact form submissions, phone calls, and              │
│   quote request forms."                                         │
│                                                                 │
│  GOALS IDENTIFIED:                                              │
│  • form_submission (contact form)                               │
│  • phone_click                                                  │
│  • form_submission (quote form)                                 │
│                                                                 │
│  TAMDOMA CREATES:                                               │
│                                                                 │
│  GTM Triggers:                                                  │
│  ├── Contact Form - Form Submit (selector: #contact-form)       │
│  ├── Quote Form - Form Submit (selector: #quote-form)           │
│  └── Phone Click - Link Click (selector: a[href^="tel:"])       │
│                                                                 │
│  GTM Tags:                                                      │
│  ├── GA4 Configuration                                          │
│  ├── GA4 - generate_lead (contact form)                         │
│  ├── GA4 - generate_lead (quote form)                           │
│  └── GA4 - phone_call                                           │
│                                                                 │
│  GA4 Conversions:                                               │
│  ├── generate_lead ✓                                            │
│  └── phone_call ✓                                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### E-commerce Store

```
┌─────────────────────────────────────────────────────────────────┐
│                  EXAMPLE: E-COMMERCE STORE                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  YOU SAY:                                                       │
│  "Set up full e-commerce tracking for my Shopify store.         │
│   Track the complete purchase funnel."                          │
│                                                                 │
│  GOALS IDENTIFIED:                                              │
│  • view_item                                                    │
│  • add_to_cart                                                  │
│  • view_cart                                                    │
│  • begin_checkout                                               │
│  • add_shipping_info                                            │
│  • add_payment_info                                             │
│  • purchase                                                     │
│                                                                 │
│  TAMDOMA CREATES:                                               │
│                                                                 │
│  GTM Variables:                                                 │
│  ├── ecommerce.items                                            │
│  ├── ecommerce.value                                            │
│  ├── ecommerce.currency                                         │
│  └── ecommerce.transaction_id                                   │
│                                                                 │
│  GTM Triggers (all Custom Event - dataLayer):                   │
│  ├── view_item - DataLayer Event                                │
│  ├── add_to_cart - DataLayer Event                              │
│  ├── view_cart - DataLayer Event                                │
│  ├── begin_checkout - DataLayer Event                           │
│  ├── add_shipping_info - DataLayer Event                        │
│  ├── add_payment_info - DataLayer Event                         │
│  └── purchase - DataLayer Event                                 │
│                                                                 │
│  GTM Tags (all with e-commerce parameters):                     │
│  ├── GA4 - view_item                                            │
│  ├── GA4 - add_to_cart                                          │
│  ├── GA4 - view_cart                                            │
│  ├── GA4 - begin_checkout                                       │
│  ├── GA4 - add_shipping_info                                    │
│  ├── GA4 - add_payment_info                                     │
│  └── GA4 - purchase                                             │
│                                                                 │
│  GA4 Conversions:                                               │
│  ├── begin_checkout ✓                                           │
│  └── purchase ✓                                                 │
│                                                                 │
│  ALSO GENERATED:                                                │
│  client-side-tracking.md with Shopify Pixels API code           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Reference

### When to Use Which Goal Type

| You Want To Track... | Use Goal Type |
|---------------------|---------------|
| Contact form submissions | `form_submission` |
| Quote/inquiry forms | `form_submission` |
| Newsletter signups | `signup` |
| Phone number clicks | `phone_click` |
| Email link clicks | `email_click` |
| Button/CTA clicks | `cta_click` |
| PDF/file downloads | `file_download` |
| Page scroll depth | `scroll_depth` |
| YouTube video plays | `video_play` |
| External link clicks | `outbound_click` |
| Product page views | `view_item` |
| Add to cart actions | `add_to_cart` |
| Checkout starts | `begin_checkout` |
| Completed purchases | `purchase` |
| Anything else | `custom` |

### Default Conversions

These goal types are automatically marked as conversions in GA4:

- `form_submission` → generate_lead
- `phone_click` → phone_call
- `signup` → sign_up
- `begin_checkout` → begin_checkout
- `purchase` → purchase

---

## Summary

Tamdoma's analytics automation:

1. **Eliminates manual GTM/GA4 setup** - No more clicking through interfaces
2. **Uses goal-based tracking** - Tell it what you want, not how to configure it
3. **Supports 22 built-in goals** - Plus custom escape hatch for anything else
4. **Preview before deploying** - Plan mode shows exactly what will be created
5. **Platform-aware** - Generates platform-specific code for Shopify, WooCommerce, Magento, BigCommerce, and custom platforms
6. **GDPR-safe by default** - Consent mode configured with denied defaults
7. **Fully auditable** - Every API call logged, previous versions saved
8. **Optional Microsoft Clarity** - Heatmaps and session recording via GTM

For technical details, see:
- Skill definition: `/.claude/skills/arch-create-analytics-config/SKILL.md`
- Goal mappings: `/.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md`
- Goals schema: `/.claude/skills/arch-create-analytics-config/kit/goals-schema.yaml`

---

*Tamdoma Framework - Analytics Automation*
*v3.0.0 - January 2026*
