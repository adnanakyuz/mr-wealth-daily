// Ücretsiz ve herkese açık haber akışlarından (RSS/Atom) son 72 saatin haberlerini çeker,
// veri/haberler.json'a yazar. Sabah yazı işlerinin bulut ortamı haber sitelerini açamadığında
// bu dosya kaynak görevi görür: her haberin başlığı, özeti, tarihi ve gerçek bağlantısı burada.
// Bir kaynak çökerse diğerleri yine yazılır; çöken kaynak "hatalar" listesine düşer.
import { writeFile, mkdir } from "node:fs/promises";

const KAYNAKLAR = [
  // [ad, adres, bölge, resmî mi]
  ["CNBC Top News", "https://www.cnbc.com/id/100003114/device/rss/rss.html", "North America"],
  ["CNBC Economy", "https://www.cnbc.com/id/20910258/device/rss/rss.html", "North America"],
  ["CNBC Finance", "https://www.cnbc.com/id/10000664/device/rss/rss.html", "Global"],
  ["CNBC Asia", "https://www.cnbc.com/id/19832390/device/rss/rss.html", "Asia"],
  ["CNBC Europe", "https://www.cnbc.com/id/19794221/device/rss/rss.html", "Europe"],
  ["CNBC Technology", "https://www.cnbc.com/id/19854910/device/rss/rss.html", "Global"],
  ["CNBC Personal Finance", "https://www.cnbc.com/id/21324812/device/rss/rss.html", "North America"],
  ["NPR Business", "https://feeds.npr.org/1006/rss.xml", "North America"],
  ["BBC Business", "https://feeds.bbci.co.uk/news/business/rss.xml", "Global"],
  ["BBC Technology", "https://feeds.bbci.co.uk/news/technology/rss.xml", "Global"],
  ["BBC Asia", "https://feeds.bbci.co.uk/news/world/asia/rss.xml", "Asia"],
  ["BBC Africa", "https://feeds.bbci.co.uk/news/world/africa/rss.xml", "Africa"],
  ["BBC Latin America", "https://feeds.bbci.co.uk/news/world/latin_america/rss.xml", "Latin America"],
  ["BBC Middle East", "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml", "Middle East"],
  ["DW Business", "https://rss.dw.com/rdf/rss-en-bus", "Europe"],
  ["France 24 Business", "https://www.france24.com/en/business-tech/rss", "Europe"],
  ["Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml", "Middle East"],
  ["Nikkei Asia", "https://asia.nikkei.com/rss/feed/nar", "Asia"],
  ["Channel NewsAsia Business", "https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6936", "Asia"],
  ["Economic Times India", "https://economictimes.indiatimes.com/rssfeedsdefault.cms", "Asia"],
  ["ABC Australia Business", "https://www.abc.net.au/news/feed/51892/rss.xml", "Oceania"],
  ["MercoPress", "https://en.mercopress.com/rss/", "Latin America"],
  ["AllAfrica Business", "https://allafrica.com/tools/headlines/rdf/business/headlines.rdf", "Africa"],
  ["PBS NewsHour Economy", "https://www.pbs.org/newshour/feeds/rss/economy", "North America"],
  ["ABC News Business", "https://abcnews.go.com/abcnews/businessheadlines", "North America"],
  ["ABC News Technology", "https://abcnews.go.com/abcnews/technologyheadlines", "Global"],
  ["NPR Technology", "https://feeds.npr.org/1019/rss.xml", "Global"],
  ["CBS Technology", "https://www.cbsnews.com/latest/rss/technology", "Global"],
  ["Fortune", "https://fortune.com/feed/", "Global"],
  ["The Independent Business", "https://www.independent.co.uk/news/business/rss", "Europe"],
  ["Africanews", "https://www.africanews.com/feed/rss", "Africa"],
  ["RNZ Business", "https://www.rnz.co.nz/rss/business.xml", "Oceania"],
  ["Japan Times", "https://www.japantimes.co.jp/feed/", "Asia"],
  ["Buenos Aires Times", "https://batimes.com.ar/feed", "Latin America"],
  ["Engadget", "https://www.engadget.com/rss.xml", "Global"],
  ["ZDNET", "https://www.zdnet.com/news/rss.xml", "Global"],
  ["Sky News Business", "https://feeds.skynews.com/feeds/rss/business.xml", "Europe"],
  ["CBS MoneyWatch", "https://www.cbsnews.com/latest/rss/moneywatch", "North America"],
  ["Straits Times Business", "https://www.straitstimes.com/news/business/rss.xml", "Asia"],
  ["Daily Sabah Business", "https://www.dailysabah.com/rss/business", "Europe"],
  ["Hurriyet Daily News Economy", "https://www.hurriyetdailynews.com/rss/economy", "Europe"],
  ["Anadolu Agency Economy", "https://www.aa.com.tr/en/rss/default?cat=economy", "Global"],
  ["Anadolu Agency", "https://www.aa.com.tr/en/rss/default?cat=live", "Global"],
  ["The Hindu Business", "https://www.thehindu.com/business/feeder/default.rss", "Asia"],
  ["Mint", "https://www.livemint.com/rss/news", "Asia"],
  ["Mint Technology", "https://www.livemint.com/rss/technology", "Asia"],
  ["Business Standard Economy", "https://www.business-standard.com/rss/economy-102.rss", "Asia"],
  ["Indian Express Business", "https://indianexpress.com/section/business/feed/", "Asia"],
  ["CBC Business", "https://www.cbc.ca/webfeed/rss/rss-business", "North America"],
  ["Global News Money, Canada", "https://globalnews.ca/money/feed/", "North America"],
  ["Mexico News Daily", "https://mexiconewsdaily.com/feed/", "Latin America"],
  ["Agencia Brasil", "https://agenciabrasil.ebc.com.br/en/rss/ultimasnoticias/feed.xml", "Latin America"],
  ["South China Morning Post Business", "https://www.scmp.com/rss/92/feed", "Asia"],
  ["South China Morning Post Tech", "https://www.scmp.com/rss/36/feed", "Asia"],
  ["The Korea Herald", "https://www.koreaherald.com/rss/newsAll", "Asia"],
  ["The Korea Times Business", "https://www.koreatimes.co.kr/www/rss/biz.xml", "Asia"],
  ["Antara News, Indonesia", "https://en.antaranews.com/rss/news.xml", "Asia"],
  ["Inquirer Business, Philippines", "https://business.inquirer.net/feed", "Asia"],
  ["VnExpress Business", "https://e.vnexpress.net/rss/business.rss", "Asia"],
  ["Bangkok Post Business", "https://www.bangkokpost.com/rss/data/business.xml", "Asia"],
  ["Arab News", "https://www.arabnews.com/rss.xml", "Middle East"],
  ["BusinessDay Nigeria", "https://businessday.ng/feed/", "Africa"],
  ["Punch Business, Nigeria", "https://punchng.com/topics/business/feed/", "Africa"],
  ["Premium Times Business, Nigeria", "https://www.premiumtimesng.com/category/business/feed", "Africa"],
  ["Daily Maverick, South Africa", "https://www.dailymaverick.co.za/dmrss/", "Africa"],
  ["Moneyweb, South Africa", "https://www.moneyweb.co.za/feed/", "Africa"],
  ["RTE Business, Ireland", "https://www.rte.ie/feeds/rss/?index=/news/business/", "Europe"],
  ["ANSA, Italy", "https://www.ansa.it/english/news/english_nr_rss.xml", "Europe"],
  ["El Pais in English", "https://feeds.elpais.com/mrss-s/pages/ep/site/english.elpais.com/portada", "Europe"],
  ["Notes from Poland", "https://notesfrompoland.com/feed/", "Europe"],
  ["The Kyiv Independent", "https://kyivindependent.com/news-archive/rss/", "Europe"],
  ["Sydney Morning Herald Business", "https://www.smh.com.au/rss/business.xml", "Oceania"],
  ["BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml", "Global"],
  ["Enab Baladi, Syria", "https://english.enabbaladi.net/feed/", "Middle East"],
  ["Iraqi News", "https://www.iraqinews.com/feed/", "Middle East"],
  ["Iran International", "https://www.iranintl.com/en/feed", "Middle East"],
  ["The National, UAE", "https://www.thenationalnews.com/arc/outboundfeeds/rss/category/business/?outputType=xml", "Middle East"],
  ["TechCrunch", "https://techcrunch.com/feed/", "Global"],
  ["TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/", "Global"],
  ["The Verge AI", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", "Global"],
  ["Ars Technica", "https://feeds.arstechnica.com/arstechnica/technology-lab", "Global"],
  ["IEEE Spectrum AI", "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss", "Global"],
  ["Rest of World", "https://restofworld.org/feed/latest", "Global"],
  ["The Register", "https://www.theregister.com/headlines.atom", "Global"],
  ["Federal Reserve", "https://www.federalreserve.gov/feeds/press_all.xml", "North America", true],
  ["US Bureau of Economic Analysis", "https://apps.bea.gov/rss/rss.xml", "North America", true],
  ["US Bureau of Labor Statistics", "https://www.bls.gov/feed/bls_latest.rss", "North America", true],
  ["US SEC", "https://www.sec.gov/news/pressreleases.rss", "North America", true],
  ["US EIA", "https://www.eia.gov/rss/todayinenergy.xml", "Global", true],
  ["US FTC", "https://www.ftc.gov/feeds/press-release.xml", "North America", true],
  ["European Central Bank", "https://www.ecb.europa.eu/rss/press.html", "Europe", true],
  ["Bank of England", "https://www.bankofengland.co.uk/rss/news", "Europe", true],
  ["Bank of Japan", "https://www.boj.or.jp/en/rss/whatsnew.xml", "Asia", true],
  ["Reserve Bank of Australia", "https://www.rba.gov.au/rss/rss-cb-media-releases.xml", "Oceania", true],
  ["BIS", "https://www.bis.org/doclist/all_pressrels.rss", "Global", true],
  ["WTO", "https://www.wto.org/library/rss/latest_news_e.xml", "Global", true],
];
const PENCERE_SAAT = 72;      // hafta sonu da kapsansın diye 3 gün
const KAYNAK_BASI = 25;

const sonuc = { olusturma: new Date().toISOString(), not: `News from the last ${PENCERE_SAAT} hours, collected from free public feeds.`, haberler: [], kaynaklar: [], hatalar: [] };

const varlik = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function temizle(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, k) => k[0] === "#" ? String.fromCodePoint(k[1].toLowerCase() === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)) : varlik[k.toLowerCase()] ?? m)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ").trim();
}
const etiket = (blok, ad) => blok.match(new RegExp(`<${ad}(?:\\s[^>]*)?>([\\s\\S]*?)</${ad}>`, "i"))?.[1];

