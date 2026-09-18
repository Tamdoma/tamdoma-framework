---
name: units/commerce-functional
parent_skill: write-content
version: "1.0.0"
description: |
  Writes micro-copy and supporting content for functional commerce pages
  (cart, checkout, account, wishlist, order tracking). Lighter content
  focused on conversion, trust signals, and user guidance rather than SEO.
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: ia_path
    type: path
    description: Path to IA deliverable (provides structure and page taxonomy)
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory (provides canonical section names and order per template type)
  - key: unit_spec_path
    type: path
    description: Unit spec YAML for the specific page.
  - key: manifest_path
    type: path
    description: Path to manifest.yaml for status tracking.
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from IA)
  - key: business_type
    type: enum
    values:
    - PLB
    - SAB
    - B2B
    - B2C
    - ECOMMERCE
    description: Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (auto-detected from business_type if absent)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon pages (product, category, etc.)
  - key: brand_voice_path
    type: path
    description: Path to brand voice guidelines file
    embed_as: inputs.voice
---

# Commerce Functional Page Writer

## Purpose

Writes micro-copy and supporting content for functional commerce pages based on a pre-generated unit spec. Content varies by page type (cart, checkout, account, wishlist, order tracking). These pages are UI-driven with minimal SEO weight -- the focus is on trust signals, clear guidance, and conversion optimization.

## When to Use

- Orchestrator dispatches with `subroutine: units/commerce-functional`
- Unit spec has `unit_type: commerce-functional`
- Part of parallel execution wave

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data (including voice) |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Brand voice file | It should be in `inputs.voice.*` |
| Other unit specs | Cross-unit work belongs in Finalize phase |

### Failure Mode

If required data is missing from unit spec:
1. **Do NOT** read shared files to find it
2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
3. **DO** exit immediately (fail fast)

This surfaces the problem to prep phase where it belongs.

---

## Input

**Required (from spawn):**
- `unit_spec_path`: Path to unit spec YAML
- `output_path`: Base path for output
- `manifest_path`: Path to manifest.yaml

