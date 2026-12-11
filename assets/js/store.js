/* Cart, order storage and shared page chrome. No measurement logic lives here. */
(function () {
  "use strict";
  var NM = (window.NM = window.NM || {});
  var CART_KEY = "nm_cart";

  function newId(prefix) {
    return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  }

  NM.cart = {
    get: function () {
      try {
        var c = JSON.parse(localStorage.getItem(CART_KEY) || "null");
        if (c && c.items) return c;
      } catch (e) {}
      return { id: newId("C-"), items: [], promo: null };
    },
    save: function (c) {
      localStorage.setItem(CART_KEY, JSON.stringify(c));
      NM.renderCartCount();
    },
    add: function (item) {
      var c = NM.cart.get();
      var existing = c.items.find(function (i) { return i.id === item.id; });
      if (existing) existing.qty += item.qty;
      else c.items.push(item);
      NM.cart.save(c);
    },
    setQty: function (id, qty) {
      var c = NM.cart.get();
      c.items = c.items
        .map(function (i) { if (i.id === id) i.qty = qty; return i; })
        .filter(function (i) { return i.qty > 0; });
      NM.cart.save(c);
    },
    clear: function () { localStorage.removeItem(CART_KEY); NM.renderCartCount(); },
    count: function () { return NM.cart.get().items.reduce(function (n, i) { return n + i.qty; }, 0); },
    totals: function (c) {
      c = c || NM.cart.get();
      var merchandise = c.items.reduce(function (n, i) { return n + i.price * i.qty; }, 0);
      var rate = c.promo && NM.config.promos[c.promo] ? NM.config.promos[c.promo] : 0;
      var discount = Math.round(merchandise * rate);
      var subtotal = merchandise - discount; // the value reported to the Pixel
      var shipping = subtotal === 0 || subtotal >= NM.config.freeShippingOver ? 0 : NM.config.shippingFlat;
      var tax = Math.round(subtotal * NM.config.taxRate);
      return { merchandise: merchandise, discount: discount, subtotal: subtotal, shipping: shipping, tax: tax, total: subtotal + shipping + tax };
    },
  };

  NM.orders = {
    create: function (cart, user) {
      var t = NM.cart.totals(cart);
      var order = {
        id: newId("NM-"),
        items: cart.items,
        currency: NM.config.currency,
        subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, tax: t.tax, total: t.total,
        user: user, // hashed identifiers plus coarse location only
      };
      localStorage.setItem("nm_order_" + order.id, JSON.stringify(order));
      return order;
    },
    get: function (id) {
      try { return JSON.parse(localStorage.getItem("nm_order_" + id) || "null"); } catch (e) { return null; }
    },
  };

  NM.param = function (name) { return new URLSearchParams(location.search).get(name); };

  NM.itemFrom = function (p, size, qty) {
    return { id: NM.variantId(p.sku, size), sku: p.sku, name: p.name, size: size, price: p.price, qty: qty || 1 };
  };

  NM.card = function (p) {
    return (
      '<a class="card" href="product.html?sku=' + p.sku + '">' +
      '<div class="card-art">' + NM.art(p) + "</div>" +
      '<div class="card-body"><span class="card-name">' + p.name + "</span>" +
      '<span class="card-meta">' + p.colorName + '</span><span class="card-price">' + NM.money(p.price) + "</span></div></a>"
    );
  };

  NM.renderCartCount = function () {
    var el = document.querySelector("[data-cart-count]");
    if (el) el.textContent = NM.cart.count();
  };

  NM.chrome = function () {
    var nav = NM.categories.map(function (c) { return '<a href="shop.html?category=' + c.id + '">' + c.name + "</a>"; }).join("");
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<div class="promo-bar">Free shipping over $100 · Code MOTION10 for 10% off your first order</div>' +
      '<header class="site-header"><a class="logo" href="index.html">NANO<span>MOTION</span></a>' +
      '<nav class="site-nav">' + nav + "</nav>" +
      '<a class="cart-link" href="cart.html">Cart <span data-cart-count>0</span></a></header>'
    );
    document.body.insertAdjacentHTML(
      "beforeend",
      '<footer class="site-footer"><div><strong>NANO MOTION</strong><p>Premium activewear for running, training and everything after.</p></div>' +
      '<div><p>Nano Motion is a fictional brand. This site is a measurement demo: no payment is taken and no order is shipped.</p></div></footer>'
    );
    NM.renderCartCount();
  };
})();
