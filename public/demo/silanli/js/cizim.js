// Parça listesinden ölçekli iki boyutlu görünüş (SVG metni) ve donanım listesi
import { kur, cm, camaDeger, desenTasma, camAyna } from './mobilya.js';
import { MALZEME } from './ayar.js';
import { profil } from './ayak.js';
import { desenSvg, dolular, yuzeySinir } from './desen.js';
import { KULP, KULP_RENK } from './kulp.js';
import { yerler } from './dolap.js';
import { delikKonum, ledToplam } from './ekler.js';
import { govdeSay, sekilYol, sinirlar, sabitlenir } from './serbest-model.js';
import { SABIT_PARCA } from './saglamlik.js';
import { kenarBilgi, koseListe, aciYazi } from './kenar.js';
import { kesitIc, kenarOlcuYazi } from './tabla-kenar.js';
import { koseGorunus } from './kose-cizim.js';

const don = ([x, y, z], [a, b, c]) => { [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; return [x, y, z]; };
const eksenEtrafi = ([x, y, z], [w, e]) => { const k = [Math.sin(w), 0, -Math.cos(w)], c = Math.cos(e), s = Math.sin(e), n = k[0] * x + k[2] * z; return [x * c + (k[1] * z - k[2] * y) * s + k[0] * n * (1 - c), y * c + (k[2] * x - k[0] * z) * s, z * c + (k[0] * y - k[1] * x) * s + k[2] * n * (1 - c)]; };
const IZ = { on: ([x, y, z]) => [x, y, z], ust: ([x, y, z]) => [x, -z, y], sag: ([x, y, z]) => [-z, y, x], sol: ([x, y, z]) => [z, y, -x] };
function zarf(ps) { const s = ps.sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), y = l => { const h = []; for (const q of l) { while (h.length > 1 && c(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...y(s), ...y([...s].reverse())]; }
export function izdusum(s, yz) { // parçanın görünüşteki dış hattı ve önde olma sırası
  let n, tam = false; const f = IZ[yz], [w, h, d] = s.b;
  if (s.ayak) { const l = profil(s.ayak); if (yz === 'ust') { const r = Math.max(...l.map(q => q[1])); n = [...Array(24).keys()].map(i => [Math.cos(i * Math.PI / 12) * r, h / 2, Math.sin(i * Math.PI / 12) * r]); } else { const y = i => q => yz === 'on' ? [i * q[1], (q[0] - 0.5) * h, 0] : [0, (q[0] - 0.5) * h, -i * q[1]]; n = [...l.map(y(1)), ...[...l].reverse().map(y(-1))]; } tam = true; }
  else if (s.sekil) { const k = s.kal / 2, a = s.sekil, u = { z: [a, 'on'], y: [a, 'ust'], x: [a, 'sag'] }[s.eksen]; const p3 = ([x, y], e) => s.eksen === 'z' ? [x, y, e] : s.eksen === 'y' ? [x, e, -y] : [e, y, -x]; tam = u[1] === yz || u[1] === 'sag' && yz === 'sol'; n = tam ? a.map(q => p3(q, yz === 'sol' ? -k : k)) : a.flatMap(q => [p3(q, -k), p3(q, k)]); }
  else if (s.boru) n = s.boru, tam = true;
  else if (s.silindir && (s.eksen === 'z' && yz === 'on' || s.eksen === 'y' && yz === 'ust')) { const r = Math.max(...s.silindir), k = (s.eksen === 'z' ? d : h) / 2; n = [...Array(28).keys()].map(i => { const c = Math.cos(i * Math.PI / 14) * r, q = Math.sin(i * Math.PI / 14) * r; return s.eksen === 'z' ? [c, q, k] : [c, k, q]; }); tam = !s.r && !s.egik; }
  else if (s.silindir && s.eksen === 'y') { const [r1, r2] = s.silindir; n = [[r1, 1], [r2, -1]].flatMap(([r, j]) => [[-r, 0], [r, 0], [0, -r], [0, r]].map(([x, z]) => [x, j * h / 2, z])); }
  else n = [-1, 1].flatMap(i => [-1, 1].flatMap(j => [-1, 1].map(k => [i * w / 2, j * h / 2, k * d / 2])));
  if (s.r) n = n.map(q => don(q, s.r)); if (s.egik) n = n.map(q => eksenEtrafi(q, s.egik));
  const l = n.map(q => f([q[0] + s.p[0], q[1] + s.p[1], q[2] + s.p[2]]));
  return { yol: tam ? l : zarf(l), z: Math.max(...l.map(q => q[2])), acik: !!s.boru && !s.kapali };
}
const y1 = v => Math.round(v * 10) / 10;
// o: { olcu, desen, kulp, cizgi, dolgu, metin, kesim (yalnız desen, atölye için) }. Dönen: { svg, ic, kutu }
export function gorunus(p, yz = 'on', o = {}) {
  o = { olcu: true, desen: true, kulp: true, cizgi: '#1d3f9e', dolgu: '#fff', metin: '#121a33', ...o };
  if (p.kosede) return koseGorunus(p, yz, o);
  const k = o._k || kur(p), b = o._b || yuzeySinir(p, yz), en = b.x1 - b.x0, boy = b.y1 - b.y0, px = Math.max(en, boy) / 100, ara = o.olcu ? px * 9 : px * 2; let h = '';
  const ls = k.parcalar.filter(s => o.kulp || s.ad !== 'kulp').map(s => ({ s, ...izdusum(s, yz) })).sort((a, c) => a.z - c.z);
  for (const { s, yol, acik } of ls) h += `<path d="M${yol.map(q => `${y1(q[0])} ${y1(-q[1])}`).join('L')}${acik ? '' : 'Z'}" style="fill:${acik ? 'none' : s.ad === 'kulp' ? o.cizgi : o.dolgu};stroke:${o.cizgi};stroke-width:${s.sus ? 1 : 2};vector-effect:non-scaling-stroke;stroke-width:${s.sus ? 0.6 : 1.2}"/>`;
  if (yz === 'on') for (const s of k.parcalar) { // cam ve ayna: alışılmış çapraz ince çizgiler ve kısa yazı
    if (!camAyna(s.m) || s.b[1] < 60) continue; const [w, b2] = s.b, [x, y] = s.p, u = Math.min(w, b2) * 0.16, cx = x - w * 0.2, cy = y + b2 * 0.22, fs = Math.min(px * 2, w * 0.17);
    h += `<path d="${[-1, 0, 1].map(i => { const a = u * (i ? 0.6 : 1), X = cx + i * u * 0.45, Y = cy - i * u * 0.45; return `M${y1(X - a / 2)} ${y1(-(Y - a / 2))}L${y1(X + a / 2)} ${y1(-(Y + a / 2))}`; }).join('')}" style="fill:none;stroke:${o.cizgi};stroke-width:0.7;vector-effect:non-scaling-stroke"/><text x="${y1(x)}" y="${y1(-y + b2 * 0.18)}" text-anchor="middle" style="font-size:${y1(fs)}px;fill:${o.cizgi};stroke:none">${{ ayna: 'ayna', camSeffaf: 'cam', camBuzlu: 'buzlu cam' }[s.m]}</text>`;
  }
  if (yz === 'on') for (const s of k.parcalar.filter(s => s.ad === 'Cam raf')) { // kapağın arkasında kalmayan cam rafın adı üstüne yazılır
    const [x, y] = s.p; if (!Object.values(k.gruplar).some(g => g.pan && Math.abs(x - g.pan.x) < g.pan.w / 2 && Math.abs(y - g.pan.y) < g.pan.h / 2)) h += `<text x="${y1(x)}" y="${y1(-y - px * 0.6)}" text-anchor="middle" style="font-size:${y1(Math.min(px * 1.8, s.b[0] * 0.14))}px;fill:${o.cizgi};stroke:none">cam raf</text>`;
  }
  if (o.desen) for (const it of dolular(p)) if (it.yuzey === yz && !(camaDeger(p, it, k) && desenTasma(p, it, k) > 0.97)) h += desenSvg(p, it, o.desenRenk || '#c42a18');
  if (yz === 'on') for (const q of k.led) h += `<path class="led" d="M${y1(q.x - q.boy / 2)} ${y1(-q.y)}h${q.boy}" style="fill:none;stroke:#a86b00;stroke-width:1;stroke-dasharray:6 4;vector-effect:non-scaling-stroke"/>`; // raf altı LED profili
  // Kablo deliği: daire, merkez artısı; ölçülü çizimde panelin sol ve alt (yatayda arka) kenarından uzaklığı
  for (const d of k.delikler) {
    if (!d.uretim || d.yuz !== yz) continue;
    const r = d.cap / 2, X = d.x, Y = -d.y, c = '#a81f12', e = d.panel, kenarY = d.yuz === 'on' ? -e.y0 : -e.y1, cizgi = (v, w = 1.2, kesik) => `<path d="${v}" style="fill:none;stroke:${c};stroke-width:${w};vector-effect:non-scaling-stroke${kesik ? ';stroke-dasharray:5 3' : ''}"/>`;
    h += `<g class="kablo"><circle cx="${y1(X)}" cy="${y1(Y)}" r="${r}" style="fill:none;stroke:${c};stroke-width:1.6;vector-effect:non-scaling-stroke"/>` + cizgi(`M${y1(X - r * 1.35)} ${y1(Y)}h${y1(r * 2.7)}M${y1(X)} ${y1(Y - r * 1.35)}v${y1(r * 2.7)}`);
    if (o.olcu) { const fs = y1(px * 2.1), yazi = (x, y, v, orta) => `<text x="${y1(x)}" y="${y1(y)}" text-anchor="${orta}" style="font-size:${fs}px;font-weight:600;fill:${c};stroke:${o.dolgu};stroke-width:${y1(px * 0.6)};paint-order:stroke">${v}</text>`, k2 = delikKonum(d);
      h += cizgi(`M${y1(e.x0)} ${y1(Y)}H${y1(X - r * 1.35)}M${y1(X)} ${y1(kenarY)}V${y1(Y + (kenarY > Y ? 1 : -1) * r * 1.35)}`, 1, true) + yazi((e.x0 + X) / 2, Y - px * 0.5, cm(Math.round(k2.sol)), 'middle') + yazi(X + px * 0.5, (kenarY + Y) / 2, cm(Math.round(k2.diger)), 'start') + yazi(X - r - px * 0.4, Y + r + px * 1.4, `Ø${d.cap}`, 'end'); }
    h += '</g>';
  }
  const ic = h;
  if (o.olcu) {
    const t = (x, y, v, d) => `<text transform="translate(${y1(x)} ${y1(y)})${d ? ' rotate(-90)' : ''}" text-anchor="middle" style="font-size:${y1(px * 2.6)}px;font-weight:600;fill:${o.metin};stroke:none">${cm(Math.round(v))}</text>`, yat = (a, c, y) => `<path d="M${y1(a)} ${y1(y)}H${y1(c)}M${y1(a)} ${y1(y - px)}v${y1(2 * px)}M${y1(c)} ${y1(y - px)}v${y1(2 * px)}" style="${cs}"/>` + t((a + c) / 2, y - px * 0.7, c - a), dik = (a, c, x) => `<path d="M${y1(x)} ${y1(-a)}V${y1(-c)}M${y1(x - px)} ${y1(-a)}h${y1(2 * px)}M${y1(x - px)} ${y1(-c)}h${y1(2 * px)}" style="${cs}"/>` + t(x - px * 0.7, -(a + c) / 2, c - a, 1), cs = `fill:none;stroke:${o.metin};stroke-width:1;vector-effect:non-scaling-stroke`;
    h += yat(b.x0, b.x1, -b.y0 + px * 8) + dik(b.y0, b.y1, b.x0 - px * 5);
    if (yz === 'sag' || yz === 'sol') { // kavisli yan panelin her noktasında kalan derinlik ve yerden yüksekliği (en dıştaki modülünki)
      const yn = yz === 'sag' ? 1 : -1, uy = q => p.moduller ? yn * (p.moduller[q.i].x + (yn > 0 ? p.moduller[q.i].g : 0)) : 0, q = (k.kavis || []).filter(q => !q.engel.length).sort((a, c) => uy(c) - uy(a))[0]; let son = -1e9;
      if (q) for (const [y0, der] of q[yz]) { const Y = y0 + (q.yer || 0), X0 = -yn * q.z0, X1 = X0 - yn * der, c = `fill:none;stroke:${o.metin};stroke-width:0.8;stroke-dasharray:5 3;vector-effect:non-scaling-stroke`; if (Y - son < px * 5) continue; son = Y; const ty = Math.min(Y - px * 2.3, b.y1 - px * 3);
        h += `<g class="kavis-olcu"><path d="M${y1(X0)} ${y1(-Y)}H${y1(X1)}" style="${c}"/><text x="${y1((X0 + X1) / 2)}" y="${y1(-Math.max(ty, b.y0 + px * 0.6))}" text-anchor="middle" style="font-size:${y1(px * 2)}px;fill:${o.metin};stroke:${o.dolgu};stroke-width:${y1(px * 0.5)};paint-order:stroke">${cm(der)} (yerden ${cm(Math.round(Y))})</text></g>`; }
    }
    if (yz === 'ust' && p.tip === 'smasa') { // kavisli kenarın numarası, kirişi ve derinliği, kenarın iç yanında
      const q = sinirlar(sekilYol(p.kose)), cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2;
      p.kose.forEach((a, i) => { if (!a.kav) return; const e = kenarBilgi(p.kose, i), [X, Y] = e.nokta(0.5), yan = Math.abs(e.nx) > 0.7, yz2 = `${i + 1}. kenar ${cm(Math.round(e.c))}, kavis ${cm(Math.round(Math.abs(e.h)))} ${e.h > 0 ? 'dışa' : 'içe'}`, yari = Math.min(1, yz2.length * px * 1.1 / e.c), u = px * (yan ? 2.6 : 3.4) + Math.max(0, e.h) * yari * yari, f = Math.max(-1, Math.min(1, e.ny)); h += `<text transform="translate(${y1(X - cx - e.nx * u)} ${y1(Y - cy - f * u + px * 0.7)})${yan ? ' rotate(-90)' : ''}" text-anchor="middle" style="font-size:${y1(px * 2)}px;font-weight:600;fill:${o.metin};stroke:none">${yz2}</text>`; });
      // 90° olmayan köşenin iç açısı, açıortayın üstünde. Tam yuvarlak köşede ortada köşe görünmez, açısı iş emrindeki tabloda yazar
      koseListe(p.kose).forEach((q, i, l) => { if (!q.dikDegil || q.tam) return; const a = l[(i + l.length - 1) % l.length], c = l[(i + 1) % l.length], yon = t => Math.atan2(t.y - q.y, t.x - q.x), t0 = yon(c), t1 = yon(a), ic = q.aci * Math.PI / 180, don = Math.abs(Math.cos(t0 + ic) - Math.cos(t1)) + Math.abs(Math.sin(t0 + ic) - Math.sin(t1)) < 1e-3 ? 1 : -1, f = t0 + don * ic / 2, yz3 = aciYazi(q.aci), en2 = yz3.length * px * 0.62, u = Math.min(px * 9, Math.max(px * 3.2, (px * 1.3 + en2 * 0.6) / Math.max(0.2, Math.sin(Math.min(ic, Math.PI) / 2))) + q.r * 0.25);
        h += `<text class="kose-aci" x="${y1(q.x - cx + Math.cos(f) * u)}" y="${y1(q.y - cy + Math.sin(f) * u + px * 0.7)}" text-anchor="middle" style="font-size:${y1(px * 2)}px;font-weight:600;fill:${o.metin};stroke:none">${yz3}</text>`; });
    }
    if (yz === 'on' && k.hucreler.length) { // bölme genişlikleri ve yükseklikleri
      const tek = (l, f) => [...new Map(l.map(q => [f(q), q])).values()], alt = tek(k.hucreler, q => `${Math.round(q.x - q.w / 2)}`).filter((q, _, l) => !l.some(z => z !== q && Math.abs(z.x - q.x) < (z.w + q.w) / 2 - 2 && z.y < q.y)); if (alt.length > 1) for (const q of alt) h += yat(q.x - q.w / 2, q.x + q.w / 2, -b.y0 + px * 4);
      if (p.kolon && k.hucreler.length) h += bolumOlculeri(p, k, px, o);
      else { const sag = Math.max(...k.hucreler.map(q => q.x)); for (const q of k.hucreler.filter(q => Math.abs(q.x - sag) < 2)) h += dik(q.y - q.h / 2, q.y + q.h / 2, b.x1 + px * 4.5); }
    }
  }
  let kutu = [b.x0 - ara, -b.y1 - px * 3, en + 2 * ara, boy + px * 3 + (o.olcu ? px * 10 : px * 3)];
  const kn = o.olcu && yz === 'on' && k.parcalar.find(s => s.kenar)?.kenar;
  if (kn) { // tabla kenarının büyütülmüş, ölçülü kesiti görünüşün altına konur
    const q = kesitIc(kn, k.parcalar.find(s => s.kenar).kal, { olculu: true, renk: o.metin }), [qx, qy, qw, qh] = q.kutu, olc = Math.min(px * 24 / qh, en * 0.8 / qw), ust = kutu[1] + kutu[3] + px * 5;
    h += `<g class="kenar-kesit"><text x="${y1(b.x0)}" y="${y1(ust - px)}" style="font-size:${y1(px * 2.6)}px;font-weight:600;fill:${o.metin};stroke:none">Kenar kesiti (${kenarOlcuYazi(kn)}), mm</text><g transform="translate(${y1(b.x0 - qx * olc)} ${y1(ust - qy * olc)}) scale(${Math.round(olc * 1000) / 1000})">${q.ic}</g></g>`;
    kutu[3] += px * 5 + qh * olc + px;
  }
  kutu = kutu.map(y1);
  return { ic, tam: h, kutu, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kutu.join(' ')}" role="img" aria-label="${{ on: 'Önden', ust: 'Üstten', sag: 'Sağdan', sol: 'Soldan' }[yz]} görünüş">${h}</svg>` };
}

// Bağımsız sütunlarda her bölümün yüksekliği kendi sol üst köşesine, farklı boy ve derinlik sütunun üstüne yazılır
function bolumOlculeri(p, k, px, o) {
  const yazi = (x, y, v, fs, orta) => `<text x="${y1(x)}" y="${y1(y)}"${orta ? ' text-anchor="middle"' : ''} style="font-size:${y1(fs)}px;font-weight:600;fill:${o.metin};stroke:none">${v}</text>`; let h = '';
  for (const q of k.hucreler) { // zemin, raf ve askı çizgilerinin üstünde okunsun diye
    const v = cm(Math.round(q.h)), fs = Math.min(px * 2.2, q.h * 0.4, q.w * 0.3), x = q.x - q.w / 2 + fs * 0.2, ust = -(q.y + q.h / 2) + fs * 0.15;
    h += `<rect x="${y1(x)}" y="${y1(ust)}" width="${y1(fs * (v.length * 0.6 + 0.2))}" height="${y1(fs * 1.05)}" style="fill:${o.dolgu};stroke:none"/>` + yazi(x + fs * 0.1, ust + fs * 0.85, v, fs);
  }
  for (const s of yerler(p)) {
    const v = [s.h < p.y && `boy ${cm(s.h)}`, s.d < p.d && `der. ${cm(s.d)}`].filter(Boolean).join(', ');
    if (v) h += yazi(s.x, -s.h - px * 0.6, v, Math.min(px * 2.2, s.w / (v.length * 0.58)), true);
  }
  return h;
}

export function donanim(p) { // hazır alınacak parçalar: [{ ad, olcu, adet }]
  const k = kur(p), L = new Map(), ekle = (ad, olcu, n = 1) => { const a = ad + '|' + olcu; L.has(a) ? L.get(a).adet += n : L.set(a, { ad, olcu, adet: n }); };
  const yavas = p.mentese === 'yavas' ? ', yavaş kapanan' : '';
  for (const g of Object.values(k.gruplar)) {
    const h = g.pan?.h || 0, w = g.pan?.w || 0, mh = g.mh || h, mn = mh > 1800 ? 4 : mh > 900 ? 3 : 2;
    if (g.tip === 'kapak') ekle((g.acilim === 'katlanir' ? 'Menteşe (gövde)' : 'Tas menteşe') + yavas, '35 mm', mn); else if (g.tip === 'kat') { ekle('Kanat arası menteşe', 'yeri elle işaretlenir', mn); ekle('Katlanır kapak kılavuzu', '', 1); }
    else if (g.tip === 'cekmece') g.ray ? ekle({ yavas: 'Çekmece rayı, yavaş kapanan, çift', tam: 'Çekmece rayı, tam açılan, çift' }[p.ray] || 'Çekmece rayı, çift', `${g.ray} mm`) : ekle('Çekmece ahşap kızağı, çift', `${Math.round(g.derin)} mm`);
    else if (g.tip === 'surgu') ekle('Sürgü tekerlek takımı', `${Math.round(w)} mm kapak`); else if (g.tip === 'devrik') { ekle('Tas menteşe' + yavas, '35 mm', w > 900 ? 3 : 2); ekle(g.acilim === 'yukari' ? 'Gazlı amortisör' : 'Frenli düşer kapak kolu', '', 2); }
    else if (g.tip === 'kepenk') ekle('Kepenk ray takımı', `${Math.round(w)} × ${Math.round(h)} mm`);
    const q = g.kulp; if (q && q.model !== 'gizli' && !g.kulpsuz && q.model !== 'oyuk') ekle(`Kulp, ${KULP[q.model].ad.toLocaleLowerCase('tr')}${KULP_RENK[q.renk] ? ', ' + KULP_RENK[q.renk].toLocaleLowerCase('tr') : ''}`, `${q.boy} mm`, q.adet || 1);
  }
  for (const s of k.parcalar) if (s.m === 'metal' && !s.parcasi && s.ad !== 'kulp' && s.ad !== 'yiv') ekle(s.ad.startsWith('Ray') ? `Sürgü rayı (${s.ad.slice(5)})` : s.ad === 'Ayak' ? 'Metal ayak' : s.ad, `${Math.round(Math.max(...s.b))} mm`);
  const camRaf = k.parcalar.filter(s => s.ad === 'Cam raf').length; if (camRaf) ekle('Cam raf pimi', '', camRaf * 4); // raf başına dört pim
  for (const d of k.delikler) if (d.uretim) ekle('Kablo geçiş kapağı', `Ø${d.cap}`);
  if (k.led.length) { const t = ledToplam(k); ekle('LED profil ve şerit', `${t.metre.toLocaleString('tr-TR')} m toplam`); ekle('LED trafosu', '', t.trafo); }
  if (k.kollar) { ekle('Kol birleştirme bağlantısı, takım', '', k.kollar.length - 1); const n = Object.values(k.gruplar).filter(g => g.sinirli).length; if (n) ekle('Kapak açı sınırlayıcı', '90°', n); } // varsayım: iki gövdenin arasında bir bağlantı takımı
  const govde = p.moduller ? govdeSay(p) : 0; if (govde > 1) ekle('Modül birleştirme vidası, takım', '', govde - 1);
  if (sabitlenir(p, k)) ekle(SABIT_PARCA.ad, SABIT_PARCA.olcu); // fiyata eklenmez
  return [...L.values()];
}
