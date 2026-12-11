/*
 * Nano Motion demo catalog.
 * Prices are integers in the currency's minor unit (cents), the same unit the
 * OpenAI Pixel expects for `amount`, so no float math happens anywhere.
 * `sku` + size is the variant ID sent in events and must match the product feed.
 */
window.NM = window.NM || {};

NM.config = {
  currency: "USD", // one switch per market; every event reads it from here
  locale: "en-US",
  freeShippingOver: 10000,
  shippingFlat: 800,
  taxRate: 0.08,
  promos: { MOTION10: 0.1 },
};

NM.categories = [
  { id: "running", name: "Running", blurb: "Light layers built for pace." },
  { id: "training", name: "Training", blurb: "Hold up under load, rep after rep." },
  { id: "outerwear", name: "Outerwear", blurb: "Weather protection that still breathes." },
  { id: "yoga", name: "Yoga", blurb: "Soft, quiet fabrics that move with you." },
  { id: "accessories", name: "Accessories", blurb: "The small things you reach for daily." },
];

NM.products = [
  { sku: "NM-1001", name: "Cadence Run Tee", category: "running", price: 5400, shape: "tee", color: "#e4572e", colorName: "Ember",
    sizes: ["XS", "S", "M", "L", "XL"], desc: "A featherweight knit tee with bonded seams and a dropped back hem. Dries fast on long efforts." },
  { sku: "NM-1002", name: "Split Tempo Short 5″", category: "running", price: 6200, shape: "shorts", color: "#1f2a37", colorName: "Graphite",
    sizes: ["XS", "S", "M", "L", "XL"], desc: "Lined split short with a zip pocket sized for a phone and a flat waistband that stays put." },
  { sku: "NM-1003", name: "Mile Marker Tight", category: "running", price: 9800, shape: "tights", color: "#27496d", colorName: "Deep Tide",
    sizes: ["XS", "S", "M", "L", "XL"], desc: "Full-length compression tight with reflective calf panels and two drop-in pockets." },
  { sku: "NM-2001", name: "Loadout Training Tank", category: "training", price: 4600, shape: "tank", color: "#3a3a3a", colorName: "Iron",
    sizes: ["XS", "S", "M", "L", "XL"], desc: "Open-back tank in abrasion-resistant mesh. Built for barbells and rope climbs." },
  { sku: "NM-2002", name: "Circuit Short 7″", category: "training", price: 5800, shape: "shorts", color: "#5b7553", colorName: "Moss",
    sizes: ["S", "M", "L", "XL"], desc: "Four-way stretch woven short with a gusset for deep squats and a towel loop." },
  { sku: "NM-2003", name: "Anchor Crew Sweat", category: "training", price: 8800, shape: "crew", color: "#b9a37e", colorName: "Sand",
    sizes: ["XS", "S", "M", "L", "XL"], desc: "Midweight brushed fleece for warm-ups and cool-downs. Ribbed cuffs, no hood to get in the way." },
  { sku: "NM-3001", name: "Stormline Shell", category: "outerwear", price: 18800, shape: "jacket", color: "#0f4c5c", colorName: "Harbor",
    sizes: ["S", "M", "L", "XL"], desc: "A 2.5-layer waterproof shell that packs into its own chest pocket. Taped seams, vented back." },
  { sku: "NM-3002", name: "Thermal Run Vest", category: "outerwear", price: 12800, shape: "vest", color: "#7a3b2e", colorName: "Rust",
    sizes: ["S", "M", "L", "XL"], desc: "Insulated core, open arms. Windproof front panel and a brushed collar for cold starts." },
  { sku: "NM-4001", name: "Stillness Legging", category: "yoga", price: 9200, shape: "tights", color: "#8e7dbe", colorName: "Dusk",
    sizes: ["XS", "S", "M", "L", "XL"], desc: "High-rise legging in a matte, buttery knit. No front seam, no slip in inversions." },
  { sku: "NM-4002", name: "Grounded Yoga Mat 5mm", category: "yoga", price: 7800, shape: "mat", color: "#6b8f71", colorName: "Sage",
    sizes: ["One size"], desc: "Natural rubber mat with a grippy top layer and alignment marks. Carry strap included." },
  { sku: "NM-5001", name: "Relay Insulated Bottle 24oz", category: "accessories", price: 3400, shape: "bottle", color: "#c9ada7", colorName: "Clay",
    sizes: ["One size"], desc: "Double-wall steel bottle that keeps water cold for a full day. One-hand flip lid." },
  { sku: "NM-5002", name: "Daybreak Run Cap", category: "accessories", price: 3200, shape: "cap", color: "#f2c14e", colorName: "Sunup",
    sizes: ["One size"], desc: "Five-panel cap with laser-cut vents and a soft brim that folds into a pocket." },
];

