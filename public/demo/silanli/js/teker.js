// Tekerlekli ayak ve kalın tabla: ölçüler, parçalar ve uyarılar. Başka modüle bağlı değildir.
// Varsayımlar: 50 mm tekerlek, tablasıyla 75 mm yükseklik; ikisi frenli. Yüksekliği en dar tabanının 2,5 katını geçen tekerlekli mobilya devrilebilir sayılır.
export const TEKER = { boy: 75, cap: 50, oran: 2.5 };
export const ayakBoyu = ayak => ayak === 'baza' ? 70 : ayak === 'tekerlek' ? TEKER.boy : 150;

// Tek tekerlek: yalnız 'Döner tekerlek' parçası sayılır, tablası ve çatalı onunla gelir
export function tekerKoy(s, x, z) {
  const o = { m: 'metal', damar: 'y', masif: true }, r = TEKER.cap / 2;
  s.push({ ad: 'Döner tekerlek', silindir: [r, r], eksen: 'z', b: [2 * r, 2 * r, 22], p: [x, r, z], ...o },
    { ad: 'Tekerlek çatalı', b: [18, TEKER.boy - 5 - 2 * r, 22], p: [x, (TEKER.boy - 5 + 2 * r) / 2, z], ...o, parcasi: true },
    { ad: 'Tekerlek tablası', b: [60, 5, 60], p: [x, TEKER.boy - 2.5, z], ...o, parcasi: true });
}
// Öndeki iki uç tekerlek frenlidir
export function frenle(parcalar) {
  const l = parcalar.filter(s => s.ad === 'Döner tekerlek'); if (!l.length) return;
  for (const yon of [-1, 1]) l.filter(s => s.ad === 'Döner tekerlek').sort((a, b) => yon * (b.p[0] - a.p[0]) || b.p[2] - a.p[2])[0].ad = 'Döner tekerlek, frenli';
}
export const tekerMi = s => s.ad.startsWith('Döner tekerlek');
const cm = v => (Math.round(v) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
// taban: { g, d, y } yere basan gövdenin ölçüsü
export function devrilme({ g, d, y }) {
  const dar = Math.min(g, d); if (y <= dar * TEKER.oran + 0.5) return '';
  return `Tekerlekli mobilya ${cm(y)} cm yüksek, tabanının dar yanı ${cm(dar)} cm: itilince ya da çekmecesi açılınca devrilebilir. Yüksekliği ${cm(Math.floor(dar * TEKER.oran))} cm’nin altına indirin, tabanı genişletin ya da sabit ayak seçin.`;
}

// --- Tabla kalınlığı (mm) ---
// 18 tek levha, 30 ayrı kalın levha, 36 iki kat 18 mm levhanın yapıştırılması. Varsayım: yapıştırma için fazla ölçü payı eklenmez, kenar bandı yapıştırmadan sonra tek parça çekilir.
export const TABLA = { 18: '18 mm', 30: '30 mm', 36: '36 mm' };
export const TABLA_NOT = { 30: '30 mm ayrı levhadır', 36: '36 mm, iki kat 18 mm levha yapıştırılır' };
// Tablanın ağır yükte sarkmadan geçebileceği açıklık. Varsayım: 18 mm’de 100 cm; kalınlığın 0,75. kuvvetiyle artar
export const tablaAciklik = t => Math.round(1000 * (t / 18) ** 0.75 / 10) * 10;
export const tablaSarkar = (a, t) => a > tablaAciklik(t) ? `Ayakların arası ${cm(a)} cm; ${cm(t)} cm kalınlığında tabla ${cm(tablaAciklik(t))} cm’den geniş açıklıkta ağır yükte sarkabilir.` : '';
// 36 mm seçilmişse parça iki kat levhadır
export const katla = s => s.kat === 2 ? [[`${s.ad}, üst kat`, 1], [`${s.ad}, alt kat`, 2]] : null;
