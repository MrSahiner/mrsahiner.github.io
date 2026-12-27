// Kulp modelleri ve yerleşimi. Ayar üç kattan gelir: genel (p.kulp), kapak/çekmece ayarı (p.kulpAyar.kapak|cekmece),
// tek kapağın kendi ayarı (p.kulpOzel[grup]). Alanlar: model, renk, boy, yon ('y'|'x'), kenar (açılan kenardan mm), u ve v (0..1), adet
export const KULP = {
  gizli:  { ad: 'Kulpsuz' },
  siyah:  { ad: 'Çubuk', renk: 'metal', boy: [60, 1200], donen: true },
  pirinc: { ad: 'Düğme', renk: 'pirinc', boy: [16, 70], ilk: 30 },
  ince:   { ad: 'İnce köşeli', renk: 'celik', boy: [60, 1200], donen: true },
  yay:    { ad: 'Yay', renk: 'pirinc', boy: [70, 400], ilk: 140, donen: true },
  halka:  { ad: 'Halka', renk: 'pirinc', boy: [30, 110], ilk: 60 },
  kabuk:  { ad: 'Kabuk', renk: 'pirinc', boy: [50, 180], ilk: 90 },
  deri:   { ad: 'Deri askı', renk: 'deri', boy: [50, 200], ilk: 100, sabitRenk: true, donen: true },
  ahsap:  { ad: 'Ahşap düğme', renk: 'ahsap', boy: [20, 80], ilk: 38 },
  oyuk:   { ad: 'CNC oyuk', renk: 'oyuk', boy: [60, 600], ilk: 140, sabitRenk: true, donen: true },
  boydan: { ad: 'Boydan profil', renk: 'metal', sabitRenk: false, donen: true },
};
export const KULP_RENK = { metal: 'Siyah', pirinc: 'Pirinç', celik: 'Çelik', bakir: 'Bakır', ahsap: 'Ahşap' };
export const kulpAyari = (p, tur, gr) => { const a = { model: p.kulp || 'gizli', ...p.kulpAyar?.[tur], ...p.kulpOzel?.[gr] }; return KULP[a.model] ? a : { ...a, model: 'siyah' }; };
const sik = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));
const parca = (w, h, d, x, y, z, o) => ({ ad: 'kulp', b: [w, h, d], p: [x, y, z], damar: 'y', ...o });

