// Kablo deliği formu ve çizimdeki tutamakları; hazır ve serbest tasarımda ortaktır
import { FIYAT, KABLO } from './ayar.js';
import { sahipler, yuzeyler, delikEkle, delikSil, delikCap, delikTasi, delikKonum, delikKenar } from './ekler.js';
import { tl, cm } from './mobilya.js';

let secili = '', yer = ''; // seçili delik ve "nereye" kutusu; saklanmaz
const y1 = v => Math.round(v * 10) / 10;
export const delikSec = k => secili = k, seciliDelik = () => secili;

export function kabloHtml(p, k) {
  const l = sahipler(p).flatMap(([key, , ad]) => yuzeyler(p, k, key).map(([v, a]) => [`${key}|${v}`, key === 'p' ? 'Masa tablası' : `${ad}, ${a.toLocaleLowerCase('tr')}`])); if (!l.length) return '';
  if (!l.some(q => q[0] === yer)) yer = l[0][0];
  const d = k.delikler.find(d => d.key === secili), q = d && delikKonum(d), olcu = (id, ad, v) => `<div class="dz-sayi"><label for="kb-${id}">${ad}</label><span class="sayi"><input type="number" id="kb-${id}" inputmode="decimal" min="0" step="0.1" value="${y1(v / 10)}"> cm</span></div>`;
  return `<fieldset class="kablo"><legend>Kablo deliği</legend><p class="soluk kucuk">Delik başına ${tl(FIYAT.kablo)}, geçiş kapağı dahil.</p>
    <div class="alan"><label for="kb-yer">Nereye açılsın?</label><select id="kb-yer">${l.map(([v, a]) => `<option value="${v}" ${v === yer ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
    <div class="dz-dugme"><button type="button" class="btn bos" data-kb="ekle">Delik ekle</button></div>
    ${k.delikler.length ? `<div class="kb-liste" role="group" aria-label="Açılan delikler">${k.delikler.map(d => `<button type="button" class="btn bos" data-kb="sec:${d.key}" aria-pressed="${d.key === secili}">${d.ad}, Ø${d.cap}${d.uretim ? '' : ' (üretilmiyor)'}</button>`).join('')}</div>` : ''}
    ${d ? `<div class="kb-secili"><div class="dz-ikili">${olcu('x', 'Soldan', q.sol)}${olcu('y', q.digerAd, q.diger)}</div>
      <div class="secenek kb-cap" role="radiogroup" aria-label="Delik çapı">${KABLO.caplar.map(c => `<label><input type="radio" name="kb-cap" value="${c}" ${c === d.cap ? 'checked' : ''}><span>Ø${c} mm</span></label>`).join('')}</div>
      <p class="soluk kucuk">Ölçüler panelin kenarından deliğin merkezinedir. Delete tuşu seçili deliği siler.</p>
      ${d.neden.map(t => `<p class="not dikkat">${t}</p>`).join('')}
      <div class="dz-dugme"><button type="button" class="btn bos" data-kb="sil">Deliği sil</button></div></div>` : ''}
  </fieldset>`;
}
const bul = k => k.delikler.find(d => d.key === secili);
// uygula(f): geçmişe yazıp ekranı yeniler. Olayı karşıladıysa true döner
export function kabloDegisti(t, k, uygula) {
  if (t.id === 'kb-yer') { yer = t.value; return true; }
  if (t.name === 'kb-cap') { uygula(p => delikCap(p, bul(k), +t.value)); return true; }
  if (t.id !== 'kb-x' && t.id !== 'kb-y') return false;
  const d = bul(k), v = t.value * 10; if (!d) return true;
  uygula(p => { if (t.value === '' || !(v >= 0)) return; const e = delikKenar(d), x = t.id === 'kb-x' ? e.x0 + v : d.x, y = t.id === 'kb-x' ? d.y : d.yuz === 'on' ? e.y0 + v : e.y1 - v; delikTasi(p, d, x, y); });
  return true;
}
export function kabloTikla(b, k, uygula) {
  const [is, a] = (b.dataset.kb || '').split(':'); if (!is) return false;
  if (is === 'sec') { secili = a; uygula(() => {}); }
  else if (is === 'sil') kabloSil(k, uygula);
  else { const [key, v] = yer.split('|'); uygula(p => { const r = delikEkle(p, key, v); if (r) return r; const o = sahipler(p).find(q => q[0] === key)[1]; secili = `${key}.${o.kablo.length - 1}`; }); }
  return true;
}
export function kabloSil(k, uygula) { const d = bul(k); if (!d) return false; secili = ''; uygula(p => delikSil(p, d)); return true; }

// Serbest tasarım çizimi: ox, oy yüzey koordinatını çizime taşır, s: bir pikselin mm karşılığı
export function delikTutamak(k, ox, oy, s) {
  return k.delikler.map(d => {
    const X = y1(d.x + ox), ustten = d.yuz === 'ust' && d.sahip !== 'p', Y = y1(ustten ? -d.n : oy - d.y), r = d.cap / 2, vur = Math.max(r, 23 * s);
    return `<g class="tut delik${d.key === secili ? ' secili' : ''}${d.uretim ? '' : ' bos'}" data-delik="${d.key}" data-t="delik" data-i="${d.key}" tabindex="0" role="button" aria-label="Kablo deliği, ${d.ad}, soldan ${cm(Math.round(delikKonum(d).sol))} cm, ok tuşlarıyla taşınır, Delete ile silinir"><circle class="vur" cx="${X}" cy="${Y}" r="${y1(vur)}"/>${ustten ? `<rect class="sekil" x="${y1(X - r)}" y="${y1(Y - 6 * s)}" width="${d.cap}" height="${y1(12 * s)}" rx="${y1(3 * s)}"/>` : `<circle class="sekil" cx="${X}" cy="${Y}" r="${r}"/><path class="arti" d="M${y1(X - r)} ${Y}h${d.cap}M${X} ${y1(Y - r)}v${d.cap}"/>`}</g>`;
  }).join('');
}
