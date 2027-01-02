// Plaka plaka kesim dosyası ve kalan levha. Dizilim mobilya.js'teki yerlestir'den gelir: ekranda görünen ile dosyaya yazılan aynı nesnedir.
// Levha koordinatı: sol üst köşeden, x sağa (levhanın boyu, damar yönü), y aşağıya; ekran çizimiyle aynı. DXF'te y yukarıdır, levhanın sol alt köşesi sıfırdır.
import { yerlestir, kalanaDiz } from './mobilya.js';
import { BICAK, MALZEME, KALAN_ENAZ } from './ayar.js';
import { dxfYazici, kac, yolD, parcaSvg } from './cnc.js';
import { siraYazi } from './parca-no.js';

const y2 = v => Math.round(v * 100) / 100 + 0;
// Parçanın kendi çiziminden (önden bakış, y yukarı) levhaya çeyrek tur katları. Yalnız döndürülür, aynalanmaz
function levhaya(a, q, H) {
  const o = a.cnc, damar = { x: 0, y: 1, z: 2 }[a.s.damar], ince = a.s.sekil ? { x: 0, y: 1, z: 2 }[a.s.eksen] : a.s.b.indexOf(Math.min(...a.s.b)), dik = ince === 2 ? damar === 1 : ince === 1 ? damar === 2 : damar === 1; // damar parçanın çiziminde dik mi
  let tur = dik ? 3 : 0, f = dik ? ([x, y]) => [y, o.en - x] : ([x, y]) => [x, y], b = dik ? o.boy : o.en, n = dik ? o.en : o.boy; // y yukarı
  if (q.don) { const g = f, n0 = n, b0 = b; f = c => { const [x, y] = g(c); return [y, b0 - x]; }; [b, n] = [n0, b0]; tur += 3; } // ekrandaki dönüşün aynısı: saat yönünde çeyrek tur
  const T = c => { const [x, y] = f(c); return [y2(q.x + x), y2(H - q.y - n + y)]; }, aci = tur % 4 * 90;
  return { ...o, x: q.x, y: y2(H - q.y - n), b: y2(b), n: y2(n), dis: o.dis.map(T), yollar: o.yollar.map(y => ({ ...y, yol: y.yol.map(T) })), delikler: o.delikler.map(d => { const [x, y] = T([d.x, d.y]); return { ...d, x, y }; }), yazilar: o.yazilar.map(t => { const [x, y] = T([t.x, t.y]); return { ...t, x, y, aci: (t.aci + aci) % 360 }; }) };
}
const sigar = (q, o) => q.boy <= o.boy && q.en <= o.en;

// Siparişin levhaları. N: numarala() sonucu, stok: bu siparişte kullanılması onaylanmış kalan parçalar
// Dönen: [{ ad, mal, malzeme, kal, olcu: { boy, en }, stok?, sira (aynı cins içinde), toplam, doluluk, parcalar: [{ ...yer, parca, cnc }], sigmayan, kalan }]
export function levhalar(N, stok = []) {
  const grup = new Map(), havuz = new Map(), sonuc = [];
  for (const a of N.parcalar) if (a.cnc) (havuz.get(a.no) || havuz.set(a.no, []).get(a.no)).push(a);
  for (const r of N.satirlar) if (!r.masif) { const g = `${r.malzeme}, ${r.kal} mm`; (grup.get(g) || grup.set(g, []).get(g)).push(r); }
  for (const [ad, l] of grup) {
    let kalan = l; const sayfa = [], { mal, kal, malzeme } = l[0];
    for (const t of stok.filter(t => t.mal === mal && t.kal === kal)) { // onaylı kalan parça önce dolar
      if (!kalan.length) break; const pl = kalanaDiz(ac(kalan), t); if (!pl.parcalar.length) continue; sayfa.push({ pl, olcu: { boy: t.boy, en: t.en }, stok: t }); kalan = topla(pl.artan);
    }
    if (kalan.length) for (const g of yerlestir(kalan)) for (const pl of g.plakalar) sayfa.push({ pl, olcu: g.plaka });
    sayfa.forEach(({ pl, olcu, stok: t }, i) => {
      const yer = pl.parcalar.map(q => { const a = havuz.get(q.no).shift(); return { ...q, parca: a, cnc: levhaya(a, q, olcu.en) }; }), L = { ad, mal, malzeme, kal, olcu, sira: i + 1, toplam: sayfa.length, doluluk: pl.doluluk, parcalar: yer.filter(q => sigar(q, olcu)), sigmayan: yer.filter(q => !sigar(q, olcu)), ...(t && { stok: t }) };
      L.dolu = yer; sonuc.push(L);
    });
  }
  return sonuc;
}
const ac = l => l.flatMap(({ adet, ...r }) => Array(adet).fill({ ...r, adet }));
const topla = l => { const m = new Map(); for (const { adet, x, y, don, ...r } of l) { const e = m.get(r.no); e ? e.adet++ : m.set(r.no, { ...r, adet: 1 }); } return [...m.values()]; };

