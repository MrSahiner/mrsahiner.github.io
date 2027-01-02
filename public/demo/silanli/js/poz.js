// Fotoğraftaki kameranın duruşu: bilinen bir dikdörtgenin dört köşesinden kamera yeri, yönü ve odağı çözülür.
// Dünya metredir: y yukarı, zemin y = 0. Duvar düzlemi z = 0, oda z > 0 yönündedir.
// Kamera { f, W, H, R, C }: f piksel; R satırları kameranın sağ, aşağı ve ileri yönleri; C kameranın yeri.
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], boyu = a => Math.sqrt(nokta(a, a));
const carp = (a, k) => a.map(v => v * k), top = (a, b) => a.map((v, i) => v + b[i]), cik = (a, b) => a.map((v, i) => v - b[i]);
const birim = a => carp(a, 1 / (boyu(a) || 1)), capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sutun = (R, i) => [R[0][i], R[1][i], R[2][i]], uygula = (R, v) => R.map(r => nokta(r, v));

export const ODAK_35 = 26; // telefonların ana kamerası 35 mm karşılığı 24–28 mm'dir
export const odakPiksel = (W, H, mm35) => (mm35 || ODAK_35) / 43.267 * Math.hypot(W, H);

export function izdus(k, P) { const d = cik(P, k.C), z = nokta(k.R[2], d); return z > 0.02 ? [k.W / 2 + k.f * nokta(k.R[0], d) / z, k.H / 2 + k.f * nokta(k.R[1], d) / z] : null; }
const isinYonu = (k, [u, v]) => top(top(carp(k.R[0], (u - k.W / 2) / k.f), carp(k.R[1], (v - k.H / 2) / k.f)), k.R[2]);
// Görüntüdeki noktanın zemindeki karşılığı; ufkun üstündeyse null
export function zemine(k, uv, y = 0) { const d = isinYonu(k, uv), t = (y - k.C[1]) / d[1]; return t > 0 && d[1] < -1e-6 ? top(k.C, carp(d, t)) : null; }

// Duruş bilinmeden: egim aşağı bakış, yatik sağa yatma (radyan), yuk kamera yüksekliği
export function yaklasik(W, H, f, { egim = 0, yatik = 0, yuk = 1.5 } = {}) {
  const x = [1, 0, 0], a = [0, -Math.cos(egim), Math.sin(egim)], i = [0, -Math.sin(egim), -Math.cos(egim)], c = Math.cos(yatik), s = Math.sin(yatik);
  return { f, W, H, R: [top(carp(x, c), carp(a, s)), top(carp(a, c), carp(x, -s)), i], C: [0, yuk, 0] };
}
// Ufuk çizgisinin sol ve sağ kenardaki y değeri
export function ufuk(k) { const [a, b, c] = k.R.map(r => r[1]), y = u => Math.abs(b) < 1e-6 ? -1e6 : k.H / 2 - k.f * (c + a * (u - k.W / 2) / k.f) / b; return [y(0), y(k.W)]; }

