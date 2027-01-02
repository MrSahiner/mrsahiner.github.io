// Masa tablasının kenarları: yaya çevrilen kenar, yazılan kenar boyu ve biçim denetimi. Ölçüler mm.
// Köşe: { x, y, r, kav? } (y öne doğru artar). kav: bu köşeden sonrakine giden kenarın yay derinliği; artı dışa, eksi içe, yoksa kenar düz.
export const KENAR = { enaz: 40, kavisli: 100, boyun: 60, yarik: 15, aci: [15, 345] }; // aci: köşe açısının sınırları, derece
const yaz = v => (Math.round(v) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 }), on = v => Math.round(v * 10) / 10 + 0, uzak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ileri = (n, i) => n[(i + 1) % n.length], geri = (n, i) => n[(i + n.length - 1) % n.length];
export const kavisli = n => n.some(k => k.kav);
export const kavKoy = (k, h) => { if (Math.abs(h) < 1) delete k.kav; else k.kav = on(h); return k; };
const donus = n => { let a = 0; n.forEach((k, i) => { const b = ileri(n, i); a += k.x * b.y - k.y * b.x; }); return Math.sign(a) || 1; }; // köşelerin dolaşma yönü

// Kenarın ölçüleri ve üstündeki noktalar. nx, ny: dışa bakan yön
export function kenarBilgi(n, i, yon = donus(n)) {
  const a = n[i], b = ileri(n, i), c = uzak(a, b) || 1, ux = (b.x - a.x) / c, uy = (b.y - a.y) / c, nx = uy * yon, ny = -ux * yon, h = a.kav || 0, ox = (a.x + b.x) / 2, oy = (a.y + b.y) / 2;
  if (!h) return { c, h, ux, uy, nx, ny, ox, oy, boy: c, R: 0, nokta: t => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t], teget: () => [ux, uy] };
  const s = Math.sign(h), R = (c * c / 4 + h * h) / 2 / Math.abs(h), f = 2 * Math.atan(2 * Math.abs(h) / c), mx = ox + nx * (h - s * R), my = oy + ny * (h - s * R);
  return { c, h, ux, uy, nx, ny, ox, oy, boy: 2 * f * R, R, f, nokta: t => { const q = f * (2 * t - 1), C = Math.cos(q) * R * s, S = Math.sin(q) * R; return [mx + nx * C + ux * S, my + ny * C + uy * S]; }, teget: t => { const q = f * (2 * t - 1), C = Math.cos(q), S = Math.sin(q) * s; return [ux * C - nx * S, uy * C - ny * S]; } };
}
const SAPMA = 0.02; // yay, kesim yolunda en çok bu kadar sapan doğrularla çizilir
const adimSay = k => Math.max(4, Math.ceil(k.f / Math.acos(1 - Math.min(0.5, SAPMA / k.R))));
// Yalnız bir kenarın çizgisi (çizimde seçmek için)
export function kenarYol(n, i) { const k = kenarBilgi(n, i); if (!k.h) return [k.nokta(0), k.nokta(1)]; const m = adimSay(k); return [...Array(m + 1).keys()].map(q => k.nokta(q / m)); }

// Tablanın dış hattı: bütün çıktılar bunu kullanır
export function sekilYol(n) {
  const s = [], ekle = (x, y) => { const o = s.at(-1); if (!o || Math.hypot(o[0] - x, o[1] - y) > 0.6) s.push([x, y]); }, K = kavisli(n) && (yon => n.map((_, i) => kenarBilgi(n, i, yon)))(donus(n));
  const pay = (r, u) => r < 3 ? 0 : Math.min(r / u, 0.5);
  n.forEach((P, i) => {
    const A = geri(n, i), B = ileri(n, i), g = K && K[(i + n.length - 1) % n.length], c = K && K[i];
    if (P.r < 3) ekle(P.x, P.y);
    else if (!K || !g.h && !c.h) {
      const uc = Q => { const u = Math.hypot(Q.x - P.x, Q.y - P.y) || 1, t = Math.min(P.r / u, 0.5); return [P.x + (Q.x - P.x) * t, P.y + (Q.y - P.y) * t]; };
      const S = uc(A), E = uc(B);
      for (let q = 0; q <= 14; q++) { const t = q / 14, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; ekle(a * S[0] + b * P.x + c * E[0], a * S[1] + b * P.y + c * E[1]); }
    } else { // yaya değen köşe: iki yanın teğetine oturan yumuşak geçiş
      const t0 = 1 - pay(P.r, g.boy), t1 = pay(P.r, c.boy), S = g.nokta(t0), E = c.nokta(t1), u = g.teget(t0), v = c.teget(t1), a = Math.hypot(S[0] - P.x, S[1] - P.y) * 2 / 3, b = Math.hypot(E[0] - P.x, E[1] - P.y) * 2 / 3;
      for (let q = 0; q <= 18; q++) { const t = q / 18, w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3], X = [S[0], S[0] + u[0] * a, E[0] - v[0] * b, E[0]], Y = [S[1], S[1] + u[1] * a, E[1] - v[1] * b, E[1]]; ekle(w.reduce((m, k, j) => m + k * X[j], 0), w.reduce((m, k, j) => m + k * Y[j], 0)); }
    }
    if (c?.h) { const a = pay(P.r, c.boy), b = 1 - pay(B.r, c.boy), m = adimSay(c); for (let q = 1; q < m; q++) ekle(...c.nokta(a + (b - a) * q / m)); }
  });
  if (s.length > 1 && Math.hypot(s[0][0] - s.at(-1)[0], s[0][1] - s.at(-1)[1]) < 0.6) s.pop();
  return s;
}

