/*
  FilterBucks storefront app: routing, pages, cart.
  Content comes from catalog.js; live prices, variants and Auto-Delivery plans from shopify.js.
  Routes: /  /brands  /brands/<brand>  /filters/<handle>  /help  /auto-delivery
*/
{
const C = window.FB_CONFIG || {};
const CAT = window.FB_CATALOG;
const SHOP = window.FB_SHOP;
const PACKS = CAT.packs;
const BRANDS = CAT.brands;
const P = CAT.products;
const byH = Object.fromEntries(P.map(p => [p.handle, p]));
const bName = id => (BRANDS.find(b => b.id === id) || {}).name || '';
const MODELS = P.flatMap(p => p.fits.map(f => ({ label: f, h: p.handle, b: p.b })));
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + n.toFixed(2);
let LIVE = {};
let liveLoaded = false;

/* ---------- pricing (live first, catalog fallback) ---------- */
const pk = (p, i) => (LIVE[p.handle] || [])[i] || null;
const price = (p, i) => pk(p, i) ? pk(p, i).price : CAT.fallbackTiers[p.tier][i];
const each = (p, i) => price(p, i) / PACKS[i];
const plans = (p, i) => pk(p, i) ? pk(p, i).plans : [];
const subOffered = (p, i) => !SHOP.connected() || !liveLoaded || plans(p, i).length > 0;
const subPrice = (p, i, planIdx) => { const pl = plans(p, i)[planIdx || 0]; return pl ? pl.price : price(p, i) * (1 - CAT.fallbackSubPct / 100); };
const subPct = (p, i) => Math.round((1 - subPrice(p, i, 0) / price(p, i)) * 100);
const available = (p, i) => !pk(p, i) || pk(p, i).available;
const oemEach = p => p.oem.pack ? p.oem.price / p.oem.pack : null;
const months = (p, i) => Math.round(PACKS[i] * p.weeks / 4.33);
const savePct = (p, i) => Math.round((1 - each(p, i) / each(p, 0)) * 100);
const minEach = () => Math.min(...P.map(p => each(p, 3)));

const art = (p, small) => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><ellipse cx="200" cy="262" rx="150" ry="14" fill="#0b1b2b" opacity=".08"/>${p.shape === 'round' ? `<use href="#cart-round" x="70" y="70" width="170" height="170"/><use href="#cart-round" x="150" y="80" width="170" height="170"/>` : `<use href="#cart-rect" x="90" y="60" width="140" height="180"/><use href="#cart-rect" x="160" y="74" width="140" height="180"/>`}<use href="#sponge" x="230" y="200" width="110" height="62"/>${small ? '' : `<g transform="translate(36 40) rotate(-8)"><rect width="120" height="54" rx="8" fill="#ffd23f"/><circle cx="14" cy="27" r="5" fill="#fff"/><text x="70" y="24" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="13" fill="#0b1b2b">from</text><text x="70" y="44" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="20" fill="#0b1b2b">${money(each(p, 3))}</text></g>`}</svg>`;

/* ---------- cart (lines saved in the browser until checkout) ---------- */
let cart = [];
try { cart = JSON.parse(localStorage.getItem('fb_cart2') || '[]').filter(l => byH[l.h]); } catch (e) { cart = []; }
const save = () => { try { localStorage.setItem('fb_cart2', JSON.stringify(cart)); } catch (e) {} };
const lineUnit = l => { const p = byH[l.h]; if (!l.sub) return price(p, l.pi); const idx = Math.max(0, plans(p, l.pi).findIndex(x => x.id === l.plan)); return subPrice(p, l.pi, idx); };
const lineTotal = l => lineUnit(l) * l.qty;

/* ---------- shared blocks ---------- */
const card = p => `<a class="pc" href="/filters/${p.handle}"><div class="img">${art(p, true)}</div><div class="body"><span class="br">Fits ${esc(bName(p.b))}</span><span class="t">${esc(p.name)} Replacement Filters</span><span class="note">${p.fits.length} model${p.fits.length > 1 ? 's' : ''} · swap every ${p.weeks === 2 ? '2 weeks' : '3–4 weeks'}</span><span class="pr"><span class="tag">${money(each(p, 3))}/filter</span><span class="was">from ${money(price(p, 0))}</span></span></div></a>`;
const brandOpts = `<option value="">Choose a brand</option>` + BRANDS.filter(b => !b.soon).map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('');
const brandGrid = () => `<div class="brands">${BRANDS.map(b => { const n = P.filter(p => p.b === b.id).length; return `<a class="brand${b.soon ? ' soon' : ''}" href="${b.soon ? '/help' : '/brands/' + b.id}" ${b.soon ? 'data-jump="request"' : ''}><span class="nm">${esc(b.name)}</span><span class="ct">${esc(b.ct)}</span><span class="go">${b.soon ? 'Request your model' : n + ' filter types →'}</span></a>`; }).join('')}</div>`;
const subLabel = () => SHOP.connected() ? 'Save with Auto-Delivery' : `Save ${CAT.fallbackSubPct}% with Auto-Delivery`;
const howBlock = () => `<section class="how band" id="howto"><div class="wrap">
  <h2>Auto-Delivery: filters show up right when you need them</h2>
  <div class="cols">
   <div class="st"><b>1</b><h3>Pick your pack</h3><p>Choose 4 to 24 filters and a delivery schedule that matches your fountain's swap interval.</p></div>
   <div class="st"><b>2</b><h3>Save on every order</h3><p>Every Auto-Delivery order is discounted on top of pack savings, and ships free.</p></div>
   <div class="st"><b>3</b><h3>Skip, swap or cancel</h3><p>Change dates or packs, or cancel, any time from your account. No calls, no fees.</p></div>
  </div>
 </div></section>`;

/* ---------- pages ---------- */
function home() {
  const pop = P.filter(p => p.pop);
  const cmpRows = P.filter(p => p.oem.pack);
  const maxV = Math.max(...cmpRows.map(oemEach));
  const best = cmpRows.reduce((a, p) => Math.max(a, 1 - each(p, 3) / oemEach(p)), 0);
  return `
 <section class="hero band"><div class="wrap">
  <div>
   <h1>Fresh fountain filters. Fair prices. Free shipping.</h1>
   <p class="lead">Premium compatible filters for KittySpout, Petlibro and Selene fountains. Pick your model, choose a pack, and pay as little as ${money(minEach())} a filter.</p>
   <div class="finder" id="finder">
    <h3>Find your filter</h3>
    <div class="steps">
     <div><label for="fBrand">1. Fountain brand</label><select id="fBrand">${brandOpts}</select></div>
     <div><label for="fModel">2. Model</label><select id="fModel" disabled><option value="">Choose a model</option></select></div>
     <button class="btn" id="fGo" disabled>Show filter</button>
    </div>
    <div class="or">or search a model number</div>
    <label for="fSearch" style="position:absolute;left:-9999px">Search model</label>
    <input id="fSearch" type="text" placeholder="e.g. PLWF003, Twin Flow, 2.2L" autocomplete="off">
    <ul class="results" id="fRes"></ul>
   </div>
  </div>
  <div class="scene" aria-hidden="true">${heroScene()}</div>
 </div></section>

 <section class="props band"><div class="wrap">
  ${[['Free shipping, no minimum', 'Every US order ships free from US warehouses, even a single 4-pack.', 'M4 14h20v14H4zM24 18h8l4 5v5H24zM10 32a3 3 0 1 0 0 .1M30 32a3 3 0 1 0 0 .1'],
     ['Fit Guarantee', "If a filter doesn't fit your fountain, we refund you. Keep the filters.", 'M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9zM14 20l4 4 8-9'],
     ['Up to ' + Math.round(best * 100) + '% less per filter', "Compared with the fountain maker's own filters, bought in our biggest pack.", 'M6 22L20 8h12v12L18 34zM27 13a1 1 0 1 0 0 .1']
    ].map(([t, d, path]) => `<div class="prop"><svg viewBox="0 0 40 40"><path d="${path}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
 </div></section>

 <section class="band"><div class="wrap">
  <div class="sechead"><h2>Shop by fountain brand</h2><a class="btn ghost" href="/brands">All brands</a></div>
  ${brandGrid()}
 </div></section>

 <section class="band" style="padding-top:0"><div class="wrap">
  <div class="sechead"><h2>Most-ordered filters</h2><p>Prices shown are per filter in our 24-pack.</p></div>
  <div class="grid">${pop.map(card).join('')}</div>
 </div></section>

 <section class="band" style="background:var(--soft)"><div class="wrap cmp">
  <div>
   <h2>Same job, a fraction of the price</h2>
   <p style="margin:14px 0;color:var(--mute)">Fountain makers price filters like a subscription to their brand. We price them like the consumable they are.</p>
   <div class="big">${Math.round(best * 100)}%</div>
   <p style="font-weight:700">less per filter, at most, versus the maker's own filters</p>
   <p class="note" style="margin-top:12px">Maker prices: their list price for the pack shown, checked ${esc(CAT.oemCheckedOn)} at the store named. FilterBucks price is the 24-pack.</p>
  </div>
  <div>
   <div class="legend"><span><i style="background:var(--mute);opacity:.45"></i>Maker's filter</span><span><i style="background:var(--blue)"></i>FilterBucks</span></div>
   <div class="bars">${cmpRows.map(p => `<div class="bar"><div class="lb"><span>${esc(bName(p.b))} ${esc(p.name)}</span><span>${p.oem.pack}-pack, ${esc(p.oem.src)}</span></div><div class="track"><div class="row"><i style="width:${oemEach(p) / maxV * 100}%;background:var(--mute);opacity:.45"></i><b>${money(oemEach(p))}</b></div><div class="row"><i style="width:${each(p, 3) / maxV * 100}%;background:var(--blue)"></i><b>${money(each(p, 3))}</b></div></div></div>`).join('')}</div>
  </div>
 </div></section>

 ${howBlock()}

 <section class="band" id="request"><div class="wrap req">
  <div><h2>Don't see your fountain?</h2><p style="margin-top:12px;color:var(--mute)">We're fit-testing DoggySpout and more brands now. Email us your fountain's brand and model and we'll tell you the day it's in stock.</p></div>
  <div><a class="btn yel" href="mailto:help@filterbucks.com?subject=Filter%20request">Email help@filterbucks.com</a><p class="note" style="margin-top:8px">help@filterbucks.com</p></div>
 </div></section>`;
}

function heroScene() {
  return `<svg viewBox="0 0 520 400" preserveAspectRatio="xMidYMax meet">
  <ellipse cx="260" cy="372" rx="230" ry="18" fill="#063a8c" opacity=".5"/>
  <path d="M110 250 Q110 360 260 360 Q410 360 410 250 Z" fill="url(#steel)"/>
  <ellipse cx="260" cy="250" rx="150" ry="34" fill="#dfe8f0"/>
  <ellipse cx="260" cy="252" rx="130" ry="26" fill="url(#water)"/>
  <g fill="#fff" opacity=".7"><ellipse cx="230" cy="252" rx="36" ry="6"/><ellipse cx="300" cy="258" rx="22" ry="4"/></g>
  <rect x="242" y="130" width="36" height="120" rx="12" fill="url(#steel)"/>
  <path d="M260 132 q0 -40 46 -40" stroke="url(#steel)" stroke-width="22" fill="none" stroke-linecap="round"/>
  <path class="flow" d="M312 96 q22 20 18 150" stroke="#bfe9ff" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="14 6"/>
  <use href="#cart-rect" x="40" y="190" width="110" height="140"/>
  <use href="#cart-rect" x="70" y="206" width="110" height="140"/>
  <use href="#sponge" x="360" y="300" width="100" height="56"/>
  <g transform="translate(372 120) rotate(8)">
   <rect width="128" height="70" rx="10" fill="#ffd23f"/><circle cx="16" cy="35" r="6" fill="#0a5bd8"/>
   <text x="74" y="30" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="14" fill="#0b1b2b">as low as</text>
   <text x="74" y="56" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="26" fill="#0b1b2b">${money(minEach())}</text>
  </g>
 </svg>`;
}

function brandPage(id) {
  const b = BRANDS.find(x => x.id === id);
  if (!b || b.soon) return notFound();
  const ps = P.filter(p => p.b === id);
  return `<section class="band" style="background:var(--aqua)"><div class="wrap">
   <p class="crumb"><a href="/">Home</a> / <a href="/brands">Brands</a> / ${esc(b.name)}</p>
   <h1>${esc(b.name)} compatible filters</h1>
   <p style="margin-top:12px;color:var(--mute);max-width:40em">${ps.length} filter types covering ${ps.reduce((a, p) => a + p.fits.length, 0)} ${esc(b.name)} models. Not sure which you have? Check the model number on the base of the pump or the bottom of the fountain.</p>
  </div></section>
  <section class="band"><div class="wrap">
   <div class="scroll" style="margin-bottom:32px"><table><thead><tr><th>Your fountain</th><th>Filter</th><th class="n">From</th></tr></thead><tbody>${ps.flatMap(p => p.fits.map(f => `<tr><td>${esc(f)}</td><td><a href="/filters/${p.handle}" style="color:var(--blue);font-weight:600">${esc(p.name)} filters</a></td><td class="n">${money(each(p, 3))}/filter</td></tr>`)).join('')}</tbody></table></div>
   <div class="grid">${ps.map(card).join('')}</div>
  </div></section>`;
}

const brandsPage = () => `<section class="band"><div class="wrap"><p class="crumb"><a href="/">Home</a> / Brands</p><h1 style="margin-bottom:24px">Shop by fountain brand</h1>${brandGrid()}<h2 style="margin:48px 0 20px">Every filter we make</h2><div class="grid">${P.map(card).join('')}</div></div></section>`;

let sel = { pi: 1, sub: true, plan: null, qty: 1 };
const planMonths = name => { const m = /every\s+(\d+)?\s*month/i.exec(name || ''); return m ? (m[1] ? +m[1] : 1) : null; };
// The plan whose interval is closest to how long this pack lasts
function bestPlan(p, i) {
  const pl = plans(p, i), want = Math.max(1, months(p, i));
  let best = 0, gap = Infinity;
  pl.forEach((x, k) => { const m = planMonths(x.name); if (m != null && Math.abs(m - want) < gap) { gap = Math.abs(m - want); best = k; } });
  return best;
}
function freqOptions(p) {
  const pl = plans(p, sel.pi);
  const rec = bestPlan(p, sel.pi);
  if (pl.length) return pl.map((x, i) => `<option value="${i}" ${i === sel.plan ? 'selected' : ''}>${esc(x.name)}${i === rec ? ' (recommended)' : ''}</option>`).join('');
  const m = months(p, sel.pi);
  return `<option value="0">Every ${m} months (recommended)</option>`;
}
function product(h) {
  const p = byH[h]; if (!p) return notFound();
  const subOn = subOffered(p, sel.pi) && sel.sub;
  if (sel.plan == null) sel.plan = bestPlan(p, sel.pi);
  return `<section class="band"><div class="wrap">
  <p class="crumb"><a href="/">Home</a> / <a href="/brands/${p.b}">${esc(bName(p.b))}</a> / ${esc(p.name)}</p>
  <div class="pdp">
   <div class="gal">${art(p)}</div>
   <div>
    <p class="note" style="font-weight:600">FilterBucks · compatible with ${esc(bName(p.b))}</p>
    <h1 style="font-size:clamp(30px,4vw,42px);margin-top:6px">${esc(p.name)} Replacement Filters</h1>
    <p style="margin-top:10px">Fits:</p>
    <ul class="fits">${p.fits.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    ${p.not ? `<p class="warn">${esc(p.not)}</p>` : ''}
    <label>Pack size</label>
    <div class="packs" id="packs">${PACKS.map((n, i) => `<button class="pk" data-pi="${i}" aria-pressed="${i === sel.pi}" ${available(p, i) ? '' : 'disabled'}>${i ? `<span class="s">Save ${savePct(p, i)}%</span>` : ''}<span class="n">${n}</span><span class="e">${money(each(p, i))} each</span><span class="p">${available(p, i) ? money(price(p, i)) : 'Sold out'}</span><span class="e">≈ ${months(p, i)} mo supply</span></button>`).join('')}</div>
    ${subOffered(p, sel.pi) ? `<label class="opt"><input type="radio" name="pt" value="sub" ${subOn ? 'checked' : ''}><span><b>Auto-Delivery</b> <span class="tag" style="font-size:12px">${subPct(p, sel.pi)}% off</span><small>Ships on your schedule. Skip or cancel anytime.</small>
      <select class="freq" id="freq" aria-label="Delivery frequency">${freqOptions(p)}</select></span><span class="r" id="subP"></span></label>` : ''}
    <label class="opt"><input type="radio" name="pt" value="once" ${subOn ? '' : 'checked'}><span><b>One-time purchase</b><small>Free shipping, no minimum.</small></span><span class="r" id="onceP"></span></label>
    <div class="buy"><div class="qty"><button id="qm" aria-label="Fewer">−</button><output id="qv">${sel.qty}</output><button id="qp" aria-label="More">+</button></div><button class="btn" id="add" ${available(p, sel.pi) ? '' : 'disabled'}>Add to cart</button></div>
    <p class="note" style="margin-top:10px">Covered by our Fit Guarantee. Ships free in 1–2 business days.</p>
   </div>
  </div>
 </div></section>
 <section class="band" style="background:var(--soft)"><div class="wrap">
  <h2 style="margin-bottom:20px">What's in the box</h2>
  <div class="spec">
   <div><b>${esc(p.kit)}</b><p class="note">One complete set per filter count, individually sealed.</p></div>
   <div><b>Swap every ${p.weeks === 2 ? '2 weeks' : '3–4 weeks'}</b><p class="note">The interval the fountain maker recommends. Change sooner with more pets.</p></div>
   <div><b>Rinse, soak, drop in</b><p class="note">Rinse 30 seconds, soak 5 minutes, seat it in the same slot as the old one.</p></div>
  </div>
  <h2 style="margin:40px 0 16px">FilterBucks vs. the maker's filter</h2>
  <div class="scroll"><table><thead><tr><th></th><th class="n">Maker's filter</th><th class="n">FilterBucks 24-pack</th></tr></thead><tbody>
   <tr><td>Price per filter</td><td class="n">${p.oem.pack ? money(oemEach(p)) : 'from ' + money(p.oem.from) + ' a pack'}</td><td class="n"><b>${money(each(p, 3))}</b></td></tr>
   <tr><td>Shipping</td><td class="n">Free over a minimum</td><td class="n">Always free</td></tr>
  </tbody></table></div>
  <p class="note" style="margin-top:8px">Maker price from ${esc(p.oem.src)}, ${esc(CAT.oemCheckedOn)}${p.oem.pack ? `, ${p.oem.pack}-pack list price` : ''}.</p>
 </div></section>`;
}

function bindProduct(h) {
  const p = byH[h];
  SHOP.track('ViewContent', { content_ids: [h], value: price(p, sel.pi) });
  const upd = () => {
    if ($('#subP')) $('#subP').textContent = money(subPrice(p, sel.pi, sel.plan) * sel.qty);
    $('#onceP').textContent = money(price(p, sel.pi) * sel.qty);
    $('#qv').textContent = sel.qty;
  };
  upd();
  $('#packs').addEventListener('click', e => { const b = e.target.closest('.pk'); if (!b || b.disabled) return; sel.pi = +b.dataset.pi; sel.plan = null; render(); });
  document.querySelectorAll('input[name=pt]').forEach(r => r.addEventListener('change', () => { if (r.checked) sel.sub = r.value === 'sub'; }));
  if ($('#freq')) $('#freq').addEventListener('change', e => { sel.plan = +e.target.value; upd(); });
  $('#qm').onclick = () => { sel.qty = Math.max(1, sel.qty - 1); upd(); };
  $('#qp').onclick = () => { sel.qty = Math.min(10, sel.qty + 1); upd(); };
  $('#add').onclick = () => {
    if (SHOP.connected() && !liveLoaded) { toast('Loading prices, try again in a second.'); return; }
    const useSub = sel.sub && subOffered(p, sel.pi);
    const pl = useSub ? plans(p, sel.pi)[sel.plan] : null;
    const line = { h, pi: sel.pi, sub: useSub, plan: pl ? pl.id : null, planName: pl ? pl.name : (useSub ? `Every ${months(p, sel.pi)} months` : ''), qty: sel.qty };
    const ex = cart.find(l => l.h === h && l.pi === line.pi && l.sub === line.sub && l.plan === line.plan);
    if (ex) ex.qty += line.qty; else cart.push(line);
    save(); drawCart(); openCart();
    SHOP.track('AddToCart', { content_ids: [h], value: lineTotal(line) });
  };
}

const helpPage = () => `<section class="band"><div class="wrap" style="max-width:860px">
 <p class="crumb"><a href="/">Home</a> / Help</p><h1 style="margin-bottom:20px">Questions, answered</h1>
 ${[['Will FilterBucks filters really fit my fountain?', 'Each filter is made to the same dimensions as the original for the models listed on its page. Find your model number on the pump or the base of the fountain, then use the filter finder.'],
    ['What is the Fit Guarantee?', "If a filter doesn't seat properly in a model we list, email us a photo and we refund the order. You don't need to send anything back.", 'fitq'],
    ['Are these the same filters the fountain brand sells?', "No. FilterBucks makes its own compatible filters. We're not affiliated with KittySpout, DoggySpout, Petlibro or Selene."],
    ['How often should I change the filter?', "Follow your fountain maker's interval: about every 2 weeks for KittySpout and Petlibro, every 3–4 weeks for Selene. Homes with several pets, or hard water, may need it sooner."],
    ['How does Auto-Delivery work?', 'You get a discount on every order and free shipping. Pick a schedule on the product page, and skip, change or cancel any time from your account.'],
    ["My fountain isn't listed", 'Email help@filterbucks.com with the brand and model. We add new fountains as we fit-test them.', 'request'],
    ['Where do orders ship from, and what does shipping cost?', 'From US warehouses, usually within 1–2 business days. Standard shipping is free on every US order, with no minimum. Express (1–2 business days) is $9.99.'],
    ['Will using compatible filters void my fountain warranty?', "Check your fountain's warranty terms. Under US law a maker generally can't void a warranty just because you used another brand's parts, unless that part caused the damage."]
   ].map(([q, a, id]) => `<details ${id ? `id="${id}"` : ''}><summary>${q}</summary><p>${a}</p></details>`).join('')}
</div></section>`;

const autoPage = () => `${howBlock()}<section class="band"><div class="wrap"><h2 style="margin-bottom:12px">Start with your fountain</h2><p style="color:var(--mute);margin-bottom:20px">Auto-Delivery is set on each product page. Pick your filter below.</p><div class="grid">${P.map(card).join('')}</div></div></section>`;
let POLICIES = null; // null = not loaded yet
function cleanHtml(html) {
  // Policy text is the store's own HTML from Shopify; drop anything that could run code
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach(n => n.remove());
  doc.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
  return doc.body.innerHTML;
}
function policyPage(h) {
  if (POLICIES === null) return `<section class="band"><div class="wrap"><p class="note">Loading…</p></div></section>`;
  const p = POLICIES[h];
  if (!p) return notFound();
  return `<section class="band"><div class="wrap policy" style="max-width:860px"><p class="crumb"><a href="/">Home</a> / ${esc(p.title)}</p><h1 style="margin-bottom:20px">${esc(p.title)}</h1><div id="policyBody"></div></div></section>`;
}
const notFound = () => `<section class="band"><div class="wrap"><h1>Page not found</h1><p style="margin:12px 0 20px;color:var(--mute)">That page doesn't exist. Find your filter instead.</p><a class="btn" href="/">Find my filter</a></div></section>`;

function bindHome() {
  const fb = $('#fBrand'), fm = $('#fModel'), go = $('#fGo'), fs = $('#fSearch'), fr = $('#fRes');
  if (!fb) return;
  fb.onchange = () => { const ms = MODELS.filter(m => m.b === fb.value); fm.innerHTML = '<option value="">Choose a model</option>' + ms.map(m => `<option value="${m.h}">${esc(m.label)}</option>`).join(''); fm.disabled = !ms.length; go.disabled = true; };
  fm.onchange = () => go.disabled = !fm.value;
  go.onclick = () => { if (fm.value) nav('/filters/' + fm.value); };
  fs.oninput = () => {
    const q = fs.value.trim().toLowerCase(); if (!q) { fr.innerHTML = ''; return; }
    const hit = MODELS.filter(m => (bName(m.b) + ' ' + m.label).toLowerCase().includes(q)).slice(0, 8);
    fr.innerHTML = hit.length ? hit.map(m => `<li><a href="/filters/${m.h}"><span>${esc(m.label)}</span><small>${esc(bName(m.b))}</small></a></li>`).join('') : `<li class="note" style="padding:10px 12px">No match yet. <a href="/" data-jump="request" style="color:var(--blue)">Request your model</a></li>`;
  };
}

/* ---------- routing ---------- */
const TITLES = { home: 'FilterBucks | Replacement Filters for Cat & Dog Water Fountains' };
function render() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const seg = path.split('/').filter(Boolean);
  let html, title;
  if (path === '/') { html = home(); title = TITLES.home; }
  else if (seg[0] === 'brands' && seg[1]) { html = brandPage(seg[1]); title = bName(seg[1]) + ' Compatible Fountain Filters | FilterBucks'; }
  else if (seg[0] === 'brands') { html = brandsPage(); title = 'Shop Filters by Fountain Brand | FilterBucks'; }
  else if (seg[0] === 'filters' && seg[1]) { const p = byH[seg[1]]; html = product(seg[1]); title = p ? `${bName(p.b)} ${p.name} Replacement Filters | FilterBucks` : 'Not found | FilterBucks'; }
  else if (seg[0] === 'help') { html = helpPage(); title = 'Help & FAQ | FilterBucks'; }
  else if (seg[0] === 'auto-delivery') { html = autoPage(); title = 'Auto-Delivery | FilterBucks'; }
  else if (seg[0] === 'policies' && seg[1]) { html = policyPage(seg[1]); title = ((POLICIES || {})[seg[1]] || {}).title ? POLICIES[seg[1]].title + ' | FilterBucks' : 'Policies | FilterBucks'; }
  else { html = notFound(); title = 'Not found | FilterBucks'; }
  document.title = title;
  $('#view').innerHTML = html;
  if (seg[0] === 'filters' && byH[seg[1]]) bindProduct(seg[1]);
  if (seg[0] === 'policies' && POLICIES && POLICIES[seg[1]] && $('#policyBody')) $('#policyBody').innerHTML = cleanHtml(POLICIES[seg[1]].body);
  bindHome();
}
let pendingJump = null;
function doJump() { if (!pendingJump) return; const el = document.getElementById(pendingJump); pendingJump = null; if (el) { if (el.tagName === 'DETAILS') el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
function nav(url) {
  const u = new URL(url, location.origin);
  const same = u.pathname === location.pathname;
  if (!same) { if (u.pathname.startsWith('/filters/')) sel = { pi: 1, sub: true, plan: null, qty: 1 }; history.pushState({}, '', u.pathname); render(); }
  if (pendingJump) doJump(); else if (!same) window.scrollTo(0, 0);
  if (!same) SHOP.track('PageView');
}
window.addEventListener('popstate', render);
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) closeCart();
  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (!href.startsWith('/') || href.startsWith('//') || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  pendingJump = a.dataset.jump || null;
  nav(href);
});

/* ---------- cart drawer ---------- */
function drawCart() {
  const n = cart.reduce((a, l) => a + l.qty, 0); $('#cartCount').textContent = n;
  if (!cart.length) { $('#cartList').innerHTML = '<p style="padding:24px 0;color:var(--mute)">Your cart is empty. Find your filter to get started.</p>'; $('#cartFoot').innerHTML = '<a class="btn" href="/" data-jump="finder" data-close>Find my filter</a>'; return; }
  $('#cartList').innerHTML = cart.map((l, i) => { const p = byH[l.h]; return `<div class="li"><div class="th">${art(p, true)}</div><div><b>${esc(bName(p.b))} ${esc(p.name)}</b><small>${PACKS[l.pi]}-pack × ${l.qty}</small><small>${l.sub ? 'Auto-Delivery · ' + esc(l.planName) : 'One-time'}</small><button class="rm" data-rm="${i}">Remove</button></div><b style="white-space:nowrap">${money(lineTotal(l))}</b></div>`; }).join('');
  const total = cart.reduce((a, l) => a + lineTotal(l), 0);
  const saved = cart.reduce((a, l) => a + (l.sub ? (price(byH[l.h], l.pi) - lineUnit(l)) * l.qty : 0), 0);
  $('#cartFoot').innerHTML = `<div class="tot"><span>Subtotal</span><span>${money(total)}</span></div><p class="note">Shipping: <b class="ok">Free</b>${saved > 0.005 ? ` · Auto-Delivery saves you ${money(saved)}` : ''}</p><button class="btn" id="checkout">${SHOP.connected() ? 'Checkout' : 'Checkout opens at launch'}</button>`;
  $('#checkout').disabled = !SHOP.connected();
  $('#checkout').onclick = goCheckout;
}
function goCheckout() {
  const btn = $('#checkout');
  const lines = [];
  for (const l of cart) {
    const v = pk(byH[l.h], l.pi);
    if (!v) { toast('One item is no longer available. Remove it and try again.'); return; }
    lines.push({ variantId: v.variantId, sellingPlanId: l.sub ? l.plan : null, qty: l.qty });
  }
  btn.disabled = true; btn.textContent = 'Opening checkout…';
  SHOP.track('InitiateCheckout', { value: cart.reduce((a, l) => a + lineTotal(l), 0), num_items: cart.reduce((a, l) => a + l.qty, 0) });
  SHOP.checkout(lines).then(url => {
    cart = []; save();
    location.href = url;
  }).catch(err => {
    console.error(err); toast("Couldn't open checkout. Please try again.");
    btn.disabled = false; btn.textContent = 'Checkout';
  });
}
$('#cartList').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; cart.splice(+b.dataset.rm, 1); save(); drawCart(); });
function openCart() { $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); }
function closeCart() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); }
$('#openCart').onclick = openCart;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 2800); }

/* ---------- boot ---------- */
$('#yr').textContent = new Date().getFullYear();
if (C.checkoutDomain) {
  $('#acctLink').href = 'https://' + C.checkoutDomain + '/account';
}
$('#previewBar').hidden = SHOP.connected();
SHOP.loadPolicies().then(pol => {
  POLICIES = pol;
  const box = $('#companyLinks');
  Object.keys(pol).forEach(h => { const a = document.createElement('a'); a.href = '/policies/' + h; a.textContent = pol[h].title; box.appendChild(a); });
  if (location.pathname.startsWith('/policies/')) render();
});
render(); drawCart();
SHOP.loadLive().then(live => {
  LIVE = live;
  liveLoaded = true;
  sel.plan = null;
  // drop cart lines whose plan no longer exists
  cart = cart.filter(l => !l.sub || !SHOP.connected() || plans(byH[l.h], l.pi).some(x => x.id === l.plan));
  save(); render(); drawCart();
});
}