function cozDogru(A, b) { // kısmi pivotlu yok etme
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
    if (Math.abs(M[p][i]) < 1e-14) return null; [M[i], M[p]] = [M[p], M[i]];
    for (let j = i + 1; j < n; j++) { const k = M[j][i] / M[i][i]; for (let c = i; c <= n; c++) M[j][c] -= k * M[i][c]; }
  }
  const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { x[i] = M[i][n]; for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j]; x[i] /= M[i][i]; } return x;
}
function homografi(pl, px) { // düzlem (m) → görüntü (merkeze göre piksel); sütunlar döner
  const A = [], b = []; pl.forEach(([x, y], i) => { const [u, v] = px[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(u, v); });
  const h = cozDogru(A, b); return h && [[h[0], h[3], h[6]], [h[1], h[4], h[7]], [h[2], h[5], 1]];
}
function don(w) { // dönme vektöründen matris
  const a = boyu(w); if (a < 1e-12) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; const [x, y, z] = carp(w, 1 / a), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
}
const carpM = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const PX = 0.5; // işaretleme payı (piksel): odak önsezisine göre ağırlık
const YATIK = 0.05; // yerdeki küçük işarette telefonun düz tutulduğu varsayımının payı (radyan)

// Levenberg-Marquardt: dönme (3), öteleme (3), ln odak. lf0 ve sf: odak önsezisi ve payı
function iyilestir(s, pl, px, lf0, sf, yer) {
  const art = q => { const e = [], f = Math.exp(q.lf); pl.forEach(([x, y], i) => { const c = top(uygula(q.R, [x, y, 0]), q.t), z = Math.max(c[2], 1e-3); e.push((f * c[0] / z - px[i][0]) / PX, (f * c[1] / z - px[i][1]) / PX); }); e.push((q.lf - lf0) / sf); if (yer === 'zemin') e.push(Math.atan2(-q.R[0][2], -q.R[1][2]) / YATIK); return e; };
  const adim = (q, d) => ({ R: carpM(don(d.slice(0, 3)), q.R), t: top(q.t, d.slice(3, 6)), lf: q.lf + d[6] }), kare = e => e.reduce((a, v) => a + v * v, 0);
  let e = art(s), m = kare(e), L = 1e-3; const h = 1e-6;
  for (let n = 0; n < 80; n++) {
    const J = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = Array(7).fill(0); d[i] = h; const a = art(adim(s, d)); d[i] = -h; const b = art(adim(s, d)); return a.map((v, j) => (v - b[j]) / (2 * h)); });
    const A = J.map(a => J.map(b => a.reduce((t, v, j) => t + v * b[j], 0))), g = J.map(a => -a.reduce((t, v, j) => t + v * e[j], 0)); let oldu = false;
    for (let i = 0; i < 12; i++) { const d = cozDogru(A.map((r, j) => r.map((v, c) => c === j ? v * (1 + L) + 1e-12 : v)), g); if (d) { const q = adim(s, d), e2 = art(q), m2 = kare(e2); if (m2 <= m) { oldu = m - m2 > 1e-12 * (1 + m); s = q; e = e2; m = m2; L = Math.max(1e-9, L / 8); break; } } L *= 6; }
    if (!oldu) break;
  }
  return { ...s, m, rms: Math.sqrt(e.slice(0, 8).reduce((a, v) => a + v * v, 0) / 4) * PX };
}
function adaylar(pl, px, f0) { // homografiden başlangıç duruşları
  const h = homografi(pl, px); if (!h) return []; const [a, b, c] = h, odak = [f0], A = a[0] * b[0] + a[1] * b[1], B = a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2;
  for (const q of [-A / (a[2] * b[2]), B / (b[2] ** 2 - a[2] ** 2)]) if (q > 0 && Number.isFinite(q)) { const f = Math.sqrt(q); if (f > f0 / 4 && f < f0 * 4) odak.push(f); }
  return odak.flatMap(f => {
    const n = v => [v[0] / f, v[1] / f, v[2]], [p, q, r] = [n(a), n(b), n(c)], k = 2 / (boyu(p) + boyu(q)) * (r[2] < 0 ? -1 : 1), x = birim(p).map(v => v * Math.sign(k)), z = birim(capraz(x, carp(q, Math.sign(k)))), y = capraz(z, x), t = carp(r, k);
    const R = (x, y, z) => [0, 1, 2].map(i => [x[i], y[i], z[i]]), g = birim(t), S = v => cik(carp(g, 2 * nokta(g, v)), v); // küçük işarette ikinci çözüm: normal bakış çizgisine göre yansır
    return [{ R: R(x, y, z), t, lf: Math.log(f) }, { R: R(carp(S(x), -1), carp(S(y), -1), S(z)), t, lf: Math.log(f) }];
  });
}
const yaz = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
// Köşeler sol üst, sağ üst, sağ alt, sol alt sırasına konur; çapraz ya da içe çökükse null
export function sirala(l) {
  const x = l.reduce((a, q) => a + q[0], 0) / 4, y = l.reduce((a, q) => a + q[1], 0) / 4, s = l.map((q, i) => ({ q, i })).sort((a, b) => Math.atan2(a.q[1] - y, a.q[0] - x) - Math.atan2(b.q[1] - y, b.q[0] - x));
  for (let i = 0; i < 4; i++) { const [a, b, c] = [0, 1, 2].map(j => s[(i + j) % 4].q); if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 1e-6 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1])) return null; }
  const sira = s.map(q => q.q), ust = i => sira[i][1] + sira[(i + 1) % 4][1], bas0 = [0, 1, 2, 3].reduce((a, i) => ust(i) < ust(a) ? i : a, 0), boy = Math.max(...sira.map(q => q[1])) - Math.min(...sira.map(q => q[1]));
  // üst kenar görüntüde en yukarıdaki kenardır; 45° dolayında dönükse kullanıcının koyduğu sıra geçerlidir
  const el = [0, 1, 2, 3].find(i => [0, 1, 2, 3].every(j => sira[(i + j) % 4] === l[j])), bas = el !== undefined && ust(el) - ust(bas0) < boy * 0.5 ? el : bas0;
  return [0, 1, 2, 3].map(j => sira[(bas + j) % 4]);
}
/* koseler: 4 piksel; en, boy, yukseklik: metre; yer: 'duvar' | 'zemin'; f0: beklenen odak (piksel), kesin: fotoğraf bilgisinden geldi.
   Dönen: { kamera, duvar, rms, odakOran } ya da { neden } */
