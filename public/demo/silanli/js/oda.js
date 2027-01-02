// Tasarım aracının odası: duvar, süpürgelik, parke, pencere ışığı ve isteğe bağlı insan ölçeği.
// Duvarların yalnız iç yüzü çizilir; mobilyanın arkasına geçilince duvar görüşü kapatmaz.
import * as THREE from 'three';
import { ahsapDoku } from './sahne.js';
import { duvarli, duvarHesap } from './duvar.js';
import { konum } from './kose.js';
import { ZEMINLER, VARSAYILAN, parlaklikOrani, odaOku } from './oda-bilgi.js';

const EN = 14, BOY = 3, DERIN = 18;
const doku = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function parke() { // 2,4 × 1,2 m; altı sıra tahta
  const kaynak = ahsapDoku('mese').image;
  const t = doku(1024, 512, (g, w, h) => {
    const sira = 6, b = h / sira;
    for (let i = 0; i < sira; i++) for (let j = -1; j < 2; j++) {
      const en = w / 1.5, x = j * en + (i * 0.37 % 1) * en, n = (i * 5 + (j + 1) * 3) % 7;
      g.save(); g.beginPath(); g.rect(x, i * b, en, b); g.clip(); g.translate(x, i * b); g.rotate(-Math.PI / 2); g.drawImage(kaynak, n * 110, 0, 250, 1024, -b, 0, b, en); g.restore();
      g.fillStyle = `rgb(${n % 2 ? '255 246 230' : '74 47 31'}/${0.05 + n * 0.012})`; g.fillRect(x, i * b, en, b);
      g.fillStyle = 'rgb(60 38 24/.4)'; g.fillRect(x, i * b, 1.5, b); g.fillRect(x, i * b, en, 1.5);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(EN / 2.4, DERIN / 1.2); return t;
}
function karo(taban, derz, benek) { // 2,4 × 1,2 m: seramikte 60 cm karo, betonda yalnız benek
  const t = doku(1024, 512, (g, w, h) => {
    g.fillStyle = taban; g.fillRect(0, 0, w, h); let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < benek; i++) { g.fillStyle = `rgb(${r() < 0.5 ? '255 255 255' : '40 40 40'}/${0.02 + r() * 0.05})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * (i % 40 ? 4 : 26), 0, 7); g.fill(); }
    if (derz) { g.fillStyle = derz; for (let x = 0; x < w; x += w / 4) g.fillRect(x, 0, 3, h); for (let y = 0; y < h; y += h / 2) g.fillRect(0, y, w, 3); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(EN / 2.4, DERIN / 1.2); return t;
}
const zeminDoku = z => z === 'beton' ? karo('#aaa8a3', null, 2600) : z === 'seramik' ? karo('#e4e0d8', '#b3aca0', 700) : parke();
function duvar(renk) { // pencereden düşen yumuşak ışık duvar dokusuna işlenir; koyu duvarda ışık da kısılır
  return doku(2048, 440, (g, w, h) => {
    g.fillStyle = renk; g.fillRect(0, 0, w, h);
    const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, 'rgb(74 47 31/.10)'); a.addColorStop(0.5, 'rgb(74 47 31/0)'); a.addColorStop(1, 'rgb(74 47 31/.07)'); g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.filter = 'blur(9px)'; g.fillStyle = `rgb(255 247 232/${renk === VARSAYILAN.duvar ? 0.75 : Math.min(0.75, 0.06 + parlaklikOrani(renk))})`;
    for (const [x, y] of [[0, 0], [92, 0], [0, 108], [92, 108]]) { const u = w * 0.5 - 330 + x, v = 52 + y + x * 0.22; g.beginPath(); g.moveTo(u, v); g.lineTo(u + 80, v + 18); g.lineTo(u + 80 + 34, v + 116); g.lineTo(u + 34, v + 98); g.fill(); }
    g.filter = 'none';
  });
}
function insanKur() { // 175 cm
  const s = new THREE.Shape([[-14, 143], [14, 143], [18, 83], [12, 82], [9, 119], [9, 0], [2, 0], [0, 70], [-2, 0], [-9, 0], [-9, 119], [-12, 82], [-18, 83]].map(q => new THREE.Vector2(q[0] / 100, q[1] / 100)));
  const m = new THREE.MeshBasicMaterial({ color: '#121a33', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), g = new THREE.Group(), b = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), m);
  b.position.y = 1.63; g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), m), b); return g;
}
// Müşterinin duvarındaki kapı, pencere ve prizler: yalnız yerlerini gösteren sade biçimler
function aciklar(D) {
  const g = new THREE.Group(), M = (color, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness }), beyaz = M('#f7f4ee'), kanat = M('#ddd2c3'), cam = M('#b9d3e2', 0.25), metal = M('#8b8f94', 0.4);
  const kutu = (x, y, w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x + w / 2, y + h / 2, d / 2); b.receiveShadow = true; g.add(b); };
  for (const a of D.acik) {
    const [x, y, w, h] = [a.x, a.y, a.g, a.h].map(v => v / 1000), s = Math.min(0.06, w / 6);
    if (a.t === 'priz') { kutu(x, y, w, h, 0.008, beyaz); kutu(x + w / 2 - 0.014, y + h / 2 - 0.014, 0.028, 0.028, 0.0095, metal); continue; }
    kutu(x, y, w, h, 0.008, beyaz);
    if (a.t === 'kapi') { kutu(x + s, 0, w - 2 * s, h - s, 0.011, kanat); kutu(a.yon === 'sag' ? x + s + 0.05 : x + w - s - 0.17, Math.min(1.02, h / 2), 0.12, 0.02, 0.013, metal); }
    else { const u = (w - 3 * s) / 2; kutu(x + s, y + s, u, h - 2 * s, 0.011, cam); kutu(x + 2 * s + u, y + s, u, h - 2 * s, 0.011, cam); }
  }
  return g;
}
export function odaKur() {
  const oda = new THREE.Group(), kutu = new THREE.Group(), M = o => new THREE.MeshStandardMaterial({ roughness: 0.96, side: THREE.BackSide, ...o });
  const duz = M({}), arka = M({}), tavan = M({ color: '#f4f1ea' }), yer = M({ roughness: 0.62 });
  const ic = new THREE.Mesh(new THREE.BoxGeometry(EN, BOY, DERIN), [duz, duz, tavan, yer, duz, arka]); ic.position.set(0, BOY / 2, DERIN / 2); ic.receiveShadow = true;
  const sup = new THREE.Mesh(new THREE.PlaneGeometry(EN, 0.09), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 })); sup.position.set(0, 0.045, 0.004); sup.receiveShadow = true;
  kutu.add(ic, sup); const insan = insanKur(); oda.add(kutu, insan);
  let simdi = {}, acik = null, acikAn = '', en = EN;
  const doseme = () => yer.map?.repeat.set(en / 2.4, DERIN / 1.2);
  oda.userData.boya = t => { // yalnız değişen yüzeyin dokusu yenilenir
    if (t.duvar !== simdi.duvar) { duz.color.set(t.duvar); arka.map?.dispose(); arka.map = duvar(t.duvar); arka.needsUpdate = true; insan.children[0].material.color.set(parlaklikOrani(t.duvar) < 0.18 ? '#ffffff' : '#121a33'); }
    if (t.zemin !== simdi.zemin) { yer.map?.dispose(); yer.map = zeminDoku(t.zemin); yer.color.set(ZEMINLER[t.zemin].renk); yer.roughness = t.zemin === 'seramik' ? 0.38 : t.zemin === 'beton' ? 0.8 : 0.62; yer.needsUpdate = true; }
    simdi = { ...t }; doseme();
  };
  oda.userData.boya(odaOku());
  oda.userData.yerlestir = (p, insanVar, k) => { // masa duvardan ayrı durur
    // Duvar bilgisi varsa oda o duvarın eni ve tavanıyla çizilir, mobilya duvardaki yerinde durur
    const D = duvarli(p) && p.duvar, S = D && D.supurgelik; en = D ? D.en / 1000 : EN; const boy = D ? D.boy / 1000 : BOY, an = D ? JSON.stringify(D.acik) : '';
    ic.scale.set(en / EN, boy / BOY, 1); ic.position.y = boy / 2; doseme(); sup.visible = !D || !!S; sup.scale.set(en / EN, S ? S.h / 90 : 1, 1); sup.position.y = S ? S.h / 2000 : 0.045; sup.position.z = S ? S.d / 1000 : 0.004; const ks = p.kosede && konum(p); kutu.position.x = ks ? ks.xc / 1000 + ks.s * (0.004 - en / 2) : D ? (D.en / 2 - D.x - p.g / 2) / 1000 : 0; // köşede yan duvar ikinci kolun arkasındadır
    if (an !== acikAn) { acikAn = an; if (acik) { kutu.remove(acik); acik.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); acik = null; } if (D && D.acik.length) kutu.add(acik = aciklar(D)); } if (acik) acik.position.set(-en / 2, 0, 0);
    const ayrik = D && S ? duvarHesap(p, k).ayrik / 1000 : 0;
    const z = -p.d / 2000 - ayrik - (p.tip === 'masa' || p.tip === 'smasa' ? 0.9 : 0.015); kutu.position.z = z; insan.visible = insanVar; insan.position.set((ks ? -ks.s : 1) * (p.g / 2000 + 0.5), 0, Math.min(0, z + 0.3));
  };
  return oda;
}
