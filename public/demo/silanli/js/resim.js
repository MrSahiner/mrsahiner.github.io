// Mobilyanın renkli önden görünüşü (SVG). Aynı parça listesinden çizilir, bu yüzden araçta açılan modelle aynıdır.
import { kur, malz } from './mobilya.js';
import { izdusum } from './cizim.js';
import { MALZEME, parlaklik } from './ayar.js';
import { birimSinir } from './kose-cizim.js';

const METAL = { metal: '#1d1e20', celik: '#b9bdc2', pirinc: '#c79a4e', bakir: '#b5694a', deri: '#8a5230', oyuk: '#24170f' };
const koyu = (r, o) => '#' + [1, 3, 5].map(i => Math.round(parseInt(r.slice(i, i + 2), 16) * o).toString(16).padStart(2, '0')).join('');
const y = v => Math.round(v);
// Resmin eni (mm): köşe dolapta kollar yan yana açılır. Karşılaştırmada ölçek buna göre
export const resimEni = p => p.kosede ? kur(p).kollar.reduce((t, q) => t + (q.no ? q.p.g : p.kosede.d + p.kosede.agiz), 0) : p.g;
const birim = q => { const b = birimSinir(q, 'on'); return [b.x0, b.x1 - b.x0]; };
export function onResim(p, kk) {
  if (p.kosede && !kk) { const [a, b, c] = kur(p).kollar, l = c ? [a, c, b] : [a, b]; let x = 0; if (p.kosede.yon === 'sol') l.reverse(); return `<svg viewBox="-4 ${-p.y - 4} ${resimEni(p) + 8} ${p.y + 8}" aria-hidden="true">${l.map(q => { const [x0, w] = q.no ? [-q.p.g / 2, q.p.g] : birim(q), h = `<g transform="translate(${y(x - x0)} 0)">${onResim(q.p, q.k)}</g>`; x += w; return h; }).join('')}</svg>`; }
  const l = (kk || kur(p)).parcalar.map(s => ({ s, ...izdusum(s, 'on') })).sort((a, b) => a.z - b.z);
  const ic = l.map(({ s, yol, acik }) => {
    const r = METAL[s.m] || koyu(MALZEME[malz(p, s.m)].renk, s.m === 'arka' ? 0.72 : s.m === 'ic' ? 0.85 : 1);
    const ciz = !METAL[s.m] && parlaklik(malz(p, s.m)) < 100 && !MALZEME[malz(p, s.m)].doku ? 1.5 : 0.72; // koyu düz renkte çizgi açılır, yoksa parçalar seçilmez
    return `<path d="M${yol.map(q => `${y(q[0])} ${y(-q[1])}`).join('L')}${acik ? '' : 'Z'}" fill="${acik ? 'none' : r}"${s.m === 'camSeffaf' || s.m === 'camRaf' ? ' fill-opacity=".35"' : s.m === 'camBuzlu' ? ' fill-opacity=".8"' : ''} stroke="${acik ? r : koyu(r, ciz)}" stroke-width="${acik ? 12 : 5}"/>`;
  }).join('');
  if (kk) return ic;
  return `<svg viewBox="${-p.g / 2 - 4} ${-p.y - 4} ${p.g + 8} ${p.y + 8}" aria-hidden="true">${ic}</svg>`;
}