**From Unit Spec (all required unless noted):**
- `unit_id`: Functional page identifier -- one of: "cart", "checkout", "account", "wishlist", "order-tracking"
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.brand.name`: Brand/store name
- `inputs.sections`: Required sections list (from IA + content research)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.page_function`: The functional page type (cart | checkout | account | wishlist | order-tracking)
- `inputs.trust_signals`: Trust elements to include (e.g. secure checkout badge, return policy, shipping guarantee)
- `inputs.support_contact`: Customer support info (email, phone, or chat link)
- `inputs.shipping_info`: Shipping policy summary (optional)
- `inputs.return_policy`: Return/refund policy summary (optional)
- `inputs.payment_methods`: Accepted payment methods (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `commerce-functional`
2. All required `inputs.*` fields are present
3. `inputs.page_function` is one of: cart, checkout, account, wishlist, order-tracking

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.brand.name
  - inputs.sections
  - inputs.internal_links
  - inputs.page_function
  - inputs.trust_signals
  - inputs.support_contact
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

**If `inputs.page_function` is not a recognized type:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Unknown page_function: [value]"`
2. Exit immediately

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

From `kit/quickref.md`:
- Review SEO principles summary (apply lightly -- these pages are noindex or thin SEO)
- Focus on conversion optimization over keyword density

From `kit/contracts.md`:
- Follow paragraph structure rules
- Use required section markers

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules, but **lightly**:
- Focus on tone consistency and vocabulary
- Clarity and trust take precedence over brand personality

If `inputs.voice` is null, use clear, reassuring, professional tone.

### Step 4: Write Page Content by Function Type

Branch on `inputs.page_function`:

#### Cart Page (`cart`)

```markdown
<!-- section: cart-hero -->

# Your Cart

### Empty Cart State

Your cart is empty. [Encouraging message to browse products]

[CTA: "Continue Shopping" with link to homepage or category]

### Cart Summary Labels

- Subtotal
- Shipping (calculated at checkout)
- Estimated Tax
- **Order Total**

### Checkout CTA

[Primary CTA: "Proceed to Checkout"]
[Secondary: "Continue Shopping"]

### Trust Signals

[Secure checkout badge text]
[Return policy reassurance -- e.g. "Free returns within 30 days"]
```

#### Checkout Page (`checkout`)

```markdown
<!-- section: checkout-hero -->

# Checkout

### Step Labels

1. Shipping Information
2. Payment Method
3. Review & Place Order

<!-- section: trust-signals -->

[Security messaging: "Your payment information is encrypted and secure"]
[Accepted payment methods: Visa, Mastercard, etc.]
[Money-back guarantee or satisfaction promise if applicable]

### Security Messaging

[SSL/encryption reassurance]
[Privacy note: "We never share your information"]

<!-- section: support -->

Need help? [Support contact info]
```

#### Account Page (`account`)

```markdown
<!-- section: account-hero -->

# My Account

### Welcome Message

Welcome back, [customer]. Manage your orders, addresses, and preferences.

### Section Labels

- **Order History** — View and track your past orders
- **Addresses** — Manage shipping and billing addresses
- **Payment Methods** — Update saved payment options
- **Account Settings** — Update email, password, and preferences
- **Wishlist** — View your saved items

<!-- section: support -->

Need help with your account? [Support contact info]
```

#### Wishlist Page (`wishlist`)

```markdown
<!-- section: wishlist-hero -->

# My Wishlist

### Empty State Message

You have not saved any items yet. Browse our products and tap the heart icon to add favorites.

[CTA: "Start Shopping"]

### Sharing Prompt

Share your wishlist with friends and family. [Share link guidance]

### Move to Cart CTA

[CTA: "Add to Cart" for individual items]
[CTA: "Add All to Cart" for bulk action]
```

#### Order Tracking Page (`order-tracking`)

```markdown
<!-- section: order-tracking-hero -->

# Track Your Order

### Status Labels

- **Order Placed** — We have received your order
- **Processing** — Your order is being prepared
- **Shipped** — Your order is on its way
- **Out for Delivery** — Your order is arriving today
- **Delivered** — Your order has been delivered

### Support Info

Having trouble with your order? [Support contact info]

[Link to return/exchange policy]
[Link to FAQ]
```

### Step 5: Add Trust Signals (All Page Types)

Insert trust signals from `inputs.trust_signals`:
- Secure checkout / SSL indicators
- Return policy summary
- Shipping guarantee
- Payment method icons guidance
- Customer support availability

### Step 6: Add Internal Links

Insert links from `inputs.internal_links`:
- Homepage or main category (for empty/browse states)
- Support/FAQ page
- Return policy page
- Shipping info page
- Minimum 2 internal links

### Step 6a: Paragraph Validation Pass

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 6b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 7: Generate SEO Evidence Table

These pages have minimal SEO weight. Apply principles where applicable:

```markdown
## SEO Principles Applied

| Principle | Example from Content | Applicable? |
|-----------|---------------------|-------------|
| 1. Context Injection & Simulated Specificity | "[quote or N/A]" | Lightly |
| 2. Vector Space & Semantic Embeddings | "[quote or N/A]" | Minimal |
| 3. SPO Integrity | "[quote]" | Yes |
| 4. Trojan Horse | "[quote or N/A]" | Minimal |
| 5. Entity Anchoring | "[quote]" | Yes |
| 6. Russian Doll | "[quote or N/A]" | Minimal |
| 7. Information Gain & Density | "[quote or N/A]" | Lightly |
| 8. Citation Nugget | "N/A — functional page" | No |
| 9. Double Duty | "[quote or N/A]" | Lightly |
| 10. Conversion Pattern Integration | "[quote]" | Yes — primary focus |
| 11. Technical Hygiene | "[quote]" | Yes |
| 12. Paragraph Structure | "[quote]" | Yes |
```

**Note:** Not all 12 principles apply equally to functional pages. Mark inapplicable principles as "N/A -- functional page". Principles 3, 5, 10, 11, and 12 should always have evidence.

### Step 8: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [page function, sections written, trust signals included]
- Decisions: [tone choices, CTA wording, empty state messaging]
- Open: [payment gateway specifics, dynamic content integration, suggested follow-ups]
```

### Step 9: Validate Output

Run validation shortcuts:
- [ ] Page function type handled correctly
- [ ] Brand name present
- [ ] Trust signals included
- [ ] Support contact info present
- [ ] Empty/default states addressed (where applicable)
- [ ] CTAs clear and action-oriented
- [ ] No paragraph > 45 words
- [ ] At least 2 internal links
- [ ] Tone is reassuring and clear

### Step 10: Write Output File

Write to `[output_path]/commerce-functional/[unit_id].md`

### Step 11: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/commerce-functional/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections for page function present
- [ ] SEO evidence table present (with N/A where appropriate)
- [ ] Paragraph structure rules followed
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Trust signals present
- [ ] Support contact info included

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- These pages are noindex or thin SEO -- focus on conversion and trust, not keyword density
- Content is lighter than product or category pages -- mostly UI micro-copy and guidance
- Trust signals are the highest priority for checkout and cart pages
- Empty states must be addressed with encouraging messaging and clear CTAs
- Payment and shipping specifics may need developer integration -- mark as handoff items
