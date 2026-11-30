"""Скачивает картинки из data.json (world[].items[].img.file) с Wikimedia Commons в img/w/,
делает ч/б превью ≤800px (img.src) и цветную/как есть версию ≤1600px для просмотра (img.full). Запускается в GitHub Actions (.github/workflows/images.yml).
Источник: `url` (любой сайт) или `file` (Wikimedia Commons). Если нет ни того ни другого или файл не скачался, а есть `q`,
ищем на Commons по `q` и берём первый крупный результат. Принцип проекта: качество важнее лицензии."""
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

def fetch_url(url: str) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=90) as r:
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
    p = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'list': 'search', 'srnamespace': 6, 'srlimit': 10, 'srsearch': q})
    req = urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + p, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        hits = json.load(r).get('query', {}).get('search', [])
    return [h['title'][5:] for h in hits if h['title'].lower().endswith(('.jpg', '.jpeg', '.png', '.tif', '.tiff'))]

def info(names: list[str]) -> dict:
    """Размеры и лицензия для списка файлов Commons одним запросом."""
    p = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'size|extmetadata',
                                'iiextmetadatafilter': 'LicenseShortName', 'titles': '|'.join('File:' + n for n in names)})
    req = urllib.request.Request('https://commons.wikimedia.org/w/api.php?' + p, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        pages = json.load(r)['query']['pages']
    out = {}
    for pg in pages.values():
        ii = (pg.get('imageinfo') or [{}])[0]
        out[pg['title'][5:]] = (ii.get('width', 0), ii.get('height', 0),
                                ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '?'))
    return out

def resolve(im: dict) -> bool:
    """Подбирает im['file'] по im['q']. Принцип проекта: качество важнее лицензии.
    Берём первый результат поиска с длинной стороной ≥ 1200 px (иначе самый крупный). Кандидатов печатаем в лог,
    чтобы потом вписать лучший в data.json как img.file."""
    if not im.get('q'):
        return False
    try:
        names = search(im['q'])
        if not names:
            print('NOHIT', repr(im['q'])); return False
        meta = info(names)
        print('CAND', repr(im['q']))
        for n in names:
            print('     ', meta.get(n, (0, 0, '?')), n)
        big = [n for n in names if max(meta.get(n, (0, 0))[:2]) >= 1200]
        name = big[0] if big else max(names, key=lambda n: max(meta.get(n, (0, 0))[:2]))
        im['file'], im['license'] = name, meta.get(name, (0, 0, '?'))[2]
        print('FOUND', '->', name, im['license'])
        return True
    except Exception as e:  # noqa: BLE001
        print('SEARCH?', im['q'], repr(e))
    return False

def download(im: dict):
    """Качает im['file'] в img/w (ч/б превью) и img/w/full (как есть). Возвращает имя файла или None."""
    slug = hashlib.sha1((im.get('url') or im['file']).encode()).hexdigest()[:12] + '.jpg'
    dst, big = OUT / slug, OUT / 'full' / slug
    if dst.exists() and big.exists():
        return slug
    try:
        raw = fetch_url(im['url']) if im.get('url') else fetch(im['file'], 1920)
        pic = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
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
            if not im.get('file') and not im.get('url'):
                if not resolve(im):
                    continue
                changed = True
            slug = download(im)
            if slug is None and im.get('q') and not im.get('url'):
                old = im.pop('file'); im.pop('license', None)
                if resolve(im) and im['file'] != old:
                    changed = True; slug = download(im)
                else:
                    im['file'] = old
            if slug is None:
                failed.append(im.get('url') or im['file']); continue
            if not im.get('license') and im.get('file'):
                try:
                    im['license'] = license_of(im['file']); changed = True
                except Exception as e:  # noqa: BLE001
                    print('LIC? ', im['file'], repr(e))
            if im.get('license') and not any(k in im['license'].lower() for k in FREE):
                print('NONFREE (оставляем: качество важнее лицензии)', im.get('file'), im['license'])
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
