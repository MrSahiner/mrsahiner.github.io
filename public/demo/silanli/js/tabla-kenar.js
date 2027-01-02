// Masa tablasının kenar biçimi (kesit). Ölçüler mm. Saklanan alanlar: kenarBicim, kenarOlcu (pah genişliği ya da yarıçap), kenarDerin (yalnız alttan pah).
// Alan yoksa tabla düz kenarlıdır ve hiçbir çıktı değişmez.
export const KENAR_BICIM = { duz: 'Düz', 'ust-pah': 'Üstten pahlı', 'ust-yuvarlak': 'Üstten yuvarlatılmış', 'alt-pah': 'Alttan pahlı' };
// Varsayım: atölyede işlenebilen ölçü aralıkları. alinPay: alttan pahta alında bırakılan en az düz yükseklik
export const KENAR_SINIR = { ust: [2, 20], alt: [10, 80], derin: [5, 40], alinPay: 10 };
const ILK = { 'ust-pah': 6, 'ust-yuvarlak': 6, 'alt-pah': 40 }, ILK_DERIN = 20;
export const kenarVar = p => Object.hasOwn(ILK, p.kenarBicim);
export function kenarSec(q, v) { delete q.kenarBicim; delete q.kenarOlcu; delete q.kenarDerin; if (Object.hasOwn(ILK, v)) q.kenarBicim = v; }
export function kenarOlcuYaz(q, alan, v) {
  const [a, b] = alan === 'kenarDerin' ? KENAR_SINIR.derin : q.kenarBicim === 'alt-pah' ? KENAR_SINIR.alt : KENAR_SINIR.ust;
  if (v > 0) q[alan] = Math.min(b, Math.max(a, Math.round(v)));
}