// Kavisli kenarların atölye bilgisi: [{ no, c: köşeden köşeye, h: derinlik (artı dışa), R: yarıçap, boy: yay boyu }]
export const kavisListe = n => n.flatMap((k, i) => { if (!k.kav) return []; const q = kenarBilgi(n, i); return [{ no: i + 1, c: q.c, h: q.h, R: q.R, boy: q.boy }]; });

// --- Denetim ---
const yonu = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
const capraz = (a, b, c, d) => yonu(a, b, c) !== yonu(a, b, d) && yonu(c, d, a) !== yonu(c, d, b);
function koseNeden(n) {
  const m = n.length;
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    if (Math.hypot(n[i].x - n[j].x, n[i].y - n[j].y) < KENAR.enaz) return `${i + 1}. ve ${j + 1}. köşe birbirine çok yaklaşıyor. Aralarında en az ${yaz(KENAR.enaz)} cm olmalı.`;
    if (j === i + 1 || (i === 0 && j === m - 1)) continue;
    if (capraz(n[i], n[(i + 1) % m], n[j], n[(j + 1) % m])) return `${i + 1}. ve ${j + 1}. kenar birbirini kesiyor.`;
  }
  return '';
}
export const kesisiyor = n => !!koseNeden(n); // Kenarlar birbirini kesiyor mu?
const icinde = (yol, x, y) => { let ic = false; for (let i = 0, j = yol.length - 1; i < yol.length; j = i++) { const [a, b] = yol[i], [c, d] = yol[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) ic = !ic; } return ic; };
function yolKesisir(l) {
  const m = l.length, p = l.map(([x, y]) => ({ x, y }));
  for (let i = 0; i < m; i++) { const a = p[i], b = p[(i + 1) % m], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    for (let j = i + 2; j < m; j++) { if (!i && j === m - 1) continue; const c = p[j], d = p[(j + 1) % m]; if (c.x < x0 && d.x < x0 || c.x > x1 && d.x > x1 || c.y < y0 && d.y < y0 || c.y > y1 && d.y > y1) continue; if (capraz(a, b, c, d)) return true; } }
  return false;
}
// Tablanın kırılacak kadar incelen yeri ('boyun') ya da kesicinin giremeyeceği yarık ('yarik')
function darYer(l) {
  const q = [], A = 15; let L = 0;
  l.forEach((a, i) => { const b = l[(i + 1) % l.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(u / A)); for (let k = 0; k < m; k++) q.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, L + u * k / m]); L += u; });
  for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
    const [a, b, s] = q[i], [c, d, t] = q[j], dx = c - a, dy = d - b, w = Math.max(Math.abs(dx), Math.abs(dy)) - KENAR.boyun; if (w > 0) { j += Math.max(0, Math.floor(w / (A + 0.01)) - 1); continue; } // noktalar en çok A aralıklı: uzaktakinin yakınındakiler de uzaktır
    const u = Math.hypot(dx, dy), cev = Math.min(t - s, L - t + s); if (u >= KENAR.boyun || cev < 6 * u || cev < 2 * A) continue; // sivri ama geniş açılı köşeler sayılmaz
    if (icinde(l, (a + c) / 2, (b + d) / 2)) return 'boyun'; if (u < KENAR.yarik) return 'yarik';
  }
  return '';
}
// Biçim kesilebilir mi? Kesilemezse nedeni
export function bicimNeden(n) {
  const k = koseNeden(n); if (k) return k;
  for (let i = 0; i < n.length; i++) { const h = Math.abs(n[i].kav || 0), c = uzak(n[i], ileri(n, i)); if (!h) continue;
    if (c < KENAR.kavisli) return `${i + 1}. kenar ${yaz(KENAR.kavisli)} cm’den kısa kalıyor, kavisli kesilemez. Önce kenarı düzleştirin.`;
    if (h > c / 2 + 0.5) return `${i + 1}. kenarın kavisi bu uzunlukta en çok ${yaz(Math.floor(c / 2))} cm olabilir (yarım daire). Önce kavisi azaltın.`; }
  const l = sekilYol(n); if (yolKesisir(l)) return 'Kavisli kenar başka bir kenarı kesiyor.';
  const d = darYer(l); return d === 'boyun' ? `Tablanın bir yeri ${yaz(KENAR.boyun)} cm’den ince kalıyor, kesilirken kırılır.` : d ? `İki kenarın arasındaki boşluk ${yaz(KENAR.yarik)} cm’den dar, kesici giremez.` : '';
}

