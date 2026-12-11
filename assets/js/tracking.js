/*
 * Nano Motion measurement layer for the OpenAI Pixel.
 *
 * Every Pixel call on the site goes through this file, so there is one place
 * to audit what is sent and one place to change when the plan evolves
 * (new markets, membership events, server-side delivery).
 *
 * Launch plan, five standard events, all using the `contents` data shape:
 *   page_viewed       every page load
 *   contents_viewed   product detail page
 *   items_added       add to cart
 *   checkout_started  checkout page, once per cart
 *   order_created     confirmation page, once per order, event_id = order ID
 *
 * Conventions:
 *   - amount is an integer in minor units (cents); currency comes from NM.config
 *   - contents[].id is the variant ID and matches the product feed
 *   - order value is the merchandise subtotal after discounts, excluding tax
 *     and shipping, so ROAS is not inflated
 *   - customer identifiers are normalized and SHA-256 hashed in the browser;
 *     raw values are never sent or stored
 */
(function () {
  "use strict";
  var NM = (window.NM = window.NM || {});
  var LOG_KEY = "nm_event_log";

  /* ---------- transport ---------- */

  function send(eventName, data, options) {
    data.type = "contents";
    if (typeof window.oaiq === "function") {
      if (options) window.oaiq("measure", eventName, data, options);
      else window.oaiq("measure", eventName, data);
    }
    log({ kind: "event", name: eventName, data: data, options: options || null });
  }

  /* Session log that feeds the on-page inspector (demo aid, not sent anywhere). */
  function log(entry) {
    entry.at = new Date().toISOString();
    entry.page = location.pathname.split("/").pop() || "index.html";
    try {
      var list = JSON.parse(sessionStorage.getItem(LOG_KEY) || "[]");
      list.push(entry);
      sessionStorage.setItem(LOG_KEY, JSON.stringify(list.slice(-60)));
    } catch (e) { /* storage unavailable: measurement still works */ }
    document.dispatchEvent(new CustomEvent("nm:event", { detail: entry }));
  }

  function line(item) {
    return {
      id: item.id,
      name: item.name,
      content_type: "product",
      quantity: item.qty,
      amount: item.price, // price of one unit
      currency: NM.config.currency,
    };
  }

  /* Fire something only once per key (survives reloads and back/forward). */
  function once(key, fn) {
    try {
      if (localStorage.getItem(key)) return false;
      localStorage.setItem(key, "1");
    } catch (e) { /* if storage is blocked, prefer sending over dropping */ }
    fn();
    return true;
  }

  /* ---------- identity: normalize, then hash ---------- */

  var norm = {
    email: function (v) { return v.trim().toLowerCase(); },
    phone: function (v) {
      var d = v.replace(/[\s().\-]/g, "").replace(/^\+/, "").replace(/^0+/, "");
      if (/^\d{10}$/.test(d)) d = "1" + d; // demo store ships in the US: add the calling code
      return /^\d{8,15}$/.test(d) ? d : "";
    },
    name: function (v) { return v.toLowerCase().replace(/[\s!-\/:-@\[-`{-~]/g, ""); },
  };

  function sha256(text) {
    if (!text) return Promise.resolve(undefined);
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map
        .call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); })
        .join("");
    });
  }

  /* raw = { email, phone, firstName, lastName, city, region, postalCode, country } */
  function hashUser(raw) {
    return Promise.all([
      sha256(norm.email(raw.email || "")),
      sha256(norm.phone(raw.phone || "")),
      sha256(norm.name(raw.firstName || "")),
      sha256(norm.name(raw.lastName || "")),
    ]).then(function (h) {
      var user = {
        email_sha256: h[0],
        phone_number_sha256: h[1],
        first_name_sha256: h[2],
        last_name_sha256: h[3],
        country: raw.country || undefined,
        city: raw.city || undefined,
        region: raw.region || undefined,
        postal_code: raw.postalCode || undefined,
      };
      Object.keys(user).forEach(function (k) { if (!user[k]) delete user[k]; });
      return user;
    });
  }

  /* User data is set on init (not on measure) and applies to events after it. */
  function identify(user) {
    if (!user || !Object.keys(user).length) return;
    if (typeof window.oaiq === "function") window.oaiq("init", { user: user });
    log({ kind: "identify", name: "init (user data)", data: { user: user }, options: null });
  }

  /* ---------- the five launch events ---------- */

  NM.track = {
    pageViewed: function (pageId, pageName) {
      send("page_viewed", { contents: [{ id: pageId, name: pageName, content_type: "page" }] });
    },

    productViewed: function (item) {
      send("contents_viewed", {
        contents: [{ id: item.id, name: item.name, content_type: "product", amount: item.price, currency: NM.config.currency }],
      });
    },

    itemsAdded: function (item) {
      send("items_added", {
        amount: item.price * item.qty,
        currency: NM.config.currency,
        contents: [line(item)],
      });
    },

    checkoutStarted: function (cart, subtotal) {
      var fired = once("nm_checkout_sent_" + cart.id, function () {
        send("checkout_started", {
          amount: subtotal,
          currency: NM.config.currency,
          contents: cart.items.map(line),
        });
      });
      if (!fired) log({ kind: "suppressed", name: "checkout_started", data: { reason: "already sent for cart " + cart.id }, options: null });
    },

    orderCreated: function (order) {
      var fired = once("nm_order_sent_" + order.id, function () {
        identify(order.user);
        send(
          "order_created",
          { amount: order.subtotal, currency: order.currency, contents: order.items.map(line) },
          { event_id: order.id } // same ID a server-side event would carry, so the two deduplicate
        );
      });
      if (!fired) log({ kind: "suppressed", name: "order_created", data: { reason: "already sent for order " + order.id }, options: null });
    },
  };

  NM.hashUser = hashUser;
  NM.eventLog = function () {
    try { return JSON.parse(sessionStorage.getItem(LOG_KEY) || "[]"); } catch (e) { return []; }
  };
  NM.clearEventLog = function () { try { sessionStorage.removeItem(LOG_KEY); } catch (e) {} };
})();
