/*
  FilterBucks catalog: what the site says about each filter.

  Prices, variant IDs, stock and Auto-Delivery plans come LIVE from Shopify by `handle`.
  The `tier` prices below are only a fallback shown before the store is connected.

  Each Shopify product must have one option "Pack" with values "4-pack", "8-pack",
  "12-pack", "24-pack", and be published to the Headless sales channel.

  oem = the fountain maker's own filter price, for the comparison chart.
  Source and date are shown on the site. Re-check before launch.
*/
window.FB_CATALOG = {
  packs: [4, 8, 12, 24],
  fallbackTiers: {
    basic:    [7.99, 11.99, 15.99, 24.99],
    standard: [9.99, 15.99, 19.99, 29.99],
    premium:  [15.99, 25.99, 32.99, 53.99]
  },
  fallbackSubPct: 10,
  oemCheckedOn: "Nov 2026",

  brands: [
    { id: "kittyspout", name: "KittySpout", ct: "Stainless steel & wireless cat fountains" },
    { id: "petlibro",   name: "Petlibro",   ct: "Dockstream, Capsule & stainless fountains" },
    { id: "selene",     name: "Selene",     ct: "Plug-in & wireless dog and cat fountains" },
    { id: "doggyspout", name: "DoggySpout", ct: "Fit testing now", soon: true }
  ],

  products: [
    { handle: "kittyspout-wireless-filters", b: "kittyspout", name: "Wireless 2.0 & 2.2L", shape: "rect", tier: "premium", weeks: 2,
      fits: ["KittySpout Wireless 2.0", "KittySpout 2.2L"], kit: "Carbon filter + pre-filter sponge",
      oem: { pack: 4, price: 29.99, src: "kittyspout.com" }, pop: true },
    { handle: "kittyspout-steel-filters", b: "kittyspout", name: "3.2L, 4L & Twin Flow", shape: "rect", tier: "premium", weeks: 2,
      fits: ["KittySpout 3.2L", "KittySpout 4L", "KittySpout 4L 2.0", "KittySpout Twin Flow"], kit: "Carbon filter + pre-filter sponge",
      oem: { from: 24.99, src: "kittyspout.com" } },
    { handle: "petlibro-dockstream-filters", b: "petlibro", name: "Dockstream", shape: "rect", tier: "standard", weeks: 2,
      fits: ["Dockstream PLWF005", "Dockstream Battery PLWF105", "Dockstream App PLWF115"],
      not: "Does not fit Dockstream RFID (PLWF305) or Dockstream 2.", kit: "Filter + pre-filter sponge",
      oem: { pack: 8, price: 26.99, src: "petlibro.com" }, pop: true },
    { handle: "petlibro-dockstream-rfid-filters", b: "petlibro", name: "Dockstream RFID", shape: "rect", tier: "standard", weeks: 2,
      fits: ["Dockstream RFID PLWF305"], not: "RFID only. For other Dockstream models, see Dockstream filters.",
      kit: "Filter + pre-filter sponge", oem: { pack: 8, price: 26.99, src: "petlibro.com" } },
    { handle: "petlibro-dockstream-2-filters", b: "petlibro", name: "Dockstream 2", shape: "rect", tier: "standard", weeks: 2,
      fits: ["Dockstream 2 Smart Fountain"], kit: "Filter frame + sponge", oem: { pack: 4, price: 14.99, src: "petlibro.com" } },
    { handle: "petlibro-stainless-steel-filters", b: "petlibro", name: "Stainless Steel Fountain", shape: "round", tier: "basic", weeks: 2,
      fits: ["Stainless Steel Fountain PLWF003"], kit: "Filter + pre-filter sponge",
      oem: { pack: 8, price: 16.99, src: "chewy.com" }, pop: true },
    { handle: "petlibro-capsule-filters", b: "petlibro", name: "Capsule Dog Fountain", shape: "rect", tier: "standard", weeks: 2,
      fits: ["Capsule Dog Fountain PLWF008"], kit: "Filter + pre-filter sponge", oem: { pack: 8, price: 22.99, src: "chewy.com list" } },
    { handle: "selene-plug-in-2-filters", b: "selene", name: "Plug-In 2.0 (4L & 7L)", shape: "rect", tier: "premium", weeks: 4,
      fits: ["Selene Plug-In 2.0 4L", "Selene Plug-In 2.0 7L"], kit: "Multi-layer filter",
      oem: { from: 32, src: "selenepets.com" }, pop: true },
    { handle: "selene-wireless-filters", b: "selene", name: "Wireless Fountain", shape: "rect", tier: "premium", weeks: 4,
      fits: ["Selene Wireless Fountain"], kit: "Multi-layer filter", oem: { from: 32, src: "selenepets.com" } },
    { handle: "selene-wireless-2-2l-filters", b: "selene", name: "Wireless 2.2L", shape: "rect", tier: "premium", weeks: 4,
      fits: ["Selene Wireless 2.2L"], kit: "Multi-layer filter", oem: { from: 32, src: "selenepets.com" } },
    { handle: "selene-plug-in-filters", b: "selene", name: "Plug-In Fountain (original)", shape: "rect", tier: "premium", weeks: 4,
      fits: ["Selene Plug-In (original)"], kit: "Multi-layer filter", oem: { from: 32, src: "selenepets.com" } }
  ]
};
