// "Evime girer mi?" penceresi. Hesap sigar.js'tedir; yazılan ölçüler bu cihazda durur (depo.js), tasarım değişmez.
import { cm, olcu, tipAdi } from './mobilya.js';
import { ALANLAR, ETIKET, VARSAYIMLAR, sigarTemiz, sigarMi, ozetYazi } from './sigar.js';
import { sigarOku, sigarYaz } from './depo.js';

const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), yazi = v => v === undefined ? '' : cm(v).replace(/\./g, '');
export function sigarAc(kok, p) {
  kok.querySelector('.sgr-pencere')?.remove();
  const dl = document.createElement('dialog'), $ = s => dl.querySelector(s), ev = sigarOku(), tavan = p.duvar?.boy; dl.className = 'basla-pencere sgr-pencere'; dl.setAttribute('aria-labelledby', 'sgr-bas');
  dl.innerHTML = `<div class="tamam"><div class="dl-bas"><h2 id="sgr-bas" tabindex="-1">Evime girer mi?</h2><button type="button" class="btn bos" data-kapat>Kapat</button></div>
  <p>${kac(tipAdi(p))}, ${kac(olcu(p))}. Bildiklerinizi yazın; yalnız yazdıklarınız denetlenir. Hepsi santimetre, en dar yerden.</p>
  <form novalidate>${Object.entries(ALANLAR).map(([e, A]) => `<fieldset class="sgr-yer"><legend>${A.ad} <small>${A.ne}</small></legend><div class="basla-uclu">${A.al.map(([a, ad, ist]) => `<div class="alan"><label for="sgr-${e}-${a}">${ad}${ist ? ' <small>(varsa)</small>' : ''}</label><input id="sgr-${e}-${a}" data-e="${e}" data-a="${a}" inputmode="decimal" autocomplete="off" maxlength="7" value="${yazi(ev[e]?.[a])}" aria-label="${A.ad}, ${ad.toLocaleLowerCase('tr')}, santimetre"></div>`).join('')}</div>${e === 'oda' && tavan ? `<button type="button" class="metin" data-tavan="${tavan}">Duvar bilgisindeki tavanı yaz: ${cm(tavan)} cm</button>` : ''}</fieldset>`).join('')}
  <p class="hata" id="sgr-hata" role="alert"></p><div class="ikili2"><button class="btn">Denetle</button><button type="button" class="btn bos" data-sil>Ölçüleri sil</button></div><p class="soluk kucuk">Yazdıklarınız bu cihazda saklanır, bir yere gönderilmez.</p></form>
  <div class="basla-sonuc sgr-sonuc" role="status" tabindex="-1"></div>
  <details class="basla-uymaz"><summary>Hesap neye göre yapılıyor?</summary><ul>${VARSAYIMLAR.map(t => `<li>${t}</li>`).join('')}</ul></details></div>`;
  const kapat = () => { dl.close(); dl.remove(); }, sonuc = $('.sgr-sonuc');
  function oku() {
    const o = {}; let hata = ''; for (const e of dl.querySelectorAll('[data-e]')) { const m = e.value.trim().replace(/\s*cm$/i, '').replace(',', '.'), v = Number(m), bozuk = m !== '' && !(Number.isFinite(v) && v >= 10 && v <= 2000); e.toggleAttribute('aria-invalid', bozuk); if (bozuk) hata ||= `${e.getAttribute('aria-label').replace(', santimetre', '')}: santimetre olarak 10 ile 2000 arasında bir sayı yazın.`; else if (m) (o[e.dataset.e] ??= {})[e.dataset.a] = Math.round(v * 10); }
    $('#sgr-hata').textContent = hata; if (hata) { $('[aria-invalid]').focus(); return null; } return sigarTemiz(o);
  }
  const bolum = (ad, ne, r) => `<section class="sgr-kisim" data-durum="${r.durum}"><h3>${ad}</h3><p class="soluk kucuk">${ne}</p><ul>${r.satir.map(q => `<li data-durum="${q.durum}"><div><b>${q.engel}</b><strong>${q.etiket || ETIKET[q.durum]}</strong></div><small>${kac(`${q.yuk.ad}, ${[q.yuk.g, q.yuk.y, q.yuk.d].map(Math.round).sort((a, b) => b - a).map(v => cm(v)).join(' × ')} cm`)}${q.say > 1 ? ` ve ${q.say - 1} parça daha` : ''}. ${kac(q.neden)}</small></li>`).join('')}</ul></section>`;
  function goster(odak) {
    const o = oku(); if (!o) { sonuc.innerHTML = ''; return; } const sakli = sigarYaz(o), r = sigarMi(p, o), eks = r.eksik.map(q => `<p class="not">${ALANLAR[q.e].ad} denetlenmedi: ${q.l.map(t => t.toLocaleLowerCase('tr')).join(' ve ')} yazılmadı.</p>`).join('');
    sonuc.innerHTML = r.bos ? eks || '<p class="not dikkat">Önce en az bir yerin ölçüsünü yazın.</p>' : `<p class="sgr-ozet"><b>${ozetYazi(r)}</b></p>${eks}${r.oner.length ? `<section class="sgr-oneri"><h3>Ne yapılabilir?</h3><ul>${r.oner.map(t => `<li>${kac(t)}</li>`).join('')}</ul><p class="soluk kucuk">Tasarımınız kendiliğinden değişmez.</p></section>` : ''}
      ${bolum('Parça parça gelirse', 'Gövde evinizde kurulur. Her yerde en zor geçen parça yazılır.', r.parca)}${bolum('Kurulu gelirse', 'Gövde atölyede birleşir, tek parça taşınır.', r.govde)}<p class="soluk kucuk">Bu bir ön hesaptır. Nasıl taşınacağı, yerinde ölçü alınırken kesinleşir.</p>${sakli ? '' : '<p class="not">Tarayıcı veri saklamaya izin vermediği için ölçüler bir dahaki açılışta hatırlanmaz.</p>'}`;
    if (odak) { sonuc.focus({ preventScroll: true }); sonuc.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  }
  dl.addEventListener('submit', e => { e.preventDefault(); goster(true); }); dl.addEventListener('input', () => { sonuc.innerHTML = ''; }); // ölçü değişince eski sonuç kalmaz
  dl.addEventListener('click', e => { const q = e.target.closest('button')?.dataset; if (!q) return; if ('kapat' in q) kapat(); else if (q.tavan) { $('#sgr-oda-t').value = yazi(+q.tavan); sonuc.innerHTML = ''; } else if ('sil' in q) { dl.querySelectorAll('[data-e]').forEach(i => { i.value = ''; i.removeAttribute('aria-invalid'); }); $('#sgr-hata').textContent = ''; sonuc.innerHTML = ''; sigarYaz({}); $('[data-e]').focus(); } });
  dl.addEventListener('close', () => dl.remove());
  kok.append(dl); dl.showModal(); if (Object.keys(ev).length) goster(); $('#sgr-bas').focus(); dl.scrollTop = 0;
}
