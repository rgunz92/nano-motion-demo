/*
 * Measurement inspector: a demo aid that shows each Pixel call as it happens.
 * It only reads the local event log kept by tracking.js; it sends nothing.
 */
(function () {
  "use strict";
  var OPEN_KEY = "nm_inspector_open";

  function cookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }

  function row(e) {
    var payload = e.kind === "suppressed" ? e.data.reason : JSON.stringify(e.options ? { data: e.data, options: e.options } : e.data, null, 2);
    return (
      '<details class="ins-row ins-' + e.kind + '"><summary><span class="ins-name">' + esc(e.name) + "</span>" +
      '<span class="ins-meta">' + (e.kind === "suppressed" ? "not re-sent · " : "") + esc(e.page) + " · " + e.at.slice(11, 19) + "</span></summary>" +
      "<pre>" + esc(payload) + "</pre></details>"
    );
  }

  function render() {
    var box = document.getElementById("nm-inspector");
    var log = NM.eventLog();
    var open = sessionStorage.getItem(OPEN_KEY) === "1";
    var debug = localStorage.getItem("nm_debug") === "1";
    var click = cookie("__oppref");
    box.className = open ? "open" : "";
    box.innerHTML =
      '<button class="ins-toggle" type="button">Pixel events <b>' + log.filter(function (e) { return e.kind === "event"; }).length + "</b></button>" +
      '<div class="ins-panel"><div class="ins-head"><strong>Measurement inspector</strong><span>Demo aid. Shows what this page hands to the OpenAI Pixel.</span></div>' +
      '<dl class="ins-facts"><dt>Pixel ID</dt><dd>' + esc(window.NM_PIXEL_ID || "") + "</dd>" +
      "<dt>Click ID (__oppref)</dt><dd>" + (click ? esc(click) : "none yet") + "</dd></dl>" +
      '<div class="ins-actions"><button type="button" data-act="click">Simulate ad click</button>' +
      '<button type="button" data-act="debug">Console debug: ' + (debug ? "on" : "off") + "</button>" +
      '<button type="button" data-act="clear">Clear log</button></div>' +
      '<div class="ins-list">' + (log.length ? log.slice().reverse().map(row).join("") : '<p class="ins-empty">No events yet.</p>') + "</div></div>";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var box = document.createElement("aside");
    box.id = "nm-inspector";
    document.body.appendChild(box);
    render();
    setTimeout(render, 1500); // pick up cookies the SDK writes after it loads

    box.addEventListener("click", function (ev) {
      var t = ev.target.closest("button");
      if (!t) return;
      if (t.classList.contains("ins-toggle")) {
        sessionStorage.setItem(OPEN_KEY, sessionStorage.getItem(OPEN_KEY) === "1" ? "0" : "1");
        return render();
      }
      var act = t.getAttribute("data-act");
      if (act === "clear") { NM.clearEventLog(); render(); }
      if (act === "debug") {
        localStorage.setItem("nm_debug", localStorage.getItem("nm_debug") === "1" ? "0" : "1");
        location.reload();
      }
      if (act === "click") {
        // Mimics the landing URL an ad click produces: the Pixel reads `oppref` and stores it.
        var u = new URL(location.href);
        u.searchParams.set("oppref", "demo_click_" + Date.now().toString(36));
        location.href = u.toString();
      }
    });
  });

  document.addEventListener("nm:event", function () {
    if (document.getElementById("nm-inspector")) render();
  });
})();
