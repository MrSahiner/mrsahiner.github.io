// Demo verisi tarayıcıda (localStorage) tutulur. Gerçek sürümde bu dosyanın yerini sunucu API'si alır.
import { ORNEKLER, fiyat } from './mobilya.js';
import { MALZEME, KALAN_ENAZ } from './ayar.js';
import { temizTasarim } from './dogrula.js';
import { sigarTemiz } from './sigar.js';
import { numuneTemiz, yorumTemiz } from './guven.js';
const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const dizi = k => { const v = oku(k, []); return Array.isArray(v) ? v.filter(q => q && typeof q === 'object') : []; }; // bozuk kayıt sayfayı kırmasın
const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// Fotoğraflar tarayıcının ayırdığı alanı doldurup siparişi engellemesin: siparişlere her zaman yer kalır
const fotoYeri = o => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) n += localStorage.getItem(localStorage.key(i)).length; } catch { return false; } return n + JSON.stringify(o).length < 3.8e6; };
// Bozuk numara ("a", dizi, kesirli sayı) 0 sayılır; yoksa sipariş "SL-NaN" olup listeden düşer
const sonNo = () => { const v = oku('sln-no', 0); return Number.isSafeInteger(v) && v > 0 && v < 1e9 ? v : 0; };
const ANA = { hazir: 'sln-taslak', serbest: 'sln-serbest' };
// Son tasarım sürüm başına, ayrıca her mobilya türü için ayrı saklanır
export const taslakOku = (s = 'hazir') => temizTasarim(oku(ANA[s], null));
export const turOku = tip => temizTasarim(oku('sln-tur', {})[tip]);
export const taslakYaz = (p, s = 'hazir') => { yaz('sln-tur', { ...oku('sln-tur', {}), [p.tip]: p }); return yaz(ANA[s], p); };

// Panel boş görünmesin diye üç örnek sipariş (kişiler kurgudur)
const gun = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };
const onayli = (t, n) => ({ tutar: fiyat(t).toplam, not: '', tarih: gun(n), cevap: 'onay', mesaj: '', cevapTarih: gun(n - 1) });
const ORNEK_SIPARIS = () => [
  { no: 'SL-1042', tarih: gun(1), durum: 0, musteri: { ad: 'Örnek Müşteri A', telefon: '0500 000 00 01', ilce: 'Merkez', not: 'Süpürgelik payı bırakılsın.' }, tasarim: { ...ORNEKLER.tv, g: 2200 } },
  { no: 'SL-1041', tarih: gun(6), durum: 2, musteri: { ad: 'Örnek Müşteri B', telefon: '0500 000 00 02', ilce: 'Merkez', not: '' }, tasarim: { ...ORNEKLER.dolap }, kesin: onayli(ORNEKLER.dolap, 4) },
  { no: 'SL-1038', tarih: gun(19), durum: 3, musteri: { ad: 'Örnek Müşteri C', telefon: '0500 000 00 03', ilce: 'Merkez', not: 'Teslimat hafta sonu.' }, tasarim: { ...ORNEKLER.masa, malzeme: 'ceviz' }, kesin: onayli({ ...ORNEKLER.masa, malzeme: 'ceviz' }, 16) },
];
// Sipariş: { no, tarih, durum, musteri, kalemler: [{ tasarim, adet, birim }], toplam, randevu?, kesin? }  birim ve toplam: sipariş günündeki fiyat (kuruş)
// randevu: { gun: '2027-01-05', saat: '09.00–12.00' }  yerinde ölçü için müşterinin seçtiği zaman
// kesin: { tutar (kuruş), not, tarih, cevap: null | 'onay' | 'degisiklik', mesaj, cevapTarih }  ölçüden sonra atölyenin gönderdiği son fiyat
const kalemYap = (tasarim, adet = 1) => ({ tasarim, adet, birim: fiyat(tasarim).toplam });
const yeni = s => { if (s.kalemler) return s; const { tasarim, ...d } = s, k = [kalemYap(tasarim)]; return { ...d, kalemler: k, toplam: k[0].birim }; };
// onay: { tarih, kalemler: [{ tasarim, adet }] } müşterinin onayladığı çizimlerin kopyası; tasarimDegisti: onaydan sonra tasarım değişti
export const onayGecerli = o => o === undefined || !!o && typeof o.tarih === 'string' && Array.isArray(o.kalemler) && o.kalemler.every(q => !!temizTasarim(q?.tasarim));
const onayOku = ({ onay, ...x }) => onay && onayGecerli(onay) ? { ...x, onay: { tarih: onay.tarih, kalemler: onay.kalemler.map(q => ({ tasarim: temizTasarim(q.tasarim), adet: q.adet })) } } : x;
const yorumOku = ({ yorum, ...x }) => { const y = yorumTemiz(yorum); return y ? { ...x, yorum: y } : x; };
const tutarMi = v => Number.isFinite(v) && v >= 0;
// Okunamayan kayıt paneli ve takibi kırmasın; yedek yüklerken de aynı kural geçerlidir
export const siparisGecerli = x => !!x && typeof x.no === 'string' && /^SL-\d+$/.test(x.no) && !!x.musteri && typeof x.musteri === 'object' && Number.isInteger(x.durum) && x.durum >= 0 && x.durum <= 4
  && typeof x.tarih === 'string' && Number.isFinite(Date.parse(x.tarih))
  && (x.kalemler === undefined ? !!temizTasarim(x.tasarim) : tutarMi(x.toplam) && Array.isArray(x.kalemler) && x.kalemler.every(q => q && Number.isInteger(q.adet) && q.adet > 0 && q.adet < 1000 && tutarMi(q.birim)) && x.kalemler.some(q => temizTasarim(q.tasarim)));
