/*
  FilterBucks storefront: site-wide settings. Loaded before every other script.

  storefrontToken is a PUBLIC Storefront API token (Shopify admin → Sales channels →
  Headless → your storefront → "Public access token"). It is designed to sit in browser
  code. Never put an Admin API token or a "private" Storefront token here.

  With no token the site still renders with the fallback prices in catalog.js, but
  Checkout is switched off (no live variant IDs, no Auto-Delivery plans).
*/
window.FB_CONFIG = {
  checkoutDomain: "checkout.filterbucks.com",   // Shopify primary domain (checkout lives here)
  storefrontDomain: "0hq0nt-yb.myshopify.com",  // FilterBucks Storefront API host
  storefrontToken: "cc15d46e0fd8e22abb0982ccd9c9cd8d",  // PUBLIC token (Headless channel)
  apiVersion: "2026-10",

  // Tracking: leave blank to skip a platform
  metaPixelId: "",
  ga4Id: "",
  tiktokPixelId: "",

  currency: "USD"
};
