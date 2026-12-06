// Pre-publish check. Run: npm run check   (add --live to check against Shopify)
import { readFileSync } from "node:fs";
const load = f => { const window = {}; new Function("window", readFileSync(new URL("../assets/" + f, import.meta.url), "utf8"))(window); return window; };
const C = load("config.js").FB_CONFIG, CAT = load("catalog.js").FB_CATALOG;
const errs = [], warn = [];
const handles = new Set();
for (const p of CAT.products) {
  if (handles.has(p.handle)) errs.push("duplicate handle " + p.handle);
  handles.add(p.handle);
  if (!/^[a-z0-9-]+$/.test(p.handle)) errs.push("bad handle " + p.handle);
  if (!CAT.brands.some(b => b.id === p.b)) errs.push(p.handle + ": unknown brand " + p.b);
  if (!CAT.fallbackTiers[p.tier]) errs.push(p.handle + ": unknown tier " + p.tier);
  if (!p.fits.length) errs.push(p.handle + ": no fits");
}
if (!C.storefrontToken || !C.storefrontDomain) warn.push("Storefront token/domain not set: site shows fallback prices and checkout is off");
if (process.argv.includes("--live") && C.storefrontToken) {
  const q = `query($q:String!){products(first:50,query:$q){nodes{handle variants(first:10){nodes{availableForSale selectedOptions{name value} sellingPlanAllocations(first:5){nodes{sellingPlan{name}}}}}}}}`;
  const r = await fetch(`https://${C.storefrontDomain}/api/${C.apiVersion}/graphql.json`, { method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": C.storefrontToken },
    body: JSON.stringify({ query: q, variables: { q: [...handles].map(h => "handle:" + h).join(" OR ") } }) });
  const j = await r.json();
  if (j.errors) errs.push("Storefront API: " + j.errors[0].message);
  const got = new Map((j.data?.products.nodes || []).map(n => [n.handle, n]));
  for (const h of handles) {
    const n = got.get(h);
    if (!n) { errs.push(h + ": not found in Shopify or not published to Headless"); continue; }
    const packs = n.variants.nodes.map(v => parseInt((v.selectedOptions.find(o => /pack/i.test(o.name)) || {}).value, 10));
    for (const k of CAT.packs) if (!packs.includes(k)) errs.push(h + `: missing ${k}-pack variant`);
    if (!n.variants.nodes.some(v => v.sellingPlanAllocations.nodes.length)) warn.push(h + ": no Auto-Delivery plan (Loop) attached");
  }
}
warn.forEach(w => console.log("warn  " + w));
errs.forEach(e => console.log("ERROR " + e));
console.log(errs.length ? `\n${errs.length} error(s)` : "\ncheck passed");
process.exit(errs.length ? 1 : 0);
