// Kullanışlılık ve sağlamlık eşikleri: hazır dolap (dolap.js) ve serbest dolap (serbest-model.js) aynı ölçüye aynı uyarıyı verir. Başka modüle bağlı değildir.
// Hepsi bilgidir: tasarımı ve siparişi durdurmaz, kendiliğinden parça eklemez. Eşikler varsayımdır, ölçüler mm.
export const ESIK = { raf: 900, cekmece: 420, cekmeceUst: 1450, aski: 530, sabitBoy: 1200, sabitOran: 3 };
const cm = v => (v / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 }), tam = v => Math.round(v / 10).toLocaleString('tr-TR');

export const cekmeceYuksek = h => h > ESIK.cekmece ? `Çekmece ${tam(h)} cm yüksek oluyor. Sayıyı artırın.` : '';
export const askiSig = d => d < ESIK.aski ? `Askı için derinlik en az ${cm(ESIK.aski)} cm olmalı, burada ${cm(d)} cm var.` : '';
export const cekmeceUstte = y => y > ESIK.cekmeceUst ? `En üstteki çekmecenin içi görünmez, ${cm(ESIK.cekmeceUst)} cm’nin altına alın.` : ''; // y: bölümün üstü, yerden
// l: rafı uzun olan sütun ya da modüllerin numaraları
export const rafSarkar = (l, ne, oneri) => l.length ? `${l.map(n => n + '.').join(' ve ')} ${ne} raf boyu ${cm(ESIK.raf)} cm’yi geçiyor, ağır yükte sarkabilir. ${oneri}` : '';
// y: mobilyanın en yüksek yeri, h ve d: o kısmın boyu ve derinliği
export const devrilir = (y, h, d) => y > ESIK.sabitBoy && h / d > ESIK.sabitOran;
export const SABIT_NOT = 'Bu dolap yüksek ve sığ. Devrilmesin diye montajda duvara sabitlenir.';
export const SABIT_PARCA = { ad: 'Duvara sabitleme bağlantısı, takım', olcu: 'modelini marangoz seçer', adet: 1 };