// q: { gr, tur, pan: {x,y,w,h}, yan: açılan kenarın yönü (-1|1|0), hx, hy, z, boy, yon, gomme }  hx..yon: ayar yoksa kullanılacak değerler
export function kulpKoy(s, gruplar, p, q) {
  const a = kulpAyari(p, q.tur === 'cekmece' ? 'cekmece' : 'kapak', q.gr), K = q.gomme && a.model !== 'gizli' ? KULP.siyah : KULP[a.model], { pan } = q; // sürgülü kapakta her model gömme kulba döner
  if (a.model === 'gizli') { gruplar[q.gr].kulp = { model: 'gizli', tur: q.tur, hx: q.hx, hy: q.hy, yan: q.yan }; return; }
  const yon = K.donen ? a.yon || (a.model === 'boydan' ? (q.yan ? 'y' : 'x') : q.yon) : 'y', uz = yon === 'y' ? pan.h : pan.w;
  const uc = a.model === 'yay' ? 10 : 0, sinir = uz - 8 - uc; // yay kulbun vidası tam ucundadır, kenara pay bırakılır
  let boy = a.model === 'boydan' && !q.gomme ? uz : a.boy ? sik(a.boy, K.boy[0], Math.min(K.boy[1], sinir)) : Math.min(K.ilk || q.boy, sinir);
  const top = !K.donen, yw = top ? boy : yon === 'x' ? boy + uc : 26, yh = a.model === 'kabuk' && !q.gomme ? boy * 0.5 : top ? boy : yon === 'y' ? boy + uc : 26; // kapladığı alan
  const kx = v => sik(v, pan.x - pan.w / 2 + yw / 2, pan.x + pan.w / 2 - yw / 2), ky = v => sik(v, pan.y - pan.h / 2 + yh / 2, pan.y + pan.h / 2 - yh / 2);
  const icte = a.model !== 'boydan' || q.gomme; // kulp ve vidaları kapağın içinde kalır
  let hx = q.hx, hy = q.hy;
  if (a.model === 'boydan' && !q.gomme) { hx = yon === 'x' ? pan.x : pan.x + (q.yan || 1) * (pan.w / 2 - 9); hy = yon === 'y' ? pan.y : pan.y + pan.h / 2 - 9; }
  if (q.yan && Number.isFinite(a.kenar)) hx = kx(pan.x + q.yan * (pan.w / 2 - a.kenar)); else if (!q.yan && Number.isFinite(a.u)) hx = kx(pan.x - pan.w / 2 + a.u * pan.w); else if (icte) hx = kx(hx);
  if (Number.isFinite(a.v)) hy = ky(pan.y - pan.h / 2 + a.v * pan.h); else if (icte) hy = ky(hy);
  const adet = !q.yan && a.adet === 2 && a.model !== 'boydan' && pan.w > 2 * yw + 80 ? 2 : 1, renk = a.renk && !K.sabitRenk && KULP_RENK[a.renk] ? a.renk : q.gomme && !['pirinc', 'celik'].includes(KULP[a.model].renk) ? 'metal' : KULP[a.model].renk, m = renk === 'ahsap' ? 'govde' : renk;
  gruplar[q.gr].kulp = { model: a.model, gomme: !!q.gomme, renk, boy: Math.round(boy), yon, tur: q.tur, yan: q.yan, hx, hy, adet, yw, yh };
  const o = { sus: true, grup: q.gr, m };
  for (const X of adet === 2 ? [pan.x - pan.w / 4, pan.x + pan.w / 4] : [hx]) {
    if (q.gomme) { s.push(parca(yon === 'y' ? 26 : boy, yon === 'y' ? boy : 26, 3, X, hy, q.zg, o)); continue; } // sürgülüde çıkıntı yapmaz
    ciz(s, a.model, X, hy, q.z, boy, yon, o);
  }
}
function ciz(s, tip, x, y, z, boy, yon, o) {
  const d = yon === 'y', kutu = (w, h, dd, X, Y, Z) => s.push(parca(d ? w : h, d ? h : w, dd, X, Y, Z, o)), uc = (i, k) => [x + (d ? 0 : i * k), y + (d ? i * k : 0)];
  const daire = (r1, r2, kal, X = x, Y = y, Z = z + kal / 2) => s.push({ ad: 'kulp', silindir: [r1, r2], eksen: 'z', b: [2 * r1, 2 * r1, kal], p: [X, Y, Z], damar: 'y', ...o });
  if (tip === 'siyah') { kutu(10, boy, 8, x, y, z + 26); for (const i of [-1, 1]) s.push(parca(8, 8, 24, ...uc(i, boy / 2 - 12), z + 12, o)); }
  else if (tip === 'ince') { kutu(8, boy, 8, x, y, z + 28); for (const i of [-1, 1]) s.push(parca(8, 8, 26, ...uc(i, boy / 2 - 4), z + 13, o)); }
  else if (tip === 'pirinc') daire(boy / 2, boy * 11 / 30, 24);
  else if (tip === 'ahsap') { daire(boy * 0.28, boy * 0.28, 12); daire(boy / 2, boy * 0.42, 16, x, y, z + 20); }
  else if (tip === 'yay') s.push({ ad: 'kulp', boru: [...Array(9).keys()].map(i => { const t = i / 8 * Math.PI, k = -Math.cos(t) * boy / 2, e = Math.sin(t) * 30; return d ? [0, k, e - 14] : [k, 0, e - 14]; }), cap: 5, b: [d ? 10 : boy, d ? boy : 10, 36], p: [x, y, z + 14], damar: 'y', ...o });
  else if (tip === 'halka') { const R = boy / 2 - 4; daire(11, 11, 10, x, y + R); s.push({ ad: 'kulp', boru: [...Array(20).keys()].map(i => [Math.cos(i * Math.PI / 10) * R, Math.sin(i * Math.PI / 10) * R, 0]), kapali: true, cap: 3.5, b: [boy, boy, 8], p: [x, y, z + 11], damar: 'y', ...o }); }
  else if (tip === 'kabuk') { const n = 14; s.push({ ad: 'kulp', sekil: [...Array(n + 1).keys()].map(i => [Math.cos(i / n * Math.PI) * boy / 2, Math.sin(i / n * Math.PI) * boy / 2 - boy / 4]), eksen: 'z', kal: 24, pah: 5, b: [boy, boy / 2, 24], p: [x, y, z + 12], damar: 'y', ...o }); }
  else if (tip === 'deri') { kutu(22, boy, 4, x, y, z + 12); for (const i of [-1, 1]) { s.push(parca(d ? 22 : 14, d ? 14 : 22, 12, ...uc(i, boy / 2 - 7), z + 6, o)); daire(5, 5, 4, ...uc(i, boy / 2 - 8), z + 15); s.at(-1).m = 'pirinc'; } }
  else if (tip === 'oyuk') { const r = 13, n = 8, l = boy / 2 - r, a = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI; a.push([l + Math.cos(t) * r, Math.sin(t) * r]); } for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + i / n * Math.PI; a.push([-l + Math.cos(t) * r, Math.sin(t) * r]); } s.push({ ad: 'kulp', sekil: d ? a.map(([p, q]) => [-q, p]) : a, eksen: 'z', kal: 1, b: [d ? 26 : boy, d ? boy : 26, 1], p: [x, y, z - 0.1], damar: 'y', ...o }); }
  else if (tip === 'boydan') { kutu(18, boy, 3, x, y, z + 1.5); kutu(3, boy, 20, x + (d ? 7.5 : 0), y + (d ? 0 : 7.5), z + 10); }
}
