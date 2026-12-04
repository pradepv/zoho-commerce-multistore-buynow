# Zoho Commerce: multi-store catalogue sync + cross-store Buy Now

One Zoho Commerce store owns the stock and the checkout. Several brand storefronts show the
same products, and their **Buy Now** button takes the shopper — with the chosen quantity and
any ticked add-ons — straight to a single checkout on the main store.

Built with **Deluge** (Zoho's scripting language), **Liquid** (Zoho Commerce 3.0 themes) and
**vanilla JavaScript**. All client names, org IDs and domains in this repo are placeholders.

## The problem

A retailer runs one main store and several brand-specific storefronts on Zoho Commerce.
Each storefront is a separate Zoho org, so out of the box:

- products, variants, images, documents and bundles had to be maintained in every store by hand;
- each storefront would need its own stock, payments and order handling.

The goal: **maintain the catalogue once, sell everywhere, check out in one place.**

## How it works

```mermaid
flowchart LR
    A[Main store product<br/>tick a store box, save] --> B[Sync function<br/>Deluge workflow + schedule]
    B --> C[Brand store product<br/>cf_product_url = link back]
    C --> D[Brand PDP Buy Now<br/>#ap_buynow=1&qty=N&addons=...]
    D --> E[Footer receiver<br/>on the main store]
    E --> F[Main store checkout<br/>main item + add-ons]
```

1. **Sync** (`sync/`) — a Deluge workflow on the main store copies each product to every
   storefront whose checkbox is ticked: all variants and attributes, custom fields, attachment
   fields (files are re-uploaded), category, tags, gallery images and related items. Products are
   matched by SKU, so re-saving updates instead of duplicating. Variants removed at the source are
   deactivated. Bundles (composite items) don't fire workflows in Zoho Commerce, so a scheduled
   function picks up recently edited bundles every 15 minutes.
   Every synced variant gets a `cf_product_url` pointing back to the exact variant on the main store.
2. **PDP Buy Now** (`theme/pdp-buynow-snippet.liquid`) — reads that link from `window.product_data`,
   follows the selected variant, and opens it with the quantity and ticked add-ons in the URL hash.
3. **Receiver** (`receiver/buynow-receiver.html`) — runs in the main store's footer. It sets the
   shopper's normal cart aside, adds every item to a separate buy-now cart through the storefront
   cart API, restores the normal cart and redirects to checkout.

## Design decisions

| Decision | Why |
| --- | --- |
| Data travels in the URL **hash**, not the query string | Zoho storefronts reject unknown query parameters; the hash never reaches the server |
| Separate buy-now cart cookie | The shopper's regular cart on the main store is left untouched |
| Match products by **SKU** across orgs | IDs differ per org; SKU is the stable key |
| Never create when a search fails or is incomplete | Avoids duplicate products when an API page fails |
| Link includes product ID and `?variant=` | `/products/<handle>` alone 404s on Zoho 3.0; the variant ID makes the receiver add the exact variant |
| Store list is config-only | Adding a storefront = one `targetStores` line + one checkbox field; no logic changes |
| Link lookup in the browser, not Liquid | Zoho stops a section after 1,000 Liquid loop passes; products with many variants × fields went blank |

## Repository layout

| Path | What |
| --- | --- |
| `sync/multi-store-sync.dg` | Product sync — Deluge workflow, "On Create or Edit" |
| `sync/bundle-schedule-sync.dg` | Bundle sync — Deluge scheduled function |
| `receiver/buynow-receiver.html` | Footer script on the checkout store |
| `theme/pdp-buynow-snippet.liquid` | Standalone Buy Now + quantity selector for a brand store PDP |
| `tools/buynow-console-check.js` | Read-only browser-console diagnosis of a PDP |

## Setup (short)

1. Create a Zoho connection with Commerce scopes whose user belongs to every org; set its name in the scripts (`commerce_sync`).
2. On the main store: one checkbox custom field per storefront (e.g. `cf_store_a_sync`).
3. On each storefront: a URL custom field `product_url` (`cf_product_url`) with **Show in store ON**, plus the same custom fields and category names as the main store.
4. Fill the config blocks: `sourceOrgID`, `targetStores`, `checkoutProductBase`.
5. Main store: product workflow (On Create or Edit) + bundle schedule (every 15 min). Paste the receiver into the custom footer.
6. Storefronts: render `theme/pdp-buynow-snippet.liquid` on the product page.

## Lessons learned

- A custom field that is hidden from the store is **not** in `window.product_data`, so the theme can't see it — "Show in store" must be on (the theme hides it from shoppers itself).
- Saving a composite item doesn't trigger Zoho Commerce workflow rules → schedule it.
- Opening a new tab after an async wait gets blocked by pop-up blockers → open it inside the click handler first.

## Tech

Zoho Commerce 3.0 · Deluge · Liquid · JavaScript (ES5, no dependencies) · Zoho Commerce REST API
