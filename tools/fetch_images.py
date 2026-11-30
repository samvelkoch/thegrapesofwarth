"""Скачивает картинки из data.json (world[].items[].img.file) с Wikimedia Commons в img/w/,
делает ч/б превью ≤800px (img.src) и цветную/как есть версию ≤1600px для просмотра (img.full). Запускается в GitHub Actions (.github/workflows/images.yml).
Если у картинки нет `file` или файл не скачался, а есть `q`, ищем файл на Commons по запросу `q` и берём первый свободный."""
import hashlib, io, json, sys, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data.json'
OUT = ROOT / 'img' / 'w'
UA = 'grapesofwrath-reading-diary/1.0 (https://github.com/samvelkoch/thegrapesofwarth)'

def fetch(name: str, width: int = 960) -> bytes:
    url = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + urllib.parse.quote(name.replace(' ', '_')) + f'?width={width}'
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()

def license_of(name: str) -> str:
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'extmetadata',
                                'iiextmetadatafilter': 'LicenseShortName', 'titles': 'File:' + name})
    req = urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + q, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        pages = json.load(r)['query']['pages']
    for pg in pages.values():
        return pg.get('imageinfo', [{}])[0].get('extmetadata', {}).get('LicenseShortName', {}).get('value', '?')
    return '?'

FREE = ('public domain', 'pd', 'cc0', 'no restrictions', 'no known copyright')

def search(q: str) -> list[str]:
    p = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'list': 'search', 'srnamespace': 6, 'srlimit': 8, 'srsearch': q})
    req = urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + p, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        hits = json.load(r).get('query', {}).get('search', [])
    return [h['title'][5:] for h in hits if h['title'].lower().endswith(('.jpg', '.jpeg', '.png', '.tif', '.tiff'))]

def resolve(im: dict) -> bool:
    """Подбирает im['file'] по im['q'], если файла нет или он не качается. Только свободные лицензии."""
    if not im.get('q'):
        return False
    try:
        for name in search(im['q']):
            lic = license_of(name)
            if any(k in lic.lower() for k in FREE):
                print('FOUND', repr(im['q']), '->', name, lic)
                im['file'], im['license'] = name, lic
                return True
            time.sleep(0.5)
    except Exception as e:  # noqa: BLE001
        print('SEARCH?', im['q'], repr(e))
    return False

def download(im: dict):
    """Качает im['file'] в img/w (ч/б превью) и img/w/full (как есть). Возвращает имя файла или None."""
    slug = hashlib.sha1(im['file'].encode()).hexdigest()[:12] + '.jpg'
    dst, big = OUT / slug, OUT / 'full' / slug
    if dst.exists() and big.exists():
        return slug
    try:
        pic = ImageOps.exif_transpose(Image.open(io.BytesIO(fetch(im['file'], 1920))))
        if not dst.exists():
            g = pic.convert('L'); g.thumbnail((800, 800))
            g.save(dst, 'JPEG', quality=74, optimize=True, progressive=True)
        big.parent.mkdir(exist_ok=True)
        c = pic.convert('RGB'); c.thumbnail((1600, 1600))
        c.save(big, 'JPEG', quality=80, optimize=True, progressive=True)
        print('ok  ', im['file'], c.size, big.stat().st_size // 1024, 'KB')
        time.sleep(1)
        return slug
    except Exception as e:  # noqa: BLE001 — логируем и идём дальше
        print('FAIL', im['file'], repr(e))
        return None

def main() -> int:
    d = json.loads(DATA.read_text(encoding='utf-8'))
    OUT.mkdir(parents=True, exist_ok=True)
    changed, failed = False, []
    for s in d.get('world', []):
        for it in s['items']:
            im = it.get('img')
            if not im:
                continue
            if not im.get('file'):
                if not resolve(im):
                    continue
                changed = True
            slug = download(im)
            if slug is None and im.get('q'):
                old = im.pop('file'); im.pop('license', None)
                if resolve(im) and im['file'] != old:
                    changed = True; slug = download(im)
                else:
                    im['file'] = old
            if slug is None:
                failed.append(im['file']); continue
            if not im.get('license'):
                try:
                    im['license'] = license_of(im['file']); changed = True
                except Exception as e:  # noqa: BLE001
                    print('LIC? ', im['file'], repr(e))
            if im.get('license') and not any(k in im['license'].lower() for k in FREE):
                print('NONFREE', im['file'], im['license'])
            if im.get('full') != 'img/w/full/' + slug:
                im['full'] = 'img/w/full/' + slug; changed = True
            src = 'img/w/' + slug
            if im.get('src') != src:
                im['src'] = src; changed = True
    if changed:
        DATA.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('failed:', failed)
    return 0

if __name__ == '__main__':
    sys.exit(main())
