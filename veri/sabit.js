/*
 * PortoFinans sitesinin elle tutulan tek dosyası.
 *
 * Faiz ve enflasyon kendiliğinden Merkez Bankası'nın açık sayfalarından gelir; buradaki değerler
 * yalnızca servis cevap vermezse gösterilen son bilinen değerlerdir.
 *
 * Yılda bir yapılacaklar:
 *   - Aralık sonu: yeni asgari ücreti `asgariUcret` içine ekle.
 *   - Merkez Bankası yeni yılın toplantı tarihlerini açıklayınca `takvim`e ekle.
 *   - TÜİK yeni yılın veri takvimini açıklayınca enflasyon tarihlerindeki
 *     `tahmini: true` işaretini kaldır, kayan tarih varsa düzelt.
 */

// @portofinans'ın Instagram hesap numarası (gizli değil, Meta panelinde görünür).
export const IG_HESAP_ID = '17841471430720116';

// Servis cevap vermezse gösterilecek son bilinen değerler.
export const yedek = {
  politikaFaizi: { oran: 36, birYilOnce: 38 },
  tufe: { donem: '2026-11', yillik: 30.08, oncekiYillik: 29.77, onIkiAylikOrtalama: 31.13 },
};

// Net asgari ücret, yürürlüğe girdiği yıla göre.
export const asgariUcret = [
  { yil: 2026, net: 28075.5 },
];

/*
 * Veri takvimi. Geçmiş tarihler sitede kendiliğinden gizlenir.
 * tur: faiz | ozet | rapor | enflasyon | asgari
 * ay: true  → gün belli değil, yalnız ay gösterilir
 * tahmini: true → resmî takvim henüz açıklanmadı, kurala göre tahmin
 */
