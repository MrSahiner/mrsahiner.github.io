// iPhone ve iPad için USDZ: model cihazda üretilir, hiçbir yere gönderilmez. Birim metre, zemin y = 0.
import * as THREE from 'three';
import { USDZExporter } from '../kutuphane/USDZExporter.js';
import { mergeVertices } from '../kutuphane/BufferGeometryUtils.js';
import { odaModel } from './model3.js';

// Görüntüleyicinin desteklediği tek malzeme türüne çevrilir
function cevir(m) {
  const c = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness ?? 0.6, metalness: m.metalness ?? 0, map: m.map || null, transparent: m.transparent, opacity: m.opacity });
  if (m.isMeshBasicMaterial) { c.emissive.copy(m.color); c.color.set('#000000'); } // LED şeridi kendinden parlar
  if (m.transparent && !m.map) { c.metalness = 0; c.roughness = Math.min(c.roughness, 0.5); c.opacity = Math.max(0.25, m.opacity); } // camda metal payı koyu görünür
  if (c.map && !m.transparent) c.map.userData = { mimeType: 'image/jpeg' }; // saydam olmayan ahşap küçük dosya olur
  return c;
}
export async function usdzUret(tasarim) {
  const model = odaModel(tasarim), sc = new THREE.Scene(), yeni = new Map(), geo = []; sc.add(model);
  try {
    const sil = []; let n = 0;
    model.traverse(x => {
      x.name = `Parca${n++}`; if (!x.isMesh) return;
      if (x.material.blending === THREE.AdditiveBlending) return void sil.push(x); // ışık halesi yerine ortamın ışığı görünür
      const desen = x.material.polygonOffset; if (!yeni.has(x.material)) yeni.set(x.material, cevir(x.material)); x.material = yeni.get(x.material);
      const e = x.geometry; x.geometry = mergeVertices(e, 1e-5); e.dispose(); geo.push(x.geometry); if (desen) x.translateZ(0.0008); // desen yüzeyle çakışıp titremesin
    });
    sil.forEach(x => { x.geometry.dispose(); x.removeFromParent(); }); sc.updateMatrixWorld(true);
    const b = await new USDZExporter().parseAsync(sc, { ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } }, quickLookCompatible: true, maxTextureSize: 1024 });
    return new Blob([b], { type: 'model/vnd.usdz+zip' });
  } finally { geo.forEach(g => g.dispose()); yeni.forEach(m => m.dispose()); model.userData.birak(); }
}
