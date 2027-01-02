// "Tasarımlarım": hazır ve serbest tasarımlar tek listede, tek anahtarda (sln-kayit). Kayıt: { id, ad, tasarim, tarih: { olusma, degisme } }
import { kenarYazi, KENAR_BICIM } from './tabla-kenar.js';
import { temizTasarim, temizKayit } from './dogrula.js';
import { kur, fiyat, tl, olcu, tipAdi, sureHafta, TIPLER, KAPAKLAR } from './mobilya.js';
import { MALZEME } from './ayar.js';
import { KULP, KULP_RENK, kulpAyari } from './kulp.js';
import { AYAK_MODEL } from './ayak.js';

export const ANAHTAR = 'sln-kayit', SINIR = 50; // sınır varsayımdır
const YER = 'Tarayıcıda yer kalmadı ya da veri saklama kapalı; değişiklik kaydedilmedi, eski kayıtlar duruyor.', YOK = 'Bu kayıt bulunamadı; başka sekmede silinmiş olabilir.';
const DOLU = `En çok ${SINIR} tasarım saklanır. Yeni kayıt için önce listeden birini silin.`, BOZUK = 'Bu tasarım şu haliyle kaydedilemiyor. Önce çizimdeki uyarıyı giderin.';

export const ayikla = v => { const gorulen = new Set(); return (Array.isArray(v) ? v : []).map(temizKayit).filter(k => k && !gorulen.has(k.id) && !!gorulen.add(k.id)); };
export function kayitlar() { try { return ayikla(JSON.parse(localStorage.getItem(ANAHTAR))); } catch { return []; } }
const yaz = l => { try { localStorage.setItem(ANAHTAR, JSON.stringify(l)); return true; } catch { return false; } };
const yeniKimlik = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const adKirp = ad => String(ad ?? '').trim().slice(0, 60);
const sonuc = (l, kayit) => yaz(l) ? { kayit } : { hata: YER };

export function kayitEkle(ad, tasarim) {
  const l = kayitlar(), t = temizTasarim(tasarim), simdi = new Date().toISOString();
  if (!t) return { hata: BOZUK }; if (!adKirp(ad)) return { hata: 'Tasarıma bir ad verin.' }; if (l.length >= SINIR) return { hata: DOLU };
  const kayit = { id: yeniKimlik(), ad: adKirp(ad), tasarim: t, tarih: { olusma: simdi, degisme: simdi } };
  return sonuc([...l, kayit], kayit);
}
// o: { ad?, tasarim? }
export function kayitDegistir(id, o) {
  const l = kayitlar(), i = l.findIndex(k => k.id === id); if (i < 0) return { hata: YOK };
  const t = o.tasarim === undefined ? l[i].tasarim : temizTasarim(o.tasarim), ad = o.ad === undefined ? l[i].ad : adKirp(o.ad);
  if (!t) return { hata: BOZUK }; if (!ad) return { hata: 'Tasarıma bir ad verin.' };
  l[i] = { ...l[i], ad, tasarim: t, tarih: { ...l[i].tarih, degisme: new Date().toISOString() } };
  return sonuc(l, l[i]);
}
export function kayitKopyala(id) { const k = kayitlar().find(k => k.id === id); return k ? kayitEkle(`${k.ad.slice(0, 50)} (kopya)`, k.tasarim) : { hata: YOK }; }
export function kayitSil(id) { const l = kayitlar(), k = l.find(k => k.id === id); return k ? sonuc(l.filter(q => q.id !== id), k) : { hata: YOK }; }
export function kayitGeriKoy(kayit) { const l = kayitlar(); return l.some(k => k.id === kayit.id) ? { kayit } : sonuc([...l, kayit], kayit); }
// Yedekten geri yükleme: kimliğe göre birleştirir, çakışmada yeni tarihli kalır; hiçbir kayıt silinmez (sınır aşılabilir)
export function birlestir(eski, gelen) {
  const m = new Map(eski.map(k => [k.id, k]));
  for (const k of gelen) { const e = m.get(k.id); if (!e || Date.parse(k.tarih.degisme) > Date.parse(e.tarih.degisme)) m.set(k.id, k); }
  return [...m.values()];
}

