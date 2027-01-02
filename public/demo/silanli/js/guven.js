// Güven ve iletişim: fiyata dahil olanlar, WhatsApp mesajı, numune ve yorum kayıtlarının süzgeci. Sayfaya dokunmaz.
import { FIRMA, MALZEME, GOVDE_MALZEME } from './ayar.js';
import { kur, malz, tipAdi, fiyat, tl, olcu } from './mobilya.js';

// Yalnız koşullar ve sık sorulan sorular sayfalarında yazan sözler
export const dahilHtml = () => `<h2 id="dahil-bas">Bu fiyata neler dahil?</h2>
<ul><li>Yerinde ölçü: usta evinize gelip ölçer.</li><li>Ölçünüze göre üretim.</li><li>Üretimden önce çizim onayı: siz onaylamadan üretim başlamaz.</li><li>Montaj: atölye yapar.</li><li>${+FIRMA.garantiYil} yıl garanti (malzeme ve işçilik kusurlarına karşı; <a href="kosullar.html">koşullar</a>).</li></ul>
<p class="not">Ekrandaki fiyat tahminidir. Fiyat ölçüden sonra kesinleşir.</p>`;

// Tasarımda görünen levha renkleri (arkalık ve iç yüzey sayılmaz)
export function tasarimRenkleri(p) {
  const l = [];
  for (const s of kur(p).parcalar) {
    if (s.sus || s.arkalik || s.m === 'metal' || s.m === 'arka' || s.m === 'ic') continue;
    const m = malz(p, s.m); if (Object.hasOwn(GOVDE_MALZEME, m) && !l.includes(m)) l.push(m);
  }
  return l.length ? l : [p.malzeme];
}

// Mesajda ad, telefon gibi kişisel bilgi yoktur
export const WA_UZUN = 7000; // bundan uzun bağlantı bazı uygulamalarda kesilir
export const waMesaj = (p, adres) => [`Merhaba, ${FIRMA.ad} sitesinde hazırladığım tasarımı sormak istiyorum.`, `Tür: ${tipAdi(p)}`, `Ölçü: ${olcu(p)}`,
  `Renk: ${tasarimRenkleri(p).map(m => MALZEME[m].ad).join(', ')}`, `Fiyat: ${tl(fiyat(p).toplam)} (tahmini)`,
  adres && (adres.length > WA_UZUN ? 'Tasarım bağlantısı çok uzun olduğu için eklenmedi.' : `Tasarım: ${adres}`)].filter(Boolean).join('\n');
export const waNumara = (n = FIRMA.whatsapp) => String(n ?? '').replace(/\D/g, '');
export const waAdres = (metin, n) => `https://wa.me/${waNumara(n)}?text=${encodeURIComponent(metin)}`;

// --- Renk numunesi: { renkler: [malzeme], ilce, teslim: 'olcu' | 'atolye', verildi? } ---
export const NUMUNE_SINIR = 5;
export const TESLIM = { olcu: 'Ölçüye gelirken getirin', atolye: 'Atölyeden alırım' };
export function numuneTemiz(n) {
  if (!n || typeof n !== 'object' || !Array.isArray(n.renkler) || !Object.hasOwn(TESLIM, n.teslim)) return null;
  const renkler = [...new Set(n.renkler)].filter(m => typeof m === 'string' && Object.hasOwn(GOVDE_MALZEME, m)).slice(0, NUMUNE_SINIR);
  return renkler.length ? { renkler, ilce: typeof n.ilce === 'string' ? n.ilce.slice(0, 60) : '', teslim: n.teslim, ...(n.verildi === true && { verildi: true }) } : null;
}

// --- Müşteri yorumu: { puan, metin, ad, izin, foto?, tarih, onay? }  onay: yok = bekliyor, true = yayında, false = gizli ---
// Görünecek ad: ilk ad ve soyadın baş harfi
export function kisaAd(ad) {
  const s = String(ad ?? '').trim().split(/\s+/).filter(Boolean); if (!s.length) return '';
  const ilk = s[0].slice(0, 30), son = s.length > 1 && s.at(-1).match(/\p{L}/u);
  return son ? `${ilk} ${son[0].toLocaleUpperCase('tr')}.` : ilk;
}
const FOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export function yorumTemiz(y) {
  if (!y || typeof y !== 'object' || !Number.isInteger(y.puan) || y.puan < 1 || y.puan > 5 || typeof y.metin !== 'string' || typeof y.tarih !== 'string' || !Number.isFinite(Date.parse(y.tarih))) return null;
  const metin = y.metin.trim().slice(0, 500), ad = typeof y.ad === 'string' ? kisaAd(y.ad) : '', izin = y.izin === true;
  if (!metin || !ad) return null;
  return { puan: y.puan, metin, ad, izin, tarih: y.tarih, ...(typeof y.foto === 'string' && FOTO.test(y.foto) && { foto: y.foto }), ...(izin && typeof y.onay === 'boolean' && { onay: y.onay }) };
}
// Ana sayfada yalnız teslim edilmiş siparişin, izinli ve onaylı yorumu görünür
export const yayindakiYorumlar = siparisler => siparisler.filter(s => s.durum === 4 && s.yorum?.izin && s.yorum.onay === true).map(s => s.yorum).sort((a, b) => Date.parse(b.tarih) - Date.parse(a.tarih));
export const yildiz = n => '★'.repeat(n) + '☆'.repeat(5 - n);
