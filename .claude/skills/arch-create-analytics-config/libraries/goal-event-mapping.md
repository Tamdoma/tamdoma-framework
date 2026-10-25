# Goal-to-Event Mapping Library

This library provides deterministic mapping rules from business goals to analytics events and GTM configurations.

## Overview

The mapping is designed to be:
- **Deterministic**: Same goal type always produces same configuration
- **Complete**: Covers lead generation, engagement, and full e-commerce funnel
- **Extensible**: Custom escape hatch for non-standard goals

## Goal Type Enumeration (23 types)

### Lead Generation & Engagement (9 types)

| goal_type | GA4 Event | GTM Trigger Type | Default Selector | Conversion |
|-----------|-----------|------------------|------------------|------------|
| `form_submission` | `generate_lead` | Page View | thank-you path + form= query key | Yes |
| `cta_click` | `cta_click` | Click - All Elements | `[data-track-cta]` | No |
| `phone_click` | `phone_call` | Click - Just Links | `a[href^="tel:"]` | Yes |
| `email_click` | `email_click` | Click - Just Links | `a[href^="mailto:"]` | No |
| `scroll_depth` | `scroll` | Scroll Depth | 25%, 50%, 75%, 90% | No |
| `video_play` | `video_start` | YouTube Video | N/A | No |
| `file_download` | `file_download` | Click - Just Links | `a[href$=".pdf"]` | No |
| `outbound_click` | `outbound_click` | Click - Just Links | `a[href^="http"]:not([href*="{{Page Hostname}}"])` | No |
| `signup` | `sign_up` | Custom Event | dataLayer push | Yes |

### E-commerce (13 types - GA4 Standard Events)

| goal_type | GA4 Event | GTM Trigger Type | Trigger Source | Conversion |
|-----------|-----------|------------------|----------------|------------|
| `view_item` | `view_item` | Custom Event | dataLayer push | No |
| `view_item_list` | `view_item_list` | Custom Event | dataLayer push | No |
| `select_item` | `select_item` | Custom Event | dataLayer push | No |
| `add_to_cart` | `add_to_cart` | Custom Event | dataLayer push | No |
| `remove_from_cart` | `remove_from_cart` | Custom Event | dataLayer push | No |
| `view_cart` | `view_cart` | Custom Event | dataLayer push | No |
| `begin_checkout` | `begin_checkout` | Custom Event | dataLayer push | Yes |
| `add_shipping_info` | `add_shipping_info` | Custom Event | dataLayer push | No |
| `add_payment_info` | `add_payment_info` | Custom Event | dataLayer push | No |
| `purchase` | `purchase` | Custom Event | dataLayer push | Yes |
| `refund` | `refund` | Custom Event | dataLayer push | No |
| `add_to_wishlist` | `add_to_wishlist` | Custom Event | dataLayer push | No |
| `view_promotion` | `view_promotion` | Custom Event | dataLayer push | No |

### Custom (1 type - Escape Hatch)

| goal_type | GA4 Event | GTM Trigger Type | Trigger Source | Conversion |
|-----------|-----------|------------------|----------------|------------|
| `custom` | (user-provided) | (user-provided) | (user-provided) | (user-provided) |

## Trigger Type Specifications

For `cssSelector` conditions, `arg0` is the matching built-in (`{{Click Element}}` for click/linkClick, `{{Form Element}}` for formSubmission via `custom` goals only) and `arg1` is the selector literal. The serializer expands every Click - All Elements `cssSelector` on `{{Click Element}}` so each branch also matches its descendants (`A, B` serializes as `A, B, A *, B *`); the templates keep the intent selector.

### Page View

```json
{
  "name": "Pageview - Thank You - {goal_name}",
  "type": "pageview",
  "filter": [
    {
      "type": "equals",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Page Path}}"},
        {"type": "template", "key": "arg1", "value": "{thank_you_path}"}
      ]
    },
    {
      "type": "contains",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Page URL}}"},
        {"type": "template", "key": "arg1", "value": "form="}
      ]
    }
  ]
}
```

### Click - All Elements

```json
{
  "name": "Click - {goal_name}",
  "type": "click",
  "filter": [
    {
      "type": "cssSelector",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Click Element}}"},
        {"type": "template", "key": "arg1", "value": "{selector}"}
      ]
    }
  ]
}
```

### Click - Just Links

```json
{
  "name": "Link Click - {goal_name}",
  "type": "linkClick",
  "filter": [
    {
      "type": "cssSelector",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{Click Element}}"},
        {"type": "template", "key": "arg1", "value": "{selector}"}
      ]
    }
  ],
  "waitForTags": {
    "type": "boolean",
    "value": "false"
  },
  "checkValidation": {
    "type": "boolean",
    "value": "false"
  }
}
```

### Scroll Depth

```json
{
  "name": "Scroll Depth - {goal_name}",
  "type": "scrollDepth",
  "parameter": [
    {"type": "template", "key": "verticalThresholdUnits", "value": "PERCENT"},
    {"type": "list", "key": "verticalThresholdsPercent", "list": [
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "25"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "50"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "75"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "90"}]}
    ]}
  ]
}
```

### YouTube Video

