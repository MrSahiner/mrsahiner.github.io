// Üretilir (arac/sayfa-uret-silanli.mjs), elle değiştirilmez. Tasarım aracının dosyalarını araç açılırken tek seferde ister.
window.aracOnYukle = function () {
  window.aracOnYukle = function () {};
  ["js/tasarim.js", "kutuphane/three.module.js", "kutuphane/three.core.js", "kutuphane/OrbitControls.js", "kutuphane/RoomEnvironment.js", "js/sahne.js", "kutuphane/RoundedBoxGeometry.js", "kutuphane/BufferGeometryUtils.js", "js/yuzey.js", "js/serbest.js", "js/kapasite.js", "js/ayak-cizer.js", "js/nokta-cizer.js", "js/kavis-cizer.js", "js/aralik.js", "js/ekform.js", "js/renk.js", "js/oda.js", "js/oda-bilgi.js", "js/duvar-arayuz.js", "js/oda-renk.js", "js/rehber.js", "js/sigar-arayuz.js", "js/ic-gor.js", "js/basla.js", "js/istek.js", "js/cumle.js", "js/foto.js", "js/model3.js", "js/poz.js", "js/duzen.js", "js/surukle.js", "js/kose-form.js", "js/olcu.js", "js/giysi.js"].forEach(function (f) { var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = f; document.head.append(l); });
};
if (/^#(tasarla|serbest|olcu|yaz|t=)/.test(location.hash) || !location.hash && /\/tasarla(\.html)?$/.test(location.pathname)) {
  document.documentElement.dataset.dogrudan = ''; // ana sayfa gizli başlar, fotoğrafları aracın dosyalarıyla yarışmaz; uygulama açılınca kalkar
  window.aracOnYukle();
}
