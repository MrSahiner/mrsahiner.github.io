// Sürükleme aralığı: tutamağın gidebileceği en uç yerler ve uç yazılarının yeri. Yalnız bilgidir, sürüklemeyi sınırlamaz.
// Kurallar burada yazılmaz; düzenleyicinin kendi deneme işlevi adım adım çağrılır.
import { rafKaydir, dikmeKaydir } from './dolap.js';

// Bulunduğu yerden kesintisiz gidilen uç. dene(k): k. adımı dener, ulaşılan yeri { v } döndürür, kabul edilmezse null. en: adım sayısı.
// kaba > 1: önce kaba adımla gidilir, geçilen ara adımlara ucuz(k) bakar, ilk engelden önceki aralık tek tek denenir
export function uc(dene, en, kaba = 1, ucuz) {
  let son = null, k = 0, duran = 0;
  while (k < en) {
    let n = Math.min(en, k + kaba); if (ucuz) for (let j = k + 1; j < n; j++) if (!ucuz(j)) { n = j; break; }
    const q = dene(n); if (q) { duran = son && son.v === q.v ? duran + n - k : 0; son = q; k = n; if (duran > 20) break; continue; } // yapışma yüzünden birkaç adım yerinde durabilir
    if (n === k + 1) break; en = n - 1; kaba = 1; ucuz = null;
  }
  return son;
}

// Hazır dolapta raf (alttaki bölümün iç yüksekliği) ve dikme (soldaki sütunun iç genişliği), mm
export function hazirAralik(p, t, c, i) {
  const raf = t === 'raf', al = k => raf ? k[0].bol[i].h : k[c].w, oz = raf ? [p.kolon[c]] : p.kolon;
  const dene = v => { const k = structuredClone(oz); raf ? rafKaydir(k[0], i, v) : dikmeKaydir({ kolon: k }, c, v); return al(k); };
  return { v: al(oz), az: dene(-1e6), cok: dene(1e6) };
}

// Uç yazısının orta noktası (piksel). u: uç, [dx, dy]: dışa bakan yön, w: yazı eni, dolu: [x0, x1, y0, y1, ceza]. Cezası 100 olanın (ölçü etiketi) üstüne yazılmaz; yer yoksa null
export function yaziYeri(u, [dx, dy], w, dolu, W, H) {
  const A = w / 2, B = 10, ileri = Math.abs(dx) * A + Math.abs(dy) * B + 8, yan = Math.abs(dy) * A + Math.abs(dx) * B + 17; let iyi = null, enAz = 100;
  [[1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [0, 1.5], [0, -1.5], [0, 2.2], [0, -2.2], [-1, 1], [-1, -1], [-1, 0], [-2, 0], [-3, 0], [-4, 0]].forEach(([a, b], s) => {
    const x = Math.min(W - A - 4, Math.max(A + 4, u.x + dx * a * ileri - dy * b * yan)), y = Math.min(H - B - 4, Math.max(B + 4, u.y + dy * a * ileri + dx * b * yan));
    let c = s * 0.1; for (const q of dolu) if (x + A > q[0] && x - A < q[1] && y + B > q[2] && y - B < q[3]) c += q[4]; if (c < enAz) { enAz = c; iyi = [x, y]; }
  });
  if (iyi) dolu.push([iyi[0] - A, iyi[0] + A, iyi[1] - B, iyi[1] + B, 100]); return iyi;
}