function ayikla(xml) {
  const ogeler = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  return ogeler.map((b) => {
    let link = temizle(etiket(b, "link"));
    if (!link) link = b.match(/<link[^>]*href="([^"]+)"/i)?.[1] || temizle(etiket(b, "guid"));
    const tarih = temizle(etiket(b, "pubDate") || etiket(b, "dc:date") || etiket(b, "published") || etiket(b, "updated"));
    return {
      baslik: temizle(etiket(b, "title")),
      ozet: temizle(etiket(b, "description") || etiket(b, "summary") || etiket(b, "content")).slice(0, 500),
      url: link,
      tarih: isNaN(Date.parse(tarih)) ? null : new Date(tarih).toISOString(),
    };
  }).filter((h) => h.baslik && /^https?:\/\//.test(h.url));
}

const sinir = Date.now() - PENCERE_SAAT * 3600e3;
const gorulen = new Set();
// Kaynaklar aynı anda istenir, sonuçlar listedeki sırayla eklenir.
const gelen = await Promise.allSettled(KAYNAKLAR.map(async ([, url]) => {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; mr-wealth-daily/1.0)" }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return ayikla(await r.text());
}));
gelen.forEach((g, i) => {
  const [ad, url, bolge, resmi] = KAYNAKLAR[i];
  if (g.status === "rejected") { sonuc.hatalar.push(`${ad}: ${g.reason.message}`); return; }
  let eklenen = 0;
  for (const h of g.value.filter((h) => h.tarih && Date.parse(h.tarih) >= sinir)) {
    const anahtar = h.url.replace(/[?#].*$/, "");
    if (gorulen.has(anahtar) || eklenen >= KAYNAK_BASI) continue;
    gorulen.add(anahtar);
    sonuc.haberler.push({ kaynak: ad, bolge, ...(resmi ? { resmi: true } : {}), ...h });
    eklenen++;
  }
  sonuc.kaynaklar.push({ ad, url, haber: eklenen });
});
sonuc.haberler.sort((a, b) => (b.tarih || "").localeCompare(a.tarih || ""));

await mkdir(new URL("../veri/", import.meta.url), { recursive: true });
await writeFile(new URL("../veri/haberler.json", import.meta.url), JSON.stringify(sonuc, null, 1) + "\n");
console.log(`${sonuc.haberler.length} haber, ${sonuc.kaynaklar.length} kaynak → veri/haberler.json`);
for (const h of sonuc.hatalar) console.log("! " + h);
if (!sonuc.haberler.length) process.exit(1);
