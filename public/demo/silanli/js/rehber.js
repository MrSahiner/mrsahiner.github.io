// "Nasıl ölçerim?": ölçü alanlarının yanında açılan kısa, çizimli anlatım. Anlatım yalnız bilgi verir.
// Varsayımlar (atölyenin yerinde ölçüde doğrulayacağı yaklaşık paylar): tavan payı 3-5 cm,
// masada kişi başına 60 cm kenar, sandalye için masa kenarından duvara 75-90 cm.
const resim = (ad, alt) => `<div class="olc-cizim" data-cizim="${ad}" role="img" aria-label="${alt}"></div>`;
const HTML = `<div class="tamam"><div class="dl-bas"><h2>Nasıl ölçerim?</h2><button type="button" class="btn bos" data-kapat autofocus>Kapat</button></div>
<p>Çelik metre yeterli. Ölçüleri not alın; buraya santimetre olarak yazın.</p>
<h3>En (genişlik)</h3>${resim('en', 'Duvar nişi önden görünüyor. Eni gösteren üç yatay ok: üstte, ortada ve altta.')}
<p>Alttan, ortadan ve üstten ölçün; <b>en küçüğünü</b> yazın. Duvarlar her zaman düz değildir.</p>
<h3>Boy (yükseklik) ve derinlik</h3>${resim('boy', 'Üç dikey ok solda, ortada ve sağda boyu gösteriyor. Dolap ile tavan arasında pay var; yatırılmış dolabın köşegeni tavan yüksekliğiyle karşılaştırılıyor.')}
<ul><li>Boyu iki uçtan ve ortadan ölçün, en küçüğünü alın.</li><li>Derinliği duvardan, mobilyanın önünün geleceği yere kadar ölçün.</li>
<li>Tavanla arada birkaç santimetre (yaklaşık 3–5 cm) pay bırakın.</li><li>Boy dolap yerde yatık kurulup ayağa kaldırılacaksa köşegeni (yan yüzün çaprazı) tavan yüksekliğinden kısa olmalı. Köşegen² = boy² + derinlik².</li></ul>
<h3>Engeller</h3><ul><li>Süpürgelik ve kartonpiyerin yüksekliğini ve duvardan çıkıntısını yazın.</li><li>Priz, anahtar ve kalorifer borularının yerini köşeden ve yerden ölçün.</li>
<li>Oda kapısı, pencere kanadı, dolap kapağı ve çekmecenin açılma payını bırakın.</li></ul>
<h3>Masa</h3>${resim('masa', 'Masa üstten görünüyor. Kişi başına yaklaşık 60 santimetre kenar, sandalye için masayla duvar arasında yaklaşık 75 ile 90 santimetre.')}
<ul><li>Kişi başına yaklaşık 60 cm kenar ayırın.</li><li>Sandalye çekilip oturulabilsin diye masanın kenarıyla duvar arasında yaklaşık 75–90 cm bırakın.</li></ul>
<p class="not">Bu ölçüler teklif içindir. <b>Kesin ölçü, atölye tarafından yerinde alınır.</b></p></div>`;

export function rehberAc(kok) {
  const dl = document.createElement('dialog'); dl.className = 'olc-pencere'; dl.setAttribute('aria-label', 'Nasıl ölçerim?'); dl.innerHTML = HTML;
  dl.querySelector('[data-kapat]').onclick = () => { dl.close(); dl.remove(); }; // kapandı olayı gecikebilir, beklenmez
  dl.addEventListener('close', () => dl.remove());
  kok.append(dl); dl.showModal(); dl.scrollTop = 0;
  // Çizimler kendi dosyalarımızdan okunup gömülür; sunucunun dosya türüne bağlı kalmaz
  dl.querySelectorAll('[data-cizim]').forEach(async e => { try { const y = await fetch(new URL(`../img/olcu-${e.dataset.cizim}.svg`, import.meta.url)); if (y.ok) e.innerHTML = await y.text(); } catch { /* çizim gelmezse açıklaması okunur */ } });
}
