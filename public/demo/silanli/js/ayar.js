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

// Malzeme tablosu. Kod malzemenin türünü sınamaz, buradaki özelliği okur. Türün özellikleri bütün malzemelerine geçer, malzeme satırı gerekirse üstüne yazar.
// plaka: sipariş edilen levha (mm, boy damar yönüdür). damar: yönü var, parça plakada döndürülemez. bant: kesilen kenara bant ister. masif: ayak gibi kalın parçası kendi ağacından çıkar.
// arkalik: 8 mm arkalığı kendi yüzeyindendir, değilse kayın. oyma: CNC ile oyulunca yüzeyi bozulmaz. doku: img/doku-<ad>.webp ve renk çarpanı; yoksa düz renktir.
const LEVHA = { boy: 2800, en: 2100 };
const TUR = {
  ahsap:    { grup: 'Ahşap',    kalinlik: 18, plaka: LEVHA, damar: true,  bant: true,  masif: true,  arkalik: true,  oyma: true },
  lake:     { grup: 'Lake',     kalinlik: 18, plaka: LEVHA, damar: false, bant: false, masif: true,  arkalik: false, oyma: true },
  suntalam: { grup: 'Suntalam', kalinlik: 18, plaka: { boy: 3660, en: 1830 }, damar: false, bant: true, masif: false, arkalik: true, oyma: false }, // varsayım: sık satılan levha ölçüsü
  mdflam:   { grup: 'MDF lam',  kalinlik: 18, plaka: LEVHA, damar: false, bant: true,  masif: false, arkalik: true,  oyma: false }, // varsayım: levha ölçüsü
  // Kapak camı, ayna ve cam raf: camcıdan ölçüyle gelir (levha:false); plakaya, CNC'ye ve gövde rengi seçimine girmez
  ayna:     { grup: 'Ayna',     kalinlik: 4,  plaka: LEVHA, levha: false, damar: false, bant: false, masif: false, arkalik: false, oyma: false }, // varsayım: 4 mm ayna
  cam:      { grup: 'Cam',      kalinlik: 4,  plaka: LEVHA, levha: false, damar: false, bant: false, masif: false, arkalik: false, oyma: false }, // varsayım: 4 mm temperli
};
// Fiyatlar kuruş cinsindendir ve örnektir. m2: levha, işçilik ve yüzey işlemi dahil.
export const MALZEME = {
  mese:   { ad: 'Meşe',       m2: 385000, renk: '#c79e6b', tur: 'ahsap', doku: { ad: 'mese' } },
  ceviz:  { ad: 'Ceviz',      m2: 520000, renk: '#6f4a30', tur: 'ahsap', doku: { ad: 'ceviz' } },
  kayin:  { ad: 'Kayın',      m2: 290000, renk: '#e0bb8d', tur: 'ahsap', doku: { ad: 'kayin' } },
  beyaz:  { ad: 'Kırık beyaz lake', m2: 330000, renk: '#ebe8e0', tur: 'lake' },
  adacayi:{ ad: 'Adaçayı lake',     m2: 345000, renk: '#8b9b82', tur: 'lake' },
  gece:   { ad: 'Gece mavisi lake', m2: 345000, renk: '#2b3b60', tur: 'lake' },
  kum:    { ad: 'Kum beji lake',    m2: 335000, renk: '#d3c4ac', tur: 'lake' },
  duman:  { ad: 'Duman grisi lake', m2: 335000, renk: '#8e959b', tur: 'lake' },
  kiremit:{ ad: 'Kiremit lake',     m2: 345000, renk: '#a85c43', tur: 'lake' },
  petrol: { ad: 'Petrol yeşili lake', m2: 345000, renk: '#2f5755', tur: 'lake' },
  suntaBeyaz:    { ad: 'Beyaz suntalam',    m2: 140000, renk: '#f4f4f1', tur: 'suntalam' },
  suntaAntrasit: { ad: 'Antrasit suntalam', m2: 150000, renk: '#45494e', tur: 'suntalam' },
  suntaMese:     { ad: 'Açık meşe desenli suntalam', m2: 160000, renk: '#caac85', tur: 'suntalam', damar: true, doku: { ad: 'kayin', carpan: '#e6eaf0' } },
  suntaCeviz:    { ad: 'Ceviz desenli suntalam',     m2: 160000, renk: '#8f623e', tur: 'suntalam', damar: true, doku: { ad: 'mese', carpan: '#b89e94' } },
  mdfBeyaz:  { ad: 'Parlak beyaz MDF lam', m2: 225000, renk: '#f7f8f8', tur: 'mdflam' },
  mdfVizon:  { ad: 'Vizon MDF lam',        m2: 230000, renk: '#a89a8c', tur: 'mdflam' },
  mdfFume:   { ad: 'Füme MDF lam',         m2: 230000, renk: '#5b5f64', tur: 'mdflam' },
  ayna:      { ad: 'Ayna',                 m2: 130000, renk: '#cdd9de', tur: 'ayna' }, // örnek fiyat
  camSeffaf: { ad: 'Saydam temperli cam',  m2: 150000, renk: '#cfe6ea', tur: 'cam' },  // örnek fiyat
  camRaf:    { ad: 'Temperli cam raf',     m2: 280000, renk: '#c4e2e4', tur: 'cam', kalinlik: 8 }, // örnek fiyat; varsayım: 8 mm
  camBuzlu:  { ad: 'Buzlu temperli cam',   m2: 185000, renk: '#e6eded', tur: 'cam' },  // örnek fiyat
};
for (const k in MALZEME) MALZEME[k] = { ...TUR[MALZEME[k].tur], ...MALZEME[k] };
export const GOVDE_MALZEME = Object.fromEntries(Object.entries(MALZEME).filter(q => q[1].levha !== false)); // gövde ve kapak olarak seçilebilenler
export const MALZEME_GRUP = Object.values(TUR).filter(t => t.levha !== false).map(t => [t.grup, Object.entries(MALZEME).filter(q => q[1].grup === t.grup)]); // seçim ekranları: [grup adı, [[anahtar, malzeme]]]
export const parlaklik = m => [1, 3, 5].reduce((t, i, j) => t + parseInt(MALZEME[m].renk.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][j], 0); // 0 siyah, 255 beyaz
export const FIYAT = {
  taban: 350000,        // proje, montaj hazırlığı
  arkalikM2: 65000,
  kapak: { duz: 45000, cerceve: 78000, yivli: 110000, dalga: 135000, baklava: 145000,
    ayna: 75000, camSeffaf: 150000, camBuzlu: 150000 }, // örnek: ayna yapıştırma ve cam çerçeve işçiliği; cam ve ayna ayrıca m² ile
  cekmece: 125000,      // ray dahil
  kulp: { gizli: 0, siyah: 14000, pirinc: 19000, ince: 16000, yay: 17000, halka: 24000, kabuk: 21000, deri: 15000, ahsap: 12000, oyuk: 9000, boydan: 32000 },
  cekmeceYuzey: { duz: 0, cerceve: 15000, yivli: 26000, dalga: 32000, baklava: 35000 }, // çekmece önündeki işleme farkı
  ayak: { baza: 0, metal: 160000, ahsap: 120000, tekerlek: 64000 }, // tekerlek: dört tekerlek, ikisi frenli; örnek
  tabla: { otuzKat: 1.5, ciftKat: 1.7 }, // kalın tablanın 18 mm levha fiyatına göre çarpanı: 30 mm ayrı levha (örnek), iki kat 18 mm ve daha kalını
  masaAyak: { dort: 180000, metal: 320000, capraz: 260000 },
  yazi: 60000,          // CNC yazı, adet
  desen: { motif: 45000, cizim: 75000, metre: 3500, dolgu: 35000 }, // hazırlık + kesici yolunun metresi + renkli dolgu
  ic: { pantolon: 165000 }, // hazır iç aksesuar, adet
  // Serbest tasarım
  serbestAyak: { kare: 45000, yuvarlak: 52000, konik: 60000, tambur: 240000, firkete: 38000,
    profil: 70000, nokta: 3500, yiv: 18000, burgu: 24000, kavis: 40000, govdeKat: 2.4 }, // adet; ikinci satır torna/CNC ayaklar için
  acilim: { surgu: 95000, katlanir: 42000, yukari: 60000, asagi: 38000, kepenk: 190000 }, // kapak başına mekanizma farkı
  donanim: { yavasMentese: 18000, yavasRay: 28000, tamRay: 42000 }, // kalite farkı; kapak ve çekmece başına, örnek
  sekilliKesim: 85000,  // şekilli parça başına
  kenarIslem: { 'ust-pah': 12000, 'ust-yuvarlak': 15000, 'alt-pah': 25000 }, // masa tablası kenar profili işçiliği, metre; örnek
  kablo: 15000,         // kablo geçiş deliği ve kapağı, adet; örnek
  ledMetre: 35000,      // LED profil ve şerit, metre; örnek
  ledTrafo: 45000,      // LED trafosu, adet; örnek
  modul: 40000,         // modül başına birleştirme
  duvar: 55000,         // duvara asılan modül başına
};
// Kablo geçiş deliği (mm). Varsayım: satılan kapak çapları, panel kenarından önerilen en az pay, iki delik arasında kalması gereken malzeme, sahip başına en çok delik
export const KABLO = { cap: 60, caplar: [35, 60, 80], kenar: 40, ara: 20, enCok: 6 };
// Raf altı LED. Varsayım: profil rafın iç eninden pay kadar kısadır, her trafoMetre metreye bir trafo gerekir. renk: ışığın 3B'deki rengi
export const LED = { pay: 20, trafoMetre: 5, renk: { sicak: '#ffc27a', soguk: '#cfe4ff' } };
export const ISIK = { sicak: 'Sıcak ışık', soguk: 'Soğuk ışık' };
export const BICAK = 10; // plakada parçalar arasındaki kesici payı
export const KALAN_ENAZ = { kisa: 300, uzun: 600 }; // varsayım: bundan küçük artık levha stoğa değmez (mm); atölye panelden değiştirir
export const DURUMLAR = ['Yeni sipariş', 'Ölçü ve onay', 'Üretimde', 'Montaja hazır', 'Teslim edildi'];

