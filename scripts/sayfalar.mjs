// Yayın sırasında çalışır: her sayı için arama motorlarının ve paylaşım önizlemelerinin okuyabildiği
// düz bir sayfa (sayi/TARIH/), arşiv sayfası, RSS beslemesi, site haritası ve robots.txt yazar.
// Kullanım: node scripts/sayfalar.mjs _site
import { readFile, writeFile, mkdir } from "node:fs/promises";

const SITE = "https://adnanakyuz.github.io/mr-wealth-daily/";
const CIKTI = process.argv[2] || "_site";
const KOK = new URL("../", import.meta.url);
const oku = async (y) => JSON.parse(await readFile(new URL(y, KOK), "utf8"));
const yaz = async (y, t) => { const u = `${CIKTI}/${y}`; await mkdir(u.replace(/\/[^/]+$/, ""), { recursive: true }); await writeFile(u, t); };

// Metin yapay zekâdan gelir: her şey kaçışlanır, bağlantı yalnızca https olabilir.
const e = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const a = (u, t) => (/^https:\/\/[^\s"<>]+$/.test(u || "") ? `<a href="${e(u)}" rel="noopener nofollow">${e(t)}</a>` : e(t));
const liste = (x) => (Array.isArray(x) ? x : []);

const CSS = `body{margin:0;background:#131B29;color:#ECE4D3;font:400 17px/1.65 Inter,system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:28px 20px 60px}
a{color:#E2CC9C}h1,h2,h3{font-family:"Playfair Display",Georgia,serif;line-height:1.15}h1{font-size:2.3rem;margin:.3em 0}h2{font-size:1.5rem;margin:1.8em 0 .4em;border-bottom:1px solid rgba(203,174,116,.32);padding-bottom:6px}
h3{font-size:1.15rem;margin:1.1em 0 .2em}.k{color:#CBAE74;font-size:.9rem}.d{color:#A7A091;font-size:.88rem}.spot{font-family:"Playfair Display",Georgia,serif;font-style:italic;font-size:1.2rem;color:#D6CEBD}
.git{display:inline-block;background:#CBAE74;color:#131B29;padding:10px 16px;border-radius:3px;text-decoration:none;font-weight:600;margin:14px 0}.fix{border-left:3px solid #CBAE74;padding:4px 12px;background:#1A2436}
header{border-bottom:3px double #CBAE74;padding-bottom:10px}header a{font-family:"Playfair Display",Georgia,serif;font-weight:800;font-size:1.4rem;color:#E2CC9C;text-decoration:none}`;
const sayfa = ({ baslik, aciklama, yol, govde }) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(baslik)}</title>
<meta name="description" content="${e(aciklama)}"><link rel="canonical" href="${SITE}${yol}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Mr. Wealth Daily"><meta property="og:title" content="${e(baslik)}"><meta property="og:description" content="${e(aciklama)}">
<meta property="og:url" content="${SITE}${yol}"><meta property="og:image" content="${SITE}ikonlar/ikon-paylas.png"><meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="Mr. Wealth Daily" href="${SITE}feed.xml"><link rel="icon" href="${SITE}ikonlar/ikon-192.png">
<link href="${SITE}yazi/yazi.css" rel="stylesheet"><style>${CSS}</style></head>
<body><main><header><a href="${SITE}">Mr. Wealth Daily</a></header>${govde}
<p class="d">Not investment advice. For information and education only. Mr. Wealth Daily is written by AI and checked by a program against public sources. <a href="${SITE}#about">About this paper and corrections</a>.</p></main></body></html>
`;

const idx = await oku("sayilar/index.json"), sayilar = [];
for (const x of liste(idx.sayilar)) sayilar.push(await oku(`sayilar/${x.tarih}.json`));

for (const d of sayilar) {
  const M = d.manset || {}, yol = `sayi/${d.tarih}/`, haber = (g) => `<h3>${e(g.baslik)}</h3><p class="k">${e([g.bolge, g.etiket].filter(Boolean).join(", "))}</p><p>${e(g.metin)}</p>`;
  const govde = `<p class="d">Issue No. ${e(d.sayi)}, ${e(d.tarihMetni)}</p>
<p class="k">${e(M.ustBaslik)}</p><h1>${e(M.baslik)}</h1><p class="spot">${e(M.spot)}</p>
<a class="git" href="${SITE}#${e(d.tarih)}">Open the full issue</a>
${liste(d.duzeltmeler).map((x) => `<p class="fix"><b>Correction.</b> ${e(x.metin)}</p>`).join("")}
<h2>Everything you need, in two minutes</h2><p>${e(d.gununOzeti)}</p>${liste(d.ikiDakika).map((x) => `<h3>${e(x.konu)}</h3><p>${e(x.metin)}</p>`).join("")}
<h2>AI &amp; Tech</h2>${liste(d.teknoloji).map(haber).join("")}
<h2>The World</h2>${liste(d.gundem).map(haber).join("")}
${d.ders ? `<h2>Daily Lesson ${e(d.ders.no)}: ${e(d.ders.baslik)}</h2><p>${e(d.ders.ozet)}</p>` : ""}
<h2>Sources</h2><ol>${liste(d.kaynaklar).map((k) => `<li>${a(k.url, k.baslik)}</li>`).join("")}</ol>
<a class="git" href="${SITE}#${e(d.tarih)}">Open the full issue</a>`;
  await yaz(`${yol}index.html`, sayfa({ baslik: `${M.baslik || "Mr. Wealth Daily"} | Mr. Wealth Daily, ${d.tarihMetni}`, aciklama: d.gununOzeti, yol, govde }));
}

await yaz("arsiv/index.html", sayfa({ baslik: "Every issue | Mr. Wealth Daily", aciklama: "Every issue of Mr. Wealth Daily, the free morning money paper.", yol: "arsiv/",
  govde: `<h1>Every issue</h1><ul>${sayilar.map((d) => `<li><a href="${SITE}sayi/${e(d.tarih)}/">${e(d.tarihMetni)}: ${e(d.manset?.baslik)}</a></li>`).join("")}</ul>` }));

const rfc = (t) => new Date(t + "T11:00:00Z").toUTCString();
await yaz("feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Mr. Wealth Daily</title><link>${SITE}</link><description>Money, explained for people who make it. A free global money paper, every morning. Not investment advice.</description><language>en</language>
${sayilar.slice(0, 30).map((d) => `<item><title>${e(`No. ${d.sayi}: ${d.manset?.baslik}`)}</title><link>${SITE}sayi/${e(d.tarih)}/</link><guid isPermaLink="true">${SITE}sayi/${e(d.tarih)}/</guid><pubDate>${rfc(d.tarih)}</pubDate><description>${e(d.gununOzeti)}</description></item>`).join("\n")}
</channel></rss>
`);
await yaz("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}</loc></url><url><loc>${SITE}arsiv/</loc></url>
${sayilar.map((d) => `<url><loc>${SITE}sayi/${d.tarih}/</loc><lastmod>${d.tarih}</lastmod></url>`).join("\n")}
</urlset>
`);
await yaz("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`${sayilar.length} sayı sayfası, arşiv, feed.xml, sitemap.xml, robots.txt yazıldı → ${CIKTI}`);