export function coz({ koseler, W, H, en, boy, yer = 'duvar', yukseklik = 0, f0, kesin }) {
  if (!(en >= 0.05 && boy >= 0.05 && en <= 20 && boy <= 20) || !(yukseklik >= 0 && yukseklik < 10)) return { neden: 'Dikdörtgenin enini ve boyunu santimetre olarak yazın.' };
  const l = sirala(koseler); if (!l) return { neden: 'Köşeler bir dörtgen oluşturmuyor. Dört ucu da dikdörtgenin ayrı köşelerine koyun.' };
  const kenar = l.map((q, i) => Math.hypot(q[0] - l[(i + 1) % 4][0], q[1] - l[(i + 1) % 4][1])), kose = Math.hypot(W, H);
  if (Math.min(...kenar) < kose * 0.008) return { neden: 'İşaretlenen dikdörtgen çok küçük. Daha yakın ya da daha büyük bir dikdörtgen seçin.' };
  const alt = yer === 'duvar' ? yukseklik : -boy / 2, pl = [[-en / 2, alt + boy], [en / 2, alt + boy], [en / 2, alt], [-en / 2, alt]], px = l.map(q => [q[0] - W / 2, q[1] - H / 2]), lf0 = Math.log(f0), sf = kesin ? 0.04 : yer === 'zemin' ? 0.18 : 0.2; // küçük işaret odağı belirleyemez, önsezi ağır basar
  let iyi = null;
  for (const a of adaylar(pl, px, f0)) {
    const s = iyilestir(a, pl, px, lf0, sf, yer), X = sutun(s.R, 0), Y = sutun(s.R, 1), Z = sutun(s.R, 2), C = [X, Y, Z].map(q => -nokta(q, s.t)); // düzlem ekseninde kamera yeri
    if (!(C[2] > 0.05)) continue;
    const k = yer === 'duvar' ? { R: [0, 1, 2].map(i => [X[i], Y[i], Z[i]]), C } : { R: [0, 1, 2].map(i => [X[i], Z[i], -Y[i]]), C: [C[0], C[2], -C[1]] };
    const yatik = Math.atan2(-k.R[0][1], -k.R[1][1]), puan = s.m + (yatik / 0.1) ** 2; // iki çözümden telefonu düz tutan seçilir
    if (!iyi || puan < iyi.puan) iyi = { puan, yatik, rms: s.rms, kamera: { f: Math.exp(s.lf), W, H, ...k }, sonuc: s, pl, px, lf0, sf, yer };
  }
  if (!iyi) return { neden: 'Bu köşelerden kamera yeri bulunamadı. Köşeleri yeniden işaretleyin.' };
  const o = iyi.kamera.f / f0, h = iyi.kamera.C[1]; iyi.odakOran = o;
  if (iyi.rms > Math.max(4, Math.min(...kenar) * 0.03) || o < 0.4 || o > 2.6) return { neden: 'İşaret ile yazdığınız ölçü uyuşmuyor. En ve boyu (ters yazılmış olabilir) ve köşeleri kontrol edin.', rms: iyi.rms };
  if (Math.abs(iyi.yatik) > 0.6) return { neden: 'Fotoğraf çok yatık çıkıyor. Köşelerin sırasını ve dikdörtgenin düz durduğunu kontrol edin.', rms: iyi.rms };
  if (h < 0.15 || h > 4) return { neden: `Kamera yerden ${yaz(h * 100)} cm yukarıda çıkıyor; bu olası değil. Köşeleri ve ${yer === 'duvar' ? 'yerden yüksekliği' : 'yönü'} kontrol edin.`, rms: iyi.rms };
  iyi.duvar = yer === 'duvar' ? { n: [0, 1], o: [0, 0] } : null; // duvar: zemindeki normal ve bir nokta (x, z)
  return iyi;
}
// Tabanı verilen pikselde duran dikey bir çubuğun piksel boyu
const cubuk = (k, px, boy) => { const a = zemine(k, px), b = a && izdus(k, [a[0], boy, a[2]]); return b && Math.hypot(b[0] - px[0], b[1] - px[1]); };
// İşaretlemedeki ± hata piksel ve odak belirsizliğinin mobilyanın boyuna etkisi (oran)
export function boyPayi(c, taban, boy, hata = 1) {
  const L = cubuk(c.kamera, taban, boy); if (!L) return null; let t = 0;
  const olc = (px, lf0) => { const s = iyilestir(c.sonuc, c.pl, px, lf0, c.sf, c.yer), X = sutun(s.R, 0), Y = sutun(s.R, 1), Z = sutun(s.R, 2), C = [X, Y, Z].map(q => -nokta(q, s.t)), k = c.yer === 'duvar' ? { R: [0, 1, 2].map(i => [X[i], Y[i], Z[i]]), C } : { R: [0, 1, 2].map(i => [X[i], Z[i], -Y[i]]), C: [C[0], C[2], -C[1]] }; const l = cubuk({ ...c.kamera, f: Math.exp(s.lf), ...k }, taban, boy); return l ? l / L - 1 : 1; };
  for (let i = 0; i < 4; i++) for (const e of [0, 1]) t += olc(c.px.map((q, j) => j === i ? q.map((v, b) => b === e ? v + hata : v) : q), c.lf0) ** 2;
  return Math.sqrt(t + olc(c.px, c.lf0 + c.sf * 0.5) ** 2);
}
// JPEG içindeki 35 mm karşılığı odak; yoksa 0
export function exifOdak(b) {
  const d = new DataView(b), n = d.byteLength; if (n < 12 || d.getUint16(0) !== 0xffd8) return 0;
  try {
    for (let i = 2; i + 4 < n && d.getUint8(i) === 0xff;) {
      const t = d.getUint8(i + 1), u = d.getUint16(i + 2);
      if (t === 0xe1 && d.getUint32(i + 4) === 0x45786966) {
        const k = i + 10, le = d.getUint16(k) === 0x4949, ara = (o, et) => { const s = d.getUint16(k + o, le); for (let j = 0; j < s; j++) { const e = k + o + 2 + j * 12; if (d.getUint16(e, le) === et) return e; } return 0; };
        const alt = ara(d.getUint32(k + 4, le), 0x8769), e = alt && ara(d.getUint32(alt + 8, le), 0xa405), v = e && d.getUint16(e + 8, le); return v >= 8 && v <= 300 ? v : 0;
      }
      if (t === 0xda) break; i += 2 + u;
    }
  } catch { /* bozuk bilgi yok sayılır */ } return 0;
}
// Ayak izinin (yarı en, yarı derinlik; dönüş a) duvara en yakın noktasının duvardan uzaklığı
export function duvarUzak(d, [x, z], [en, der], a) { const c = Math.cos(a), s = Math.sin(a), [nx, nz] = d.n; return (x - d.o[0]) * nx + (z - d.o[1]) * nz - en * Math.abs(nx * c - nz * s) - der * Math.abs(nx * s + nz * c); }
