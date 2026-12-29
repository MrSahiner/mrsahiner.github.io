// Tasarım aracının odası: duvar, süpürgelik, parke, pencere ışığı ve isteğe bağlı insan ölçeği.
// Duvarların yalnız iç yüzü çizilir; mobilyanın arkasına geçilince duvar görüşü kapatmaz.
import * as THREE from 'three';
import { ahsapDoku } from './sahne.js';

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
function duvar() { // pencereden düşen yumuşak ışık duvar dokusuna işlenir
  return doku(2048, 440, (g, w, h) => {
    g.fillStyle = '#d9cfc6'; g.fillRect(0, 0, w, h);
    const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, 'rgb(74 47 31/.10)'); a.addColorStop(0.5, 'rgb(74 47 31/0)'); a.addColorStop(1, 'rgb(74 47 31/.07)'); g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.filter = 'blur(9px)'; g.fillStyle = 'rgb(255 247 232/.75)';
    for (const [x, y] of [[0, 0], [92, 0], [0, 108], [92, 108]]) { const u = w * 0.5 - 330 + x, v = 52 + y + x * 0.22; g.beginPath(); g.moveTo(u, v); g.lineTo(u + 80, v + 18); g.lineTo(u + 80 + 34, v + 116); g.lineTo(u + 34, v + 98); g.fill(); }
    g.filter = 'none';
  });
}
function insanKur() { // 175 cm
  const s = new THREE.Shape([[-14, 143], [14, 143], [18, 83], [12, 82], [9, 119], [9, 0], [2, 0], [0, 70], [-2, 0], [-9, 0], [-9, 119], [-12, 82], [-18, 83]].map(q => new THREE.Vector2(q[0] / 100, q[1] / 100)));
  const m = new THREE.MeshBasicMaterial({ color: '#121a33', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), g = new THREE.Group(), b = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), m);
  b.position.y = 1.63; g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), m), b); return g;
}
export function odaKur() {
  const oda = new THREE.Group(), kutu = new THREE.Group(), M = o => new THREE.MeshStandardMaterial({ roughness: 0.96, side: THREE.BackSide, ...o });
  const duz = M({ color: '#d9cfc6' }), arka = M({ map: duvar() }), tavan = M({ color: '#f4f1ea' }), yer = M({ map: parke(), color: '#a3917f', roughness: 0.62 });
  const ic = new THREE.Mesh(new THREE.BoxGeometry(EN, BOY, DERIN), [duz, duz, tavan, yer, duz, arka]); ic.position.set(0, BOY / 2, DERIN / 2); ic.receiveShadow = true;
  const sup = new THREE.Mesh(new THREE.PlaneGeometry(EN, 0.09), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 })); sup.position.set(0, 0.045, 0.004); sup.receiveShadow = true;
  kutu.add(ic, sup); const insan = insanKur(); oda.add(kutu, insan);
  oda.userData.yerlestir = (p, insanVar) => { // masa duvardan ayrı durur
    const z = -p.d / 2000 - (p.tip === 'masa' || p.tip === 'smasa' ? 0.9 : 0.015); kutu.position.z = z; insan.visible = insanVar; insan.position.set(p.g / 2000 + 0.5, 0, Math.min(0, z + 0.3));
  };
  return oda;
}