// --- Kalan levha ---
// Levhada boş kalan, birbirine değmeyen dikdörtgenler (büyükten küçüğe). Parçalardan kesici payı kadar uzaktadır. boy: damar yönü
export function kalanlar(L, enaz = KALAN_ENAZ) {
  const { boy: W, en: H } = L.olcu, sonuc = [], uyar = (b, n) => Math.min(b, n) >= enaz.kisa && Math.max(b, n) >= enaz.uzun;
  const engel = L.dolu.map(q => [q.x - BICAK, q.y - BICAK, q.x + q.boy + BICAK, q.y + q.en + BICAK]);
  for (let tur = 0; tur < 12; tur++) {
    const xs = [...new Set([0, W, ...engel.flatMap(e => [e[0], e[2]])])].filter(x => x >= 0 && x <= W).sort((a, b) => a - b); let eniyi = null;
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { // iki düşey çizgi arasında en yüksek boşluk
      const x0 = xs[i], x1 = xs[j], ic = engel.filter(e => e[0] < x1 && e[2] > x0).map(e => [e[1], e[3]]).sort((a, b) => a[0] - b[0]); let y = 0;
      for (const [a, b] of [...ic, [H, H]]) { const n = Math.min(a, H) - y; if (uyar(x1 - x0, n) && (!eniyi || (x1 - x0) * n > eniyi.boy * eniyi.en)) eniyi = { x: x0, y, boy: x1 - x0, en: n }; y = Math.max(y, b); }
    }
    if (!eniyi) break;
    sonuc.push({ x: Math.ceil(eniyi.x), y: Math.ceil(eniyi.y), boy: Math.floor(eniyi.boy), en: Math.floor(eniyi.en) }); engel.push([eniyi.x - BICAK, eniyi.y - BICAK, eniyi.x + eniyi.boy + BICAK, eniyi.y + eniyi.en + BICAK]);
  }
  return sonuc;
}
// Dizilimin imzası: kalan stoğa eklendikten sonra tasarım değiştiyse anlaşılır
export const dizilimImza = l => l.map(L => [L.mal, L.kal, L.stok?.id || '', ...L.dolu.flatMap(q => [q.boy, q.en, q.x, q.y])].join('.')).reduce((h, s) => { for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; }, 7).toString(36);
// Stoktan bu siparişe yarayacak parçalar: [{ stok, parca (sığan parça sayısı), doluluk, levha: [önce, sonra] }]. Her öneri, onaylanmışlara tek başına eklenmiş gibi hesaplanır
export function stokOner(N, bosta, onayli = []) {
  const simdi = levhalar(N, onayli), yeni = l => l.filter(L => !L.stok).length, cins = new Set(simdi.filter(L => !L.stok).map(L => L.mal + '|' + L.kal));
  return bosta.filter(t => cins.has(t.mal + '|' + t.kal)).map(t => { const l = levhalar(N, [...onayli, t]), L = l.find(q => q.stok?.id === t.id); return L && { stok: t, parca: L.parcalar.length, doluluk: L.doluluk, levha: [yeni(simdi), yeni(l)] }; }).filter(Boolean)
    .sort((a, b) => a.levha[1] - b.levha[1] || b.doluluk - a.doluluk);
}

