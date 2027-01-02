// Parça etiketi: siparişteki her kesilen parçaya bir tane. Müşterinin adı, telefonu ve ilçesi yazılmaz. Siyah beyazda okunur.
import { MALZEME } from './ayar.js';
import { kac } from './cnc.js';

// Ölçüler css/ek.css'teki .et-* sınıflarıyla aynıdır. a4: etiket kâğıdı (sütun × satır), öbürleri etiket yazıcısı (her etiket ayrı sayfa)
export const ETIKET_BOY = {
  a24: { ad: 'A4, 24 etiket (3 × 8, 70 × 37 mm)', adet: 24, en: 70, boy: 37 },
  a21: { ad: 'A4, 21 etiket (3 × 7, 63,5 × 38,1 mm)', adet: 21, en: 63.5, boy: 38.1 },
  t62: { ad: 'Etiket yazıcısı, 62 × 40 mm', adet: 1, en: 62, boy: 40 },
  t100: { ad: 'Etiket yazıcısı, 100 × 50 mm', adet: 1, en: 100, boy: 50 },
};
const y1 = v => Math.round(v * 10) / 10;
// Parçanın küçük şekli: yatay yön boydur (damar). Kalın çizgi bantlı kenar, ok damar yönü
export function bantSekli(r, W = 30, H = 15) {
  const o = Math.min((W - 3) / r.boy, (H - 3) / r.en), w = Math.max(r.boy * o, 4), h = Math.max(r.en * o, 4), x = (W - w) / 2, y = (H - h) / 2, yol = (r.yol || [[0, 0], [r.boy, 0], [r.boy, r.en], [0, r.en]]).map(([a, b]) => [x + a / r.boy * w, y + b / r.en * h]), d = l => l.map(q => q.map(y1).join(' ')).join('L');
  const n = yol.length, ic = () => { const c = i => { const [a, b, e] = [yol[(i + n - 1) % n], yol[i], yol[(i + 1) % n]]; return (b[0] - a[0]) * (e[1] - b[1]) - (b[1] - a[1]) * (e[0] - b[0]); }, yon = Math.sign(yol.reduce((t, _, i) => t + c(i), 0)), i = yol.findIndex((_, i) => c(i) * yon < 0); return i < 0 ? '' : `M${d([yol[(i + n - 1) % n], yol[i], yol[(i + 1) % n]])}`; };
  const bant = !r.bant ? '' : r.bant === 'Ön kenar' ? `M${d(r.on ? yol.slice(0, r.on) : [[x, y + h], [x + w, y + h]])}` : r.bant === 'İç köşe, iki kenar' && r.yol ? ic() : `M${d(yol)}Z`, ok = MALZEME[r.mal]?.damar && !r.masif || r.masif ? `M${y1(x + w * 0.25)} ${y1(y + h / 2)}H${y1(x + w * 0.75)}m-1.6 -1.1l1.6 1.1l-1.6 1.1` : '';
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M${d(yol)}Z" fill="none" stroke="#000" stroke-width=".25"/>${bant ? `<path class="bant" d="${bant}" fill="none" stroke="#000" stroke-width="1.1"/>` : ''}${ok ? `<path class="damar" d="${ok}" fill="none" stroke="#000" stroke-width=".35"/>` : ''}</svg>`;
}
const BANT = { 'Ön kenar': 'Bant: ön kenar', 'Dört kenar': 'Bant: dört kenar', 'Bütün çevre': 'Bant: bütün çevre', 'İç köşe, iki kenar': 'Bant: iç köşe, iki kenar' };
function etiket(a, no, { kalem, mobilya }) {
  const r = a.r, damar = r.masif || MALZEME[r.mal]?.damar, yer = [kalem > 1 && `${a.kalem + 1}. kalem`, mobilya[a.kalem] > 1 && `${a.kopya + 1}/${mobilya[a.kalem]} mobilya`].filter(Boolean).join(', ');
  return `<article class="et"><div class="et-ust"><b class="et-no">${a.etiket}</b><span class="et-sira">${a.sira}/${a.adet}</span><span class="et-sip">${kac(no)}${yer ? `<br>${yer}` : ''}</span></div>
<p class="et-ad">${kac(r.ad)}</p><p class="et-olcu"><b>${r.boy} × ${r.en}</b> × ${String(r.kal).replace('.', ',')} mm</p>
<div class="et-alt"><div><p class="et-mal">${kac(r.malzeme)}</p><p>${BANT[r.bant] || 'Bant yok'}</p><p>${damar ? 'Damar: boy yönünde' : 'Damar yönü yok'}</p></div>${bantSekli(r)}</div></article>`;
}
// N: numarala() sonucu. Etiketler levha sırasıyla değil numara sırasıyla basılır
export function etiketHtml(N, no, boy = 'a24') {
  const B = ETIKET_BOY[boy] || ETIKET_BOY.a24, sinif = ETIKET_BOY[boy] ? boy : 'a24', say = { kalem: N.kalemler.length, mobilya: N.kalemler.map(q => Number(q.adet) || 1) }, l = [...N.parcalar].sort((a, b) => a.no - b.no || a.sira - b.sira), h = [];
  for (let i = 0; i < l.length; i += B.adet) h.push(`<section class="et-sayfa et-${sinif}">${l.slice(i, i + B.adet).map(a => etiket(a, no, say)).join('')}</section>`);
  return h.join('');
}