// Üst üste binen noktalar atılır, dolaşma yönü saat yönünün tersine çevrilir
export function duzYol(s) {
  const l = s.filter((q, i) => { const o = s[(i + s.length - 1) % s.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 0.3; });
  return l.reduce((a, q, i) => { const r = l[(i + 1) % l.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) < 0 ? l.reverse() : l;
}
// Her kenarın dışa bakan yönü
export const disYon = l => l.map((a, i) => { const b = l[(i + 1) % l.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / u, (a[0] - b[0]) / u]; });
// Her noktayı açıortayında kaydırır; yarıçapı w'den küçük yay burada ters döner
function hamHat(l, w, n) {
  return l.map((q, i) => { const a = n[(i + l.length - 1) % l.length], b = n[i], k = w / Math.max(0.15, 1 + a[0] * b[0] + a[1] * b[1]); return [q[0] - (a[0] + b[0]) * k, q[1] - (a[1] + b[1]) * k]; });
}
// Hattı w kadar içeri (eksi değer dışarı) kaydırır; nokta sayısı ve sırası korunur. Dışbükey köşenin yarıçapı w'den küçükse yayın boyu sıfırlanan
// parçaları sırayla hattan düşer, noktaları komşu iki kenarın kesiştiği sivri köşede birleşir (koordinatları birebir aynıdır)
export function icHat(l, w, n = disYon(l)) {
  const ham = hamHat(l, w, n); if (w <= 0 || !ters(l, ham)) return ham;
  const N = l.length, c = l.map((q, i) => q[0] * n[i][0] + q[1] * n[i][1]), on = l.map((_, i) => (i + N - 1) % N), ar = l.map((_, i) => (i + 1) % N);
  const kes = (e, f, t) => { // e ve f kenarlarının t kadar içerideki kesişimi
    const [a, b] = n[e], [p, q] = n[f], D = a * q - b * p, u = c[e] - t, v = c[f] - t; if (Math.abs(D) > 1e-4) return [(u * q - v * b) / D, (a * v - p * u) / D]; if (a * p + b * q < 0) return null; // karşılıklı iki kenar: tabla bu genişliğe dar
    const A = l[(e + 1) % N], B = l[f], x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2, k = (a + p) / 2, m = (b + q) / 2, s = (k * x + m * y - (u + v) / 2) / (k * k + m * m); return [x - k * s, y - m * s]; // aynı doğrultuda iki kenar
  };
  const boy = (e, t) => { const a = kes(on[e], e, t), b = kes(e, ar[e], t); return a && b ? (b[0] - a[0]) * -n[e][1] + (b[1] - a[1]) * n[e][0] : NaN; };
  const sifir = e => { const a = boy(e, 0), b = boy(e, w); return b < 1e-6 ? a > b ? w * a / (a - b) : 0 : b >= 0 ? Infinity : NaN; }; // boy t ile doğrusal değişir
  const z = l.map((_, i) => sifir(i)), var1 = l.map(() => true); let kalan = N;
  for (;;) {
    let e = -1; for (let i = 0; i < N; i++) if (var1[i]) { if (Number.isNaN(z[i])) return ham; if (z[i] < Infinity && (e < 0 || z[i] < z[e])) e = i; }
    if (e < 0) break; if (--kalan < 3) return ham; var1[e] = false; const a = on[e], b = ar[e]; ar[a] = b; on[b] = a; z[a] = sifir(a); z[b] = sifir(b);
  }
  const m = []; for (let e = 0; e < N; e++) if (var1[e]) { const f = ar[e], q = kes(e, f, w); for (let i = (e + 1) % N; ; i = (i + 1) % N) { m[i] = [...q]; if (i === f) break; } } return m; // sığmıyorsa bozuk hat döner, sigarEn reddeder
}
const tekNokta = m => m.filter((q, i) => { const o = m[(i + m.length - 1) % m.length]; return q[0] !== o[0] || q[1] !== o[1]; });
const ters = (l, m) => m.some((a, i) => { const j = (i + 1) % m.length; return (m[j][0] - a[0]) * (l[j][0] - l[i][0]) + (m[j][1] - a[1]) * (l[j][1] - l[i][1]) < -1e-6; }); // bir kenar yön değiştirdiyse ölçü sığmıyor
export function kesisir(m) {
  const yon = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const e = m.map((a, i) => { const b = m[(i + 1) % m.length]; return [i, a, b, Math.min(a[0], b[0]), Math.max(a[0], b[0])]; }).sort((x, y) => x[3] - y[3]);
  for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length && e[j][3] <= e[i][4]; j++) {
    const [p, a, b] = e[i], [q, c, d] = e[j], u = Math.abs(p - q); if (u < 2 || u > m.length - 2) continue;
    if (yon(a, b, c) * yon(a, b, d) < 0 && yon(c, d, a) * yon(c, d, b) < 0) return true;
  }
  return false;
}
// Bu hatta w genişliğinde profil işlenebilir mi: içeri kayınca hat bozulmamalı, içe kavis bıçağın yarıçapından dar olmamalı. sivri: iç hat dışbükey köşede sivri köşeye toplanabilir (alttan pah)
const bellek = new Map();
export function sigarEn(sekil, ust, sivri = false) {
  const anahtar = ust + (sivri ? 's|' : '|') + sekil.join(';'); let v = bellek.get(anahtar); if (v !== undefined) return v;
  const l = duzYol(sekil), n = disYon(l), olur = w => { const m = (sivri ? icHat : hamHat)(l, w, n); return !ters(l, m) && !ters(l, hamHat(l, -w, n)) && !kesisir(tekNokta(m)); };
  if (olur(ust)) v = ust; else { let a = 0, b = ust; while (b - a > 0.5) { const o = (a + b) / 2; if (olur(o)) a = o; else b = o; } v = Math.floor(a); }
  if (bellek.size > 40) bellek.delete(bellek.keys().next().value);
  bellek.set(anahtar, v); return v;
}
export const cevreBoyu = s => s.reduce((t, a, i) => { const b = s[(i + 1) % s.length]; return t + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
const keskinIc = l => { const n = disYon(l); return l.some((q, i) => { const a = n[(i + l.length - 1) % l.length], b = n[i]; return a[0] * b[1] - a[1] * b[0] < -0.5; }); };

// Seçimin bu tablaya uygulanmış hali. Seçim yoksa ya da profil hiç sığmıyorsa ölçü sıfırdır. Dönen: { bicim, w, d, nedenler, boy } | null
export function kenarHesap(p, sekil, kal) {
  if (!kenarVar(p)) return null;
  const alt = p.kenarBicim === 'alt-pah', nedenler = [], ad = alt || p.kenarBicim === 'ust-pah' ? 'Pah' : 'Yuvarlatma yarıçapı';
  let w = p.kenarOlcu || ILK[p.kenarBicim], d = alt ? p.kenarDerin || ILK_DERIN : 0;
  const [az, cok] = alt ? KENAR_SINIR.alt : KENAR_SINIR.ust; w = Math.min(cok, Math.max(az, w));
  if (alt) {
    const dc = Math.min(KENAR_SINIR.derin[1], kal - KENAR_SINIR.alinPay); d = Math.max(KENAR_SINIR.derin[0], d);
    if (d > dc) { d = dc; nedenler.push(`Tabla ${kal} mm olduğu için pah en çok ${dc} mm yükselebilir; alında en az ${KENAR_SINIR.alinPay} mm düz kalır.`); }
  } else if (w > Math.floor(kal / 2)) { w = Math.floor(kal / 2); nedenler.push(`Tabla ${kal} mm olduğu için ${ad.toLocaleLowerCase('tr')} en çok ${w} mm olabilir.`); }
  const s = sigarEn(sekil, w, alt);
  if (s < w) { w = s; nedenler.push(s ? `En dar ${alt ? 'yer ya da içe kavis' : 'köşe ya da kavis'} yüzünden ${ad.toLocaleLowerCase('tr')} ${s} mm’ye küçültüldü. ${alt ? 'Dar yeri' : 'Köşeyi'} ya da kavisi genişletirseniz büyütebilirsiniz.` : 'En dar köşe ya da kavis bu profile izin vermiyor; kenar düz yapılır. Köşeyi ya da kavisi genişletin.'); }
  if (w < 1) return { bicim: p.kenarBicim, w: 0, d: 0, nedenler, boy: 0 };
  return { bicim: p.kenarBicim, w, d, nedenler, boy: cevreBoyu(sekil), keskin: keskinIc(duzYol(sekil)) };
}

// Kesit halkaları, alttan üste: [içeri kayma, yükseklik (tabla ortasına göre), profil normali (yatay, düşey) | yuvarlakta açı]. Düz yüzde bugünkü 3 mm pah kalır
export function profil(h, kal, pah = 3) {
  const y = kal / 2, alt = h.bicim === 'alt-pah' ? [[h.w, -y], [0, -y + h.d]] : [[pah, -y], [0, -y + pah]];
  const ust = h.bicim === 'ust-pah' ? [[0, y - h.w], [h.w, y]] : h.bicim === 'ust-yuvarlak' ? [...Array(7).keys()].map(i => { const a = i * Math.PI / 12; return [h.w * (1 - Math.cos(a)), y - h.w + h.w * Math.sin(a), a]; }) : [[0, y - pah], [pah, y]];
  return [...alt, ...ust];
}

const sayi = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
export const kenarOlcuYazi = h => h.bicim === 'ust-pah' ? `${h.w} mm (45°)` : h.bicim === 'ust-yuvarlak' ? `R${h.w}` : `${h.w} mm içeri × ${h.d} mm yukarı`;
export const kenarYazi = h => h.w ? `${KENAR_BICIM[h.bicim]}, ${kenarOlcuYazi(h)}` : `${KENAR_BICIM[h.bicim]} seçildi, profil sığmadığı için düz`;
export const kenarKisa = h => h.w ? `${KENAR_BICIM[h.bicim].toLocaleLowerCase('tr')} kenar ${kenarOlcuYazi(h)}` : '';
// Varsayım: örnek bıçak adları
export const bicak = h => h.bicim === 'ust-pah' ? '45° pah bıçağı' : h.bicim === 'ust-yuvarlak' ? `R${h.w} yuvarlatma bıçağı` : `${Math.round(Math.atan2(h.d, h.w) * 180 / Math.PI)}° pah bıçağı ya da eğik daire testere kesimi (alt yüzden)`;
// Kaplamalı levhada profil yüzey katmanını keser. malzeme: MALZEME kaydı
export const cekirdekUyari = M => M.bant ? `${M.ad} levhada profil yüzey katmanını keser, MDF ya da suntalam çekirdek açıkta kalır. Açıkta kalan yüz boyanır, kaplanır ya da kenara masif çıta eklenir.` : '';
export const bantNotu = M => M.bant ? 'Kenar bandı profil işlendikten sonra yalnız düz kalan alın yüzüne yapıştırılır.' : 'Bant yok; profil boyadan önce işlenir.';
// İş emri ve CNC notu satırları: [ad, değer]
export function kenarSatirlari(h, M) {
  if (!h?.w) return [];
  return [['Biçim', KENAR_BICIM[h.bicim]], ['Ölçü', kenarOlcuYazi(h)], ['İşlenecek kenar boyu', `${sayi(h.boy / 1000)} m (bütün çevre)`], ['Önerilen bıçak', `${bicak(h)} (örnek); atölye bıçağına göre doğrulanır`], ['Kenar bandı', bantNotu(M)],
    ...(cekirdekUyari(M) ? [['Uyarı', cekirdekUyari(M)]] : []), ...(h.keskin ? [['İç köşe', 'Keskin iç köşede bıçağın yarıçapı kadar yuvarlaklık kalır.']] : [])];
}

// Kenar kesiti: sağ uç tablanın kenarıdır. olculu: ölçü çizgili ayrıntı. Renk currentColor
export function kesitYolu(h, kal, en) {
  const y = v => Math.round((kal / 2 - v) * 100) / 100, x = v => Math.round((en - v) * 100) / 100;
  return `M0 ${y(-kal / 2)}` + profil(h, kal).map(([i, z]) => `L${x(i)} ${y(z)}`).join('') + `L0 ${y(kal / 2)}Z`;
}
export function kesitIc(h, kal, { olculu = false, renk = 'currentColor' } = {}) {
  const alt = h.bicim === 'alt-pah', en = Math.max(kal * 1.6, h.w * 1.5), f = Math.max(kal, en / 3) * 0.2, cizgi = d => `<path d="${d}" style="fill:none;stroke:${renk};stroke-width:1;vector-effect:non-scaling-stroke"/>`;
  let ic = `<path d="${kesitYolu(h, kal, en)}" style="fill:${renk};fill-opacity:.12;stroke:${renk};stroke-width:1.5;vector-effect:non-scaling-stroke"/>`;
  if (!olculu) return { ic, kutu: [en - kal * 1.6, -kal * 0.15, kal * 1.75, kal * 1.3] };
  const t = (X, Y, v, a = 'middle') => `<text x="${X}" y="${Y}" text-anchor="${a}" style="font-size:${f}px;font-weight:600;fill:${renk};stroke:none">${v}</text>`;
  // Kalınlık solda; profil genişliği işlenen yüzün dışında, derinliği sağda
  ic += cizgi(`M${-f * 0.6} 0V${kal}M${-f * 0.9} 0h${f * 0.6}M${-f * 0.9} ${kal}h${f * 0.6}`) + t(-f * 1.1, kal / 2 + f * 0.35, kal, 'end');
  if (h.w) {
    const yy = alt ? kal + f * 0.6 : -f * 0.6, dy = alt ? h.d : h.w, y0 = alt ? kal - h.d : 0, X = en + f * 0.6;
    ic += cizgi(`M${en - h.w} ${yy}H${en}M${en - h.w} ${yy - f * 0.3}v${f * 0.6}M${en} ${yy - f * 0.3}v${f * 0.6}`) + t(en - h.w / 2, alt ? yy + f * 1.2 : yy - f * 0.4, h.bicim === 'ust-yuvarlak' ? `R${h.w}` : h.w);
    if (h.bicim !== 'ust-yuvarlak') ic += cizgi(`M${X} ${y0}v${dy}M${X - f * 0.3} ${y0}h${f * 0.6}M${X - f * 0.3} ${y0 + dy}h${f * 0.6}`) + t(X + f * 0.5, y0 + dy / 2 + f * 0.35, dy, 'start');
  }
  const sol = f * 1.2 + f * 0.62 * String(kal).length + f, sag = f * 3;
  return { ic, kutu: [-sol, -f * 2.4, en + sol + sag, kal + f * 4.8] };
}
export function kesitSvg(h, kal, o = {}) { const q = kesitIc(h, kal, o); return `<svg viewBox="${q.kutu.map(v => Math.round(v * 10) / 10).join(' ')}" aria-hidden="true">${q.ic}</svg>`; }

// Seçim formu (her iki tasarım aracı). on: alan kimliği ön eki; h: kenarHesap sonucu; kal: tabla kalınlığı
export function kenarHtml(p, h, kal, on, M) {
  const secili = kenarVar(p) ? p.kenarBicim : 'duz', [pw, pd] = [ILK[secili], ILK_DERIN];
  const sayiKutu = (alan, ad, v, [a, b]) => `<div class="tkn-olcu"><label for="${on}-${alan}">${ad}</label><span class="sayi"><input type="number" inputmode="numeric" id="${on}-${alan}" min="${a}" max="${b}" step="1" value="${v}"> mm</span></div>`;
  const alt = secili === 'alt-pah', uyari = h?.w ? cekirdekUyari(M) : '';
  return `<fieldset class="tkn"><legend>Tabla kenarı</legend><div class="tkn-bicim">${Object.entries(KENAR_BICIM).map(([v, ad]) => `<label><input type="radio" name="${on}-kenarBicim" value="${v}" ${v === secili ? 'checked' : ''}><span>${kesitSvg({ bicim: v, w: v === 'alt-pah' ? 40 : v === 'duz' ? 0 : 12, d: 22 }, 36)}${ad}</span></label>`).join('')}</div>
  ${secili === 'duz' ? '' : `${sayiKutu('kenarOlcu', secili === 'ust-yuvarlak' ? 'Yarıçap' : 'Pah genişliği', p.kenarOlcu || pw, alt ? KENAR_SINIR.alt : KENAR_SINIR.ust)}${alt ? sayiKutu('kenarDerin', 'Pah derinliği', p.kenarDerin || pd, KENAR_SINIR.derin) : ''}
  <figure class="tkn-kesit">${kesitSvg(h, kal, { olculu: true })}<figcaption>Kenar kesiti: ${kenarOlcuYazi(h)}, mm</figcaption></figure>
  ${[...h.nedenler, ...(h.uyari || []), uyari].filter(Boolean).map(t => `<p class="not dikkat" role="status">${t}</p>`).join('')}`}</fieldset>`;
}
