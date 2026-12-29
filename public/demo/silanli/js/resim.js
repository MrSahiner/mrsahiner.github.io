// Mobilyanın renkli önden görünüşü (SVG). Aynı parça listesinden çizilir, bu yüzden araçta açılan modelle aynıdır.
import { kur, malz } from './mobilya.js';
import { izdusum } from './cizim.js';
import { MALZEME } from './ayar.js';

const METAL = { metal: '#1d1e20', celik: '#b9bdc2', pirinc: '#c79a4e', bakir: '#b5694a', deri: '#8a5230', oyuk: '#24170f' };
const koyu = (r, o) => '#' + [1, 3, 5].map(i => Math.round(parseInt(r.slice(i, i + 2), 16) * o).toString(16).padStart(2, '0')).join('');
const y = v => Math.round(v);
export function onResim(p) {
  const l = kur(p).parcalar.map(s => ({ s, ...izdusum(s, 'on') })).sort((a, b) => a.z - b.z);
  const ic = l.map(({ s, yol, acik }) => {
    const r = METAL[s.m] || koyu(MALZEME[malz(p, s.m)].renk, s.m === 'arka' ? 0.72 : s.m === 'ic' ? 0.85 : 1);
    return `<path d="M${yol.map(q => `${y(q[0])} ${y(-q[1])}`).join('L')}${acik ? '' : 'Z'}" fill="${acik ? 'none' : r}" stroke="${acik ? r : koyu(r, 0.72)}" stroke-width="${acik ? 12 : 5}"/>`;
  }).join('');
  return `<svg viewBox="${-p.g / 2 - 4} ${-p.y - 4} ${p.g + 8} ${p.y + 8}" aria-hidden="true">${ic}</svg>`;
}
