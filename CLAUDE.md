# Instructions for Claude in this repo

FilterBucks storefront for filterbucks.com. Static HTML/JS, deployed by Vercel from GitHub. No build step.
Shopify store: FilterBucks (`0hq0nt-yb.myshopify.com`). Checkout: checkout.filterbucks.com.

## Workflow
1. Content changes go in `assets/catalog.js` (filters, fits, maker prices) or `assets/app.js` (page copy).
2. Prices, variant IDs and Auto-Delivery plans come live from Shopify. Never hard-code a price or ID in the pages.
   Change a price in Shopify, not here.
3. Product data comes from the Shopify Admin API (store: FilterBucks). Never guess an ID or a handle.
4. `npm run check:live` must pass.
5. Screenshot mobile (390px) and desktop.
6. Push to a branch `site/<topic>` → Vercel posts a preview URL → send it to Trung.
7. Merge to `main` (= goes live) ONLY after Trung says yes in chat.

## Rules
- Reviews, ratings, counts and certifications must be REAL (pasted by Trung or pulled from the store). Never invent them.
- Maker ("OEM") prices in the comparison need a source and date; re-check before changing them.
- Brand names appear only as "compatible with / fits". Keep the not-affiliated line in the footer.
- `assets/config.js` holds only the PUBLIC Storefront token. Never an Admin token or private token.
- When giving Trung code, show the full file.