// Panelden değiştirilen fiyatlar bu tarayıcıda saklanır ve açılışta yukarıdakilerin üzerine yazılır.
const TARIFE = 'sln-tarife', kume = { FIYAT, MALZEME }, ILK = {};
const yurut = (o, f, yol) => { for (const [k, v] of Object.entries(o)) typeof v === 'object' ? yurut(v, f, [...yol, k]) : typeof v === 'number' && f([...yol, k].join('.'), v, x => o[k] = x); };
const herFiyat = f => { for (const [k, o] of Object.entries(kume)) yurut(o, (yol, v, yaz) => (k !== 'MALZEME' || yol.endsWith('.m2')) && f(yol, v, yaz), [k]); }; // malzemenin yalnız fiyatı değişir, levha ölçüsü değişmez
herFiyat((yol, v) => ILK[yol] = v);
export function tarifeOku() { try { return JSON.parse(localStorage.getItem(TARIFE)) || {}; } catch { return {}; } } // { 'MALZEME.mese.m2': kuruş }
export function tarifeUygula() { const t = tarifeOku(); herFiyat((yol, _, yaz) => yaz(Number.isFinite(t[yol]) && t[yol] >= 0 ? t[yol] : ILK[yol])); }
export function tarifeYaz(t) { try { localStorage.setItem(TARIFE, JSON.stringify(t)); } catch { return false; } tarifeUygula(); return true; }
export const tarifeListe = () => { const l = []; herFiyat((yol, v) => l.push({ yol, deger: v, ilk: ILK[yol] })); return l; };
tarifeUygula();