export function siparisler() {
  let s = oku('sln-siparis', null); if (!Array.isArray(s)) { s = ORNEK_SIPARIS().map(yeni); yaz('sln-siparis', s); return s; }
  s = s.filter(siparisGecerli); if (s.some(x => !x.kalemler)) { s = s.map(yeni); yaz('sln-siparis', s); }
  return s.map(onayOku).map(yorumOku).map(x => ({ ...x, kalemler: x.kalemler.map(q => ({ ...q, tasarim: temizTasarim(q?.tasarim) })).filter(q => q.tasarim) }));
}
// liste: [{ tasarim, adet }]. Silinen siparişin numarası yeniden kullanılmaz.
export function siparisEkle(musteri, liste, ek = {}) {
  const s = siparisler(), sira = Math.max(1042, sonNo(), ...s.map(x => +x.no.slice(3))) + 1, kalemler = liste.map(q => kalemYap(structuredClone(q.tasarim), q.adet));
  const y = { no: 'SL-' + sira, tarih: new Date().toISOString(), durum: 0, musteri, ...ek, kalemler, toplam: kalemler.reduce((t, k) => t + k.birim * k.adet, 0) };
  return yaz('sln-no', sira) && yaz('sln-siparis', [y, ...s]) ? y : null; // önce numara: yarım kalırsa sipariş iki kez yazılmaz
}
export const siparisGuncelle = (no, o) => yaz('sln-siparis', siparisler().map(x => x.no === no ? { ...x, ...(typeof o === 'function' ? o(x) : o) } : x));
// Yorum yalnız teslim edilmiş siparişe, bir kez yazılır. { yorum } ya da { hata } döner ('yer': alan dolu)
export function yorumYaz(no, ham) {
  const s = siparisler().find(x => x.no === no), yorum = yorumTemiz({ ...ham, onay: undefined });
  if (!s || s.durum !== 4 || !yorum) return { hata: 'Bu sipariş için şu an yorum gönderilemiyor.' };
  if (s.yorum) return { hata: 'Bu sipariş için yorum zaten gönderilmiş.' };
  return (!yorum.foto || fotoYeri(yorum)) && siparisGuncelle(no, { yorum }) ? { yorum } : { hata: 'yer' };
}
export const yorumOnay = (no, onay) => siparisGuncelle(no, x => x.yorum?.izin ? { yorum: { ...x.yorum, onay } } : {});
export const yorumSil = no => siparisGuncelle(no, { yorum: undefined });
export const durumYaz = (no, durum) => siparisGuncelle(no, { durum });
// Atölye kesin fiyatı gönderir; müşteri takip sayfasından onaylar veya değişiklik ister
export const kesinGonder = (no, tutar, not = '') => siparisGuncelle(no, x => ({ durum: Math.max(1, x.durum), kesin: { tutar, not, tarih: new Date().toISOString(), cevap: null } }));
export const kesinCevap = (no, cevap, mesaj = '') => siparisGuncelle(no, x => {
  if (!x.kesin) return {};
  const tarih = new Date().toISOString(), kesin = { ...x.kesin, cevap, mesaj, cevapTarih: tarih };
  return cevap === 'onay' ? { kesin, onay: { tarih, kalemler: x.kalemler.map(k => ({ tasarim: structuredClone(k.tasarim), adet: k.adet })) }, tasarimDegisti: undefined } : { kesin };
});
// Ölçüden sonra düzeltilen tasarım; gönderilmiş kesin fiyat geçersiz olur
export const kalemTasarim = (no, i, tasarim) => { const t = temizTasarim(tasarim); return !!t && siparisGuncelle(no, x => ({ kalemler: x.kalemler.map((k, j) => j === i ? { ...k, tasarim: t } : k), kesin: undefined, ...((x.onay || x.kesin?.cevap === 'onay') && { tasarimDegisti: true }) })); };
// Takip: numara (SL-1041, sl1041, 1041) ve telefonun son dört hanesi birlikte tutmalı
export function siparisBul(no, son4) { const n = String(no).replace(/\D/g, ''), t = String(son4).replace(/\D/g, ''); return n && t.length === 4 ? siparisler().find(x => x.no.slice(3) === n && String(x.musteri.telefon).replace(/\D/g, '').endsWith(t)) || null : null; }
// Silinen siparişin stok kaydı da kapanır: kullandığı kalan boşa çıkar. Kendi kalanı stokta durur, başka siparişteki kullanımı bozulmaz
export function siparisSil(no) { yaz('sln-no', Math.max(sonNo(), ...siparisler().map(x => +x.no.slice(3)))); const oldu = yaz('sln-siparis', siparisler().filter(x => x.no !== no)); if (oldu && oku('sln-stok', null)) stokIs(s => stokBirak(s, no)); return oldu; }

