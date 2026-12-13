/*
  FilterBucks ↔ Shopify Storefront API.
  - loadLive(): live prices, variant IDs, stock and Auto-Delivery (selling) plans by handle
  - checkout(): cartCreate → redirect to Shopify checkout on checkout.filterbucks.com
*/
(function () {
  var C = window.FB_CONFIG || {};
  var CAT = window.FB_CATALOG;

  function connected() { return !!(C.storefrontToken && C.storefrontDomain); }

  function storefront(query, variables) {
    return fetch("https://" + C.storefrontDomain + "/api/" + (C.apiVersion || "2026-10") + "/graphql.json", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": C.storefrontToken },
      body: JSON.stringify({ query: query, variables: variables || {} })
    }).then(function (r) {
      if (!r.ok) throw new Error("Storefront API " + r.status);
      return r.json();
    }).then(function (j) {
      if (j.errors && j.errors.length) throw new Error(j.errors[0].message);
      return j.data;
    });
  }

  var PRODUCTS = "query($q: String!) { products(first: 50, query: $q) { nodes { handle " +
    "variants(first: 10) { nodes { id availableForSale price { amount } compareAtPrice { amount } " +
    "selectedOptions { name value } " +
    "sellingPlanAllocations(first: 10) { nodes { sellingPlan { id name } priceAdjustments { price { amount } } } } } } } } }";

  /* Returns { handle: [ {variantId, price, available, plans:[{id,name,price}]} per pack index ] } */
  function loadLive() {
    if (!connected()) return Promise.resolve({});
    var q = CAT.products.map(function (p) { return "handle:" + p.handle; }).join(" OR ");
    return storefront(PRODUCTS, { q: q }).then(function (d) {
      var out = {};
      d.products.nodes.forEach(function (prod) {
        var packs = [];
        prod.variants.nodes.forEach(function (v) {
          var opt = (v.selectedOptions || []).find(function (o) { return /pack/i.test(o.name); });
          var n = opt ? parseInt(opt.value, 10) : NaN;
          var i = CAT.packs.indexOf(n);
          if (i < 0) return;
          packs[i] = {
            variantId: v.id,
            price: parseFloat(v.price.amount),
            available: v.availableForSale,
            plans: v.sellingPlanAllocations.nodes.map(function (a) {
              var adj = a.priceAdjustments && a.priceAdjustments[0];
              return { id: a.sellingPlan.id, name: a.sellingPlan.name,
                price: adj ? parseFloat(adj.price.amount) : parseFloat(v.price.amount) };
            })
          };
        });
        out[prod.handle] = packs;
      });
      return out;
    }).catch(function (e) { console.error("[filterbucks] live catalog failed", e); return {}; });
  }


  var POLICIES = "{ shop { privacyPolicy { handle title body } refundPolicy { handle title body } shippingPolicy { handle title body } " +
    "termsOfService { handle title body } subscriptionPolicy { handle title body } } }";
  /* Returns { handle: {title, body} } for every policy published in Shopify */
  function loadPolicies() {
    if (!connected()) return Promise.resolve({});
    return storefront(POLICIES).then(function (d) {
      var out = {};
      Object.keys(d.shop).forEach(function (k) { var p = d.shop[k]; if (p && p.handle) out[p.handle] = { title: p.title, body: p.body }; });
      return out;
    }).catch(function (e) { console.error("[filterbucks] policies failed", e); return {}; });
  }

  var CART_CREATE = "mutation($input: CartInput!) { cartCreate(input: $input) { " +
    "cart { id checkoutUrl } userErrors { field message } } }";

  function attribution() {
    var out = { _storefront: "filterbucks.com" };
    try {
      var saved = JSON.parse(sessionStorage.getItem("fb_attr") || "{}");
      Object.keys(saved).forEach(function (k) { out[k] = saved[k]; });
    } catch (e) {}
    return out;
  }
  function saveAttribution() {
    try {
      var p = new URLSearchParams(location.search), keep = {};
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ttclid", "gclid"].forEach(function (k) {
        if (p.get(k)) keep[k] = p.get(k);
      });
      if (Object.keys(keep).length) sessionStorage.setItem("fb_attr", JSON.stringify(keep));
    } catch (e) {}
  }
  saveAttribution();

  /* lines: [{variantId, sellingPlanId|null, qty}] */
  function checkout(lines) {
    if (!connected()) return Promise.reject(new Error("Store not connected yet"));
    var attrs = attribution();
    var input = {
      lines: lines.map(function (l) {
        var line = { merchandiseId: l.variantId, quantity: l.qty };
        if (l.sellingPlanId) line.sellingPlanId = l.sellingPlanId;
        return line;
      }),
      attributes: Object.keys(attrs).map(function (k) { return { key: k, value: String(attrs[k]) }; })
    };
    return storefront(CART_CREATE, { input: input }).then(function (d) {
      var res = d.cartCreate;
      if (res.userErrors && res.userErrors.length) throw new Error(res.userErrors[0].message);
      // Shopify returns the checkout on the store's primary domain (checkout.filterbucks.com once set)
      var u = new URL(res.cart.checkoutUrl);
      Object.keys(attrs).forEach(function (k) { if (k.indexOf("utm_") === 0) u.searchParams.set(k, attrs[k]); });
      return u.toString();
    });
  }

  /* ---------- tracking ---------- */
  function loadScript(src) { var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }
  function initPixels() {
    if (C.metaPixelId) {
      !function (f, b, e, v, n) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; loadScript(v); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", C.metaPixelId); window.fbq("track", "PageView");
    }
    if (C.ga4Id) {
      loadScript("https://www.googletagmanager.com/gtag/js?id=" + C.ga4Id);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date()); window.gtag("config", C.ga4Id);
    }
    if (C.tiktokPixelId) {
      var t = window.ttq = window.ttq || [];
      t.methods = ["page", "track", "identify"];
      t.methods.forEach(function (m) { t[m] = function () { t.push([m].concat([].slice.call(arguments))); }; });
      t.load = function (id) { loadScript("https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=" + encodeURIComponent(id) + "&lib=ttq"); };
      t.load(C.tiktokPixelId); t.page();
    }
  }
  function track(name, data) {
    data = Object.assign({ currency: C.currency || "USD" }, data || {});
    try {
      if (window.fbq) window.fbq("track", name, data);
      if (window.gtag) {
        var ga = { ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", PageView: "page_view" }[name];
        if (ga) window.gtag("event", ga, { currency: data.currency, value: data.value });
      }
      if (window.ttq) window.ttq.track(name, data);
    } catch (e) {}
  }
  initPixels();

  window.FB_SHOP = { connected: connected, loadLive: loadLive, loadPolicies: loadPolicies, checkout: checkout, track: track };
})();
