(function () {
  var SITE = window.SITE || {};
  var WA = SITE.whatsapp || "919146915505";
  var CATS = ["Civil", "Plumbing", "Fabrication", "Sanitaryware"];
  var CAT_TEXT = {
    Civil: "Cement, steel, AAC blocks, waterproofing, hardware and tools.",
    Plumbing: "CPVC, UPVC and SWR pipes, fittings, water tanks and garden pipes.",
    Fabrication: "Paint, screws, fasteners and fabrication hardware.",
    Sanitaryware: "Bath and sanitary fittings for the finishing stage."
  };
  var PAGE = 24;
  var items = [];
  var state = { cat: "All", sub: "", q: "", shown: PAGE };
  var enq = {};

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function key(it) { return it.c + "|" + it.s + "|" + it.n; }
  function money(r) { return "\u20B9" + Number(r.toFixed(2)).toLocaleString("en-IN"); }
  function rateText(it) { return it.r > 0 ? money(it.r) + " / " + it.u : "Ask for rate"; }

  var IMG_BASE = "images/items/";
  var SUB_IMG = {
    "Civil|Cement": "cement.jpg",
    "Civil|Steel": "steel.jpg",
    "Civil|AAC Block": "aac.jpg",
    "Civil|Cement Products": "cement-products.svg",
    "Civil|Hardware": "hardware.svg",
    "Civil|Tools": "tools.svg",
    "Civil|Waterproofing": "waterproofing.jpg",
    "Civil|Lime Plaster (Sanla)": "cement.jpg",
    "Fabrication|Paint": "paint.jpg",
    "Fabrication|Hardware": "hardware.svg",
    "Plumbing|CPVC": "cpvc.svg",
    "Plumbing|UPVC": "pipe.jpg",
    "Plumbing|SWR": "pipe.jpg",
    "Plumbing|Eco Drain": "pipe.jpg",
    "Plumbing|Water Tank": "tank.jpg",
    "Plumbing|Garden Pipe": "garden-pipe.jpg",
    "Plumbing|Manhole Cover": "manhole-cover.jpg",
    "Plumbing|Sanitary & Bath Fittings": "bath-fittings.svg",
    "Plumbing|Hardware": "hardware.svg",
    "Plumbing|Other": "bath-fittings.svg",
    "Sanitaryware|Building Materials": "manhole-cover.jpg",
    "Sanitaryware|Sanitaryware": "commode.jpg"
  };
  function safeImgUrl(u) {
    var s = String(u || "").trim();
    if (!s) return "";
    if (/^(https?:\/\/|\.?\.?\/?images\/)/i.test(s)) return s;
    if (/^[a-z0-9._\-\/]+\.(jpg|jpeg|png|webp|svg|gif)$/i.test(s)) return s;
    return "";
  }
  function defaultItemImg(it) {
    var n = (it.n || "").toLowerCase();
    if (/chemical|soln|sol tin|solvent|lubricant|m-seal|fixit|pidicrete|pidiproof|ezyseal|adhesive/.test(n)) return IMG_BASE + "solution.svg";
    if (/khile|binding wire|fastner|bolt|screw|clip|hossnipple/.test(n)) return IMG_BASE + "hardware.svg";
    if (/shower|mixer|cock|faucet|tap\b/.test(n) && !/taplon/.test(n)) return IMG_BASE + "bath-fittings.svg";
    if (/zakan|manhole|chember/.test(n)) return IMG_BASE + "manhole-cover.jpg";
    if (/water tank|tank\b/.test(n)) return IMG_BASE + "tank.jpg";
    if (/commod|basin|orisa|toilet|flush tank|seat cover/.test(n)) return IMG_BASE + "commode.jpg";
    var k = it.c + "|" + it.s;
    return IMG_BASE + (SUB_IMG[k] || "cement.jpg");
  }
  function itemThumb(it, small) {
    var img = el("img", "item-thumb" + (small ? " sm" : ""));
    var fallback = defaultItemImg(it);
    var src = safeImgUrl(it.img) || fallback;
    img.src = src;
    img.alt = "";
    img.width = small ? 40 : 52;
    img.height = small ? 40 : 52;
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = function () {
      img.onerror = null;
      if (img.src !== fallback) img.src = fallback;
    };
    return img;
  }

  // ---------- loading ----------
  function parseCSV(text) {
    var rows = [], row = [], cur = "", q = false, i, ch;
    text = text.replace(/^\uFEFF/, "");
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cur); cur = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else cur += ch;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function fromSheet(text) {
    var rows = parseCSV(text), head = rows.shift().map(function (h) { return h.trim().toLowerCase(); });
    var ci = head.indexOf("category"), si = head.indexOf("sub-category"), ni = head.indexOf("item"),
        ui = head.indexOf("unit"), ri = head.indexOf("rate"),
        pi = -1, ii = -1;
    ["prev rate", "previous rate", "prev", "old rate", "last rate", "yesterday rate"].some(function (label) {
      var idx = head.indexOf(label);
      if (idx >= 0) { pi = idx; return true; }
      return false;
    });
    ["image", "photo", "img", "image url", "photo url"].some(function (label) {
      var idx = head.indexOf(label);
      if (idx >= 0) { ii = idx; return true; }
      return false;
    });
    if (ci < 0 || ni < 0 || ri < 0) throw new Error("Sheet columns not found");
    var out = [];
    rows.forEach(function (r) {
      var n = (r[ni] || "").trim(), c = (r[ci] || "").trim();
      if (!n || CATS.indexOf(c) < 0) return;
      var rate = parseFloat(String(r[ri] || "").replace(/[^0-9.]/g, ""));
      var prev = pi >= 0 ? parseFloat(String(r[pi] || "").replace(/[^0-9.]/g, "")) : NaN;
      var img = ii >= 0 ? safeImgUrl(r[ii]) : "";
      var rowObj = { c: c, s: (r[si] || "").trim() || "Other", n: n, u: (r[ui] || "").trim() || "Nos", r: isNaN(rate) ? 0 : rate };
      if (!isNaN(prev) && prev > 0) rowObj.p = prev;
      if (img) rowObj.img = img;
      out.push(rowObj);
    });
    if (!out.length) throw new Error("Sheet is empty");
    return out;
  }
  function load() {
    var url = (SITE.sheetCsvUrl || "").trim();
    if (!url) { return Promise.resolve({ list: window.ITEMS || [], live: false }); }
    var sep = url.indexOf("?") >= 0 ? "&" : "?";
    return fetch(url + sep + "t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function (t) { return { list: fromSheet(t), live: true }; })
      .catch(function () { return { list: window.ITEMS || [], live: false }; });
  }

  // ---------- list ----------
  function filtered() {
    var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter(function (it) {
      if (state.cat !== "All" && it.c !== state.cat) return false;
      if (state.sub && it.s !== state.sub) return false;
      if (!words.length) return true;
      var hay = (it.n + " " + it.s + " " + it.c).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
  }
  function renderSubs() {
    var sel = $("subSel"), seen = {}, subs = [];
    items.forEach(function (it) {
      if ((state.cat === "All" || it.c === state.cat) && !seen[it.s]) { seen[it.s] = 1; subs.push(it.s); }
    });
    subs.sort();
    sel.textContent = "";
    var o = el("option", "", "All sub-categories"); o.value = ""; sel.appendChild(o);
    subs.forEach(function (s) { var op = el("option", "", s); op.value = s; sel.appendChild(op); });
    sel.value = subs.indexOf(state.sub) >= 0 ? state.sub : "";
    state.sub = sel.value;
  }
  function renderChips() {
    var box = $("chips"); box.textContent = "";
    var defs = [
      { label: "All", cat: "All", sub: "" },
      { label: "Cement", cat: "Civil", sub: "Cement" },
      { label: "Steel", cat: "Civil", sub: "Steel" },
      { label: "Civil", cat: "Civil", sub: "" },
      { label: "Plumbing", cat: "Plumbing", sub: "" },
      { label: "Fabrication", cat: "Fabrication", sub: "" },
      { label: "Sanitaryware", cat: "Sanitaryware", sub: "" }
    ];
    defs.forEach(function (d) {
      var active = d.sub
        ? (state.cat === d.cat && state.sub === d.sub)
        : (d.cat === "Civil"
          ? (state.cat === "Civil" && state.sub !== "Cement" && state.sub !== "Steel")
          : (state.cat === d.cat));
      var b = el("button", "chip", d.label); b.type = "button"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", active ? "true" : "false");
      b.addEventListener("click", function () {
        state.cat = d.cat; state.sub = d.sub; state.shown = PAGE;
        renderSubs(); renderChips(); renderList();
      });
      box.appendChild(b);
    });
  }
  var TANK_SIZES = [500, 1000, 1500, 2000];
  var STEEL_MIN_KG = { "6": 2.5, "8": 4.5, "10": 7, "12": 10.5, "16": 18.5, "20": 29, "25": 45 };
  function qtyRule(it) {
    var name = it ? (it.n || "").trim() : "";
    var cat = it ? (it.c || "").trim().toLowerCase() : "";
    var sub = it ? (it.s || "").trim().toLowerCase() : "";
    if (cat === "plumbing" && sub === "water tank") {
      return { min: 500, max: 2000, intOnly: true, choices: TANK_SIZES };
    }
    if (/cement\s*(per|in)\s*kg/i.test(name)) {
      return { min: 1, max: 10, intOnly: true };
    }
    if (cat === "civil" && sub === "steel") {
      var sm = name.match(/(?:^|\D)(6|8|10|12|16|20|25)\s*mm/i);
      var smin = sm ? STEEL_MIN_KG[sm[1]] : 1;
      return { min: smin, max: Infinity, intOnly: false };
    }
    return { min: 1, max: Infinity, intOnly: true };
  }
  function normQty(val, it) {
    var rule = qtyRule(it);
    var v = parseFloat(val);
    if (rule.choices) {
      if (isNaN(v)) return rule.choices[0];
      if (rule.choices.indexOf(v) >= 0) return v;
      var best = rule.choices[0], bestDiff = Math.abs(v - best);
      rule.choices.forEach(function (c) {
        var d = Math.abs(v - c);
        if (d < bestDiff) { best = c; bestDiff = d; }
      });
      return best;
    }
    if (isNaN(v) || v < rule.min) return rule.min;
    if (rule.intOnly) v = Math.floor(v);
    if (v < rule.min) return rule.min;
    if (v > rule.max) return rule.max;
    return rule.intOnly ? v : Math.round(v * 100) / 100;
  }
  function makeStepper(it, opts) {
    opts = opts || {};
    var k = key(it);
    var rule = qtyRule(it);
    if (rule.choices) {
      var wrap = el("div", "tank-pick");
      var sel = el("select", "tank-sel");
      sel.setAttribute("aria-label", "Select tank capacity in litres for " + it.n);
      rule.choices.forEach(function (c) {
        var txt = c + " L" + (it.r > 0 ? " (" + money(c * it.r) + ")" : "");
        var op = el("option", "", txt);
        op.value = String(c);
        sel.appendChild(op);
      });
      sel.value = String(normQty(enq[k] ? enq[k].qty : rule.choices[0], it));
      sel.addEventListener("change", function () {
        enq[k].qty = String(normQty(sel.value, it));
        saveEnq();
        if (opts.onChange) opts.onChange();
      });
      wrap.appendChild(sel);
      if (!opts.lockMin) {
        var rm = el("button", "tank-rm", "\u2715");
        rm.type = "button";
        rm.setAttribute("aria-label", "Remove " + it.n);
        rm.title = "Remove";
        rm.addEventListener("click", function () {
          delete enq[k];
          saveEnq();
          if (opts.onRemove) opts.onRemove();
        });
        wrap.appendChild(rm);
      }
      return wrap;
    }
    var box = el("div", "qty-box");
    var minus = el("button", "qty-btn", "\u2212"); minus.type = "button";
    minus.setAttribute("aria-label", "Decrease quantity for " + it.n);
    var inp = el("input", "qty-val");
    inp.type = "number";
    inp.min = String(rule.min);
    if (isFinite(rule.max)) inp.max = String(rule.max);
    inp.step = rule.intOnly ? "1" : "any";
    inp.inputMode = rule.intOnly ? "numeric" : "decimal";
    inp.value = String(normQty(enq[k] ? enq[k].qty : rule.min, it));
    inp.setAttribute("aria-label", "Quantity in " + it.u + " for " + it.n);
    var plus = el("button", "qty-btn", "+"); plus.type = "button";
    plus.setAttribute("aria-label", "Increase quantity for " + it.n);

    function syncBounds() {
      var cur = normQty(inp.value, it);
      if (opts.lockMin) minus.disabled = cur <= rule.min;
      if (isFinite(rule.max)) plus.disabled = cur >= rule.max;
    }
    function setVal(v) {
      var n = normQty(v, it);
      enq[k].qty = String(n);
      inp.value = String(n);
      syncBounds();
      saveEnq();
      if (opts.onChange) opts.onChange();
    }
    minus.addEventListener("click", function () {
      var cur = normQty(enq[k] ? enq[k].qty : rule.min, it);
      if (cur <= rule.min) {
        if (!opts.lockMin) {
          delete enq[k];
          saveEnq();
          if (opts.onRemove) opts.onRemove();
        }
        return;
      }
      setVal(cur - 1);
    });
    plus.addEventListener("click", function () {
      var cur = normQty(enq[k] ? enq[k].qty : rule.min, it);
      if (cur >= rule.max) return;
      setVal(cur + 1);
    });
    if (rule.intOnly) {
      inp.addEventListener("keydown", function (e) {
        if (e.key === "." || e.key === "," || e.key === "e" || e.key === "E" || e.key === "+" || e.key === "-") {
          e.preventDefault();
        }
      });
    }
    inp.addEventListener("input", function () {
      var raw = inp.value.trim();
      if (rule.intOnly && /[^0-9]/.test(raw)) {
        raw = raw.replace(/[^0-9]/g, "");
        inp.value = raw;
      }
      var v = parseFloat(raw);
      if (raw !== "" && !isNaN(v) && v >= rule.min) {
        if (v > rule.max) {
          v = rule.max;
          inp.value = String(v);
        }
        enq[k].qty = String(rule.intOnly ? Math.floor(v) : Math.round(v * 100) / 100);
        syncBounds();
        saveEnq();
        if (opts.onInput) opts.onInput();
      }
    });
    inp.addEventListener("blur", function () { setVal(inp.value); });
    inp.addEventListener("change", function () { setVal(inp.value); });
    syncBounds();
    box.appendChild(minus); box.appendChild(inp); box.appendChild(plus);
    return box;
  }
  function renderList() {
    var list = filtered(), box = $("list");
    box.textContent = "";
    var qTxt = state.q.trim();
    $("count").textContent = list.length + (list.length === 1 ? " item" : " items") + (qTxt ? ' for "' + qTxt + '"' : "");
    if (!list.length) {
      box.appendChild(el("div", "empty", "No items found. Try a shorter word, or send us your requirement on WhatsApp."));
      $("moreBtn").hidden = true;
      return;
    }
    list.slice(0, state.shown).forEach(function (it) {
      var card = el("article", "pcard");
      var imgWrap = el("div", "pcard-img");
      imgWrap.setAttribute("role", "button");
      imgWrap.setAttribute("tabindex", "0");
      imgWrap.setAttribute("aria-label", "View details for " + it.n);
      var img = itemThumb(it, false);
      img.className = "";
      img.width = 200;
      img.height = 200;
      imgWrap.appendChild(img);
      imgWrap.addEventListener("click", function () { openPdp(it); });
      imgWrap.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPdp(it); } });
      card.appendChild(imgWrap);

      var pr = el("div", "pcard-price");
      pr.appendChild(el("b", it.r > 0 ? "" : "ask", rateText(it)));
      if (it.r > 0) pr.appendChild(el("span", "pcard-gst", "(Excl. GST)"));
      card.appendChild(pr);

      var nmEl = el("div", "pcard-name", it.n);
      nmEl.addEventListener("click", function () { openPdp(it); });
      card.appendChild(nmEl);
      card.appendChild(el("div", "pcard-sub", it.s));

      var ad = el("div", "ad");
      function paint() {
        ad.textContent = "";
        var k = key(it);
        if (enq[k]) {
          ad.appendChild(makeStepper(it, {
            lockMin: false,
            onChange: function () { renderEnq(); },
            onInput: function () { $("sendWa").href = waLink(message()); },
            onRemove: function () { paint(); renderEnq(); }
          }));
        } else {
          var b = el("button", "add", "Add to enquiry"); b.type = "button";
          b.setAttribute("aria-pressed", "false");
          b.addEventListener("click", function () {
            enq[k] = { it: it, qty: String(qtyRule(it).min) };
            paint(); saveEnq(); renderEnq();
          });
          ad.appendChild(b);
        }
      }
      paint();
      card.appendChild(ad);
      box.appendChild(card);
    });
    $("moreBtn").hidden = list.length <= state.shown;
  }
  function renderCards() {
    var box = $("catCards"); box.textContent = "";
    CATS.forEach(function (c) {
      var n = items.filter(function (i) { return i.c === c; }).length;
      var b = el("button", "card"); b.type = "button";
      b.appendChild(el("h3", "", c)); b.appendChild(el("p", "", CAT_TEXT[c])); b.appendChild(el("div", "n", n + " items"));
      b.addEventListener("click", function () {
        state.cat = c; state.sub = ""; state.q = ""; $("q").value = ""; state.shown = PAGE;
        renderSubs(); renderChips(); renderList();
        $("rates").scrollIntoView({ behavior: "smooth" });
      });
      box.appendChild(b);
    });
    $("catIntro").textContent = "Browse " + items.length + " items in four categories.";
  }

  // ---------- enquiry ----------
  function saveEnq() {
    try {
      var slim = {}; Object.keys(enq).forEach(function (k) { slim[k] = enq[k].qty; });
      localStorage.setItem("salunke_enq", JSON.stringify(slim));
    } catch (e) {}
  }
  function loadEnq() {
    try {
      var s = JSON.parse(localStorage.getItem("salunke_enq") || "{}"), map = {};
      items.forEach(function (it) { map[key(it)] = it; });
      Object.keys(s).forEach(function (k) { if (map[k]) enq[k] = { it: map[k], qty: String(normQty(s[k], map[k])) }; });
    } catch (e) {}
  }
  function message() {
    var lines = ["Hello Salunke Traders, I would like to enquire about:"], i = 0;
    Object.keys(enq).forEach(function (k) {
      var e = enq[k]; i++;
      lines.push(i + ". " + e.it.n + (e.qty ? " - " + e.qty + " " + e.it.u : "") + (e.it.r > 0 ? " (" + money(e.it.r) + "/" + e.it.u + ")" : ""));
    });
    var nm = $("custName").value.trim(), ar = $("custArea").value.trim();
    if (nm) lines.push("Name: " + nm);
    if (ar) lines.push("Delivery area: " + ar);
    return lines.join("\n");
  }
  function waLink(text) { return "https://wa.me/" + WA + (text ? "?text=" + encodeURIComponent(text) : ""); }
  var SUGGEST_RULES = [
    {
      match: function (it) { return it.c === "Civil" && it.s === "Cement"; },
      names: ["Binding wire", '2.5" khile', '3" khile', "10 mm steel", "12 mm steel", "8 mm steel"]
    },
    {
      match: function (it) { return it.s === "AAC Block" && !/chem/i.test(it.n); },
      names: ["AAC Block chemical 40kg"]
    },
    {
      match: function (it) { return it.c === "Civil" && it.s === "Steel"; },
      names: ["Binding wire", '2.5" khile', '3" khile']
    },
    {
      match: function (it) { return it.c === "Plumbing" && it.s === "CPVC"; },
      names: ["118ml easy fix c sol tin", "118ml c soln solvaso", "59ml easy fix C soln tin", "Taplon tape"]
    },
    {
      match: function (it) { return it.c === "Plumbing" && it.s === "UPVC"; },
      names: ["118ml u soln solvaso", "Paras 120ml easy fix u soln tin", "59ml easy fix U soln tin", "Taplon tape"]
    },
    {
      match: function (it) { return it.c === "Plumbing" && it.s === "SWR"; },
      names: ["Paras swr lubricant 250gm", "118ml u soln solvaso"]
    },
    {
      match: function (it) { return it.c === "Plumbing" && !/sol|taplon|lubricant/i.test(it.n); },
      names: ["118ml easy fix c sol tin", "118ml u soln solvaso", "Taplon tape", "Commod floor mount wh cava", "14 x 11 basin white", '4" ss shower', "Flush tank p b captain"]
    }
  ];
  function getSuggestions() {
    var keys = Object.keys(enq);
    if (!keys.length) return [];
    var byName = {};
    items.forEach(function (it) {
      var nm = it.n.trim().toLowerCase();
      if (!byName[nm]) byName[nm] = it;
    });
    var seen = {}, out = [];
    function pushName(name) {
      var it = byName[name.trim().toLowerCase()];
      if (!it) return;
      var k = key(it);
      if (enq[k] || seen[k]) return;
      seen[k] = 1;
      out.push(it);
    }
    SUGGEST_RULES.forEach(function (rule) {
      var hit = keys.some(function (k) { return rule.match(enq[k].it); });
      if (hit) rule.names.forEach(pushName);
    });
    return out.slice(0, 6);
  }
  function renderEnq() {
    var keys = Object.keys(enq), n = keys.length;
    $("enqBar").hidden = n === 0 || !$("drawer").hidden;
    var barOpen = !$("enqBar").hidden;
    document.body.classList.toggle("has-enq", barOpen);
    if (barOpen) {
      document.body.style.setProperty("--enq-h", $("enqBar").offsetHeight + "px");
    } else {
      document.body.style.removeProperty("--enq-h");
    }
    $("enqCount").textContent = n + (n === 1 ? " item" : " items") + " in your enquiry";
    var box = $("enqList"); box.textContent = "";
    if (!n) box.appendChild(el("p", "empty", "Your enquiry is empty."));
    keys.forEach(function (k) {
      var e = enq[k], row = el("div", "eitem"), t = el("div", "eitem-info"), tx = el("div");
      tx.appendChild(el("b", "", e.it.n)); tx.appendChild(el("small", "", rateText(e.it)));
      t.appendChild(itemThumb(e.it, true)); t.appendChild(tx);
      var q = makeStepper(e.it, {
        lockMin: true,
        onChange: function () { $("sendWa").href = waLink(message()); renderList(); },
        onInput: function () { $("sendWa").href = waLink(message()); }
      });
      var rm = el("button", "rm", "Remove"); rm.type = "button";
      rm.addEventListener("click", function () { delete enq[k]; saveEnq(); renderEnq(); renderList(); if (pdpItem) paintPdpCta(pdpItem); if (!Object.keys(enq).length) closeDrawer(); });
      row.appendChild(t); row.appendChild(q); row.appendChild(rm); box.appendChild(row);
    });
    var suggs = getSuggestions();
    if (suggs.length) {
      var sbox = el("div", "sugg-box");
      sbox.appendChild(el("p", "sugg-title", "You may also need"));
      var slist = el("div", "sugg-list");
      suggs.forEach(function (it) {
        var card = el("div", "sugg-item");
        var meta = el("div", "sugg-meta"), mtx = el("div");
        mtx.appendChild(el("b", "", it.n));
        mtx.appendChild(el("small", "", rateText(it)));
        meta.appendChild(itemThumb(it, true));
        meta.appendChild(mtx);
        var btn = el("button", "sugg-add", "+ Add"); btn.type = "button";
        btn.setAttribute("aria-label", "Add " + it.n + " to enquiry");
        btn.addEventListener("click", function () {
          enq[key(it)] = { it: it, qty: String(qtyRule(it).min) };
          saveEnq(); renderEnq(); renderList();
        });
        card.appendChild(meta); card.appendChild(btn); slist.appendChild(card);
      });
      sbox.appendChild(slist);
      box.appendChild(sbox);
    }
    $("sendWa").href = waLink(message());
    syncChatBtns();
  }
  function syncChatBtns() {
    var box = $("chatMsgs");
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll(".c-add[data-k]"), function (b) {
      var on = !!enq[b.getAttribute("data-k")];
      b.textContent = on ? "Remove" : "+ Add";
      b.className = "c-add" + (on ? " on" : "");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function openDrawer() { closeChat(); $("drawer").hidden = false; $("drawerBack").hidden = false; $("enqBar").hidden = true; document.body.classList.remove("has-enq"); renderEnq(); $("drawerClose").focus(); }
  function closeDrawer() { $("drawer").hidden = true; $("drawerBack").hidden = true; renderEnq(); }


  // ---------- product detail view (single reusable template) ----------
  var pdpItem = null, pdpScrollY = 0;
  function getRelatedFor(it) {
    var byName = {};
    items.forEach(function (x) { var nm = x.n.trim().toLowerCase(); if (!byName[nm]) byName[nm] = x; });
    var seen = {}, out = [];
    seen[key(it)] = 1;
    function pushName(name) {
      var x = byName[name.trim().toLowerCase()];
      if (!x) return;
      var k = key(x);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(x);
    }
    SUGGEST_RULES.forEach(function (rule) {
      if (rule.match(it)) rule.names.forEach(pushName);
    });
    if (out.length < 4) {
      items.forEach(function (x) {
        if (out.length >= 4) return;
        if (x.c === it.c && x.s === it.s && x.r > 0 && !seen[key(x)]) {
          seen[key(x)] = 1;
          out.push(x);
        }
      });
    }
    return out.slice(0, 4);
  }
  function paintPdpCta(it) {
    var cta = $("pdpCta");
    if (!cta) return;
    cta.textContent = "";
    var k = key(it);
    if (enq[k]) {
      cta.appendChild(makeStepper(it, {
        lockMin: false,
        onChange: function () { renderEnq(); renderList(); },
        onInput: function () { $("sendWa").href = waLink(message()); },
        onRemove: function () { paintPdpCta(it); renderEnq(); renderList(); }
      }));
    } else {
      var b = el("button", "add", "Add to enquiry"); b.type = "button";
      b.addEventListener("click", function () {
        enq[k] = { it: it, qty: String(qtyRule(it).min) };
        saveEnq(); paintPdpCta(it); renderEnq(); renderList();
      });
      cta.appendChild(b);
    }
    var rule = qtyRule(it);
    if (rule.choices) {
      var thint = el("small", "", "Available sizes: " + rule.choices.join(" / ") + " L");
      thint.style.cssText = "display:block;margin-top:6px;color:#475569;font-size:12px;font-weight:600";
      cta.appendChild(thint);
    } else if (isFinite(rule.max)) {
      var hint = el("small", "", "Min " + rule.min + ", max " + rule.max + " (whole numbers only)");
      hint.style.cssText = "display:block;margin-top:6px;color:#475569;font-size:12px;font-weight:600";
      cta.appendChild(hint);
    } else if (!rule.intOnly && rule.min > 1) {
      var shint = el("small", "", "Min " + rule.min + " " + it.u + " (decimals allowed)");
      shint.style.cssText = "display:block;margin-top:6px;color:#475569;font-size:12px;font-weight:600";
      cta.appendChild(shint);
    }
  }
  function openPdp(it, fromHash) {
    if (!it || !$("pdp")) return;
    if (!pdpItem) pdpScrollY = window.scrollY || window.pageYOffset || 0;
    pdpItem = it;
    closeMenu(); closeChat();
    if (!$("drawer").hidden) closeDrawer();

    // Breadcrumb
    var cr = $("pdpCrumb"); cr.textContent = "";
    var homeB = el("button", "", "Home"); homeB.type = "button";
    homeB.addEventListener("click", function () { closePdp(false); });
    cr.appendChild(homeB);
    cr.appendChild(el("span", "", "\u203A"));
    var catB = el("button", "", it.c); catB.type = "button";
    catB.addEventListener("click", function () { closePdp(true); showRates(it.c, ""); });
    cr.appendChild(catB);
    cr.appendChild(el("span", "", "\u203A"));
    var subB = el("button", "", it.s); subB.type = "button";
    subB.addEventListener("click", function () { closePdp(true); showRates(it.c, it.s); });
    cr.appendChild(subB);

    // Image
    var box = $("pdpImgBox"); box.textContent = "";
    var im = itemThumb(it, false);
    im.className = "";
    im.width = 360; im.height = 360;
    im.loading = "eager";
    box.appendChild(im);

    // Details
    $("pdpTitle").textContent = it.n;
    var pr = $("pdpRate");
    pr.textContent = rateText(it);
    pr.className = it.r > 0 ? "" : "ask";
    $("pdpGst").hidden = !(it.r > 0);
    paintPdpCta(it);
    $("pdpWa").href = waLink("Hello Salunke Traders, I would like to enquire about: " + it.n + (it.r > 0 ? " (" + money(it.r) + "/" + it.u + ", excl. GST)" : ""));

    var meta = $("pdpMeta"); meta.textContent = "";
    [["Category", it.c], ["Sub-category", it.s], ["Unit", it.u], ["Delivery", "Ahilyanagar only"]].forEach(function (pair) {
      meta.appendChild(el("dt", "", pair[0]));
      meta.appendChild(el("dd", "", pair[1]));
    });

    // Related items
    var rel = getRelatedFor(it), rWrap = $("pdpRel"), rGrid = $("pdpRelGrid");
    rGrid.textContent = "";
    if (rel.length) {
      rel.forEach(function (x) {
        var c = el("article", "pcard");
        var iw = el("div", "pcard-img");
        var xi = itemThumb(x, false); xi.className = ""; xi.width = 200; xi.height = 200;
        iw.appendChild(xi);
        iw.addEventListener("click", function () { openPdp(x); });
        c.appendChild(iw);
        var xp = el("div", "pcard-price");
        xp.appendChild(el("b", x.r > 0 ? "" : "ask", rateText(x)));
        if (x.r > 0) xp.appendChild(el("span", "pcard-gst", "(Excl. GST)"));
        c.appendChild(xp);
        var xn = el("div", "pcard-name", x.n);
        xn.addEventListener("click", function () { openPdp(x); });
        c.appendChild(xn);
        var ad = el("div", "ad");
        function pRel() {
          ad.textContent = "";
          var rk = key(x);
          if (enq[rk]) {
            ad.appendChild(makeStepper(x, {
              lockMin: false,
              onChange: function () { renderEnq(); renderList(); if (pdpItem) paintPdpCta(pdpItem); },
              onInput: function () { $("sendWa").href = waLink(message()); },
              onRemove: function () { pRel(); renderEnq(); renderList(); }
            }));
          } else {
            var b = el("button", "add", "Add to enquiry"); b.type = "button";
            b.addEventListener("click", function () { enq[rk] = { it: x, qty: String(qtyRule(x).min) }; saveEnq(); pRel(); renderEnq(); renderList(); });
            ad.appendChild(b);
          }
        }
        pRel();
        c.appendChild(ad);
        rGrid.appendChild(c);
      });
      rWrap.hidden = false;
    } else {
      rWrap.hidden = true;
    }

    document.body.classList.add("pdp-open");
    $("pdp").hidden = false;
    if (!fromHash) {
      var hash = "#product=" + encodeURIComponent(key(it));
      if (location.hash !== hash) history.pushState({ pdp: key(it) }, "", hash);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function closePdp(skipScroll) {
    if (!pdpItem && $("pdp").hidden) return;
    pdpItem = null;
    $("pdp").hidden = true;
    document.body.classList.remove("pdp-open");
    if (/^#product=/.test(location.hash)) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    if (!skipScroll) window.scrollTo({ top: pdpScrollY || 0, behavior: "auto" });
  }
  function checkPdpHash() {
    var m = location.hash.match(/^#product=(.+)$/);
    if (!m) { if (pdpItem) closePdp(false); return; }
    var k = "";
    try { k = decodeURIComponent(m[1]); } catch (e) { return; }
    var found = items.find(function (x) { return key(x) === k; });
    if (found) openPdp(found, true);
  }

  // ---------- go to rates with a filter ----------
  function showRates(cat, sub, q) {
    closePdp(true);
    state.cat = cat || "All"; state.sub = sub || ""; state.q = q || ""; state.shown = PAGE;
    $("q").value = state.q;
    renderSubs();
    var sel = $("subSel"); if (state.sub && sel.value !== state.sub) { state.sub = ""; }
    renderChips(); renderList();
    var target = $("rates");
    target.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" });
  }
  function reduceMotion() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  // ---------- category bar ----------
  var openBtn = null;
  function subsOf(cat) {
    var m = {};
    items.forEach(function (it) { if (it.c === cat) m[it.s] = (m[it.s] || 0) + 1; });
    return Object.keys(m).sort().map(function (k) { return { s: k, n: m[k] }; });
  }
  function closeMenu() {
    var p = $("ddPanel"); p.hidden = true; p.textContent = "";
    if (openBtn) { openBtn.setAttribute("aria-expanded", "false"); openBtn = null; }
  }
  function ddItem(label, count, fn) {
    var b = el("button", "dd-i"); b.type = "button";
    b.appendChild(el("span", "", label));
    if (count != null) b.appendChild(el("small", "", String(count)));
    b.addEventListener("click", function () { closeMenu(); fn(); });
    return b;
  }
  function catColumn(cat) {
    var col = el("div", "dd-col"), total = items.filter(function (i) { return i.c === cat; }).length;
    var h = el("button", "dd-h", cat + " (" + total + ")"); h.type = "button";
    h.addEventListener("click", function () { closeMenu(); showRates(cat, ""); });
    col.appendChild(h);
    subsOf(cat).forEach(function (x) { col.appendChild(ddItem(x.s, x.n, function () { showRates(cat, x.s); })); });
    return col;
  }
  function openMenu(btn, cat) {
    if (openBtn === btn) { closeMenu(); return; }
    closeMenu();
    var p = $("ddPanel"), cols = el("div", "dd-cols");
    if (cat === "All") CATS.forEach(function (c) { cols.appendChild(catColumn(c)); });
    else cols.appendChild(catColumn(cat));
    p.appendChild(cols); p.hidden = false;
    btn.setAttribute("aria-expanded", "true"); openBtn = btn;
    var bar = $("catbar").getBoundingClientRect(), r = btn.getBoundingClientRect();
    var left = Math.max(12, r.left - bar.left);
    left = Math.min(left, Math.max(12, bar.width - p.offsetWidth - 12));
    p.style.left = left + "px";
  }
  function renderMenu() {
    var box = $("catMenu"); box.textContent = "";
    var all = el("button", "cb all", "All categories"); all.type = "button";
    all.setAttribute("aria-haspopup", "true"); all.setAttribute("aria-expanded", "false");
    all.addEventListener("click", function () { openMenu(all, "All"); });
    box.appendChild(all);
    CATS.forEach(function (c) {
      var b = el("button", "cb"); b.type = "button";
      b.appendChild(el("span", "", c)); b.appendChild(el("span", "chev", "\u25BE"));
      b.setAttribute("aria-haspopup", "true"); b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () { openMenu(b, c); });
      box.appendChild(b);
    });
  }

  // ---------- slideshow ----------
  function initSlider() {
    var track = $("slides"), slides = Array.prototype.slice.call(track.children), n = slides.length;
    var dotsBox = $("sDots"), idx = 0, timer = null;
    slides.forEach(function (s, i) {
      var d = el("button", "s-dot"); d.type = "button"; d.setAttribute("aria-label", "Go to slide " + (i + 1));
      d.addEventListener("click", function () { go(i); play(); });
      dotsBox.appendChild(d);
    });
    var dots = Array.prototype.slice.call(dotsBox.children);
    function mark(i) {
      idx = i;
      slides.forEach(function (s, k) { s.classList.toggle("active", k === i); s.setAttribute("aria-hidden", k === i ? "false" : "true"); });
      dots.forEach(function (d, k) { d.setAttribute("aria-current", k === i ? "true" : "false"); });
    }
    function go(i, instant) {
      i = (i + n) % n;
      track.scrollTo({ left: i * track.clientWidth, behavior: instant ? "auto" : "smooth" });
      mark(i);
    }
    var st;
    track.addEventListener("scroll", function () {
      clearTimeout(st);
      st = setTimeout(function () {
        if (!track.clientWidth) return;
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== idx && i >= 0 && i < n) mark(i);
      }, 80);
    });
    function play() {
      stop();
      if (document.hidden) return;
      timer = setInterval(function () { go(idx + 1); }, 3000);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    $("sPrev").addEventListener("click", function () { go(idx - 1); play(); });
    $("sNext").addEventListener("click", function () { go(idx + 1); play(); });
    var sl = $("slider");
    sl.addEventListener("touchend", function () { play(); }, { passive: true });
    track.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { go(idx + 1); play(); e.preventDefault(); } if (e.key === "ArrowLeft") { go(idx - 1); play(); e.preventDefault(); } });
    document.addEventListener("visibilitychange", play);
    window.addEventListener("resize", function () { go(idx, true); });
    Array.prototype.forEach.call(sl.querySelectorAll("[data-go-cat]"), function (b) {
      b.addEventListener("click", function () { showRates(b.getAttribute("data-go-cat"), b.getAttribute("data-go-sub")); });
    });
    mark(0); play();
  }


  // ---------- blueprint background ----------
  function initBubbles() {
    var cv = $("bubbles"); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d"), W = 0, H = 0, shapes = [], GRID = 56, pan = 0;
    var mouse = { x: -999, y: -999, gx: -999, gy: -999, a: 0 };
    function make(anywhere) {
      var w = 22 + Math.random() * 34;
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 60, w: w, h: w / 2, rot: (Math.random() - 0.5) * 0.5,
        vr: (Math.random() - 0.5) * 0.002, vy: 0.12 + Math.random() * 0.22, ph: Math.random() * 6.28, fill: Math.random() < 0.28 };
    }
    function size() {
      var rect = cv.parentNode.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width; H = rect.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = W < 700 ? 9 : 18;
      while (shapes.length < count) shapes.push(make(true));
      shapes.length = count;
    }
    function grid(color, offset) {
      ctx.beginPath();
      for (var x = -offset; x < W; x += GRID) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H); }
      for (var y = -offset; y < H; y += GRID) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); }
      ctx.lineWidth = 1; ctx.strokeStyle = color; ctx.stroke();
    }
    function brick(s) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot + Math.sin(s.ph) * 0.12);
      if (s.fill) { ctx.fillStyle = "rgba(253,208,5,0.10)"; ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); }
      ctx.lineWidth = 1.2; ctx.strokeStyle = s.fill ? "rgba(253,208,5,0.32)" : "rgba(255,255,255,0.16)";
      ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.beginPath(); ctx.moveTo(0, -s.h / 2); ctx.lineTo(0, s.h / 2); ctx.stroke();
      ctx.restore();
    }
    function frame(animate) {
      ctx.clearRect(0, 0, W, H);
      if (animate) pan = (pan + 0.12) % GRID;
      grid("rgba(255,255,255,0.05)", pan);
      shapes.forEach(function (s, i) {
        if (animate) { s.y -= s.vy; s.ph += 0.01; s.rot += s.vr; if (s.y < -60) shapes[i] = make(false); }
        brick(s);
      });
      // soft spotlight that follows the mouse
      mouse.a += ((mouse.x > -500 ? 1 : 0) - mouse.a) * 0.08;
      mouse.gx += (mouse.x - mouse.gx) * 0.12; mouse.gy += (mouse.y - mouse.gy) * 0.12;
      if (mouse.a > 0.02) {
        var R = 200;
        var g = ctx.createRadialGradient(mouse.gx, mouse.gy, 0, mouse.gx, mouse.gy, R);
        g.addColorStop(0, "rgba(253,208,5," + (0.14 * mouse.a) + ")"); g.addColorStop(1, "rgba(253,208,5,0)");
        ctx.fillStyle = g; ctx.fillRect(mouse.gx - R, mouse.gy - R, R * 2, R * 2);
        ctx.save(); ctx.beginPath(); ctx.arc(mouse.gx, mouse.gy, R, 0, 6.2832); ctx.clip();
        grid("rgba(253,208,5," + (0.22 * mouse.a) + ")", pan); ctx.restore();
      }
    }
    function loop() { frame(true); requestAnimationFrame(loop); }
    size();
    window.addEventListener("resize", function () { size(); if (reduceMotion()) frame(false); });
    var sl = $("slider");
    sl.addEventListener("mousemove", function (e) {
      var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (mouse.gx < -500) { mouse.gx = mouse.x; mouse.gy = mouse.y; }
    });
    sl.addEventListener("mouseleave", function () { mouse.x = -999; mouse.y = -999; mouse.gx = -999; mouse.gy = -999; });
    if (reduceMotion()) frame(false); else loop();
  }

  // ---------- moving rate ticker ----------
  function renderTicker(isLive) {
    var bar = $("ticker"), track = $("tickerTrack"), badge = $("tickerBadge");
    if (!bar || !track) return;
    var demoPrev = SITE.tickerPrevRates || {};
    var entries = [];

    items.forEach(function (it) {
      if (it.c === "Civil" && it.s === "Cement" && it.r > 0 && it.n.trim().toLowerCase() !== "cement per kg") {
        var prev = it.p > 0 ? it.p : (demoPrev[it.n] > 0 ? Number(demoPrev[it.n]) : 0);
        entries.push({ label: it.n, r: it.r, u: it.u, p: prev, cat: "Civil", sub: "Cement", q: it.n });
      }
    });

    var steel = items.find(function (it) { return it.c === "Civil" && it.s === "Steel" && /^10\s*mm\s*steel$/i.test(it.n.trim()); })
      || items.find(function (it) { return it.c === "Civil" && it.s === "Steel" && /^12\s*mm\s*steel$/i.test(it.n.trim()); })
      || items.find(function (it) { return it.c === "Civil" && it.s === "Steel" && /^16\s*mm\s*steel$/i.test(it.n.trim()); });
    if (steel && steel.r > 0) {
      var stLabel = "Polad Steel 10/12/16 mm";
      var stPrev = steel.p > 0 ? steel.p : (demoPrev[stLabel] > 0 ? Number(demoPrev[stLabel]) : (demoPrev[steel.n] > 0 ? Number(demoPrev[steel.n]) : 0));
      entries.push({ label: stLabel, r: steel.r, u: steel.u, p: stPrev, cat: "Civil", sub: "Steel", q: "" });
    }

    if (!entries.length) { bar.hidden = true; return; }
    if (badge) badge.textContent = isLive ? "LIVE RATES" : "TODAY'S RATES";

    function buildGroup(isClone) {
      var g = el("div", "ticker-group");
      if (isClone) g.setAttribute("aria-hidden", "true");
      entries.forEach(function (e) {
        var btn = el("button", "tk-item"); btn.type = "button";
        if (isClone) btn.tabIndex = -1;
        btn.appendChild(el("span", "tk-name", e.label));
        btn.appendChild(el("span", "tk-price", money(e.r) + (e.u === "kg" ? "/kg" : "")));
        if (e.p > 0 && e.r !== e.p) {
          var up = e.r > e.p;
          var diff = Math.abs(e.r - e.p);
          var diffTxt = diff ? " " + money(diff) : "";
          // Buyer-friendly colors: price UP = red ▲, price DOWN = green ▼
          btn.appendChild(el("span", "tk-chg " + (up ? "up" : "down"), (up ? "\u25B2" : "\u25BC") + diffTxt));
          btn.setAttribute("aria-label", e.label + " " + money(e.r) + ", " + (up ? "up " : "down ") + money(diff) + " from previous rate");
        }
        btn.addEventListener("click", function () { showRates(e.cat, e.sub, e.q); });
        g.appendChild(btn);
      });
      return g;
    }

    track.textContent = "";
    track.appendChild(buildGroup(false));
    track.appendChild(buildGroup(true));
    bar.hidden = false;
  }

  // ---------- smart local assistant ----------
  var MAPS_URL = "https://maps.app.goo.gl/TLhZz7PzJkjRMdov6?g_st=iw";
  var CHAT_SYNONYMS = {
    "सिमेंट": "cement", "siment": "cement", "cemnt": "cement",
    "स्टील": "steel", "sariya": "steel", "saria": "steel", "लोखंड": "steel", "रॉड": "steel", "polad": "steel",
    "खिळे": "khile", "khila": "khile", "nail": "khile", "nails": "khile",
    "बाइंडिंग": "binding", "वायर": "binding", "wire": "binding",
    "टाकी": "tank", "tanki": "tank", "टँक": "tank",
    "पाईप": "pipe", "पाइप": "pipe",
    "कमोड": "commod", "commode": "commod", "टॉयलेट": "toilet",
    "बेसिन": "basin", "सिंक": "sink", "शॉवर": "shower",
    "ब्लॉक": "aac", "blocks": "aac", "block": "aac",
    "सोल्युशन": "sol", "सॉल्यूशन": "sol", "solution": "sol", "solvent": "sol",
    "पाणी": "water", "वॉटरप्रूफिंग": "waterproofing", "drfixit": "fixit"
  };
  var CHAT_STOP = {
    rate: 1, rates: 1, price: 1, prices: 1, bhav: 1, cost: 1, today: 1, todays: 1,
    what: 1, is: 1, are: 1, the: 1, of: 1, for: 1, me: 1, my: 1, give: 1, tell: 1,
    show: 1, find: 1, search: 1, please: 1, pls: 1, plz: 1, how: 1,
    much: 1, kiti: 1, kya: 1, hai: 1, ahe: 1, che: 1, cha: 1, chi: 1, madhe: 1,
    "भाव": 1, "रेट": 1, "किंमत": 1, "किती": 1, "आहे": 1, "आहेत": 1, "सांगा": 1, "सांग": 1, "दाखवा": 1
  };
  function chatItemsCard(list) {
    var wrap = el("div", "c-items");
    list.forEach(function (it) {
      var row = el("div", "c-item");
      var meta = el("div", "c-item-meta"), mtx = el("div");
      mtx.appendChild(el("b", "", it.n));
      mtx.appendChild(el("small", "", it.s + " \u00B7 " + rateText(it)));
      meta.appendChild(itemThumb(it, true));
      meta.appendChild(mtx);
      var k = key(it);
      var btn = el("button", "c-add", ""); btn.type = "button";
      btn.setAttribute("data-k", k);
      function paintBtn() {
        var on = !!enq[k];
        btn.textContent = on ? "Remove" : "+ Add";
        btn.className = "c-add" + (on ? " on" : "");
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.setAttribute("aria-label", (on ? "Remove " : "Add ") + it.n + (on ? " from enquiry" : " to enquiry"));
      }
      paintBtn();
      btn.addEventListener("click", function () {
        if (enq[k]) delete enq[k];
        else enq[k] = { it: it, qty: String(qtyRule(it).min) };
        saveEnq(); renderEnq(); renderList();
        if (pdpItem) paintPdpCta(pdpItem);
        paintBtn();
      });
      row.appendChild(meta); row.appendChild(btn); wrap.appendChild(row);
    });
    return wrap;
  }
  function chatLinksRow(defs) {
    var row = el("div", "c-links");
    defs.forEach(function (d) {
      if (d.onClick) {
        var b = el("button", "c-act" + (d.cls ? " " + d.cls : ""), d.label);
        b.type = "button";
        b.addEventListener("click", d.onClick);
        row.appendChild(b);
      } else {
        var a = el("a", "c-act" + (d.cls ? " " + d.cls : ""), d.label);
        a.href = d.href;
        if (d.ext) { a.target = "_blank"; a.rel = "noopener"; }
        row.appendChild(a);
      }
    });
    return row;
  }
  function chatByNames(names) {
    var byName = {};
    items.forEach(function (it) { var nm = it.n.trim().toLowerCase(); if (!byName[nm]) byName[nm] = it; });
    var out = [];
    names.forEach(function (n) { var it = byName[n.toLowerCase()]; if (it) out.push(it); });
    return out;
  }
  function searchForChat(raw) {
    var cleaned = raw.toLowerCase().replace(/[^\w\s\u0900-\u097F".]/g, " ");
    var tokens = cleaned.split(/\s+/).filter(Boolean).map(function (t) {
      return CHAT_SYNONYMS[t] || t;
    }).filter(function (t) {
      return !CHAT_STOP[t] && t.length > 0;
    });
    if (!tokens.length) return { tokens: [], matches: [] };
    // Strict match: every meaningful word must match the item (so general sentences/questions don't dump random rates)
    var exact = items.filter(function (it) {
      var hay = (it.n + " " + it.s + " " + it.c).toLowerCase();
      var hayCompact = hay.replace(/\s+/g, "");
      return tokens.every(function (t) {
        return hay.indexOf(t) >= 0 || hayCompact.indexOf(t) >= 0;
      });
    });
    exact.sort(function (a, b) { return (b.r > 0 ? 1 : 0) - (a.r > 0 ? 1 : 0); });
    return { tokens: tokens, matches: exact };
  }
  function appendChat(role, text, extraNodes) {
    var box = $("chatMsgs");
    var m = el("div", "cmsg " + role);
    if (text) m.appendChild(el("p", "", text));
    (extraNodes || []).forEach(function (n) { if (n) m.appendChild(n); });
    box.appendChild(m);
    box.scrollTop = box.scrollHeight;
  }
  function closeChat() {
    $("chatWin").hidden = true;
    $("chatFab").setAttribute("aria-expanded", "false");
  }
  function openChat() {
    closeMenu();
    if (!$("drawer").hidden) closeDrawer();
    $("chatWin").hidden = false;
    $("chatFab").setAttribute("aria-expanded", "true");
    $("chatInp").focus();
  }
  function answerChat(raw) {
    var q = raw.trim();
    if (!q) return;
    appendChat("user", q);
    var low = q.toLowerCase();

    if (/^(hi|hello|hey|namaste|namaskar|good morning|good evening|नमस्कार|हाय|हॅलो)[\s!.?]*$/i.test(low)) {
      appendChat("bot", "Hello! Ask me for today's live rates (like \"Ultratech rate\", \"12 mm steel\", \"CPVC pipe\"), delivery info, shop address, or pairing suggestions.");
      return;
    }
    if (/(deliver|free|transport|shipping|area|savedi|डिलिव्हरी|फ्री|पोच|पोहोच)/.test(low)) {
      appendChat("bot", "We offer FREE delivery on 100+ bags of cement with advance payment. Service area: Ahilyanagar only.", [
        chatLinksRow([{ label: "Order on WhatsApp", href: waLink("Hello Salunke Traders, I would like to ask about delivery."), ext: true }])
      ]);
      return;
    }
    if (/(address|location|map|direction|where|pata|patta|kothe|kuthe|visit|shop|पत्ता|लोकेशन|मॅप|दुकान|कुठे)/.test(low)) {
      appendChat("bot", "Salunke Traders, Opposite Dream City, Nagar Kalyan Road, Ahilyanagar 414001.", [
        chatLinksRow([
          { label: "Open Google Maps", href: MAPS_URL, ext: true, cls: "alt" },
          { label: "WhatsApp", href: waLink("Hello Salunke Traders, please share your shop location."), ext: true }
        ])
      ]);
      return;
    }
    if (/(phone|number|call|whatsapp|contact|mobile|मोबाईल|नंबर|संपर्क|फोन)/.test(low)) {
      appendChat("bot", "Phone & WhatsApp: 9146915505. Tap below to call or chat directly.", [
        chatLinksRow([
          { label: "Call 9146915505", href: "tel:+919146915505", cls: "alt" },
          { label: "Chat on WhatsApp", href: waLink("Hello Salunke Traders, I have a question."), ext: true }
        ])
      ]);
      return;
    }
    if (/(gst|tax|bill|जीएसटी|बिल)/.test(low)) {
      appendChat("bot", "All rates shown exclude GST. Applicable GST will be charged extra as per the item. Items marked \"Ask for rate\" can be confirmed on WhatsApp.");
      return;
    }
    if (/(payment|pay|upi|cash|advance|पेमेंट|ॲडव्हान्स|रोख)/.test(low)) {
      appendChat("bot", "Free delivery on 100+ bags of cement requires advance payment. Message us on WhatsApp for payment options and order confirmation.", [
        chatLinksRow([{ label: "Ask on WhatsApp", href: waLink("Hello Salunke Traders, please share payment details."), ext: true }])
      ]);
      return;
    }
    if (/(with |sobat|lagte|suggest|pair|सोबत|लागते|सजेशन)/.test(low)) {
      if (/(cement|सिमेंट)/.test(low)) {
        appendChat("bot", "Customers buying cement usually also need these items:", [
          chatItemsCard(chatByNames(["Binding wire", '2.5" khile', '3" khile', "10 mm steel", "12 mm steel"]))
        ]);
        return;
      }
      if (/(aac|block|ब्लॉक)/.test(low)) {
        appendChat("bot", "With AAC blocks, you'll also need:", [
          chatItemsCard(chatByNames(["AAC Block chemical 40kg"]))
        ]);
        return;
      }
      if (/(cpvc)/.test(low)) {
        appendChat("bot", "For CPVC pipes & fittings, we recommend:", [
          chatItemsCard(chatByNames(["118ml easy fix c sol tin", "118ml c soln solvaso", "Taplon tape"]))
        ]);
        return;
      }
      if (/(upvc)/.test(low)) {
        appendChat("bot", "For UPVC pipes & fittings, we recommend:", [
          chatItemsCard(chatByNames(["118ml u soln solvaso", "Paras 120ml easy fix u soln tin", "Taplon tape"]))
        ]);
        return;
      }
      if (/(steel|स्टील|sariya)/.test(low)) {
        appendChat("bot", "With steel bars, customers usually add:", [
          chatItemsCard(chatByNames(["Binding wire", '2.5" khile', '3" khile']))
        ]);
        return;
      }
    }

    var res = searchForChat(q);
    if (res.matches.length) {
      var top = res.matches.slice(0, 5);
      var nodes = [chatItemsCard(top)];
      if (res.matches.length > 5) {
        var qt = res.tokens.join(" ");
        nodes.push(chatLinksRow([{
          label: "View all " + res.matches.length + " items in rates",
          cls: "yel",
          onClick: function () { closeChat(); showRates("All", "", qt); }
        }]));
      }
      appendChat("bot", "Here's what I found from today's live rates (GST extra as applicable):", nodes);
      return;
    }

    appendChat("bot", "\u092E\u0940 \u092B\u0915\u094D\u0924 \u0924\u0941\u092E\u094D\u0939\u093E\u0932\u093E \u092A\u094D\u0930\u0949\u0921\u0915\u094D\u091F\u091A\u094D\u092F\u093E \u0930\u0947\u091F\u092C\u0926\u094D\u0926\u0932\u091A \u0917\u093E\u0908\u0921 \u0915\u0930\u0942 \u0936\u0915\u0924\u0947. \u092E\u093E\u092B\u0940 \u0905\u0938\u093E\u0935\u0940.", [
      chatLinksRow([
        { label: "Ask on WhatsApp", href: waLink("Hello Salunke Traders, my question is: " + q), ext: true },
        { label: "Call 9146915505", href: "tel:+919146915505", cls: "alt" }
      ])
    ]);
  }
  function initChat() {
    var fab = $("chatFab"), win = $("chatWin"), form = $("chatForm"), inp = $("chatInp");
    if (!fab || !win) return;
    appendChat("bot", "Namaskar! I'm Engineer Sneha. Ask me for today's live rates, delivery details, shop address, or what items go together.");
    fab.addEventListener("click", function () { if (win.hidden) openChat(); else closeChat(); });
    $("chatClose").addEventListener("click", closeChat);
    Array.prototype.forEach.call($("chatChips").querySelectorAll("button[data-ask]"), function (b) {
      b.addEventListener("click", function () { answerChat(b.getAttribute("data-ask")); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = inp.value;
      inp.value = "";
      answerChat(v);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !win.hidden && !tour.active) closeChat();
    });
  }

  // ---------- search bar suggestions (autocomplete) ----------
  var POPULAR_SEARCHES = ["Ultratech cement", "12 mm steel", "AAC Block", "CPVC elbow", "Water tank", "Binding wire"];
  function findSuggestions(raw) {
    var cleaned = raw.toLowerCase().replace(/[^\w\s\u0900-\u097F".]/g, " ");
    var tokens = cleaned.split(/\s+/).filter(Boolean).map(function (t) {
      return CHAT_SYNONYMS[t] || t;
    });
    if (!tokens.length) return [];
    var out = items.filter(function (it) {
      var hay = (it.n + " " + it.s + " " + it.c).toLowerCase();
      var hayCompact = hay.replace(/\s+/g, "");
      return tokens.every(function (t) { return hay.indexOf(t) >= 0 || hayCompact.indexOf(t) >= 0; });
    });
    out.sort(function (a, b) {
      var aq = a.n.toLowerCase().indexOf(raw.trim().toLowerCase()) === 0 ? 1 : 0;
      var bq = b.n.toLowerCase().indexOf(raw.trim().toLowerCase()) === 0 ? 1 : 0;
      if (bq !== aq) return bq - aq;
      return (b.r > 0 ? 1 : 0) - (a.r > 0 ? 1 : 0);
    });
    return out;
  }
  function attachAutocomplete(inputId, boxId, onPickAll) {
    var inp = $(inputId), box = $(boxId);
    if (!inp || !box) return;
    var activeIdx = -1, currentItems = [];
    function hide() { box.hidden = true; activeIdx = -1; }
    function paintActive() {
      var rows = box.querySelectorAll(".ac-item");
      Array.prototype.forEach.call(rows, function (r, i) {
        r.classList.toggle("active", i === activeIdx);
      });
    }
    function render() {
      if (!items.length) { hide(); return; }
      var raw = inp.value.trim();
      box.textContent = "";
      activeIdx = -1;
      currentItems = [];
      if (!raw) {
        box.appendChild(el("div", "ac-head", "Popular searches"));
        var cw = el("div", "ac-chips");
        POPULAR_SEARCHES.forEach(function (term) {
          var b = el("button", "ac-chip", term); b.type = "button";
          b.addEventListener("click", function () {
            inp.value = term;
            hide();
            onPickAll(term);
          });
          cw.appendChild(b);
        });
        box.appendChild(cw);
        box.hidden = false;
        return;
      }
      var all = findSuggestions(raw);
      if (!all.length) {
        box.appendChild(el("div", "ac-empty", 'No items matching "' + raw + '"'));
        box.hidden = false;
        return;
      }
      currentItems = all.slice(0, 7);
      currentItems.forEach(function (it) {
        var row = el("button", "ac-item"); row.type = "button"; row.setAttribute("role", "option");
        row.appendChild(itemThumb(it, true));
        var meta = el("div", "ac-meta");
        meta.appendChild(el("b", "", it.n));
        meta.appendChild(el("small", "", it.c + " \u203A " + it.s));
        row.appendChild(meta);
        row.appendChild(el("span", "ac-rate" + (it.r > 0 ? "" : " ask"), it.r > 0 ? money(it.r) + "/" + it.u : "Ask"));
        row.addEventListener("click", function () {
          inp.value = it.n;
          hide();
          openPdp(it);
        });
        box.appendChild(row);
      });
      if (all.length > 7) {
        var more = el("button", "ac-all", "View all " + all.length + ' results for "' + raw + '"');
        more.type = "button";
        more.addEventListener("click", function () { hide(); onPickAll(raw); });
        box.appendChild(more);
      }
      box.hidden = false;
    }
    inp.addEventListener("focus", render);
    inp.addEventListener("input", render);
    inp.addEventListener("keydown", function (e) {
      if (box.hidden || !currentItems.length) {
        if (e.key === "Escape") hide();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % currentItems.length;
        paintActive();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIdx = activeIdx <= 0 ? currentItems.length - 1 : activeIdx - 1;
        paintActive();
      } else if (e.key === "Enter" && activeIdx >= 0) {
        e.preventDefault();
        var chosen = currentItems[activeIdx];
        inp.value = chosen.n;
        hide();
        openPdp(chosen);
      } else if (e.key === "Escape") {
        hide();
      }
    });
    if (inp.form) inp.form.addEventListener("submit", hide);
    document.addEventListener("click", function (e) {
      if (!box.hidden && !e.target.closest(".search-wrap") || (e.target.closest(".search-wrap") && !e.target.closest(".search-wrap").contains(box))) {
        hide();
      }
    });
  }

  // ---------- quick guided tour ----------
  var TOUR_KEY = "salunke_tour_done";
  var tour = { active: false, idx: 0, steps: [], scrollTimer: null };
  function tourTarget(sel, fallback) {
    var node = document.querySelector(sel);
    if (!node && fallback) node = document.querySelector(fallback);
    if (!node) return null;
    if (node.hidden) return null;
    var r = node.getBoundingClientRect();
    return (r.width > 0 && r.height > 0) ? node : null;
  }
  function buildTourSteps() {
    var defs = [
      { sel: "#hsearch", title: "Search any item", body: "Type a product name or size (like 12 mm steel or CPVC) to jump right to its rate." },
      { sel: ".hcontact", title: "Map, WhatsApp & Call", body: "Open our Ahilyanagar location on Google Maps, chat on WhatsApp, or call us in one tap." },
      { sel: "#catbar", title: "Browse categories", body: "Explore Civil, Plumbing, Fabrication, and Sanitaryware sub-categories from here." },
      { sel: "#ticker", title: "Live rate bar", body: "Track daily cement and Polad steel rates. Red \u25B2 means price up, green \u25BC means down. Tap any item to view it." },
      { sel: "#chips", title: "Filter Today's Rates", body: "Tap All, Cement, Steel, or any category to view live rates (excl. GST) instantly." },
      { sel: "#list .pcard .ad", fallback: "#list", title: "Build & send enquiry", body: "Tap Add to enquiry, adjust quantity with \u2212 / +, then send your list on WhatsApp. We'll also suggest related items!" }
    ];
    return defs.filter(function (d) { return !!tourTarget(d.sel, d.fallback); });
  }
  function positionTour() {
    if (!tour.active) return;
    var step = tour.steps[tour.idx];
    if (!step) return;
    var node = tourTarget(step.sel, step.fallback);
    if (!node) return;
    var r = node.getBoundingClientRect();
    var pad = 6;
    var vw = window.innerWidth, vh = window.innerHeight;
    var spot = $("tourSpot"), pop = $("tourPop");
    var left = Math.max(4, r.left - pad);
    var top = Math.max(4, r.top - pad);
    var width = Math.min(vw - 8, r.width + pad * 2);
    var height = Math.min(vh - 8, r.height + pad * 2);
    spot.style.top = top + "px";
    spot.style.left = left + "px";
    spot.style.width = width + "px";
    spot.style.height = height + "px";

    var pw = pop.offsetWidth || Math.min(340, vw - 24);
    var ph = pop.offsetHeight || 180;
    var popLeft = Math.max(12, Math.min(left, vw - pw - 12));
    var below = top + height + 14;
    var above = top - ph - 14;
    var popTop;
    if (below + ph <= vh - 12) popTop = below;
    else if (above >= 12) popTop = above;
    else popTop = Math.max(12, vh - ph - 12);
    pop.style.left = popLeft + "px";
    pop.style.top = popTop + "px";
  }
  function renderTourStep() {
    var step = tour.steps[tour.idx];
    if (!step) { closeTour(true); return; }
    $("tourStep").textContent = (tour.idx + 1) + " / " + tour.steps.length;
    $("tourTitle").textContent = step.title;
    $("tourBody").textContent = step.body;
    $("tourBack").hidden = tour.idx === 0;
    $("tourNext").textContent = tour.idx === tour.steps.length - 1 ? "Done" : "Next";
    var node = tourTarget(step.sel, step.fallback);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
      positionTour();
      clearTimeout(tour.scrollTimer);
      tour.scrollTimer = setTimeout(positionTour, 360);
      setTimeout(positionTour, 650);
    }
  }
  function startTour() {
    closeMenu();
    closeChat();
    if (!$("drawer").hidden) closeDrawer();
    tour.steps = buildTourSteps();
    if (!tour.steps.length) return;
    tour.idx = 0;
    tour.active = true;
    $("tourWrap").hidden = false;
    renderTourStep();
    $("tourNext").focus();
  }
  function closeTour(markDone) {
    tour.active = false;
    clearTimeout(tour.scrollTimer);
    $("tourWrap").hidden = true;
    if (markDone) {
      try { localStorage.setItem(TOUR_KEY, "1"); } catch (e) {}
    }
  }
  function initTour() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-tour-start]"), function (b) {
      b.addEventListener("click", function () { startTour(); });
    });
    $("tourSkip").addEventListener("click", function () { closeTour(true); });
    $("tourBackdrop").addEventListener("click", function () { closeTour(true); });
    $("tourBack").addEventListener("click", function () {
      if (tour.idx > 0) { tour.idx--; renderTourStep(); }
    });
    $("tourNext").addEventListener("click", function () {
      if (tour.idx < tour.steps.length - 1) { tour.idx++; renderTourStep(); }
      else closeTour(true);
    });
    window.addEventListener("resize", positionTour);
    window.addEventListener("scroll", function () { if (tour.active) requestAnimationFrame(positionTour); }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (!tour.active) return;
      if (e.key === "Escape") closeTour(true);
      else if (e.key === "ArrowRight") {
        if (tour.idx < tour.steps.length - 1) { tour.idx++; renderTourStep(); }
        else closeTour(true);
      } else if (e.key === "ArrowLeft" && tour.idx > 0) { tour.idx--; renderTourStep(); }
    });
  }
  function maybeAutoTour() {
    var seen = false;
    try { seen = !!localStorage.getItem(TOUR_KEY); } catch (e) {}
    if (!seen) setTimeout(startTour, 700);
  }

  // ---------- start ----------
  function init(res) {
    items = res.list;
    $("ratesStamp").textContent = res.live ? "" : "Rates as on " + (SITE.ratesAsOn || "today") + ".";
    loadEnq();
    renderCards(); renderSubs(); renderChips(); renderList(); renderEnq(); renderMenu(); renderTicker(res.live);
    checkPdpHash();
    if (!pdpItem) maybeAutoTour();
  }
  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-wa]"), function (a) {
      a.href = waLink("Hello Salunke Traders, I would like to enquire about building materials."); a.target = "_blank"; a.rel = "noopener";
    });
    var t;
    $("q").addEventListener("input", function () { clearTimeout(t); var v = this.value; t = setTimeout(function () { state.q = v; state.shown = PAGE; renderList(); }, 150); });
    var rsearch = $("rsearch");
    if (rsearch) rsearch.addEventListener("submit", function (e) {
      e.preventDefault();
      clearTimeout(t);
      state.q = $("q").value;
      state.shown = PAGE;
      renderList();
      var cnt = $("count");
      cnt.classList.remove("flash");
      void cnt.offsetWidth;
      cnt.classList.add("flash");
      setTimeout(function () { cnt.classList.remove("flash"); }, 900);
      cnt.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    $("subSel").addEventListener("change", function () { state.sub = this.value; state.shown = PAGE; renderChips(); renderList(); });
    $("moreBtn").addEventListener("click", function () { state.shown += PAGE; renderList(); });
    $("enqOpen").addEventListener("click", openDrawer);
    $("drawerClose").addEventListener("click", closeDrawer);
    $("drawerBack").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("drawer").hidden) closeDrawer(); });
    $("custName").addEventListener("input", function () { $("sendWa").href = waLink(message()); });
    $("custArea").addEventListener("input", function () { $("sendWa").href = waLink(message()); });
    $("clearEnq").addEventListener("click", function () { enq = {}; saveEnq(); closeDrawer(); renderList(); if (pdpItem) paintPdpCta(pdpItem); });
    $("hsearch").addEventListener("submit", function (e) { e.preventDefault(); var v = $("hq").value.trim(); showRates("All", "", v); });
    $("pdpBack").addEventListener("click", function () { closePdp(false); });
    Array.prototype.forEach.call(document.querySelectorAll('.catbar-links a, .brand'), function (a) {
      a.addEventListener("click", function () { if (pdpItem) closePdp(true); });
    });
    window.addEventListener("popstate", checkPdpHash);
    window.addEventListener("hashchange", checkPdpHash);
    window.addEventListener("resize", function () {
      if (document.body.classList.contains("has-enq")) {
        document.body.style.setProperty("--enq-h", $("enqBar").offsetHeight + "px");
      }
    });
    document.addEventListener("click", function (e) { if (openBtn && !e.target.closest("#catbar")) closeMenu(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openBtn) { var b = openBtn; closeMenu(); b.focus(); } });
    initSlider();
    initBubbles();
    initChat();
    attachAutocomplete("hq", "hAc", function (term) { showRates("All", "", term); });
    attachAutocomplete("q", "rAc", function (term) {
      state.q = term; state.shown = PAGE;
      renderList();
      var cnt = $("count");
      cnt.classList.remove("flash"); void cnt.offsetWidth; cnt.classList.add("flash");
      setTimeout(function () { cnt.classList.remove("flash"); }, 900);
      cnt.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    initTour();
    load().then(init);
  });
})();