```json
{
  "name": "YouTube Video - {goal_name}",
  "type": "youTubeVideo",
  "parameter": [
    {"type": "template", "key": "triggerStartOption", "value": "DOM_READY"},
    {"type": "boolean", "key": "captureStart", "value": "true"},
    {"type": "boolean", "key": "captureComplete", "value": "true"},
    {"type": "boolean", "key": "capturePause", "value": "true"},
    {"type": "boolean", "key": "captureProgress", "value": "true"},
    {"type": "list", "key": "progressThresholdsPercent", "list": [
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "25"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "50"}]},
      {"type": "map", "map": [{"type": "template", "key": "threshold", "value": "75"}]}
    ]}
  ]
}
```

### Custom Event (dataLayer)

```json
{
  "name": "CE - {dataLayer_event}",
  "type": "customEvent",
  "customEventFilter": [
    {
      "type": "equals",
      "parameter": [
        {"type": "template", "key": "arg0", "value": "{{_event}}"},
        {"type": "template", "key": "arg1", "value": "{dataLayer_event}"}
      ]
    }
  ]
}
```

## GA4 Event Tag Specifications

### Standard Event Tag

```json
{
  "name": "GA4 - {event_name}",
  "type": "gaawe",
  "parameter": [
    {"type": "tagReference", "key": "measurementId", "value": "GA4 - Config"},
    {"type": "template", "key": "eventName", "value": "{event_name}"}
  ],
  "firingTriggerId": ["__TRIGGER_REF__{trigger_ref}__"]
}
```

### E-commerce Event Tag (with items array)

```json
{
  "name": "GA4 - {event_name}",
  "type": "gaawe",
  "parameter": [
    {"type": "tagReference", "key": "measurementId", "value": "GA4 - Config"},
    {"type": "template", "key": "eventName", "value": "{event_name}"},
    {"type": "list", "key": "eventParameters", "list": [
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "name", "value": "transaction_id"},
          {"type": "template", "key": "value", "value": "{{dlv - ecommerce.transaction_id}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "name", "value": "items"},
          {"type": "template", "key": "value", "value": "{{dlv - ecommerce.items}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "name", "value": "value"},
          {"type": "template", "key": "value", "value": "{{dlv - ecommerce.value}}"}
        ]
      },
      {
        "type": "map",
        "map": [
          {"type": "template", "key": "name", "value": "currency"},
          {"type": "template", "key": "value", "value": "{{dlv - ecommerce.currency}}"}
        ]
      }
    ]}
  ],
  "firingTriggerId": ["__TRIGGER_REF__{trigger_ref}__"]
}
```

## E-commerce Platform Implementation Hints

| Platform | Pattern | Notes |
|----------|---------|-------|
| `shopify` | Shopify Pixels API | Use `analytics.subscribe()` in theme.liquid |
| `woocommerce` | GTM4WP plugin | Auto-pushes to dataLayer |
| `magento` | Built-in GTM extension | Configure in admin |
| `bigcommerce` | Stencil events | Hook into cart/checkout events |
| `custom` | Manual dataLayer.push | Full developer implementation |

### Shopify Example

```liquid
<!-- theme.liquid -->
<script>
  analytics.subscribe('product_viewed', (event) => {
    dataLayer.push({
      event: 'view_item',
      ecommerce: {
        items: [{
          item_id: event.data.productVariant.id,
          item_name: event.data.productVariant.product.title,
          price: event.data.productVariant.price.amount
        }]
      }
    });
  });
</script>
```

### WooCommerce Example

```php
// GTM4WP plugin auto-generates:
dataLayer.push({
  event: 'view_item',
  ecommerce: {
    items: [{
      item_id: '12345',
      item_name: 'Product Name',
      price: 29.99
    }]
  }
});
```

### Custom Implementation Example

```javascript
// Product page
dataLayer.push({
  event: 'view_item',
  ecommerce: {
    items: [{
      item_id: product.sku,
      item_name: product.name,
      item_category: product.category,
      price: product.price,
      quantity: 1
    }]
  }
});

// Add to cart
dataLayer.push({
  event: 'add_to_cart',
  ecommerce: {
    items: [{
      item_id: item.sku,
      item_name: item.name,
      price: item.price,
      quantity: item.quantity
    }],
    value: item.price * item.quantity,
    currency: 'USD'
  }
});

// Purchase
dataLayer.push({
  event: 'purchase',
  ecommerce: {
    transaction_id: order.id,
    value: order.total,
    tax: order.tax,
    shipping: order.shipping,
    currency: 'USD',
    items: order.items.map(item => ({
      item_id: item.sku,
      item_name: item.name,
      price: item.price,
      quantity: item.quantity
    }))
  }
});
```

## Conversion Marking

Goals marked as conversions should be flagged in GA4 Admin:

**Default conversions:**
- `form_submission` (generate_lead)
- `phone_click` (phone_call)
- `signup` (sign_up)
- `begin_checkout`
- `purchase`

**To mark as conversion via GA4 Admin API:**
```
POST /properties/{property_id}/conversionEvents
{
  "eventName": "{event_name}"
}
```

## Usage from Skills

Reference this library when processing goals:

```markdown
For each goal in goals[]:
  1. Look up goal_type in mapping table
  2. If goal_type == "custom": use user-provided values
  3. Otherwise: use mapped GA4 event, trigger type, selector
  4. Generate GTM trigger JSON
  5. Generate GA4 event tag JSON
  6. Flag as conversion if marked
```
