// Mr. Wealth Daily: sayfanin kodu. Sayiyi okur, denetler (sema.js) ve ekrana yazar.
import { dogrula, reklamGecerli, KOSELER, SEVIYELER, BOLUM_ADI } from "./sema.js";
import { grafiklerCiz, gorunce } from "./grafik.js";
import { haritaCiz } from "./harita.js";

const $ = (s) => document.querySelector(s);
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v == null ? "" : String(v));
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; k === "class" ? (e.className = v) : k === "text" ? (e.textContent = v) : e.setAttribute(k, v); }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const link = (u, t) => (/^https:\/\//i.test(str(u)) ? el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: t || u }) : el("span", { text: t || u }));
const kaynak = (k) => (k && k.url ? el("p", { class: "src" }, "Source: ", link(k.url, str(k.ad || "link"))) : null);
const kaynaklar = (g) => { const k = [g.kaynak, g.ikinciKaynak].filter((x) => x?.url); return k.length ? el("p", { class: "src" }, k.length > 1 ? "Sources: " : "Source: ", k.flatMap((x, i) => [i ? ", " : null, link(x.url, str(x.ad || "link"))])) : null; };
const tavsiyeDegil = () => el("p", { class: "small", text: "Not investment advice. For information and education only." });
const YON = { up: "▲", down: "▼", flat: "■" };
const BEKLENTI = { yukari: "▲ Higher", asagi: "▼ Lower", yatay: "■ Sideways", belirsiz: "Unclear" };

/* Text size */
const OLCEK = [0.9, 1, 1.12, 1.25]; let olcek = Number(localStorage.getItem("mw-olcek") || 1);
const olcekUygula = () => { document.documentElement.style.setProperty("--olcek", olcek); localStorage.setItem("mw-olcek", olcek); };
$("#kucult").onclick = () => { olcek = OLCEK[Math.max(0, OLCEK.indexOf(olcek) - 1)] ?? 1; olcekUygula(); };
$("#buyut").onclick = () => { olcek = OLCEK[Math.min(OLCEK.length - 1, OLCEK.indexOf(olcek) + 1)] ?? 1; olcekUygula(); };
olcekUygula();

/* Sections */
const BOLUMLER = [["s-two", "In two minutes"], ["s-front", "Front page"], ["s-markets", "Markets"], ["s-tech", "AI & Tech"], ["s-cartoon", "Cartoon"], ["s-outlook", "Price outlook"], ["s-file", "The File"], ["s-world", "The World"], ["s-lesson", "Daily Lesson"], ["s-desk", "The Desk"], ["s-src", "Sources"]];
const sayfa = (id, baslik, alt) => { const s = el("section", { class: "page", id }); s.append(el("div", { class: "ph" }, el("h2", { text: baslik }), alt ? el("span", { text: alt }) : null)); return s; };

/* Advertisements: reklam.json, closed until the owner opens it. Own files only, no third-party code. */
let reklamlar = [];
const REKLAM_YERI = { ozet: "s-two", teknoloji: "s-tech", ders: "s-lesson" };
function reklamKoy() {
  document.querySelectorAll(".ad").forEach((x) => x.remove());
  const bugun = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  for (const yer in REKLAM_YERI) {
    const r = reklamlar.find((x) => x.yer === yer && x.baslangic <= bugun && bugun <= x.bitis), s = document.getElementById(REKLAM_YERI[yer]);
    if (!r || !s) continue;
    s.after(el("aside", { class: "ad", "aria-label": "Advertisement" }, el("span", { text: "Advertisement" }),
      el("a", { href: r.url, target: "_blank", rel: "sponsored noopener noreferrer" }, r.gorsel ? el("img", { src: r.gorsel, alt: "", loading: "lazy" }) : null,
        el("div", null, el("b", { text: str(r.baslik) }), el("i", { text: str(r.metin) }), el("u", { text: str(r.reklamveren) })))));
  }
}
fetch("reklam.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.acik === true) { reklamlar = arr(j.reklamlar).filter((x) => !reklamGecerli(x).length); if (current) reklamKoy(); } }).catch(() => {});

let liste = [], current = null;

/* One bar per interest rate, all on the same scale, so the rates can be compared at a glance. A range gets a lighter end. */
const faizOku = (t) => { const m = str(t).match(/^\s*(\d+(?:\.\d+)?)\s*%?(?:\s*[–-]\s*(\d+(?:\.\d+)?))?\s*%/); return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null; };
function faizCubugu(metin, hepsi) {
  const r = faizOku(metin), tum = arr(hepsi).map((f) => faizOku(f.mevcut));
  if (!r || tum.some((x) => !x)) return null;
  const en = Math.max(1, ...tum.map((x) => x[1])), y = (v) => (v / en * 100).toFixed(1) + "%";
  return el("div", { class: "cubuk", "aria-hidden": "true" }, el("i", { style: "width:" + y(r[1]) }), el("i", { style: "width:" + y(r[0]) }));
}
function render(d) {
  current = d;
  $("#m-date").textContent = str(d.tarihMetni || d.tarih);
  $("#m-no").textContent = "Issue No. " + d.sayi;
  $("#t-date").textContent = str(d.tarihMetni || d.tarih);
  document.title = `Mr. Wealth Daily, ${str(d.tarihMetni || d.tarih)}`;
  // Ticker
  const tape = $("#tape"); tape.textContent = "";
  const parca = arr(d.piyasalar).map((m) => el("span", null, str(m.ad), el("b", { class: "num", text: str(m.deger) }), el("span", { class: m.yon, text: `${YON[m.yon] || ""} ${str(m.degisim)}` })));
  tape.append(...parca, ...parca.map((p) => { const c = p.cloneNode(true); c.setAttribute("aria-hidden", "true"); return c; }));

  const P = $("#paper"); P.textContent = "";
  const var_ = { "s-tech": arr(d.teknoloji).length > 0, "s-outlook": arr(d.beklentiler).length > 0, "s-cartoon": !!d.karikatur?.gorsel };

  if (d.notlar) P.append(el("p", { class: "durum", style: "text-align:center", text: str(d.notlar) }));

  // Two-minute briefing
  const s0 = el("section", { class: "page two", id: "s-two" });
  const fx = arr(d.duzeltmeler);
  s0.append(el("h2", { text: "Everything you need, in two minutes" }), fx.length ? el("div", { class: "fixes", role: "note" }, el("h3", { text: fx.length > 1 ? "Corrections" : "Correction" }), fx.map((x) => el("p", { text: str(x.metin) }))) : "", el("p", { class: "open", text: str(d.gununOzeti) }),
    el("ul", null, arr(d.ikiDakika).map((x) => el("li", null, el("a", { href: "#s-" + x.git, title: "Read more: " + BOLUM_ADI[x.git], text: str(x.konu) }), str(x.metin)))));
  P.append(s0);

  // Front page
  const M = d.manset || {};
  const s1 = el("section", { class: "page front", id: "s-front" });
  s1.append(
    el("article", { class: "lead" },
      el("div", { class: "kicker", text: str(M.ustBaslik) }),
      el("h2", { text: str(M.baslik) }),
      el("p", { class: "dek", text: str(M.spot) }),
      el("ul", null, arr(M.ozet).map((x) => el("li", { text: str(x) })))),
    el("div", { class: "side" }, arr(d.ikinciMansetler).map((a) => el("article", null, el("div", { class: "kicker", text: str(a.ustBaslik) }), el("h3", { text: str(a.baslik) }), el("p", { text: str(a.spot) })))));
  P.append(s1);

  // Number of the day
  const R = d.gununRakami;
  if (R) P.append(el("aside", { class: "rakam", "aria-label": "Number of the day" }, el("b", { class: "num", text: str(R.rakam) }), el("div", null, el("p", { text: str(R.metin) }), el("p", { class: "src" }, el("a", { href: "#s-" + R.git, text: "Read more in " + BOLUM_ADI[R.git] }), ". Source: ", link(R.kaynak?.url, str(R.kaynak?.ad))))));

  // Markets
  const s2 = sayfa("s-markets", "The markets", "What moved, and why it matters");
  s2.append(el("div", { class: "tblwrap" }, el("table", { class: "mk" },
    el("thead", null, el("tr", null, el("th", { text: "Market" }), el("th", { text: "Level", style: "text-align:right" }), el("th", { text: "Change", style: "text-align:right" }), el("th", { class: "w", text: "Why it moved" }))),
    el("tbody", null, arr(d.piyasalar).map((m) => el("tr", null, el("td", { class: "n", text: str(m.ad) }), el("td", { class: "v num", text: str(m.deger) }), el("td", { class: `c num ${m.yon}`, text: `${YON[m.yon] || ""} ${str(m.degisim)}` }), el("td", { class: "w" }, str(m.neden), kaynaklar(m))))))));
  if (arr(d.faiz).length) s2.append(el("div", { class: "rates" }, arr(d.faiz).map((f) => { const c = faizCubugu(f.mevcut, d.faiz), k = el("div", { class: "rate" }, el("h4", { text: str(f.kurum) }), el("div", { class: "now num", text: str(f.mevcut) }), c, el("p", { text: str(f.beklenti) })); return c ? gorunce(k) : k; })));
  const gy = el("div"); s2.append(gy);
  fetch("veri/gecmis.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((g) => { if (g && Object.keys(g.seriler || {}).length) gy.append(grafiklerCiz(g)); }).catch(() => {});
  P.append(s2);

  // News
  const haber = (id, baslik, alt, liste, ek, ekAd, oneCikan) => { const s = sayfa(id, baslik, alt); s.append(el("div", { class: "news" }, liste.map((g, n) => el("article", oneCikan && !n ? { class: "lead" } : null, el("div", { class: "kicker", text: g.bolge ? `${g.bolge}, ${str(g.etiket)}` : str(g.etiket) }), el("h3", { text: str(g.baslik) }), el("p", { text: str(g.metin) }), g[ek] ? el("p", { class: "why" }, el("b", { text: ekAd + " " }), str(g[ek])) : null, kaynaklar(g))))); P.append(s); };
  if (var_["s-tech"]) haber("s-tech", "AI & Tech", "Artificial intelligence, chips, security and the companies behind them", arr(d.teknoloji), "neden", "Why it matters:", true);

  // Cartoon
  if (var_["s-cartoon"]) {
    const K = d.karikatur;
    const s = sayfa("s-cartoon", "The cartoon", str(K.baslik));
    s.append(el("figure", { class: "cartoon" }, el("div", { class: "frame" }, el("img", { src: K.gorsel, alt: str(K.cizim || K.baslik), width: 1184, height: 880, loading: "lazy" })), el("figcaption", { text: str(K.altyazi) }), el("p", { class: "ctx", text: str(K.dayanak) })));
    s.classList.add("acik"); P.append(s);
  }

  // Price outlook
  if (var_["s-outlook"]) {
    const s = sayfa("s-outlook", "Price outlook", "What the institutions expect. Their words, not ours.");
    s.append(el("div", { class: "cards" }, arr(d.beklentiler).map((b) => { return el("article", { class: "card" }, el("h3", null, str(b.konu), el("span", { class: "yon", text: `${BEKLENTI[b.yon] || ""}, ${str(b.vade)}` })), el("p", { text: str(b.ozet) }), el("p", { text: str(b.neden) }), el("div", { class: "who", text: str(b.kimDiyor) }), kaynak(b.kaynak)); })), tavsiyeDegil());
    P.append(s);
  }

  // The File
  const D = d.dosya || {};
  const s3 = sayfa("s-file", "The File", str(D.ustBaslik));
  s3.append(el("div", { class: "read" }, el("div", null, el("h3", { text: str(D.baslik) }), el("div", { class: "body" }, arr(D.paragraflar).map((p) => el("p", { text: str(p) })))), el("aside", null, arr(D.kutular).map((k) => el("div", { class: "box" }, el("h4", { text: str(k.baslik) }), el("p", { text: str(k.metin) }))))));
  P.append(s3);

  // News
  haber("s-world", "The World", "What happened, region by region", arr(d.gundem), "etki", "What it means for you:");
  const dunya = $("#s-world"), kartlar = [...dunya.querySelectorAll(".news article")];
  const harita = haritaCiz(arr(d.gundem).map((g, i) => ({ no: i + 1, kod: g.harita, baslik: str(g.baslik), git: () => {
    kartlar.forEach((k) => k.classList.remove("secili")); kartlar[i].classList.add("secili");
    kartlar[i].tabIndex = -1; kartlar[i].focus({ preventScroll: true }); kartlar[i].scrollIntoView({ block: "center" });
  } })));
  if (harita) { dunya.querySelector(".ph").after(harita); kartlar.forEach((k, i) => k.querySelector(".kicker").prepend(el("span", { class: "h-no num", text: i + 1 }))); }

  // Daily Lesson
  const Dr = d.ders || {}, Or = Dr.ornek || {};
  const sL = sayfa("s-lesson", "Daily Lesson", `Lesson ${Dr.no}, level ${Dr.seviye}: ${SEVIYELER[Dr.seviye - 1] || ""}`);
  const onceki = liste.filter((x) => x.ders && x.tarih < d.tarih).slice(0, 5);
  sL.append(el("div", { class: "lesson" },
    el("div", null, el("h3", { text: str(Dr.baslik) }), el("p", { class: "sum", text: str(Dr.ozet) }), arr(Dr.paragraflar).map((p) => el("p", { class: "txt", text: str(p) })), kaynak(Dr.kaynak),
      onceki.length ? el("p", { class: "earlier" }, "Earlier lessons: ", onceki.map((x) => el("a", { href: "#" + x.tarih, text: `${x.ders.no}. ${x.ders.baslik}` }))) : null),
    el("aside", null, el("div", { class: "box paper" }, el("h4", { text: str(Or.baslik) }), el("p", { text: str(Or.metin) })), el("div", { class: "box" }, el("h4", { text: "Try this today" }), el("p", { text: str(Dr.bugun) })))), tavsiyeDegil());
  sL.classList.add("acik"); P.append(sL);

  // The Desk
  const s4 = sayfa("s-desk", "The Desk", "Columns");
  s4.append(el("div", { class: "cols" }, arr(d.koseYazilari).map((c) => el("article", { class: "col" }, el("div", { class: "kicker", text: str(c.kose) }), el("h3", { text: str(c.baslik) }), el("div", { class: "by", text: str(c.imza || KOSELER[c.kose]) }), arr(c.paragraflar).map((p) => el("p", { text: str(p) })), c.ilham ? el("p", { class: "insp" }, "Inspired by ", el("b", { text: str(c.ilham.kisi) }), `, ${str(c.ilham.kim)}: ${str(c.ilham.ne)} `, link(c.ilham.kaynak?.url, "Source")) : null))), tavsiyeDegil());
  P.append(s4);

  // What could happen
  const S = d.senaryolar || {};
  const s5 = sayfa("s-next", "What could happen next", "Scenarios, not predictions");
  s5.append(el("div", { class: "next" }, el("div", null, el("h3", { text: "If it goes well" }), el("ul", null, arr(S.olumlu).map((x) => el("li", { text: str(x) })))), el("div", null, el("h3", { text: "If it goes badly" }), el("ul", null, arr(S.olumsuz).map((x) => el("li", { text: str(x) }))))),
    S.riskler ? el("p", { class: "risks", text: str(S.riskler) }) : null, el("p", { class: "warn", text: str(S.uyari) }));
  P.append(s5);

  // Calendar
  const s6 = sayfa("s-cal", "On the calendar", "Dates that could move money");
  s6.append(el("ul", { class: "cal" }, arr(d.ajanda).map((a) => el("li", null, el("span", { class: "d" + (a.onem === "yuksek" ? " hi" : ""), text: str(a.gun) }), el("span", { text: str(a.olay) })))));
  P.append(s6);

  // Glossary
  const s7 = sayfa("s-gloss", "Glossary", "Today's terms, in plain English");
  s7.append(el("dl", { class: "gloss" }, arr(d.sozluk).map((s) => el("div", null, el("dt", { text: str(s.terim) }), el("dd", { text: str(s.aciklama) })))));
  P.append(s7);

  // Sources
  const s8 = sayfa("s-src", "Sources and checks", "Every figure in this issue, and where it came from");
  s8.append(el("details", { class: "srcs-k" }, el("summary", { text: `Show all ${arr(d.kaynaklar).length} sources` }), el("ol", { class: "srcs" }, arr(d.kaynaklar).map((k) => el("li", null, link(k.url, str(k.baslik)))))));
  if (arr(d.teyitNotlari).length) s8.append(el("h3", { class: "kicker", style: "margin-top:24px", text: "What we could not confirm" }), el("ul", { class: "notes" }, arr(d.teyitNotlari).map((n) => el("li", { text: str(n) }))));
  P.append(s8);

  // Nav
  const nav = $("#nav"); nav.textContent = "";
  BOLUMLER.filter(([id]) => document.getElementById(id)).forEach(([id, ad]) => nav.append(el("a", { href: "#" + id, "data-id": id, text: ad })));
  reklamKoy();
}

/* Highlight the section in view */
const gozcu = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.id === e.target.id)); }), { rootMargin: "-45% 0px -50% 0px" });
new MutationObserver(() => document.querySelectorAll(".page").forEach((p) => gozcu.observe(p))).observe($("#paper"), { childList: true });

