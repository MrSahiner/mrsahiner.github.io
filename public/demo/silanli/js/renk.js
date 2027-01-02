// Renk kolaylığı: rengi değiştiren tek saf işlev, uyumlu renk çiftleri ve küçük renk şeridi.
// Yalnız genel gövde ve kapak rengi değişir; modül renkleri, kapak yüzeyi (cam, ayna, CNC), desen ve kulp olduğu gibi kalır.
import { MALZEME, MALZEME_GRUP, GOVDE_MALZEME } from './ayar.js';
import { kur, malzemeUyari } from './mobilya.js';

const masaMi = p => p.tip === 'masa' || p.tip === 'smasa';
const var_ = m => typeof m === 'string' && Object.hasOwn(GOVDE_MALZEME, m);

// Tasarımın kopyasını döndürür. Tanınmayan renk yok sayılır; masada kapak yoktur.
export function renkUygula(p, { govde, kapak } = {}) {
  const q = structuredClone(p);
  if (var_(govde)) q.malzeme = govde;
  if (!masaMi(q) && var_(kapak)) q.kapakMalzeme = kapak;
  return q;
}
export const renkAyni = (a, b) => a.malzeme === b.malzeme && a.kapakMalzeme === b.kapakMalzeme;
// Genel kapak rengi görünen bir yeri boyuyor mu
export const kapakVar = (p, k = kur(p)) => !masaMi(p) && k.parcalar.some(s => s.m === 'kapak');
export const modulRengiVar = p => !!p.moduller?.some(m => m.malzeme || m.kapakMalzeme);
// “Gövde Meşe, kapak Adaçayı lake”
export const renkAdi = p => masaMi(p) ? `ahşap ${MALZEME[p.malzeme].ad}` : `gövde ${MALZEME[p.malzeme].ad}` + (kapakVar(p) ? `, kapak ${MALZEME[p.kapakMalzeme || p.malzeme].ad}` : '');

// Elle seçilmiş uyumlu çiftler: [gövde, kapak]
export const CIFTLER = [
  ['mese', 'adacayi'], ['mese', 'beyaz'], ['mese', 'gece'], ['ceviz', 'kum'], ['ceviz', 'beyaz'], ['ceviz', 'petrol'], ['kayin', 'beyaz'], ['kayin', 'duman'],
  ['beyaz', 'mese'], ['beyaz', 'adacayi'], ['kum', 'ceviz'], ['kum', 'kiremit'], ['gece', 'mese'], ['duman', 'beyaz'],
  ['suntaBeyaz', 'suntaMese'], ['suntaAntrasit', 'suntaMese'], ['suntaCeviz', 'suntaBeyaz'], ['mdfBeyaz', 'mdfVizon'], ['mdfFume', 'mdfBeyaz'],
];
// Masada yalnız tabla rengi değişir
export const MASA_RENK = ['mese', 'ceviz', 'kayin', 'suntaMese', 'suntaCeviz', 'beyaz', 'gece', 'suntaAntrasit'];

// Uygulanacak yeni renk { govde, kapak } ya da boş. onceki: son verilen; görünüşü aynı kalan çift ve art arda aynı çift gelmez.
// Seçili yüzey işlemine uymayan (ör. oyulamayan levha) çiftler elenir.
export function sasirt(p, onceki, rastgele = Math.random) {
  const masa = masaMi(p), kv = kapakVar(p), anahtar = (g, k) => kv ? `${g}|${k}` : g;
  const simdi = anahtar(p.malzeme, p.kapakMalzeme || p.malzeme), son = onceki && anahtar(onceki.govde, onceki.kapak), uyari = malzemeUyari(p).length;
  const l = (masa ? MASA_RENK.map(g => [g]) : CIFTLER).filter(([g, k]) => var_(g) && (masa || var_(k)))
    .map(([govde, kapak]) => ({ govde, kapak })).filter(c => { const a = anahtar(c.govde, c.kapak); return a !== simdi && a !== son && malzemeUyari(renkUygula(p, c)).length <= uyari; });
  return l[Math.floor(rastgele() * l.length)];
}
export const SASIRT_HTML = '<div class="sasirt"><button type="button" class="btn bos" data-sasirt>Beni şaşırt</button><p class="kucuk sasirt-not" role="status"></p></div>';

export const renkStil = m => m.doku ? `background-color:${m.doku.carpan || '#fff'};background-image:url(img/doku-${m.doku.ad}.webp)` : `background-color:${m.renk}`;
// Oda fotoğrafında ve kamerada kullanılan yana kaydırılan şeritler
export function renkSerit(p) {
  const serit = (alan, ad) => `<div class="boya" role="group" aria-label="${ad} rengi"><b>${ad}: <span data-boya-ad="${alan}"></span></b><div class="boya-serit">${MALZEME_GRUP.flatMap(g => g[1]).map(([v, m]) => `<button type="button" data-boya="${alan}:${v}" aria-pressed="false" aria-label="${m.ad}" title="${m.ad}"><span style="${renkStil(m)}"></span></button>`).join('')}</div></div>`;
  return (masaMi(p) ? serit('govde', 'Ahşap') : serit('govde', 'Gövde') + (kapakVar(p) ? serit('kapak', 'Kapak') : '')) + (modulRengiVar(p) ? '<p class="kucuk boya-not">Modüllere ayrıca verdiğiniz renkler aynı kalır.</p>' : '');
}
export function renkIsaretle(kok, p) {
  const secili = { govde: p.malzeme, kapak: p.kapakMalzeme || p.malzeme };
  kok.querySelectorAll('[data-boya]').forEach(b => { const [a, m] = b.dataset.boya.split(':'); b.setAttribute('aria-pressed', secili[a] === m); });
  kok.querySelectorAll('[data-boya-ad]').forEach(e => e.textContent = MALZEME[secili[e.dataset.boyaAd]].ad);
}
// Seçili renk şeridin görünen kısmına gelir; pencere kaydırılmaz
export const renkGoster = kok => kok.querySelectorAll('.boya-serit').forEach(s => { const b = s.querySelector('[aria-pressed=true]'); if (b) s.scrollLeft += b.getBoundingClientRect().left - s.getBoundingClientRect().left - s.clientWidth / 2 + b.offsetWidth / 2; });
export const boyaOku = b => Object.fromEntries([b.dataset.boya.split(':')]);