// --- Düzenleme. Hepsi yeni köşe listesi üretir ---
// Simetride karşı köşe: aynadaki yerine en yakın köşe (eski kayıtlarda eşler 10 mm kaçık olabilir); yoksa -1
export const esKose = (n, i, pay = 15) => { let e = -1, u = pay; n.forEach((k, j) => { const d = Math.hypot(k.x + n[i].x, k.y - n[i].y); if (j !== i && d <= u) { e = j; u = d; } }); return e; };
// Simetride karşı kenar (orta çizgiyi geçen kenarın karşılığı kendisidir); yoksa -1
export function esKenar(n, i) {
  const a = n[i], b = ileri(n, i), es = (p, q) => Math.hypot(p.x + q.x, p.y - q.y) <= 15; return n.findIndex((k, j) => es(k, b) && es(ileri(n, j), a));
}
export const kavisEnCok = (n, i) => Math.floor(uzak(n[i], ileri(n, i)) / 2);
// Köşenin yuvarlanabileceği en büyük uzaklık: uzun komşu kenarın yarısı
export const koseEnCok = (n, i) => Math.floor(Math.max(kenarBilgi(n, (i + n.length - 1) % n.length).boy, kenarBilgi(n, i).boy) / 2);
export function kavisYaz(n, i, h, simetri) { const y = structuredClone(n), j = simetri ? esKenar(n, i) : -1; kavKoy(y[i], h); if (j >= 0) kavKoy(y[j], h); return y; }
// Kenara (t: 0..1) köşe ekler; yay ikiye bölünür, biçim aynı kalır. Dönen: { kose, i: yeni köşenin sırası }
export function kenarBol(n, i, t, simetri) {
  const y = structuredClone(n), a = y[i], b = ileri(y, i), orta = simetri && Math.abs(a.x + b.x) <= 12, j = simetri && !orta ? esKenar(n, i) : -1, k = kenarBilgi(n, i); if (orta) t = 0.5;
  const [X, Y] = k.nokta(t), r = Math.max(a.r, b.r), bol = u => k.h ? Math.sign(k.h) * k.R * (1 - Math.cos(k.f * u)) : 0, yeni = kavKoy({ x: orta ? 0 : X, y: Y, r }, bol(1 - t)), l = [[i, yeni]];
  kavKoy(a, bol(t)); if (j >= 0 && j !== i) { l.push([j, kavKoy({ x: -yeni.x, y: Y, r }, bol(t))]); kavKoy(y[j], bol(1 - t)); }
  l.sort((q, w) => w[0] - q[0]).forEach(([q, v]) => y.splice(q + 1, 0, v)); return { kose: y, i: y.indexOf(yeni) };
}
// Köşeleri siler. İki yanı aynı yöne kavisliyse kalan kenar silinen köşeden geçen yay olur, yoksa düzleşir
export function koseSil(n, ids) {
  const y = structuredClone(n), yon = donus(n);
  for (const i of [...ids].sort((a, b) => b - a)) {
    const a = geri(y, i), p = y[i], b = ileri(y, i), x = a.kav || 0, z = p.kav || 0; let h = 0;
    if (x * z > 0) { const c = uzak(a, b), yan = ((b.y - a.y) * (p.x - a.x) - (b.x - a.x) * (p.y - a.y)) * yon, g = Math.acos(Math.max(-1, Math.min(1, ((a.x - p.x) * (b.x - p.x) + (a.y - p.y) * (b.y - p.y)) / uzak(a, p) / uzak(b, p)))); h = Math.sign(yan) * c / 2 * Math.tan((Math.PI - g) / 2); if (Math.abs(h) > c / 2) h = Math.sign(yan) * Math.floor(c / 2); }
    kavKoy(a, h); y.splice(i, 1);
  }
  return y;
}
// Kenar boyu değişince hangi uç oynar? uc: 'a' (ilk köşe), 'b' (ikinci), 'iki'; boşsa sağdaki ya da öndeki uç
export function kenarUc(n, i, uc, simetri) {
  if (simetri && esKenar(n, i) === i) return 'iki'; if (uc) return uc;
  const a = n[i], b = ileri(n, i), dx = b.x - a.x, dy = b.y - a.y; return (Math.abs(dx) >= Math.abs(dy) ? dx : dy) >= 0 ? 'b' : 'a';
}
// Kenar 1 mm uzayınca her köşenin kayması: Map(sıra → [dx, dy]). dik: dik köşeler dik kalsın diye komşu kenar birlikte kayar
export function oynayan(n, i, uc, simetri, dik = true) {
  const m = n.length, k = kenarBilgi(n, i), M = new Map(), b = (i + 1) % m; uc = kenarUc(n, i, uc, simetri);
  const yuru = (bas, adim, f, son) => { let c = bas; M.set(c, [k.ux * f, k.uy * f]); while (dik) { const q = (c + adim + m) % m; if (q === son || M.has(q)) break; const u = uzak(n[c], n[q]) || 1; if (Math.abs((n[q].x - n[c].x) * k.ux + (n[q].y - n[c].y) * k.uy) / u > 0.02) break; M.set(q, M.get(bas)); c = q; } };
  if (uc !== 'a') yuru(b, 1, uc === 'iki' ? 0.5 : 1, i); if (uc !== 'b') yuru(i, -1, uc === 'iki' ? -0.5 : -1, b);
  if (simetri) for (const [q, [x, y]] of [...M]) { if (Math.abs(n[q].x) <= 5) { M.set(q, [0, y]); continue; } const e = esKose(n, q); if (e >= 0) M.set(e, [-x, y]); }
  for (const [q, v] of [...M]) if (Math.hypot(...v) < 1e-9) M.delete(q); return M;
}
// Kenarı istenen boya getirir. Dönen: { kose, oynar: [sıralar] } ya da neden metni
export function kenarBoyu(n, i, v, uc, simetri, dik) {
  const M = oynayan(n, i, uc, simetri, dik), d = v - uzak(n[i], ileri(n, i)), y = structuredClone(n); for (const [q, [dx, dy]] of M) { y[q].x = on(y[q].x + dx * d); y[q].y = on(y[q].y + dy * d); }
  if (Math.abs(uzak(y[i], ileri(y, i)) - v) > 1) return 'Simetri açıkken bu kenar seçtiğiniz uçtan uzamaz. Öbür ucu seçin ya da simetriyi kapatın.';
  return { kose: y, oynar: [...M.keys()].sort((a, b) => a - b) };
}