NM.findProduct = function (sku) {
  return NM.products.find(function (p) { return p.sku === sku; }) || null;
};

/* Variant ID sent in events, e.g. "NM-1001-M". Must equal the feed item ID. */
NM.variantId = function (sku, size) {
  return size && size !== "One size" ? sku + "-" + size : sku;
};

NM.money = function (minor) {
  return new Intl.NumberFormat(NM.config.locale, { style: "currency", currency: NM.config.currency }).format(minor / 100);
};

/* Simple line-art product visual so the demo needs no image hosting. */
NM.art = function (p) {
  var shapes = {
    tee: '<path d="M60 40 L85 28 Q100 40 115 28 L140 40 L158 66 L138 78 L132 68 L132 160 L68 160 L68 68 L62 78 L42 66 Z"/>',
    tank: '<path d="M76 30 L88 30 Q100 52 112 30 L124 30 Q124 60 136 74 L136 162 L64 162 L64 74 Q76 60 76 30 Z"/>',
    crew: '<path d="M62 42 L86 30 Q100 42 114 30 L138 42 L166 120 L146 128 L134 92 L134 162 L66 162 L66 92 L54 128 L34 120 Z"/>',
    jacket: '<path d="M62 44 L84 26 L100 44 L116 26 L138 44 L166 124 L146 132 L136 98 L136 166 L64 166 L64 98 L54 132 L34 124 Z"/><path d="M100 44 L100 166" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>',
    vest: '<path d="M74 30 L90 30 L100 48 L110 30 L126 30 Q126 62 138 78 L138 164 L62 164 L62 78 Q74 62 74 30 Z"/><path d="M100 48 L100 164" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>',
    shorts: '<path d="M58 56 L142 56 L152 140 L108 140 L100 96 L92 140 L48 140 Z"/><path d="M58 66 L142 66" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>',
    tights: '<path d="M70 24 L130 24 L134 90 L124 176 L106 176 L100 76 L94 176 L76 176 L66 90 Z"/><path d="M70 34 L130 34" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>',
    mat: '<rect x="46" y="74" width="92" height="56" rx="6"/><circle cx="142" cy="102" r="28"/><circle cx="142" cy="102" r="12" fill="rgba(255,255,255,.5)"/>',
    bottle: '<rect x="88" y="24" width="24" height="16" rx="3"/><path d="M80 44 L120 44 Q130 56 130 72 L130 164 Q130 174 120 174 L80 174 Q70 174 70 164 L70 72 Q70 56 80 44 Z"/>',
    cap: '<path d="M48 116 Q48 60 104 60 Q150 60 152 110 L176 124 Q150 134 120 122 Q84 112 48 116 Z"/>',
  };
  return (
    '<svg viewBox="0 0 200 200" role="img" aria-label="' + p.name + ' in ' + p.colorName + '">' +
    '<rect width="200" height="200" fill="' + p.color + '" opacity=".13"/>' +
    '<g fill="' + p.color + '">' + (shapes[p.shape] || shapes.tee) + "</g></svg>"
  );
};