// “Evime girer mi?” ölçüleri (mm); yalnız bu cihazda durur, tasarıma ve paylaşıma girmez
export const sigarOku = () => sigarTemiz(oku('sln-sigar', {}));
export const sigarYaz = o => yaz('sln-sigar', sigarTemiz(o));

// Sepet: [{ id, tasarim, adet }]
export const sepet = () => dizi('sln-sepet').map(q => ({ ...q, adet: Math.min(20, Math.max(1, Math.round(Number(q.adet)) || 1)), tasarim: temizTasarim(q.tasarim) })).filter(q => q.tasarim);
export const sepetYaz = l => yaz('sln-sepet', l);
export const sepeteEkle = p => yaz('sln-sepet', [...sepet(), { id: 's' + Date.now(), tasarim: structuredClone(p), adet: 1 }]);

// Teklif istekleri: { id, tarih, ad, telefon, not, foto? (data URL), okundu, tasarim?, tutar? }
// tasarim ve tutar (kuruş, gönderildiği günkü fiyat) "Uzman incelesin" isteğinde bulunur; not o zaman sorudur
// numune: renk numunesi isteği (biçimi guven.js'te)
const teklifOku = ({ tasarim, tutar, numune, ...t }) => { const d = tasarim && temizTasarim(tasarim), n = numuneTemiz(numune); return { ...t, ...(n && { numune: n }), ...(d && { tasarim: d, ...(Number.isFinite(tutar) && { tutar }) }) }; };
const YIL = 365 * 864e5; // aydınlatma metnindeki süre: bir yılı dolan istek silinir
export function teklifler() { const l = dizi('sln-teklif'), y = l.filter(t => !(Date.now() - new Date(t.tarih) > YIL)); if (y.length !== l.length) yaz('sln-teklif', y); return y.map(teklifOku); }
export const teklifEkle = t => (!t.foto || fotoYeri(t)) && yaz('sln-teklif', [{ id: 't' + Date.now(), tarih: new Date().toISOString(), okundu: false, ...t }, ...teklifler()]);
export const teklifYaz = (id, o) => yaz('sln-teklif', teklifler().map(t => t.id === id ? { ...t, ...o } : t));
export const teklifSil = id => yaz('sln-teklif', teklifler().filter(t => t.id !== id));

// Panelden eklenen işler: { id, ad, aciklama, tur, cizim, foto } (cizim ve foto: data URL)
export const ekIsler = () => dizi('sln-isler');
export const isEkle = i => fotoYeri(i) && yaz('sln-isler', [{ id: 'ek' + Date.now(), ...i }, ...ekIsler()]);
export const isGuncelle = (id, o) => fotoYeri(o) && yaz('sln-isler', ekIsler().map(i => i.id === id ? { ...i, ...o } : i));
export const isSil = id => yaz('sln-isler', ekIsler().filter(x => x.id !== id));

