// Fotogalerij: laadt de foto's van de server, toont ze nieuwste eerst,
// en opent ze groot in een veegbare kijker die ook met de terugknop sluit.
(function () {
  "use strict";
  var PER_KEER = 9;
  var sectie = document.getElementById("werk");
  var raster = document.getElementById("raster");
  var meer = document.getElementById("meer");
  var kijker = document.getElementById("kijker");
  var spoor = document.getElementById("spoor");
  var teller = document.getElementById("teller");
  var fotos = [];
  var getoond = 0;
  var huidig = 0;
  var opener = null;

  function el(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function toonMeer() {
    var tot = Math.min(fotos.length, getoond + PER_KEER);
    for (var i = getoond; i < tot; i++) {
      var f = fotos[i];
      var li = document.createElement("li");
      var knop = el("button", { type: "button", "data-i": String(i), "aria-label": "Bekijk foto: " + (f.tekst || "foto van het werk") });
      var img = el("img", { src: f.klein, alt: f.tekst || "Foto van het werk", width: "420", height: "420", loading: "lazy", decoding: "async" });
      knop.appendChild(img);
      li.appendChild(knop);
      raster.appendChild(li);
    }
    getoond = tot;
    meer.hidden = getoond >= fotos.length;
  }

  function vulKijker() {
    spoor.textContent = "";
    fotos.forEach(function (f, i) {
      var fig = document.createElement("figure");
      var img = el("img", { "data-src": f.groot, alt: f.tekst || "Foto van het werk", width: String(f.b || 828), height: String(f.h || 828) });
      fig.appendChild(img);
      if (f.tekst) {
        var cap = document.createElement("figcaption");
        cap.textContent = f.tekst;
        fig.appendChild(cap);
      }
      spoor.appendChild(fig);
    });
  }

  function laad(i) {
    [i - 1, i, i + 1].forEach(function (j) {
      var fig = spoor.children[j];
      if (!fig) return;
      var img = fig.querySelector("img");
      if (img && img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    });
  }

  function zetTeller(i) {
    huidig = i;
    teller.textContent = (i + 1) + " / " + fotos.length;
    laad(i);
  }

  function ga(i) {
    i = Math.max(0, Math.min(fotos.length - 1, i));
    spoor.scrollTo({ left: i * spoor.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    zetTeller(i);
  }

  function open(i, knop) {
    opener = knop;
    if (!spoor.children.length) vulKijker();
    kijker.showModal();
    document.documentElement.style.overflow = "hidden";
    laad(i);
    spoor.scrollLeft = i * spoor.clientWidth;
    zetTeller(i);
    history.pushState({ kijker: true }, "");
  }

  function sluitScherm() {
    if (!kijker.open) return;
    kijker.close();
    document.documentElement.style.overflow = "";
    if (opener) opener.focus();
  }

  // Sluiten gaat via de geschiedenis, zodat de terugknop van de telefoon hetzelfde doet.
  function sluit() {
    if (history.state && history.state.kijker) history.back();
    else sluitScherm();
  }

  window.addEventListener("popstate", sluitScherm);
  kijker.addEventListener("cancel", function (e) { e.preventDefault(); sluit(); });
  document.getElementById("sluit").addEventListener("click", sluit);
  document.getElementById("vorige").addEventListener("click", function () { ga(huidig - 1); });
  document.getElementById("volgende").addEventListener("click", function () { ga(huidig + 1); });
  kijker.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); ga(huidig - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); ga(huidig + 1); }
  });
  var wacht;
  spoor.addEventListener("scroll", function () {
    clearTimeout(wacht);
    wacht = setTimeout(function () {
      var i = Math.round(spoor.scrollLeft / spoor.clientWidth);
      if (i !== huidig) zetTeller(i);
    }, 80);
  }, { passive: true });
  window.addEventListener("resize", function () { if (kijker.open) spoor.scrollLeft = huidig * spoor.clientWidth; });

  raster.addEventListener("click", function (e) {
    var knop = e.target.closest("button[data-i]");
    if (knop) open(Number(knop.dataset.i), knop);
  });
  meer.addEventListener("click", function () {
    var eerste = getoond;
    toonMeer();
    var nieuw = raster.querySelector('button[data-i="' + eerste + '"]');
    if (nieuw) nieuw.focus();
  });

  fetch("/api/fotos", { headers: { Accept: "application/json" } })
    .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    .then(function (data) {
      fotos = (data && data.fotos) || [];
      if (!fotos.length) return;
      sectie.hidden = false;
      toonMeer();
    })
    .catch(function () { /* Geen foto's beschikbaar: het onderdeel blijft verborgen. */ });
})();

// Klus doorgeven: zet de velden om in één WhatsApp-bericht en opent WhatsApp.
// Er gaat niets naar deze website; de bezoeker verstuurt zelf vanuit WhatsApp.
(function () {
  "use strict";
  var form = document.getElementById("appform");
  if (!form) return;
  var klus = document.getElementById("af-klus");
  var plaats = document.getElementById("af-plaats");
  var naam = document.getElementById("af-naam");
  var fout = document.getElementById("af-fout");

  function zetFout(aan) {
    fout.hidden = !aan;
    if (aan) { klus.setAttribute("aria-invalid", "true"); klus.setAttribute("aria-describedby", "af-fout"); }
    else { klus.removeAttribute("aria-invalid"); klus.removeAttribute("aria-describedby"); }
  }
  klus.addEventListener("input", function () { if (klus.value.trim()) zetFout(false); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var k = klus.value.trim();
    if (!k) { zetFout(true); klus.focus(); return; }
    var regels = ["Hallo, ik heb een klus:", k];
    if (plaats.value.trim()) regels.push("Plaats: " + plaats.value.trim());
    if (naam.value.trim()) regels.push("Naam: " + naam.value.trim());
    var url = form.getAttribute("action") + "?text=" + encodeURIComponent(regels.join("\n\n"));
    window.location.href = url;
  });
})();