// --- Dosyalar ---
export const levhaAdi = L => `${L.ad}, ${L.stok ? 'stoktan kalan' : 'levha'} ${L.sira}/${L.toplam}`;
const adYeri = q => { const [b, n] = [q.cnc.b, q.cnc.n], yaz = siraYazi(q.parca), h = Math.max(10, Math.min(40, n * 0.3, b / (yaz.length * 0.75))); return { yaz, h, x: q.cnc.x + 12, y: q.cnc.y + 12 }; };
// Katmanlar: LEVHA (sınır, kesilmez), DIS_HAT, KESICI_x, CEP_x, DELIK_x, DELIK_ARKA_x, YAZI, NUMARA (parça numarası, kesilmez), BILGI
export function levhaDxf(L) {
  const d = dxfYazici(), { boy: W, en: H } = L.olcu; d.cizgi([[0, 0], [W, 0], [W, H], [0, H]], d.kat('LEVHA', 9), true);
  for (const q of L.parcalar) { d.parca(q.cnc); const a = adYeri(q); d.metin(a.x, a.y, a.h, a.yaz, d.kat('NUMARA', 8)); }
  d.metin(0, H + 25, 30, `${levhaAdi(L)}, ${W} x ${H} mm, ${L.parcalar.length} parça. Sol alt köşe sıfır, x damar yönü`, d.kat('BILGI', 8));
  if (L.sigmayan.length) d.metin(0, H + 75, 30, `LEVHAYA SIĞMAYAN, DOSYADA YOK: ${L.sigmayan.map(q => `${siraYazi(q.parca)} ${q.ad} ${q.boy} x ${q.en}`).join('; ')}`, d.kat('BILGI', 8));
  return d.bitir();
}
export function levhaSvg(L) {
  const { boy: W, en: H } = L.olcu, pay = 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * pay}mm" height="${H + 2 * pay}mm" viewBox="${-pay} ${-pay} ${W + 2 * pay} ${H + 2 * pay}" role="img" aria-label="${kac(levhaAdi(L))}, ${W} × ${H} mm">
${L.sigmayan.length ? `<desc id="SIGMAYAN">${kac(L.sigmayan.map(q => `${siraYazi(q.parca)} ${q.ad} ${q.boy} × ${q.en}`).join('; '))}</desc>\n` : ''}<g id="LEVHA" fill="none" stroke="#777" stroke-width="2"><path d="${yolD([[0, 0], [W, 0], [W, H], [0, H]], H)}Z"/></g>
${parcaSvg(L.parcalar.map(q => q.cnc), H)}
<g id="NUMARA" fill="#333" font-family="Arial, sans-serif">${L.parcalar.map(q => { const a = adYeri(q); return `<text x="${y2(a.x)}" y="${y2(H - a.y)}" font-size="${y2(a.h * 1.35)}">${kac(a.yaz)}</text>`; }).join('')}</g>
</svg>`;
}
// Levhanın ekrandaki çizimi (.yon-plaka renkleri); kalan parçalar kesik çizgiyle
export function levhaResmi(L, bos = []) {
  const { boy: W, en: H } = L.olcu, ol = Math.min(1, W / 2800);
  const ic = L.parcalar.map(q => { const [b, n] = q.don ? [q.en, q.boy] : [q.boy, q.en], a = q.parca, fs = Math.min(90 * ol, q.en * 0.7, q.boy / (a.etiket.length * 0.62)), olc = `${b}×${n}`, iki = q.en > 190 * ol && q.boy > olc.length * 36 * ol + 30;
    return `<g><title>${kac(`${siraYazi(a)}: ${q.ad}, ${b} × ${n} mm${q.don ? ', döndürüldü' : ''}`)}</title><path d="M${q.cnc.dis.map(([x, y]) => `${x} ${y2(H - y)}`).join('L')}Z"/><text x="${y2(q.x + fs * 0.25)}" y="${y2(q.y + fs * 0.95)}" style="font-size:${y2(fs)}px">${a.etiket}</text>${iki ? `<text x="${y2(q.x + fs * 0.25)}" y="${y2(q.y + fs + 65 * ol)}" style="font-size:${y2(60 * ol)}px">${olc}</text>` : ''}</g>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kac(levhaAdi(L))}, doluluk %${Math.round(L.doluluk * 100)}">${ic}${bos.map(q => `<g class="lv-kalan"><rect x="${q.x}" y="${q.y}" width="${q.boy}" height="${q.en}"/><text x="${q.x + 20}" y="${q.y + 80 * ol}" style="font-size:${y2(Math.min(64 * ol, q.boy / 8))}px">${q.boy}×${q.en}</text></g>`).join('')}</svg>`;
}
export const damarli = mal => !!MALZEME[mal]?.damar;