export const takvim = [
  // geçmiş kararlar sitede görünmez; faiz kartındaki "… kararında" cümlesi için tutulur
  { tarih: '2026-10-22', tur: 'faiz', baslik: 'Faiz kararı', kurum: 'TCMB' },
  { tarih: '2026-12-10', tur: 'faiz', baslik: 'Faiz kararı', kurum: 'TCMB' },
  { tarih: '2026-12-17', tur: 'ozet', baslik: 'Faiz toplantısının özeti', kurum: 'TCMB' },
  { tarih: '2026-12-31', tur: 'asgari', baslik: '2027 asgari ücreti', kurum: 'ÇSGB', ay: true },
  { tarih: '2027-01-04', tur: 'enflasyon', baslik: 'Aralık enflasyonu, memur ve emekli zammı', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-01-21', tur: 'faiz', baslik: 'Faiz kararı', kurum: 'TCMB' },
  { tarih: '2027-01-28', tur: 'ozet', baslik: 'Faiz toplantısının özeti', kurum: 'TCMB' },
  { tarih: '2027-02-03', tur: 'enflasyon', baslik: 'Ocak enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-02-11', tur: 'rapor', baslik: 'Merkez Bankası Enflasyon Raporu', kurum: 'TCMB' },
  { tarih: '2027-03-03', tur: 'enflasyon', baslik: 'Şubat enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-03-18', tur: 'faiz', baslik: 'Faiz kararı', kurum: 'TCMB' },
  { tarih: '2027-03-25', tur: 'ozet', baslik: 'Faiz toplantısının özeti', kurum: 'TCMB' },
  { tarih: '2027-04-05', tur: 'enflasyon', baslik: 'Mart enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-04-22', tur: 'faiz', baslik: 'Faiz kararı', kurum: 'TCMB' },
  { tarih: '2027-04-29', tur: 'ozet', baslik: 'Faiz toplantısının özeti', kurum: 'TCMB' },
  { tarih: '2027-05-03', tur: 'enflasyon', baslik: 'Nisan enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-05-13', tur: 'rapor', baslik: 'Merkez Bankası Enflasyon Raporu', kurum: 'TCMB' },
  { tarih: '2027-06-03', tur: 'enflasyon', baslik: 'Mayıs enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-06-10', tur: 'faiz', baslik: 'Faiz kararı', kurum: 'TCMB' },
  { tarih: '2027-06-17', tur: 'ozet', baslik: 'Faiz toplantısının özeti', kurum: 'TCMB' },
  { tarih: '2027-07-05', tur: 'enflasyon', baslik: 'Haziran enflasyonu, memur ve emekli zammı', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-08-03', tur: 'enflasyon', baslik: 'Temmuz enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-09-03', tur: 'enflasyon', baslik: 'Ağustos enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-10-04', tur: 'enflasyon', baslik: 'Eylül enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-11-03', tur: 'enflasyon', baslik: 'Ekim enflasyonu', kurum: 'TÜİK', tahmini: true },
  { tarih: '2027-12-03', tur: 'enflasyon', baslik: 'Kasım enflasyonu', kurum: 'TÜİK', tahmini: true },
];

// Instagram bağlantısı kurulana kadar ve bağlantı koparsa gösterilen gönderiler.
export const gonderiler = [
  { img: 'ig-01', u: 'https://www.instagram.com/p/DfSeiSjDSHN/', d: '3 Kasım 2026', c: "ABD'nin Türk çeliğine uyguladığı ek vergiler üzerine Borusan, Teksas'ta başlattığı yatırımları dört tesise çıkararak üretimini ABD'ye taşıdı." },
  { img: 'ig-02', u: 'https://www.instagram.com/p/DfRZ1glDfjj/', d: '3 Kasım 2026', c: 'Ticaret Bakanı Ömer Bolat, ekim ayında mal ihracatının yıllık bazda yüzde 8,1 artarak 25,9 milyar dolara ulaştığını açıkladı.' },
  { img: 'ig-04', u: 'https://www.instagram.com/p/DfHGpFijZoE/', d: '', c: 'Türk-İş araştırmasına göre ekimde açlık sınırı 38 bin 24 TL, yoksulluk sınırı 123 bin 856 TL oldu.' },
  { img: 'ig-05', u: 'https://www.instagram.com/p/DfB5nfvjd25/', d: '', c: "Türkiye'nin ihracatı eylülde yüzde 15,3 artışla 25 milyar 967 milyon dolara ulaştı." },
  { img: 'ig-06', u: 'https://www.instagram.com/p/DfAIUbmjaAl/', d: '', c: "Bloomberg HT'nin Ekim enflasyon anketinde 16 kurumun medyan beklentisi yıllık yüzde 29,59 oldu." },
  { img: 'ig-07', u: 'https://www.instagram.com/p/De_6zSLjQ4P/', d: '', c: "Bakan Bayraktar: Akkuyu elektriği 2027'den itibaren sistemde kullanılacak." },
  { img: 'ig-09', u: 'https://www.instagram.com/p/De_U0XDDbtJ/', d: '', c: 'İşsiz sayısı eylülde 198 bin kişi artarak 2 milyon 967 bine çıktı, işsizlik oranı yüzde 8,4 oldu. (TÜİK)' },
  { img: 'ig-10', u: 'https://www.instagram.com/p/De8242YjcLs/', d: '', c: 'Fed, ECB ve BoJ bu hafta para politikası kararlarını açıklayacak.' },
  { img: 'ig-11', u: 'https://www.instagram.com/p/De1IgecDQGG/', d: '', c: 'BIST 100 endeksi yüzde 2 düşüşle 11 bin puanın altını test etti.' },
  { img: 'ig-12', u: 'https://www.instagram.com/p/Dey4TLFjVJy/', d: '22 Ekim 2026', c: "TCMB, politika faizini 100 baz puan indirerek yüzde 37'den yüzde 36'ya çekti." },
  { img: 'ig-08', u: 'https://www.instagram.com/p/De_ijbHjVV7/', d: '', c: 'SPK kararının ardından Borsa İstanbul, üç Tera Portföy fonunun işlemlerini kapattı.' },
];
