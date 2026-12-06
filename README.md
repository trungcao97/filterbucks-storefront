# FilterBucks storefront

The customer-facing store for **filterbucks.com**. Static site, no build step.

```
Claude edits  →  GitHub (this repo)  →  Vercel (auto-deploys)  →  filterbucks.com
                 push a branch        →  preview URL to review
                 merge to main        →  live
```

Shopify (store `0hq0nt-yb.myshopify.com`) keeps products, prices, inventory, orders,
Loop subscriptions and checkout. Checkout runs on **checkout.filterbucks.com**, the
Shopify store's primary domain.

## How it works

| File | What it does |
|---|---|
| `index.html` | Page shell: header, footer, cart drawer |
| `assets/app.js` | Pages, routing (`/`, `/brands/<brand>`, `/filters/<handle>`, `/help`, `/auto-delivery`), cart |
| `assets/catalog.js` | What the site says about each filter: fits, swap interval, maker price for the comparison chart |
| `assets/shopify.js` | Storefront API: live prices, variant IDs, Auto-Delivery plans, `cartCreate` → checkout; pixels |
| `assets/config.js` | Store domain, **public** Storefront token, pixel IDs |
| `assets/site.css` | Brand styles (blue `#0a5bd8`, yellow `#ffd23f`, Archivo + Inter) |
| `vercel.json` | Every path serves `index.html`; security and cache headers |
| `scripts/check.mjs` | Pre-publish check (`npm run check`, `npm run check:live`) |
| `scripts/sitemap.mjs` | Rebuilds `sitemap.xml` from the catalog |

Prices on the page come **live from Shopify**. The tier prices in `catalog.js` only show
before the Storefront token is set, and checkout stays off until it is.

### Each Shopify product must

- have the handle listed in `catalog.js`
- have one option **Pack** with values `4-pack`, `8-pack`, `12-pack`, `24-pack`
- be **Active** and published to the **Headless** sales channel
- have a Loop selling plan attached if it offers Auto-Delivery (otherwise the page shows one-time only)

## Adding a filter

1. Create the product in Shopify (rules above).
2. Add an entry to `assets/catalog.js` with the same handle.
3. `npm run sitemap && npm run check:live`
4. Push a branch, review the Vercel preview, merge.

## One-time setup

1. **Shopify Headless channel**: Shopify admin → Apps → search "Headless" → install →
   Create storefront → copy the **public** access token into `assets/config.js` →
   `storefrontToken`. Permissions: keep the defaults (products, cart, selling plans).
   Then publish all FilterBucks products to the Headless channel.
2. **Loop**: install on the FilterBucks store, create the Auto-Delivery plans, attach them to the filter products.
3. **Vercel**: Add New → Project → import `filterbucks-storefront`. Framework preset
   **Other**, no build command, output directory blank. Deploy.
4. **Domains** (DNS at Squarespace):
   - Vercel → Project → Settings → Domains → add `filterbucks.com` and `www.filterbucks.com`.
     Add the records Vercel shows (an `A` record for `@`, a `CNAME` for `www`).
   - Shopify → Settings → Domains → Connect existing domain → `checkout.filterbucks.com`.
     At Squarespace add `CNAME checkout → shops.myshopify.com`. Then set
     `checkout.filterbucks.com` as the Shopify **primary domain**.
   - At launch: Shopify → Online Store → switch the store from Private to **Public**
     (checkout won't open while the store is password-protected). Then install Shopify's
     redirect theme so anyone landing on the Shopify theme is sent to filterbucks.com:
     download https://github.com/Shopify/hydrogen-redirect-theme/archive/refs/heads/main.zip,
     Online Store → Import → upload it → Edit theme → Theme settings → Storefront →
     Hostname `filterbucks.com` → Publish. `vercel.json` already maps Shopify-style
     `/products/<handle>` and `/collections/...` links to the matching FilterBucks pages.
5. **Pixels**: IDs into `assets/config.js`. The purchase event comes from Shopify's checkout pixels.

## Checks before merging

```bash
npm run check:live      # every handle exists, has 4 packs, published to Headless
npm run preview         # http://localhost:4321
```