// Kalan levha stoğu: { enaz: { kisa, uzun }, eklenen: { [sipariş no]: dizilim imzası }, liste: [{ id, mal, kal, boy (damar yönü), en, siparis, tarih, kullanim: null | { no, tarih } }] }
// Stok yalnız atölyenin onayıyla değişir; fiyatı etkilemez. Bir kalan parça tek siparişte kullanılır, bir siparişin kalanı bir kez eklenir
const BOS_STOK = { enaz: KALAN_ENAZ, eklenen: {}, liste: [] };
const sayiMi = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, metinMi = (v, n = 40) => typeof v === 'string' && v.length > 0 && v.length <= n, noMu = v => typeof v === 'string' && /^SL-\d+$/.test(v), duzMu = v => !!v && typeof v === 'object' && !Array.isArray(v);
const kalanGecerli = t => duzMu(t) && metinMi(t.id) && MALZEME[t.mal]?.levha !== false && !!MALZEME[t.mal] && sayiMi(t.kal, 1, 100) && sayiMi(t.boy, 50, 6000) && sayiMi(t.en, 50, 6000) && noMu(t.siparis) && metinMi(t.tarih) && (t.kullanim === null || duzMu(t.kullanim) && noMu(t.kullanim.no) && metinMi(t.kullanim.tarih));
export const enazGecerli = e => duzMu(e) && sayiMi(e.kisa, 100, 2000) && sayiMi(e.uzun, 100, 3000) && e.kisa <= e.uzun;
export const stokGecerli = v => duzMu(v) && enazGecerli(v.enaz) && duzMu(v.eklenen) && Object.entries(v.eklenen).every(([a, b]) => noMu(a) && metinMi(b)) && Array.isArray(v.liste) && v.liste.every(kalanGecerli) && new Set(v.liste.map(t => t.id)).size === v.liste.length;
export function stok() { const v = oku('sln-stok', null); if (stokGecerli(v)) return v; if (!duzMu(v)) return structuredClone(BOS_STOK); return { enaz: enazGecerli(v.enaz) ? v.enaz : BOS_STOK.enaz, eklenen: duzMu(v.eklenen) ? v.eklenen : {}, liste: (Array.isArray(v.liste) ? v.liste : []).filter((t, i, l) => kalanGecerli(t) && l.findIndex(q => q?.id === t.id) === i) }; }
const stokIs = f => { const s = stok(), h = f(s); return h || (yaz('sln-stok', s) ? '' : 'Kaydedilemedi: tarayıcı veri saklamaya izin vermiyor.'); }; // işlemler hata metni döndürür, boşsa oldu
export const stokEnaz = enaz => stokIs(s => { if (!enazGecerli(enaz)) return 'Kısa kenar 10 ile 200 cm, uzun kenar 10 ile 300 cm arasında ve kısa kenardan küçük olmayacak biçimde yazılmalı.'; s.enaz = enaz; });
export const stokEkle = (no, parcalar, imza) => stokIs(s => {
  if (Object.hasOwn(s.eklenen, no)) return 'Bu siparişin kalanı stoğa zaten eklenmiş.'; if (!parcalar.length) return 'Stoğa eklenecek kadar büyük kalan yok.';
  const tarih = new Date().toISOString(), bas = Math.max(0, ...s.liste.map(t => +t.id.slice(1) || 0)); s.eklenen[no] = imza; s.liste.push(...parcalar.map(({ mal, kal, boy, en }, i) => ({ id: 'k' + (bas + i + 1), mal, kal, boy, en, siparis: no, tarih, kullanim: null })));
});
export const stokEkleGeri = no => stokIs(s => {
  const k = s.liste.find(t => t.siparis === no && t.kullanim); if (k) return `Bu siparişten kalan bir parça ${k.kullanim.no} siparişinde kullanılıyor. Önce oradaki kullanımı geri alın.`;
  delete s.eklenen[no]; s.liste = s.liste.filter(t => t.siparis !== no);
});
const KILIT = 'Bu siparişin kalanı stoğa eklenmiş; dizilim değişirse oradaki ölçüler yanlış kalır. Önce o eklemeyi geri alın.';
export const stokKullan = (id, no) => stokIs(s => {
  const t = s.liste.find(t => t.id === id); if (!t) return 'Bu parça stokta artık yok.'; if (t.kullanim) return `Bu parça ${t.kullanim.no} siparişinde kullanılıyor.`; if (t.siparis === no) return 'Parça bu siparişin kendi kalanıdır.'; if (Object.hasOwn(s.eklenen, no)) return KILIT;
  t.kullanim = { no, tarih: new Date().toISOString() };
});
const stokBirak = (s, no) => { delete s.eklenen[no]; for (const t of s.liste) if (t.kullanim?.no === no) t.kullanim = null; };
export const stokGeriAl = id => stokIs(s => { const t = s.liste.find(t => t.id === id); if (!t?.kullanim) return 'Bu parça kullanımda değil.'; if (!siparisler().some(x => x.no === t.kullanim.no)) { t.kullanim = null; return; } if (Object.hasOwn(s.eklenen, t.kullanim.no)) return KILIT; t.kullanim = null; }); // siparişi artık olmayan eski kullanım her zaman açılır
export const stokSil = id => stokIs(s => { const t = s.liste.find(t => t.id === id); if (!t) return 'Bu parça stokta artık yok.'; if (t.kullanim) return `Bu parça ${t.kullanim.no} siparişinde kullanılıyor. Önce kullanımı geri alın.`; s.liste = s.liste.filter(q => q !== t); });
