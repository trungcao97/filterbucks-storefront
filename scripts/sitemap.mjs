// Regenerates sitemap.xml from assets/catalog.js. Run: npm run sitemap
import { readFileSync, writeFileSync } from "node:fs";
const src = readFileSync(new URL("../assets/catalog.js", import.meta.url), "utf8");
const window = {}; new Function("window", src)(window);
const CAT = window.FB_CATALOG;
const base = "https://filterbucks.com";
const paths = ["/", "/brands", "/auto-delivery", "/help",
  ...CAT.brands.filter(b => !b.soon).map(b => "/brands/" + b.id),
  ...CAT.products.map(p => "/filters/" + p.handle)];
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  paths.map(p => `  <url><loc>${base}${p === "/" ? "" : p}</loc></url>`).join("\n") + `\n</urlset>\n`;
writeFileSync(new URL("../sitemap.xml", import.meta.url), xml);
console.log(`sitemap.xml: ${paths.length} URLs`);
