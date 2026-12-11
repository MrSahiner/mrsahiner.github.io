#!/usr/bin/env python3
"""Demo kaynaklarını derleyip public/demo/<klasör>/index.html olarak yazar.

Kullanım:
    python3 demolar/derle.py            # hepsi
    python3 demolar/derle.py aktar ee   # yalnızca seçilenler

Yaptığı:
- kaynak/<ad>.src.html içindeki /*CORE_CSS*/, <!--ICONS-->, /*CORE_JS*/ yerlerine ortak dosyaları koyar,
- Unsplash adreslerini yerel img/<kimlik>.jpg yollarına çevirir (site CSP'si dış görsele izin vermez),
- img/ klasöründe eksik görsel varsa listeler (gorsel-indir.yml.ornek ile indirilir; bkz. CLAUDE.md).
"""
import pathlib
import re
import sys

KOK = pathlib.Path(__file__).resolve().parent
SITE = KOK.parent / 'public' / 'demo'
KAYNAK = KOK / 'kaynak'

# kaynak adı → public/demo altındaki klasör
DEMOLAR = {
    'avukat': 'sena-onder',
    'dis': 'special-dental',
    'mimarlik': 'bilge-mimarlik',
    'scdent': 'sc-dent',
    'ee': 'ee-hukuk',
    'alper': 'alper-hokelekli',
    'meta': 'meta-gayrimenkul',
    'cankaya': 'cankaya-emlak',
    'aktar': 'mehmet-yaman-aktar',
}

UNSPLASH = re.compile(r'https://images\.unsplash\.com/photo-([0-9]+-[0-9a-f]+)\?[^"\'`\s)]*')
UNSPLASH_SABLON = re.compile(r'U=(?:id|\(id,w\))=>`https://images\.unsplash\.com/photo-\$\{id\}\?[^`]*`')


def derle(ad: str) -> None:
    if ad not in DEMOLAR:
        sys.exit(f'Bilinmeyen demo: {ad} (seçenekler: {", ".join(DEMOLAR)})')
    s = (KAYNAK / f'{ad}.src.html').read_text(encoding='utf-8')
    s = (s.replace('/*CORE_CSS*/', (KAYNAK / 'core.css').read_text(encoding='utf-8'))
          .replace('<!--ICONS-->', (KAYNAK / 'icons.svg').read_text(encoding='utf-8'))
          .replace('/*CORE_JS*/', (KAYNAK / 'core.js').read_text(encoding='utf-8')))
    kimlikler = set(UNSPLASH.findall(s)) | set(re.findall(r"img:'([0-9]+-[0-9a-f]+)'", s))
    s = UNSPLASH_SABLON.sub('U=id=>`img/${id}.jpg`', s)
    s = UNSPLASH.sub(lambda m: f'img/{m.group(1)}.jpg', s)
    if 'unsplash' in s:
        print(f'  UYARI {ad}: çevrilemeyen bir Unsplash adresi kaldı')
    hedef = SITE / DEMOLAR[ad]
    hedef.mkdir(parents=True, exist_ok=True)
    (hedef / 'index.html').write_text(s, encoding='utf-8')
    eksik = sorted(k for k in kimlikler if not (hedef / 'img' / f'{k}.jpg').exists())
    print(f'{ad} → public/demo/{DEMOLAR[ad]}/index.html ({len(s) // 1024} KB)')
    for k in eksik:
        print(f'  eksik görsel: public/demo/{DEMOLAR[ad]}/img/{k}.jpg '
              f'https://images.unsplash.com/photo-{k}?fm=jpg&q=72&w=1200&auto=format&fit=crop img')


if __name__ == '__main__':
    for ad in sys.argv[1:] or DEMOLAR:
        derle(ad)