// --- İki tasarımın karşılaştırması: [{ ad, a, b, fark }] ---
const AYAKLAR = { baza: 'Baza', metal: 'Metal ayak', ahsap: 'Ahşap ayak', tekerlek: 'Tekerlekli' }, MASA_AYAKLARI = { dort: 'Dört ayak', metal: 'Metal çerçeve', capraz: 'Çapraz ayak' };
const tekil = l => [...new Set(l)].join(', ');
export function ozellikler(p) {
  const g = Object.values(kur(p).gruplar), masa = p.tip === 'masa' || p.tip === 'smasa', cekmece = g.filter(q => q.tip === 'cekmece').length, kapak = g.length - cekmece;
  const levha = alan => tekil((p.moduller?.length ? p.moduller.map(m => m[alan] || p[alan] || m.malzeme || p.malzeme) : [p[alan] || p.malzeme]).map(m => MALZEME[m].ad));
  const kulp = tur => { const a = kulpAyari(p, tur); return a.model === 'gizli' ? KULP.gizli.ad : [KULP[a.model].ad, KULP_RENK[a.renk || KULP[a.model].renk]].filter(Boolean).join(', ').toLocaleLowerCase('tr'); };
  const kulplar = () => { const l = [kapak && ['kapakta', kulp('kapak')], cekmece && ['çekmecede', kulp('cekmece')]].filter(Boolean); if (!l.length) return '—'; const s = tekil(l.map(q => q[1])); return l.length > 1 && s !== l[0][1] ? l.map(q => `${q[0]} ${q[1]}`).join('; ') : s[0].toLocaleUpperCase('tr') + s.slice(1); };
  const bolme = p.moduller ? `${p.moduller.length} modül` : p.kosede ? `1. kol ${p.kolon.length}, 2. kol ${p.kosede.kolon.length} sütun` : p.kolon ? `${p.kolon.length} sütun` : p.sutun && !masa ? `${p.sutun} sütun` : '—';
  return [
    ['Tür', `${tipAdi(p)}${TIPLER[p.tip] ? '' : ' (serbest)'}`],
    ['Ölçüler (genişlik × yükseklik × derinlik)', olcu(p)],
    ['Malzeme', levha('malzeme')],
    ['Kapak malzemesi', masa || !g.length ? '—' : levha('kapakMalzeme')],
    ['Kapak', kapak ? KAPAKLAR[p.kapak] || KAPAKLAR.duz : '—'],
    ['Kulp', masa ? '—' : kulplar()],
    ['Ayak / baza', p.tip === 'masa' ? MASA_AYAKLARI[p.masaAyak] : p.tip === 'smasa' ? `${p.ayaklar.length} ayak, ${AYAK_MODEL[p.ayakBicim]?.ad.toLocaleLowerCase('tr') || 'özel biçim'}` : AYAKLAR[p.ayak] || AYAKLAR.baza],
    ...(p.keson ? [['Keson', 'Tekerlekli']] : []), ['Sütun / modül', bolme],
    ['Çekmece sayısı', String(cekmece)],
    ['Kapak sayısı', String(kapak)],
    ['Fiyat', tl(fiyat(p).toplam)],
    ['Teslim süresi', `Yaklaşık ${sureHafta(p)} hafta`],
  ];
}
export function karsilastir(a, b) {
  const y = ozellikler(b), l = ozellikler(a).map(([ad, v], i) => ({ ad, a: v, b: y[i][1], fark: v !== y[i][1] }));
  const [u, v] = [a, b].map(p => { const h = kur(p).parcalar.find(s => s.kenar)?.kenar; return h ? kenarYazi(h) : p.tip === 'masa' || p.tip === 'smasa' ? KENAR_BICIM.duz : '—'; }); // yalnız biri seçiliyse de satır çıkar
  const kv = p => (kur(p).kavis || []).map(q => `${q.ad ? q.ad + ' ' : ''}${q.bicim}${q.engel.length ? ' (uygulanmıyor)' : ''}`).join('; ') || 'düz', [ka, kb] = [kv(a), kv(b)]; if (ka !== kb || ka !== 'düz') l.push({ ad: 'Yan panel', a: ka, b: kb, fark: ka !== kb });
  return a.kenarBicim || b.kenarBicim ? [...l, { ad: 'Tabla kenarı', a: u, b: v, fark: u !== v }] : l;
}
export function fiyatFarki(a, b) { const f = fiyat(b).toplam - fiyat(a).toplam; return f ? `İkinci tasarım ${tl(Math.abs(f))} daha ${f > 0 ? 'pahalı' : 'ucuz'}.` : 'İki tasarımın fiyatı aynı.'; }
