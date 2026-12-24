// Ücretsiz ve anahtarsız resmî/açık kaynaklardan günün GLOBAL rakamlarını çeker, veri/rakamlar.json'a yazar.
// Sabah yazı işleri bu dosyayı "birinci kaynak" olarak kullanır; scripts/dogrula.mjs de sayıdaki rakamları buradan denetler.
// Bir kaynak çökerse diğerleri yine yazılır, çöken kaynak "hatalar" listesine düşer.
//
// Kaynaklar (17 Aralık 2026'da denendi, hiçbiri anahtar istemiyor):
//   ABD Hazinesi   günlük getiri eğrisi (2, 10, 30 yıl)      NY Fed   efektif faiz ve Fed hedef aralığı
//   ECB            mevduat faizi                              BLS      ABD enflasyonu ve işsizliği
//   Frankfurter    ECB referans kurları (iş günleri)          CoinGecko  Bitcoin, Ethereum
//   gold-api.com   ons altın ve gümüş (anlık)              FRED     S&P 500, Nasdaq, Dow, Nikkei, Brent kapanışları
//   Bank of England ve Bank of Canada   politika faizleri
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { hazineSerisi } from "./hazine.mjs";

const DOSYA = new URL("../veri/rakamlar.json", import.meta.url);
const zaman = new Date().toISOString();
const sonuc = { olusturma: zaman, not: "Automatic. 'degisim' is against the previous business day where 'oncekiGun' is given, otherwise against the previous run or 24 hours; see 'degisimTuru'.", kalemler: {}, hatalar: [] };

let onceki = {};
try { onceki = JSON.parse(await readFile(DOSYA, "utf8")); } catch {}

