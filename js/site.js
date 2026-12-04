/* CO:RA — interações do site */
(function () {
  "use strict";

  var doc = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isHome = document.body.classList.contains("is-home");
  var T = window.coraT || function (s) { return s; };

  /* Links antigos para a equipa (sobre.html#equipa) passam a ir para a página própria */
  if (/sobre\.html$/.test(location.pathname) && location.hash === "#equipa") {
    location.replace("equipa.html");
    return;
  }

  var clamp01 = function (x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  };

  /* ---------- Header: esconde ao descer, mostra ao subir ---------- */
  var header = document.querySelector("[data-header]");
  var lastY = window.scrollY;
  if (header) {
    var syncHeaderH = function () {
      doc.style.setProperty("--header-h", header.offsetHeight + 12 + "px");
    };
    syncHeaderH();
    window.addEventListener("resize", syncHeaderH);
  }

  var onScroll = function () {
    if (!header) return;
    var y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 30);
    if (!document.body.classList.contains("nav-open")) {
      header.classList.toggle("is-hidden", y > lastY && y > 320);
    }
    lastY = y;
  };

  /* ---------- Menu móvel ---------- */
  var burger = document.querySelector("[data-burger]");
  var mnav = document.querySelector("[data-mnav]");
  var setNav = function (open) {
    if (!burger || !mnav) return;
    document.body.classList.toggle("nav-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", T(open ? "Fechar menu" : "Abrir menu"));
    mnav.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) {
      mnav.removeAttribute("inert");
      header.classList.remove("is-hidden");
    } else {
      mnav.setAttribute("inert", "");
    }
  };
  if (burger && mnav) {
    burger.addEventListener("click", function () {
      setNav(!document.body.classList.contains("nav-open"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setNav(false);
    });
    mnav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1100) setNav(false);
    });
  }

  /* ---------- Títulos: palavras que sobem por máscara ---------- */
  var splitWords = function (root) {
    var index = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
              return;
            }
            var outer = document.createElement("span");
            outer.className = "w";
            outer.setAttribute("aria-hidden", "true");
            var inner = document.createElement("span");
            inner.textContent = part;
            inner.style.setProperty("--wi", index++);
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    walk(root);
  };

  document.querySelectorAll("[data-split]").forEach(function (el) {
    var label = el.textContent.replace(/\s+/g, " ").trim();
    splitWords(el);
    el.setAttribute("aria-label", label);
  });

  document.querySelectorAll("[data-stagger]").forEach(function (group) {
    Array.prototype.slice.call(group.children).forEach(function (child, i) {
      child.style.setProperty("--i", i);
    });
  });

  /* ---------- Revelar ao entrar no ecrã ---------- */
  var revealTargets = document.querySelectorAll("[data-reveal], [data-split]:not([data-hero-split]), .stage");
  if (reduced || !("IntersectionObserver" in window)) {
    revealTargets.forEach(function (el) {
      el.classList.add("in");
    });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    revealTargets.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- Progresso do método e índice dos serviços ---------- */
  var methodTrack = document.querySelector("[data-method]");
  var methodSteps = methodTrack ? methodTrack.querySelectorAll(".step") : [];
  var svcIndex = document.querySelector("[data-svc-index]");
  var svcLinks = svcIndex ? Array.prototype.slice.call(svcIndex.querySelectorAll("a")) : [];
  var svcTargets = svcLinks
    .map(function (a) {
      return document.getElementById(a.getAttribute("href").slice(1));
    })
    .filter(Boolean);

  var render = function () {
    ticking = false;
    onScroll();

    if (methodTrack) {
      var r = methodTrack.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = reduced ? 1 : clamp01((vh * 0.75 - r.top) / (r.height + vh * 0.25));
      methodTrack.style.setProperty("--p", p.toFixed(4));
      methodSteps.forEach(function (step, i) {
        step.classList.toggle("on", p >= i / (methodSteps.length - 1) - 0.02);
      });
    }

    if (svcTargets.length) {
      var marker = window.innerHeight * 0.4;
      var active = 0;
      svcTargets.forEach(function (t, i) {
        if (t.getBoundingClientRect().top <= marker) active = i;
      });
      svcLinks.forEach(function (a, i) {
        a.classList.toggle("is-active", i === active);
      });
      var first = svcTargets[0].getBoundingClientRect();
      var last = svcTargets[svcTargets.length - 1].getBoundingClientRect();
      svcIndex.style.setProperty("--sp", clamp01((marker - first.top) / (last.bottom - first.top)).toFixed(4));
    }
  };

  var ticking = false;
  var requestRender = function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(render);
    }
  };
  window.addEventListener("scroll", requestRender, { passive: true });
  window.addEventListener("resize", requestRender);
  render();

  /* ---------- Separadores da equipa ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
    var list = wrap.querySelector(".tabs");
    var ind = wrap.querySelector(".tabs__ind");
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) {
      return document.getElementById(t.getAttribute("aria-controls"));
    });

    var moveInd = function (tab) {
      if (!ind || !tab) return;
      ind.style.width = tab.offsetWidth + "px";
      ind.style.transform = "translateX(" + tab.offsetLeft + "px)";
    };

    var current = function () {
      return tabs.findIndex(function (t) {
        return t.getAttribute("aria-selected") === "true";
      });
    };

    var activate = function (i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      moveInd(tabs[i]);
      if (focus) tabs[i].focus();
      if (list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: tabs[i].offsetLeft - 16, behavior: reduced ? "auto" : "smooth" });
      }
    };

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        activate(i, false);
      });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
        if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") n = 0;
        if (e.key === "End") n = tabs.length - 1;
        if (n !== null) {
          e.preventDefault();
          activate(n, true);
        }
      });
    });

    var init = function () {
      moveInd(tabs[Math.max(0, current())]);
    };
    init();
    window.addEventListener("resize", init);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(init);
  });

  /* ---------- Vídeo: começa ao chegar, pausa ao sair ---------- */
  document.querySelectorAll("[data-video]").forEach(function (card) {
    var video = card.querySelector("video");
    var toggle = card.querySelector("[data-video-toggle]");
    var sound = card.querySelector("[data-video-sound]");
    if (!video) return;
    var userPaused = false;

    var sync = function () {
      var playing = !video.paused && !video.ended;
      card.classList.toggle("is-playing", playing);
      card.classList.toggle("is-unmuted", !video.muted);
      if (toggle) toggle.setAttribute("aria-label", T(playing ? "Pausar vídeo" : "Reproduzir vídeo"));
      if (sound) sound.setAttribute("aria-label", T(video.muted ? "Ativar som" : "Desativar som"));
    };

    var play = function () {
      var p = video.play();
      if (p && p.catch) {
        p.catch(function () {
          /* Sem som o browser deixa sempre arrancar */
          if (!video.muted) {
            video.muted = true;
            video.play().catch(function () {});
          }
        });
      }
    };

    video.addEventListener("playing", function () {
      card.classList.add("has-started");
    });
    ["play", "pause", "ended", "volumechange"].forEach(function (ev) {
      video.addEventListener(ev, sync);
    });

    if (toggle) {
      toggle.addEventListener("click", function () {
        if (video.paused) {
          userPaused = false;
          play();
        } else {
          userPaused = true;
          video.pause();
        }
      });
    }
    if (sound) {
      sound.addEventListener("click", function () {
        video.muted = !video.muted;
        if (video.paused) {
          userPaused = false;
          play();
        }
      });
    }

    /* Autoplay só sem preferência de movimento reduzido */
    if (!reduced && "IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          var ratio = entries[0].intersectionRatio;
          if (ratio >= 0.6 && video.paused && !userPaused && !video.ended) play();
          else if (ratio < 0.35 && !video.paused) video.pause();
        },
        { threshold: [0, 0.35, 0.6, 1] }
      ).observe(card);
    }
    sync();
  });

  /* ---------- Carrossel de fotografias ---------- */
  document.querySelectorAll("[data-gal]").forEach(function (gal) {
    var track = gal.querySelector("[data-gal-track]");
    if (!track) return;
    var slides = Array.prototype.slice.call(track.children);
    var total = slides.length;
    if (!total) return;
    var prev = gal.querySelector("[data-gal-prev]");
    var next = gal.querySelector("[data-gal-next]");
    var count = gal.querySelector("[data-gal-count]");
    var bar = gal.querySelector("[data-gal-bar]");
    var current = -1;

    var pad = function (n) {
      return (n < 10 ? "0" : "") + n;
    };
    /* Posição de scroll em que cada foto fica alinhada à esquerda */
    var posOf = function (i) {
      return slides[i].offsetLeft - slides[0].offsetLeft;
    };
    var nearest = function () {
      var x = track.scrollLeft;
      if (x >= track.scrollWidth - track.clientWidth - 2) return total - 1;
      var best = 0;
      for (var i = 1; i < total; i++) {
        if (Math.abs(posOf(i) - x) < Math.abs(posOf(best) - x)) best = i;
      }
      return best;
    };
    var update = function () {
      var i = nearest();
      if (i === current) return;
      current = i;
      if (count) count.textContent = pad(i + 1) + " / " + pad(total);
      if (bar) bar.style.transform = "scaleX(" + (i + 1) / total + ")";
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === total - 1;
    };
    /* Foto pedida pelos botões enquanto o scroll suave ainda decorre */
    var pending = null;
    var goTo = function (i) {
      pending = i;
      track.scrollTo({ left: posOf(i), behavior: reduced ? "auto" : "smooth" });
    };
    var go = function (step) {
      var from = pending !== null ? pending : nearest();
      goTo(Math.max(0, Math.min(total - 1, from + step)));
    };

    /* Passagem automática: pára com o rato por cima, com foco de teclado,
       fora do ecrã, com o separador escondido ou no botão de pausa.
       Quem pede menos movimento no sistema não tem passagem automática. */
    var DELAY = 4000;
    var play = gal.querySelector("[data-gal-play]");
    var canPlay = !reduced && total > 1;
    var paused = false;
    var hovering = false;
    var focused = false;
    var touching = false;
    var visible = !("IntersectionObserver" in window);
    var timer = 0;

    var schedule = function () {
      clearTimeout(timer);
      if (!canPlay || paused || hovering || focused || touching || !visible || document.hidden) return;
      timer = setTimeout(function () {
        var from = pending !== null ? pending : nearest();
        goTo(from >= total - 1 ? 0 : from + 1);
        schedule();
      }, DELAY);
    };

    if (prev) prev.addEventListener("click", function () { go(-1); schedule(); });
    if (next) next.addEventListener("click", function () { go(1); schedule(); });

    if (canPlay) {
      if (play) {
        play.hidden = false;
        play.addEventListener("click", function () {
          paused = !paused;
          play.classList.toggle("is-paused", paused);
          play.setAttribute("aria-label", T(paused ? "Retomar fotografias" : "Pausar fotografias"));
          schedule();
        });
      }
      gal.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        hovering = true;
        schedule();
      });
      gal.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        hovering = false;
        schedule();
      });
      gal.addEventListener("focusin", function (e) {
        var kb = true;
        try {
          kb = e.target.matches(":focus-visible");
        } catch (err) {
          /* browsers antigos: trata qualquer foco como teclado */
        }
        focused = kb;
        schedule();
      });
      gal.addEventListener("focusout", function (e) {
        if (gal.contains(e.relatedTarget)) return;
        focused = false;
        schedule();
      });
      track.addEventListener("touchstart", function () {
        touching = true;
        schedule();
      }, { passive: true });
      track.addEventListener("touchend", function () {
        touching = false;
        schedule();
      }, { passive: true });
      track.addEventListener("wheel", schedule, { passive: true });
      document.addEventListener("visibilitychange", schedule);
      if (!visible) {
        new IntersectionObserver(
          function (entries) {
            visible = entries[0].isIntersecting;
            schedule();
          },
          { threshold: 0.35 }
        ).observe(track);
      }
      schedule();
    }

    var raf = 0;
    var settle = 0;
    track.addEventListener(
      "scroll",
      function () {
        clearTimeout(settle);
        settle = setTimeout(function () {
          pending = null;
          update();
        }, 140);
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          update();
        });
      },
      { passive: true }
    );
    window.addEventListener("resize", function () {
      current = -1;
      update();
    });
    update();
  });

  /* ---------- Voltar ao topo ---------- */
  document.querySelectorAll("[data-top]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  });

  /* ---------- Guia do candidato (ligação por inserir) ---------- */
  document.querySelectorAll("[data-soon]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      window.alert(a.getAttribute("data-soon"));
    });
  });

  /* ---------- Intro da home: pontos que se juntam e formam o logo ---------- */
  function runIntro(intro, onReady) {
    var canvas = intro.querySelector("[data-intro-canvas]");
    var counter = intro.querySelector("[data-count]");
    var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;

    var GATHER = 1750; // pontos a juntar-se
    var HOLD = 420; // logo formado em pontos
    var FADE = 320; // pontos dão lugar ao logo
    var TOTAL = GATHER + HOLD + FADE;
    var LOGO_SRC = encodeURI("Logótipo svg.svg");

    var finished = false;
    var raf = 0;
    var setProgress = function (k) {
      intro.style.setProperty("--progress", k.toFixed(3));
      if (counter) counter.textContent = String(Math.round(k * 100)).padStart(3, "0");
    };
    var finish = function () {
      if (finished) return;
      finished = true;
      if (raf) window.cancelAnimationFrame(raf);
      setProgress(1);
      intro.classList.add("is-done");
      window.setTimeout(onReady, 250);
      window.setTimeout(function () {
        intro.style.display = "none";
      }, 1200);
    };
    /* Se algo encravar (logo lento, separador escondido), o site abre na mesma */
    window.setTimeout(finish, TOTAL + 2500);
    if (!ctx) {
      window.setTimeout(finish, 600);
      return;
    }

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 1;
    var H = 1;
    var resize = function () {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    var easeOut = function (t) {
      t = clamp01(t);
      return 1 - Math.pow(1 - t, 3);
    };
    var easeInOut = function (t) {
      t = clamp01(t);
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };
    var seeded = function (seed) {
      var t = seed >>> 0;
      return function () {
        t += 0x6d2b79f5;
        var r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
      };
    };

    /* Tira o fundo claro do SVG e recorta só a tinta do logo */
    var makeSprite = function (img) {
      var iw = img.naturalWidth || 1;
      var ih = img.naturalHeight || 1;
      var c = document.createElement("canvas");
      c.width = iw;
      c.height = ih;
      var cx = c.getContext("2d", { willReadFrequently: true });
      cx.drawImage(img, 0, 0, iw, ih);
      var data = cx.getImageData(0, 0, iw, ih);
      var d = data.data;
      var minX = iw, minY = ih, maxX = -1, maxY = -1;
      for (var i = 0; i < d.length; i += 4) {
        var lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (d[i + 3] < 28 || lum >= 232) {
          d[i + 3] = 0;
          continue;
        }
        var p = i >> 2;
        var x = p % iw;
        var y = (p / iw) | 0;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
      if (maxX < minX) return null;
      cx.putImageData(data, 0, 0);
      var pad = Math.round((maxX - minX) * 0.02);
      var sw = maxX - minX + 1 + pad * 2;
      var sh = maxY - minY + 1 + pad * 2;
      var out = document.createElement("canvas");
      out.width = sw;
      out.height = sh;
      out.getContext("2d").drawImage(c, minX - pad, minY - pad, sw, sh, 0, 0, sw, sh);
      return out;
    };

    var sprite = null;
    var box = null;
    var particles = [];

    var build = function () {
      var aspect = sprite.width / sprite.height;
      var w = Math.min(W * 0.8, 760);
      var h = w / aspect;
      if (h > H * 0.45) {
        h = H * 0.45;
        w = h * aspect;
      }
      box = { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h };

      var off = document.createElement("canvas");
      off.width = Math.max(1, Math.floor(w));
      off.height = Math.max(1, Math.floor(h));
      var ox = off.getContext("2d", { willReadFrequently: true });
      ox.drawImage(sprite, 0, 0, off.width, off.height);
      var d = ox.getImageData(0, 0, off.width, off.height).data;

      var step = w < 420 ? 3 : 4;
      var targets = [];
      for (var y = 0; y < off.height; y += step) {
        for (var x = 0; x < off.width; x += step) {
          var a = d[(y * off.width + x) * 4 + 3];
          if (a > 28) targets.push([box.x + x, box.y + y, a / 255]);
        }
      }
      var MAX = 4200;
      if (targets.length > MAX) {
        var every = Math.ceil(targets.length / MAX);
        targets = targets.filter(function (_, i) {
          return i % every === 0;
        });
      }

      var rand = seeded(1337);
      var cx = W / 2;
      var cy = H / 2;
      particles = targets.map(function (t) {
        var ang = rand() * Math.PI * 2;
        var rad = Math.min(W, H) * 0.5 * (0.25 + rand() * 0.95);
        return {
          sx: cx + Math.cos(ang) * rad + (rand() - 0.5) * 90,
          sy: cy + Math.sin(ang) * rad + (rand() - 0.5) * 90,
          tx: t[0],
          ty: t[1],
          a: 0.4 + 0.6 * t[2],
          j: rand() * 2.5,
        };
      });
    };

    var t0 = 0;
    var render = function (now) {
      if (finished) return;
      if (!t0) t0 = now;
      var t = now - t0;
      var g = clamp01(t / GATHER);
      var pos = easeOut(g);
      var cross = easeInOut((t - GATHER - HOLD) / FADE);

      ctx.clearRect(0, 0, W, H);
      if (cross < 1) {
        ctx.fillStyle = "#000";
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          var x = p.sx + (p.tx - p.sx) * pos;
          var y = p.sy + (p.ty - p.sy) * pos;
          if (g < 1) {
            x += Math.sin(now * 0.012 + i) * p.j * (1 - g);
            y += Math.cos(now * 0.011 + i) * p.j * (1 - g);
          }
          ctx.globalAlpha = p.a * (1 - cross);
          ctx.fillRect(x, y, 2.1, 2.1);
        }
      }
      if (cross > 0) {
        ctx.globalAlpha = cross;
        ctx.drawImage(sprite, box.x, box.y, box.w, box.h);
      }
      ctx.globalAlpha = 1;
      setProgress(clamp01(t / TOTAL));

      if (t >= TOTAL) {
        window.setTimeout(finish, 120);
        return;
      }
      raf = window.requestAnimationFrame(render);
    };

    /* Logo em alta resolução a partir do SVG */
    fetch(LOGO_SRC)
      .then(function (res) {
        if (!res.ok) throw new Error("logo");
        return res.text();
      })
      .then(function (svg) {
        var sized = svg.replace(/<!DOCTYPE[\s\S]*?>/i, "").replace(/<svg\b[\s\S]*?>/i, function (tag) {
          var vb = /viewBox="([^"]+)"/.exec(tag);
          return (
            '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="' +
            (vb ? vb[1] : "0 0 1254 1254") +
            '" preserveAspectRatio="xMidYMid meet">'
          );
        });
        var url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml;charset=utf-8" }));
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(url);
          sprite = makeSprite(img);
          if (!sprite) return finish();
          build();
          raf = window.requestAnimationFrame(render);
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          finish();
        };
        img.src = url;
      })
      .catch(finish);
  }

  /* ---------- Intro da home ---------- */
  var markReady = function () {
    doc.classList.add("ready");
    document.querySelectorAll("[data-hero-split]").forEach(function (el) {
      el.classList.add("in");
    });
  };

  var intro = document.querySelector("[data-intro]");
  if (intro && !doc.classList.contains("no-intro") && !reduced) {
    runIntro(intro, markReady);
  } else {
    if (intro) intro.style.display = "none";
    markReady();
  }

  /* Depois de visitar outra página do site, a home salta a intro */
  if (!isHome) {
    try {
      sessionStorage.setItem("cora-skip-intro", "1");
    } catch (e) {
      /* ignore */
    }
  }
})();