function bos(baslik, mesaj) { $("#paper").replaceChildren(el("section", { class: "empty" }, el("h2", { text: baslik }), el("p", { text: mesaj }))); }
function arsivDoldur() {
  const s = $("#arsiv"); s.textContent = "";
  if (!liste.length) { s.append(el("option", { text: "No issues yet" })); return; }
  liste.forEach((x) => s.append(el("option", { value: x.tarih, text: `No. ${x.sayi}, ${x.tarihMetni || x.tarih}` })));
  if (current) s.value = current.tarih;
}
$("#arsiv").onchange = (e) => { location.hash = e.target.value; };
async function getir(yol) { const r = await fetch(yol, { cache: "no-cache" }); if (!r.ok) throw new Error(yol + " " + r.status); return r.json(); }
async function sayiAc(tarih) {
  const hedef = liste.find((x) => x.tarih === tarih) || liste[0];
  try {
    const d = await getir("sayilar/" + hedef.tarih + ".json");
    const { hatalar } = dogrula(d);
    if (hatalar.length) { console.warn("Issue check:", hatalar); bos("This issue did not pass our checks", "We found missing or incorrect information, so it is not shown. Choose another issue from the archive."); arsivDoldur(); return; }
    render(d); arsivDoldur(); durumYaz();
  } catch (e) { console.warn(e); bos("The issue could not be opened", navigator.onLine ? "Please refresh the page in a moment." : "You are offline and this issue is not saved on your device."); arsivDoldur(); }
}
function durumYaz() {
  const bugun = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const d = $("#durum");
  d.textContent = !navigator.onLine ? "You are offline. Showing the last issue saved on this device." : current && liste[0] && current.tarih === liste[0].tarih && current.tarih < bugun && new Date().getUTCHours() >= 13 ? "Today's issue is not out yet. This is the latest one." : "";
}
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (/^\d{4}-\d{2}-\d{2}$/.test(h)) sayiAc(h); });
addEventListener("online", durumYaz); addEventListener("offline", durumYaz);
(async () => {
  try { const idx = await getir("sayilar/index.json"); liste = arr(idx.sayilar).filter((x) => x && x.tarih).sort((a, b) => (a.tarih < b.tarih ? 1 : -1)); } catch (e) { console.warn(e); }
  if (!liste.length) { bos("No issues yet", "The first issue arrives tomorrow morning."); arsivDoldur(); return; }
  await sayiAc(location.hash.slice(1));
})();