async function getir(url, tur = "json") {
  const r = await fetch(url, { headers: { "User-Agent": "mr-wealth-daily/1.0" }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return tur === "json" ? r.json() : r.text();
}
const yuvarla = (v, b) => Number(v.toFixed(b));
function ekle(anahtar, ad, deger, birim, kaynak, url, ek = {}) {
  if (typeof deger !== "number" || !isFinite(deger)) throw new Error(`${ad}: geçersiz değer`);
  sonuc.kalemler[anahtar] = { ad, deger: yuvarla(deger, 4), birim, kaynak, url, ...ek };
}
const yuzde = (yeni, eski) => yuvarla(((yeni - eski) / eski) * 100, 2);
async function dene(ad, is) { try { await is(); } catch (e) { sonuc.hatalar.push(`${ad}: ${e.message}`); } }

await Promise.all([
  dene("Frankfurter", async () => {
    const bas = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10);
    const j = await getir(`https://api.frankfurter.dev/v1/${bas}..?base=USD&symbols=EUR,JPY,GBP,CNY,INR,CHF`);
    const g = Object.keys(j.rates).sort(), son = j.rates[g.at(-1)], once = j.rates[g.at(-2)];
    const kur = (anahtar, ad, f, birim) => ekle(anahtar, ad, f(son), birim, "European Central Bank reference rates (via Frankfurter)", "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html", { gun: g.at(-1), oncekiGun: g.at(-2), degisim: yuzde(f(son), f(once)), degisimTuru: "% vs previous business day" });
    kur("eurusd", "Euro in dollars", (r) => 1 / r.EUR, "$");
    kur("gbpusd", "Pound in dollars", (r) => 1 / r.GBP, "$");
    kur("usdjpy", "Dollar in yen", (r) => r.JPY, "");
    kur("usdcny", "Dollar in yuan", (r) => r.CNY, "");
    kur("usdinr", "Dollar in rupees", (r) => r.INR, "");
    kur("usdchf", "Dollar in Swiss francs", (r) => r.CHF, "");
  }),
  dene("US Treasury", async () => {
    const s = await hazineSerisi(40);
    const son = s.at(-1), once = s.at(-2);
    for (const [k, ad] of [["us2y", "US 2-year yield"], ["us10y", "US 10-year yield"], ["us30y", "US 30-year yield"]])
      ekle(k, ad, son[k], "%", "US Department of the Treasury", "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve", { gun: son.gun, oncekiGun: once.gun, degisim: yuvarla(son[k] - once[k], 2), degisimTuru: "points vs previous business day" });
  }),
  dene("NY Fed", async () => {
    const r = (await getir("https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json")).refRates[0];
    ekle("fed_faiz", "Effective federal funds rate", r.percentRate, "%", "Federal Reserve Bank of New York", "https://www.newyorkfed.org/markets/reference-rates/effr", { gun: r.effectiveDate, hedefAralik: `${r.targetRateFrom.toFixed(2)}–${r.targetRateTo.toFixed(2)}%` });
  }),
  dene("ECB", async () => {
    const csv = (await getir("https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=csvdata&detail=dataonly", "text")).trim().split(/\r?\n/);
    const b = csv[0].split(","), v = csv[1].split(",");
    ekle("ecb_faiz", "ECB deposit facility rate", Number(v[b.indexOf("OBS_VALUE")]), "%", "European Central Bank", "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html", { gun: v[b.indexOf("TIME_PERIOD")] });
  }),
  dene("BLS", async () => {
    const seri = async (id) => { const j = await getir(`https://api.bls.gov/publicAPI/v1/timeseries/data/${id}`); if (j.status !== "REQUEST_SUCCEEDED") throw new Error(`${id}: ${j.status}`); return j.Results.series[0].data.filter((x) => /^M(0\d|1[0-2])$/.test(x.period) && isFinite(Number(x.value))); };
    const tufe = await seri("CUUR0000SA0"), son = tufe[0], gecen = tufe.find((x) => x.period === son.period && Number(x.year) === Number(son.year) - 1);
    if (!gecen) throw new Error("CPI: bir yıl öncesi yok");
    ekle("us_enflasyon", "US inflation, 12 months (CPI)", yuvarla((Number(son.value) / Number(gecen.value) - 1) * 100, 1), "%", "US Bureau of Labor Statistics", "https://www.bls.gov/cpi/", { donem: `${son.periodName} ${son.year}` });
    const iss = (await seri("LNS14000000"))[0];
    ekle("us_issizlik", "US unemployment rate", Number(iss.value), "%", "US Bureau of Labor Statistics", "https://www.bls.gov/cps/", { donem: `${iss.periodName} ${iss.year}` });
  }),
  dene("CoinGecko", async () => {
    const j = await getir("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true");
    for (const [k, id, ad] of [["btc", "bitcoin", "Bitcoin"], ["eth", "ethereum", "Ethereum"]])
      ekle(k, ad, j[id].usd, "$", "CoinGecko", `https://www.coingecko.com/en/coins/${id}`, { zaman, degisim: yuvarla(j[id].usd_24h_change, 2), degisimTuru: "% over 24 hours" });
  }),
  // FRED (St. Louis Fed): borsa kapanışları ve Brent. Resmî site olduğu için tek kaynak yeter. Brent birkaç gün geriden gelir.
  ...[["sp500", "SP500", "S&P 500", ""], ["nasdaq", "NASDAQCOM", "Nasdaq", ""], ["dow", "DJIA", "Dow Jones", ""], ["nikkei", "NIKKEI225", "Nikkei 225, Japan", ""], ["brent", "DCOILBRENTEU", "Brent crude, per barrel", "$"]].map(([k, seri, ad, birim]) => dene(ad, async () => {
    const bas = new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10);
    const s = (await getir(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seri}&cosd=${bas}`, "text")).trim().split(/\r?\n/).slice(1).map((x) => x.split(",")).filter(([g, v]) => /^\d{4}-\d{2}-\d{2}$/.test(g) && Number(v) > 0);
    if (s.length < 2) throw new Error("yeterli gün yok");
    const [gun, v] = s.at(-1), [oncekiGun, o] = s.at(-2);
    ekle(k, ad, Number(v), birim, "FRED, Federal Reserve Bank of St. Louis", `https://fred.stlouisfed.org/series/${seri}`, { gun, oncekiGun, degisim: yuzde(Number(v), Number(o)), degisimTuru: "% vs previous business day" });
  })),
  dene("Bank of England", async () => {
    const g = new Date(Date.now() - 15 * 864e5), ay = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][g.getUTCMonth()];
    const s = (await getir(`https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=${String(g.getUTCDate()).padStart(2, "0")}/${ay}/${g.getUTCFullYear()}&Dateto=now&SeriesCodes=IUDBEDR&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N`, "text")).trim().split(/\r?\n/).at(-1).split(",");
    ekle("boe_faiz", "Bank Rate", Number(s[1]), "%", "Bank of England", "https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate", { gun: new Date(s[0] + " UTC").toISOString().slice(0, 10) });
  }),
  dene("Bank of Canada", async () => {
    const o = (await getir("https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1")).observations[0];
    ekle("boc_faiz", "Overnight rate target", Number(o.V39079.v), "%", "Bank of Canada", "https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/", { gun: o.d });
  }),
  ...[["gold", "XAU", "Gold, per ounce"], ["silver", "XAG", "Silver, per ounce"]].map(([k, kod, ad]) => dene(ad, async () => {
    const x = await getir(`https://api.gold-api.com/price/${kod}`);
    // Veri günde birkaç kez çekilir: son 30 saatin fiyatları "izler"de tutulur, 24 saate en yakın olanla
    // (20-30 saat arası) karşılaştırılır. Böylesi yoksa değişim yazılmaz (yanlış rakam olmasın).
    const saat = (t) => (Date.parse(zaman) - Date.parse(t)) / 36e5, eski = onceki.kalemler?.[k];
    const izler = [...(eski?.izler || (eski?.zaman ? [{ zaman: eski.zaman, deger: eski.deger }] : [])), { zaman: x.updatedAt, deger: x.price }]
      .filter((i, n, l) => saat(i.zaman) < 30 && l.findIndex((j) => j.zaman === i.zaman) === n);
    const dun = izler.filter((i) => saat(i.zaman) > 20).sort((p, q) => Math.abs(saat(p.zaman) - 24) - Math.abs(saat(q.zaman) - 24))[0];
    ekle(k, ad, x.price, "$", "gold-api.com", "https://gold-api.com", { zaman: x.updatedAt, ...(dun ? { degisim: yuzde(x.price, dun.deger), degisimTuru: "% over about 24 hours" } : {}), izler });
  })),
]);

