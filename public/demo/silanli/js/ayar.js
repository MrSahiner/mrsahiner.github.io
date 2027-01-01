// Firma bilgileri ve fiyatlar. Demo gerçek firmaya uyarlanırken önce burası değişir.
export const FIRMA = {
  ad: 'Silanlı',
  tam: 'Silanlı Ahşap Atölyesi',
  telefon: '0 (5XX) XXX XX XX',
  whatsapp: '',         // ülke koduyla, yalnızca rakam: 905XXXXXXXXX. Boşken bağlantı gösterilmez
  eposta: 'siparis@example.com',
  adres: 'Atölye adresi, Mobilyacılar Sitesi',
  saat: 'Pazartesi–Cumartesi, 08.30–18.30',
  site: 'https://mrsahiner.com/demo/silanli/', // yayın adresi; paylaşım etiketleri bundan üretilir
  arama: false,         // demo arama motorlarına kapalıdır; gerçek sitede true yapıp arac/sayfa-uret.mjs çalıştırın
  bolge: ['Merkez', 'Örnek İlçe 1', 'Örnek İlçe 2', 'Örnek İlçe 3'], // yerinde ölçü ve montaj yapılan ilçeler
  olcuSaat: ['09.00–12.00', '13.00–15.00', '15.00–18.00'],          // yerinde ölçü için seçilebilen saatler
  garantiYil: 2,
};

// Fiyatlar kuruş cinsindendir ve örnektir. m2: levha, işçilik ve yüzey işlemi dahil.
export const MALZEME = {
  mese:   { ad: 'Meşe',       m2: 385000, renk: '#c79e6b', tur: 'ahsap' },
  ceviz:  { ad: 'Ceviz',      m2: 520000, renk: '#6f4a30', tur: 'ahsap' },
  kayin:  { ad: 'Kayın',      m2: 290000, renk: '#e0bb8d', tur: 'ahsap' },
  beyaz:  { ad: 'Kırık beyaz lake', m2: 330000, renk: '#ebe8e0', tur: 'lake' },
  adacayi:{ ad: 'Adaçayı lake',     m2: 345000, renk: '#8b9b82', tur: 'lake' },
  gece:   { ad: 'Gece mavisi lake', m2: 345000, renk: '#2b3b60', tur: 'lake' },
};
export const FIYAT = {
  taban: 350000,        // proje, montaj hazırlığı
  arkalikM2: 65000,
  kapak: { duz: 45000, cerceve: 78000, yivli: 110000, dalga: 135000, baklava: 145000 },
  cekmece: 125000,      // ray dahil
  kulp: { gizli: 0, siyah: 14000, pirinc: 19000, ince: 16000, yay: 17000, halka: 24000, kabuk: 21000, deri: 15000, ahsap: 12000, oyuk: 9000, boydan: 32000 },
  cekmeceYuzey: { duz: 0, cerceve: 15000, yivli: 26000, dalga: 32000, baklava: 35000 }, // çekmece önündeki işleme farkı
  ayak: { baza: 0, metal: 160000, ahsap: 120000 },
  masaAyak: { dort: 180000, metal: 320000, capraz: 260000 },
  yazi: 60000,          // CNC yazı, adet
  desen: { motif: 45000, cizim: 75000, metre: 3500, dolgu: 35000 }, // hazırlık + kesici yolunun metresi + renkli dolgu
  ic: { pantolon: 165000 }, // hazır iç aksesuar, adet
  // Serbest tasarım
  serbestAyak: { kare: 45000, yuvarlak: 52000, konik: 60000, tambur: 240000, firkete: 38000,
    profil: 70000, nokta: 3500, yiv: 18000, burgu: 24000, kavis: 40000, govdeKat: 2.4 }, // adet; ikinci satır torna/CNC ayaklar için
  acilim: { surgu: 95000, katlanir: 42000, yukari: 60000, asagi: 38000, kepenk: 190000 }, // kapak başına mekanizma farkı
  sekilliKesim: 85000,  // şekilli parça başına
  modul: 40000,         // modül başına birleştirme
  duvar: 55000,         // duvara asılan modül başına
};
export const PLAKA = { boy: 2800, en: 2100, bicak: 10 };
export const DURUMLAR = ['Yeni sipariş', 'Ölçü ve onay', 'Üretimde', 'Montaja hazır', 'Teslim edildi'];

// Panelden değiştirilen fiyatlar bu tarayıcıda saklanır ve açılışta yukarıdakilerin üzerine yazılır.
const TARIFE = 'sln-tarife', kume = { FIYAT, MALZEME }, ILK = {};
const yurut = (o, f, yol) => { for (const [k, v] of Object.entries(o)) typeof v === 'object' ? yurut(v, f, [...yol, k]) : typeof v === 'number' && f([...yol, k].join('.'), v, x => o[k] = x); };
const herFiyat = f => { for (const [k, o] of Object.entries(kume)) yurut(o, f, [k]); };
herFiyat((yol, v) => ILK[yol] = v);
export function tarifeOku() { try { return JSON.parse(localStorage.getItem(TARIFE)) || {}; } catch { return {}; } } // { 'MALZEME.mese.m2': kuruş }
export function tarifeUygula() { const t = tarifeOku(); herFiyat((yol, _, yaz) => yaz(Number.isFinite(t[yol]) && t[yol] >= 0 ? t[yol] : ILK[yol])); }
export function tarifeYaz(t) { try { localStorage.setItem(TARIFE, JSON.stringify(t)); } catch { return false; } tarifeUygula(); return true; }
export const tarifeListe = () => { const l = []; herFiyat((yol, v) => l.push({ yol, deger: v, ilk: ILK[yol] })); return l; };
tarifeUygula();