/* Share */
// The link opens today's issue page, whose preview shows the day's headline.
const paylasimAdresi = () => location.origin + location.pathname + (current ? `sayi/${current.tarih}/` : "");
$("#paylas").onclick = async () => { try { await navigator.share({ title: current?.manset?.baslik ? `${current.manset.baslik} | Mr. Wealth Daily` : "Mr. Wealth Daily", url: paylasimAdresi() }); } catch { $("#kopyala").click(); } };
$("#kopyala").onclick = async (e) => { try { await navigator.clipboard.writeText(paylasimAdresi()); e.target.textContent = "Link copied"; setTimeout(() => (e.target.textContent = "Copy link"), 2000); } catch {} };

/* Install: browsers that support it show a button; iPhone gets a one-line hint. Nothing shows once installed. */
const kurulu = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let kurIstek = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); kurIstek = e; if (!kurulu) $("#kur").hidden = false; });
$("#kur").onclick = async () => { if (!kurIstek) return; kurIstek.prompt(); await kurIstek.userChoice.catch(() => {}); kurIstek = null; $("#kur").hidden = true; };
addEventListener("appinstalled", () => { $("#kur").hidden = true; });
if (!kurulu && /iPhone|iPad|iPod/.test(navigator.userAgent)) $("#kur-ios").hidden = false;

/* New version: surum.json is written at every publish. An open page looks again when the reader returns, and every 15 minutes. */
let surum = null;
async function surumBak() {
  if (!navigator.onLine || document.hidden) return;
  try {
    const r = await fetch("surum.json", { cache: "no-store" }); if (!r.ok) return;
    const v = str((await r.json()).surum); if (!v) return;
    if (surum === null) { surum = v; $("#surum").textContent = "Version " + v; }
    else if (v !== surum) $("#yeni").hidden = false;
  } catch {}
}
$("#yenile").onclick = () => { history.replaceState(null, "", location.pathname); location.reload(); };
surumBak(); setInterval(surumBak, 15 * 60e3); addEventListener("visibilitychange", surumBak); addEventListener("online", surumBak);

if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