// İkinci kaynak: resmî olmayan rakamlar (altın, gümüş, kripto) başka bir piyasayla karşılaştırılır.
// Fark %2'yi geçerse rakam dosyadan ÇIKARILIR: yanlış bilgi yerine eksik bilgi.
const ikinci = async (k, ad, url, al) => dene(`${k} ikinci kaynak`, async () => {
  const x = sonuc.kalemler[k]; if (!x) return;
  const v = Number(al(await getir(url)));
  if (!isFinite(v) || !v) throw new Error("ikinci kaynak değer vermedi");
  const fark = yuzde(v, x.deger);
  if (Math.abs(fark) > 2) { delete sonuc.kalemler[k]; throw new Error(`kaynaklar uyuşmuyor (${x.deger} / ${v}), rakam çıkarıldı`); }
  x.ikinciKaynak = { ad, url: { btc: "https://www.coinbase.com/price/bitcoin", eth: "https://www.coinbase.com/price/ethereum", gold: "https://www.coingecko.com/en/coins/pax-gold" }[k], deger: v, farkYuzde: fark };
});
await Promise.all([
  ikinci("btc", "Coinbase", "https://api.coinbase.com/v2/prices/BTC-USD/spot", (j) => j.data.amount),
  ikinci("eth", "Coinbase", "https://api.coinbase.com/v2/prices/ETH-USD/spot", (j) => j.data.amount),
  ikinci("gold", "CoinGecko (PAX Gold, one token per ounce)", "https://api.coingecko.com/api/v3/simple/price?ids=pax-gold&vs_currencies=usd", (j) => j["pax-gold"].usd),
]);

await mkdir(new URL("../veri/", import.meta.url), { recursive: true });
await writeFile(DOSYA, JSON.stringify(sonuc, null, 2) + "\n");
const adet = Object.keys(sonuc.kalemler).length;
console.log(`${adet} rakam yazıldı → veri/rakamlar.json`);
for (const h of sonuc.hatalar) console.log("! " + h);
if (adet === 0) process.exit(1);
