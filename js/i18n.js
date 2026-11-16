/* CO:RA — idioma (PT por defeito, EN opcional). Corre antes de site.js. */
(function () {
  "use strict";

  var KEY = "cora-lang";
  var doc = document.documentElement;
  var lang = "pt";
  try {
    var q = /[?&]lang=(en|pt)\b/.exec(location.search);
    if (q) localStorage.setItem(KEY, q[1]);
    lang = localStorage.getItem(KEY) === "en" ? "en" : "pt";
  } catch (e) {
    /* sem storage: fica em PT */
  }

  var dict = window.CORA_EN || {};
  var norm = function (s) {
    return s.replace(/\s+/g, " ").trim();
  };

  /* Traduz uma frase solta (usado também por site.js) */
  window.coraLang = lang;
  window.coraT = function (pt) {
    if (lang !== "en") return pt;
    var k = norm(pt);
    return Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : pt;
  };

  var ATTRS = ["alt", "aria-label", "title", "placeholder", "data-soon"];

  var translateAttrs = function (el) {
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a);
      if (v) {
        var t = window.coraT(v);
        if (t !== v) el.setAttribute(a, t);
      }
    });
  };

  var translateTree = function (root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var node = walker.currentNode;
    var skip = /^(SCRIPT|STYLE|SVG|NOSCRIPT)$/i;
    var nodes = [];
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (n) {
      if (n.nodeType === 1) {
        if (!skip.test(n.tagName)) translateAttrs(n);
        return;
      }
      var p = n.parentNode;
      if (!p || skip.test(p.tagName)) return;
      var raw = n.nodeValue;
      var key = norm(raw);
      if (!key || !Object.prototype.hasOwnProperty.call(dict, key)) return;
      var lead = /^\s*/.exec(raw)[0];
      var trail = /\s*$/.exec(raw)[0];
      n.nodeValue = lead + dict[key] + trail;
    });
  };

  if (lang === "en") {
    doc.lang = "en";
    translateTree(document.head);
    translateTree(document.body);
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", window.coraT(md.getAttribute("content") || ""));
  }

  /* Seletor PT | EN no cabeçalho */
  var bar = document.querySelector(".hdr__bar");
  if (bar) {
    var wrap = document.createElement("div");
    wrap.className = "lang";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", lang === "en" ? "Language" : "Idioma");
    [["pt", "PT", "Português"], ["en", "EN", "English"]].forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lang__btn";
      b.textContent = l[1];
      b.lang = l[0];
      b.setAttribute("aria-label", l[2]);
      b.setAttribute("aria-pressed", l[0] === lang ? "true" : "false");
      b.addEventListener("click", function () {
        if (l[0] === lang) return;
        try {
          localStorage.setItem(KEY, l[0]);
          sessionStorage.setItem("cora-skip-intro", "1");
        } catch (e) {
          /* ignore */
        }
        location.replace(location.href.replace(/([?&])lang=(en|pt)&?/, "$1").replace(/[?&]$/, ""));
      });
      wrap.appendChild(b);
    });
    var burger = bar.querySelector("[data-burger]");
    bar.insertBefore(wrap, burger || null);
  }
})();