// --- Köşe açısı. Kollar komşu köşelere giden düz kirişlerdir: kenarın kavisi ve köşenin yuvarlaması açıyı değiştirmez ---
// Köşenin iç açısı, derece (0..360)
export function koseAci(n, i, yon = donus(n)) { const p = n[i], a = geri(n, i), b = ileri(n, i), t = (Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x)) * yon * 180 / Math.PI; return (t + 720) % 360; }
// Açı değişince hangi kenar döner? uc: 'a' (önceki kenar), 'b' (sonraki), boşsa sonraki; simetride orta köşede 'iki'. Dönen kenarın öbür köşesi oynar.
// Dönen: { uc ('' ise hiçbiri dönemez), kenar: [dönenler], oynar: Map(sıra → açı büyürken gidilen yön), kapali: { a, b: dönememe nedeni } }
export function donen(n, i, uc, simetri) {
  const m = n.length, a = (i + m - 1) % m, b = (i + 1) % m, orta = simetri && Math.abs(n[i].x) <= 5, e = simetri && !orta ? esKose(n, i) : -1, yon = donus(n), oynar = new Map();
  const neden = q => !simetri || orta ? '' : q === e ? 'iki ucu birbirinin simetri eşi' : Math.abs(n[q].x) <= 5 ? 'öbür ucu simetri ekseninde' : '', kapali = { a: neden(a), b: neden(b) };
  if (orta) { const k = esKose(n, a) === b ? '' : 'iki yanındaki köşeler simetrik değil'; kapali.a = kapali.b = k; uc = k ? '' : 'iki'; } else { uc = uc === 'a' ? 'a' : 'b'; if (kapali[uc]) uc = uc === 'a' ? 'b' : 'a'; if (kapali[uc]) uc = ''; }
  const don = (q, s) => { const c = uzak(n[i], n[q]) || 1, v = [(n[i].y - n[q].y) / c * s, (n[q].x - n[i].x) / c * s], j = simetri && !orta ? esKose(n, q) : -1; oynar.set(q, v); if (j >= 0) oynar.set(j, [-v[0], v[1]]); };
  if (uc && uc !== 'b') don(a, yon); if (uc && uc !== 'a') don(b, -yon);
  return { uc, kenar: uc === 'iki' ? [a, i] : uc ? [uc === 'a' ? a : i] : [], oynar, kapali };
}
// Köşeyi istenen açıya getirir; dönen kenarın boyu ve öbür köşeler değişmez. Dönen: { kose, oynar } ya da neden metni
export function koseAciYaz(n, i, aci, uc, simetri) {
  const [az, cok] = KENAR.aci, D = donen(n, i, uc, simetri), m = n.length, y = structuredClone(n), yon = donus(n), p = y[i], yuz = v => Math.round(v * 100) / 100 + 0; // açı 0,1° tutsun diye 0,01 mm saklanır
  if (!(aci >= az && aci <= cok)) return `Köşe açısı en az ${az}°, en çok ${cok}° olabilir.`;
  if (!D.uc) return `Simetri açıkken bu açı değişmez: ${D.kapali.a === D.kapali.b ? D.kapali.a : `bir kenarın ${D.kapali.a}, öbürünün ${D.kapali.b}`}. Simetriyi kapatın.`;
  const e = simetri && Math.abs(p.x) > 5 ? esKose(n, i) : -1, ayna = (j, q) => { y[j].x = -y[q].x + 0; y[j].y = y[q].y; }, rad = Math.PI / 180;
  if (e >= 0) ayna(e, i); else if (D.uc === 'iki') p.x = 0; // kaçık eski eşler önce tam eşlenir
  const f = (aci - koseAci(y, i, yon)) * yon * rad, yone = (q, t) => { const c = uzak(n[i], n[q]); y[q].x = yuz(p.x + c * Math.cos(t)); y[q].y = yuz(p.y + c * Math.sin(t)); }, yonu0 = q => Math.atan2(y[q].y - p.y, y[q].x - p.x), don = (q, t) => yone(q, yonu0(q) + t);
  const a = (i + m - 1) % m, b = (i + 1) % m; if (D.uc === 'iki') { const orta = Math.sign(Math.sin(yonu0(b) + koseAci(y, i, yon) * yon * rad / 2)) || 1; yone(b, (orta * 90 - yon * aci / 2) * rad); ayna(a, b); } else { const q = D.uc === 'a' ? a : b, sabit = D.uc === 'a' ? b : a, j = simetri ? esKose(n, q) : -1, z = simetri && e >= 0 ? esKose(n, sabit) : -1; don(q, D.uc === 'a' ? f : -f); if (j >= 0) ayna(j, q); if (z >= 0 && z !== i) ayna(z, sabit); }
  const ters = donus(y) !== yon || Math.abs(koseAci(y, i) - aci) > 0.1; if (ters && !kesisiyor(y)) return 'Bu açıda tabla ters dönüyor ya da yanındaki köşeye dayanıyor. Öbür kenarı döndürün ya da açıyı azaltın.';
  if (!ters) for (let q = 0; q < m; q++) { const v = koseAci(y, q); if ((v < az || v > cok) && Math.abs(v - koseAci(n, q)) > 0.1) return `${q + 1}. köşe çok sivri kalıyor, açısı en az ${az}° olmalı. Öbür kenarı döndürün ya da açıyı değiştirin.`; }
  return { kose: y, oynar: [...D.oynar.keys()].sort((q, w) => q - w) };
}

export const aciYazi = v => (Math.round(v * 10) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + '°';
// Atölye bilgisi: her köşenin yeri, iç açısı ve yuvarlaklığı. tam: iki yanında düz pay kalmayan köşe; dikDegil: açısı 90° yazılmayan köşe
export const koseListe = n => n.map((k, i) => { const aci = koseAci(n, i), c = koseEnCok(n, i), r = Math.min(k.r, c); return { no: i + 1, x: k.x, y: k.y, aci, r: r < 3 ? 0 : r, tam: r >= c, dikDegil: Math.round(aci * 10) !== 900 }; });
