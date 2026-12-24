// MR. WEALTH DAILY: bir sayının (günlük JSON dosyasının) doğrulayıcısı.
// Hem tarayıcıda (index.html) hem Node'da (scripts/dogrula.mjs) aynı kurallar çalışır.
// dogrula(sayi) → { hatalar: [...], uyarilar: [...] }. Hata varsa sayı yayınlanmaz.

export const KOSELER = {
  "The Morning Note": "The Editors",
  "The Market Compass": "The Markets Desk",
  "Money at Home": "The Personal Finance Desk",
};

// Al/sat tavsiyesi ve abartı sayılan ifadeler.
const YASAK = [
  /\byou should (buy|sell)\b/i, /\bwe recommend (buying|selling)\b/i, /\b(buy|sell) now\b/i,
  /\bguaranteed (return|returns|profit|profits|gain|gains)\b/i, /\brisk[- ]free (return|profit)\b/i,
  /\bdon'?t miss (out|this)\b/i, /\bbuying opportunity\b/i, /\bcan'?t lose\b/i, /\bsure thing\b/i,
  /\b(delve|buckle up|game[- ]changer|in today'?s fast[- ]paced world)\b/i,
  /lorem ipsum/i, /\bTODO\b/, /\bXXX\b/, /\{\{|\}\}/, /<\s*script/i,
];

const TARIH = /^\d{4}-\d{2}-\d{2}$/;

// Daily Lesson seviyeleri (mufredat.json ile aynı sıra).
export const SEVIYELER = ["The basics", "Debt and protection", "Investing from zero", "How markets and economies work", "Taxes, retirement and family", "Thinking like an owner"];

// İki dakikalık özetteki bağlantıların gidebileceği bölümler.
export const BOLUM_ADI = { front: "The lead", markets: "Markets", outlook: "Price outlook", file: "The File", world: "The World", tech: "AI & Tech", lesson: "Daily Lesson", next: "What could happen", cal: "Calendar" };

// Gazete tamamen globaldir: haberler bu bölgelerden gelir, bir sayıda en az 4 farklı bölge olur.
export const BOLGELER = ["Global", "North America", "Latin America", "Europe", "Middle East", "Africa", "Asia", "Oceania"];

// Haritadaki yer: iki harfli ülke kodu ya da bu özel yerlerden biri (harita-veri.js ile aynı).
export const OZEL_YER = ["EU", "GULF", "RED_SEA"];

// Her sayfada sabit duran ibare.
export const UYARI = "Not investment advice";

// Karikatürün sabit karakterleri (edit-studio/kaggle/karikatur/karikatur.py ile aynı olmalı).
export const KARAKTERLER = ["ashford", "hobbs", "nora"];

// Doğruluk: tek kaynak ancak resmî kurumsa yeter (devlet, merkez bankası, uluslararası kuruluş);
// değilse farklı bir kuruluştan ikinci kaynak şarttır.
const RESMI = /(^|\.)(gov|gov\.[a-z]{2}|gouv\.fr|gc\.ca|go\.jp|go\.kr|gob\.[a-z]{2}|europa\.eu|bundesbank\.de|destatis\.de|insee\.fr|istat\.it|bankofengland\.co\.uk|newyorkfed\.org|stlouisfed\.org|boj\.or\.jp|rbi\.org\.in|snb\.ch|norges-bank\.no|riksbank\.se|bok\.or\.kr|bankofcanada\.ca|banxico\.org\.mx|resbank\.co\.za|imf\.org|worldbank\.org|oecd\.org|bis\.org|wto\.org|iea\.org|opec\.org|un\.org|ilo\.org)$/i;
const sunucu = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
export const resmiMi = (u) => RESMI.test(sunucu(u));
// bbc.co.uk gibi iki parçalı uzantılarda üç parçaya bakılır.
export const alanAdi = (u) => { const p = sunucu(u).split("."); return p.slice(/^(co|com|org|net|ac)$/.test(p.at(-2)) ? -3 : -2).join("."); };

const GUNLER = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const AYLAR = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const kelime = (t) => String(t || "").trim().split(/\s+/).filter(Boolean).length;

// Reklam kuralları (Better Ads + AdSense yerleşim ilkeleri + gazetenin güveni). Boş liste = geçerli.
export const REKLAM_YERLERI = ["ozet", "teknoloji", "ders"];
const REKLAM_YASAK = /\b(crypto|bitcoin|token|presale|forex|fx trading|cfds?|binary options?|casino|betting|gambl\w*|payday|get rich|guaranteed|risk[- ]free|double your|signals?)\b/i;
export function reklamGecerli(r) {
  const h = [], yazi = (k, en) => { if (typeof r?.[k] !== "string" || !r[k].trim() || r[k].length > en) h.push(`${k}: 1-${en} karakter olmalı`); };
  yazi("reklamveren", 60); yazi("baslik", 70); yazi("metin", 160);
  if (!REKLAM_YERLERI.includes(r?.yer)) h.push(`yer: ${REKLAM_YERLERI.join(" / ")} olmalı`);
  if (!/^https:\/\/[^\s]+\.[^\s]+/.test(r?.url || "")) h.push("url: https:// ile başlamalı");
  if (r?.gorsel != null && !/^reklam\/[\w-]+\.(webp|png|jpg)$/.test(r.gorsel)) h.push("gorsel: reklam/ klasöründe bir resim olmalı");
  if (!TARIH.test(r?.baslangic || "") || !TARIH.test(r?.bitis || "") || r.baslangic > r.bitis) h.push("baslangic ve bitis: YYYY-AA-GG olmalı");
  if (REKLAM_YASAK.test([r?.reklamveren, r?.baslik, r?.metin].join(" "))) h.push("yasak konu: kripto, forex, kumar ya da kazanç vaadi");
  return h;
}

export function dogrula(d) {
  const hatalar = [], uyarilar = [];
  const hata = (m) => hatalar.push(m), uyari = (m) => uyarilar.push(m);
  const metin = (v, yer, min = 1) => {
    if (typeof v !== "string" || v.trim().length < min) { hata(`${yer}: en az ${min} karakterlik metin olmalı`); return false; }
    return true;
  };
  const dizi = (v, yer, min, max) => {
    if (!Array.isArray(v)) { hata(`${yer}: liste olmalı`); return []; }
    if (v.length < min) hata(`${yer}: en az ${min} öğe olmalı (şu an ${v.length})`);
    if (max != null && v.length > max) hata(`${yer}: en fazla ${max} öğe olmalı (şu an ${v.length})`);
    return v;
  };
  const nesne = (v, yer) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) { hata(`${yer}: nesne olmalı`); return {}; }
    return v;
  };

  // Resmî kaynak tek başına yeter; değilse farklı bir kuruluştan ikinci kaynak şart.
  const ikiKaynak = (o, y) => {
    const a = o?.kaynak?.url || "", b = o?.ikinciKaynak?.url || "";
    if (!/^https:\/\//.test(a)) return hata(`${y}.kaynak.url: https:// ile başlayan kaynak şart`);
    if (b && !/^https:\/\//.test(b)) return hata(`${y}.ikinciKaynak.url: https:// ile başlamalı`);
    if (!resmiMi(a) && !resmiMi(b) && (!b || alanAdi(a) === alanAdi(b))) hata(`${y}: resmî kaynak yok; farklı bir kuruluştan ikinciKaynak {ad,url} şart`);
  };

  if (!d || typeof d !== "object") return { hatalar: ["Sayı bir JSON nesnesi değil"], uyarilar };

  if (typeof d.tarih !== "string" || !TARIH.test(d.tarih) || isNaN(Date.parse(d.tarih))) hata("tarih: YYYY-AA-GG biçiminde olmalı");
  else {
    const g = new Date(d.tarih + "T12:00:00Z");
    const dogru = `${GUNLER[g.getUTCDay()]}, ${g.getUTCDate()} ${AYLAR[g.getUTCMonth()]} ${g.getUTCFullYear()}`;
    if (d.tarihMetni !== dogru) hata(`tarihMetni: "${dogru}" olmalı`);
  }
  if (!Number.isInteger(d.sayi) || d.sayi < 1) hata("sayi: 1 veya daha büyük tam sayı olmalı");
  if (d.notlar != null) metin(d.notlar, "notlar");
  metin(d.gununOzeti, "gununOzeti", 60);

  // İki dakikalık özet: okur sadece bunu okusa bile günün her şeyinden haberi olsun.
  const iki = dizi(d.ikiDakika, "ikiDakika", 6, 8);
  iki.forEach((x, i) => {
    const y = `ikiDakika[${i}]`;
    metin(x?.konu, `${y}.konu`, 2); metin(x?.metin, `${y}.metin`, 40);
    if (kelime(x?.metin) > 45) hata(`${y}.metin: en fazla 45 kelime olmalı (şu an ${kelime(x.metin)})`);
    if (!(x?.git in BOLUM_ADI)) hata(`${y}.git: ${Object.keys(BOLUM_ADI).join(" / ")} olmalı`);
  });
  const ikiToplam = kelime(d.gununOzeti) + iki.reduce((t, x) => t + kelime(x?.metin), 0);
  if (ikiToplam > 400) hata(`gununOzeti + ikiDakika: toplam en fazla 400 kelime olmalı (şu an ${ikiToplam}); iki dakikada okunmalı`);

  const M = nesne(d.manset, "manset");
  metin(M.ustBaslik, "manset.ustBaslik"); metin(M.baslik, "manset.baslik", 10); metin(M.spot, "manset.spot", 40);
  dizi(M.ozet, "manset.ozet", 2, 5).forEach((x, i) => metin(x, `manset.ozet[${i}]`, 10));

  dizi(d.ikinciMansetler, "ikinciMansetler", 2, 3).forEach((a, i) => {
    metin(a?.ustBaslik, `ikinciMansetler[${i}].ustBaslik`); metin(a?.baslik, `ikinciMansetler[${i}].baslik`, 8); metin(a?.spot, `ikinciMansetler[${i}].spot`, 20);
  });

  // Günün rakamı: kısa, kaynaklı ve sayının başka bir yerinde de aynen geçen bir rakam.
  const GR = nesne(d.gununRakami, "gununRakami");
  if (metin(GR.rakam, "gununRakami.rakam", 1) && (GR.rakam.length > 13 || !/\d/.test(GR.rakam))) hata("gununRakami.rakam: en fazla 13 karakter olmalı ve rakam içermeli");
  if (metin(GR.metin, "gununRakami.metin", 30) && GR.metin.length > 150) hata("gununRakami.metin: en fazla 150 karakter olmalı");
  if (!(GR.git in BOLUM_ADI)) hata(`gununRakami.git: ${Object.keys(BOLUM_ADI).join(" / ")} olmalı`);
  ikiKaynak(GR, "gununRakami");
  if (GR.rakam && !JSON.stringify({ ...d, gununRakami: null }).includes(GR.rakam)) hata("gununRakami.rakam: bu rakam gazetenin başka bir yerinde aynen geçmiyor");

  dizi(d.piyasalar, "piyasalar", 6, 12).forEach((m, i) => {
    const y = `piyasalar[${i}]`;
    metin(m?.ad, `${y}.ad`); metin(m?.deger, `${y}.deger`); metin(m?.degisim, `${y}.degisim`); metin(m?.neden, `${y}.neden`, 20);
    if (!["up", "down", "flat"].includes(m?.yon)) hata(`${y}.yon: up, down veya flat olmalı`);
    if (typeof m?.deger === "string" && !/\d/.test(m.deger)) hata(`${y}.deger: rakam içermiyor`);
    ikiKaynak(m, y);
  });

  dizi(d.faiz, "faiz", 3, 8).forEach((f, i) => {
    metin(f?.kurum, `faiz[${i}].kurum`); metin(f?.mevcut, `faiz[${i}].mevcut`); metin(f?.beklenti, `faiz[${i}].beklenti`);
  });

  const D = nesne(d.dosya, "dosya");
  metin(D.ustBaslik, "dosya.ustBaslik"); metin(D.baslik, "dosya.baslik", 10);
  dizi(D.paragraflar, "dosya.paragraflar", 3, 8).forEach((p, i) => metin(p, `dosya.paragraflar[${i}]`, 80));
  if (D.kutular != null) dizi(D.kutular, "dosya.kutular", 0, 4).forEach((k, i) => { metin(k?.baslik, `dosya.kutular[${i}].baslik`); metin(k?.metin, `dosya.kutular[${i}].metin`, 20); });

  const haber = (liste, ad, min, max, ekAlan) => dizi(liste, ad, min, max).forEach((g, i) => {
    const y = `${ad}[${i}]`;
    metin(g?.etiket, `${y}.etiket`); metin(g?.baslik, `${y}.baslik`, 8); metin(g?.metin, `${y}.metin`, 40); metin(g?.[ekAlan], `${y}.${ekAlan}`, 15);
    if (!BOLGELER.includes(g?.bolge)) hata(`${y}.bolge: ${BOLGELER.join(" / ")} olmalı`);
    ikiKaynak(g, y);
  });
  haber(d.gundem, "gundem", 5, 8, "etki");
  // Harita: yeri belli her dünya haberi haritada numarasıyla durur.
  (Array.isArray(d.gundem) ? d.gundem : []).forEach((g, i) => {
    if (g?.harita == null ? g?.bolge !== "Global" : !/^[A-Z]{2}$/.test(g.harita) && !OZEL_YER.includes(g.harita)) hata(`gundem[${i}].harita: haberin geçtiği ülkenin iki harfli kodu (NG, JP...) ya da ${OZEL_YER.join(" / ")} olmalı`);
  });
  const G = Array.isArray(d.gundem) ? d.gundem : [], bolgeler = new Set(G.map((g) => g?.bolge));
  if (bolgeler.size < 4) hata(`gundem: gazete globaldir, en az 4 farklı bölge olmalı (şu an ${bolgeler.size}: ${[...bolgeler].join(", ")})`);
  if (G.filter((g) => g?.bolge === "North America").length * 2 > G.length) hata("gundem: haberlerin yarısından fazlası Kuzey Amerika'dan olamaz");
  haber(d.teknoloji, "teknoloji", 4, 7, "neden");
  if (iki.filter((x) => x?.git === "tech").length < 2) hata('ikiDakika: en az 2 madde yapay zekâ ve teknolojiden olmalı (git: "tech")');

  // Fiyat beklentileri: 18 Ekim 2026 sayısından itibaren zorunlu. Her beklentinin "kim diyor" ve kaynağı olmalı.
  if (d.beklentiler == null) {
    if (typeof d.tarih === "string") hata("beklentiler: bu bölüm zorunlu (en az 4 konu)");
  } else dizi(d.beklentiler, "beklentiler", 4, 6).forEach((b, i) => {
    const y = `beklentiler[${i}]`;
    metin(b?.konu, `${y}.konu`); metin(b?.ozet, `${y}.ozet`, 30); metin(b?.neden, `${y}.neden`, 20); metin(b?.kimDiyor, `${y}.kimDiyor`, 5); metin(b?.vade, `${y}.vade`);
    if (!["yukari", "asagi", "yatay", "belirsiz"].includes(b?.yon)) hata(`${y}.yon: yukari, asagi, yatay veya belirsiz olmalı`);
    if (!/^https:\/\//.test(b?.kaynak?.url || "")) hata(`${y}.kaynak.url: her beklentinin https:// ile başlayan bir kaynağı olmalı`);
  });

  // Daily Lesson: mufredat.json sırasıyla ilerleyen kalıcı bir para dersi.
  // Sıra ve tekrar denetimi scripts/dogrula.mjs içinde (geçmiş sayılara bakmak gerekiyor).
  const L = nesne(d.ders, "ders");
  if (!Number.isInteger(L.no) || L.no < 1) hata("ders.no: 1 veya daha büyük tam sayı olmalı");
  if (!/^[a-z0-9-]{3,}$/.test(L.id || "")) hata("ders.id: mufredat.json'daki id olmalı");
  if (!Number.isInteger(L.seviye) || L.seviye < 1 || L.seviye > SEVIYELER.length) hata(`ders.seviye: 1-${SEVIYELER.length} olmalı`);
  metin(L.baslik, "ders.baslik", 5); metin(L.ozet, "ders.ozet", 30);
  dizi(L.paragraflar, "ders.paragraflar", 2, 4).forEach((p, i) => metin(p, `ders.paragraflar[${i}]`, 60));
  const O = nesne(L.ornek, "ders.ornek");
  metin(O.baslik, "ders.ornek.baslik", 5); metin(O.metin, "ders.ornek.metin", 40);
  if (typeof O.metin === "string" && !/\d/.test(O.metin)) hata("ders.ornek.metin: rakamlı bir örnek olmalı");
  metin(L.bugun, "ders.bugun", 20);
  if (!/^https:\/\//.test(L.kaynak?.url || "")) hata("ders.kaynak.url: https:// ile başlayan kaynak şart");

  // Günün karikatürü: tek kare, kara mizah (çizim görseli + alt yazı).
  if (d.karikatur != null) {
    const KR = nesne(d.karikatur, "karikatur");
    metin(KR.baslik, "karikatur.baslik", 3); metin(KR.dayanak, "karikatur.dayanak", 20);
    if (metin(KR.altyazi, "karikatur.altyazi", 4) && KR.altyazi.length > 140) hata("karikatur.altyazi: en fazla 140 karakter olmalı");
    if (KR.gorsel != null && !/^karikatur\/[\w-]+\.(webp|png|jpg)$/.test(KR.gorsel)) hata("karikatur.gorsel: karikatur/ klasöründe bir görsel olmalı");
    if (KR.gorsel == null) uyari("karikatur.gorsel: çizim henüz yok, bölüm sayfada görünmez");
    if (metin(KR.cizim, "karikatur.cizim", 60) && /\b(coins?|banknotes?|dollar bills?|cash|money)\b/i.test(KR.cizim)) hata("karikatur.cizim: çizimde para olmaz (para kuralı: yalnızca bizim W coin)");
    dizi(KR.karakterler, "karikatur.karakterler", 0, 2).forEach((k) => { if (!KARAKTERLER.includes(k)) hata(`karikatur.karakterler: "${k}" yok; ${KARAKTERLER.join(" / ")} olmalı`); });
  }
  const goruldu = new Set();
  dizi(d.koseYazilari, "koseYazilari", 1, 3).forEach((c, i) => {
    const y = `koseYazilari[${i}]`;
    if (!(c?.kose in KOSELER)) hata(`${y}.kose: ${Object.keys(KOSELER).join(" / ")} olmalı`);
    else {
      if (c.imza !== KOSELER[c.kose]) hata(`${y}.imza: "${KOSELER[c.kose]}" olmalı (köşelerde kişi adı kullanılmaz)`);
      if (goruldu.has(c.kose)) hata(`${y}.kose: aynı köşe iki kez var`);
      goruldu.add(c.kose);
    }
    metin(c?.baslik, `${y}.baslik`, 8);
    // Köşe yazısı, konuyla ilgili gerçek bir kişinin KAMUYA AÇIK sözüne/görüşüne dayanır; uydurma alıntı yok, kaynak şart.
    const I = nesne(c?.ilham, `${y}.ilham`);
    metin(I.kisi, `${y}.ilham.kisi`, 3); metin(I.kim, `${y}.ilham.kim`, 3); metin(I.ne, `${y}.ilham.ne`, 20);
    if (!/^https:\/\//.test(I.kaynak?.url || "")) hata(`${y}.ilham.kaynak.url: https:// ile başlayan kaynak şart`);
    dizi(c?.paragraflar, `${y}.paragraflar`, 2, 4).forEach((p, j) => metin(p, `${y}.paragraflar[${j}]`, 40));
  });

  const S = nesne(d.senaryolar, "senaryolar");
  dizi(S.olumlu, "senaryolar.olumlu", 1, 5).forEach((x, i) => metin(x, `senaryolar.olumlu[${i}]`, 10));
  dizi(S.olumsuz, "senaryolar.olumsuz", 1, 5).forEach((x, i) => metin(x, `senaryolar.olumsuz[${i}]`, 10));
  if (S.riskler != null) metin(S.riskler, "senaryolar.riskler");
  if (typeof S.uyari !== "string" || !/not investment advice/i.test(S.uyari)) hata('senaryolar.uyari: "not investment advice" ifadesini içermeli');

  dizi(d.ajanda, "ajanda", 1, 12).forEach((a, i) => {
    metin(a?.gun, `ajanda[${i}].gun`); metin(a?.olay, `ajanda[${i}].olay`, 5);
    if (!["yuksek", "orta"].includes(a?.onem)) hata(`ajanda[${i}].onem: yuksek veya orta olmalı`);
  });

  dizi(d.sozluk, "sozluk", 2, 6).forEach((s, i) => { metin(s?.terim, `sozluk[${i}].terim`); metin(s?.aciklama, `sozluk[${i}].aciklama`, 30); });

  // Düzeltmeler: eski sayılar sessizce değiştirilmez; yanlış, sonraki sayıda (ya da aynı gün bu sayıda) açıkça düzeltilir.
  if (d.duzeltmeler != null) dizi(d.duzeltmeler, "duzeltmeler", 0, 5).forEach((x, i) => {
    metin(x?.metin, `duzeltmeler[${i}].metin`, 25);
    if (!TARIH.test(x?.tarih || "") || (typeof d.tarih === "string" && x.tarih > d.tarih)) hata(`duzeltmeler[${i}].tarih: YYYY-AA-GG olmalı ve sayının tarihinden sonra olamaz`);
  });
  dizi(d.teyitNotlari, "teyitNotlari", 0, 15).forEach((n, i) => metin(n, `teyitNotlari[${i}]`, 10));

  const urller = new Set();
  dizi(d.kaynaklar, "kaynaklar", 8, 60).forEach((k, i) => {
    metin(k?.baslik, `kaynaklar[${i}].baslik`);
    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(k?.url || "")) hata(`kaynaklar[${i}].url: geçerli bir https:// adresi olmalı`);
    else if (urller.has(k.url)) uyari(`kaynaklar[${i}]: aynı adres iki kez var`);
    else urller.add(k.url);
  });

  // Haber kaynakları, kaynaklar listesinde de yer almalı.
  for (const g of [...["piyasalar", "gundem", "teknoloji", "beklentiler"].flatMap((k) => (Array.isArray(d[k]) ? d[k] : [])), d.ders])
    for (const u of [g?.kaynak?.url, g?.ikinciKaynak?.url]) if (u && !urller.has(u)) uyari(`"${g.baslik || g.konu || g.ad}": ${u} kaynaklar listesinde yok`);

  // Tüm metinlerde yasak ifade taraması.
  const metinler = [];
  (function topla(v) {
    if (typeof v === "string") metinler.push(v);
    else if (v && typeof v === "object") Object.values(v).forEach(topla);
  })(d);
  for (const r of YASAK) {
    const m = metinler.find((s) => r.test(s));
    if (m) hata(`Yasak ifade (${r}) şu metinde: "${m.slice(0, 80)}…"`);
  }

  // Kaldırılan eski alanlar artık kullanılmıyor.
  for (const k of ["shorts", "isFikirleri", "kisiselGelisim"]) if (k in d) uyari(`${k}: bu alan kaldırıldı, sayfada gösterilmez`);
  if (S.seviyeler) uyari("senaryolar.seviyeler: bu alan kaldırıldı, sayfada gösterilmez");

  return { hatalar, uyarilar };
}
