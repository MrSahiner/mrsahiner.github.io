// Oda tercihleri (yalnız görünüş): tek anahtar, tek modül. Tasarıma, fiyata ve siparişe girmez.
// Kayıt { duvar, zemin }; ileride duvar ölçüsü gibi alanlar eklenebilsin diye bilinmeyen alanlar korunur.
export const ODA_ANAHTAR = 'sln-oda';
export const DUVARLAR = [['#d9cfc6', 'Bej'], ['#efece4', 'Kırık beyaz'], ['#c9ccd1', 'Açık gri'], ['#a3b09a', 'Adaçayı'], ['#93a8bd', 'Toz mavi'], ['#3c4047', 'Antrasit']];
// gorunen: zeminin ekranda yaklaşık rengi (çizgi rengi buna göre seçilir)
export const ZEMINLER = {
  parke: { ad: 'Parke', renk: '#a3917f', gorunen: '#8a6648' },
  acik: { ad: 'Açık parke', renk: '#e6dccd', gorunen: '#bf9a72' },
  koyu: { ad: 'Koyu parke', renk: '#57483c', gorunen: '#4a3424' },
  beton: { ad: 'Gri beton', renk: '#b4b4b4', gorunen: '#96948f' },
  seramik: { ad: 'Açık seramik', renk: '#ffffff', gorunen: '#d8d4cc' }
};
export const VARSAYILAN = { duvar: DUVARLAR[0][0], zemin: 'parke' };

const nesne = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const dogrula = v => { const o = nesne(v); return {
  duvar: typeof o.duvar === 'string' && /^#[0-9a-f]{6}$/i.test(o.duvar) ? o.duvar.toLowerCase() : VARSAYILAN.duvar,
  zemin: typeof o.zemin === 'string' && Object.hasOwn(ZEMINLER, o.zemin) ? o.zemin : VARSAYILAN.zemin }; };
const ham = () => { try { return nesne(JSON.parse(localStorage.getItem(ODA_ANAHTAR))); } catch { return {}; } };
export const odaOku = () => dogrula(ham());
export function odaYaz(kismi) {
  const h = ham(), o = { ...h, ...dogrula({ ...h, ...kismi }) };
  try { localStorage.setItem(ODA_ANAHTAR, JSON.stringify(o)); } catch { /* saklanamazsa bu oturumda geçerli */ }
  return dogrula(o);
}

// --- Renk karşıtlığı (WCAG) ---
export const parlaklikOrani = r => { const [R, G, B] = [1, 3, 5].map(i => { const v = parseInt(r.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
export const karsitlik = (a, b) => { const x = parlaklikOrani(a), y = parlaklikOrani(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const KIRMIZI = '#d9331f';
export const cizgiRengi = arka => karsitlik(KIRMIZI, arka) >= 4 ? KIRMIZI : karsitlik('#ffffff', arka) > karsitlik('#121a33', arka) ? '#ffffff' : '#121a33';
export const duvarCizgisi = t => t.duvar === VARSAYILAN.duvar ? KIRMIZI : cizgiRengi(t.duvar);
export const zeminCizgisi = t => t.zemin === VARSAYILAN.zemin ? KIRMIZI : cizgiRengi(ZEMINLER[t.zemin].gorunen);

// --- Fotoğraf ölçeği ---
// a, b: işaretlenen uçlar (piksel); cm: gerçek uzunluk. Dönen: milimetre başına piksel, geçersizse 0
export function olcek(a, b, cm) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Number(cm); return L >= 2 && v > 0 && v < 5000 ? L / (v * 10) : 0; }
// 1 piksellik işaretleme kaymasının cm karşılığı: uzunlukCm, boyu px olan işaretten ölçekleniyor
export const hataPayi = (uzunlukCm, px) => px > 0 ? uzunlukCm / px : 0;
